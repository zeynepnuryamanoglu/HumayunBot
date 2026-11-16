const {
    createGamePanel,
} = require("./gamePanel");

let panelMessage = null;
let panelChannelId = null;
let messageCount = 0;

const MESSAGE_LIMIT = 5;


// =====================================================
// 👑 OYUN PANELİNİ OLUŞTUR / YENİLE
// =====================================================

async function createOrRefreshGamePanel(channel) {

    // Eski panel varsa sil
    if (panelMessage) {
        try {
            await panelMessage.delete();
        } catch (error) {
            // Mesaj zaten silinmiş olabilir
        }
    }

    // Yeni panel oluştur
    panelMessage = await channel.send(
        createGamePanel()
    );

    // Panelin bulunduğu kanalı kaydet
    panelChannelId = channel.id;

    // Mesaj sayacını sıfırla
    messageCount = 0;

    return panelMessage;
}


// =====================================================
// 💬 KULLANICI MESAJLARINI SAY
// =====================================================

async function countUserMessage(message) {

    // Bot mesajlarını sayma
    if (message.author.bot) {
        return;
    }

    // Oyun panelinin kurulduğu kanal değilse sayma
    if (
        !panelChannelId ||
        message.channel.id !== panelChannelId
    ) {
        return;
    }

    messageCount++;

    console.log(
        `🎮 Oyun paneli mesaj sayacı: ${messageCount}/${MESSAGE_LIMIT}`
    );

    // 5 mesaja ulaşmadıysa bekle
    if (messageCount < MESSAGE_LIMIT) {
        return;
    }

    // 5 mesaj oldu → paneli yenile
    console.log(
        "🔄 Oyun paneli yenileniyor..."
    );

    await createOrRefreshGamePanel(
        message.channel
    );
}


// =====================================================
// 🔍 PANEL MESAJI
// =====================================================

function getPanelMessage() {
    return panelMessage;
}


// =====================================================
// 🔄 SAYACI SIFIRLA
// =====================================================

function resetMessageCount() {
    messageCount = 0;
}


// =====================================================
// 📤 EXPORT
// =====================================================

module.exports = {
    createOrRefreshGamePanel,
    countUserMessage,
    getPanelMessage,
    resetMessageCount,
};