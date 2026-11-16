const {
    getPlayerData,
    savePlayer,
    addGold,
    addXp,
    changeHealth,
    addItem,
} = require("./gameManager");


// =====================================================
// ⚔️ HÜMAYUN SARAY MACERA SİSTEMİ
// =====================================================

// Kullanıcının o anda içinde bulunduğu macera
const activeAdventures = new Map();


// =====================================================
// 🎲 MACERA SENARYOLARI
// =====================================================

const adventures = [

    {
        id: "mysterious_chest",

        title: "🏰 Gizemli Hazine Odası",

        description:
            "Sarayın terk edilmiş bir odasında eski bir sandık buldun.\n\n" +
            "Sandığın üzerinde iki farklı mühür var. " +
            "Hangisini açacağın tamamen sana kalmış... 👀",

        choices: [

            {
                id: "gold",

                label: "🪙 Altın Mührünü Aç",

                result:
                    "Sandığın içinden eski saray altınları çıktı!",

                gold: 350,

                xp: 40,

                health: 0,

                win: true,

            },

            {
                id: "blood",

                label: "🩸 Kan Mührünü Aç",

                result:
                    "Mühür kırıldığı anda gizli bir tuzak çalıştı!",

                gold: -150,

                xp: 60,

                health: -25,

                win: false,

            },

        ],

    },


    // =================================================
    // 🌲 GİZLİ BAHÇE
    // =================================================

    {
        id: "secret_garden",

        title: "🌹 Sarayın Gizli Bahçesi",

        description:
            "Sarayın arka tarafında daha önce hiç görmediğin " +
            "gizli bir bahçe keşfettin.\n\n" +
            "Bahçenin ortasında parlayan bir çiçek ve " +
            "kilitli eski bir sandık bulunuyor.",

        choices: [

            {
                id: "flower",

                label: "🌹 Parlayan Çiçeği Al",

                result:
                    "Çiçeğin yapraklarının arasında değerli bir mücevher buldun!",

                gold: 100,

                gems: 1,

                xp: 35,

                health: 0,

                win: true,

            },

            {
                id: "chest",

                label: "🔐 Eski Sandığı Zorla Aç",

                result:
                    "Sandığı açmayı başardın ama içerideki mekanizma elini yaraladı.",

                gold: 500,

                xp: 50,

                health: -20,

                win: true,

            },

        ],

    },


    // =================================================
    // 🐍 YILANLI GEÇİT
    // =================================================

    {
        id: "snake_passage",

        title: "🐍 Yasak Saray Geçidi",

        description:
            "Duvarın arkasında gizli bir geçit buldun.\n\n" +
            "İçeriden garip sesler geliyor. " +
            "Geçidin sonunda değerli bir şey olduğu belli...",

        choices: [

            {
                id: "enter",

                label: "⚔️ Geçide Gir",

                result:
                    "Tehlikeyi göze aldın ve geçidin sonunda saray hazinesini buldun!",

                gold: 700,

                xp: 75,

                health: -30,

                win: true,

            },

            {
                id: "leave",

                label: "🚪 Geri Dön",

                result:
                    "Tehlikeyi fark edip geri döndün. Güvenli ama ödülsüz.",

                gold: 50,

                xp: 15,

                health: 0,

                win: true,

            },

        ],

    },


    // =================================================
    // 👑 PADİŞAHIN ODASI
    // =================================================

    {
        id: "royal_room",

        title: "👑 Mühürlü Saray Odası",

        description:
            "Uzun zamandır kullanılmayan bir saray odasının kapısını buldun.\n\n" +
            "Kapının üzerinde eski bir Hümayun mührü var.",

        choices: [

            {
                id: "open",

                label: "🔑 Kapıyı Aç",

                result:
                    "Odanın içinde unutulmuş saray hazineleri buldun!",

                gold: 450,

                xp: 55,

                health: 0,

                win: true,

            },

            {
                id: "break",

                label: "💥 Kapıyı Kır",

                result:
                    "Kapıyı kırdın fakat düşen taşlardan biri sana çarptı.",

                gold: 800,

                xp: 80,

                health: -40,

                win: true,

            },

        ],

    },


    // =================================================
    // 🌙 GECE MACERASI
    // =================================================

    {
        id: "night_corridor",

        title: "🌙 Gece Sarayı",

        description:
            "Gece yarısı sarayın koridorlarında yalnız başına yürürken " +
            "uzaktan bir ışık gördün.\n\n" +
            "Işığın geldiği yerde küçük bir kese duruyor.",

        choices: [

            {
                id: "take",

                label: "🪙 Keseyi Al",

                result:
                    "Kesede bir miktar saray altını vardı!",

                gold: 250,

                xp: 30,

                health: 0,

                win: true,

            },

            {
                id: "follow",

                label: "👀 Işığı Takip Et",

                result:
                    "Işığı takip ederken gizli bir tuzağa bastın!",

                gold: 600,

                xp: 70,

                health: -35,

                win: true,

            },

        ],

    },


    // =================================================
    // 💎 KAYIP HAZİNE
    // =================================================

    {
        id: "lost_treasure",

        title: "💎 Kayıp Saray Hazinesi",

        description:
            "Haritada yıllardır kayıp olduğu düşünülen bir hazine odasını buldun.\n\n" +
            "Önünde iki yol var.",

        choices: [

            {
                id: "safe",

                label: "🛡️ Güvenli Yolu Seç",

                result:
                    "Güvenli yolu takip ederek küçük ama değerli bir hazine buldun.",

                gold: 300,

                gems: 1,

                xp: 45,

                health: 0,

                win: true,

            },

            {
                id: "danger",

                label: "☠️ Tehlikeli Yolu Seç",

                result:
                    "Tehlikeli yolu seçtin ve büyük hazineye ulaştın ama ağır yaralandın.",

                gold: 1200,

                xp: 100,

                health: -50,

                win: true,

            },

        ],

    },

];


// =====================================================
// 🎲 RASTGELE MACERA SEÇ
// =====================================================

function getRandomAdventure() {

    const index =
        Math.floor(
            Math.random() * adventures.length
        );

    return adventures[index];

}


// =====================================================
// ⚔️ MACERAYI BAŞLAT
// =====================================================

function startAdventure(user) {

    const player =
        getPlayerData(user);

    if (!player) {

        return {

            success: false,

            message:
                "❌ Oyuncu bulunamadı.",

        };

    }


    // Aynı anda ikinci maceraya çıkamasın
    if (activeAdventures.has(player.userId)) {

        return {

            success: false,

            message:
                "⚔️ Zaten bir maceranın içindesin! Önce mevcut maceranı tamamla.",

        };

    }


    // Canı yoksa maceraya çıkamasın
    if (player.health <= 0) {

        return {

            success: false,

            message:
                "💀 Canın kalmamış! Önce kendini iyileştirmen gerekiyor.",

        };

    }


    const adventure =
        getRandomAdventure();


    activeAdventures.set(

        player.userId,

        {

            adventureId:
                adventure.id,

            startedAt:
                Date.now(),

        }

    );


    return {

        success: true,

        adventure,

    };

}


// =====================================================
// 🎯 MACERA SEÇİMİ
// =====================================================

function chooseAdventure(
    user,
    choiceId
) {

    const player =
        getPlayerData(user);


    if (!player) {

        return {

            success: false,

            message:
                "❌ Oyuncu bulunamadı.",

        };

    }


    const active =
        activeAdventures.get(
            player.userId
        );


    if (!active) {

        return {

            success: false,

            message:
                "❌ Şu anda devam eden bir maceran yok.",

        };

    }


    const adventure =
        adventures.find(
            adventure =>
                adventure.id ===
                active.adventureId
        );


    if (!adventure) {

        activeAdventures.delete(
            player.userId
        );

        return {

            success: false,

            message:
                "❌ Macera bulunamadı.",

        };

    }


    const choice =
        adventure.choices.find(
            choice =>
                choice.id === choiceId
        );


    if (!choice) {

        return {

            success: false,

            message:
                "❌ Geçersiz seçim.",

        };

    }


    // =================================================
    // 📊 MACERA İSTATİSTİĞİ
    // =================================================

    player.adventures++;


    if (choice.win) {

        player.wins++;

    } else {

        player.losses++;

    }


    // =================================================
    // 🪙 ALTIN
    // =================================================

    if (choice.gold) {

        addGold(
            player.userId,
            choice.gold
        );

    }


    // =================================================
    // 💎 MÜCEVHER
    // =================================================

    if (choice.gems) {

        player.gems +=
            choice.gems;

    }


    // =================================================
    // ❤️ CAN
    // =================================================

    if (choice.health) {

        changeHealth(
            player.userId,
            choice.health
        );

    }


    // =================================================
    // ✨ XP
    // =================================================

    let levelResult = null;


    if (choice.xp) {

        levelResult =
            addXp(
                player.userId,
                choice.xp
            );

    }


    // Güncel oyuncuyu al
    const updatedPlayer =
        getPlayerData(
            player.userId
        );


    // İstatistikleri kaydet
    savePlayer(
        updatedPlayer
    );


    // Macera tamamlandı
    activeAdventures.delete(
        player.userId
    );


    return {

        success: true,

        adventure,

        choice,

        player:
            updatedPlayer,

        levelResult,

    };

}


// =====================================================
// 🔍 AKTİF MACERA
// =====================================================

function getActiveAdventure(user) {

    const player =
        getPlayerData(user);


    if (!player) return null;


    return activeAdventures.get(
        player.userId
    ) || null;

}


// =====================================================
// 📤 EXPORT
// =====================================================

module.exports = {

    getRandomAdventure,

    startAdventure,

    chooseAdventure,

    getActiveAdventure,

};