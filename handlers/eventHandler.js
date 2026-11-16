const fs = require("fs");
const path = require("path");

module.exports = (client) => {

    console.log("Event handler çalıştı");

    const eventsPath = path.join(__dirname, "..", "events");

    console.log("events yolu:", eventsPath);
    console.log("klasör içeriği:", fs.readdirSync(eventsPath));
    console.log("Aranan events yolu:", eventsPath);

    const eventFiles = fs
        .readdirSync(eventsPath)
        .filter(file => file.endsWith(".js"));

    console.log("Bulunan eventler:", eventFiles);

    for (const file of eventFiles) {

        const event = require(
            path.join(eventsPath, file)
        );

        console.log(
            `📌 Event yükleniyor: ${file} → ${event.name}`
        );

        if (event.once) {

            client.once(
                event.name,
                (...args) => event.execute(...args, client)
            );

        } else {

            client.on(
                event.name,
                (...args) => event.execute(...args, client)
            );

        }
    }
};