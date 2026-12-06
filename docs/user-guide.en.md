# OCLR IRC referee guide

[繁體中文](user-guide.md) · [简体中文](user-guide.zh-Hans.md) · **English** · [Back to the README](../README.en.md)

The linked release notes and feature guides are in Traditional Chinese.

## Install and update

Download the package for your system. The release page includes SHA-256 checksums and build information. [Latest release](https://github.com/OCLR-dev/OCLR-IRC/releases/latest)

| System | Installation |
| --- | --- |
| Windows x64 | Run the setup EXE, or extract the entire portable ZIP and launch the app. |
| macOS (Apple Silicon, arm64) | Open the DMG, drag OCLR IRC to Applications, then launch it. A ZIP is also available. |
| Linux x64 | On openSUSE Tumbleweed, install with `sudo zypper install ./filename.rpm`. For AppImage, run `chmod +x ./filename.AppImage` and launch it directly. For tar.gz, extract the archive to a permanent location. Run `./install-protocol.sh` in the extracted directory to handle website links and repeat if you move the directory. |

The Windows installer adds an **OCLR IRC** shortcut to your desktop.

Check for updates under **Settings → About**. The Windows installed edition checks for and downloads new versions in the background. When the download finishes, select **Update ready** in the sidebar, then choose **Restart and install**. Sparkle handles updates on macOS. On Linux and portable Windows builds, follow the GitHub download link. [Release notes](releases/)

To test a specific commit, sign in to GitHub and download its build artifact. Artifacts are available for 30 days. Routine macOS test builds lack Apple notarization. Check the build information for the signing status of a particular download. [Desktop test builds](https://github.com/OCLR-dev/OCLR-IRC/actions/workflows/test-builds.yml)

## Sign in, join a room, and chat

1. Sign in with your osu! username and **IRC password**. The IRC connection is unencrypted.
2. In **Referee workbench**, select **Open IRC chat**. Create a match room, or enter its multiplayer match ID or link to join. Check the room settings, referee list, players, and mods when you join.
3. Each room, channel, and private conversation keeps its own draft. Press Enter to send and Shift+Enter for a new line. In Settings, you can switch the send shortcut to Ctrl+Enter or ⌘+Enter. Chat accepts `!mp` commands and sends up to 10 lines in order to the current conversation. You can collapse or expand BanchoBot’s query replies.
4. Use the room tools to change the map or mods, set a timer, or start or abort a game. Invite a player by name or `#UID`. Select a player in the slot list to move them, switch their team, or remove them. Check the room and player in the preview before confirming. [Room controls](m1/manual-mp-controls.md) · [Player slots](m1/player-slots.md)

## Referee a match with the OCLR website

1. In **Referee workbench**, authorize OCLR in your browser and select one of your assigned matches. Once the app verifies that your IRC and OCLR account names match, select **Connect website IRC**. You can connect before creating a room, then create it from the website. [Referee workbench](m1/referee-workbench.md)
2. On the website’s referee panel, select **Open OCLR IRC** to open that match in the app, or **Rejoin room** to return to its room. While connected, the app sends messages and command status from the linked room to the website and receives supported commands for that match. [Website IRC relay](m1/website-irc-relay.md)
3. In the room tools, view the round’s mappool and both rosters. Invite players individually by osu! user ID. When the website saves a ban, the app can announce it in the room. For a pick or tiebreaker, the app can also switch to that map and apply the room mods. Check each player’s individual mods yourself. After a map result is confirmed, the app can announce the score and the team with the next ban or pick. Once the match ends, you can confirm room closure on the website. [Match tools](m1/compact-fixture-tools.md)

Switching matches or rooms, stopping the relay, signing out, or putting the computer to sleep stops forwarding. If sync fails, check the selected match and room before reconnecting. If the website asks you to review the match configuration, open it from the workbench or room tools.

## Check command results and recover from disconnects

Check BanchoBot’s reply after sending a command. If the result is unknown, open **Records → Operation history** and check what happened in the room. The app never resends chat or commands that change the room after reconnecting. You can issue a new room command once the previous one times out. [Recovery and sync](m1/recovery-and-sync.md)

If room creation has an unknown result, the app blocks another attempt to prevent a duplicate. Check your private messages from BanchoBot and the room records, then follow the prompts. Selecting × on the room tab leaves the IRC channel and keeps the match room open. [Creating a match room](m1/create-match-room.md)

## Preferences and chat history

- Open **Settings** in the sidebar to change the interface language, chat font and size, timestamps, or desktop notifications. Under **Network**, choose a direct connection, SOCKS5, or HTTP CONNECT. This applies to new IRC connections and OCLR and osu! requests from the app. [App settings](m1/app-settings.md)
- With background mode enabled, closing the window keeps the connection active. Select **Quit** in the tray menu to disconnect. On systems with secure storage, you can also restore your IRC login on startup. Signing out manually requires you to sign in again. [Running in the background](m1/background-running.md)
- Local chat logs are enabled by default. With secure storage, the app encrypts logs and keeps them for seven days, separately for each IRC account. On Linux or when secure storage is unavailable, logs stay in memory. Logs for website-linked rooms include regular player chat and exclude website commands, system and bot replies, and match data. Open **Records** to view, export, or clear chat logs. [Records](m1/records-center.md)
