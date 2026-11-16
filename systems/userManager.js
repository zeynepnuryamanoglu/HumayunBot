const fs = require("fs");
const path = require("path");

const usersPath = path.join(
    __dirname,
    "..",
    "database",
    "users.json"
);


// =====================================================
// 📂 DATABASE OKU
// =====================================================

function loadUsers() {

    try {

        if (!fs.existsSync(usersPath)) {

            fs.writeFileSync(
                usersPath,
                "{}"
            );

        }


        const data =
            fs.readFileSync(
                usersPath,
                "utf8"
            );


        return JSON.parse(data);


    } catch (err) {

        console.error(
            "❌ Kullanıcı database okunamadı:",
            err
        );


        return {};

    }

}


// =====================================================
// 💾 DATABASE KAYDET
// =====================================================

function saveUsers(users) {

    try {

        fs.writeFileSync(

            usersPath,

            JSON.stringify(
                users,
                null,
                4
            )

        );


    } catch (err) {

        console.error(
            "❌ Kullanıcı database kaydedilemedi:",
            err
        );

    }

}


// =====================================================
// 👤 KULLANICI OLUŞTUR / GETİR
// =====================================================

function getUser(userId) {

    const users =
        loadUsers();


    // Kullanıcı yoksa oluştur
    if (!users[userId]) {

        users[userId] = {

            userId,

            // 🪙 EKONOMİ
            coins: 0,
            gems: 0,


            // ❤️ CAN
            health: 100,
            maxHealth: 100,


            // 💍 EVLİLİK
            spouse: null,
            marriedAt: null,


            // 🎁 HEDİYELER
            gifts: [],


            // 🎒 ENVANTER
            inventory: [],


            // 🃏 KOLEKSİYON
            collection: [],


            // 👑 İTİBAR
            reputation: 0,


            // 📅 OLUŞTURULMA TARİHİ
            createdAt:
                new Date().toISOString()

        };


        saveUsers(users);

        console.log(
            `👤 Yeni saray sakini oluşturuldu: ${userId}`
        );

    }


    return users[userId];

}


// =====================================================
// 💾 KULLANICI GÜNCELLE
// =====================================================

function saveUser(user) {

    const users =
        loadUsers();


    users[user.userId] =
        user;


    saveUsers(users);

}


// =====================================================
// 🪙 AKÇE EKLE
// =====================================================

function addCoins(userId, amount) {

    const user =
        getUser(userId);


    user.coins += amount;


    saveUser(user);


    return user.coins;

}


// =====================================================
// 🪙 AKÇE ÇIKAR
// =====================================================

function removeCoins(userId, amount) {

    const user =
        getUser(userId);


    user.coins -= amount;


    // Negatif olmasın
    if (user.coins < 0) {

        user.coins = 0;

    }


    saveUser(user);


    return user.coins;

}


// =====================================================
// ❤️ CAN DEĞİŞTİR
// =====================================================

function changeHealth(
    userId,
    amount
) {

    const user =
        getUser(userId);


    user.health += amount;


    // Maksimum can
    if (
        user.health >
        user.maxHealth
    ) {

        user.health =
            user.maxHealth;

    }


    // Minimum can
    if (user.health < 0) {

        user.health = 0;

    }


    saveUser(user);


    return user.health;

}


// =====================================================
// 💎 MÜCEVHER EKLE
// =====================================================

function addGems(
    userId,
    amount
) {

    const user =
        getUser(userId);


    user.gems += amount;


    saveUser(user);


    return user.gems;

}


// =====================================================
// 📊 TÜM KULLANICILARI GETİR
// =====================================================

function getAllUsers() {

    return loadUsers();

}


// =====================================================
// 📦 EXPORT
// =====================================================

module.exports = {

    getUser,

    saveUser,

    addCoins,

    removeCoins,

    changeHealth,

    addGems,

    getAllUsers,

};