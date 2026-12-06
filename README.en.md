# OCLR IRC

[繁體中文](README.md) · [简体中文](README.zh-Hans.md) · **English**

![OCLR IRC · Liru](resources/icons/icon-128.png)

OCLR IRC is a desktop IRC client for osu! Chinese League Rookie (OCLR) referees. Chat across match rooms, see which players are ready, and change the beatmap or mods. You can also connect to the OCLR website to referee your assigned matches.

The referee panel connects over a local WebSocket by default. Select the match and enable website IRC in the desktop app. The referee panel pairs automatically on the same computer when both use the same referee account and match. For separate devices, select OCLR server HTTPS on both ends. For local WSS, configure an optional [desktop certificate](docs/m1/website-irc-relay.md).

## Quick start

1. [Download the latest release](https://github.com/OCLR-dev/OCLR-IRC/releases/latest) for Windows x64, macOS (Apple Silicon), or Linux x64.
2. In **Referee workbench**, sign in with your osu! username and the **IRC password** from your [osu! account settings](https://osu.ppy.sh/home/account/edit).
3. Select **Open IRC chat** to create or join a match room. To sync with the OCLR website, authorize the app in your browser, select an assigned match, and choose **Connect website IRC** once the account names match.

When BanchoBot sends a matching reply to a supported `!mp` command, the original chat message shows **Execution confirmed**. [Supported commands](docs/m1/manual-mp-controls.md#聊天與操作狀態2026-10-30)

## Documentation

- The Windows installed edition downloads updates in the background. **Update ready** opens the About page, where you can restart and install. [Install and update](docs/user-guide.en.md#install-and-update)
- The [referee guide](docs/user-guide.en.md) covers installation, room controls, website integration, and chat history.
- See the [development guide](docs/development.md) for local setup, tests, and packaging, or the [documentation index](docs/README.md) for feature and design notes. Both are in Traditional Chinese.

Inspired by V1laZ’s [refsu](https://github.com/V1laZ/refsu). The code uses the [MIT License](LICENSE). JerrYamada designed the Liru character, and the app icon uses [CC BY 4.0](resources/icons/LICENSE.txt). See also the [third-party notices](THIRD_PARTY_NOTICES.md).
