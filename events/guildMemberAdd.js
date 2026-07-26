const { Events, EmbedBuilder } = require("discord.js");

module.exports = {
    name: Events.GuildMemberAdd,

    async execute(member) {

        // Yeni gelen üyeye Acemi Cariye rolü ver
        const acemiCariyeRol = "DISCORD_ID_PLACEHOLDER_13";

        if (!member.roles.cache.has(acemiCariyeRol)) {
            await member.roles.add(acemiCariyeRol);
        }

        const kanal = member.guild.channels.cache.find(
            kanal => kanal.name === "🚪・vekayinâme"
        );

        if (!kanal) return;

        const embed = new EmbedBuilder()
            .setColor("#800000")
            .setTitle("🏰 Saraya Yeni Bir Misafir Teşrif Etti")
            .setDescription(
`Yolun yolumuz, sözün sözümüz, sevdan sevdamızdır.

Başın üstümüzde, yerin gönlümüzde.
Adın artık bu sarayın defterindedir.

🏰 Hoş geldin ${member}!

Sarayımıza teşrifinle birlikte hanemiz artık **${member.guild.memberCount} kişi** oldu.`
            )
            .setThumbnail(member.user.displayAvatarURL())
            .setTimestamp();

        kanal.send({ embeds: [embed] });
    },
};
            