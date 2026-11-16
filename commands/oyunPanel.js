const {
    SlashCommandBuilder,
    PermissionFlagsBits,
} = require("discord.js");

const {
    createOrRefreshGamePanel,
} = require("../game/gamePanelManager");


module.exports = {
    data:
        new SlashCommandBuilder()
            .setName("oyunpanel")
            .setDescription(
                "Hümayun Oyun Merkezi panelini gönderir."
            )
            .setDefaultMemberPermissions(
                PermissionFlagsBits.Administrator
            ),

    async execute(interaction) {

        await createOrRefreshGamePanel(
            interaction.channel
        );

        return interaction.reply({
            content:
                "👑 Hümayun Oyun Merkezi paneli oluşturuldu!",
            ephemeral: true,
        });
    },
};