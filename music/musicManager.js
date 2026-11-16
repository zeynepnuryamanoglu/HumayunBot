const {
    joinVoiceChannel,
    createAudioPlayer,
    createAudioResource,
    NoSubscriberBehavior,
    VoiceConnectionStatus,
    AudioPlayerStatus,
    StreamType,
    entersState,
} = require("@discordjs/voice");

const { spawn } = require("child_process");
const path = require("path");
const https = require("https");

https.globalAgent.maxHeaderSize = 32768;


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


// =====================================================
// 🎵 PLAYER AL
// =====================================================

function getPlayer(guildId) {

    if (!players.has(guildId)) {

        const player = createAudioPlayer({
            behaviors: {
                noSubscriber:
                    NoSubscriberBehavior.Pause,
            },
        });


        // =====================================================
        // ⏭️ ŞARKI BİTTİĞİNDE
        // =====================================================

        player.on(
            AudioPlayerStatus.Idle,
            async () => {

                try {

                    const currentSong =
                        getCurrentSong(guildId);


                    // 🔁 DÖNGÜ
                    if (
                        getLoop(guildId) &&
                        currentSong
                    ) {

                        console.log(
                            "🔁 Şarkı tekrar ediliyor:",
                            currentSong.title
                        );


                        await playSong(
                            guildId,
                            currentSong,
                            {
                                fromHistory: true,
                                loop: true,
                            }
                        );


                        return;

                    }


                    // ⏭️ SIRADAKİ ŞARKI
                    await playNext(guildId);


                } catch (err) {

                    console.error(
                        "❌ Sıradaki şarkı çalınamadı:",
                        err
                    );

                }

            }
        );


        players.set(
            guildId,
            player
        );

    }


    return players.get(guildId);

}


// =====================================================
// 📋 KUYRUK
// =====================================================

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

    const guildId =
        channel.guild.id;


    // Zaten bağlantı varsa
    if (connections.has(guildId)) {

        const connection =
            connections.get(guildId);


        const player =
            getPlayer(guildId);


        connection.subscribe(player);


        return {
            connection,
            player,
        };

    }


    const connection =
        joinVoiceChannel({

            channelId:
                channel.id,

            guildId:
                guildId,

            adapterCreator:
                channel.guild.voiceAdapterCreator,

            selfDeaf:
                true,

        });


    connections.set(
        guildId,
        connection
    );


    const player =
        getPlayer(guildId);


    connection.subscribe(player);


    await entersState(

        connection,

        VoiceConnectionStatus.Ready,

        15_000

    );


    return {

        connection,

        player,

    };

}


// =====================================================
// 🎵 ŞARKI ÇAL
// =====================================================

async function playSong(
    guildId,
    song,
    options = {}
) {

    const player =
        getPlayer(guildId);


    // =====================================================
    // ⏮️ GEÇMİŞE EKLE
    // =====================================================

    if (!options.fromHistory) {

        const currentSong =
            getCurrentSong(guildId);


        if (

            currentSong &&

            currentSong.url !==
            song.url

        ) {

            addToHistory(
                guildId,
                currentSong
            );

        }

    }


    // Şu anki şarkıyı kaydet
    currentSongs.set(
        guildId,
        song
    );


    console.log(
        "🎵 yt-dlp ile ses alınıyor:",
        song.url
    );


    const ytDlpPath =
        path.join(

            __dirname,

            "..",

            "yt-dlp.exe"

        );


    const ytDlp = spawn(
    ytDlpPath,
    [
        "--js-runtimes",
        "node",
        "--remote-components",
        "ejs:npm",
        "--cookies-from-browser",
        "opera:C:\\Users\\Administrator\\AppData\\Roaming\\Opera Software\\Opera GX Stable",
        "-f",
        "bestaudio",
        "-o",
        "-",
        song.url,
    ],
    {
        windowsHide: true,
    }
);


    ytDlp.stderr.on(
        "data",
        data => {

            console.log(
                "yt-dlp:",
                data.toString().trim()
            );

        }
    );


    ytDlp.on(
        "error",
        err => {

            console.error(
                "❌ yt-dlp çalıştırılamadı:",
                err
            );

        }
    );


    const resource =
        createAudioResource(

            ytDlp.stdout,

            {

                inputType:
                    StreamType.WebmOpus,

                inlineVolume:
                    true,

            }

        );


    resource.volume.setVolume(0.5);


    player.play(resource);


    await entersState(

        player,

        AudioPlayerStatus.Playing,

        15_000

    );


    console.log(
        "🎵 Şarkı çalmaya başladı:",
        song.title
    );

}


// =====================================================
// ⏭️ SONRAKİ ŞARKI
// =====================================================

async function playNext(guildId) {

    const queue =
        getQueue(guildId);


    // Kuyruk boşsa
    if (queue.length === 0) {

        currentSongs.delete(guildId);


        console.log(
            "📭 Kuyruk boş."
        );


        return;

    }


    // İlk şarkıyı al
    const nextSong =
        queue.shift();


    console.log(
        "⏭️ Sıradaki şarkı:",
        nextSong.title
    );


    await playSong(
        guildId,
        nextSong
    );


    // =====================================================
    // 🎛️ PANELİ GÜNCELLE
    // =====================================================

    const panel =
        getPanelMessage(guildId);


    if (panel) {

        try {

            const {
                createMusicPanel,
            } = require("./musicPanel");


            await panel.edit(

                createMusicPanel(

                    nextSong.title,

                    nextSong.url,

                    false

                )

            );


            console.log(
                "🎛️ Müzik paneli güncellendi."
            );


        } catch (err) {

            console.error(
                "❌ Müzik paneli güncellenemedi:",
                err
            );

        }

    }

}


// =====================================================
// ⏮️ ÖNCEKİ ŞARKI
// =====================================================

async function playPrevious(guildId) {

    const list =
        getHistory(guildId);


    if (list.length === 0) {

        console.log(
            "⏮️ Geçmişte önceki şarkı yok."
        );


        return null;

    }


    // Geçmişteki son şarkı
    const previousSong =
        list.pop();


    const currentSong =
        getCurrentSong(guildId);


    // Mevcut şarkıyı kuyruğun başına koy
    if (currentSong) {

        const queue =
            getQueue(guildId);


        queue.unshift(currentSong);

    }


    console.log(
        "⏮️ Önceki şarkıya dönülüyor:",
        previousSong.title
    );


    await playSong(

        guildId,

        previousSong,

        {
            fromHistory: true,
        }

    );


    // =====================================================
    // 🎛️ PANELİ GÜNCELLE
    // =====================================================

    const panel =
        getPanelMessage(guildId);


    if (panel) {

        try {

            const {
                createMusicPanel,
            } = require("./musicPanel");


            await panel.edit(

                createMusicPanel(

                    previousSong.title,

                    previousSong.url,

                    false

                )

            );


        } catch (err) {

            console.error(
                "❌ Önceki şarkı paneli güncellenemedi:",
                err
            );

        }

    }


    return previousSong;

}


// =====================================================
// ⏹️ MÜZİĞİ DURDUR
// =====================================================

async function stopMusic(guildId) {

    const player =
        getPlayer(guildId);


    const queue =
        getQueue(guildId);


    // Müziği durdur
    player.stop(true);


    // Kuyruğu temizle
    queue.length = 0;


    // Mevcut şarkıyı sil
    currentSongs.delete(guildId);


    // Geçmişi temizle
    if (history.has(guildId)) {

        history.delete(guildId);

    }


    // Döngüyü kapat
    loops.delete(guildId);


    // Ses bağlantısını kapat
    const connection =
        connections.get(guildId);


    if (connection) {

        connection.destroy();


        connections.delete(guildId);


        console.log(
            "🔌 Bot ses kanalından ayrıldı."
        );

    }


    console.log(
        "⏹️ Müzik tamamen durduruldu."
    );

}


async function playPlaylist(
    guildId,
    voiceChannel,
    playlist,
    textChannel
) {

    if (
        !playlist ||
        !playlist.songs ||
        playlist.songs.length === 0
    ) {
        return false;
    }

    // 🎙️ Ses kanalına bağlan
    await joinChannel(voiceChannel);

    const queue = getQueue(guildId);

    // Playlist şarkılarını kuyruğa ekle
    queue.push(...playlist.songs);

    const player = getPlayer(guildId);

    // 🎵 Şu anda müzik çalmıyorsa ilk şarkıyı başlat
    if (
        player.state.status !== "playing" &&
        player.state.status !== "paused"
    ) {

        await playNext(guildId);

        const currentSong = getCurrentSong(guildId);

        if (currentSong && textChannel) {

            const {
                createMusicPanel,
            } = require("./musicPanel");

            const oldPanel =
                getPanelMessage(guildId);

            try {

                // Eski panel varsa güncelle
                if (oldPanel) {

                    await oldPanel.edit(
                        createMusicPanel(
                            currentSong.title,
                            currentSong.url,
                            false
                        )
                    );

                } else {

                    // 🧹 Eski kalmış panelleri temizle
                    await deleteOldMusicPanels(
                        textChannel
                    );

                    // 🎛️ Yeni panel oluştur
                    const newPanel =
                        await textChannel.send(
                            createMusicPanel(
                                currentSong.title,
                                currentSong.url,
                                false
                            )
                        );

                    setPanelMessage(
                        guildId,
                        newPanel
                    );

                }

            } catch (err) {

                console.error(
                    "❌ Playlist paneli oluşturulamadı:",
                    err
                );

            }

        }

    }

    return true;

}


// =====================================================
// 📤 EXPORT
// =====================================================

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

};