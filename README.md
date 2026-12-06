# OCLR IRC

**繁體中文** · [简体中文](README.zh-Hans.md) · [English](README.en.md)

![OCLR IRC · Liru](resources/icons/icon-128.png)

OCLR IRC 是 osu! Chinese League Rookie（OCLR）裁判使用的桌面 IRC 客戶端。你可以在多個比賽房間聊天、查看哪些玩家已準備好、換圖及設定 Mods，也可以連接 OCLR 網站，處理指派給你的場次。

裁判面板預設透過本機 WebSocket 連線。在桌面程式選擇場次並啟用網站 IRC，同機網頁會以相同裁判帳號及場次自動配對。跨裝置可在兩端選擇 OCLR 伺服器 HTTPS。若帳號有上次開房的房號，從網頁開房時會先核對舊房間的 MP 連結。無法核對時，裁判可在網站明確確認強制開新房。BanchoBot 確認開房後，桌面加入該房並以 `!mp listrefs` 核對裁判資格，網站便會綁定新房間。如需本機 WSS，可配置[桌面端憑證](docs/m1/website-irc-relay.md)。

## 快速開始

1. [下載最新正式版](https://github.com/OCLR-dev/OCLR-IRC/releases/latest)，選擇 Windows x64、macOS（Apple Silicon）或 Linux x64（RPM、AppImage、tar.gz）版本。
2. 在「裁判工作臺」用 osu! 使用者名稱和 **IRC 專用密碼**登入。密碼可從 [osu! 帳號設定](https://osu.ppy.sh/home/account/edit)取得。
3. 按「開啟 IRC 聊天」建立或加入比賽房間。若要與 OCLR 網站同步，請另行在瀏覽器授權，選擇獲派場次，待帳號名稱核對相符後按「連接網站 IRC」。房間資訊可用齒輪「讀取設定」查看，網站綁定和指令轉送以 IRC 已加入的房間及裁判名單為準。

支援核對的 `!mp` 指令收到相符的 BanchoBot 回覆時，原指令會標示「執行結果已核對」。聊天輸入、快捷操作與網站轉送都適用。[支援的指令](docs/m1/manual-mp-controls.md#聊天與操作狀態2026-10-30)

逐步套用譜面與 Mods 時，桌面會直接核對 BanchoBot 的換圖與 Mods 回覆。桌面通知可分別開關全員就緒、比賽開始和譜面結束。

比賽狀態卡會顯示同房 BanchoBot 已核對的譜面、Mods 和開賽倒數。OCLR 的 BP／SCORE 公告可顯示當前階段與下一步；選圖公告和實際譜面相符時，曲名前會顯示圖池編號（例如 DT4）。

## 文件

- OCLR IRC 預設跟隨系統代理，也可在「設定 → 網路」切換。 [網路代理](docs/m1/app-settings.md#網路代理)
- Windows 安裝版會在背景下載新版。側欄出現「更新已就緒」後，可前往「關於」選擇重新啟動並安裝。[安裝與更新](docs/user-guide.md#安裝與更新)
- [裁判使用指南](docs/user-guide.md)涵蓋各平台安裝、房間操作、網站連動與聊天記錄。
- [開發指南](docs/development.md)提供本機執行、測試與打包指令。其他功能和設計文件見[文件索引](docs/README.md)。

本專案的靈感來自 V1laZ 的 [refsu](https://github.com/V1laZ/refsu)。程式碼採用 [MIT 授權](LICENSE)，Liru 角色由 JerrYamada 設計，圖示採用 [CC BY 4.0](resources/icons/LICENSE.txt)。另見[第三方聲明](THIRD_PARTY_NOTICES.md)。
