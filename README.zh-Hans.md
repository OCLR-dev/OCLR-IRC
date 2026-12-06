# OCLR IRC

[繁體中文](README.md) · **简体中文** · [English](README.en.md)

![OCLR IRC · Liru](resources/icons/icon-128.png)

OCLR IRC 是 osu! Chinese League Rookie（OCLR）裁判使用的桌面 IRC 客户端。你可以在多个比赛房间聊天、查看哪些玩家已准备好、换图和设置 Mods，也可以连接 OCLR 网站，处理分配给你的场次。

裁判面板默认通过本机 WebSocket 连接。在桌面程序选择场次并启用网站 IRC，同机网页会以相同裁判账号及场次自动配对。跨设备可在两端选择 OCLR 服务器 HTTPS。 需要本机 WSS 时，可配置[桌面端证书](docs/m1/website-irc-relay.md)。

## 快速开始

1. [下载最新正式版](https://github.com/OCLR-dev/OCLR-IRC/releases/latest)，选择 Windows x64、macOS（Apple Silicon）或 Linux x64 版本。
2. 在“裁判工作台”使用 osu! 用户名和 **IRC 专用密码**登录。密码可从 [osu! 账号设置](https://osu.ppy.sh/home/account/edit)获取。
3. 点击“打开 IRC 聊天”创建或加入比赛房间。如需与 OCLR 网站同步，请另行在浏览器中授权，选择分配给你的场次，待账号名称匹配后点击“连接网站 IRC”。

在聊天室输入支持核对的 `!mp` 指令后，收到匹配的 BanchoBot 回复时，原指令会显示“执行结果已核对”。[支持的指令](docs/m1/manual-mp-controls.md#聊天與操作狀態2026-10-30)

## 文档

- Windows 安装版在后台下载新版本。侧栏出现“更新已就绪”后，可前往“关于”选择重新启动并安装。[安装与更新](docs/user-guide.zh-Hans.md#安装与更新)
- [裁判使用指南](docs/user-guide.zh-Hans.md)介绍各平台的安装步骤、房间操作、网站联动和聊天记录。
- [开发指南](docs/development.md)提供本地运行、测试和打包命令。其他功能和设计文档见[文档索引](docs/README.md)（均为繁体中文）。

本项目的灵感来自 V1laZ 的 [refsu](https://github.com/V1laZ/refsu)。代码采用 [MIT 许可证](LICENSE)，Liru 角色由 JerrYamada 设计，图标采用 [CC BY 4.0](resources/icons/LICENSE.txt)。另见[第三方声明](THIRD_PARTY_NOTICES.md)。
