const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
} = require("discord.js");


// =====================================================
// 🏪 ANA MAĞAZA PANELİ
// =====================================================

function createShopPanel() {

    const embed =
        new EmbedBuilder()

            .setColor(0xD4AF37)

            .setTitle(
                "🏪 HÜMAYUN SARAY MAĞAZASI"
            )

            .setDescription(

                "👑 **Sarayın en değerli eşyaları burada!**\n\n" +

                "🪙 Kazandığın altınlarla eşya satın alabilir,\n" +

                "🎒 satın aldığın eşyaları envanterinde saklayabilir,\n" +

                "⚔️ maceralarda avantaj elde edebilirsin.\n\n" +

                "Aşağıdan ziyaret etmek istediğin bölümü seç."

            )

            .addFields(

                {
                    name: "❤️ Şifa & Can",

                    value:
                        "🧪 Şifa iksirleri ve can yenileyici eşyalar.",

                    inline: false,
                },

                {
                    name: "💍 Saray Yüzükleri",

                    value:
                        "💍 Evlilik teklifleri için değerli yüzükler.",

                    inline: false,
                },

                {
                    name: "⚔️ Macera Eşyaları",

                    value:
                        "🛡️ Tehlikeli maceralarda sana yardımcı olacak eşyalar.",

                    inline: false,
                }

            )

            .setFooter({

                text:
                    "Hümayun Sarayı • Saray Mağazası",

            })

            .setTimestamp();


    // =================================================
    // 🏪 MAĞAZA KATEGORİ BUTONLARI
    // =================================================

    const row =
    new ActionRowBuilder()

        .addComponents(

            new ButtonBuilder()

                .setCustomId(
                    "shop_health"
                )

                .setLabel(
                    "Şifa"
                )

                .setEmoji(
                    "❤️"
                )

                .setStyle(
                    ButtonStyle.Success
                ),


            new ButtonBuilder()

                .setCustomId(
                    "shop_rings"
                )

                .setLabel(
                    "Yüzükler"
                )

                .setEmoji(
                    "💍"
                )

                .setStyle(
                    ButtonStyle.Primary
                ),


            new ButtonBuilder()

                .setCustomId(
                    "shop_adventure"
                )

                .setLabel(
                    "Macera"
                )

                .setEmoji(
                    "⚔️"
                )

                .setStyle(
                    ButtonStyle.Danger
                ),


            new ButtonBuilder()

                .setCustomId(
                    "shop_game"
                )

                .setLabel(
                    "Oyun Merkezi"
                )

                .setEmoji(
                    "👑"
                )

                .setStyle(
                    ButtonStyle.Secondary
                )

        );


    return {

        embeds: [
            embed,
        ],

        components: [
            row,
        ],

    };

}


// =====================================================
// ❤️ ŞİFA MAĞAZASI
// =====================================================

function createHealthShopPanel(items) {

    const embed =
        new EmbedBuilder()

            .setColor(0xE74C3C)

            .setTitle(
                "❤️ SARAY ŞİFA ODASI"
            )

            .setDescription(
                "🧪 Saray hekimlerinin hazırladığı özel iksirler."
            );


    items.forEach(item => {

        embed.addFields({

            name:
                `${item.emoji} ${item.name}`,

            value:

                `${item.description}\n\n` +

                `🪙 **${item.price.toLocaleString("tr-TR")} Altın**`,

            inline: false,

        });

    });


    embed.setFooter({

        text:
            "Bir eşya seçerek satın alabilirsin.",

    });


    const rows = [];


    // Discord'da bir satırda maksimum 5 buton
    for (
        let i = 0;
        i < items.length;
        i += 5
    ) {

        const row =
            new ActionRowBuilder();


        const currentItems =
            items.slice(i, i + 5);


        currentItems.forEach(item => {

            row.addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        `shop_buy:${item.id}`
                    )

                    .setLabel(
                        item.name
                    )

                    .setEmoji(
                        item.emoji
                    )

                    .setStyle(
                        ButtonStyle.Success
                    )

            );

        });


        rows.push(row);

    }


    // =================================================
    // 🔙 GERİ DÖN
    // =================================================

    const backRow =
        new ActionRowBuilder()

            .addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        "shop_main"
                    )

                    .setLabel(
                        "Ana Mağaza"
                    )

                    .setEmoji(
                        "🏪"
                    )

                    .setStyle(
                        ButtonStyle.Secondary
                    )

            );


    rows.push(backRow);


    return {

        embeds: [
            embed,
        ],

        components:
            rows,

    };

}


// =====================================================
// 💍 YÜZÜK MAĞAZASI
// =====================================================

function createRingShopPanel(items) {

    const embed =
        new EmbedBuilder()

            .setColor(0xFF69B4)

            .setTitle(
                "💍 HÜMAYUN SARAY YÜZÜKLERİ"
            )

            .setDescription(
                "👑 Sarayın en değerli yüzüklerini incele."
            );


    items.forEach(item => {

        embed.addFields({

            name:
                `${item.emoji} ${item.name}`,

            value:

                `${item.description}\n\n` +

                `🪙 **${item.price.toLocaleString("tr-TR")} Altın**`,

            inline: false,

        });

    });


    embed.setFooter({

        text:
            "Yüzükler gelecekte evlilik tekliflerinde kullanılacak.",

    });


    const rows = [];


    for (
        let i = 0;
        i < items.length;
        i += 5
    ) {

        const row =
            new ActionRowBuilder();


        const currentItems =
            items.slice(i, i + 5);


        currentItems.forEach(item => {

            row.addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        `shop_buy:${item.id}`
                    )

                    .setLabel(
                        item.name
                    )

                    .setEmoji(
                        item.emoji
                    )

                    .setStyle(
                        ButtonStyle.Primary
                    )

            );

        });


        rows.push(row);

    }


    const backRow =
        new ActionRowBuilder()

            .addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        "shop_main"
                    )

                    .setLabel(
                        "Ana Mağaza"
                    )

                    .setEmoji(
                        "🏪"
                    )

                    .setStyle(
                        ButtonStyle.Secondary
                    )

            );


    rows.push(backRow);


    return {

        embeds: [
            embed,
        ],

        components:
            rows,

    };

}


// =====================================================
// ⚔️ MACERA MAĞAZASI
// =====================================================

function createAdventureShopPanel(items) {

    const embed =
        new EmbedBuilder()

            .setColor(0x800000)

            .setTitle(
                "⚔️ SARAY MACERA TEÇHİZATI"
            )

            .setDescription(
                "🛡️ Tehlikeli maceralara çıkmadan önce hazırlığını yap."
            );


    items.forEach(item => {

        embed.addFields({

            name:
                `${item.emoji} ${item.name}`,

            value:

                `${item.description}\n\n` +

                `🪙 **${item.price.toLocaleString("tr-TR")} Altın**`,

            inline: false,

        });

    });


    embed.setFooter({

        text:
            "Macera eşyaları gelecekte maceralarda avantaj sağlayacak.",

    });


    const rows = [];


    for (
        let i = 0;
        i < items.length;
        i += 5
    ) {

        const row =
            new ActionRowBuilder();


        const currentItems =
            items.slice(i, i + 5);


        currentItems.forEach(item => {

            row.addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        `shop_buy:${item.id}`
                    )

                    .setLabel(
                        item.name
                    )

                    .setEmoji(
                        item.emoji
                    )

                    .setStyle(
                        ButtonStyle.Danger
                    )

            );

        });


        rows.push(row);

    }


    const backRow =
        new ActionRowBuilder()

            .addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        "shop_main"
                    )

                    .setLabel(
                        "Ana Mağaza"
                    )

                    .setEmoji(
                        "🏪"
                    )

                    .setStyle(
                        ButtonStyle.Secondary
                    )

            );


    rows.push(backRow);


    return {

        embeds: [
            embed,
        ],

        components:
            rows,

    };

}


// =====================================================
// 📤 EXPORT
// =====================================================

module.exports = {

    createShopPanel,

    createHealthShopPanel,

    createRingShopPanel,

    createAdventureShopPanel,

};