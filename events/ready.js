const { Events } = require("discord.js");

module.exports = {
    name: Events.ClientReady,
    once: true,

    async execute(client) {

        console.log(`🏰 ${client.user.tag} göreve hazır!`);

        for (const guild of client.guilds.cache.values()) {

            const invites = await guild.invites.fetch();

            client.invites.set(
                guild.id,
                new Map(invites.map(invite => [invite.code, invite.uses]))
            );
        }

        console.log("✅ Invite sistemi hazır.");
    },
};