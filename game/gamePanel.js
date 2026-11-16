const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
} = require("discord.js");


// =====================================================
// 👑 HÜMAYUN OYUN MERKEZİ PANELİ
// =====================================================

function createGamePanel() {

    const embed =

        new EmbedBuilder()

            .setColor(0x800000)

            .setTitle(
                "👑 HÜMAYUN SARAYI • OYUN MERKEZİ"
            )

            .setDescription(

                "🏰 **Hümayun Sarayı'na hoş geldin.**\n\n" +

                "Saraydaki yerini al, servetini büyüt, " +

                "maceraya çık ve adını tarihe yazdır.\n\n" +

                "Aşağıdaki menüden yapmak istediğin işlemi seç."

            )

            .addFields(

                {
                    name: "👤 Saray Profili",

                    value:
                        "Seviyeni, altınını, canını ve diğer bilgilerini görüntüle.",

                    inline: false,
                },

                {
                    name: "⚔️ Saray Macerası",

                    value:
                        "Riskli maceralara çık, ödüller kazan veya tehlikelerle karşılaş.",

                    inline: false,
                },

                {
                    name: "🎒 Envanter",

                    value:
                        "Topladığın eşyaları ve hazinelerini görüntüle.",

                    inline: false,
                },

                {
                    name: "💰 Saray Hazinesi",

                    value:
                        "Altınlarını, mücevherlerini ve servetini yönet.",

                    inline: false,
                },

                {
                    name: "💍 Saray İlişkileri",

                    value:
                        "Evlilik, eş ve diğer özel ilişkilerini görüntüle.",

                    inline: false,
                },

                {
                    name: "🏪 Saray Mağazası",

                    value:
                        "Altınlarınla yüzükler, şifa iksirleri ve macera eşyaları satın al.",

                    inline: false,
                }

            )

            .setFooter({

                text:
                    "Hümayun Sarayı • Oyun Sistemi",

            })

            .setTimestamp();


    // =====================================================
    // 👤 PROFİL + ⚔️ MACERA + 🎒 ENVANTER
    // =====================================================

    const row1 =

        new ActionRowBuilder()

            .addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        "game_profile"
                    )

                    .setLabel(
                        "Profil"
                    )

                    .setEmoji(
                        "👤"
                    )

                    .setStyle(
                        ButtonStyle.Primary
                    ),


                new ButtonBuilder()

                    .setCustomId(
                        "game_adventure"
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
                        "game_inventory"
                    )

                    .setLabel(
                        "Envanter"
                    )

                    .setEmoji(
                        "🎒"
                    )

                    .setStyle(
                        ButtonStyle.Secondary
                    )

            );


    // =====================================================
    // 💰 HAZİNE + 💍 İLİŞKİLER + 🏪 MAĞAZA
    // =====================================================

    const row2 =

        new ActionRowBuilder()

            .addComponents(

                new ButtonBuilder()

                    .setCustomId(
                        "game_treasure"
                    )

                    .setLabel(
                        "Hazinem"
                    )

                    .setEmoji(
                        "💰"
                    )

                    .setStyle(
                        ButtonStyle.Success
                    ),


                new ButtonBuilder()

                    .setCustomId(
                        "game_relationship"
                    )

                    .setLabel(
                        "İlişkiler"
                    )

                    .setEmoji(
                        "💍"
                    )

                    .setStyle(
                        ButtonStyle.Primary
                    ),


                new ButtonBuilder()

                    .setCustomId(
                        "game_shop"
                    )

                    .setLabel(
                        "Mağaza"
                    )

                    .setEmoji(
                        "🏪"
                    )

                    .setStyle(
                        ButtonStyle.Success
                    )

            );


    // =====================================================
    // 📤 PANELİ DÖNDÜR
    // =====================================================

    return {

        embeds: [
            embed,
        ],

        components: [
            row1,
            row2,
        ],

    };

}


// =====================================================
// 📤 EXPORT
// =====================================================

module.exports = {

    createGamePanel,

};