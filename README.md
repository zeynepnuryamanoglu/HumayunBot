# HumayunBot

## Project Overview

HumayunBot is a personal Discord bot project built around community management, interactive role-play game panels, and music playback. It uses modular command and event handlers, local JSON persistence, and a focused automated test suite for the music system.

## Features

- **Server tools:** slash commands for latency checks, role promotions, and publishing the game panel. Member events provide welcome and departure messages, an onboarding role, invite-use logging, and rank-change announcements and logs.
- **Interactive game:** a message-based profile and XP progression system with levels, adventures, inventory, treasure, relationships, and shop interactions for health, rings, and adventure items.
- **Music playback:** `/play` accepts a YouTube search query or video link. Playback uses a per-server queue and a Discord voice player, with pause/resume, previous, skip, stop, loop, and queue controls.
- **Playlists:** `/playlist` subcommands provide add-song and playback actions. The panel also supports creating, listing, adding songs to, playing, and deleting playlists. Playlist data is stored in `playlists.json`.
- **Music status panel:** displays the current playback and queue state and provides interactive controls. The lyrics button opens a search link; lyrics are not fetched by the bot.
- **YouTube handling:** `play-dl` handles search and video metadata. The music manager starts the bundled `yt-dlp.exe` with `-f bestaudio -o -` and passes its stdout stream through Discord voice format detection and playback. Selected metadata failures also retry through yt-dlp. Playback is anonymous by default; an optional external cookie file can be configured for eligible authentication-required cases.

## Tech Stack

- Node.js (CommonJS) and Discord.js 14
- `@discordjs/voice` for Discord voice connections and playback
- `play-dl` and the bundled yt-dlp executable for YouTube search, metadata, and audio extraction
- `dotenv` for environment configuration
- npm dependencies and versions recorded in `package-lock.json`; the locked voice package requires Node.js 22.12 or later
- Node's built-in test runner; the music tests use `ffmpeg-static` for local audio-stream checks

## Project Structure

```text
commands/             Slash command modules
events/               Discord event and interaction handlers
game/                 Player progression, adventures, panels, and shop logic
handlers/             Command and event loaders
music/                Playback, YouTube resolution, playlists, and diagnostics
systems/userManager.js  Standalone user-data helper (not loaded by active handlers)
tests/                Automated music tests
.env.example           Secret-free configuration template
README.md              Project documentation
config.js              Validated Discord server, channel, and role configuration
deploy-commands.js     Registers guild slash commands
index.js               Bot entry point
package.json           Project manifest and npm scripts
package-lock.json      Locked dependency tree
playlists.json         Persistent playlist data
yt-dlp.exe             Bundled YouTube downloader executable
```

## Installation

1. Install Node.js 22.12 or later and npm.
2. Clone or download the repository and enter the project directory.
3. Install the exact dependency tree from the lockfile:

   ```sh
   npm ci
   ```

4. Copy `.env.example` to `.env` and fill in the values for your own Discord application and server.

## Environment Configuration

The bot token, application ID, server ID, and configured channel and role IDs are read from environment variables. `config.js` validates required IDs and fails with a clear error when a value is missing or malformed.

Required variables from `.env.example`:

- Application: `TOKEN`, `CLIENT_ID`, `GUILD_ID`
- Channels: `DISCORD_CHANNEL_DIVAN_DUYURU_ID`, `DISCORD_CHANNEL_DIVAN_KAYIT_ID`, `DISCORD_CHANNEL_DAVET_LOG_ID`, `DISCORD_CHANNEL_SES_TEYIT_ID`
- Roles: `DISCORD_ROLE_KANUNI_ID`, `DISCORD_ROLE_HURREM_ID`, `DISCORD_ROLE_SADRAZAM_ID`, `DISCORD_ROLE_DARUSSADE_AGASI_ID`, `DISCORD_ROLE_SULTANLAR_ID`, `DISCORD_ROLE_GOZDE_ID`, `DISCORD_ROLE_CARIYE_ID`, `DISCORD_ROLE_ACEMI_CARIYE_ID`, `DISCORD_ROLE_SARAY_HIZMETKARI_ID`
- Ordered role lists: `DISCORD_RANK_ROLE_IDS` (nine comma-separated IDs in progression order) and `DISCORD_AUTHORIZED_ROLE_IDS` (four comma-separated IDs)

Optional music settings:

- `HUMAYUNBOT_MUSIC_DIAGNOSTICS=1` enables sanitized numeric playback diagnostics.
- `HUMAYUNBOT_YOUTUBE_COOKIE_FILE` points to an administrator-provided Netscape-format cookie file outside the project. Normal playback does not read browser cookies and starts without cookies.

Use only the placeholder values in `.env.example` as a template. Never put real tokens, IDs, or cookie contents in that file or in source control.

## Running the Bot

Register or refresh the guild slash commands, then start the bot:

```sh
node deploy-commands.js
node index.js
```

`deploy-commands.js` publishes the commands for the configured guild. The bot process starts with `node index.js`; `package.json` does not define an `npm start` script.

## Running Tests

Run the music test suite with the package script:

```sh
npm test
```

This runs `node --test tests/music.test.js`.

## Security Notes

- Keep `.env` private. `.gitignore` excludes `.env` and other `.env.*` files while allowing the placeholder-only `.env.example` template.
- Never commit bot tokens, real Discord IDs, browser profiles, cookie files, or logs. Optional YouTube cookies should be stored outside the repository in a restricted location; do not export them from a live browser profile for routine playback.
- Game progress is persisted locally at runtime and may contain user-specific data. Keep generated player data private and verify it is excluded before publishing changes. The repository also contains a standalone user-data helper that is not currently loaded by active command or event handlers.
- Review the staged file list and Git history before any public release. This README does not include real credentials or server identifiers.
