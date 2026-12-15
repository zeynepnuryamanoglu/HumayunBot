const fs = require("fs");
const path = require("path");

const messages = {
    YOUTUBE_AUTH_REQUIRED: "YouTube bu video için oturum doğrulaması istiyor. İsteğe bağlı harici çerez dosyası yapılandırılabilir.",
    YOUTUBE_FORBIDDEN: "YouTube erişimi reddetti (403).",
    YOUTUBE_RATE_LIMITED: "YouTube istek sınırına ulaşıldı (429).",
    YOUTUBE_UNAVAILABLE: "YouTube videosu kullanılamıyor.",
    YOUTUBE_NETWORK_ERROR: "YouTube bağlantısında ağ veya zaman aşımı hatası oluştu.",
    YOUTUBE_COOKIE_FILE_INVALID: "Harici çerez dosyası geçersiz veya erişilemiyor. Proje dışında, mutlak yollu bir .txt dosyası kullan.",
    YTDLP_SPAWN_FAILED: "yt-dlp başlatılamadı.",
    YTDLP_STREAM_FAILED: "yt-dlp ses akışı okunamadı.",
    YTDLP_EXIT_FAILED: "yt-dlp işlemi başarısız oldu.",
};

function sourceError(code, exitCode) {
    const safeCode = Object.hasOwn(messages, code) ? code : "YTDLP_EXIT_FAILED";
    const suffix = Number.isInteger(exitCode) ? ` (çıkış: ${exitCode})` : "";
    return Object.assign(new Error(messages[safeCode] + suffix), { code: safeCode });
}

function classifyFailure(message) {
    const text = String(message);
    if (/sign in to (?:confirm|verify|view|watch)|login required|log in to|authentication required|private video|members.only|age.restricted/i.test(text)) return "YOUTUBE_AUTH_REQUIRED";
    if (/HTTP (?:Error )?429|too many requests/i.test(text)) return "YOUTUBE_RATE_LIMITED";
    if (/HTTP (?:Error )?403|403 forbidden/i.test(text)) return "YOUTUBE_FORBIDDEN";
    if (/video unavailable|video has been removed|video is not available/i.test(text)) return "YOUTUBE_UNAVAILABLE";
    if (/timed? out|network is unreachable|connection (?:reset|refused)|unable to resolve|name resolution/i.test(text)) return "YOUTUBE_NETWORK_ERROR";
    return null;
}

// Only file metadata is inspected here. Contents are read/updated by yt-dlp
// after the administrator explicitly opts in; no browser or export is opened.
function validateCookieFile(filePath) {
    try {
        if (!path.isAbsolute(filePath) || path.extname(filePath).toLowerCase() !== ".txt") throw new Error();
        const resolved = fs.realpathSync(filePath);
        if (path.extname(resolved).toLowerCase() !== ".txt") throw new Error();
        const project = fs.realpathSync(path.join(__dirname, ".."));
        const relative = path.relative(project, resolved);
        if (!relative || (!relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))) throw new Error();
        const stat = fs.statSync(resolved);
        if (!stat.isFile() || stat.size === 0 || stat.size > 4 * 1024 * 1024) throw new Error();
        fs.accessSync(resolved, fs.constants.R_OK | fs.constants.W_OK);
        return resolved;
    } catch {
        throw sourceError("YOUTUBE_COOKIE_FILE_INVALID");
    }
}

function getOptionalCookieFile() {
    const configured = process.env.HUMAYUNBOT_YOUTUBE_COOKIE_FILE?.trim();
    return configured ? validateCookieFile(configured) : null;
}

function ytDlpArguments(cookieFile = null, progress = false) {
    const args = [
        "--ignore-config", "--no-cache-dir", "--no-playlist", "--no-cookies-from-browser",
        "--js-runtimes", `node:${process.execPath}`,
        ...(cookieFile ? ["--cookies", validateCookieFile(cookieFile)] : ["--no-cookies"]),
    ];
    if (progress) args.push(
        "--newline", "--progress", "--progress-delta", "5", "--progress-template",
        "download:HB_PROGRESS:%(progress.downloaded_bytes)s:%(progress.total_bytes)s:%(progress.speed)s",
    );
    else args.push("--no-progress");
    return args;
}

// Untrusted stderr (including URLs, paths and authentication data) never leaves
// this parser. Only allowlisted categories and finite numeric fields are kept.
function observeYtDlp(child) {
    let pending = "";
    let failureCode = "YTDLP_EXIT_FAILED";
    let lastProgressAt = null;
    let progress = { downloadedBytes: null, totalBytes: null, downloadSpeedBps: null };
    const number = text => {
        const value = Number(text);
        return text.trim() && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER ? value : null;
    };
    const consume = line => {
        const match = /^HB_PROGRESS:([^:]*):([^:]*):([^:]*)$/.exec(line.trim());
        if (match) {
            lastProgressAt = Date.now();
            progress = { downloadedBytes: number(match[1]), totalBytes: number(match[2]), downloadSpeedBps: number(match[3]) };
        } else {
            const classified = classifyFailure(line);
            if (classified) failureCode = classified;
        }
    };
    child.stderr?.setEncoding("utf8");
    child.stderr?.on("error", () => {});
    child.stderr?.on("data", chunk => {
        const lines = (pending + chunk).split(/\r\n|[\r\n]/);
        pending = lines.pop().slice(-8192);
        for (const line of lines) consume(line.slice(-8192));
    });
    return {
        error(exitCode) {
            if (pending) { consume(pending); pending = ""; }
            return sourceError(failureCode, exitCode);
        },
        progress: () => ({ ...progress, progressAgeMs: lastProgressAt === null ? null : Date.now() - lastProgressAt }),
    };
}

function diagnosticsEnabled() {
    return process.env.HUMAYUNBOT_MUSIC_DIAGNOSTICS === "1";
}

function streamSnapshot(child, player, resource, observer) {
    const numeric = value => Number.isFinite(value) && value >= 0 ? value : null;
    const buffer = child.stdout;
    const status = player.state.status;
    return {
        ...observer.progress(),
        sourceExited: child.exitCode !== null && child.exitCode !== undefined,
        sourceBytesRead: numeric(buffer.bytesRead),
        sourceBufferedBytes: numeric(buffer.readableLength),
        sourceHighWaterMark: numeric(buffer.readableHighWaterMark),
        sourcePaused: buffer.readableFlowing === false,
        backpressureHint: buffer.readableFlowing === false && buffer.readableHighWaterMark > 0 && buffer.readableLength >= buffer.readableHighWaterMark,
        audioBufferedPackets: numeric(resource?.playStream.readableLength),
        playerStatus: ["idle", "buffering", "playing", "paused", "autopaused"].includes(status) ? status : "unknown",
    };
}

module.exports = {
    sourceError, classifyFailure, getOptionalCookieFile, ytDlpArguments,
    observeYtDlp, diagnosticsEnabled, streamSnapshot,
};
