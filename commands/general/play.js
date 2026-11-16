const { SlashCommandBuilder } = require("discord.js");

const {
    joinChannel,
    playSong,
    getPlayer,
    getQueue,
    getCurrentSong,
    setPanelMessage,
    getPanelMessage,
    deleteOldMusicPanels,
} = require("../../music/musicManager");

const {
    createMusicPanel,
} = require("../../music/musicPanel");

const play = require("play-dl");

module.exports = {

    data: new SlashCommandBuilder()
        .setName("play")
        .setDescription("Bir şarkı çalar.")
        .addStringOption(option =>
            option
                .setName("şarkı")
                .setDescription("Şarkı adı veya YouTube linki")
                .setRequired(true)
        ),

    async execute(interaction) {

        const sarki =
            interaction.options.getString("şarkı");

        const kanal =
            interaction.member.voice.channel;

        if (!kanal) {
            return interaction.reply({
                content:
                    "🎙️ Önce bir ses kanalına girmen gerekiyor.",
                ephemeral: true,
            });
        }

        try {

            await interaction.deferReply({
                ephemeral: true,
            });

            let url;
            let title = sarki;

            // ==========================
            // 🔎 YOUTUBE ARAMA
            // ==========================

            if (play.yt_validate(sarki) === "video") {

                url = sarki;

            } else {

                const sonuclar = await play.search(
                    sarki,
                    {
                        limit: 1,
                        source: {
                            youtube: "video",
                        },
                    }
                );

                if (
                    !sonuclar ||
                    sonuclar.length === 0
                ) {
                    return interaction.editReply(
                        "❌ Bu şarkıyı YouTube'da bulamadım."
                    );
                }

                const video = sonuclar[0];

                title = video.title;
                url = video.url;

                console.log(
                    "YouTube sonucu:",
                    title,
                    url
                );
            }

            const song = {
                title,
                url,
            };

            const guildId =
                interaction.guild.id;

            const player = getPlayer(guildId);
            const queue = getQueue(guildId);

            // ==========================
            // 🎵 ZATEN MÜZİK ÇALIYORSA
            // ==========================

            const currentSong =
                getCurrentSong(guildId);

            if (currentSong) {

                queue.push(song);

                console.log(
                    "📋 Kuyruğa eklendi:",
                    title
                );

                return interaction.editReply(
                    `📋 **${title}** sıraya eklendi.\n\n` +
                    `🎵 Sıradaki konum: **${queue.length}**`
                );
            }

            // ==========================
            // 🎙️ SES KANALINA BAĞLAN
            // ==========================

            await joinChannel(kanal);

            // ==========================
            // ▶️ İLK ŞARKI
            // ==========================

            await playSong(
                guildId,
                song
            );

            // ==========================
            // 🎛️ MÜZİK PANELİ
            // ==========================

            const eskiPanel =
                getPanelMessage(guildId);

            if (!eskiPanel) {

    // 🧹 Bot yeniden başladıysa Discord'da
    // kalmış eski müzik panellerini temizle
    await deleteOldMusicPanels(interaction.channel);

    const yeniPanel =
        await interaction.channel.send(
            createMusicPanel(
                title,
                url,
                false
            )
        );

    setPanelMessage(
        guildId,
        yeniPanel
    );

} else {

                // Var olan paneli kullan
                try {

                    await eskiPanel.edit(
                        createMusicPanel(
                            title,
                            url,
                            false
                        )
                    );

                } catch (err) {

                    console.log(
                        "⚠️ Eski panel bulunamadı, yeni panel oluşturuluyor."
                    );

                    const yeniPanel =
                        await interaction.channel.send(
                            createMusicPanel(
                                title,
                                url,
                                false
                            )
                        );

                    setPanelMessage(
                        guildId,
                        yeniPanel
                    );
                }
            }

            // ==========================
            // ✅ KOMUT CEVABI
            // ==========================

            await interaction.editReply(
                `🎵 **${title}** çalıyor!`
            );

        } catch (err) {

            console.error(
                "Müzik oynatma hatası:",
                err
            );

            if (
                interaction.deferred ||
                interaction.replied
            ) {
                await interaction.editReply(
                    "❌ Şarkıyı çalarken bir hata oluştu."
                );
            }
        }
    },
};