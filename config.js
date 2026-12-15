require("dotenv").config();

const DISCORD_ID_PATTERN = /^\d{17,20}$/;

function readRequiredValue(name) {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new Error("[config] Missing required environment variable \"" + name + "\". Set it in .env or the process environment.");
    }
    return value;
}

function readRequiredId(name) {
    const value = readRequiredValue(name);
    if (!DISCORD_ID_PATTERN.test(value)) {
        throw new Error("[config] Invalid Discord ID in \"" + name + "\"; expected a 17–20 digit ID.");
    }
    return value;
}

function readRequiredIdList(name, expectedCount) {
    const ids = readRequiredValue(name).split(",").map(value => value.trim());
    if (ids.length !== expectedCount) {
        throw new Error("[config] \"" + name + "\" must contain exactly " + expectedCount + " comma-separated Discord IDs; received " + ids.length + ".");
    }
    const invalidIndex = ids.findIndex(value => !DISCORD_ID_PATTERN.test(value));
    if (invalidIndex !== -1) {
        throw new Error("[config] Entry " + (invalidIndex + 1) + " in \"" + name + "\" is not a valid 17–20 digit Discord ID.");
    }
    return ids;
}

module.exports = {
    guildId: readRequiredId("GUILD_ID"),

    channels: {
        divanDuyuru: readRequiredId("DISCORD_CHANNEL_DIVAN_DUYURU_ID"),
        divanKayit: readRequiredId("DISCORD_CHANNEL_DIVAN_KAYIT_ID"),
        davetLog: readRequiredId("DISCORD_CHANNEL_DAVET_LOG_ID"),
        sesTeyit: readRequiredId("DISCORD_CHANNEL_SES_TEYIT_ID"),
    },

    roles: {
        kanuni: { id: readRequiredId("DISCORD_ROLE_KANUNI_ID"), name: "Kanuni Sultan Süleyman" },
        hurrem: { id: readRequiredId("DISCORD_ROLE_HURREM_ID"), name: "Hürrem" },
        sadrazam: { id: readRequiredId("DISCORD_ROLE_SADRAZAM_ID"), name: "Sadrazam" },
        darussaadeAgasi: { id: readRequiredId("DISCORD_ROLE_DARUSSADE_AGASI_ID"), name: "Darüssaade Ağası" },
        sultanlar: { id: readRequiredId("DISCORD_ROLE_SULTANLAR_ID"), name: "Sultanlar" },
        gozde: { id: readRequiredId("DISCORD_ROLE_GOZDE_ID"), name: "Gözde" },
        cariye: { id: readRequiredId("DISCORD_ROLE_CARIYE_ID"), name: "Cariye" },
        acemiCariye: { id: readRequiredId("DISCORD_ROLE_ACEMI_CARIYE_ID"), name: "Acemi Cariye" },
        sarayHizmetkari: { id: readRequiredId("DISCORD_ROLE_SARAY_HIZMETKARI_ID"), name: "Saray Hizmetkârı" },
    },

    rutbeler: readRequiredIdList("DISCORD_RANK_ROLE_IDS", 9),

    secilebilirRutbeler: [
        { name: "Hürrem", value: "hurrem" },
        { name: "Sadrazam", value: "sadrazam" },
        { name: "Darüssaade Ağası", value: "darussaadeAgasi" },
        { name: "Sultanlar", value: "sultanlar" },
        { name: "Gözde", value: "gozde" },
        { name: "Cariye", value: "cariye" },
        { name: "Acemi Cariye", value: "acemiCariye" },
        { name: "Saray Hizmetkârı", value: "sarayHizmetkari" },
    ],

    yetkiliRoller: readRequiredIdList("DISCORD_AUTHORIZED_ROLE_IDS", 4),
};
