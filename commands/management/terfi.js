const {
    SlashCommandBuilder,
    PermissionFlagsBits,
} = require("discord.js");

const config = require("../../config");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("terfi")
        .setDescription("Bir üyeyi terfi ettirir.")
        .addUserOption(option =>
            option
                .setName("uye")
                .setDescription("Terfi ettirilecek üye")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("rutbe")
                .setDescription("Verilecek yeni rütbe")
                .setRequired(true)

                .addChoices(
                    { name: "Hürrem", value: "hurrem" },
                    { name: "Sadrazam", value: "sadrazam" },
                    { name: "Darüssaade Ağası", value: "darussaadeAgasi" },
                    { name: "Sultanlar", value: "sultanlar" },
                    { name: "Gözde", value: "gozde" },
                    { name: "Cariye", value: "cariye" },
                    { name: "Acemi Cariye", value: "acemiCariye" },
                    { name: "Saray Hizmetkârı", value: "sarayHizmetkari" },
                )
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

    async execute(interaction) {
            const yetkili = interaction.member.roles.cache.some(role =>
                config.yetkiliRoller.includes(role.id)
            );

            if (!yetkili) {
                 return interaction.reply({
                    content: "❌ Bu komutu kullanma yetkin bulunmuyor.",
                    ephemeral: true,
                });
            }
            const uye = interaction.options.getUser("uye");
            const rutbe = interaction.options.getString("rutbe");
            const member = await interaction.guild.members.fetch(uye.id);
            if (member.user.bot) {
                return interaction.reply({
                    content: "❌ Botların rütbesi değiştirilemez.",
                    ephemeral: true,
                });
            }
            if (member.id === interaction.client.user.id) {
                return interaction.reply({
                    content: "❌ Kendimi terfi ettiremem. 👀",
                    ephemeral: true,
                });
            }
                

            const yeniRolId = config.roles[rutbe].id;
            const eskiRutbe = config.rutbeler.find(id =>
                 member.roles.cache.has(id)
            );
            if (eskiRutbe === yeniRolId) {
                return interaction.reply({
                     content: "❌ Bu üye zaten seçilen rütbeye sahip.",
                     ephemeral: true,
                });
            }
            try {
                if (eskiRutbe) {
                    await member.roles.remove(eskiRutbe);
                }
                await member.roles.add(yeniRolId);

                await interaction.reply({
                    content: `✅ ${member} başarıyla **${config.roles[rutbe].name}** makamına terfi ettirildi.`,
                    ephemeral: true,
                });
            } catch (err) {
                console.error(err);
                await interaction.reply({
                    content: "❌ Rütbe değiştirilirken bir hata oluştu. Botun rol yetkisini kontrol et.",
                    ephemeral: true,
                });
            }
            

       

        await interaction.reply({
            content: `✅ ${member} başarıyla **${config.roles[rutbe].name}** makamına terfi ettirildi.`,
            ephemeral: true,
        });

    },
};