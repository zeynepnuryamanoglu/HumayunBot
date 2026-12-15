const {
    SlashCommandBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
} = require("discord.js");


// Kullanıcıların seçmek istediği şarkıları
// geçici olarak burada tutacağız
const pendingSongs = new Map();


module.exports = {

    data: new SlashCommandBuilder()

        .setName("playlist")

        .setDescription("Playlist işlemlerini yönetir")


        // ==========================================
        // 🎵 PLAYLIST'E ŞARKI EKLE
        // ==========================================

        .addSubcommand(subcommand =>

            subcommand

                .setName("ekle")

                .setDescription(
                    "Bir playlist'e şarkı ekle"
                )

                .addStringOption(option =>

                    option

                        .setName("şarkı")

                        .setDescription(
                            "Şarkı adı veya YouTube linki"
                        )

                        .setRequired(true)

                )

        )


        // ==========================================
        // ▶️ PLAYLIST ÇAL
        // ==========================================

        .addSubcommand(subcommand =>

            subcommand

                .setName("çal")

                .setDescription(
                    "Bir playlist çal"
                )

        ),


    async execute(interaction) {

        for (const [id, pending] of pendingSongs) {
            if (pending.expiresAt <= Date.now()) pendingSongs.delete(id);
        }

        const subcommand =
            interaction.options.getSubcommand();


        // =====================================================
        // 🎵 PLAYLIST'E ŞARKI EKLE
        // =====================================================

        if (subcommand === "ekle") {

            const songQuery =
                interaction.options.getString("şarkı");


            const {
                getPlaylists,
            } = require(
                "../music/playlistManager"
            );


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


            // Kullanıcının şarkısını geçici kaydet

            pendingSongs.set(

                interaction.id,

                {

                    query: songQuery,

                    userId: interaction.user.id,
                    guildId: interaction.guild.id,

                    expiresAt:
                        Date.now() + 5 * 60 * 1000,

                }

            );


            const options = playlistArray

                .slice(0, 25)

                .map(([id, playlist]) => ({

                    label:
                        playlist.name.slice(0, 100),

                    description:
                        `${playlist.songs.length} şarkı`,

                    value: id,

                }));


            const selectMenu =
                new StringSelectMenuBuilder()

                    .setCustomId(
                        `slash_playlist_select_add_song:${interaction.id}`
                    )

                    .setPlaceholder(
                        "Şarkının ekleneceği playlisti seç"
                    )

                    .addOptions(options);


            const row =
                new ActionRowBuilder()
                    .addComponents(selectMenu);


            return interaction.reply({

                content:
                    `🎵 **${songQuery}** hangi playlist'e eklensin?`,

                components: [row],

                ephemeral: true,

            });

        }


        // =====================================================
        // ▶️ PLAYLIST ÇAL
        // =====================================================

        if (subcommand === "çal") {


            // Kullanıcı ses kanalında mı?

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
                getPlaylists,
            } = require(
                "../music/playlistManager"
            );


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


            // Sadece şarkısı olan playlistleri gösterelim

            const playablePlaylists =
                playlistArray.filter(
                    ([id, playlist]) =>
                        playlist.songs &&
                        playlist.songs.length > 0
                );


            if (playablePlaylists.length === 0) {

                return interaction.reply({

                    content:
                        "📭 Çalınabilecek şarkısı olan bir playlist yok.",

                    ephemeral: true,

                });

            }


            const options =
                playablePlaylists

                    .slice(0, 25)

                    .map(([id, playlist]) => ({

                        label:
                            playlist.name.slice(0, 100),

                        description:
                            `${playlist.songs.length} şarkı`,

                        value: id,

                    }));


            const selectMenu =
                new StringSelectMenuBuilder()

                    .setCustomId(
                        "playlist_select_play"
                    )

                    .setPlaceholder(
                        "Çalmak istediğin playlisti seç"
                    )

                    .addOptions(options);


            const row =
                new ActionRowBuilder()
                    .addComponents(selectMenu);


            return interaction.reply({

                content:
                    "🎶 **Çalmak istediğin playlisti seç:**",

                components: [row],

                ephemeral: true,

            });

        }

    },

};


// InteractionCreate'dan erişebilmek için

module.exports.pendingSongs = pendingSongs;
