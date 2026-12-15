const play = require("play-dl");
const { spawn } = require("child_process");
const path = require("path");
const { sourceError, classifyFailure, getOptionalCookieFile, ytDlpArguments, observeYtDlp } = require("./ytDlpSupport");

function isHeaderOverflow(error) {
    const seen = new Set();
    while (error && !seen.has(error)) {
        if (error.code === "HPE_HEADER_OVERFLOW") return true;
        seen.add(error);
        error = error.cause;
    }
    return false;
}

function normalizeSong(video) {
    if (!video?.title || !video.url) {
        throw new Error("Şarkıyı YouTube'da bulamadım.");
    }
    const url = new URL(video.url);
    const host = url.hostname.toLowerCase();
    const id = host === "youtu.be"
        ? url.pathname.slice(1)
        : /^(www\.|m\.|music\.)?youtube\.com$/.test(host)
            ? url.searchParams.get("v") || url.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]
            : null;
    if (!/^[\w-]{11}$/.test(id || "")) {
        throw new Error("Geçerli bir YouTube video bağlantısı alınamadı.");
    }
    return {
        title: String(video.title),
        url: `https://www.youtube.com/watch?v=${id}`,
    };
}

// Only the failing YouTube metadata operation is retried; no global HTTP patch.
function resolveWithYtDlp(query, isVideo, cookieFile = null) {
    return new Promise((resolve, reject) => {
        const child = spawn(path.join(__dirname, "..", "yt-dlp.exe"), [
            ...ytDlpArguments(cookieFile),
            "--skip-download", "--dump-single-json",
            "--", isVideo ? query : `ytsearch1:${query}`,
        ], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
        const observer = observeYtDlp(child);
        let output = "";
        let bytes = 0;
        let settled = false;
        const finish = (error, song) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (error && child.exitCode === null) child.kill();
            if (error) child.stdout.destroy();
            if (error) reject(error);
            else resolve(song);
        };
        const timer = setTimeout(() => {
            finish(new Error("YouTube bilgisi alınırken zaman aşımı oluştu."));
        }, 30_000);
        child.once("error", () => finish(sourceError("YTDLP_SPAWN_FAILED")));
        child.stdout.setEncoding("utf8");
        child.stdout.on("error", () => finish(sourceError("YTDLP_STREAM_FAILED")));
        child.stdout.on("data", chunk => {
            if (settled) return;
            bytes += Buffer.byteLength(chunk, "utf8");
            if (bytes > 4 * 1024 * 1024) {
                finish(new Error("YouTube bilgi yanıtı boyut sınırını aştı."));
                return;
            }
            output += chunk.toString("utf8");
        });
        child.once("close", code => {
            if (settled) return;
            if (code !== 0) {
                const error = observer.error(code);
                if (error.code === "YOUTUBE_AUTH_REQUIRED" && !cookieFile) {
                    try {
                        const optionalFile = getOptionalCookieFile();
                        if (optionalFile) {
                            finish(null, resolveWithYtDlp(query, isVideo, optionalFile));
                            return;
                        }
                    } catch (configurationError) {
                        finish(configurationError);
                        return;
                    }
                }
                finish(error);
                return;
            }
            try {
                const data = JSON.parse(output);
                const video = data.entries ? data.entries[0] : data;
                finish(null, normalizeSong({
                    title: video?.title,
                    url: video?.webpage_url || (video?.id && `https://www.youtube.com/watch?v=${video.id}`),
                }));
            } catch {
                finish(new Error("yt-dlp geçerli bir şarkı bilgisi döndürmedi."));
            }
        });
    });
}

async function resolveSong(input) {
    const query = String(input || "").trim();
    if (!query) throw new Error("Bir şarkı adı veya YouTube bağlantısı gir.");
    const isVideo = play.yt_validate(query) === "video";
    try {
        if (isVideo) {
            const info = await play.video_basic_info(query);
            return normalizeSong({ title: info.video_details.title, url: info.video_details.url || query });
        }
        const results = await play.search(query, { limit: 1, source: { youtube: "video" } });
        return normalizeSong(results?.[0]);
    } catch (error) {
        if (!isHeaderOverflow(error) && classifyFailure(error.message) !== "YOUTUBE_AUTH_REQUIRED") throw error;
        console.warn(`[YouTube] ${isHeaderOverflow(error) ? "HPE_HEADER_OVERFLOW" : "YOUTUBE_AUTH_REQUIRED"} (${isVideo ? "video bilgisi" : "arama"}); yt-dlp ile tekrar deneniyor.`);
        return resolveWithYtDlp(query, isVideo);
    }
}

module.exports = { resolveSong };
