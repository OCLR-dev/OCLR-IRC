# 手動房內 MP 快捷操作

2026-10-29：增加換圖、Mods、立即開始與中止比賽。這是使用者要求的手動 IRC 操作，不使用 OCLR panel 的命令預覽或將其視為正式 context 授權。

## 使用方式

1. 加入比賽房間，使用聊天標頭的齒輪「讀取設定」與人員名單「裁判名單」圖示取得完整設定和本人裁判資格；滑鼠移入或鍵盤聚焦顯示操作提示。查詢中保留兩個圖案及既有等待狀態，暫停接受重複查詢。
2. 展開右側「房內快捷操作」，選擇操作。換圖輸入 beatmap ID（不是圖組 ID）；Mods 多選，全部不選表示 None。
3. 按「預覽指令」，核對 `#mp_…` 目標與完整命令，勾選確認後送出。
4. 送出只代表已嘗試寫入連線，畫面不宣稱操作成功。核對 BanchoBot 回覆，再讀取設定與裁判名單；若結果不明，不要直接重複執行。

| 操作 | 命令與影響 |
| --- | --- |
| 換圖 | `!mp map <beatmapId>`；不指定或切換遊戲模式 |
| Mods | `!mp mods …`；取代目前全域 Mods。可選 NF、EZ、HD、HR、DT、HT、NC、FL、SD、PF、Freemod，或全部清除為 None |
| 開始 | `!mp start`；立即開始，沒有倒數。人工核對出賽玩家、隊伍、地圖、個人 Mods 與直播準備 |
| 中止 | `!mp abort`；中止進行中的比賽，不是取消倒數，也不關閉房間 |

語法依據：[osu! 官方 Tournament management commands](https://osu.ppy.sh/wiki/en/osu!_tournament_client/osu!tourney/Tournament_management_commands)。

## 執行邊界

- Main 僅接受四種結構化 intent；驗證正整數 safe beatmap ID、固定 Mods 清單、去重及互斥組合（EZ／HR、DT／HT／NC、NF／SD／PF）。renderer 不能指定原始 IRC 命令或目標 channel。
- Main 重新核對目前選取的 match room、epoch、在線及 joined 狀態、History 相符、完整且未滿 10 秒的 settings、本次房間連線成功查到本人的 listrefs（離房／斷線失效，不按時間或操作重查），並共用既有節流。
- 非 abort 操作阻擋已觀測到 playing 的房間；start 阻擋空房。settings 不能完整證明即時遊戲階段，因此未知狀態仍需裁判人工核對，不宣稱自動檢查出賽名單或比賽政策。
- Main 一次只保留一個預覽，綁定房間物件、完整房間快照、隨機 token 和 10 秒單調時鐘期限。執行仍受 settings 較早的到期限制。
- 每次執行嘗試先消耗 token，再驗證與寫入；雙擊、舊 token、錯誤 epoch、未確認、狀態改變或斷線都不能重用。同時建立新預覽會取代舊預覽；切換房間或斷線清除預覽。
- 改變房間設定的操作會將 settings 標為 stale，需手動讀取才更新快照。倒數、取消倒數、邀請與新增裁判沿用仍有效的 settings。沒有離線佇列、重連重送、timer 重試或自動重放。
- 命令在既有記憶體聊天中標記「未確認送達」，原始 BanchoBot 回覆照常呈現。尚無操作 ID／可靠回覆關聯，不做成功 ACK 推斷。程式重啟不還原手動意圖；完整持久化操作日誌仍屬 LOG-01 待辦。
- OCLR 原生面板仍只預覽／複製，不開放由 panel 執行。正式 context、allowedIntents、出賽陣容、圖池與直播政策 gate 保留在後續整合工作。

## 驗證範圍

核心測試覆蓋參數注入、互斥 Mods、四種實際 wire 命令、預覽不送出、明確確認、一次性 token、修改的快照、錯誤 epoch、切換、重連不重送、過期、權限、空房、playing 與寫入失敗。

Electron 測試透過真實 Main／sandboxed preload／renderer 和本機模擬 IRC，操作四種表單、確認核取方塊及取消；檢查固定目標、單次送出、失效 gate、偽造 IPC，以及 900×640 下聊天輸入區保持可見。

尚需真實 Bancho mutation 樣本、操作結果對應與 Windows／Linux／macOS 實機驗收。未使用真實帳號或對真實房間送出變更，本增量不代表 M1／M2 完成。

本機驗證結果：`npm run typecheck`、53 項核心測試，以及包含聊天／憑證／OCLR／背景執行／MP 操作的完整 `npm run test:ui` 均通過。已檢視 900×640 確認畫面（`artifacts/mp-confirm-synthetic.png`）。合成介面證據見 [mp-smoke.json](evidence/mp-smoke.json)。初次測試發現觀測瞬間 stale 狀態及 renderer 更新時序的等待不穩定，測試改為可持續觀測的失效事件及等待明確按鈕狀態後，完整回歸通過。

### 聊天與操作狀態（2026-10-30）

一般聊天在本機連線接受寫入後顯示「已送出」。透過聊天輸入、快捷操作或網站轉送送出 MP 指令時，原指令列先顯示「執行結果待核對」。以下指令在 15 秒內收到同一房間、同一次連線的 BanchoBot 回覆，且能唯一配對時，原指令列會更新為「執行結果已核對」。

- `!mp set` 核對指定的隊伍模式、計分方式與房間容量。
- `!mp addref` 與以暱稱送出的 `!mp invite` 核對回覆中的暱稱。邀請送出後，玩家是否進房以房間名單為準。
- `!mp map` 核對回覆中官方網址的譜面 ID。這類回覆只提供譜面的證據。
- `!mp mods` 核對 Mods 組合與 FreeMod 狀態，比對 `Hidden`、`DoubleTime`、`HardRock` 等名稱與指令中的縮寫。
- `!mp timer` 與附秒數的 `!mp start` 核對各自的倒數時間。分鐘和秒鐘加總後比對。若 BanchoBot 先取消舊倒數，程式會繼續等待相符的倒數回覆。
- 不附秒數的 `!mp start` 等待實際開賽回覆，`!mp abort` 等待比賽中止回覆。

逾時、重連或無法唯一配對時，指令列保留待核對。BanchoBot 的原始回覆會照常顯示。

### 逐操作觀測需求

真實 settings 可省略 Active mods。明確換圖不要求舊地圖／Mods；明確設定 Mods 要求目前地圖，但不要求已知舊 Mods。兩者仍要求 Main 保存的房名、模式、玩家數及完整槽位觀測，並核對 generation、epoch、十秒有效期及裁判名單；Playing 繼續阻擋。桌面快捷 Start／abort 仍沿用完整觀測要求。送出新的 Mods 不會直接改寫觀測值；必須從後續回覆核對，缺省不推定 None。

### 開賽狀態與剩餘時間（#11，2026-10-30）

收到同一已加入房間的 BanchoBot `The match has started!` 才顯示「進行中 · In progress」。手動重新查詢會更新玩家槽位，並保留已確認比賽階段。結束或中止回覆切回未進行，斷線或離房使觀測失效。

Main 從固定官方 `https://osu.ppy.sh/osu/{beatmapId}` 讀取公開譜面（無憑證、8 秒期限、2 MB 上限、拒絕 redirect），驗證 BeatmapID，按最後物件結束時間估算 osu!standard 譜面時長，涵蓋 slider repeats／SV 與 spinner；其他 ruleset 保持未知。資料只用於顯示，不參與操作授權。晚到資料核對房間 epoch／連線 generation／目前地圖。官方格式參考：https://osu.ppy.sh/wiki/en/Client/File_formats/osu_(file_format)。

剩餘時間自 Bancho 開賽確認起估算，依已知 DT／NC（1.5x）、HT（0.75x）調整，包含載入與傳輸誤差，不等於音檔長度。Mods／時長未知時顯示已進行時間與「剩餘未知」；歸零不宣告賽事完成。玩家槽位的完整性獨立於缺少 Mods 行，仍顯示其新鮮度。測試圖 75 的官方公開 v3 譜面計算結果為 143869 ms；這不是已完成真實 start 的證據。

### 計時與開賽倒數（#11）

新增 `timer`（1–600 秒）、`start` 可選延遲（1–600 秒）與 `aborttimer` 結構化 intent。共用既有一次性預覽、人工確認、全連線節流與 Main 目標／裁判檢查；一般 timer／取消倒數只要求已核對的房名、模式、玩家／槽位，不依賴地圖或 Mods，延遲 start 維持完整開賽要求及非空玩家檢查。

一般計時與開賽倒數各自記錄可信同房 BanchoBot 的觀測時間與估算截止時間。沒有回覆不推定開始；歸零顯示等待伺服器確認，只有開賽回覆才能轉 playing。送出 aborttimer 將現有計時觀測轉 unknown，兩種取消回覆各自確認，不互相冒充。倒數中及取消結果不明時阻擋換圖、Mods、再次 start 與相應 relay 變更；外部變更仍作廢預覽。斷線／休眠清除觀測，不重送計時指令。

狀態卡會直接使用同房 BanchoBot 的換圖與 Mods 回覆。切換到不同譜面時等候新的 Mods 回覆，並按已核對的譜面 ID 讀取時長。收到實際開賽時記下當局的譜面和 Mods，按倍速估算剩餘時間。已取消或結束的一般計時在新開賽倒數或開打時清除。這些更新不會刷新操作授權所需的 settings 快照。

網站 relay 發出的 BP 和 SCORE 公告會標示目前階段或下一步，本機裁判自己從聊天送出的同格式公告也適用。選圖公告的譜面 ID 和 BanchoBot 已核對的譜面相符時，曲名前會顯示圖池編號，例如 DT4。實際 Mods 仍以 BanchoBot 回覆為準。

網站送出的 `!mp start` 依同房 IRC 連線和裁判名單核對，與桌面圖池計畫分開。BanchoBot 確認結束時會清除上一局的 Playing 判定；玩家進出後須重新核對才可判定空房。網站開賽不會因此觸發 `!mp settings`。

回覆格式參考 [bancho.js 上游解析](https://github.com/ThePooN/bancho.js/blob/master/lib/Multiplayer/BanchoLobbyRegexes.js)，指令語義依 [osu! 官方管理指令](https://osu.ppy.sh/wiki/en/osu!_tournament_client/osu!tourney/Tournament_management_commands)。合成測試與真實回覆證據分開記錄；完整操作日誌／恢復與 OCLR context 尚依賴 #6、#7、#14，不宣稱 #11 全部驗收完成。

## 2026-10-31：relay Mods 檢查

網站 relay 現與手動操作共用重複與互斥 Mods 檢查（EZ／HR、DT／HT／NC、NF／SD／PF）。各入口保留自己的名稱白名單；無效組合在 Main 建立操作或寫線前拒絕。網站收到 failed 回執，相同 command ID 不會重試。

## 直接文字指令（2026-11-04，#115）

使用者明確要求 composer 可輸入 `!mp map 3645174 0` 等文字指令，取代原先僅一般聊天的限制。Main 將每行固定為當前對話的 PRIVMSG body，不解析為任意原始 IRC frame。支援 Enter 送出、Shift+Enter 換行及最多 10 行批次；每行 UTF-8 wire 上限 510 bytes，共用全連線節流。整批先驗證，無效後續行不會造成前半批先送出。

單次批次在 Main 互斥；每行重新檢查原房間／epoch／登入世代與選中對話，切房或斷線即停止。未發出部分保留在原對話草稿；已嘗試但傳輸失敗的行顯示傳送結果待核對，不自動重送。文字指令不從 socket write 推定 Bancho 已執行，普通聊天顯示已送出。輸入 MP 文字會取消既有預覽／自動計畫並使舊設定失效，避免快捷工具使用舊快照；快捷工具及專用開房流程維持各自邊界。


## 2026-11-08 按需房間同步（#123）

取代 #116 的七秒循環讀取：加入／重連只安排一次同步；可信房間變更合併為一次 settings 查詢。閒置、快照到期、正常回覆與查詢逾時不再啟動下一輪；切到其他對話不發送背景排程，離房／斷線清理。手動讀取、網站 relay 操作前核對共用既有查詢佇列，已在途的同類讀取不重複排隊。

桌面操作預覽前按需讀取過期設定及裁判名單，等待有上限，隨後仍由原有 Main 預覽／送出檢查驗證完整性、十秒快照、裁判資格與 epoch。資料不完整／逾時仍不可當成成功，未知變更指令不重送。網站閒置輪詢只投影訊息；settings 查詢責任在桌面，網站對應追蹤 OCLR-dev/OCLR-website#1026。

合成測試比較：在原測試 130 ms 週期下，原本閒置會累積至少三次 settings；現在加入一次後經多個週期仍維持一次，十個可信事件合併成一次額外查詢，回覆沒有週期尾隨。另覆蓋按需查詢共享、逾時停止、切房、離線及既有重連／操作測試。真實 Bancho、正式部署及版本發布另行驗收。

本次驗證使用 Node 24.22.2：`npm run typecheck`、244 項核心測試（46.96 秒）、完整 `npm run test:ui`（含 build）及 `npm audit --omit=dev` 通過，執行依賴 0 項漏洞。煙霧測試將舊「未查詢時預覽必須停用／操作後永遠 unknown」斷言改為按需預覽只讀與操作後一次同步；房間計畫移除重複的預覽停用斷言，原有確認／執行邊界仍有覆蓋。查詢按鈕測試等待實際送出，不以舊畫面已顯示 History 判定新查詢完成。

2026-11-09（#131）：每次加入／重連比賽房間自動 listrefs 一次。手動、網站 relay、選圖／房間計畫與按需預覽只補 settings；不因操作或 60 秒經過清除已核對的裁判狀態。查詢失敗不自動循環，手動重讀仍保留。

## 手動玩家操作

- 邀請接受玩家名稱或 `#UID`，例如 `#123456`。純數字名稱按名稱處理；名稱中的空格由 Main 轉成底線。預覽顯示目前房間、目標與實際指令，按「確認邀請」送出。
- 移位、換隊和移出從已核對的房內玩家選擇目標，預覽後勾選核對並確認。Main 核對房間、裁判資格及一次性預覽，並拒絕邀請已在房內的玩家。
- 送出後等待房間或伺服器證據核對結果。未知結果保留待核對，不會自動重送。

2026-11-16 移除手動陣容核對和批次移位／換隊計畫。玩家分頁顯示 OCLR 場次名單和房內槽位，單筆移位與換隊使用手動玩家操作。
