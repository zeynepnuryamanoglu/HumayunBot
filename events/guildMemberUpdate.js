console.log("guildMemberUpdate dosyası yüklendi");

const { Events, EmbedBuilder } = require("discord.js");
const config = require("../config");

const rutbeler = config.rutbeler;
    
module.exports = {
    name: Events.GuildMemberUpdate,

    async execute(oldMember, newMember) {
        console.log("ROL DEĞİŞİMİ ALGILANDI:", newMember.user.tag);
        let yetkili = "Bilinmiyor";
        try {
            const fetchedLogs = await newMember.guild.fetchAuditLogs({
                limit:1,
                type:25,

        });
        const auditLog = fetchedLogs.entries.first();
        
        
        if(
            auditLog&&
            auditLog.target &&
            auditLog.target.id === newMember.id
        ){
            yetkili = `<@${auditLog.executor.id}>`;
        }
        }catch(err){
            console.log("Audit Log okunamadi. ");
        }


        const eskiRutbe = rutbeler.find(id =>
            oldMember.roles.cache.has(id)
        );
        const yeniRutbe = rutbeler.find(id =>
             newMember.roles.cache.has(id)
        );
        console.log("Eski rütbe:", eskiRutbe);
        console.log("Yeni rütbe:", yeniRutbe);
        console.log("Eski roller:", oldMember.roles.cache.map(r => `${r.name} (${r.id})`));
        console.log("Yeni roller:", newMember.roles.cache.map(r => `${r.name} (${r.id})`));

        // Rütbe bulunamadıysa çık
        if (!eskiRutbe || !yeniRutbe) return;

        // Aynı rütbeyse çık
        if (eskiRutbe === yeniRutbe) return;

        const eskiIndex = rutbeler.indexOf(eskiRutbe);
        const yeniIndex = rutbeler.indexOf(yeniRutbe);

        const duyuruKanal = newMember.guild.channels.cache.get(
            config.channels.divanDuyuru
        );

        const logKanal = newMember.guild.channels.cache.get(
            config.channels.divanKayit
        );
        console.log("Duyuru kanalı bulundu mu?", !!duyuruKanal);
        console.log("Log kanalı bulundu mu?", !!logKanal);

        let mesaj;

        if (yeniIndex < eskiIndex) {
            mesaj = `👑 ${newMember} rütbesi yükseldi!

Yeni makamı:
**${newMember.roles.cache.get(yeniRutbe)?.name || "Bilinmiyor"}**`;
        } else {
            mesaj = `🥀 ${newMember} rütbesi düştü!

Yeni makamı:
**${newMember.roles.cache.get(yeniRutbe)?.name || "Bilinmiyor"}**`;
        }

        // ==========================
        // 📢 DİVAN DUYURU
        // ==========================

        const duyuruEmbed = new EmbedBuilder()
            .setColor(yeniIndex < eskiIndex ? "#FFD700" : "#800000")
            .setTitle("🏰 Divan-ı Hümayun")
            .setDescription(mesaj)
            .setTimestamp();

        if (duyuruKanal) {
            await duyuruKanal.send({ embeds: [duyuruEmbed] });
        }

        // ==========================
        // 📜 DİVAN KAYIT
        // ==========================

        const logEmbed = new EmbedBuilder()
            .setColor("#2F3136")
            .setTitle("📜 Divan Kaydı")
            .addFields(
                {
                    name: "⚔️ İşlemi Yapan",
                    value: yetkili,
                    inline: true,
                },

                {
                    name: "👤 Üye",
                    value: `${newMember}`,
                    inline: true,
                },
                {
                    name: "📉 Eski Makam",
                    value: oldMember.roles.cache.get(eskiRutbe)?.name || "-",
                    inline: true,
                },
                {
                    name: "📈 Yeni Makam",
                    value: newMember.roles.cache.get(yeniRutbe)?.name || "-",
                    inline: true,
                }
            )
            .setFooter({
                text: `Üye ID: ${newMember.id}`,
            })
            .setTimestamp();

        if (logKanal) {
            await logKanal.send({ embeds: [logEmbed] });
        }
    },
};