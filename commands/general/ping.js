const {
    SlashCommandBuilder,
    EmbedBuilder,
} = require("discord.js");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("ping")
        .setDescription("Hümayun'un durumunu gösterir."),

    async execute(interaction) {

        const embed = new EmbedBuilder()
            .setColor("#800000")
            .setTitle("🏰 Hümayun")
            .setDescription(
                `Hümayun hizmetinizdedir.\n\n🏓 Gecikme: **${interaction.client.ws.ping} ms**`
            )
            .setTimestamp();

        await interaction.reply({
            embeds: [embed],
            ephemeral: true,
        });
    },
};