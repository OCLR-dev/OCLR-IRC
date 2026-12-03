# OCLR IRC 裁判使用指南

[繁體中文](user-guide.md) · **简体中文** · [English](user-guide.en.md) · [返回项目首页](../README.zh-Hans.md)

下文链接的功能文档及版本说明使用繁体中文。

## 安装与更新

从[最新正式版](https://github.com/OCLR-dev/OCLR-IRC/releases/latest)下载适合自己系统的安装包。下载页提供 SHA256 校验码和构建信息。

| 系统 | 安装方式 |
| --- | --- |
| Windows x64 | 运行 Setup EXE 安装，或将便携版 ZIP 完整解压后启动。 |
| macOS（Apple Silicon，arm64） | 打开 DMG，将 OCLR IRC 拖到“应用程序”文件夹后启动。也可以下载 ZIP。 |
| Linux x64 | 在 openSUSE Tumbleweed 上用 `sudo zypper install ./文件名.rpm` 安装，或用 `chmod +x ./文件名.AppImage` 后直接启动 AppImage。使用 tar.gz 时请完整解压到固定位置。要从网站打开程序，可在解压目录运行 `./install-protocol.sh`，移动目录后需再次运行。 |

Windows 安装程序会在当前用户的桌面创建 **OCLR IRC** 快捷方式。

在“设置 → 关于”中可以检查更新。Windows 安装版可下载更新，完成后点击“重新启动并安装”。macOS 由 Sparkle 处理更新，Linux 和 Windows ZIP 版可通过同一页面的 GitHub 链接手动更新。各版本的改动见[版本说明](releases/)。

要测试某次提交，登录 GitHub 后从 [Desktop test builds](https://github.com/OCLR-dev/OCLR-IRC/actions/workflows/test-builds.yml) 下载对应的测试包。测试包保留 30 天。常规 macOS 测试包未经 Apple 公证，签名状态请查看该次构建信息。

## 登录、加入房间与聊天

1. 输入 osu! 用户名和 **IRC 专用密码**登录。IRC 连接使用明文传输。
2. 在裁判工作台选择“打开 IRC 聊天”，创建比赛房间，或通过 MP 编号或链接加入房间。进房后，先核对房间设置、裁判名单、玩家和 Mods。
3. 在比赛房间、频道和私聊之间切换时，每段对话都会保留自己的草稿。按 Enter 发送，按 Shift+Enter 换行。也可以在设置里改用 Ctrl+Enter 或 ⌘+Enter 发送。聊天框支持 `!mp` 指令，每次最多 10 行，按顺序发送到当前对话。BanchoBot 的查询回复可以折叠和展开。
4. 用房内工具换图、调整 Mods、计时、开始或中止比赛。邀请玩家时可输入玩家名或 `#UID`。也可以在玩家槽位中选人移位、换队或移出房间。发送前请核对预览中的房间和玩家。详见[房内操作](m1/manual-mp-controls.md)和[玩家槽位](m1/player-slots.md)。

## 连接 OCLR 网站执裁

1. 在裁判工作台通过系统浏览器授权 OCLR，选择分配给自己的场次。桌面应用会核对已登录的 IRC 和 OCLR 账号名称。名称匹配后即可点击“连接网站 IRC”。尚未开房时也可以先连接，再从网站开房。[裁判工作台](m1/referee-workbench.md)
2. 在网站执裁页点击“打开 OCLR IRC”，可在桌面应用中打开该场次。点击“重新加入房间”可切回指定房间。连接后，桌面应用会将已绑定房间的消息和指令状态发送到网站，并接收该场次支持的房内指令。[网站 IRC 投影](m1/website-irc-relay.md)
3. 在房内场次工具中可查看本轮图池和两队名单，按 UID 逐个邀请队员。网站保存 Ban 后，桌面应用可在房内播报禁图。保存 Pick 或决胜图后，还可切换到对应的图并设置房间 Mods。请另外核对每位玩家的个人 Mods。每张图的结果确认后，可在房内播报比分和下一手 Ban／Pick 的队伍。整场比赛结束后，可从网站确认关房。[房内场次工具](m1/compact-fixture-tools.md)

切换场次或房间、停止投影、退出登录或进入休眠都会停止转发指令。同步失败时，核对当前场次与房间后重新连接。如果网站要求核对场次配置，可从工作台或房内工具进入核对页面。

## 断线与操作结果核对

指令发出后，先查看 BanchoBot 的回复。如果结果未知，打开“记录中心 → 操作记录”，对照房间的实际情况核对。重新连接后，桌面应用不会重发聊天消息或变更房间的指令。一般房内操作超时后仍可发起新操作。[重连与同步](m1/recovery-and-sync.md)

如果开房结果未知，应用会锁定开房操作，防止重复创建。先查看 BanchoBot 私聊和房间记录，再按界面提示核对。点击房间标签页上的 × 会退出该 IRC 频道，比赛房间仍会保留。[创建比赛房间](m1/create-match-room.md)

## 偏好设置与聊天记录

- 在侧栏的“设置”中可选择界面语言、聊天字体和字号、时间戳及桌面通知。“网络”支持直连、SOCKS5 或 HTTP CONNECT，适用于新的 IRC 连接及应用内对 OCLR 和 osu! 的请求。[应用程序设置](m1/app-settings.md)
- 开启后台运行后，关闭窗口仍会保持连接。在系统托盘选择“退出程序”即可断开连接。支持安全存储的平台还可以开启“启动时恢复上次 IRC 登录”。手动退出登录后，下次需要重新登录。[后台运行](m1/background-running.md)
- 本地日志默认开启。安全存储可用时，聊天记录按 IRC 账号加密保存七天。在 Linux 上或安全存储不可用时，日志只保留在内存中。已关联网站的比赛房间也会记录玩家的普通聊天，网站指令、系统和机器人回复以及场次数据均不写入日志。可在记录中心查看、导出或清除聊天日志。[记录中心](m1/records-center.md)
