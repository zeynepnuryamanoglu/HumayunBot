const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
} = require("discord.js");

function createAdventurePanel(adventure, user) {
    const embed = new EmbedBuilder()
        .setTitle(`${adventure.title}`)
        .setDescription(
            `👑 **${user.username}**, sarayda yeni bir macera seni bekliyor!\n\n` +
            `${adventure.description}\n\n` +
            `⚠️ **Kararını dikkatli ver.** Bazı seçimler sana büyük ödüller kazandırırken ` +
            `bazıları canına veya hazinene mal olabilir.`
        )
        .addFields({
            name: "⚔️ Seçeneklerin",
            value: adventure.choices
                .map(choice => {
                    const rewards = [];

                    if (choice.gold) {
                        rewards.push(
                            choice.gold > 0
                                ? `🪙 +${choice.gold} Altın`
                                : `🪙 ${choice.gold} Altın`
                        );
                    }

                    if (choice.gems) {
                        rewards.push(`💎 +${choice.gems} Elmas`);
                    }

                    if (choice.xp) {
                        rewards.push(`✨ +${choice.xp} XP`);
                    }

                    if (choice.health) {
                        rewards.push(
                            choice.health > 0
                                ? `❤️ +${choice.health} Can`
                                : `💔 ${choice.health} Can`
                        );
                    }

                    return (
                        `**${choice.emoji || "⚔️"} ${choice.label}**\n` +
                        `🎁 ${rewards.length > 0 ? rewards.join(" • ") : "Özel bir sonuç"}`
                    );
                })
                .join("\n\n"),
        })
        .setFooter({
            text: "Hümayun Sarayı • Kaderini sen belirle.",
        });

    const buttons = adventure.choices.map(choice => {
        const isDanger =
            choice.id.includes("danger") ||
            choice.id.includes("blood") ||
            choice.id.includes("break") ||
            choice.id.includes("follow") ||
            choice.id.includes("enter");

        const button = new ButtonBuilder()
            .setCustomId(
                `adventure_choice:${user.id}:${choice.id}`
            )
            .setLabel(choice.label)
            .setStyle(
                isDanger
                    ? ButtonStyle.Danger
                    : ButtonStyle.Primary
            );

        if (choice.emoji) {
            button.setEmoji(choice.emoji);
        }

        return button;
    });

    return {
        embeds: [embed],
        components: [
            new ActionRowBuilder().addComponents(buttons),
        ],
    };
}

function createAdventureResult(result, user) {
    const {
        adventure,
        choice,
        player,
        levelResult,
    } = result;

    const successText = choice.win
        ? "🏆 **Başarılı bir karar verdin!**"
        : "💀 **Bu kararın bedeli ağır oldu...**";

    const rewards = [];

    if (choice.gold) {
        rewards.push(
            choice.gold > 0
                ? `🪙 **+${choice.gold} Altın**`
                : `🪙 **${choice.gold} Altın**`
        );
    }

    if (choice.gems) {
        rewards.push(
            `💎 **+${choice.gems} Elmas**`
        );
    }

    if (choice.xp) {
        rewards.push(
            `✨ **+${choice.xp} XP**`
        );
    }

    if (choice.health) {
        rewards.push(
            choice.health > 0
                ? `❤️ **+${choice.health} Can**`
                : `💔 **${choice.health} Can**`
        );
    }

    const embed = new EmbedBuilder()
        .setTitle(`⚔️ Macera Sonucu`)
        .setDescription(
            `👑 <@${user.id}>\n\n` +
            `**${adventure.title}**\n\n` +
            `${choice.result}\n\n` +
            `${successText}`
        )
        .addFields(
            {
                name: "🎁 Kazanç / Kayıp",
                value:
                    rewards.length > 0
                        ? rewards.join("\n")
                        : "Herhangi bir değişiklik olmadı.",
            },
            {
                name: "📊 Saray Durumun",
                value:
                    `🏰 **Seviye:** ${player.level}\n` +
                    `✨ **XP:** ${player.xp}\n` +
                    `🪙 **Altın:** ${player.gold}\n` +
                    `💎 **Elmas:** ${player.gems}\n` +
                    `❤️ **Can:** ${player.health}/${player.maxHealth}`,
            }
        )
        .setFooter({
            text: "Hümayun Sarayı • Yeni bir macera için tekrar deneyebilirsin.",
        });

    if (levelResult?.leveledUp) {
        embed.addFields({
            name: "🎉 SEVİYE ATLADIN!",
            value:
                `👑 Tebrikler! Artık **Seviye ${player.level}** oldun!`,
        });
    }

    return {
        embeds: [embed],
        components: [],
    };
}

module.exports = {
    createAdventurePanel,
    createAdventureResult,
};