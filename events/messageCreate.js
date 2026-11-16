const {
    Events,
} = require("discord.js");

const {
    countUserMessage,
} = require("../game/gamePanelManager");


module.exports = {
    name: Events.MessageCreate,

    async execute(message) {

        console.log(
            `📨 MESAJ YAKALANDI: ${message.author.username}`
        );

        await countUserMessage(message);

    },
};