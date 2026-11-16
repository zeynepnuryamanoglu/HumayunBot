require("dotenv").config();

const { REST, Routes } = require("discord.js");

const fs = require("fs");
const path = require("path");

const commands = [];

const commandsPath = path.join(
    __dirname,
    "commands"
);

const commandItems =
    fs.readdirSync(commandsPath);


for (const item of commandItems) {

    const itemPath =
        path.join(commandsPath, item);


    // ==========================================
    // 📄 Commands klasöründeki direkt .js dosyaları
    // ==========================================

    if (
        fs.statSync(itemPath).isFile() &&
        item.endsWith(".js")
    ) {

        const command =
            require(itemPath);

        if (command.data) {

            commands.push(
                command.data.toJSON()
            );

        }

        continue;

    }


    // ==========================================
    // 📁 Alt klasörlerdeki komutlar
    // ==========================================

    if (fs.statSync(itemPath).isDirectory()) {

        const commandFiles =
            fs.readdirSync(itemPath)
                .filter(file =>
                    file.endsWith(".js")
                );


        for (const file of commandFiles) {

            const command =
                require(
                    path.join(
                        itemPath,
                        file
                    )
                );


            if (command.data) {

                commands.push(
                    command.data.toJSON()
                );

            }

        }

    }

}


const rest =
    new REST({ version: "10" })
        .setToken(process.env.TOKEN);


(async () => {

    try {

        console.log(
            `🔄 ${commands.length} slash komutu yükleniyor...`
        );


        await rest.put(

            Routes.applicationGuildCommands(

                process.env.CLIENT_ID,

                process.env.GUILD_ID

            ),

            {
                body: commands,
            }

        );


        console.log(
            "✅ Slash komutları başarıyla yüklendi."
        );


    } catch (error) {

        console.error(
            "❌ Deploy hatası:",
            error
        );

    }

})();