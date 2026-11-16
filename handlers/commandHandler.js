const fs = require("fs");
const path = require("path");

module.exports = (client) => {

    client.commands = new Map();

    const commandsPath = path.join(
        __dirname,
        "..",
        "commands"
    );

    const commandItems =
        fs.readdirSync(commandsPath);

    for (const item of commandItems) {

        const itemPath =
            path.join(commandsPath, item);


        // =====================================
        // 📄 Direkt commands klasöründeki .js dosyaları
        // =====================================

        if (
            fs.statSync(itemPath).isFile() &&
            item.endsWith(".js")
        ) {

            const command =
                require(itemPath);

            if (
                command.data &&
                command.execute
            ) {

                client.commands.set(
                    command.data.name,
                    command
                );

            }

            continue;

        }


        // =====================================
        // 📁 Alt klasörlerdeki komutlar
        // =====================================

        if (
            fs.statSync(itemPath).isDirectory()
        ) {

            const commandFiles =
                fs.readdirSync(itemPath)
                    .filter(file =>
                        file.endsWith(".js")
                    );


            for (const file of commandFiles) {

                const commandPath =
                    path.join(itemPath, file);

                const command =
                    require(commandPath);


                if (
                    command.data &&
                    command.execute
                ) {

                    client.commands.set(
                        command.data.name,
                        command
                    );

                }

            }

        }

    }


    console.log(
        `✅ ${client.commands.size} komut yüklendi.`
    );

};