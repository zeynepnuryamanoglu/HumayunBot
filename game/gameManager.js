const fs = require("fs");
const path = require("path");


// =====================================================
// 📁 DOSYA YOLLARI
// =====================================================

const dataPath = path.join(
    __dirname,
    "players.json"
);


// =====================================================
// 📂 OYUNCU VERİLERİNİ YÜKLE
// =====================================================

function loadPlayers() {

    try {

        // Dosya yoksa oluştur
        if (!fs.existsSync(dataPath)) {

            fs.writeFileSync(
                dataPath,
                "{}",
                "utf8"
            );

        }


        const data =
            fs.readFileSync(
                dataPath,
                "utf8"
            );


        return JSON.parse(data);


    } catch (error) {

        console.error(
            "❌ Oyuncu verileri yüklenirken hata:",
            error
        );


        return {};

    }

}


// =====================================================
// 💾 OYUNCU VERİLERİNİ KAYDET
// =====================================================

function savePlayers(players) {

    try {

        fs.writeFileSync(

            dataPath,

            JSON.stringify(
                players,
                null,
                4
            ),

            "utf8"

        );


    } catch (error) {

        console.error(
            "❌ Oyuncu verileri kaydedilirken hata:",
            error
        );

    }

}


// =====================================================
// 📦 OYUNCULAR
// =====================================================

const players =
    loadPlayers();


// =====================================================
// 👤 OYUNCU OLUŞTUR
// =====================================================

function createPlayer(user) {

    const userId =
        user.id;


    // Oyuncu zaten varsa
    if (players[userId]) {

        return players[userId];

    }


    // Yeni oyuncu
    players[userId] = {

        // =========================
        // 👤 KULLANICI
        // =========================

        userId:
            user.id,

        username:
            user.username,


        // =========================
        // 🏰 SEVİYE
        // =========================

        level:
            1,

        xp:
            0,

        totalXp:
            0,


        // =========================
        // 💰 EKONOMİ
        // =========================

        gold:
            500,

        gems:
            0,


        // =========================
        // ❤️ CAN
        // =========================

        health:
            100,

        maxHealth:
            100,


        // =========================
        // 💍 EVLİLİK
        // =========================

        spouse:
            null,

        marriedAt:
            null,


        // =========================
        // 🎒 ENVANTER
        // =========================

        inventory: [],


        // =========================
        // ⚔️ İSTATİSTİKLER
        // =========================

        adventures:
            0,

        wins:
            0,

        losses:
            0,


        // =========================
        // 📅 ZAMAN
        // =========================

        createdAt:
            new Date().toISOString(),

        lastAdventure:
            null,

    };


    savePlayers(players);


    console.log(
        `👤 Yeni saray mensubu oluşturuldu: ${user.username}`
    );


    return players[userId];

}


// =====================================================
// 👤 OYUNCU GETİR
// =====================================================

function getPlayerData(user) {

    const userId =
        typeof user === "string"
            ? user
            : user.id;


    if (!players[userId]) {

        if (
            typeof user === "object"
        ) {

            return createPlayer(user);

        }


        return null;

    }


    return players[userId];

}


// =====================================================
// 💾 OYUNCUYU KAYDET
// =====================================================

function savePlayer(player) {

    if (!player) return;


    players[player.userId] =
        player;


    savePlayers(players);

}


// =====================================================
// ✨ LEVEL İÇİN GEREKLİ XP
// =====================================================

function getRequiredXp(level) {

    return 100 +
        (level - 1) * 50;

}


// =====================================================
// ✨ XP EKLE
// =====================================================

function addXp(user, amount) {

    const player =
        getPlayerData(user);


    if (!player) return null;


    player.xp += amount;

    player.totalXp += amount;


    let leveledUp =
        false;


    // =========================
    // ⬆️ LEVEL ATLAMA
    // =========================

    while (
        player.xp >=
        getRequiredXp(player.level)
    ) {

        player.xp -=
            getRequiredXp(player.level);


        player.level++;

        leveledUp = true;

    }


    savePlayer(player);


    return {

        player,

        leveledUp,

    };

}


// =====================================================
// 💰 ALTIN EKLE
// =====================================================

function addGold(user, amount) {

    const player =
        getPlayerData(user);


    if (!player) return null;


    player.gold += amount;


    // Negatif altına düşmesin
    if (player.gold < 0) {

        player.gold = 0;

    }


    savePlayer(player);


    return player;

}


// =====================================================
// 💎 MÜCEVHER EKLE
// =====================================================

function addGems(user, amount) {

    const player =
        getPlayerData(user);


    if (!player) return null;


    player.gems += amount;


    if (player.gems < 0) {

        player.gems = 0;

    }


    savePlayer(player);


    return player;

}


// =====================================================
// ❤️ CAN DEĞİŞTİR
// =====================================================

function changeHealth(user, amount) {

    const player =
        getPlayerData(user);


    if (!player) return null;


    player.health += amount;


    // Maksimum canı geçmesin
    if (
        player.health >
        player.maxHealth
    ) {

        player.health =
            player.maxHealth;

    }


    // Negatif olmasın
    if (player.health < 0) {

        player.health = 0;

    }


    savePlayer(player);


    return player;

}


// =====================================================
// ❤️ CAN DOLDUR
// =====================================================

function healPlayer(user, amount) {

    return changeHealth(
        user,
        Math.abs(amount)
    );

}


// =====================================================
// 💔 HASAR VER
// =====================================================

function damagePlayer(user, amount) {

    return changeHealth(
        user,
        -Math.abs(amount)
    );

}


// =====================================================
// 🎒 ENVANTERE EŞYA EKLE
// =====================================================

function addItem(user, item) {

    const player =
        getPlayerData(user);


    if (!player) return null;


    // Aynı eşya varsa adetini artır
    const existingItem =
        player.inventory.find(
            inventoryItem =>
                inventoryItem.id === item.id
        );


    if (existingItem) {

        existingItem.amount +=
            item.amount || 1;

    } else {

        player.inventory.push({

            id:
                item.id,

            name:
                item.name,

            emoji:
                item.emoji || "📦",

            description:
                item.description || "",

            amount:
                item.amount || 1,

        });

    }


    savePlayer(player);


    return player;

}


// =====================================================
// 🎒 ENVANTERDEN EŞYA SİL
// =====================================================

function removeItem(
    user,
    itemId,
    amount = 1
) {

    const player =
        getPlayerData(user);


    if (!player) return false;


    const item =
        player.inventory.find(
            inventoryItem =>
                inventoryItem.id === itemId
        );


    if (!item) {

        return false;

    }


    item.amount -= amount;


    // Adet bittiyse tamamen sil
    if (item.amount <= 0) {

        player.inventory =
            player.inventory.filter(
                inventoryItem =>
                    inventoryItem.id !== itemId
            );

    }


    savePlayer(player);


    return true;

}


// =====================================================
// 📊 OYUNCU İSTATİSTİKLERİ
// =====================================================

function getPlayerStats(user) {

    const player =
        getPlayerData(user);


    if (!player) return null;


    return {

        level:
            player.level,

        xp:
            player.xp,

        requiredXp:
            getRequiredXp(
                player.level
            ),

        totalXp:
            player.totalXp,

        gold:
            player.gold,

        gems:
            player.gems,

        health:
            player.health,

        maxHealth:
            player.maxHealth,

        spouse:
            player.spouse,

        adventures:
            player.adventures,

        wins:
            player.wins,

        losses:
            player.losses,

    };

}


// =====================================================
// 📤 EXPORT
// =====================================================

module.exports = {

    // 👤 Oyuncu
    createPlayer,
    getPlayerData,
    savePlayer,


    // ✨ XP
    getRequiredXp,
    addXp,


    // 💰 Ekonomi
    addGold,
    addGems,


    // ❤️ Can
    changeHealth,
    healPlayer,
    damagePlayer,


    // 🎒 Envanter
    addItem,
    removeItem,


    // 📊 Bilgi
    getPlayerStats,

};