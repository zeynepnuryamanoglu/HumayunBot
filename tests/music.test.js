const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const http = require("node:http");
const { Duplex, PassThrough } = require("node:stream");
const { EventEmitter } = require("node:events");

const root = path.join(__dirname, "..");
function load(file, dependencies, extra = {}) {
    const context = {
        module: { exports: {} }, __dirname: path.dirname(path.join(root, file)),
        require(name) {
            if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
            return dependencies[name];
        },
        console: { log() {}, warn() {}, error() {} },
        setTimeout, clearTimeout, setInterval, clearInterval,
        process: { execPath: process.execPath, env: {} }, Buffer, URL, AbortController, ...extra,
    };
    vm.runInNewContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
    return context.module.exports;
}

const externalCookiePath = path.join(path.parse(root).root, "HumayunBot-test-secrets", "youtube.txt");
function supportHarness(options = {}) {
    const metadataCalls = [];
    const env = { ...options.env };
    const support = load("music/ytDlpSupport.js", {
        path,
        fs: {
            constants: { R_OK: 4, W_OK: 2 },
            realpathSync: p => { metadataCalls.push(p); return options.resolvePath ? options.resolvePath(p) : p; },
            statSync: () => ({ size: 100, isFile: () => true }),
            accessSync: () => {},
            readFileSync: () => { throw new Error("Cookie contents must never be read by the helper"); },
        },
    }, { process: { execPath: process.execPath, env } });
    return { support, metadataCalls, env };
}

test("installed play-dl request reproduces HPE_HEADER_OVERFLOW without a network or cookies", async () => {
    const source = fs.readFileSync(path.join(root, "node_modules/play-dl/dist/index.js"), "utf8");
    const start = source.indexOf("function re(");
    const end = source.indexOf('a(re,"https_getter")', start);
    assert.ok(start > 0 && end > start);
    let defaultLimit;
    const request = vm.runInNewContext(`${source.slice(start, end)}; re`, {
        Qe: { URL }, He: { request(options, callback) {
            defaultLimit = options.maxHeaderSize;
            const socket = new Duplex({ read() {}, write(chunk, encoding, done) { done(); } });
            const agent = new http.Agent();
            agent.createConnection = () => socket;
            const req = http.request({ ...options, host: "example.invalid", agent }, callback);
            req.once("finish", () => socket.push(
                `HTTP/1.1 200 OK\r\nX-Large: ${"x".repeat(20_000)}\r\nContent-Length: 2\r\n\r\nOK`
            ));
            return req;
        } },
    });
    await assert.rejects(request("https://www.youtube.com/results?search_query=test"), {
        code: "HPE_HEADER_OVERFLOW",
    });
    assert.equal(defaultLimit, undefined);
});

function resolverHarness(play, output = { title: "Fallback", id: "abcdefghijk" }, exitCode = 0, options = {}) {
    const calls = [];
    const children = [];
    const cookieSupport = supportHarness({ env: options.env });
    const resolver = load("music/youtubeResolver.js", {
        "play-dl": play, path,
        "./ytDlpSupport": cookieSupport.support,
        child_process: { spawn(exe, args) {
            calls.push(args);
            const child = new EventEmitter();
            child.exitCode = null;
            child.kill = () => { child.killed = true; };
            child.stdout = new PassThrough();
            child.stderr = new PassThrough();
            children.push(child);
            const outcome = options.outcomes?.[children.length - 1];
            if (options.hang) return child;
            setImmediate(() => {
                if (options.emitError) { child.emit("error", new Error("SPAWN_FAILED")); return; }
                if (outcome === "auth") {
                    child.stderr.write("ERROR: Sign in to confirm your age. Authorization: TEST_SESSION_SECRET\n");
                    child.exitCode = 1; child.emit("close", 1); return;
                }
                const bytes = Buffer.from(JSON.stringify(output));
                if (options.splitUnicode) {
                    const index = bytes.indexOf(Buffer.from("ü")) + 1;
                    child.stdout.write(bytes.subarray(0, index));
                    child.stdout.end(bytes.subarray(index));
                } else child.stdout.end(bytes);
                child.exitCode = exitCode;
                child.emit("close", exitCode);
            });
            return child;
        } },
    }, options.hang ? { setTimeout: fn => setTimeout(fn, 5) } : {});
    return { ...resolver, calls, children, cookieSupport };
}

test("YouTube name search keeps play-dl and canonicalizes the song", async () => {
    const h = resolverHarness({ yt_validate: () => "search", search: async () => [
        { title: "Song", url: "https://www.youtube.com/watch?v=abcdefghijk&list=example" },
    ] });
    const song = await h.resolveSong("song name");
    assert.equal(song.title, "Song");
    assert.equal(song.url, "https://www.youtube.com/watch?v=abcdefghijk");
    assert.equal(h.calls.length, 0);
});

test("direct link obtains a title without deciphering audio signatures", async () => {
    const h = resolverHarness({ yt_validate: () => "video", video_basic_info: async () => ({
        video_details: { title: "Actual title", url: "https://youtu.be/abcdefghijk" },
    }) });
    assert.equal((await h.resolveSong("https://youtu.be/abcdefghijk")).title, "Actual title");
    assert.equal(h.calls.length, 0);
});

for (const isVideo of [false, true]) {
    test(`header overflow retries only the failing ${isVideo ? "info" : "search"} operation through yt-dlp`, async () => {
        const fail = async () => { throw Object.assign(new Error("Parse Error"), { code: "HPE_HEADER_OVERFLOW" }); };
        const h = resolverHarness({ yt_validate: () => isVideo ? "video" : "search", search: fail, video_basic_info: fail });
        const query = isVideo ? "https://youtu.be/abcdefghijk" : "song name";
        const song = await h.resolveSong(query);
        assert.equal(song.title, "Fallback");
        assert.equal(h.calls.length, 1);
        assert.equal(h.calls[0].at(-1), isVideo ? query : "ytsearch1:song name");
        assert.ok(h.calls[0].includes("--no-playlist"));
    });
}

test("ordinary YouTube errors are not hidden by the header fallback", async () => {
    const h = resolverHarness({ yt_validate: () => "search", search: async () => { throw new Error("Unavailable"); } });
    await assert.rejects(h.resolveSong("test"), /Unavailable/);
    assert.equal(h.calls.length, 0);
});

test("failed yt-dlp metadata exits reject instead of reporting success", async () => {
    const h = resolverHarness({ yt_validate: () => "search", search: async () => {
        throw Object.assign(new Error(), { code: "HPE_HEADER_OVERFLOW" });
    } }, {}, 1);
    await assert.rejects(h.resolveSong("test"), { code: "YTDLP_EXIT_FAILED" });
});

const song = n => ({ title: `Song ${n}`, url: `https://www.youtube.com/watch?v=${String(n).padStart(11, "0")}` });
const tick = () => new Promise(resolve => setImmediate(resolve));
async function flush() { for (let i = 0; i < 12; i++) await tick(); }

function musicHarness(options = {}) {
    const children = [], connections = [], resources = [], panels = [];
    const logs = [];
    const cookieSupport = supportHarness({ env: options.env });
    const badUrls = new Set(options.badUrls || []);
    const statuses = { Idle: "idle", Playing: "playing", Paused: "paused" };
    const voiceStatuses = { Ready: "ready", Disconnected: "disconnected", Destroyed: "destroyed" };
    let failJoin = options.failJoin || false;
    function transition(target, status, resource) {
        const previous = target.state;
        target.state = { status, resource };
        target.emit("stateChange", previous, target.state);
        target.emit(status, previous, target.state);
    }
    const voice = {
        AudioPlayerStatus: statuses, VoiceConnectionStatus: voiceStatuses,
        NoSubscriberBehavior: { Pause: "pause" },
        createAudioPlayer() {
            const player = new EventEmitter();
            player.state = { status: "idle" };
            player.play = resource => transition(player, "playing", resource);
            player.stop = () => { if (player.state.status !== "idle") transition(player, "idle"); };
            player.pause = () => transition(player, "paused", player.state.resource);
            player.unpause = () => transition(player, "playing", player.state.resource);
            return player;
        },
        joinVoiceChannel(config) {
            const connection = new EventEmitter();
            connection.joinConfig = config;
            connection.state = { status: failJoin || options.holdJoin ? "connecting" : "ready" };
            connection.subscribe = () => {};
            connection.destroy = () => transition(connection, "destroyed");
            connections.push(connection);
            return connection;
        },
        entersState(target, status, timeout) {
            if (target.state.status === status) return Promise.resolve(target);
            if (failJoin) { failJoin = false; return Promise.reject(new Error("JOIN_TIMEOUT")); }
            return new Promise((resolve, reject) => {
                const ready = () => { timeout?.removeEventListener?.("abort", abort); resolve(target); };
                const abort = () => { target.off(status, ready); reject(new Error("ABORTED")); };
                target.once(status, ready);
                timeout?.addEventListener?.("abort", abort, { once: true });
                if (timeout?.aborted) abort();
            });
        },
        demuxProbe: stream => stream.probe,
        createAudioResource(stream, config) {
            const resource = { playStream: new PassThrough(), volume: { setVolume() {} }, ...config };
            resources.push(resource);
            return resource;
        },
    };
    const channel = { id: "text", messages: { fetch: async () => ({ filter: () => new Map() }) },
        async send(payload) {
            const message = { payload, edits: [], async edit(next) { this.payload = next; this.edits.push(next); return this; } };
            panels.push(message);
            return message;
        } };
    const voiceChannel = { id: "voice", guild: { id: "guild", voiceAdapterCreator: {} } };
    const music = load("music/musicManager.js", {
        "@discordjs/voice": voice, path,
        "./ytDlpSupport": cookieSupport.support,
        "./musicPanel": { createMusicPanel: (title, url, paused, state) => ({ title, url, paused, ...state }) },
        child_process: { spawn(exe, args) {
            if (options.spawnError) throw new Error("SPAWN_FAILED");
            const child = new EventEmitter();
            child.args = args;
            child.exitCode = null;
            child.killed = false;
            child.stdout = new PassThrough();
            child.stderr = new PassThrough();
            let resolveProbe;
            child.stdout.probe = new Promise(resolve => { resolveProbe = resolve; });
            child.release = () => resolveProbe({ stream: child.stdout, type: options.inputType || "webm/opus" });
            child.kill = () => { child.killed = true; child.emit("close", null, "SIGTERM"); };
            children.push(child);
            const outcome = options.outcomes?.[children.length - 1];
            setImmediate(() => {
                if (outcome && outcome !== "success") {
                    const errors = {
                        auth: "ERROR: Sign in to confirm you're not a bot. Cookie: TEST_SESSION_SECRET",
                        forbidden: "ERROR: HTTP Error 403: Forbidden",
                        rate: "ERROR: HTTP Error 429: Too Many Requests",
                        network: "ERROR: connection timed out",
                    };
                    child.stderr.write((errors[outcome] || "ERROR: TEST_SESSION_SECRET") + "\n");
                    child.exitCode = 1; child.emit("close", 1);
                }
                else if (badUrls.has(args.at(-1))) { child.exitCode = 1; child.emit("close", 1); }
                else if (!options.holdProbe) child.release();
            });
            return child;
        } },
    }, {
        console: Object.fromEntries(["log", "warn", "error"].map(level => [level, (...args) => logs.push(args.map(String).join(" "))])),
        ...(options.fastStartup ? { setTimeout: (fn, ms) => setTimeout(fn, ms === 20_000 ? 5 : ms) } : {}),
        ...options.timerTools,
    });
    return { music, children, connections, resources, panels, channel, voiceChannel, transition, logs, cookieSupport };
}

test("natural completion advances the queue, then renders an empty panel", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1), h.channel);
    await h.music.enqueueSong("guild", h.voiceChannel, song(2), h.channel);
    assert.equal(h.panels[0].payload.queueLength, 1);
    h.music.getPlayer("guild").stop();
    await flush();
    assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
    assert.equal(h.music.getHistory("guild")[0].title, "Song 1");
    h.music.getPlayer("guild").stop();
    await flush();
    assert.equal(h.music.getCurrentSong("guild"), undefined);
    assert.equal(h.panels[0].payload.status, "idle");
    assert.equal(h.panels[0].payload.queueLength, 0);
});

test("stop clears queue and loop before Idle can start another child", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1), h.channel);
    await h.music.enqueueSong("guild", h.voiceChannel, song(2), h.channel);
    h.music.toggleLoop("guild");
    await h.music.stopMusic("guild");
    await flush();
    assert.equal(h.children.length, 1);
    assert.equal(h.children[0].killed, true);
    assert.equal(h.music.getQueue("guild").length, 0);
    assert.equal(h.music.getLoop("guild"), false);
    assert.equal(h.connections[0].state.status, "destroyed");
    assert.equal(h.panels[0].payload.status, "idle");
});

test("skip bypasses loop once; natural completion still repeats the new song", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1), h.channel);
    await h.music.enqueueSong("guild", h.voiceChannel, song(2), h.channel);
    h.music.toggleLoop("guild");
    await h.music.skipSong("guild");
    assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
    assert.equal(h.children[0].killed, true);
    h.music.getPlayer("guild").stop();
    await flush();
    assert.equal(h.children.length, 3);
    assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
});

for (const inputType of ["webm/opus", "ogg/opus", "arbitrary"]) {
    test(`detected ${inputType} is passed to createAudioResource`, async () => {
        const h = musicHarness({ inputType });
        await h.music.enqueueSong("guild", h.voiceChannel, song(1));
        assert.equal(h.resources[0].inputType, inputType);
        assert.ok(h.children[0].args.includes("--no-playlist"));
    });
}

test("bad playlist entries are skipped in memory without changing playlist data", async () => {
    const h = musicHarness({ badUrls: [song(1).url] });
    const playlist = { songs: [song(1), song(2)] };
    const before = JSON.stringify(playlist);
    assert.equal(await h.music.playPlaylist("guild", h.voiceChannel, playlist, h.channel), true);
    assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
    assert.equal(h.children[0].killed, false);
    assert.equal(JSON.stringify(playlist), before);
});

test("failed start clears current song and permits a later play", async () => {
    const h = musicHarness({ badUrls: [song(1).url] });
    await assert.rejects(h.music.enqueueSong("guild", h.voiceChannel, song(1), h.channel));
    assert.equal(h.music.getCurrentSong("guild"), undefined);
    await h.music.enqueueSong("guild", h.voiceChannel, song(2), h.channel);
    assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
});

for (const source of ["child", "player"]) {
    test(`${source} runtime error recovers to the queue and does not loop the failed song`, async () => {
        const h = musicHarness();
        await h.music.enqueueSong("guild", h.voiceChannel, song(1));
        await h.music.enqueueSong("guild", h.voiceChannel, song(2));
        h.music.toggleLoop("guild");
        if (source === "child") h.children[0].emit("close", 1);
        else h.music.getPlayer("guild").emit("error", Object.assign(new Error("DECODE"), { resource: h.resources[0] }));
        await flush();
        assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
        assert.equal(h.children.length, 2);
    });
}

test("stop cancels a pending demux probe and stale callbacks cannot restart playback", async () => {
    const h = musicHarness({ holdProbe: true });
    const playing = h.music.enqueueSong("guild", h.voiceChannel, song(1));
    const rejected = assert.rejects(playing, { code: "MUSIC_CANCELLED" });
    await tick();
    await h.music.stopMusic("guild");
    await rejected;
    h.children[0].release();
    await flush();
    assert.equal(h.children[0].killed, true);
    assert.equal(h.music.getCurrentSong("guild"), undefined);
    assert.equal(h.children.length, 1);
});

test("concurrent play requests produce one active song and preserve queue order", async () => {
    const h = musicHarness();
    await Promise.all([1, 2, 3].map(n => h.music.enqueueSong("guild", h.voiceChannel, song(n), h.channel)));
    assert.equal(h.children.length, 1);
    assert.equal(h.music.getQueue("guild").map(x => x.title).join(","), "Song 2,Song 3");
    assert.equal(h.panels.length, 1);
});

test("voice readiness failure destroys the connection and allows a fresh attempt", async () => {
    const h = musicHarness({ failJoin: true });
    await assert.rejects(h.music.enqueueSong("guild", h.voiceChannel, song(1)), /JOIN_TIMEOUT/);
    assert.equal(h.connections[0].state.status, "destroyed");
    assert.equal(h.children.length, 0);
    await h.music.enqueueSong("guild", h.voiceChannel, song(2));
    assert.equal(h.connections.length, 2);
    assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
});

test("unexpected voice destruction cleans audio resources and leaves remaining queue available", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1), h.channel);
    await h.music.enqueueSong("guild", h.voiceChannel, song(2), h.channel);
    h.connections[0].destroy();
    await flush();
    assert.equal(h.children[0].killed, true);
    assert.equal(h.music.getCurrentSong("guild"), undefined);
    assert.equal(h.music.getQueue("guild").length, 1);
    assert.equal(h.panels[0].payload.status, "idle");
});

test("synchronous spawn failure is contained", async () => {
    const h = musicHarness({ spawnError: true });
    await assert.rejects(h.music.enqueueSong("guild", h.voiceChannel, song(1)));
    await flush();
    assert.equal(h.music.getCurrentSong("guild"), undefined);
});

test("pause/resume preserve queue and refresh the same panel", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1), h.channel);
    await h.music.enqueueSong("guild", h.voiceChannel, song(2), h.channel);
    assert.equal(await h.music.setPaused("guild", true), true);
    assert.equal(h.panels[0].payload.paused, true);
    assert.equal(h.music.getQueue("guild").length, 1);
    assert.equal(await h.music.setPaused("guild", false), true);
    assert.equal(h.panels[0].payload.paused, false);
    assert.equal(h.children.length, 1);
});

test("deleted music panel is recreated without interrupting audio", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1), h.channel);
    h.panels[0].edit = async () => { throw Object.assign(new Error("Unknown Message"), { code: 10008 }); };
    await h.music.enqueueSong("guild", h.voiceChannel, song(2), h.channel);
    assert.equal(h.panels.length, 2);
    assert.equal(h.panels[1].payload.queueLength, 1);
    assert.equal(h.children.length, 1);
});

const discord = require("discord.js");
function interactionHarness(overrides = {}) {
    let pendingSongs = new Map();
    const playlists = { list: { name: "Shared", songs: [], createdBy: { username: "owner" } } };
    const resolved = [], added = [];
    const deps = {
        "discord.js": discord,
        "../game/gamePanel": {}, "../game/gameManager": {}, "../game/adventureManager": {},
        "../game/adventurePanel": {}, "../game/shopPanel": {}, "../game/shopManager": {},
        "../music/musicManager": overrides.music || {},
        "../music/youtubeResolver": { resolveSong: async query => { resolved.push(query); return { ...song(1), title: query }; } },
        "../commands/playlist": { pendingSongs },
        "../music/playlistManager": {
            getPlaylists: () => playlists,
            getPlaylist: id => playlists[id],
            addSongToPlaylist: (id, value) => { if (!playlists[id]) return false; playlists[id].songs.push(value); added.push(value); return true; },
        },
    };
    const event = load("events/interactionCreate.js", deps);
    const command = load("commands/playlist.js", { "discord.js": discord, "../music/playlistManager": deps["../music/playlistManager"] });
    pendingSongs = command.pendingSongs;
    deps["../commands/playlist"].pendingSongs = pendingSongs;
    function interaction(customId, type = "select") {
        const calls = [];
        const i = {
            id: "request", customId, calls, guild: { id: "guild" }, user: { id: "user" }, values: ["list"],
            member: { voice: { channel: overrides.voiceChannel } }, channel: overrides.channel,
            deferred: false, replied: false,
            isButton: () => type === "button", isStringSelectMenu: () => type === "select",
            isModalSubmit: () => type === "modal", isChatInputCommand: () => false,
            options: { getSubcommand: () => "ekle", getString: () => "Query one" },
            fields: { getTextInputValue: () => "Modal song" },
        };
        for (const method of ["reply", "editReply", "update", "followUp", "showModal", "deferReply", "deferUpdate"]) {
            i[method] = async payload => {
                calls.push({ method, payload });
                if (method.startsWith("defer")) i.deferred = true;
                else if (["reply", "update", "showModal"].includes(method)) i.replied = true;
            };
        }
        return i;
    }
    return { event, command, interaction, pendingSongs, playlists, resolved, added, deps };
}

test("slash playlist requests stay independent and selected song is added exactly once", async () => {
    const h = interactionHarness();
    const first = h.interaction(), second = h.interaction();
    second.id = "request-two";
    second.options.getString = () => "Query two";
    await h.command.execute(first);
    await h.command.execute(second);
    assert.equal(h.pendingSongs.size, 2);
    const menu = first.calls[0].payload.components[0].toJSON().components[0];
    assert.equal(menu.custom_id, "slash_playlist_select_add_song:request");
    const select = h.interaction(menu.custom_id);
    await h.event.execute(select);
    assert.equal(h.added[0].title, "Query one");
    assert.equal(select.calls[0].method, "deferUpdate");
    await h.event.execute(h.interaction(menu.custom_id));
    assert.equal(h.added.length, 1);
    await h.event.execute(h.interaction("slash_playlist_select_add_song:request-two"));
    assert.equal(h.added[1].title, "Query two");
});

for (const mismatch of ["expired", "user", "guild"]) {
    test(`playlist selection rejects ${mismatch} requests without metadata calls`, async () => {
        const h = interactionHarness();
        h.pendingSongs.set("request", {
            query: "test", userId: mismatch === "user" ? "other" : "user",
            guildId: mismatch === "guild" ? "other" : "guild",
            expiresAt: Date.now() + (mismatch === "expired" ? -1 : 60000),
        });
        const select = h.interaction("slash_playlist_select_add_song:request");
        await h.event.execute(select);
        assert.equal(h.added.length, 0);
        assert.equal(h.resolved.length, 0);
        assert.equal(select.calls[0].method, "reply");
    });
}

test("existing playlist modal shares the resolver and preserves the stored song shape", async () => {
    const h = interactionHarness();
    const modal = h.interaction("playlist_add_song_modal:list", "modal");
    await h.event.execute(modal);
    assert.equal(h.resolved[0], "Modal song");
    assert.equal(Object.keys(h.added[0]).sort().join(","), "title,url");
    assert.equal(modal.calls.at(-1).method, "editReply");
});

test("music controls and playlist buttons invoke the serialized manager", async () => {
    const h = musicHarness();
    const e = interactionHarness({ music: h.music, voiceChannel: h.voiceChannel, channel: h.channel });
    e.playlists.list.songs = [song(1), song(2)];
    await e.event.execute(e.interaction("playlist_play_queue:list", "button"));
    assert.equal(h.music.getCurrentSong("guild").title, "Song 1");
    assert.equal(h.panels.length, 1);
    await e.event.execute(e.interaction("music_pause", "button"));
    assert.equal(h.panels[0].payload.paused, true);
    await e.event.execute(e.interaction("music_resume", "button"));
    await e.event.execute(e.interaction("music_loop", "button"));
    assert.equal(h.panels[0].payload.loop, true);
    await e.event.execute(e.interaction("music_skip", "button"));
    assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
    await e.event.execute(e.interaction("music_stop", "button"));
    assert.equal(h.music.getCurrentSong("guild"), undefined);
    assert.equal(h.children.length, 2);
});

test("playlist disk failures throw, and corrupt JSON is never overwritten", () => {
    let writes = 0;
    const manager = load("music/playlistManager.js", { path, fs: {
        existsSync: () => true,
        readFileSync: () => JSON.stringify({ list: { name: "Shared", songs: [] } }),
        writeFileSync: () => { writes++; throw new Error("DISK_FAILURE"); },
    } });
    assert.throws(() => manager.addSongToPlaylist("list", song(1)), /DISK_FAILURE/);
    const corrupt = load("music/playlistManager.js", { path, fs: {
        existsSync: () => true, readFileSync: () => "{broken",
        writeFileSync: () => { writes++; },
    } });
    assert.throws(() => corrupt.addSongToPlaylist("list", song(1)));
    assert.equal(writes, 1);
});

test("music panels serialize with existing button IDs and truthful idle/paused states", () => {
    const panel = load("music/musicPanel.js", { "discord.js": discord });
    const idle = panel.createMusicPanel(undefined, undefined, false, { status: "idle", queueLength: 0 });
    assert.match(idle.embeds[0].toJSON().description, /çalan bir şarkı yok/);
    const ids = idle.components.flatMap(r => r.toJSON().components.map(b => b.custom_id));
    assert.equal(ids.join(","), "music_playlist,music_pause,music_skip,music_stop,music_queue,music_loop,music_lyrics");
    const paused = panel.createMusicPanel("Song", song(1).url, true, { queueLength: 2, loop: true });
    assert.match(paused.embeds[0].toJSON().description, /Duraklatıldı/);
    assert.equal(paused.components[0].toJSON().components[1].custom_id, "music_resume");
});

test("slash definitions and all game interaction code remain unchanged", () => {
    const digest = value => crypto.createHash("sha256").update(value).digest("hex");
    // Frozen phase-one command schemas avoid depending on excluded backup files.
    const commandSchemaDigests = new Map([
        ["commands/general/play.js", "689495b5d9605a80cda005f3278c0c2eb97624953712cf28a2deec49a9dfaa71"],
        ["commands/playlist.js", "76362c0aed8959459fd5cb1bda452691a98f554cdec05e61fd906e3436a21709"],
    ]);
    for (const [file, expectedDigest] of commandSchemaDigests) {
        const deps = new Proxy({ "discord.js": discord }, { has: () => true, get: (t, k) => t[k] || {} });
        const after = load(file, deps).data.toJSON();
        assert.equal(digest(JSON.stringify(after)), expectedDigest, `${file} slash schema changed`);
    }
    const read = file => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
    const after = read("events/interactionCreate.js");
    const game = src => src.slice(src.indexOf('            if (interaction.customId === "game_profile")'),
        src.indexOf('            if (interaction.customId === "music_playlist")')).replace(/\s+try \{\s*$/, "").trim();
    assert.equal(digest(game(after)), "fa4f693842a3853d6fc9d960d3776197a23a84ae86c254be454fa8b0b6985532",
        "game interaction code changed");
    const dispatch = src => src.slice(src.indexOf("if (!interaction.isChatInputCommand()) return;")).trim();
    assert.equal(digest(dispatch(after)), "e3f5c56a5d47f3c19a44bf7068f5ca4fed3217bb2dd46ab98e43ae8427868324",
        "slash command dispatch changed");
    const playlists = JSON.parse(fs.readFileSync(path.join(root, "playlists.json"), "utf8"));
    const playlistEntries = Object.entries(playlists);
    assert.equal(playlistEntries.length, 3, "expected three playlists");
    let songCount = 0;
    for (const [id, playlist] of playlistEntries) {
        assert.ok(id.length > 0, "playlist ID must be present");
        assert.equal(typeof playlist.name, "string");
        assert.ok(playlist.name.length > 0, "playlist name must be present");
        assert.equal(typeof playlist.createdAt, "string");
        assert.ok(Number.isFinite(Date.parse(playlist.createdAt)), "playlist createdAt must be valid");
        assert.equal(Object.hasOwn(playlist, "createdBy"), false, "creator metadata must not be stored");
        assert.ok(Array.isArray(playlist.songs), "playlist songs must be an array");
        songCount += playlist.songs.length;
        for (const track of playlist.songs) {
            assert.equal(typeof track.title, "string");
            assert.ok(track.title.length > 0, "song title must be present");
            assert.equal(typeof track.url, "string");
            assert.ok(track.url.length > 0, "song URL must be present");
        }
    }
    assert.equal(songCount, 58, "expected all 58 playlist songs");
});

test("stop during /play metadata lookup prevents its late result from restarting music", async () => {
    const h = musicHarness();
    const e = interactionHarness({ voiceChannel: h.voiceChannel, channel: h.channel });
    let completeLookup;
    const command = load("commands/general/play.js", {
        "discord.js": discord, "../../music/musicManager": h.music,
        "../../music/youtubeResolver": { resolveSong: () => new Promise(resolve => { completeLookup = resolve; }) },
    });
    const request = e.interaction();
    const playing = command.execute(request);
    await tick();
    await h.music.stopMusic("guild");
    completeLookup(song(1));
    await playing;
    assert.equal(h.children.length, 0);
    assert.equal(h.music.getCurrentSong("guild"), undefined);
    assert.match(request.calls.at(-1).payload, /iptal/);
});

test("late playlist acknowledgement cannot undo a newer stop", async () => {
    const h = musicHarness();
    const e = interactionHarness({ music: h.music, voiceChannel: h.voiceChannel, channel: h.channel });
    e.playlists.list.songs = [song(1)];
    const request = e.interaction("playlist_play_now:list", "button");
    let acknowledge;
    request.deferUpdate = () => new Promise(resolve => { acknowledge = () => { request.deferred = true; resolve(); }; });
    const playing = e.event.execute(request);
    await tick();
    await h.music.stopMusic("guild");
    acknowledge();
    await playing;
    assert.equal(h.children.length, 0);
    assert.match(request.calls.at(-1).payload.content, /iptal/);
});

test("stop while voice readiness is pending destroys that connection immediately", async () => {
    const h = musicHarness({ holdJoin: true });
    const playing = h.music.enqueueSong("guild", h.voiceChannel, song(1));
    const rejected = assert.rejects(playing, { code: "MUSIC_CANCELLED" });
    await tick();
    await h.music.stopMusic("guild");
    await rejected;
    assert.equal(h.connections[0].state.status, "destroyed");
    assert.equal(h.children.length, 0);
});

test("startup timeout kills a child that never produces audio", async () => {
    const h = musicHarness({ holdProbe: true, fastStartup: true });
    await assert.rejects(h.music.enqueueSong("guild", h.voiceChannel, song(1)));
    assert.equal(h.children[0].killed, true);
    assert.equal(h.children[0].stdout.destroyed, true);
    assert.equal(h.music.getCurrentSong("guild"), undefined);
});

test("previous song retains history semantics and queues the current track", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1));
    await h.music.enqueueSong("guild", h.voiceChannel, song(2));
    await h.music.skipSong("guild");
    assert.equal((await h.music.playPrevious("guild")).title, "Song 1");
    assert.equal(h.music.getQueue("guild")[0].title, "Song 2");
});

test("queueing from another voice channel preserves the existing connection behavior", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1));
    await h.music.enqueueSong("guild", { ...h.voiceChannel, id: "another-voice" }, song(2));
    assert.equal(h.connections.length, 1);
    assert.equal(h.connections[0].joinConfig.channelId, "voice");
    assert.equal(h.music.getQueue("guild").length, 1);
});

for (const problem of ["hang", "emitError"]) {
    test(`metadata ${problem} rejects and terminates its child`, async () => {
        const h = resolverHarness({ yt_validate: () => "search", search: async () => {
            throw Object.assign(new Error(), { code: "HPE_HEADER_OVERFLOW" });
        } }, undefined, 0, { [problem]: true });
        await assert.rejects(h.resolveSong("test"));
        assert.equal(h.children[0].killed, true);
        assert.equal(h.children[0].stdout.destroyed, true);
    });
}

test("metadata preserves UTF-8 titles split between stdout chunks", async () => {
    const h = resolverHarness({ yt_validate: () => "search", search: async () => {
        throw Object.assign(new Error(), { code: "HPE_HEADER_OVERFLOW" });
    } }, { title: "Hümayun şarkısı", id: "abcdefghijk" }, 0, { splitUnicode: true });
    assert.equal((await h.resolveSong("test")).title, "Hümayun şarkısı");
});

for (const renameFails of [false, true]) {
    test(`playlist atomic save ${renameFails ? "preserves old data on rename failure" : "preserves all old songs on success"}`, () => {
        const original = JSON.stringify({ list: { name: "Shared", songs: [song(1)] } });
        let originalPath;
        const data = new Map();
        const manager = load("music/playlistManager.js", { path, fs: {
            existsSync: p => p.endsWith(".json") || data.has(p),
            readFileSync: p => { originalPath = p; return original; },
            writeFileSync: (p, value) => { assert.notEqual(p, originalPath); data.set(p, value); },
            renameSync: (from, to) => {
                if (renameFails) throw new Error("RENAME_FAILED");
                data.set(to, data.get(from)); data.delete(from);
            },
            unlinkSync: p => data.delete(p),
        } });
        if (renameFails) {
            assert.throws(() => manager.addSongToPlaylist("list", song(2)), /RENAME_FAILED/);
            assert.equal(data.size, 0);
        } else {
            assert.equal(manager.addSongToPlaylist("list", song(2)), true);
            const saved = JSON.parse(data.get(originalPath));
            assert.deepEqual(saved.list.songs, [song(1), song(2)]);
        }
    });
}

for (const format of ["webm", "ogg", "mp4"]) {
    test(`real FFmpeg ${format} stream probes and decodes to Discord Opus packets locally`, async () => {
        const { spawn } = require("node:child_process");
        const ffmpeg = require("ffmpeg-static");
        const voice = require("@discordjs/voice");
        const args = ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=440:duration=0.2",
            "-ar", "48000", "-ac", "2", "-c:a", format === "mp4" ? "aac" : "libopus"];
        if (format === "mp4") args.push("-movflags", "frag_keyframe+empty_moov");
        const generated = spawn(ffmpeg, [...args, "-f", format, "pipe:1"], { windowsHide: true });
        let stderr = "";
        generated.stderr.on("data", chunk => { stderr += chunk.toString(); });
        const exited = new Promise((resolve, reject) => {
            generated.once("error", reject);
            generated.once("close", code => code === 0 ? resolve() : reject(new Error(stderr)));
        });
        const input = await voice.demuxProbe(generated.stdout);
        assert.equal(input.type, format === "mp4" ? "arbitrary" : `${format}/opus`);
        const resource = voice.createAudioResource(input.stream, { inputType: input.type, inlineVolume: true });
        resource.volume.setVolume(0.5);
        let packets = 0;
        for await (const packet of resource.playStream) { assert.ok(packet.length > 0); packets++; }
        await exited;
        assert.ok(packets > 0);
    });
}

test("anonymous playback never requests browser cookies or a configured cookie file", async () => {
    const h = musicHarness({ env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath } });
    await h.music.enqueueSong("guild", h.voiceChannel, song(1));
    await h.music.enqueueSong("guild", h.voiceChannel, song(2));
    const args = h.children[0].args;
    for (const flag of ["--ignore-config", "--no-cookies", "--no-cookies-from-browser", "--no-cache-dir"]) assert.ok(args.includes(flag));
    assert.equal(args.includes("--cookies-from-browser"), false);
    assert.equal(args.includes("--cookies"), false);
    assert.equal(args.some(value => /opera|AppData/i.test(value)), false);
    assert.equal(h.cookieSupport.metadataCalls.length, 0);
});

test("public playback works even when the unused optional cookie configuration is invalid", async () => {
    const h = musicHarness({ env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: "invalid-relative-file.txt" } });
    await h.music.enqueueSong("guild", h.voiceChannel, song(1));
    assert.equal(h.music.getCurrentSong("guild").title, "Song 1");
    assert.equal(h.cookieSupport.metadataCalls.length, 0);
});

test("authentication retry is optional, external, starts anonymously, and succeeds once", async () => {
    const h = musicHarness({ env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath }, outcomes: ["auth", "success"] });
    await h.music.enqueueSong("guild", h.voiceChannel, song(1));
    assert.equal(h.children.length, 2);
    assert.ok(h.children[0].args.includes("--no-cookies"));
    assert.equal(h.children[1].args[h.children[1].args.indexOf("--cookies") + 1], externalCookiePath);
    assert.equal(h.children[1].args.includes("--cookies-from-browser"), false);
    assert.equal(h.music.getCurrentSong("guild").title, "Song 1");
    assert.equal(h.logs.join("\n").includes("TEST_SESSION_SECRET"), false);
    assert.equal(h.logs.join("\n").includes(externalCookiePath), false);
});

test("repeated authentication failure does not retry forever and closes the voice connection", async () => {
    const h = musicHarness({ env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath }, outcomes: ["auth", "auth", "success"] });
    await assert.rejects(h.music.enqueueSong("guild", h.voiceChannel, song(1)));
    assert.equal(h.children.length, 2);
    assert.equal(h.connections[0].state.status, "destroyed");
    assert.equal(h.music.getCurrentSong("guild"), undefined);
    assert.equal(h.music.getQueue("guild").length, 0);
    assert.equal(h.logs.join("\n").includes("TEST_SESSION_SECRET"), false);
});

for (const failure of ["auth", "forbidden", "rate", "network"]) {
    test(`${failure} failure does not read cookies without an eligible configured retry`, async () => {
        const env = failure === "auth" ? {} : { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath };
        const h = musicHarness({ env, outcomes: [failure] });
        await assert.rejects(h.music.enqueueSong("guild", h.voiceChannel, song(1)));
        assert.equal(h.children.length, 1);
        assert.equal(h.cookieSupport.metadataCalls.length, 0);
        assert.equal(h.connections[0].state.status, "destroyed");
    });
}

test("runtime authentication failure never restarts an already playing song with cookies", async () => {
    const h = musicHarness({ env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath } });
    await h.music.enqueueSong("guild", h.voiceChannel, song(1));
    h.children[0].stderr.write("ERROR: Sign in to confirm your age\n");
    h.children[0].exitCode = 1;
    h.children[0].emit("close", 1);
    await flush();
    assert.equal(h.children.length, 1);
    assert.equal(h.cookieSupport.metadataCalls.length, 0);
    assert.equal(h.connections[0].state.status, "destroyed");
});

test("all failed playlist entries clear resources, loop and connection, then a fresh play succeeds", async () => {
    const h = musicHarness({ badUrls: [song(1).url, song(2).url] });
    const playlist = { songs: [song(1), song(2)] };
    const preserved = JSON.stringify(playlist);
    h.music.toggleLoop("guild");
    assert.equal(await h.music.playPlaylist("guild", h.voiceChannel, playlist, h.channel), false);
    assert.equal(h.music.getQueue("guild").length, 0);
    assert.equal(h.music.getCurrentSong("guild"), undefined);
    assert.equal(h.music.getLoop("guild"), false);
    assert.equal(h.connections[0].state.status, "destroyed");
    assert.ok(h.children.every(child => child.stdout.destroyed));
    assert.equal(h.panels[0].payload.status, "idle");
    assert.equal(JSON.stringify(playlist), preserved);
    await h.music.enqueueSong("guild", h.voiceChannel, song(3), h.channel);
    assert.equal(h.connections.length, 2);
    assert.equal(h.music.getCurrentSong("guild").title, "Song 3");
});

test("one failed playlist entry does not close the connection needed for the next song", async () => {
    const h = musicHarness({ outcomes: ["network", "success"] });
    assert.equal(await h.music.playPlaylist("guild", h.voiceChannel, { songs: [song(1), song(2)] }), true);
    assert.equal(h.connections.length, 1);
    assert.equal(h.connections[0].state.status, "ready");
    assert.equal(h.music.getCurrentSong("guild").title, "Song 2");
});

for (const invalid of ["relative.txt", path.join(root, "cookies.txt"), path.join(root, ".env")]) {
    test("optional cookie path rejects relative, project or secret configuration paths safely: " + path.basename(invalid), () => {
        const h = supportHarness({ env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: invalid } });
        assert.throws(() => h.support.getOptionalCookieFile(), { code: "YOUTUBE_COOKIE_FILE_INVALID" });
    });
}

test("cookie path validation resolves symlinks and never exposes invalid paths", () => {
    const h = supportHarness({ env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath },
        resolvePath: value => value === externalCookiePath ? path.join(root, "private.txt") : value });
    assert.throws(() => h.support.getOptionalCookieFile(), error => {
        assert.equal(error.code, "YOUTUBE_COOKIE_FILE_INVALID");
        assert.equal(error.message.includes(externalCookiePath), false);
        return true;
    });
});

test("stderr observer exposes only categories and numbers, never raw credentials or cookie counts", () => {
    const { support } = supportHarness();
    const child = { stderr: new PassThrough() };
    const observer = support.observeYtDlp(child);
    child.stderr.write("Extracted 3347 cookies\nAuthorization: Bearer TEST_SESSION_SECRET\nCookie: SID=TEST_SESSION_SECRET\n");
    child.stderr.write("HB_PROGRESS:12000:24000:123.5\nERROR: HTTP Error 403: https://example.invalid/?token=TEST_SESSION_SECRET");
    const error = observer.error(1);
    const exposed = JSON.stringify({ message: error.message, code: error.code, progress: observer.progress() });
    assert.equal(error.code, "YOUTUBE_FORBIDDEN");
    assert.equal(observer.progress().downloadSpeedBps, 123.5);
    assert.ok(observer.progress().progressAgeMs >= 0);
    assert.doesNotMatch(exposed, /TEST_SESSION_SECRET|3347|example\.invalid|SID=/);
});

test("unrecognized stderr and malformed progress do not become log text", () => {
    const { support } = supportHarness();
    const child = { stderr: new PassThrough() };
    const observer = support.observeYtDlp(child);
    child.stderr.write("HB_PROGRESS:NaN:Infinity:TEST_SESSION_SECRET\nERROR: TEST_SESSION_SECRET");
    assert.equal(observer.progress().downloadSpeedBps, null);
    assert.equal(observer.error(1).code, "YTDLP_EXIT_FAILED");
    assert.doesNotThrow(() => child.stderr.emit("error", new Error("TEST_SESSION_SECRET")));
});

test("playback logs never forward raw stderr even when playback succeeds", async () => {
    const h = musicHarness();
    await h.music.enqueueSong("guild", h.voiceChannel, song(1));
    h.children[0].stderr.write("Cookie: SID=TEST_SESSION_SECRET\nAuthorization: Bearer TEST_SESSION_SECRET\n");
    assert.doesNotMatch(h.logs.join("\n"), /TEST_SESSION_SECRET|SID=/);
});

test("metadata fallback uses the same anonymous default and one optional authentication retry", async () => {
    const h = resolverHarness({ yt_validate: () => "video", video_basic_info: async () => {
        throw Object.assign(new Error(), { code: "HPE_HEADER_OVERFLOW" });
    } }, undefined, 0, { env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath }, outcomes: ["auth", "success"] });
    assert.equal((await h.resolveSong(song(1).url)).title, "Fallback");
    assert.equal(h.children.length, 2);
    assert.ok(h.calls[0].includes("--no-cookies"));
    assert.ok(h.calls[1].includes("--cookies"));
    assert.equal(h.calls.some(args => args.includes("--cookies-from-browser")), false);
});

test("metadata authentication retry is limited and surfaces a safe final error", async () => {
    const h = resolverHarness({ yt_validate: () => "video", video_basic_info: async () => { throw new Error("Sign in to confirm your age"); } },
        undefined, 0, { env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath }, outcomes: ["auth", "auth", "success"] });
    await assert.rejects(h.resolveSong(song(1).url), { code: "YOUTUBE_AUTH_REQUIRED" });
    assert.equal(h.children.length, 2);
});

test("diagnostics are opt-in, numeric, do not drain stdout, and stop with playback", async () => {
    const intervals = new Set();
    const h = musicHarness({ env: { HUMAYUNBOT_MUSIC_DIAGNOSTICS: "1" }, timerTools: {
        setInterval: callback => { const timer = { callback, unref() {} }; intervals.add(timer); return timer; },
        clearInterval: timer => intervals.delete(timer),
    } });
    await h.music.enqueueSong("guild", h.voiceChannel, song(1));
    const stream = h.children[0].stdout;
    const before = stream.readableFlowing;
    h.children[0].stderr.write("HB_PROGRESS:12000:24000:1000\nCookie: TEST_SESSION_SECRET\n");
    for (const timer of intervals) timer.callback();
    assert.equal(stream.readableFlowing, before);
    assert.match(h.logs.join("\n"), /downloadSpeedBps/);
    assert.doesNotMatch(h.logs.join("\n"), /TEST_SESSION_SECRET|youtube\.com|BotSecrets/);
    await h.music.stopMusic("guild");
    assert.equal(intervals.size, 0);
});

test("a bounded pipe demonstrably backpressures a blocked consumer; telemetry is passive", async () => {
    const { Readable, Writable } = require("node:stream");
    const { once } = require("node:events");
    const { support } = supportHarness();
    const makeSource = () => {
        let generated = 0;
        const stream = new Readable({ highWaterMark: 1024, read() {
            if (generated++ < 128) this.push(Buffer.alloc(1024));
            else this.push(null);
        } });
        return { stream, generated: () => Math.min(generated, 128) };
    };
    let blocked = true, release;
    const slow = makeSource();
    const sink = new Writable({ highWaterMark: 1024, write(chunk, encoding, done) {
        if (blocked) release = done; else done();
    } });
    const finished = once(sink, "finish");
    slow.stream.pipe(sink);
    await tick();
    const producedWhileBlocked = slow.generated();
    const before = slow.stream.readableFlowing;
    const snapshot = support.streamSnapshot({ stdout: slow.stream }, { state: { status: "playing" } }, null, { progress: () => ({}) });
    assert.equal(snapshot.backpressureHint, true);
    assert.equal(slow.stream.readableFlowing, before);
    assert.ok(producedWhileBlocked < 128);
    blocked = false;
    release();
    await finished;
    const fast = makeSource();
    const fastSink = new Writable({ write(chunk, encoding, done) { done(); } });
    const fastFinished = once(fastSink, "finish");
    fast.stream.pipe(fastSink);
    await fastFinished;
    assert.equal(fast.generated(), 128);
    assert.ok(producedWhileBlocked < fast.generated());
});

for (const outcome of ["success", "auth", "deadline"]) {
    test(`manual download probe ${outcome} is anonymous, bounded, and prints no raw input`, async () => {
        let argsUsed, child;
        const { support, metadataCalls } = supportHarness({ env: { HUMAYUNBOT_YOUTUBE_COOKIE_FILE: externalCookiePath } });
        const probe = load("music/downloadProbe.js", { path, "./ytDlpSupport": support, child_process: {
            spawn(exe, args) {
                argsUsed = args;
                child = new EventEmitter(); child.stdout = new PassThrough(); child.stderr = new PassThrough();
                child.kill = () => { child.killed = true; child.emit("close", null); };
                setImmediate(() => {
                    child.stderr.write("Cookie: TEST_SESSION_SECRET\n");
                    if (outcome === "auth") { child.stderr.write("ERROR: Sign in to confirm your age\n"); child.emit("close", 1); }
                    else { child.stdout.write(Buffer.alloc(1024)); if (outcome === "success") child.emit("close", 0); }
                });
                return child;
            },
        } });
        const report = await probe.runDownloadProbe(song(1).url, 15);
        assert.ok(argsUsed.includes("--no-cookies"));
        assert.equal(argsUsed.includes("--cookies"), false);
        assert.equal(metadataCalls.length, 0);
        assert.doesNotMatch(JSON.stringify(report), /TEST_SESSION_SECRET|youtube\.com|test-secrets/);
        assert.equal(report.status, outcome === "success" ? "completed" : outcome === "auth" ? "failed" : "sample-ended");
        if (outcome === "deadline") assert.equal(child.killed, true);
    });
}
