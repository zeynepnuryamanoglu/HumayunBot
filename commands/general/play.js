const { SlashCommandBuilder } = require("discord.js");

const { enqueueSong, getPlaybackRevision } = require("../../music/musicManager");

const { resolveSong } = require("../../music/youtubeResolver");

module.exports = {

    data: new SlashCommandBuilder()
        .setName("play")
        .setDescription("Bir şarkı çalar.")
        .addStringOption(option =>
            option
                .setName("şarkı")
                .setDescription("Şarkı adı veya YouTube linki")
                .setRequired(true)
        ),

    async execute(interaction) {

        const sarki =
            interaction.options.getString("şarkı");

        const kanal =
            interaction.member.voice.channel;

        if (!kanal) {
            return interaction.reply({
                content:
                    "🎙️ Önce bir ses kanalına girmen gerekiyor.",
                ephemeral: true,
            });
        }

        try {

            const revision = getPlaybackRevision(interaction.guild.id);

            await interaction.deferReply({
                ephemeral: true,
            });

            const song = await resolveSong(sarki);
            const result = await enqueueSong(
                interaction.guild.id, kanal, song, interaction.channel, revision
            );
            await interaction.editReply(
                result.queued
                    ? `📋 **${song.title}** sıraya eklendi.\n\n🎵 Sıradaki konum: **${result.position}**`
                    : `🎵 **${result.song.title}** çalıyor!`
            );

        } catch (err) {

            console.error(
                "Müzik oynatma hatası:",
                err.code || err.message
            );

            if (
                interaction.deferred ||
                interaction.replied
            ) {
                await interaction.editReply(
                    err.code === "MUSIC_CANCELLED"
                        ? "ℹ️ Oynatma isteği durdurma veya geçme işlemiyle iptal edildi."
                        : `❌ Şarkı çalınamadı: ${err.message}`
                );
            }
        }
    },
};
