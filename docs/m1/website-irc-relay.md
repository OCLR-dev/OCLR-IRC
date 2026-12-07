# 網站 IRC 投影與命令傳送

本版接上網站 PR #409 的桌面授權及 IRC relay。IRC 密碼和 socket 僅留在 Electron Main；網站只保存本場投影與命令狀態。OCLR 的 osu! OAuth 是網站身分授權，並不取代 osu! IRC 專用密碼登入。

2026-11-16 起，網站關聯房間中可確認來自玩家的 IRC 聊天也會加密保存至本機。下方歷史紀錄的房間排除規則現只適用於其他事件。見 [記錄中心](records-center.md)。

網站同意頁實際以 `POST /api/desktop/v1/auth/decision` 提交 `request_id` 與 `decision`，受同源檢查與登入 session 保護；本機不呼叫此端點。已授權 session 可在網站 `/desktop/sessions` 撤銷。這是目前實作，取代早期候選契約中尚未實作的 approve/deny 路徑。

## 本機測試

1. `npm ci`，然後 `OCLR_SERVER_ORIGIN=http://localhost:3001 npm run dev`（網站亦須配置相同 APP_URL）。預設正式 origin 為 `https://oclr.org`；環境變數只由 Main 讀取，允許 HTTPS 或明確的 localhost／127.0.0.1 HTTP，不開放 Renderer 任意主機。
2. 在「房間記錄」以本人 IRC 專用密碼登入。加入 MP 房間時，本機會自動查詢一次裁判名單。
3. 在「連接 OCLR」選擇透過瀏覽器登入；在網站完成 osu! 登入，核對比對碼並同意四個 scope（原三個只讀 scope 加 `referee:relay`）。
4. 選本人獲派場次，再按「連接網站 IRC」。Main 會自動比對已登入的 IRC 與 OCLR 帳號名稱（忽略大小寫、空格與底線等價）。已加入的房間須核對本人列於裁判名單。也可以先連接，再從網站開房。
5. 網站執裁頁顯示同一房間的訊息。發送指令前，本機會重新核對房間、連線世代與裁判資格。
6. 在本機停止投影、切換房間或場次、登出或休眠均停用轉送。同步失敗必須重新綁定；不會自動重送任何指令。

## 本機 WebSocket（預設）

一般裁判無需配置憑證。桌面與同機裁判網頁可使用 `ws://127.0.0.1:24819/oclr-irc/v1`。啟用桌面連線後，同一場次和裁判帳號的網頁會自動配對。瀏覽器詢問時允許本機網路存取。網站以目前有效的桌面工作階段核對雙方的隨機值、場次、帳號及 HMAC-SHA256 證明；配對證明限該次連線使用。本機端只接受設定的網站來源與一個已配對分頁。網頁的 IRC 指令和收據走本機連線；授權與已保存的執裁事件由網站提供。

管理員可在啟動桌面程式前設定兩個環境變數。將 `OCLR_IRC_TLS_CERT_FILE` 指向 PEM 伺服器憑證鏈，將 `OCLR_IRC_TLS_KEY_FILE` 指向相符、僅桌面帳號可讀的 PEM 私鑰。憑證的 IP SAN 須包含 `127.0.0.1`，且簽發者須受裁判的瀏覽器信任。更新檔案後重新啟用投影即可載入。若指定檔案缺漏或無法載入，啟用會失敗。

設定完成後，桌面端同時監聽 `wss://127.0.0.1:24820/oclr-irc/v1` 與既有 WS 入口。裁判面板優先嘗試 WSS，建立連線前失敗會改試本機 WS。兩者共用同一個已配對分頁與指令佇列。

## OCLR 伺服器 HTTPS 契約

`POST /api/referee/v1/fixtures/{fixtureId}/relay`，desktop Bearer，`referee:relay`，標準 1.1.0 envelope/header。

- bind：`{action:"bind", roomId, ircUsername}` → `{connectionId,sequence:0,command:null}`。
- sync：`{action:"sync",connectionId,sequence,projection:{status:"connected"|"disconnected",messages:[{id,sender,text,at}]},receipts:[{commandId,status,evidence?}]}`。
- sync 回應：`{connectionId,sequence,command:{id,text,target}|null}`；sequence 嚴格遞增，僅一個同步請求在途。每次投影至多最後100筆、只含綁定房間。
- 每行會移除控制與格式字元，sender 限100字元、text 限1000字元，空行略過；確認證據使用相同清理規則。
- 含密碼、桌面 token、PKCE verifier、PASS／AUTHENTICATE 標記的訊息與確認證據在本機直接略過，不上傳至網站；此檢查在截短前執行，亦核對清理格式字元後的內容。
- disconnect：`{action:"disconnect",connectionId}`。
- receipt 狀態 `sent`、`confirmed`、`failed`、`unknown`；evidence 為 `{sender,target,text}`。`sent` 僅代表 socket 寫入，不是 BanchoBot 已執行。

網站領取命令前標記 sending，本機驗證前標記 consumed；不重送遺失回應的交換、不重複執行同一 command ID。每次僅一個待確認命令，15秒無明確回覆標記 unknown。失去同步不自動恢復命令傳送。

本機 WebSocket 使用原 requestKey 或 eventId 重試交付。只要同一連線與房間仍有效，短暫失敗每三秒重試，桌面保留已受理的進度。已嘗試寫入 IRC 的指令維持原結果；未寫入的 BP 步驟可接續。等候換圖、Mods 或計時的步驟會保留最多兩分鐘接收可關聯的晚到回覆。房間或場次變動時重新檢查當前 BP。

網站以 BanchoBot 的邀請回覆核對玩家名稱。JOIN 和 !mp listrefs 純逾時時可補試一次，舊房狀態不明時可補讀官方 MP 一次。開賽回覆遺失時，可使用同房、同譜面與預期時間相符的唯一官方 MP 局次補核。房間設定維持手動讀取。

本機以 IRC 加入狀態、房號與裁判名單核對網站綁定及轉送。未讀取或已過期的設定無須補查。若已知 History 與房號不符，會拒絕派送。若裁判已手動發出查詢，轉送沿用既有 IRC 佇列及節流。只接受 `map/set/invite/addref/timer/start/abort/aborttimer/mods/close` 的有限語法。已知遊戲進行中或有開賽倒數時，仍阻擋會與比賽衝突的房間操作。開賽前仍由裁判核對玩家、地圖與 Mods。`addref` 的房主限制由 Bancho 執行。

帶秒數的 `!mp start` 以同房 BanchoBot 的 `Match starts in …` 或 `Queued the match to start in …` 核對原要求的倒數長度。相符回覆確認倒數已排定。需要寫入賽事嘗試時，仍要等 `The match has started!` 和相符譜面證據。

轉送以指令支援的 BanchoBot 回覆確認結果，包含相符的譜面、Mods、房間設定、倒數及中止回覆。只有同房間且晚於送出的可信訊息可作確認。地圖回覆作為 BP 確認證據由網站再次核對。

## 驗證範圍

合成 loopback TCP 與假 HTTP 測試覆蓋授權、scope、同房間確認、錯目標、重複命令、斷線、不重送、長度及注入拒絕；它們不是正式 OAuth 或 Bancho 實測。尚需使用者本人完成真實授權和 IRC 房間驗收。

已核對的 Bancho 回覆格式參考 [bancho.js 的 Multiplayer parser](https://github.com/ThePooN/bancho.js/blob/master/lib/Multiplayer/BanchoLobbyRegexes.js)；此來源核對不替代本次真實房間驗收。

### 真實換圖回覆相容性（2026-10-30）

授權測試房的 BanchoBot 回覆為 `Changed beatmap to https://osu.ppy.sh/b/75 Kenji Ninuma - DISCO PRINCE`，後續 settings 確認相同譜面。relay 現同時接受此格式與既有 `Beatmap changed to:` 格式，仍需命令目標 beatmap ID 相符，且通過既有綁定房間、epoch、Bot 來源及訊息時序檢查。測試覆蓋相近錯誤 ID、普通訊息及跨房間隔離；這是解析器及合成整合證據，不是正式網站 BP 寫入驗收。

## 2026-10-30 房間成員資格失效回歸

relay 現在要求綁定房間仍為已加入的比賽房間。離開或被移出後，晚到 Bot 訊息不能確認指令；同步回覆等待期間失去成員資格，也不能送出回覆中的新指令。既有等待結果保持 unknown，投影停止，不自動重送。

合成驗證：型別檢查、150 項核心測試與完整 Electron smoke 通過，新增離房後晚到確認及 HTTP 在途離房兩個回歸案例。

真實驗證另列：指定房 #mp_122090006 的重新加入於本地時間 20:28:36 逾時，網站顯示未連線。本輪未送出換圖、Mods、timer、start 或 abort，不能據此宣稱跨端回執或真實單次執行驗收通過；#2 保持未完成。

## 新建空房的逐指令檢查

2026-10-30 真實 Test1／#mp_122090631 的 settings 只包含房名、History、模式與 Players: 0。當時的修復讓轉送依命令種類使用所需的設定欄位。目前網站轉送使用上方的房間與裁判名單核對流程，換圖和 Mods 依 BanchoBot 的回覆核對。

合成驗證：152 項核心測試、typecheck 與完整 Electron smoke 通過；新增真實 IrcSession＋本機模擬 IRC 測試，核對空房指令各送一次、非法指令及資料不足的 start 被拒絕、送出不把省略資料變成已知。

## 2026-10-31：獨立開房接收狀態

本次使用者明確要求網站直接開房，新增 relay bind `roomId: 0` 作為開房指令的內部接收狀態，不需先有 MP 房間。桌面仍須正式授權、本人場次、fresh panel、已核對的帳號配對、online IRC，並在本機明確啟用連線。自 2026-11-10 起，既有／未確認的開房記錄只阻擋新的網站開房指令，仍可建立接收連線。網站一次只排一筆 `!mp make <1–200字房名>`，目標固定 BanchoBot。一般房間 relay 禁止 make。

Main 使用原有 createRoom 的送前持久化、節流、可信 BanchoBot 回覆與 JOIN 流程，消耗 command ID 後不重送。已建立的房間立即排除 IRC journal。BanchoBot 確認本次開房、IRC 加入相同房號且 listrefs 核對本人裁判資格後，下一筆 sync 帶正整數 `roomId`，將同一接收連線轉為房間投影。這個轉換無須讀取 `!mp settings`。若已讀到互相矛盾的 History，仍阻擋綁定。網站只允許原 roomId 0 且有已派送 make 的連線進行這項轉換；既有房間不能切換為另一房號。開房 receipt 保守標記 unknown，實際房間由本機與投影核對。

此修改需網站與桌面一起更新；不部署、不進行真實 Bancho 操作。契約相容修復保留 unknown enum、身份及權限拒絕；不以 cookie 替代桌面 token。

## 網頁喚起桌面程式（2026-10-31）

網站執裁頁可透過 `oclr-irc://connect?fixture=<UUID>` 喚起 OCLR IRC；此 URI 僅帶場次 UUID，無 token、密碼、命令、網站主機或房號。不信任來源網站，也不因收到連結自動登入或啟用 relay。Main 嚴格解析完整 URI，拒絕額外／重複參數、控制字元、encoded payload、片段與未知路徑；不回顯無效原文。

冷啟動 argv、macOS `open-url`、Windows／Linux `second-instance` 共用同一解析器。新請求顯示在桌面並留記憶體最多 10 分鐘。登入 IRC 後按「繼續連接」，必要時開始既有 PKCE 瀏覽器授權，再重新讀取本人場次（含分頁）與面板。只有被指派且面板有效時才能帶入；使用者仍須核對兩個登入並按既有「連接網站 IRC」。連結不直接開房或送出任何 IRC 命令。重複同場連結不重開授權；更換請求、取消、登出、休眠及身分世代變動隔離舊回應。確認切換時先停止舊 relay，不把新場次接到原投影。

macOS 打包在 Info.plist 註冊 URL scheme（Packager protocols）；Windows 封裝版本首次啟動以 Electron API 註冊。Linux portable 解壓至固定位置後，在該目錄執行 `./install-protocol.sh`（需桌面環境的 xdg-utils，不用 sudo），建立使用者 desktop entry 與 scheme 關聯。移動 Linux 目錄後需重跑安裝。macOS／Linux 開發模式不承諾系統 URL 關聯，請使用封裝成品；網頁保留下載提示，不以計時推定啟動或登入成功。此註冊不處理 PKCE callback，原 loopback state 驗證保持不變。

合成測試使用隔離 profile、fake HTTP／IRC 和注入的 OS 事件；不等同三平台瀏覽器協定提示、真實授權或 Bancho 驗收。

## 2026-10-31：計時／新增裁判回執與未送出診斷

本次使用者確認網站 timer 顯示 unknown 時房間沒有開始倒數。修正 Main 在派送前就設 pending 的錯誤：只有通過所有本機檢查、operation begin 與送前記錄，進入 socket write 邊界才建立待回覆狀態。未送出拒絕為 failed，socket write 的模糊結果仍為 unknown，不重送。

relay 會先檢查共同操作佇列。既有 unknown 需要人工核對，程式不會自動清除或重送。addref／invite／set 使用相同的房間與裁判名單核對流程。

新增 timer 與 addref 的有限回覆確認：timer 必須是送出後同房 BanchoBot 的原請求秒數（支援分鐘＋秒），後續不同秒數 tick／Countdown finished 不確認；addref 必須是相同正規化目標名稱的 Added ... to the match referees。Operations 與 relay 共用比對，觀測到對應回覆後解除該筆阻擋；不宣稱可排除外部裁判剛好做同操作。網站仍核對 sender／target／新 message ID／投影證據。

bind 回應可附 receiptReasons:true；只有收到此能力的新桌面才送出 reason，舊網站不收到未知欄位。reason 限 pending_operation、room_checks、local_rejected、bancho_rejected、reply_timeout、invalid_command、target_changed；網站存入既有 recordError 的 relay: 前綴並使用三語言固定文案顯示，不轉傳原始例外、憑證或私人 log。舊客戶端仍可使用原回執。

參考回覆格式：[bancho.js parser](https://github.com/ThePooN/bancho.js/blob/master/lib/Multiplayer/BanchoLobbyRegexes.js)。本輪以本機 TCP 模擬空房、操作阻擋與精確回覆，不操作截圖中的真實房間；真實權限或上線後效果需另驗收。

## 2026-10-31：BP 自動通知與 Pick 換圖／Mods（網站 #621）

網站保存 BP 後可排定自動同步：Ban 發送固定格式的 BP 通知；Pick／TB 依序通知、換圖與套用本輪已保存的 Mods／NF；撤回則通知修正。網站以保存事件 UUID 去重及伺服器生成內容，BP 保存與 IRC 結果獨立。網站更新需要 migration 0066；桌面更新以 bind 回應 `bpSync:true` 與 sync 請求 `bpSync:true` 協商能力，舊網站不收到新欄位，舊桌面不接收自動計畫。

Main 僅讓固定 `[OCLR BP #數字]`、操作／圖池編號／隊名與官方譜面連結格式走 `relayNotice`，並核對當前房間 epoch、IRC 加入、裁判名單與帳號配對。通知沿用既有 chatText 的命令阻擋、UTF-8 長度與全連線節流。交給本機傳輸後以 `notified` 回報。

換圖／Mods 沿用原 MP 驗證、送前消耗 ID、共同操作阻擋及未知結果不重送。網站計畫只在上一筆成功後派送下一筆。有限 Mods 回覆比對使用 `Enabled ... / Disabled all mods, enabled/disabled FreeMod`；Mods 集合及 Freemod 必須一致，僅在 FreeMod 啟用時容許省略已請求的全域 NF（見下方 #118）。未知名稱、其他集合、其他房間或舊回覆不能確認。格式參考 [bancho.js 的 BanchoLobbyRegexes](https://github.com/ThePooN/bancho.js/blob/master/lib/Multiplayer/BanchoLobbyRegexes.js)。

合成驗證包含網站隔離 DB 的計畫順序／去重／失敗停步及撤回，桌面 relay 不重送，以及真實 IrcSession 加本機 TCP 模擬 IRC 的通知送線／注入／epoch 邊界。未操作真實房間；此切片不建立 start/abort 自動化，不代表完整 MVP 或三平台實機驗收完成。

## 2026-10-31：開房送出邊界與來源隔離（#2／#6／#40）

網站 make 也以 Main 的送線邊界回呼區分 failed／unknown；名稱、節流、既有在途操作或儲存檢查未通過，回報 failed／local_rejected，不能因另一筆開房處於 awaiting／blocked 就冒稱本筆結果不明。相同 command ID 仍先消耗、不重試；拒絕另一筆請求不覆寫原在途請求的關聯。

## 2026-11-04：BP 通知等待與 NF FreeMod 回覆（#118）

尚未送出的合法 BP 通知會等待同一房間的裁判資格與 IRC 節流。等待期間持續核對帳號配對、房間與 epoch。停止、切房或登入世代變更會放棄原通知。已嘗試寫線的未知結果不重送，等候逾時回報 `room_checks`。

主辦提供 `!mp mods NF Freemod` 的 BanchoBot 回覆為 `Disabled all mods, enabled FreeMod`。桌面與網站 #784 同步容許 FreeMod 啟用時僅省略已請求的全域 NF，其餘 Mods（包括速度 Mods）仍逐項核對。此確認只證明房間設定，不證明玩家個人已選 NF，也不放寬開賽或正式成績審核。詳細合成驗證與限制見 [#118 驗證](bp-relay-reliability-2026-11-04.md)。

Main 提供固定來源的內部 createWebsiteRoom，relay 與候選 FixtureCreation 共用；既有 renderer createRoom 仍固定 manual，不能靠輸入 source 變更來源。網站操作僅記憶體保存，最小 room-creation.sqlite 防重送資料仍在送線前保存。操作記錄初始化失敗會同步鎖定開房，不能留下可再次提交的假狀態。

可信且匹配本次房名的開房回覆在產生第一則房間訊息前觸發 Main 隱私事件；即使停止 relay／清除網站操作上下文，仍排除該房間 IRC-only 日誌。relay 以原 requestId、IRC generation 與來源核對 Main 的完成事件，JOIN 與 listrefs 通過後才轉換投影房號。其他來源、舊世代與另一筆開房不能被誤綁。這不新增完整 context 的生產入口。

網站 make 嘗試送出前亦將本次 IRC 登入的 BanchoBot 私訊列為不保存：逾時或重複的開房回覆會成為一般 Bot 私訊，仍可能包含場次房名，不能因此落盤。排除比對使用 IRC 名稱正規化，大小寫差異不能繞過；其他一般聊天保存不受影響。候選 FixtureCreation 同樣只在送線邊界建立 pending，送前儲存拒絕為 failed，已嘗試傳送才可能 unknown。

換圖確認只解析回覆的實際第一個地圖連結，URL 必須是精確 osu! 譜面路徑；不同地圖的曲名附上目標連結、網址前綴／後綴或其他主機不能確認。現有兩種回覆格式與 Operations 共用此檢查。

合成驗證：179 項核心測試、型別檢查及完整既有 Electron smoke 通過；追加 relay-creation-smoke 使用真實 Main／preload、模擬 HTTP／IRC 與隔離 profile，驗證去重、sent 回執、停止後晚到開房、settings／listrefs、操作記錄不落盤，以及可保存平台的日誌排除與一般日誌正向對照。Linux 仍只驗證 memory_only，不將其算成原生 provider 驗收。真實服務、逐場歷史重新驗權及三平台實機條件仍待完成。

## 自動帳號核對（2026-11-01）

依使用者要求取代人工核對。Main 只在 IRC 已收到成功登入、OCLR 已有授權 subject 時自動比對名稱；沿用 `normalize`，大小寫不敏感、每個空格與底線等價，不折疊多個空格、不移除其他符號或做 Unicode 相似字轉換。相符顯示「帳號名稱相符・已自動核對」並可由使用者連接網站 IRC；未登入／不符仍阻擋。移除配對 checkbox、人工確認 token／reviewed 與 preload／Main 確認 IPC；renderer 不能改寫配對。候選 context 檢查器同步移除 identityReviewed，仍要求有效 session、相同 subject ID 與成功 IRC 登入名稱相符；這不代表候選 context 已接入正式 HTTP／IPC。

原始名稱、IRC／OCLR 登入世代或 OCLR subject ID 任一變更，Main 都停止舊 relay。即使新登入同名而自動配對，延遲 bind／sync 仍不能附著新 session，也不自動重啟投影或重送指令。房間／裁判檢查及其他房內操作確認不變。這是兩個成功登入名稱的比對，不宣稱 IRC 穩定 UID 證明，沒有新增外部身分查詢或網站變更。

合成驗證：核心覆蓋空格／底線／大小寫、未登入、不符／近似名稱、世代及 subject 變更、晚到 bind／sync 不送出；Electron 使用實際 Main／preload／renderer 及本機 IRC，驗證無人工 checkbox／確認 bridge、重新登入自動比對及網站開房流程。真實 OAuth／Bancho、改名服務行為與跨平台實機驗收仍分開追蹤，不能由合成結果宣稱完成 #13。

本機驗證：Node.js 24.22.2 型別檢查、196 項核心／契約測試與完整 11 組 Electron synthetic smoke 通過（含 900×640、relay 開房與逐人邀請）。本輪未操作真實 OAuth／Bancho，也未更新既有 Release 下載包。


## 網頁重新加入房間（2026-11-01）

房間資訊旁的「重新加入房間」使用 `oclr-irc://join?room=<正整數 MP ID>`。Main 只接受完整固定格式及安全整數，拒絕額外參數、帳密、主機、控制字元與指令。這是一般 IRC 房間導覽，與帶入本人場次的 connect 入口分開：不登入 OCLR、不切換授權場次、不啟用 relay，也不送出 make／start／其他房內變更。

已有 IRC 登入時，沿用一般 join 的節流、分頁上限、離開中拒絕與房間核對。已加入或正在加入的房間只選取原分頁；新房間等待真實 JOIN 觀測後才顯示已加入。未登入時請求留記憶體最多十分鐘，顯示帳號畫面，成功登入後加入。登出、休眠、取消、登入世代改變會清除待處理請求；失敗不自動重試，只接受使用者再點連結或重試。關閉提示不會退出已開始加入的房間。網站導入的房間在加入前即排除 IRC-only 日誌。

冷啟動 argv、open-url、second-instance 共用此 Main 路徑。需更新兩端與安裝新版桌面程式；瀏覽器仍可能要求允許開啟本機 App。合成測試涵蓋解析、延後登入、去重、取消、世代隔離、失敗與真實 Main/preload/renderer 的本機 IRC；不代表真實 Bancho 或三平台 OS 協定提示驗收。

v0.8.1 發布準備（2026-11-01）：依使用者要求將上述自動帳號核對納入新版本，同步把資料更新與重試入口改為共用 HeroUI refresh 圖示，具本地化 Tooltip／aria-label 及忙碌停用；更新／查詢的目標、權限與不重送規則不變。此段不預告 CI 或公開發布已成功，實際成品以對應 Release run 為準。

本輪本機驗證：Node.js 24.22.2 typecheck、200 項核心／契約測試、完整 12 組 Electron synthetic smoke 通過；包含 refresh 圖示／無障礙名稱、Tooltip 鍵盤提示、實際面板更新、日誌讀取及 900×640。版本／tag validator 已以 v0.8.1 驗證一致；未操作真實 OAuth／Bancho，公開發布須以實際 Release run 為準。

### 完局比分播報

新版網站可在 bind 回覆中宣告 `scoreNotices: true`。支援比分播報的桌面端才會在 sync 帶上同名欄位，並沿用已驗證的比賽房間和裁判權限發送固定格式的 `[OCLR SCORE #…]` 聊天訊息。播報包含暫記比分及下一步 Ban／Pick 隊伍，適用於裁判確認或網站 MP 自動記分的結果。已送出的播報使用 `notified` 回報，傳送結果不明時不重送。

網站與桌面端也可以在 bind／sync 協商 `namedScoreNotices: true`，比分欄會顯示 `隊名 1 - 0 隊名`。舊版連線依然會收到 `RED 1 - 0 BLUE`。

## 完賽後從網站關房（2026-11-23）

網站工作臺只在暫記賽程完成後提供 `!mp close`，後端於排隊及派送時重新核對完成狀態和依賴版本。桌面僅接收已授權、綁定同房間的精確 `!mp close`；保留房間／epoch、裁判資格、設定與操作互斥檢查，開賽倒數或譜面仍在進行時拒絕關房。

這不新增桌面手動結構化快捷工具。離開分頁仍是 PART。socket 寫入不當作關房成功，缺乏可核對的回覆時保持 unknown，不自動重送。本次驗證使用合成 loopback，尚未操作真實房間。

送出前若房間仍在節流或等待手動查詢的設定回覆，中繼會在原房間等待最多 21 秒。離房、換帳號或停止連接會使等待失效。收到關房或中止的 BanchoBot 回覆時，中繼保留該行作為回執證據，直到下一次同步。網站另以該房號的官方 MP 連結核對關房結果，離開 IRC 後也能繼續查詢。短暫網路錯誤或 HTTP 502／503／504 會在 500 毫秒後重試一次相同序號的同步請求。這些重試只讀取房間或同步網站，已嘗試寫入 IRC 的指令維持單次派送。

網頁送出 `!mp make` 時，桌面端會用同一 IRC 帳號上次建立房間的房號查詢 osu! MP 記錄。查詢最多等待六秒。可信的解散事件可確認舊房關閉，即使紀錄還留有未結束的小局。收到同一房間 BanchoBot 的 `The match was disbanded` 也可確認關閉。若以結束時間判定，MP 須同時顯示沒有進行中的小局。查詢失敗或不一致時，首次指令停在送出前，網站可讓裁判確認強制開新房。裁判確認後，桌面重新核對同一帳號、場次、舊房和開房請求；若確認舊房仍開放便停止。已送出的開房指令結果不明、本機儲存異常或仍有開房請求在等待時，仍須先核對既有記錄。
