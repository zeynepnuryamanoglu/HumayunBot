require("dotenv").config();

const { Client, GatewayIntentBits, Collection } = require("discord.js");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildInvites,
    ],
});

// Komut koleksiyonu
client.commands = new Collection();
client.invites = new Collection();

// Handlerlar
require("./handlers/eventHandler")(client);
require("./handlers/commandHandler")(client);

client.login(process.env.TOKEN);