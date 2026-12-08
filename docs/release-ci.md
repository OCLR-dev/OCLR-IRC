# GitHub Release CI

2026-12-08 v0.9.18 新增亮色與跟隨系統主題、與網站一致的房內快捷指令按鈕，以及工作臺 IRC 密碼 `!` 浮動引導。見 [更新說明](releases/v0.9.18.md)。

2026-12-07 v0.9.17 全面優化裁判工作臺、IRC 聊天介面、記錄中心與設定頁面，並取消本地加密 IRC 對話日誌 1,000 則上限。見 [更新說明](releases/v0.9.17.md)。

2026-12-07 v0.9.16 改善網站 IRC 回執、弱網路下的 BP 續跑與開賽補核。見 [更新說明](releases/v0.9.16.md)。

2026-12-07 v0.9.15 新增「跟隨系統代理」預設模式，並納入 IRC 指令與執裁狀態的顏色提示。見 [更新說明](releases/v0.9.15.md)。

2026-12-06 v0.9.14 加入 Windows 安裝版背景下載，並可從側欄前往「關於」選擇重新啟動並安裝。見 [更新說明](releases/v0.9.14.md)。

2026-12-06 v0.9.13 支援裁判在舊房狀態無法確認時強制開新房，並將可信的解散通知視為舊房已關閉。見 [更新說明](releases/v0.9.13.md)。

2026-12-06 v0.9.12 修正網站開賽的前置核對，並用 IRC 回覆及 BP／SCORE 公告更新桌面比賽狀態。見 [更新說明](releases/v0.9.12.md)。

2026-12-06 v0.9.11 修正網站轉送 `!mp start` 的倒數回覆核對。見 [更新說明](releases/v0.9.11.md)。

2026-12-05 v0.9.10 修正網站 IRC 綁房與指令轉送，並讓相符的 BanchoBot 回覆更新原指令列。見 [更新說明](releases/v0.9.10.md)。

2026-12-05 v0.9.9 加入 IRC 指令回覆核對和開賽通知，減少自動查詢房間設定。見 [更新說明](releases/v0.9.9.md)。

2026-12-05 v0.9.8 修正裁判面板的開房流程，透過舊房間的 MP 紀錄確認能否重新開房。見 [更新說明](releases/v0.9.8.md)。

2026-12-05 v0.9.7 加入可選用受信任憑證的本機 WSS 連線。見 [更新說明](releases/v0.9.7.md)。

2026-12-05 v0.9.6 支援裁判面板自動授權本機 WebSocket。見 [更新說明](releases/v0.9.6.md)。

2026-12-05 v0.9.5 加入裁判面板本機 WebSocket 連線，保留 HTTPS 中繼，並改善 IRC 回執與 Windows 更新。見 [更新說明](releases/v0.9.5.md)。

2026-12-02 v0.9.4 修正 Linux RPM 的安裝目錄權限，一般帳號可直接啟動。見 [更新說明](releases/v0.9.4.md)。

2026-12-02 v0.9.3 加入 Linux x64 RPM 與 AppImage。見 [更新說明](releases/v0.9.3.md)。

2026-12-01 v0.9.2 修正記錄中心的私訊操作範圍、房間名單、譜面時間估算與 macOS 手動更新提示。見 [更新說明](releases/v0.9.2.md)。

2026-11-24 v0.9.1：加入 GitHub 正式版更新入口、macOS Sparkle 與 Windows 安裝版更新支援。見 [更新說明](releases/v0.9.1.md)。

2026-11-21 v0.9.0：OCLR IRC 的首個正式版，新增 SOCKS5／HTTP CONNECT 網路代理。見 [更新說明](releases/v0.9.0.md)。

2026-11-17 v0.8.16：手動登入 IRC 或啟動恢復登入後留在裁判工作臺。從網站選擇重新加入房間仍會開啟指定房間。見 [更新說明](releases/v0.8.16.md)。

2026-11-16 v0.8.15：整合聊天字型、時間戳、傳送快捷鍵、BanchoBot 查詢回覆摺疊和桌面通知偏好（#147–#149），以及手動玩家操作調整（#146）。見 [更新說明](releases/v0.8.15.md)。

2026-11-16 v0.8.14：新增聊天字號設定及比賽房間聊天日誌修正（#142、#143）。見 [更新說明](releases/v0.8.14.md)。

2026-11-16 v0.8.13：收到 BanchoBot 換位或換隊通知時直接更新玩家槽位和隊伍顏色（#140）。見 [更新說明](releases/v0.8.13.md)。

2026-11-16 v0.8.12：包含隊名比分、Ready 標記、房內通知及聊天與設定查詢改善（#136–#138）。使用通過三平台 CI 的版本提交觸發發布。見 [更新說明](releases/v0.8.12.md)。

2026-11-13 v0.8.11：準備發布 IRC 完局播報，包含桌面端 #134 的相容更新。以通過三平台 CI 的版本提交建立 tag，發布結果以對應 Release CI 為準。見 [更新說明](releases/v0.8.11.md)。

2026-11-10 v0.8.10：裁判工作臺新增建立與加入房間的入口。未開房時，有舊開房記錄仍可連接網站 IRC。三平台 PR CI 通過後合併至 main，再以新版本 tag 啟動發布。見 [更新說明](releases/v0.8.10.md)。

2026-11-09 v0.8.9：依使用者明確要求，合併 #129 並發布網站開房前連接修復。版本、lockfile 與介面同步為 0.8.9；三平台 CI 通過後在合併 main 建立新 tag，沿用正式 macOS 簽章公證與成品校驗。見 [更新說明](releases/v0.8.9.md)，實際結果記錄於 #129。

2026-11-09 v0.8.8：依使用者明確要求，修復 CI 聊天捲動檢查並發布包含 #123、#125 的新版。版本、lockfile 與介面同步至 0.8.8；使用既有三平台及正式 macOS 簽章公證流程，結果追蹤 #127，見 [更新內容](releases/v0.8.8.md)。

2026-11-04 v0.8.7：依使用者升版及發布安裝包的明確要求，整合 #118 的 BP 通知等待／NF FreeMod 回執，以及 #115–#117（PR #119）的聊天指令、房間自動更新與未知操作恢復。套件、lockfile 與介面同步至 0.8.7；三平台 PR CI 通過後合併，在核對過的 main 提交建立未使用的 v0.8.7 tag，沿用 Release CI 的正式 macOS 簽章公證與三平台資產校驗。見 [v0.8.7](releases/v0.8.7.md)，發布驗收追蹤 #121；發布結果以該版實際提交及 run 為準。

2026-11-03 v0.8.6：依使用者 bump version 及既有 tag／push 流程，整合房間設定／裁判查詢圖示區分、對局網站入口、UID 邀請與配置核對跳轉（#106、#108、#110、#112）。套件、lockfile 與介面同步為 0.8.6；三平台 PR CI 後合併並推送未使用的 v0.8.6 tag，由既有 Release CI 測試、打包及正式 macOS 簽章公證後公開。更新內容見 [v0.8.6](releases/v0.8.6.md)，發布驗收追蹤 #113，結果以本版實際提交及 run 為準。

2026-11-03 v0.8.5：依使用者明確要求 bump version、tag and push，整合裁判工作臺、記錄中心、OCLR 自動背景更新、macOS 原生圖示及介面簡化。套件、lockfile 與介面同步為 0.8.5；完成測試與 PR 合併後，在對應 main 提交建立未使用的 v0.8.5 tag 並推送，由 Release CI 完成三平台與正式 macOS 簽章公證後公開 Pre-release。更新內容見 [v0.8.5](releases/v0.8.5.md)，驗收追蹤 #103；結果以本版實際提交及 run 為準。

2026-11-03 v0.8.4：套件、lockfile 及介面已由 #88 升至 0.8.4，三平台 PR CI 41575636853 通過。使用者隨後明確要求推送 tag，並修正 README 格式；合併文件修正後，在該 main 提交建立未使用的 v0.8.4 tag 並推送，依既有 Release CI 完成三平台、正式 macOS 簽章公證及成品驗證後公開 Pre-release。更新內容見 [v0.8.4](releases/v0.8.4.md)，發布驗收追蹤 #89；結果以本版實際提交與 run 為準。

2026-11-01 v0.8.3：依使用者本次明確授權，整合登出圖示、osu! 頭像快取、啟動恢復 IRC 登入及已合併的系統匣退出入口。版本／介面同步至 0.8.3；通過三平台 PR CI 後建立未使用的 v0.8.3 tag，再由 Release CI 驗證、簽章公證及公開。更新內容見 [v0.8.3](releases/v0.8.3.md)，發布與本機更新驗收追蹤 #84，結果以對應提交及 run 為準。

2026-10-28：新增 `.github/workflows/release.yml`，共用既有三平台 `test-builds.yml` 的 workflow_call，避免 Release 與測試版使用不同打包流程。

## 觸發與輸出

- 推送既有版本 tag `v<package.json version>` 時自動執行；package-lock 版本也必須一致。版本不符立即停止，不代為建立、移動或覆寫 tag。
- GitHub Actions → OCLR IRC release → Run workflow：預設 `dry_run=true`，可從 main 執行完整測試、打包、跨平台成品校驗與彙整，但跳過發布。
- 手動正式執行必須選擇已存在的版本 tag，取消 dry_run；從 main 取消 dry_run 會被驗證拒絕。
- Windows x64 安裝版 EXE／ZIP、Linux x64 RPM／AppImage／tar.gz、macOS arm64 DMG／ZIP、合併 SHA256SUMS.txt 及 build-info.json 成為 GitHub Release assets。直接從 Releases 下載，不受 Actions artifacts 的 30 天保留期限限制。

從 `v0.9.0` 起，沒有預發佈後綴的版本 tag 會發佈為 GitHub 正式版並設為 **Latest**。帶有 `-rc.1` 等預發佈後綴的 tag 會發佈為 **Pre-release**。正式發佈要求 macOS Developer ID 簽章與 Apple 公證。一般 CI 測試包使用 ad-hoc 簽章，見 [簽章設定及驗證](apple-signing-ci.md)。

macOS 建置自 #95 使用 `macos-26` arm64 runner 與 Xcode 26+，在簽章前編譯 Icon Composer 原生圖示，並保留舊系統的 ICNS。壓縮包驗證會檢查實際 `Assets.car`／圖層及 Info.plist 圖示名稱，不能僅以 ICNS 存在視為圖示正確；App 與 DMG 簽章、公證要求沿用原流程。

## 發布保護

1. 三平台 typecheck、核心測試、Electron smoke 與打包必須全數成功。
2. 只下載同一次 workflow run 的三份 App artifacts；逐一比對完整 commit、版本、平台、架構與 SHA-256，缺少、混入或損壞的成品均停止發布。
3. build／validate 僅 contents:read，彙整只另外需要 actions:read；只有最後 publish job 有 contents:write。
4. 發布前再次確認遠端 tag 對應建置 commit，並再次驗證壓縮包 SHA-256。
5. 先建立 draft 並上傳全部 assets，成功後才依版本 tag 公開。若有同名 Release，流程會停止。上傳途中失敗時，維護者先檢查並處理留下的 draft，再重跑。
6. 相同 ref 的 Release runs 序列執行，不在上傳途中被新 run 自動取消。

## 應用程式更新資產

啟用前，在安全環境產生並備份 Ed25519 金鑰。Sparkle 2.10.1 的 `generate_keys` 可產生金鑰，並以 `-x` 匯出私鑰供 CI 使用。將 Base64 公鑰配置為 repository variable `OCLR_UPDATE_PUBLIC_KEY`，並將 Base64 編碼的 32-byte 私鑰 seed 配置為 Actions secret `OCLR_UPDATE_PRIVATE_KEY`。正式發佈會核對金鑰配對。私鑰只由彙整工作讀取，備份與輪換需考量已安裝版本信任的公鑰。

正式版有配置金鑰時，簽章的 macOS App 會內嵌 Sparkle 框架與公鑰。Windows NSIS 安裝版會內嵌同一公鑰。彙整工作驗證三平台成品後，產生含 DMG Ed25519 簽章的 `appcast.xml` 與含 Windows 安裝器 SHA-512、檔案大小及簽章的 `windows-update.json`。兩份更新資產隨正式版一同公開，客戶端由 `releases/latest/download/` 讀取。Windows 安裝器沿用目前的封裝方式，更新信任根為內嵌的 Ed25519 公鑰。

兩個設定均空白時，流程仍可發佈供手動下載的版本。已啟用更新的版本要持續取得新版，後續正式發佈也需提供更新資產。預發佈、一般 PR 測試包與 Linux 維持手動更新。發佈第一個含更新器的版本後，須從該版本安裝並驗證能升至後續版本。

## Linux x64 發佈格式

三個格式共用 Electron Packager 的成品。RPM 以 `rpmbuild` 建置，主要以 ELF 函式庫能力宣告依賴，並安裝桌面選單、圖示和 `oclr-irc` 協定處理器。AppImage 使用固定版本與 SHA-256 的 appimagetool 及 AppImage Type 2 runtime。AppImage 的 Electron sandbox 使用使用者命名空間，受系統限制時可使用 RPM。

CI 以 openSUSE Tumbleweed 容器執行 `zypper` 安裝、核對 RPM 內容、以一般使用者身分檢查 Electron runtime 及解除安裝，另以 Xvfb 啟動 AppImage 並核對離線登入畫面和版本。Release 會檢查三個 Linux 成品的檔名、來源與 SHA-256。實體桌面的原生 FUSE 掛載、網站喚回及跨版本升級仍需驗收。

## 驗證紀錄

2026-10-28 以來源 `8c8199e15c816016661e5ca384aa9d8603189f37` 執行 [dry-run 40616217475](https://github.com/OCLR-dev/OCLR-ref-tools/actions/runs/40616217475)，整體 success：validate、Windows／Linux／macOS 三平台 build 及 assemble 均成功，publish 為 skipped。每平台通過 28 項核心／發布契約測試及既有 Electron smoke；三份真實 CI 成品已完成完整 commit／版本／平台／SHA-256 核對，產生 verified-release-assets artifact。

沒有為測試而建立 tag 或 GitHub Release；實際寫入／公開 Release 的步驟尚未在遠端演練，會於下一個合法版本 tag 執行。既有 Desktop test builds 在同一來源提交亦成功。

0.4.1 起 macOS 另外執行完整 ad-hoc 簽章、ZIP 解壓後 strict／deep 驗證與真正打包 App 啟動檢查；沒有 Developer ID／公證的限制仍保留。見 [修正說明](m1/macos-signing-fix.md)。

2026-10-28 Apple CI 整合：Release 預設 sign_macos=true；dry-run 才能選擇略過正式簽章。正式發布缺少公證 macOS 成品時停止，Windows／Linux 仍為未簽章測試版。

Apple 正式簽章實測已於 [dry-run 40620456501](https://github.com/OCLR-dev/OCLR-ref-tools/actions/runs/40620456501) 通過，包含 notarized macOS 與三平台成品校驗；publish 仍為 skipped。完整證據及下載見 [Apple CI 紀錄](apple-signing-ci.md)。

## 2026-10-31 三平台公開版本

使用者本次明確要求發布三平台版本。以目前尚未發布的套件版本 `0.7.0` 準備首個 `v0.7.0` 公開預覽版，這是版本發布授權，不代表 M1／完整 MVP 已驗收，也不覆寫既有版本。

- Release workflow 名稱為 **OCLR IRC release**，維持版本 tag 自動觸發、手動 dry-run、三平台共用打包與正式 macOS 簽章／公證要求。
- 新增發布前遠端檢查：同名 Release 已存在、權限／網路／服務錯誤都停止；只有 API 回覆不存在才繼續，避免重複跑完昂貴的建置後才發現衝突。不修改 GitHub 或 Apple 憑證。
- 版本驗證同時核對 package.json、package-lock 頂層與根套件版本。Release workflow 本身的變更也會觸發三平台 PR／main CI。
- 自動產生中英三平台下載表、校驗碼與建置資訊連結，以及可攜式啟動方式。最後 publish job 提供公開版本網址。
- 實際發布的提交、CI、公證與資產結果以 GitHub Release 及對應 Actions run 為準；準備這份文件本身不代表發布成功。

一般操作：先在 main 完成對應版本與測試，再建立未使用的 `v<version>` tag，核對指向的完整提交，僅推送這個 tag。CI 完成後至 [Releases](https://github.com/OCLR-dev/OCLR-IRC/releases) 下載；不要將同名 tag 移到其他提交。修正已發布版本需增加版本號。

## v0.8.2：原生安裝格式

新增固定版本 electron-builder 26.18.0（MIT）的 NSIS per-user 安裝精靈，沿用 Packager 已驗證的 Windows App，不更換核心打包流程或 appId。禁止安裝完成自動啟動，卸載保留 AppData；保留 oclr-irc 協定註冊與開始功能表入口。Windows CI 在隔離暫存位置實際安裝、核對協定、以空白測試 profile 啟動並讀取精確版本、重新安裝、卸載及確認測試使用者資料仍存在。這是原生 CI 驗證，不宣稱真實使用者升級已驗收。

macOS 以 CI macOS 15 支援的原生 hdiutil 產生 DMG，包含 App、Applications 捷徑及版本／授權資料。保留原 App 簽章；正式 Release 另外對 DMG 簽章、公證與 staple，再唯讀掛載核對內部 App 簽章及實際離線啟動。一般 PR 的 DMG 仍未公證。Apple 只讀驗證遇明確網路錯誤最多重試三次；無效簽章／ticket 立即失敗，不降低正式發布條件、不在此重試公證提交。

每平台 artifact 仍只有一份目錄，Windows／macOS 各含 portable 與 installer；Linux 一份 tar.gz。共五個成品及兩份校驗／建置資訊成為公開 assets。共用白名單依平台、架構、版本、完整 commit 固定檔名，拒絕缺檔、額外檔案、缺少／重複 checksum、安裝包描述不符及任何成品損壞。所有 native installer／archive 驗證通過後才上傳、彙整、發布；已發布 tag 不移動，v0.8.1 保持不變。

本機開發可在 package App、`scripts/archive-test-build.cjs` 後執行 `scripts/create-installers.cjs`；以上共用 GITHUB_SHA 等建置身分。macOS 可本機測試 ad-hoc DMG；Windows 安裝／卸載 smoke 限專用 GitHub runner，避免改動真實使用者的安裝與協定。依賴總 audit 的 16 項 moderate 位於開發工具鏈（glob／minimatch 等，現有 packager 及新 builder 的間接依賴）；未以不相容 major override 或降級工具冒充修復。runtime audit 為 0，高／critical 為 0；工具相容更新仍另追蹤。

本輪本機證據：Node 24.22.2 typecheck、203 項核心／契約、完整 12 組 Electron synthetic、actionlint 與版本 validator 通過。使用明示 synthetic commit 的本機 ad-hoc App／DMG，完成 DMG checksum、唯讀掛載、Applications 連結、內部簽章、精確版本離線啟動與卸載測試映像，以及 portable ZIP 驗證；不宣稱本機 Developer ID／公證。Windows 原生安裝／重新安裝／卸載及正式 macOS／公開發布仍以對應 CI 為準。
