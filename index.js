require("dotenv").config();

const {
    Client,
    GatewayIntentBits,
    Collection,
} = require("discord.js");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildInvites,
        GatewayIntentBits.GuildVoiceStates,

        // 💬 Mesaj sistemi
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

// Komut koleksiyonu
client.commands = new Collection();

client.invites = new Collection();

// Handlerlar
require("./handlers/eventHandler")(client);

require("./handlers/commandHandler")(client);

// Botu başlat
client.login(process.env.TOKEN);