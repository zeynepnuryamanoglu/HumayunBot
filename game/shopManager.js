const {
    getPlayerData,
    addGold,
    addItem,
    healPlayer,
    removeItem,
} = require("./gameManager");


// =====================================================
// 🛒 HÜMAYUN SARAY MAĞAZASI
// =====================================================

const shopItems = [

    // =================================================
    // 💍 EVLİLİK
    // =================================================

    {
        id: "silver_ring",
        name: "Gümüş Yüzük",
        emoji: "💍",
        description:
            "Sarayda bir evlilik teklifinde kullanılabilecek zarif bir yüzük.",
        price: 1000,
        type: "marriage",
        tier: "silver",
    },

    {
        id: "gold_ring",
        name: "Altın Yüzük",
        emoji: "💛",
        description:
            "Değerli ve gösterişli bir saray yüzüğü.",
        price: 2500,
        type: "marriage",
        tier: "gold",
    },

    {
        id: "royal_ring",
        name: "Hümayun Yüzüğü",
        emoji: "👑",
        description:
            "Sarayın en değerli evlilik yüzüklerinden biri.",
        price: 7500,
        type: "marriage",
        tier: "royal",
    },


    // =================================================
    // ❤️ CAN EŞYALARI
    // =================================================

    {
        id: "small_potion",
        name: "Küçük Şifa İksiri",
        emoji: "🧪",
        description:
            "20 can yeniler.",
        price: 300,
        type: "health",
        healAmount: 20,
    },

    {
        id: "medium_potion",
        name: "Saray Şifa İksiri",
        emoji: "⚗️",
        description:
            "50 can yeniler.",
        price: 700,
        type: "health",
        healAmount: 50,
    },

    {
        id: "royal_potion",
        name: "Hümayun İksiri",
        emoji: "❤️",
        description:
            "Canını tamamen doldurur.",
        price: 1500,
        type: "health",
        healAmount: 9999,
    },


    // =================================================
    // 🛡️ MACERA EŞYALARI
    // =================================================

    {
        id: "royal_shield",
        name: "Saray Kalkanı",
        emoji: "🛡️",
        description:
            "Maceralarda seni tehlikelerden koruyabilir.",
        price: 2000,
        type: "adventure",
        effect: "protection",
    },

    {
        id: "lucky_charm",
        name: "Şans Tılsımı",
        emoji: "🍀",
        description:
            "Maceralarda şansını artırabilir.",
        price: 1800,
        type: "adventure",
        effect: "luck",
    },

    {
        id: "royal_key",
        name: "Saray Anahtarı",
        emoji: "🗝️",
        description:
            "Gizli saray odalarını açabilecek özel bir anahtar.",
        price: 3000,
        type: "special",
        effect: "secret_room",
    },

];


// =====================================================
// 🛒 TÜM MAĞAZA EŞYALARINI GETİR
// =====================================================

function getShopItems() {

    return shopItems;

}


// =====================================================
// 🔍 EŞYA BUL
// =====================================================

function getShopItem(itemId) {

    return shopItems.find(
        item => item.id === itemId
    ) || null;

}


// =====================================================
// 💰 EŞYA SATIN AL
// =====================================================

function buyItem(user, itemId) {

    const player =
        getPlayerData(user);


    if (!player) {

        return {

            success: false,

            message:
                "❌ Oyuncu bulunamadı.",

        };

    }


    const item =
        getShopItem(itemId);


    if (!item) {

        return {

            success: false,

            message:
                "❌ Bu eşya mağazada bulunamadı.",

        };

    }


    // =================================================
    // 💰 YETERLİ ALTIN KONTROLÜ
    // =================================================

    if (player.gold < item.price) {

        return {

            success: false,

            message:

                `❌ Yeterli altının yok!\n\n` +

                `🪙 Gerekli: **${item.price.toLocaleString("tr-TR")} altın**\n` +

                `💰 Sende olan: **${player.gold.toLocaleString("tr-TR")} altın**`,

        };

    }


    // =================================================
    // 💸 ALTINI DÜŞ
    // =================================================

    addGold(
        user,
        -item.price
    );


    // =================================================
    // 🎒 EŞYAYI ENVANTERE EKLE
    // =================================================

    addItem(
        user,
        {

            id: item.id,

            name: item.name,

            emoji: item.emoji,

            description:
                item.description,

            amount: 1,

        }
    );


    return {

        success: true,

        item,

        player:
            getPlayerData(user),

    };

}


// =====================================================
// 🧪 EŞYA KULLAN
// =====================================================

function useItem(user, itemId) {

    const player =
        getPlayerData(user);


    if (!player) {

        return {

            success: false,

            message:
                "❌ Oyuncu bulunamadı.",

        };

    }


    const inventoryItem =
        player.inventory.find(
            item =>
                item.id === itemId
        );


    if (!inventoryItem) {

        return {

            success: false,

            message:
                "❌ Bu eşya envanterinde bulunmuyor.",

        };

    }


    const shopItem =
        getShopItem(itemId);


    if (!shopItem) {

        return {

            success: false,

            message:
                "❌ Bu eşya kullanılamıyor.",

        };

    }


    // =================================================
    // ❤️ ŞİFA İKSİRLERİ
    // =================================================

    if (shopItem.type === "health") {


        // Can zaten doluysa iksiri harcama
        if (
            player.health >=
            player.maxHealth
        ) {

            return {

                success: false,

                message:
                    "❤️ Canın zaten tamamen dolu!",

            };

        }


        const oldHealth =
            player.health;


        // Canı doldur
        healPlayer(
            user,
            shopItem.healAmount
        );


        const newPlayer =
            getPlayerData(user);


        const healed =
            newPlayer.health -
            oldHealth;


        // =================================================
        // 🎒 KULLANILAN İKSİRİ ENVANTERDEN SİL
        // =================================================

        removeItem(
            user,
            itemId,
            1
        );


        return {

            success: true,

            type: "health",

            healed,

            player:
                getPlayerData(user),

            item:
                shopItem,

        };

    }


    // =================================================
    // 💍 YÜZÜKLER
    // =================================================

    if (
        shopItem.type ===
        "marriage"
    ) {

        return {

            success: false,

            message:

                "💍 Bu yüzük doğrudan kullanılamaz.\n" +

                "İleride evlilik teklifinde kullanabileceksin!",

        };

    }


    // =================================================
    // ⚔️ MACERA EŞYALARI
    // =================================================

    if (
        shopItem.type ===
        "adventure"
    ) {

        return {

            success: false,

            message:

                "⚔️ Bu eşya doğrudan kullanılamaz.\n" +

                "Macera sırasında otomatik olarak etkili olacaktır!",

        };

    }


    // =================================================
    // 👑 ÖZEL EŞYALAR
    // =================================================

    return {

        success: false,

        message:
            "❌ Bu eşya şu anda kullanılamıyor.",

    };

}


// =====================================================
// 📤 EXPORT
// =====================================================

module.exports = {

    getShopItems,

    getShopItem,

    buyItem,

    useItem,

};