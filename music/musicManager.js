const {
    joinVoiceChannel,
    createAudioPlayer,
    createAudioResource,
    NoSubscriberBehavior,
    VoiceConnectionStatus,
    AudioPlayerStatus,
    demuxProbe,
    entersState,
} = require("@discordjs/voice");

const { spawn } = require("child_process");
const path = require("path");
const {
    sourceError, getOptionalCookieFile, ytDlpArguments,
    observeYtDlp, diagnosticsEnabled, streamSnapshot,
} = require("./ytDlpSupport");


// =====================================================
// 📦 VERİLER
// =====================================================

const connections = new Map();
const players = new Map();
const queues = new Map();
const currentSongs = new Map();
const panelMessages = new Map();
const loops = new Map();
const history = new Map();

const playbackStates = new Map();
const operations = new Map();
const panelChannels = new Map();

function getPlaybackState(guildId) {
    if (!playbackStates.has(guildId)) {
        playbackStates.set(guildId, { revision: 0, active: null, suppressIdle: false, connecting: null, notice: null });
    }
    return playbackStates.get(guildId);
}

// Serialize transitions, while stop/skip can immediately cancel a pending start.
function runMusicOperation(guildId, action) {
    const previous = operations.get(guildId) || Promise.resolve();
    const operation = previous.then(action, action);
    operations.set(guildId, operation);
    const cleanup = () => {
        if (operations.get(guildId) === operation) operations.delete(guildId);
    };
    operation.then(cleanup, cleanup);
    return operation;
}

function cancelledError() {
    return Object.assign(new Error("Müzik işlemi iptal edildi."), { code: "MUSIC_CANCELLED" });
}

function assertRevision(guildId, revision) {
    if (getPlaybackState(guildId).revision !== revision) throw cancelledError();
}

function getPlaybackRevision(guildId) {
    return getPlaybackState(guildId).revision;
}

function releasePlayback(guildId) {
    const state = getPlaybackState(guildId);
    const active = state.active;
    state.active = null;
    currentSongs.delete(guildId);
    if (active) {
        clearInterval(active.diagnosticTimer);
        active.cancel(cancelledError());
        active.controller.abort();
        if (active.child && active.child.exitCode === null && !active.child.killed) active.child.kill();
        active.child?.stdout.destroy();
        active.resource?.playStream.destroy();
    }
    state.suppressIdle = true;
    try { players.get(guildId)?.stop(true); }
    finally { state.suppressIdle = false; }
}

function destroyConnection(guildId) {
    const connection = connections.get(guildId);
    connections.delete(guildId);
    if (connection && connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
}

async function updateMusicPanel(guildId, channel) {
    if (channel) panelChannels.set(guildId, channel);
    const state = getPlaybackState(guildId);
    const current = getCurrentSong(guildId);
    const song = current || state.active?.song;
    const { createMusicPanel } = require("./musicPanel");
    const payload = createMusicPanel(song?.title, song?.url, getPlayer(guildId).state.status === AudioPlayerStatus.Paused, {
        status: state.active?.starting ? "loading" : current ? "playing" : "idle",
        queueLength: getQueue(guildId).length,
        loop: getLoop(guildId),
        notice: state.notice,
    });
    const oldPanel = getPanelMessage(guildId);
    if (oldPanel) {
        try {
            await oldPanel.edit(payload);
            return oldPanel;
        } catch (error) {
            if (error.code !== 10008 && !oldPanel.deleted) {
                console.error("Müzik paneli güncellenemedi:", error.code || error.message);
                return null;
            }
            panelMessages.delete(guildId);
        }
    }
    const textChannel = panelChannels.get(guildId);
    if (!textChannel) return null;
    try {
        await deleteOldMusicPanels(textChannel);
        const panel = await textChannel.send(payload);
        setPanelMessage(guildId, panel);
        return panel;
    } catch (error) {
        console.error("Müzik paneli oluşturulamadı:", error.code || error.message);
        return null;
    }
}

function refreshMusicPanel(guildId, channel) {
    return runMusicOperation(guildId, () => updateMusicPanel(guildId, channel));
}

function scheduleAdvance(guildId, active, error) {
    const state = getPlaybackState(guildId);
    if (state.active !== active || active.advancing) return;
    if (active.starting) {
        active.cancel(error || new Error("Ses akışı oynatma başlamadan sona erdi."));
        return;
    }
    active.advancing = true;
    if (error) {
        active.failed = true;
        state.notice = "Bir şarkı oynatılamadı; sıradaki şarkı deneniyor.";
        console.error("Müzik akışı hatası:", error.code || error.message);
    }
    const revision = state.revision;
    runMusicOperation(guildId, async () => {
        if (state.active !== active || state.revision !== revision) return;
        const song = getCurrentSong(guildId);
        releasePlayback(guildId);
        if (getLoop(guildId) && song && !active.failed) {
            try {
                await startSong(guildId, song, { fromHistory: true }, revision);
                return;
            } catch (loopError) {
                if (loopError.code === "MUSIC_CANCELLED") return;
                state.notice = "Döngüdeki şarkı oynatılamadı; sıradaki şarkı deneniyor.";
            }
        }
        if (song) addToHistory(guildId, song);
        await playNextInternal(guildId, revision);
    }).catch(error => {
        if (error.code !== "MUSIC_CANCELLED") console.error("Şarkı geçişi başarısız:", error.code || error.message);
    });
}

function failConnection(guildId, connection) {
    if (connections.get(guildId) !== connection) return;
    const state = getPlaybackState(guildId);
    state.revision++;
    state.connecting?.abort();
    releasePlayback(guildId);
    destroyConnection(guildId);
    state.notice = "Ses bağlantısı kesildi. Yeniden başlatmak için /play kullan.";
    refreshMusicPanel(guildId).catch(error => console.error("Bağlantı paneli güncellenemedi:", error.message));
}

async function joinChannelInternal(channel, revision) {
    const guildId = channel.guild.id;
    const state = getPlaybackState(guildId);
    assertRevision(guildId, revision);
    let connection = connections.get(guildId);
    if (connection?.state.status === VoiceConnectionStatus.Ready &&
        (connection.joinConfig.channelId === channel.id || getCurrentSong(guildId))) {
        connection.subscribe(getPlayer(guildId));
        return { connection, player: getPlayer(guildId) };
    }
    destroyConnection(guildId);
    const controller = new AbortController();
    state.connecting = controller;
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
        connection = joinVoiceChannel({
            channelId: channel.id, guildId,
            adapterCreator: channel.guild.voiceAdapterCreator, selfDeaf: true,
        });
        connections.set(guildId, connection);
        connection.on("error", error => {
            console.error("Ses bağlantısı hatası:", error.code || error.message);
            if (state.connecting === controller) controller.abort();
            else failConnection(guildId, connection);
        });
        connection.on(VoiceConnectionStatus.Disconnected, () => {
            if (state.connecting === controller) return;
            entersState(connection, VoiceConnectionStatus.Ready, 5_000)
                .catch(() => failConnection(guildId, connection));
        });
        connection.on(VoiceConnectionStatus.Destroyed, () => failConnection(guildId, connection));
        connection.subscribe(getPlayer(guildId));
        await entersState(connection, VoiceConnectionStatus.Ready, controller.signal);
        assertRevision(guildId, revision);
        return { connection, player: getPlayer(guildId) };
    } catch (error) {
        if (connections.get(guildId) === connection) {
            releasePlayback(guildId);
            destroyConnection(guildId);
        }
        assertRevision(guildId, revision);
        state.notice = "Ses kanalına bağlanılamadı. Kanal izinlerini kontrol edip yeniden dene.";
        await updateMusicPanel(guildId);
        throw error;
    } finally {
        clearTimeout(timer);
        if (state.connecting === controller) state.connecting = null;
    }
}

async function startSong(guildId, song, options = {}, revision = getPlaybackState(guildId).revision) {
    assertRevision(guildId, revision);
    const state = getPlaybackState(guildId);
    const previousSong = options.previousSong || getCurrentSong(guildId);
    releasePlayback(guildId);
    const player = getPlayer(guildId);
    let rejectStart;
    const startupFailure = new Promise((resolve, reject) => { rejectStart = reject; });
    startupFailure.catch(() => {});
    const active = { song, child: null, resource: null, starting: true, cancel: rejectStart, controller: new AbortController() };
    state.active = active;
    const fail = error => {
        if (state.active !== active) return;
        if (active.starting) rejectStart(error);
        else scheduleAdvance(guildId, active, error);
    };
    const timer = setTimeout(() => fail(new Error("Ses akışı başlatılırken zaman aşımı oluştu.")), 20_000);
    try {
        const child = spawn(path.join(__dirname, "..", "yt-dlp.exe"), [
            ...ytDlpArguments(options.cookieFile, diagnosticsEnabled()),
            "-f", "bestaudio", "-o", "-", "--", song.url,
        ], { windowsHide: true });
        active.child = child;
        const observer = observeYtDlp(child);
        if (diagnosticsEnabled()) {
            const startedAt = Date.now();
            active.diagnosticTimer = setInterval(() => {
                console.log("[Müzik ölçüm]", JSON.stringify({
                    elapsedMs: Date.now() - startedAt,
                    authentication: options.cookieFile ? "cookie-file" : "anonymous",
                    ...streamSnapshot(child, player, active.resource, observer),
                }));
            }, 10_000);
            active.diagnosticTimer.unref?.();
        }
        child.once("error", () => fail(sourceError("YTDLP_SPAWN_FAILED")));
        child.stdout.once("error", () => fail(sourceError("YTDLP_STREAM_FAILED")));
        child.once("close", code => {
            if (code !== 0) fail(observer.error(code));
        });
        const input = await Promise.race([demuxProbe(child.stdout), startupFailure]);
        assertRevision(guildId, revision);
        const resource = createAudioResource(input.stream, {
            inputType: input.type,
            inlineVolume: true,
            metadata: song,
        });
        active.resource = resource;
        resource.volume.setVolume(0.5);
        player.play(resource);
        await Promise.race([entersState(player, AudioPlayerStatus.Playing, active.controller.signal), startupFailure]);
        assertRevision(guildId, revision);
        if (state.active !== active) throw cancelledError();
        active.starting = false;
        currentSongs.set(guildId, song);
        state.notice = null;
        if (!options.fromHistory && previousSong && previousSong.url !== song.url) addToHistory(guildId, previousSong);
        await updateMusicPanel(guildId);
        assertRevision(guildId, revision);
        return song;
    } catch (error) {
        if (state.active === active) {
            releasePlayback(guildId);
            if (error.code !== "MUSIC_CANCELLED") state.notice = "Şarkı oynatılamadı. Yeniden deneyebilir veya başka bir şarkı seçebilirsin.";
        }
        // Retry only an explicit authentication failure, before audio starts.
        // Network/403/429/format errors never trigger cookie access.
        if (error.code === "YOUTUBE_AUTH_REQUIRED" && !options.cookieFile && !active.resource) {
            const cookieFile = getOptionalCookieFile();
            if (cookieFile) {
                console.log("YouTube oturum doğrulaması istiyor; isteğe bağlı harici çerez dosyasıyla bir kez deneniyor.");
                return startSong(guildId, song, { ...options, cookieFile, previousSong }, revision);
            }
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }
}

async function playNextInternal(guildId, revision) {
    assertRevision(guildId, revision);
    const queue = getQueue(guildId);
    while (queue.length) {
        try {
            return await startSong(guildId, queue.shift(), {}, revision);
        } catch (error) {
            if (error.code === "MUSIC_CANCELLED") throw error;
            console.error("Kuyruktaki şarkı oynatılamadı:", error.code || error.message);
        }
    }
    releasePlayback(guildId);
    if (getPlaybackState(guildId).notice) {
        getPlaybackState(guildId).notice = "Oynatılabilecek şarkı kalmadı. /play ile yeni bir şarkı ekleyebilirsin.";
        loops.delete(guildId);
        destroyConnection(guildId);
    }
    await updateMusicPanel(guildId);
    return null;
}

function enqueueSong(guildId, voiceChannel, song, textChannel, expectedRevision) {
    const revision = expectedRevision ?? getPlaybackState(guildId).revision;
    return runMusicOperation(guildId, async () => {
        assertRevision(guildId, revision);
        await joinChannelInternal(voiceChannel, revision);
        if (textChannel) panelChannels.set(guildId, textChannel);
        const queue = getQueue(guildId);
        queue.push(song);
        if (getCurrentSong(guildId)) {
            await updateMusicPanel(guildId);
            return { queued: true, position: queue.length };
        }
        const played = await playNextInternal(guildId, revision);
        if (!played) throw new Error("Kuyruktaki şarkılar oynatılamadı.");
        return { queued: false, song: played };
    });
}

function skipSong(guildId) {
    const state = getPlaybackState(guildId);
    const previous = getCurrentSong(guildId);
    state.revision++;
    const revision = state.revision;
    state.connecting?.abort();
    releasePlayback(guildId);
    if (previous) addToHistory(guildId, previous);
    return runMusicOperation(guildId, () => playNextInternal(guildId, revision));
}

function setPaused(guildId, paused) {
    return runMusicOperation(guildId, async () => {
        const player = getPlayer(guildId);
        const expected = paused ? AudioPlayerStatus.Playing : AudioPlayerStatus.Paused;
        if (!getCurrentSong(guildId) || player.state.status !== expected) return false;
        const changed = paused ? player.pause() : player.unpause();
        await updateMusicPanel(guildId);
        return changed !== false;
    });
}



// =====================================================
// 🎵 PLAYER AL
// =====================================================

function getPlayer(guildId) {
    if (!players.has(guildId)) {
        const player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Pause } });
        player.on(AudioPlayerStatus.Idle, () => {
            const state = getPlaybackState(guildId);
            if (!state.suppressIdle && state.active) scheduleAdvance(guildId, state.active);
        });
        player.on("error", error => {
            const active = getPlaybackState(guildId).active;
            if (!active || (error.resource && active.resource !== error.resource)) return;
            scheduleAdvance(guildId, active, error);
        });
        players.set(guildId, player);
    }
    return players.get(guildId);
}

function getQueue(guildId) {

    if (!queues.has(guildId)) {

        queues.set(
            guildId,
            []
        );

    }


    return queues.get(guildId);

}


// =====================================================
// 🎵 ŞU ANKİ ŞARKI
// =====================================================

function getCurrentSong(guildId) {

    return currentSongs.get(guildId);

}


// =====================================================
// 🎛️ PANEL MESAJI
// =====================================================

function setPanelMessage(
    guildId,
    message
) {

    panelMessages.set(
        guildId,
        message
    );

}


function getPanelMessage(guildId) {

    return panelMessages.get(guildId);

}


// =====================================================
// 🔁 DÖNGÜ
// =====================================================

function getLoop(guildId) {

    return loops.get(guildId) || false;

}


function toggleLoop(guildId) {

    const newValue =
        !getLoop(guildId);


    loops.set(
        guildId,
        newValue
    );


    return newValue;

}


// =====================================================
// ⏮️ GEÇMİŞ
// =====================================================

function getHistory(guildId) {

    if (!history.has(guildId)) {

        history.set(
            guildId,
            []
        );

    }


    return history.get(guildId);

}


function addToHistory(
    guildId,
    song
) {

    const list =
        getHistory(guildId);


    list.push(song);


    // Son 20 şarkıyı tut
    if (list.length > 20) {

        list.shift();

    }

}


// =====================================================
// 🗑️ ESKİ MÜZİK PANELLERİNİ TEMİZLE
// =====================================================

async function deleteOldMusicPanels(channel) {

    try {

        const messages =
            await channel.messages.fetch({
                limit: 100,
            });


        const oldPanels =
            messages.filter(message => {

                if (
                    message.author.id !==
                    message.client.user.id
                ) {

                    return false;

                }


                if (!message.embeds.length) {

                    return false;

                }


                const embed =
                    message.embeds[0];


                return (

                    embed.footer &&

                    embed.footer.text ===
                    "Hümayun Sarayı • Müzik Sistemi"

                );

            });


        for (
            const message of oldPanels.values()
        ) {

            try {

                await message.delete();


                console.log(
                    "🗑️ Eski müzik paneli silindi:",
                    message.id
                );


            } catch (err) {

                console.error(
                    "❌ Eski müzik paneli silinemedi:",
                    err.message
                );

            }

        }


    } catch (err) {

        console.error(
            "❌ Eski müzik panelleri temizlenemedi:",
            err
        );

    }

}


// =====================================================
// 🎙️ SES KANALINA KATIL
// =====================================================

async function joinChannel(channel) {
    const revision = getPlaybackState(channel.guild.id).revision;
    return runMusicOperation(channel.guild.id, () => joinChannelInternal(channel, revision));
}

async function playSong(guildId, song, options = {}) {
    const revision = getPlaybackState(guildId).revision;
    return runMusicOperation(guildId, async () => {
        try { return await startSong(guildId, song, options, revision); }
        catch (error) {
            if (error.code !== "MUSIC_CANCELLED" && !getQueue(guildId).length) {
                loops.delete(guildId);
                destroyConnection(guildId);
            }
            await updateMusicPanel(guildId);
            throw error;
        }
    });
}

async function playNext(guildId) {
    const revision = getPlaybackState(guildId).revision;
    return runMusicOperation(guildId, () => playNextInternal(guildId, revision));
}

async function playPrevious(guildId) {
    const revision = getPlaybackState(guildId).revision;
    return runMusicOperation(guildId, async () => {
        assertRevision(guildId, revision);
        const list = getHistory(guildId);
        if (!list.length) return null;
        const previous = list.pop();
        const current = getCurrentSong(guildId);
        if (current) getQueue(guildId).unshift(current);
        try { return await startSong(guildId, previous, { fromHistory: true }, revision); }
        catch (error) {
            if (error.code !== "MUSIC_CANCELLED") await playNextInternal(guildId, revision);
            throw error;
        }
    });
}

async function stopMusic(guildId, expectedRevision) {
    const state = getPlaybackState(guildId);
    if (expectedRevision !== undefined) assertRevision(guildId, expectedRevision);
    state.revision++;
    const revision = state.revision;
    state.connecting?.abort();
    getQueue(guildId).length = 0;
    loops.delete(guildId);
    history.delete(guildId);
    state.notice = "Müzik durduruldu. Hümayun ses kanalından ayrıldı.";
    releasePlayback(guildId);
    destroyConnection(guildId);
    await runMusicOperation(guildId, () => updateMusicPanel(guildId));
    return revision;
}

async function playPlaylist(guildId, voiceChannel, playlist, textChannel, expectedRevision) {
    if (!playlist?.songs?.length) return false;
    const revision = expectedRevision ?? getPlaybackState(guildId).revision;
    return runMusicOperation(guildId, async () => {
        assertRevision(guildId, revision);
        await joinChannelInternal(voiceChannel, revision);
        if (textChannel) panelChannels.set(guildId, textChannel);
        getQueue(guildId).push(...playlist.songs);
        if (!getCurrentSong(guildId)) return Boolean(await playNextInternal(guildId, revision));
        await updateMusicPanel(guildId);
        return true;
    });
}

module.exports = {

    getQueue,
    getPlayer,

    joinChannel,

    playSong,
    playNext,
    playPrevious,

    stopMusic,

    getCurrentSong,

    setPanelMessage,
    getPanelMessage,

    deleteOldMusicPanels,

    getHistory,

    getLoop,
    toggleLoop,

    playPlaylist,
    enqueueSong,
    skipSong,
    setPaused,
    refreshMusicPanel,
    getPlaybackRevision,

};
