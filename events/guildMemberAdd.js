const { Events, EmbedBuilder } = require("discord.js");
const config = require("../config");

module.exports = {
    name: Events.GuildMemberAdd,

    async execute(member) {

        // ==========================
        // 💌 YENİ ÜYE DM
        // ==========================

        const sesTeyitKanal = member.guild.channels.cache.get(
            config.channels.sesTeyit
        );

        const dmEmbed = new EmbedBuilder()
            .setColor("#800000")
            .setTitle("🏰 Hümayun Sarayı'na Hoş Geldin")
            .setDescription(
`Sarayımıza teşrif ettin, **${member.user.username}**. 👑

Sarayımıza katılımını tamamlamak için öncelikle **Ses Teyit** işlemine gelmen gerekiyor.

🎙️ **Ses Teyit Odası:**
${sesTeyitKanal ? sesTeyitKanal.toString() : "Ses Teyit Odası"}

Teyit işlemin tamamlandıktan sonra sarayın diğer bölümlerine erişimin açılacaktır.

Seni sarayda görmekten memnuniyet duyuyoruz. 🏰`
            )
            .setThumbnail(member.guild.iconURL())
            .setTimestamp();

        try {
            await member.send({
                embeds: [dmEmbed],
            });
        } catch (err) {
            console.log(
                `⚠️ ${member.user.tag} kullanıcısına DM gönderilemedi.`
            );
        }


        // ==========================
        // 🌱 ACEMİ CARİYE ROLÜ
        // ==========================

        const acemiCariyeRol = "DISCORD_ID_PLACEHOLDER_13";

        try {
            if (!member.roles.cache.has(acemiCariyeRol)) {
                await member.roles.add(acemiCariyeRol);
            }
        } catch (err) {
            console.log(
                `⚠️ ${member.user.tag} kullanıcısına Acemi Cariye rolü verilemedi.`
            );
        }


        // ==========================
        // 🏰 VEKAYİNÂME
        // ==========================

        const kanal = member.guild.channels.cache.find(
            kanal => kanal.name === "🚪・vekayinâme"
        );

        if (kanal) {

            const embed = new EmbedBuilder()
                .setColor("#800000")
                .setTitle("🏰 Saraya Yeni Bir Misafir Teşrif Etti")
                .setDescription(
`Yolun yolumuz, sözün sözümüz, sevdan sevdamızdır.

Başın üstümüzde, yerin gönlümüzde.
Adın artık bu sarayın defterindedir.

🏰 Hoş geldin ${member}!

Sarayımıza teşrifinle birlikte hanemiz artık **${member.guild.memberCount} kişi** oldu.`
                )
                .setThumbnail(member.user.displayAvatarURL())
                .setTimestamp();

            try {
                await kanal.send({
                    embeds: [embed],
                });
            } catch (err) {
                console.log("⚠️ Vekayinâme mesajı gönderilemedi.");
            }
        }


        // ==========================
        // 📨 DAVET TAKİBİ
        // ==========================

        try {

            const eskiInvites = member.client.invites.get(
                member.guild.id
            );

            const yeniInvites = await member.guild.invites.fetch();

            const kullanilan = yeniInvites.find(invite =>
                eskiInvites &&
                invite.uses > (eskiInvites.get(invite.code) || 0)
            );

            member.client.invites.set(
                member.guild.id,
                new Map(
                    yeniInvites.map(i => [i.code, i.uses])
                )
            );

            const logKanal = member.guild.channels.cache.get(
                config.channels.davetLog
            );

            if (logKanal) {

                const olusturma = Math.floor(
                    member.user.createdTimestamp / 1000
                );

                const logEmbed = new EmbedBuilder()
                    .setColor("#5865F2")
                    .setTitle("📨 Yeni Davet Kaydı")
                    .addFields(
                        {
                            name: "👤 Yeni Üye",
                            value: `${member}`,
                            inline: true,
                        },
                        {
                            name: "🔗 Davet Eden",
                            value: kullanilan
                                ? `${kullanilan.inviter}`
                                : "Bilinmiyor",
                            inline: true,
                        },
                        {
                            name: "🎫 Davet Kodu",
                            value: kullanilan?.code || "-",
                            inline: true,
                        },
                        {
                            name: "📈 Toplam Kullanım",
                            value: String(
                                kullanilan?.uses || 0
                            ),
                            inline: true,
                        },
                        {
                            name: "📅 Hesap Oluşturulma",
                            value: `<t:${olusturma}:F>\n<t:${olusturma}:R>`,
                            inline: false,
                        }
                    )
                    .setThumbnail(member.displayAvatarURL())
                    .setTimestamp();

                await logKanal.send({
                    embeds: [logEmbed],
                });
            }

        } catch (err) {
            console.log("⚠️ Davet sistemi çalışırken hata oluştu:", err.message);
        }
    },
};