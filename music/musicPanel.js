const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
} = require("discord.js");

function createMusicPanel(title, url, paused = false) {

    const embed = new EmbedBuilder()
        .setColor("#800000")
        .setTitle("🎵 Hümayun Müzik")
        .setDescription(
            `🎶 **Şimdi Çalıyor**\n\n` +
            `**${title}**\n` +
            `[YouTube'da aç](${url})`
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
        .setStyle(ButtonStyle.Primary);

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
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_stop")
            .setEmoji("⏹️")
            .setLabel("Durdur")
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
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("music_lyrics")
            .setEmoji("🎤")
            .setLabel("Lyrics")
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