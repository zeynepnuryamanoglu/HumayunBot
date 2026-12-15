const { spawn } = require("child_process");
const path = require("path");
const { sourceError, ytDlpArguments, observeYtDlp } = require("./ytDlpSupport");

// Manual, anonymous comparison: drain stdout without Discord's real-time
// consumption. No audio, stderr, URLs or cookie contents are saved or printed.
function runDownloadProbe(input, durationMs = 30_000) {
    const url = new URL(input);
    if (url.protocol !== "https:" || !/^(?:(?:www\.|m\.|music\.)?youtube\.com|youtu\.be)$/.test(url.hostname)) {
        throw new Error("Geçerli bir HTTPS YouTube bağlantısı gir.");
    }
    return new Promise(resolve => {
        const startedAt = Date.now();
        const child = spawn(path.join(__dirname, "..", "yt-dlp.exe"), [
            ...ytDlpArguments(null, true), "-f", "bestaudio", "-o", "-", "--", url.href,
        ], { windowsHide: true });
        const observer = observeYtDlp(child);
        let bytes = 0;
        let firstByteMs = null;
        let sampleEnded = false;
        let settled = false;
        const finish = (status, errorCode = null) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (status === "failed") {
                if (child.exitCode === null && !child.killed) child.kill();
                child.stdout.destroy();
            }
            const elapsedMs = Math.max(1, Date.now() - startedAt);
            resolve({
                status, errorCode, authentication: "anonymous", consumer: "unrestricted",
                elapsedMs, firstByteMs, bytesReceived: bytes,
                averageBytesPerSecond: Math.round(bytes * 1000 / elapsedMs),
                ...observer.progress(),
            });
        };
        const timer = setTimeout(() => {
            sampleEnded = true;
            child.kill();
            child.stdout.destroy();
            finish(bytes ? "sample-ended" : "no-audio-before-deadline");
        }, durationMs);
        child.stdout.on("data", chunk => {
            if (firstByteMs === null) firstByteMs = Date.now() - startedAt;
            bytes += chunk.length;
        });
        child.once("error", () => finish("failed", sourceError("YTDLP_SPAWN_FAILED").code));
        child.stdout.once("error", () => {
            if (!sampleEnded) {
                child.kill();
                finish("failed", sourceError("YTDLP_STREAM_FAILED").code);
            }
        });
        child.once("close", code => {
            if (!sampleEnded) finish(code === 0 && bytes > 0 ? "completed" : "failed",
                code === 0 ? (bytes ? null : "YTDLP_STREAM_FAILED") : observer.error(code).code);
        });
    });
}

if (require.main === module) {
    Promise.resolve().then(() => runDownloadProbe(process.argv[2])).then(report => {
        console.log(JSON.stringify(report, null, 2));
        if (!["completed", "sample-ended"].includes(report.status)) process.exitCode = 1;
    }).catch(() => {
        console.error("İndirme örneği başlatılamadı. Kullanım: node music/downloadProbe.js <HTTPS-YouTube-bağlantısı>");
        process.exitCode = 1;
    });
}

module.exports = { runDownloadProbe };
