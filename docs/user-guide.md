# OCLR IRC 裁判使用指南

**繁體中文** · [简体中文](user-guide.zh-Hans.md) · [English](user-guide.en.md) · [回到專案首頁](../README.md)

## 安裝與更新

從[最新正式版](https://github.com/OCLR-dev/OCLR-IRC/releases/latest)下載符合系統的檔案。下載頁附有 SHA256 校驗碼與建置資訊。

| 系統 | 安裝方式 |
| --- | --- |
| Windows x64 | 執行 Setup EXE，或完整解壓縮可攜版 ZIP 後啟動。 |
| macOS（Apple Silicon，arm64） | 開啟 DMG，將 OCLR IRC 拖到「應用程式」後啟動。也提供 ZIP。 |
| Linux x64 | 用 `sudo zypper install ./檔名.rpm` 在 openSUSE Tumbleweed 安裝，或用 `chmod +x ./檔名.AppImage` 後直接啟動 AppImage。使用 tar.gz 時請完整解壓到固定位置，若要從網站開啟程式，可在解壓目錄執行 `./install-protocol.sh`。移動目錄後請再執行一次。 |

Windows 安裝程式會在目前使用者的桌面建立 **OCLR IRC** 捷徑。

在「設定 → 關於」可檢查更新。Windows 安裝版會自動檢查並在背景下載，完成後側欄會顯示「更新已就緒」。按該入口開啟「關於」，再選「重新啟動並安裝」。macOS 由 Sparkle 處理安裝，Linux 和 Windows ZIP 版可透過同一頁的 GitHub 連結手動更新。各版變更見[版本說明](releases/)。

需要測試特定提交時，登入 GitHub 後從 [Desktop test builds](https://github.com/OCLR-dev/OCLR-IRC/actions/workflows/test-builds.yml) 下載產物，保留期為 30 天。一般 macOS 測試包未經 Apple 公證，簽章狀態請看該次建置資訊。

## 登入、加入房間與聊天

1. 輸入 osu! 使用者名稱和 **IRC 專用密碼**登入。IRC 連線使用明文傳輸。
2. 在裁判工作臺選「開啟 IRC 聊天」，建立比賽房間，或輸入 MP 編號或連結加入。進房後先核對房間設定、裁判名單、玩家及 Mods。
3. 在比賽房間、頻道或私訊間切換時，各對話會保留草稿。按 Enter 送出、Shift+Enter 換行，也可在設定改為 Ctrl+Enter 或 ⌘+Enter 送出。聊天支援 `!mp` 指令，每次最多 10 行，依序送往目前的對話。BanchoBot 的查詢回覆可摺疊或展開。
4. 用房內工具換圖、調整 Mods、計時、開始或中止比賽。可用玩家名稱或 `#UID` 邀請，或從槽位選人移位、換隊及移出。確認預覽中的房間與對象再送出。詳見[房內操作](m1/manual-mp-controls.md)與[玩家槽位](m1/player-slots.md)。

## 連接 OCLR 網站執裁

1. 在裁判工作臺透過系統瀏覽器授權 OCLR，選擇指派給自己的場次。桌面會核對已登入的 IRC 與 OCLR 帳號名稱，相符後即可按「連接網站 IRC」。尚未開房也能先連接，再從網站開房。[裁判工作臺](m1/referee-workbench.md)
2. 在網站執裁頁按「開啟 OCLR IRC」可將場次帶入桌面，按「重新加入房間」可切回指定房間。連接後，桌面會將綁定房間的訊息與指令狀態送往網站，並接收該場次支援的房內指令。[網站 IRC 投影](m1/website-irc-relay.md)
3. 房內場次工具可查看本輪圖池與兩隊名單，並按 UID 逐人邀請。網站保存 Ban 後，桌面可在房內播報禁圖。保存 Pick 或決勝圖後，可接著換圖及套用房間 Mods。請另行核對玩家的個人 Mods。逐圖結果確認後可在房內播報比分與下一手隊伍，整場完賽後可從網站確認關房。[房內場次工具](m1/compact-fixture-tools.md)

切換場次或房間、停止投影、登出或休眠都會停止轉送。同步失敗時，先核對目前場次與房間，再重新連接。若網站要求核對場次配置，可從工作臺或房內工具前往處理。

## 斷線與操作結果核對

指令送出後，先查看 BanchoBot 的回覆。結果未知時，在「記錄中心 → 操作記錄」核對房間現況。重連後，桌面不會重送聊天或變更指令。一般房內操作逾時後仍可發起新操作。[重連與同步](m1/recovery-and-sync.md)

若開房結果未知，程式會鎖定再次開房以防重複。先檢查 BanchoBot 私訊和房間記錄，再依介面指示核對。按房間分頁上的 × 會退出該 IRC 頻道，比賽房間仍會保留。[建立比賽房間](m1/create-match-room.md)

## 偏好設定與聊天記錄

- 在側欄「設定」選擇介面語言、聊天字型與大小、時間戳和桌面通知。「網路」可設為直連、SOCKS5 或 HTTP CONNECT，套用於新的 IRC 連線及程式內 OCLR／osu! 請求。[應用程式設定](m1/app-settings.md)
- 開啟背景執行後，關閉視窗會保持連線。從系統匣選「退出程式」可結束連線。支援安全儲存的平台也可選擇啟動時恢復 IRC 登入，手動登出後須重新登入。[背景執行](m1/background-running.md)
- 本機日誌預設開啟，安全儲存可用時依 IRC 帳號加密保存七天。Linux 或無法安全儲存時只保留在記憶體。與網站連接的比賽房間也會記錄一般玩家聊天，網站指令、系統與機器人回覆及場次資料均排除。可在記錄中心檢視、匯出或清除聊天日誌。[記錄中心](m1/records-center.md)
