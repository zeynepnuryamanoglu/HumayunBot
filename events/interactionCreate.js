const {
    Events,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    StringSelectMenuBuilder,
    EmbedBuilder,
} = require("discord.js");

const {
    createGamePanel,
} = require("../game/gamePanel");

const { spawn } = require("child_process");
const path = require("path");


const {
    getPlayerData,
    getRequiredXp,
} = require("../game/gameManager");

const {
    startAdventure,
    chooseAdventure,
} = require("../game/adventureManager");

const {
    createAdventurePanel,
    createAdventureResult,
} = require("../game/adventurePanel");

const {
    createShopPanel,
    createHealthShopPanel,
    createRingShopPanel,
    createAdventureShopPanel,
} = require("../game/shopPanel");


const {
    getShopItems,
    buyItem,
} = require("../game/shopManager");


const {
    getPlayer,
    getQueue,
    getCurrentSong,
    playPrevious,
    stopMusic,
    toggleLoop,
    playPlaylist,
    getPanelMessage,
    setPanelMessage,
    deleteOldMusicPanels,
} = require("../music/musicManager");


const {
    createMusicPanel,
} = require("../music/musicPanel");


const play = require("play-dl");


module.exports = {

    name: Events.InteractionCreate,


    async execute(interaction) {


        // =====================================================
        // 🌍 GUILD DIŞINDA ÇALIŞMASIN
        // =====================================================

        if (!interaction.guild) return;


        // =====================================================
        // 🎛️ BUTTON İŞLEMLERİ
        // =====================================================

        if (interaction.isButton()) {


            const guildId =
                interaction.guild.id;


            // =====================================================
            // 👑 HÜMAYUN OYUN MERKEZİ
            // =====================================================


            // =====================================================
            // 👤 SARAY PROFİLİ
            // =====================================================

            if (interaction.customId === "game_profile") {


                const player =
                    getPlayerData(interaction.user);


                if (!player) {

                    return interaction.reply({

                        content:
                            "❌ Profil oluşturulurken bir hata meydana geldi.",

                        ephemeral: true,

                    });

                }


                const requiredXp =
                    getRequiredXp(player.level);


                // =================================================
                // 💍 EVLİLİK BİLGİSİ
                // =================================================

                let spouseText =
                    "💔 Bekâr";


                if (player.spouse) {

                    try {

                        const spouse =
                            await interaction.client.users.fetch(
                                player.spouse
                            );


                        spouseText =
                            `💍 ${spouse.username}`;

                    } catch (error) {

                        spouseText =
                            "💍 Bilinmeyen Kullanıcı";

                    }

                }


                // =================================================
                // 👑 PROFİL EMBED
                // =================================================

                const embed =
                    new EmbedBuilder()

                        .setColor(0x800000)

                        .setAuthor({

                            name:
                                `${interaction.user.username}'ın Saray Profili`,

                            iconURL:
                                interaction.user.displayAvatarURL(),

                        })

                        .setThumbnail(

                            interaction.user.displayAvatarURL({
                                size: 256,
                            })

                        )

                        .setTitle(
                            "👑 HÜMAYUN SARAY PROFİLİ"
                        )

                        .setDescription(
                            `🏰 **${interaction.user.username}**, saraydaki yolculuğuna devam ediyor.`
                        )

                        .addFields(

                            {

                                name:
                                    "🏰 Saray Seviyesi",

                                value:
                                    `**Seviye ${player.level}**`,

                                inline: true,

                            },

                            {

                                name:
                                    "✨ Saray Tecrübesi",

                                value:
                                    `**${player.xp} / ${requiredXp} XP**`,

                                inline: true,

                            },

                            {

                                name:
                                    "❤️ Sağlık",

                                value:
                                    `**${player.health} / ${player.maxHealth}**`,

                                inline: true,

                            },

                            {

                                name:
                                    "🪙 Altın",

                                value:
                                    `**${player.gold.toLocaleString("tr-TR")}**`,

                                inline: true,

                            },

                            {

                                name:
                                    "💎 Mücevher",

                                value:
                                    `**${player.gems.toLocaleString("tr-TR")}**`,

                                inline: true,

                            },

                            {

                                name:
                                    "💍 Saray İlişkisi",

                                value:
                                    spouseText,

                                inline: true,

                            },

                            {

                                name:
                                    "⚔️ Macera İstatistikleri",

                                value:

                                    `🗺️ Macera: **${player.adventures}**\n` +

                                    `🏆 Zafer: **${player.wins}**\n` +

                                    `💀 Kayıp: **${player.losses}**`,

                                inline: false,

                            }

                        )

                        .setFooter({

                            text:
                                "Hümayun Sarayı • Profil Sistemi",

                        })

                        .setTimestamp();


                // =================================================
                // 📢 HERKES PROFİLÜ GÖREBİLİR
                // =================================================

                return interaction.reply({

                    embeds: [
                        embed,
                    ],

                });

            }


            // =====================================================
            // ⚔️ SARAY MACERASI
            // =====================================================

             if (interaction.customId === "game_adventure") {
    const result = startAdventure(interaction.user);

    if (!result.success) {
        return interaction.reply({
            content: result.message,
            ephemeral: true,
        });
    }

    return interaction.reply(
        createAdventurePanel(
            result.adventure,
            interaction.user
        )
    );
}
if (interaction.customId.startsWith("adventure_choice:")) {
    const parts = interaction.customId.split(":");

    const ownerId = parts[1];
    const choiceId = parts[2];

    // Maceranın sahibi sadece kendi seçimini yapabilir
    if (interaction.user.id !== ownerId) {
        return interaction.reply({
            content:
                "❌ Bu macera sana ait değil. Kendi maceranı başlatmak için ⚔️ **Saray Macerası** butonunu kullan.",
            ephemeral: true,
        });
    }

    const result = chooseAdventure(
        interaction.user,
        choiceId
    );

    if (!result.success) {
        return interaction.reply({
            content: result.message,
            ephemeral: true,
        });
    }

    return interaction.update(
        createAdventureResult(
            result,
            interaction.user
        )
    );
}


            // =====================================================
            // 🎒 ENVANTER
            // =====================================================

if (interaction.customId === "game_inventory") {

    const player =
        getPlayerData(interaction.user);

    let inventoryText = "";

    if (
        !player.inventory ||
        player.inventory.length === 0
    ) {
        inventoryText =
            "📭 Envanterin şu anda boş.";
    } else {
        inventoryText =
            player.inventory
                .map(item =>
                    `${item.emoji || "📦"} **${item.name}** ×${item.amount}`
                )
                .join("\n");
    }

    const embed =
        new EmbedBuilder()
            .setColor(0x800000)
            .setTitle(
                `🎒 ${interaction.user.username}'ın Envanteri`
            )
            .setThumbnail(
                interaction.user.displayAvatarURL({
                    size: 256,
                })
            )
            .setDescription(
                inventoryText
            )
            .setFooter({
                text:
                    "Hümayun Sarayı • Envanter Sistemi",
            });

    const rows = [];

            // =================================================
            // 🧪 KULLANILABİLİR EŞYALAR
            // =================================================

    if (
        player.inventory &&
        player.inventory.length > 0
    ) {

        const usableItems =
            player.inventory.filter(item =>
                item.id.includes("potion")
            );

        for (
            let i = 0;
            i < usableItems.length;
            i += 5
        ) {

            const rowItems =
                usableItems.slice(i, i + 5);

            const row =
                new ActionRowBuilder();

            rowItems.forEach(item => {

                row.addComponents(
                    new ButtonBuilder()
                        .setCustomId(
                            `inventory_use:${item.id}`
                        )
                        .setLabel(
                            `Kullan: ${item.name}`
                        )
                        .setEmoji(
                            item.emoji || "📦"
                        )
                        .setStyle(
                            ButtonStyle.Success
                        )
                );

            });

            rows.push(row);
        }
    }

    return interaction.reply({
        embeds: [embed],
        components: rows,
    });
}
            // =====================================================
            // 🧪 ENVANTERDEN EŞYA KULLAN
            // =====================================================

if (
    interaction.customId.startsWith(
        "inventory_use:"
    )
) {

    const itemId =
        interaction.customId.split(":")[1];

    const result =
        useItem(
            interaction.user,
            itemId
        );

    if (!result.success) {
        return interaction.reply({
            content: result.message,
            flags: MessageFlags.Ephemeral,
        });
    }

    const player =
        result.player;

    const embed =
        new EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle("🧪 Şifa İksiri Kullanıldı!")
            .setDescription(
                `👑 <@${interaction.user.id}>\n\n` +
                `**${result.item.name}** kullandın.\n\n` +
                `❤️ **+${result.healed} Can** yenilendi!`
            )
            .addFields({
                name: "📊 Güncel Durum",
                value:
                    `❤️ **Can:** ${player.health}/${player.maxHealth}\n` +
                    `🪙 **Altın:** ${player.gold}\n` +
                    `💎 **Elmas:** ${player.gems}`,
            })
            .setFooter({
                text:
                    "Hümayun Sarayı • Envanter Sistemi",
            });

    return interaction.reply({
        embeds: [embed],
    });
}


            // =====================================================
            // 💰 SARAY HAZİNESİ
            // =====================================================

            if (interaction.customId === "game_treasure") {


                const player =
                    getPlayerData(interaction.user);


                const embed =
                    new EmbedBuilder()

                        .setColor(0xD4AF37)

                        .setTitle(
                            "💰 HÜMAYUN SARAY HAZİNESİ"
                        )

                        .setDescription(
                            `👤 **${interaction.user.username}'ın serveti**`
                        )

                        .addFields(

                            {

                                name:
                                    "🪙 Altın",

                                value:
                                    `**${player.gold.toLocaleString("tr-TR")}** 🪙`,

                                inline: true,

                            },

                            {

                                name:
                                    "💎 Mücevher",

                                value:
                                    `**${player.gems.toLocaleString("tr-TR")}** 💎`,

                                inline: true,

                            }

                        )

                        .setFooter({

                            text:
                                "Hümayun Sarayı • Saray Hazinesi",

                        });


                return interaction.reply({

                    embeds: [
                        embed,
                    ],

                    

                });

            }


            // =====================================================
            // 💍 İLİŞKİLER
            // =====================================================

            if (interaction.customId === "game_relationship") {


                const player =
                    getPlayerData(interaction.user);


                let relationshipText;


                if (!player.spouse) {

                    relationshipText =

                        "💔 **Henüz evli değilsin.**\n\n" +

                        "Sarayda belki bir gün kalbini verecek birini bulursun... 👀💍";

                } else {

                    try {

                        const spouse =
                            await interaction.client.users.fetch(
                                player.spouse
                            );


                        relationshipText =

                            `💍 **Eşin:** ${spouse.username}\n\n` +

                            `📅 Evlilik tarihi: ${

                                player.marriedAt

                                    ? new Date(
                                        player.marriedAt
                                    ).toLocaleDateString("tr-TR")

                                    : "Bilinmiyor"

                            }`;

                    } catch (error) {

                        relationshipText =
                            "💍 Evli";

                    }

                }


                const embed =
                    new EmbedBuilder()

                        .setColor(0xFF69B4)

                        .setTitle(
                            "💍 HÜMAYUN SARAY İLİŞKİLERİ"
                        )

                        .setDescription(
                            relationshipText
                        )

                        .setThumbnail(

                            interaction.user.displayAvatarURL({
                                size: 256,
                            })

                        )

                        .setFooter({

                            text:
                                "Hümayun Sarayı • İlişki Sistemi",

                        });


                return interaction.reply({

                    embeds: [
                        embed,
                    ],

                    

                });

            }
            // =====================================================
            // 🏪 SARAY MAĞAZASI
            // =====================================================

if (interaction.customId === "game_shop") {

    return interaction.reply(
        createShopPanel()
    );

}


// =====================================================
// ❤️ ŞİFA MAĞAZASI
// =====================================================

if (interaction.customId === "shop_health") {

    const items =
        getShopItems().filter(
            item => item.type === "health"
        );

    return interaction.update(
        createHealthShopPanel(items)
    );

}


// =====================================================
// 💍 YÜZÜK MAĞAZASI
// =====================================================

if (interaction.customId === "shop_rings") {

    const items =
        getShopItems().filter(
            item =>
                item.id === "silver_ring" ||
                item.id === "gold_ring" ||
                item.id === "royal_ring"
        );

    return interaction.update(
        createRingShopPanel(items)
    );

}


// =====================================================
// ⚔️ MACERA MAĞAZASI
// =====================================================

if (interaction.customId === "shop_adventure") {

    const items =
        getShopItems().filter(
            item => item.type === "adventure"
        );

    return interaction.update(
        createAdventureShopPanel(items)
    );

}
// =====================================================
// 🛒 MAĞAZADAN EŞYA SATIN AL
// =====================================================

if (
    interaction.customId.startsWith("shop_buy:")
) {

    const itemId =
        interaction.customId.split(":")[1];

    const result =
        buyItem(
            interaction.user,
            itemId
        );

    if (!result.success) {
        return interaction.reply({
            content: result.message,
            flags: MessageFlags.Ephemeral,
        });
    }

    const item =
        result.item;

    const player =
        result.player;

    const embed =
        new EmbedBuilder()
            .setColor(0xD4AF37)
            .setTitle("🛒 Eşya Satın Alındı!")
            .setDescription(
                `👑 <@${interaction.user.id}>\n\n` +
                `${item.emoji} **${item.name}** başarıyla satın alındı!`
            )
            .addFields(
                {
                    name: "🎒 Envantere Eklendi",
                    value:
                        `${item.emoji} **${item.name}** ×1`,
                    inline: true,
                },
                {
                    name: "🪙 Kalan Altın",
                    value:
                        `**${player.gold.toLocaleString("tr-TR")}** 🪙`,
                    inline: true,
                }
            )
            .setFooter({
                text:
                    "Hümayun Sarayı • Saray Mağazası",
            });

    return interaction.reply({
        embeds: [embed],
    });
}


// =====================================================
// 🏪 ANA MAĞAZAYA DÖN
// =====================================================

if (interaction.customId === "shop_main") {

    return interaction.update(
        createShopPanel()
    );

}
// =====================================================
// 👑 OYUN MERKEZİNE DÖN
// =====================================================

if (interaction.customId === "shop_game") {

    return interaction.update(
        createGamePanel()
    );

}


            // =====================================================
            // 🎶 PLAYLIST ANA MENÜSÜ
            // =====================================================

            if (interaction.customId === "music_playlist") {

                const row =
                    new ActionRowBuilder()
                        .addComponents(

                            new ButtonBuilder()
                                .setCustomId("playlist_create")
                                .setLabel("Oluştur")
                                .setEmoji("➕")
                                .setStyle(ButtonStyle.Success),

                            new ButtonBuilder()
                                .setCustomId("playlist_list")
                                .setLabel("Playlistler")
                                .setEmoji("📜")
                                .setStyle(ButtonStyle.Primary),

                            new ButtonBuilder()
                                .setCustomId("playlist_add_song")
                                .setLabel("Şarkı Ekle")
                                .setEmoji("🎵")
                                .setStyle(ButtonStyle.Secondary),

                            new ButtonBuilder()
                                .setCustomId("playlist_play")
                                .setLabel("Çal")
                                .setEmoji("▶️")
                                .setStyle(ButtonStyle.Success),

                            new ButtonBuilder()
                                .setCustomId("playlist_delete")
                                .setLabel("Sil")
                                .setEmoji("🗑️")
                                .setStyle(ButtonStyle.Danger)

                        );


                return interaction.reply({

                    content:

                        "🎶 **Hümayun Playlist Sistemi**\n\n" +

                        "Buradan sunucunun ortak playlistlerini yönetebilirsin.",

                    components: [
                        row,
                    ],

                    ephemeral: true,

                });

            }


            // =====================================================
            // ➕ PLAYLIST OLUŞTUR
            // =====================================================

            if (interaction.customId === "playlist_create") {


                const modal =
                    new ModalBuilder()

                        .setCustomId(
                            "playlist_create_modal"
                        )

                        .setTitle(
                            "🎶 Playlist Oluştur"
                        );


                const nameInput =
                    new TextInputBuilder()

                        .setCustomId(
                            "playlist_name"
                        )

                        .setLabel(
                            "Playlist adı"
                        )

                        .setPlaceholder(
                            "Örn: Türkçe Nostalji"
                        )

                        .setStyle(
                            TextInputStyle.Short
                        )

                        .setRequired(true)

                        .setMaxLength(50);


                const row =
                    new ActionRowBuilder()
                        .addComponents(
                            nameInput
                        );


                modal.addComponents(row);


                return interaction.showModal(
                    modal
                );

            }


            // =====================================================
            // 📜 PLAYLISTLERİ GÖSTER
            // =====================================================

            if (interaction.customId === "playlist_list") {

                const {
                    getPlaylists,
                } = require("../music/playlistManager");


                const playlists =
                    getPlaylists();


                const playlistArray =
                    Object.entries(playlists);


                if (playlistArray.length === 0) {

                    return interaction.reply({

                        content:
                            "📭 Henüz oluşturulmuş bir playlist yok.",

                        ephemeral: true,

                    });

                }


                let description = "";


                playlistArray.forEach(
                    ([id, playlist], index) => {

                        description +=

                            `**${index + 1}. 🎶 ${playlist.name}**\n` +

                            `🎵 ${playlist.songs.length} şarkı\n` +

                            `👤 Oluşturan: ${playlist.createdBy.username}\n\n`;

                    }
                );


                const embed =
                    new EmbedBuilder()

                        .setColor(0x800000)

                        .setTitle(
                            "📜 HÜMAYUN PLAYLISTLERİ"
                        )

                        .setDescription(
                            description
                        )

                        .setFooter({

                            text:
                                `Toplam ${playlistArray.length} playlist`,

                        })

                        .setTimestamp();


                return interaction.reply({

                    embeds: [
                        embed,
                    ],

                    ephemeral: true,

                });

            }


            // =====================================================
            // 🎵 PLAYLIST'E ŞARKI EKLE
            // =====================================================

            if (interaction.customId === "playlist_add_song") {

                const {
                    getPlaylists,
                } = require("../music/playlistManager");


                const playlists =
                    getPlaylists();


                const playlistArray =
                    Object.entries(playlists);


                if (playlistArray.length === 0) {

                    return interaction.reply({

                        content:
                            "📭 Önce bir playlist oluşturmalısın.",

                        ephemeral: true,

                    });

                }


                const options =
                    playlistArray

                        .slice(0, 25)

                        .map(
                            ([id, playlist]) => ({

                                label:
                                    playlist.name.slice(0, 100),

                                description:
                                    `${playlist.songs.length} şarkı`,

                                value:
                                    id,

                            })
                        );


                const selectMenu =
                    new StringSelectMenuBuilder()

                        .setCustomId(
                            "playlist_select_add_song"
                        )

                        .setPlaceholder(
                            "Şarkı eklemek istediğin playlisti seç"
                        )

                        .addOptions(
                            options
                        );


                const row =
                    new ActionRowBuilder()

                        .addComponents(
                            selectMenu
                        );


                return interaction.reply({

                    content:
                        "🎵 **Şarkı eklemek istediğin playlisti seç:**",

                    components: [
                        row,
                    ],

                    ephemeral: true,

                });

            }


            // =====================================================
            // ▶️ PLAYLIST ÇAL
            // =====================================================

            if (interaction.customId === "playlist_play") {

                const {
                    getPlaylists,
                } = require("../music/playlistManager");


                const playlists =
                    getPlaylists();


                const playlistArray =
                    Object.entries(playlists);


                if (playlistArray.length === 0) {

                    return interaction.reply({

                        content:
                            "📭 Çalınacak bir playlist yok.",

                        ephemeral: true,

                    });

                }


                const options =
                    playlistArray

                        .slice(0, 25)

                        .map(
                            ([id, playlist]) => ({

                                label:
                                    playlist.name.slice(0, 100),

                                description:
                                    `${playlist.songs.length} şarkı`,

                                value:
                                    id,

                            })
                        );


                const selectMenu =
                    new StringSelectMenuBuilder()

                        .setCustomId(
                            "playlist_select_play"
                        )

                        .setPlaceholder(
                            "Çalmak istediğin playlisti seç"
                        )

                        .addOptions(
                            options
                        );


                const row =
                    new ActionRowBuilder()

                        .addComponents(
                            selectMenu
                        );


                return interaction.reply({

                    content:
                        "▶️ **Çalmak istediğin playlisti seç:**",

                    components: [
                        row,
                    ],

                    ephemeral: true,

                });

            }


            // =====================================================
            // 🗑️ PLAYLIST SİL
            // =====================================================

            if (interaction.customId === "playlist_delete") {

                const {
                    getPlaylists,
                } = require("../music/playlistManager");


                const playlists =
                    getPlaylists();


                const playlistArray =
                    Object.entries(playlists);


                if (playlistArray.length === 0) {

                    return interaction.reply({

                        content:
                            "📭 Silinecek bir playlist yok.",

                        ephemeral: true,

                    });

                }


                const options =
                    playlistArray

                        .slice(0, 25)

                        .map(
                            ([id, playlist]) => ({

                                label:
                                    playlist.name.slice(0, 100),

                                description:
                                    `${playlist.songs.length} şarkı`,

                                value:
                                    id,

                            })
                        );


                const selectMenu =
                    new StringSelectMenuBuilder()

                        .setCustomId(
                            "playlist_select_delete"
                        )

                        .setPlaceholder(
                            "Silmek istediğin playlisti seç"
                        )

                        .addOptions(
                            options
                        );


                const row =
                    new ActionRowBuilder()

                        .addComponents(
                            selectMenu
                        );


                return interaction.reply({

                    content:
                        "🗑️ **Silmek istediğin playlisti seç:**",

                    components: [
                        row,
                    ],

                    ephemeral: true,

                });

            }


            // =====================================================
            // ▶️ PLAYLISTİ ŞİMDİ ÇAL
            // =====================================================

            if (
                interaction.customId.startsWith(
                    "playlist_play_now:"
                )
            ) {

                const playlistId =
                    interaction.customId.split(":")[1];


                const voiceChannel =
                    interaction.member.voice.channel;


                if (!voiceChannel) {

                    return interaction.reply({

                        content:
                            "🎙️ Önce bir ses kanalına katılmalısın!",

                        ephemeral: true,

                    });

                }


                const {
                    getPlaylist,
                } = require(
                    "../music/playlistManager"
                );


                const playlist =
                    getPlaylist(playlistId);


                if (!playlist) {

                    return interaction.reply({

                        content:
                            "❌ Playlist bulunamadı.",

                        ephemeral: true,

                    });

                }


                if (
                    !playlist.songs ||
                    playlist.songs.length === 0
                ) {

                    return interaction.reply({

                        content:
                            "📭 Bu playlistte hiç şarkı yok.",

                        ephemeral: true,

                    });

                }


                await interaction.deferUpdate();


                try {

                    await stopMusic(
                        guildId
                    );


                    const success =
                        await playPlaylist(

                            guildId,

                            voiceChannel,

                            playlist

                        );


                    if (!success) {

                        return interaction.editReply({

                            content:
                                "❌ Playlist başlatılamadı.",

                            components: [],

                        });

                    }


                    const currentSong =
                        getCurrentSong(guildId);


                    if (!currentSong) {

                        return interaction.editReply({

                            content:
                                "❌ Playlist başladı ancak şarkı bilgisi alınamadı.",

                            components: [],

                        });

                    }


                    // =============================================
                    // 🎛️ MÜZİK PANELİNİ OLUŞTUR / GÜNCELLE
                    // =============================================

                    const eskiPanel =
                        getPanelMessage(guildId);


                    if (!eskiPanel) {

                        await deleteOldMusicPanels(
                            interaction.channel
                        );


                        const yeniPanel =
                            await interaction.channel.send(

                                createMusicPanel(

                                    currentSong.title,

                                    currentSong.url,

                                    false

                                )

                            );


                        setPanelMessage(
                            guildId,
                            yeniPanel
                        );

                    } else {

                        try {

                            await eskiPanel.edit(

                                createMusicPanel(

                                    currentSong.title,

                                    currentSong.url,

                                    false

                                )

                            );

                        } catch (err) {

                            const yeniPanel =
                                await interaction.channel.send(

                                    createMusicPanel(

                                        currentSong.title,

                                        currentSong.url,

                                        false

                                    )

                                );


                            setPanelMessage(
                                guildId,
                                yeniPanel
                            );

                        }

                    }


                    return interaction.editReply({

                        content:

                            `▶️ **${playlist.name}** şimdi çalıyor!\n\n` +

                            `🎵 ${playlist.songs.length} şarkı başlatıldı.`,

                        components: [],

                    });

                } catch (err) {

                    console.error(
                        "❌ Playlist başlatılırken hata:",
                        err
                    );


                    return interaction.editReply({

                        content:
                            "❌ Playlist başlatılırken bir hata oluştu.",

                        components: [],

                    });

                }

            }


            // =====================================================
            // 📋 PLAYLISTİ SIRAYA EKLE
            // =====================================================

            if (
                interaction.customId.startsWith(
                    "playlist_play_queue:"
                )
            ) {

                const playlistId =
                    interaction.customId.split(":")[1];


                const voiceChannel =
                    interaction.member.voice.channel;


                if (!voiceChannel) {

                    return interaction.reply({

                        content:
                            "🎙️ Önce bir ses kanalına katılmalısın!",

                        ephemeral: true,

                    });

                }


                const {
                    getPlaylist,
                } = require(
                    "../music/playlistManager"
                );


                const playlist =
                    getPlaylist(playlistId);


                if (!playlist) {

                    return interaction.reply({

                        content:
                            "❌ Playlist bulunamadı.",

                        ephemeral: true,

                    });

                }


                if (
                    !playlist.songs ||
                    playlist.songs.length === 0
                ) {

                    return interaction.reply({

                        content:
                            "📭 Bu playlistte hiç şarkı yok.",

                        ephemeral: true,

                    });

                }


                await interaction.deferUpdate();


                try {

                    const success =
                        await playPlaylist(

                            guildId,

                            voiceChannel,

                            playlist

                        );


                    if (!success) {

                        return interaction.editReply({

                            content:
                                "❌ Playlist sıraya eklenemedi.",

                            components: [],

                        });

                    }


                    return interaction.editReply({

                        content:

                            `📋 **${playlist.name}** müzik sırasına eklendi!\n\n` +

                            `🎵 ${playlist.songs.length} şarkı eklendi.`,

                        components: [],

                    });

                } catch (err) {

                    console.error(
                        "❌ Playlist sıraya eklenirken hata:",
                        err
                    );


                    return interaction.editReply({

                        content:
                            "❌ Playlist sıraya eklenirken bir hata oluştu.",

                        components: [],

                    });

                }

            }


            // =====================================================
            // ⏮️ ÖNCEKİ ŞARKI
            // =====================================================

            if (interaction.customId === "music_previous") {

                const player = getPlayer(guildId);


                if (
                    player.state.status !== "playing" &&
                    player.state.status !== "paused"
                ) {

                    return interaction.reply({

                        content:
                            "⏮️ Şu anda çalan bir şarkı yok.",

                        ephemeral: true,

                    });

                }


                await interaction.deferUpdate();


                try {

                    const previousSong =
                        await playPrevious(guildId);


                    if (!previousSong) {

                        return interaction.followUp({

                            content:
                                "⏮️ Geri dönülecek önceki şarkı yok.",

                            ephemeral: true,

                        });

                    }

                } catch (err) {

                    console.error(
                        "❌ Önceki şarkıya geçilirken hata:",
                        err
                    );

                }


                return;

            }


            // =====================================================
            // ⏸️ DURAKLAT
            // =====================================================

            if (interaction.customId === "music_pause") {

                const player = getPlayer(guildId);


                if (player.state.status !== "playing") {

                    return interaction.reply({

                        content:
                            "⏸️ Şu anda çalan bir şarkı yok.",

                        ephemeral: true,

                    });

                }


                const currentSong =
                    getCurrentSong(guildId);


                player.pause();


                return interaction.update(

                    createMusicPanel(

                        currentSong?.title ||
                        "Bilinmeyen Şarkı",

                        currentSong?.url || "",

                        true

                    )

                );

            }


            // =====================================================
            // ▶️ DEVAM ET
            // =====================================================

            if (interaction.customId === "music_resume") {

                const player = getPlayer(guildId);


                if (player.state.status !== "paused") {

                    return interaction.reply({

                        content:
                            "▶️ Şu anda duraklatılmış bir müzik yok.",

                        ephemeral: true,

                    });

                }


                const currentSong =
                    getCurrentSong(guildId);


                player.unpause();


                return interaction.update(

                    createMusicPanel(

                        currentSong?.title ||
                        "Bilinmeyen Şarkı",

                        currentSong?.url || "",

                        false

                    )

                );

            }


            // =====================================================
            // ⏹️ MÜZİĞİ DURDUR
            // =====================================================

            if (interaction.customId === "music_stop") {

                await interaction.deferUpdate();


                try {

                    await stopMusic(guildId);


                    await interaction.message.edit({

                        content:
                            "⏹️ **Müzik durduruldu.**\n" +
                            "🎙️ Hümayun ses kanalından ayrıldı.",

                        embeds: [],

                        components: [],

                    });


                } catch (err) {

                    console.error(
                        "❌ Müzik durdurulurken hata:",
                        err
                    );

                }


                return;

            }


            // =====================================================
            // ⏭️ ŞARKIYI GEÇ
            // =====================================================

            if (interaction.customId === "music_skip") {

                const player = getPlayer(guildId);

                const queue =
                    getQueue(guildId);


                if (
                    player.state.status !== "playing" &&
                    player.state.status !== "paused"
                ) {

                    return interaction.reply({

                        content:
                            "⏭️ Şu anda çalan bir şarkı yok.",

                        ephemeral: true,

                    });

                }


                await interaction.deferUpdate();


                player.stop();


                if (queue.length === 0) {

                    return;

                }


                return;

            }


            // =====================================================
            // 🔁 DÖNGÜ
            // =====================================================

            if (interaction.customId === "music_loop") {

                const currentSong =
                    getCurrentSong(guildId);


                if (!currentSong) {

                    return interaction.reply({

                        content:
                            "🔁 Şu anda döngüye alınacak bir şarkı yok.",

                        ephemeral: true,

                    });

                }


                const loopEnabled =
                    toggleLoop(guildId);


                return interaction.reply({

                    content:

                        loopEnabled

                            ? "🔁 **Şarkı döngüsü açıldı!** Bu şarkı tekrar edecek."

                            : "➡️ **Şarkı döngüsü kapatıldı!** Şarkılar normal şekilde devam edecek.",

                    ephemeral: true,

                });

            }


            // =====================================================
            // 📋 MÜZİK SIRASI
            // =====================================================

            if (interaction.customId === "music_queue") {

                const queue =
                    getQueue(guildId);

                const currentSong =
                    getCurrentSong(guildId);


                if (
                    !currentSong &&
                    queue.length === 0
                ) {

                    return interaction.reply({

                        content:
                            "📋 Müzik sırası şu anda boş.",

                        ephemeral: true,

                    });

                }


                let description = "";


                if (currentSong) {

                    description +=
                        `🎵 **Şimdi Çalıyor**\n` +
                        `**${currentSong.title}**\n\n`;

                }


                if (queue.length > 0) {

                    description +=
                        "📋 **Sıradaki Şarkılar**\n\n";


                    queue.forEach((song, index) => {

                        description +=
                            `**${index + 1}.** ${song.title}\n`;

                    });

                } else {

                    description +=
                        "📭 Kuyrukta başka şarkı yok.";

                }


                return interaction.reply({

                    embeds: [
                        {
                            color: 0x800000,

                            title:
                                "📋 Hümayun Müzik Sırası",

                            description,

                            footer: {
                                text:
                                    `Toplam ${queue.length} şarkı sırada`,
                            },
                        },
                    ],

                    ephemeral: true,

                });

            }


            return;

        }


                // =====================================================
        // 📋 SELECT MENU İŞLEMLERİ
        // =====================================================

        if (interaction.isStringSelectMenu()) {
            console.log("📩 SELECT MENU:", interaction.customId);

            // =================================================
            // ▶️ PLAYLIST SEÇİP ÇALMA
            // =================================================

            if (interaction.customId === "playlist_select_play") {

                const playlistId = interaction.values[0];

                const {
                    getPlaylist,
                } = require("../music/playlistManager");


                const playlist = getPlaylist(playlistId);


                if (!playlist) {

                    return interaction.update({

                        content:
                            "❌ Playlist bulunamadı.",

                        components: [],

                    });

                }


                const row = new ActionRowBuilder()
                    .addComponents(

                        new ButtonBuilder()
                            .setCustomId(
                                `playlist_play_now:${playlistId}`
                            )
                            .setLabel("Şimdi Çal")
                            .setEmoji("▶️")
                            .setStyle(ButtonStyle.Success),

                        new ButtonBuilder()
                            .setCustomId(
                                `playlist_play_queue:${playlistId}`
                            )
                            .setLabel("Sıraya Ekle")
                            .setEmoji("📋")
                            .setStyle(ButtonStyle.Primary)

                    );


                return interaction.update({

                    content:

                        `🎶 **${playlist.name}**\n\n` +
                        `🎵 ${playlist.songs.length} şarkı\n\n` +
                        `Nasıl çalmak istiyorsun?`,

                    components: [row],

                });

            }


            // =================================================
            // 🎵 PLAYLIST'E ŞARKI EKLEMEK İÇİN PLAYLIST SEÇ
            // =================================================

            if (interaction.customId === "playlist_select_add_song") {
    console.log("📋 Playlist seçim menüsü tetiklendi.");
    console.log("Seçilen playlist ID:", interaction.values[0]);

    const playlistId = interaction.values[0];

    try {
        const modal = new ModalBuilder()
            .setCustomId(`playlist_add_song_modal:${playlistId}`)
            .setTitle("🎵 Playlist'e Şarkı Ekle");

        const songInput = new TextInputBuilder()
            .setCustomId("playlist_song")
            .setLabel("Şarkı adı veya YouTube linki")
            .setPlaceholder("Örn: Sezen Aksu - Rakkas")
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(200);

        modal.addComponents(
            new ActionRowBuilder().addComponents(songInput)
        );

        await interaction.showModal(modal);

        console.log("✅ Şarkı ekleme modalı açıldı.");

    } catch (err) {
        console.error("❌ Playlist seçim hatası:", err);
    }

    return;
}


            // =================================================
            // 🗑️ PLAYLIST SİLME İÇİN SEÇİM
            // =================================================

            if (
                interaction.customId ===
                "playlist_select_delete"
            ) {

                const playlistId =
                    interaction.values[0];


                const {
                    getPlaylist,
                    deletePlaylist,
                } = require(
                    "../music/playlistManager"
                );


                const playlist =
                    getPlaylist(playlistId);


                if (!playlist) {

                    return interaction.update({

                        content:
                            "❌ Playlist bulunamadı.",

                        components: [],

                    });

                }


                const success =
                    deletePlaylist(playlistId);


                if (!success) {

                    return interaction.update({

                        content:
                            "❌ Playlist silinirken bir hata oluştu.",

                        components: [],

                    });

                }


                return interaction.update({

                    content:

                        `🗑️ **${playlist.name}** playlisti başarıyla silindi.`,

                    components: [],

                });

            }


            return;

        }


        // =====================================================
        // 📝 MODAL İŞLEMLERİ
        // =====================================================

        if (interaction.isModalSubmit()) {


            // =================================================
            // ➕ PLAYLIST OLUŞTUR
            // =================================================

            if (
                interaction.customId ===
                "playlist_create_modal"
            ) {

                const {
                    createPlaylist,
                } = require(
                    "../music/playlistManager"
                );


                const playlistName =
                    interaction.fields.getTextInputValue(
                        "playlist_name"
                    );


                const playlist =
                    createPlaylist(

                        playlistName,

                        interaction.user.id,

                        interaction.user.username

                    );


                if (!playlist) {

                    return interaction.reply({

                        content:
                            "❌ Bu isimde zaten bir playlist var!",

                        ephemeral: true,

                    });

                }


                return interaction.reply({

                    content:
                        `🎶 **${playlist.name}** playlisti başarıyla oluşturuldu!`,

                    ephemeral: true,

                });

            }


            // =================================================
            // 🎵 PLAYLIST'E ŞARKI EKLE
            // =================================================

            if (
                interaction.customId.startsWith(
                    "playlist_add_song_modal:"
                )
            ) {

                const playlistId =
                    interaction.customId.split(":")[1];


                const songQuery =
                    interaction.fields.getTextInputValue(
                        "playlist_song"
                    );


                await interaction.deferReply({

                    ephemeral: true,

                });


                try {

                    let songUrl;
                    let songTitle;


                    // =================================================
                    // 🔗 YOUTUBE LİNKİ VERİLDİYSE
                    // =================================================

                    if (
                        play.yt_validate(songQuery) ===
                        "video"
                    ) {

                        songUrl = songQuery;


                        const info =
                            await play.video_info(songUrl);


                        songTitle =
                            info.video_details.title;

                    }


                    // =================================================
                    // 🔍 ŞARKI ADIYLA ARAMA
                    // =================================================

                    else {

                        const results =
                            await play.search(

                                songQuery,

                                {

                                    limit: 1,

                                    source: {
                                        youtube: "video",
                                    },

                                }

                            );


                        if (
                            !results ||
                            results.length === 0
                        ) {

                            return interaction.editReply(
                                "❌ Şarkıyı YouTube'da bulamadım."
                            );

                        }


                        const video =
                            results[0];


                        songTitle =
                            video.title;

                        songUrl =
                            video.url;

                    }


                    const {
                        addSongToPlaylist,
                        getPlaylist,
                    } = require(
                        "../music/playlistManager"
                    );


                    const success =
                        addSongToPlaylist(

                            playlistId,

                            {

                                title: songTitle,
                                url: songUrl,

                            }

                        );


                    if (!success) {

                        return interaction.editReply(
                            "❌ Playlist bulunamadı."
                        );

                    }


                    const playlist =
                        getPlaylist(playlistId);


                    return interaction.editReply(

                        `🎵 **${songTitle}** başarıyla eklendi!\n\n` +
                        `🎶 Playlist: **${playlist.name}**`

                    );


                } catch (err) {

                    console.error(
                        "❌ Playlist'e şarkı eklenirken hata:",
                        err
                    );


                    return interaction.editReply(
                        "❌ Şarkı eklenirken bir hata oluştu."
                    );

                }

            }


            return;

        }


        // =====================================================
        // 💬 SLASH COMMAND İŞLEMLERİ
        // =====================================================

        if (!interaction.isChatInputCommand()) return;


        const command =
            interaction.client.commands.get(
                interaction.commandName
            );


        if (!command) return;


        try {

            await command.execute(interaction);

        } catch (error) {

            console.error(
                "❌ Komut çalıştırılırken hata:",
                error
            );


            if (
                interaction.replied ||
                interaction.deferred
            ) {

                await interaction.editReply({

                    content:
                        "❌ Komut çalıştırılırken bir hata oluştu.",

                });

            } else {

                await interaction.reply({

                    content:
                        "❌ Komut çalıştırılırken bir hata oluştu.",

                    ephemeral: true,

                });

            }

        }

    },

};