const fs = require("fs");
const path = require("path");

const playlistPath = path.join(
    __dirname,
    "..",
    "playlists.json"
);


// ==========================
// 📂 PLAYLISTLERİ OKU
// ==========================

function loadPlaylists() {

    try {

        if (!fs.existsSync(playlistPath)) {

            fs.writeFileSync(
                playlistPath,
                "{}"
            );

        }

        const data = fs.readFileSync(
            playlistPath,
            "utf8"
        );

        return JSON.parse(data);

    } catch (err) {

        console.error(
            "❌ Playlistler yüklenemedi:",
            err
        );

        return {};

    }

}


// ==========================
// 💾 PLAYLISTLERİ KAYDET
// ==========================

function savePlaylists(playlists) {

    try {

        fs.writeFileSync(
            playlistPath,
            JSON.stringify(
                playlists,
                null,
                4
            )
        );

    } catch (err) {

        console.error(
            "❌ Playlistler kaydedilemedi:",
            err
        );

    }

}


// ==========================
// 📜 PLAYLISTLERİ GETİR
// ==========================

function getPlaylists() {

    return loadPlaylists();

}


// ==========================
// ➕ PLAYLIST OLUŞTUR
// ==========================

function createPlaylist(
    name,
    userId,
    username
) {

    const playlists = loadPlaylists();

    const id = name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "_");

    if (playlists[id]) {

        return null;

    }

    playlists[id] = {

        name,

        createdBy: {

            id: userId,

            username,

        },

        songs: [],

        createdAt: new Date().toISOString(),

    };

    savePlaylists(playlists);

    return playlists[id];

}


// ==========================
// 🎵 ŞARKI EKLE
// ==========================

function addSongToPlaylist(
    playlistId,
    song
) {

    const playlists = loadPlaylists();

    if (!playlists[playlistId]) {

        return false;

    }

    playlists[playlistId].songs.push(song);

    savePlaylists(playlists);

    return true;

}


// ==========================
// 🗑️ PLAYLIST SİL
// ==========================

function deletePlaylist(playlistId) {

    const playlists = loadPlaylists();

    if (!playlists[playlistId]) {

        return false;

    }

    delete playlists[playlistId];

    savePlaylists(playlists);

    return true;

}


// ==========================
// 📖 TEK PLAYLIST GETİR
// ==========================

function getPlaylist(playlistId) {

    const playlists = loadPlaylists();

    return playlists[playlistId] || null;

}


module.exports = {

    getPlaylists,

    createPlaylist,

    addSongToPlaylist,

    deletePlaylist,

    getPlaylist,

};