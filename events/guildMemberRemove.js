const { Events, EmbedBuilder } = require("discord.js");

module.exports = {
    name: Events.GuildMemberRemove,

    execute(member) {
        console.log(
            "🚪 ÜYE ÇIKIŞ EVENTİ:",
            member.user.tag,
            member.guild.name
        );
        const kanal = member.guild.channels.cache.find(
            kanal => kanal.name === "🚪・vekayinâme"
        );

        if (!kanal) return;

        const embed = new EmbedBuilder()
            .setColor("#2f3136")
            .setTitle("🥀 Sarayın Yükü Biraz Hafifledi")
            .setDescription(
`🥀 ${member} aramızdan ayrıldı.

Allah gittiği yerde sabır versin.

Hanemizde artık **${member.guild.memberCount} kişi** kaldı.`
            )
            .setThumbnail(member.user.displayAvatarURL())
            .setTimestamp();

        kanal.send({ embeds: [embed] });
    },
};  