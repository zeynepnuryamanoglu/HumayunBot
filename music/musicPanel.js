const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
} = require("discord.js");

function createMusicPanel(title, url, paused = false, state = {}) {

    const status = state.status || "playing";
    const active = status === "playing";
    const heading = status === "loading" ? "⏳ Hazırlanıyor" : paused ? "⏸️ Duraklatıldı" : "🎶 Şimdi Çalıyor";
    const description = status === "idle"
        ? "📭 Şu anda çalan bir şarkı yok."
        : `${heading}\n\n**${String(title || "Bilinmeyen Şarkı").slice(0, 500)}**\n` +
          (url ? `[YouTube'da aç](${url})` : "");

    const embed = new EmbedBuilder()
        .setColor("#800000")
        .setTitle("🎵 Hümayun Müzik")
        .setDescription(
            description + (state.notice ? `\n\nℹ️ ${state.notice}` : "")
        )
        .addFields(
            { name: "📋 Kuyruk", value: `${state.queueLength || 0} şarkı`, inline: true },
            { name: "🔁 Döngü", value: state.loop ? "Açık" : "Kapalı", inline: true },
        )
        .setFooter({
            text: "Hümayun Sarayı • Müzik Sistemi",
        })
        .setTimestamp();

    const pauseButton = new ButtonBuilder()
        .setCustomId(
            paused ? "music_resume" : "music_pause"
        )
        .setEmoji(
            paused ? "▶️" : "⏸️"
        )
        .setLabel(
            paused ? "Devam Et" : "Duraklat"
        )
        .setStyle(ButtonStyle.Primary)
        .setDisabled(!active);

    const row1 = new ActionRowBuilder().addComponents(

        new ButtonBuilder()
            .setCustomId("music_playlist")
            .setEmoji("🎶")
            .setLabel("Playlist")
            .setStyle(ButtonStyle.Secondary),

        pauseButton,

        new ButtonBuilder()
            .setCustomId("music_skip")
            .setEmoji("⏭️")
            .setLabel("Geç")
            .setDisabled(!active)
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_stop")
            .setEmoji("⏹️")
            .setLabel("Durdur")
            .setDisabled(status === "idle" && !state.queueLength)
            .setStyle(ButtonStyle.Danger),
    );

    const row2 = new ActionRowBuilder().addComponents(

        new ButtonBuilder()
            .setCustomId("music_queue")
            .setEmoji("📋")
            .setLabel("Sıra")
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_loop")
            .setEmoji("🔁")
            .setLabel("Döngü")
            .setDisabled(!active)
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_lyrics")
            .setEmoji("🎤")
            .setLabel("Lyrics")
            .setDisabled(!active)
            .setStyle(ButtonStyle.Secondary),
    );

    return {
        embeds: [embed],
        components: [row1, row2],
    };
}

module.exports = {
    createMusicPanel,
};
