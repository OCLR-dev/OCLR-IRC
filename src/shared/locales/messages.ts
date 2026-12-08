// Application-authored text only. Interpolation values and external content remain literal.
export const messages: Record<string, { 'zh-Hans': string; en: string }> = {
  "匯出 {{v0}} 日誌": {"zh-Hans":"导出 {{v0}} 日志","en":"Export history for {{v0}}"},
  "匯出本帳號日誌": {"zh-Hans":"导出本帐号日志","en":"Export account history"},
  "共 {{v0}} 則": {"zh-Hans":"共 {{v0}} 条","en":"{{v0}} entries"},
  "全部記錄": {"zh-Hans":"全部记录","en":"All entries"},
  "點擊上方「讀取歷史」載入本帳號已保存的加密聊天記錄。": {"zh-Hans":"点击上方「读取历史」加载本帐号已保存的加密聊天记录。","en":"Click \"Read history\" above to load saved encrypted chat logs for this account."},
  "目前範圍沒有聊天記錄。": {"zh-Hans":"当前范围没有聊天记录。","en":"No chat logs in this scope."},
  "目前沒有房內操作記錄。": {"zh-Hans":"当前没有房内操作记录。","en":"No room operation records yet."},
  "資訊": {"zh-Hans":"信息","en":"Info"},
  "從上方加入既有房間或建立新的比賽房間。": {"zh-Hans":"从上方加入已有房间或新建比赛房间。","en":"Join an existing room or create a new match room above."},
  "從指派場次中選擇一場對局，檢視房間設定、名單、圖池與指令預覽。": {"zh-Hans":"从指派场次中选择一场对局，查看房间设置、名单、图池与指令预览。","en":"Select an assigned match to view room settings, rosters, mappool, and command previews."},
  "IRC 連線方式": {"zh-Hans":"IRC 连接方式","en":"IRC connection"},
  "本機 WebSocket": {"zh-Hans":"本机 WebSocket","en":"Local WebSocket"},
  "OCLR 伺服器 HTTPS": {"zh-Hans":"OCLR 服务器 HTTPS","en":"OCLR server HTTPS"},
  "應用程式更新": {"zh-Hans": "应用程序更新", "en": "App updates"},
  "檢查更新": {"zh-Hans": "检查更新", "en": "Check for updates"},
  "正在檢查更新…": {"zh-Hans": "正在检查更新…", "en": "Checking for updates…"},
  "目前已是最新版本。": {"zh-Hans": "当前已是最新版本。", "en": "You're up to date."},
  "已有新版本 {{v0}}。": {"zh-Hans": "已有新版本 {{v0}}。", "en": "Version {{v0}} is available."},
  "下載更新": {"zh-Hans": "下载更新", "en": "Download update"},
  "重新下載更新": {"zh-Hans": "重新下载更新", "en": "Download update again"},
  "請使用 GitHub 下載頁的 Windows 安裝程式，即可在程式內更新。": {"zh-Hans": "请使用 GitHub 下载页面的 Windows 安装程序，即可在应用内更新。", "en": "Use the Windows installer from GitHub to enable in-app updates."},
  "正在下載更新（{{v0}}%）…": {"zh-Hans": "正在下载更新（{{v0}}%）…", "en": "Downloading update ({{v0}}%)…"},
  "版本 {{v0}} 已下載。": {"zh-Hans": "版本 {{v0}} 已下载。", "en": "Version {{v0}} has been downloaded."},
  "更新已就緒": {"zh-Hans": "更新已就绪", "en": "Update ready"},
  "新版會在背景下載，並在你選擇重新啟動後安裝。": {"zh-Hans": "新版本会在后台下载，并在你选择重启后安装。", "en": "Updates download in the background and install when you choose to restart."},
  "重新啟動並安裝": {"zh-Hans": "重新启动并安装", "en": "Restart and install"},
  "正在重新啟動並安裝…": {"zh-Hans": "正在重新启动并安装…", "en": "Restarting to install the update…"},
  "GitHub 下載頁": {"zh-Hans": "GitHub 下载页", "en": "GitHub downloads"},
  "更新未完成，請重試或前往 GitHub 下載。": {"zh-Hans": "更新未完成，请重试或前往 GitHub 下载。", "en": "The update couldn't complete. Try again or download it from GitHub."},
  "網路": {"zh-Hans": "网络", "en": "Network"},
  "網路代理": {"zh-Hans": "网络代理", "en": "Network proxy"},
  "連線方式": {"zh-Hans": "连接方式", "en": "Connection method"},
  "直連": {"zh-Hans": "直连", "en": "Direct connection"},
  "跟隨系統代理": {"zh-Hans": "跟随系统代理", "en": "Use system proxy"},
  "代理主機": {"zh-Hans": "代理主机", "en": "Proxy host"},
  "儲存代理設定": {"zh-Hans": "保存代理设置", "en": "Save proxy settings"},
  "代理設定已儲存。": {"zh-Hans": "代理设置已保存。", "en": "Proxy settings saved."},
  "套用於新的 IRC 連線、OCLR API 和 osu! 資料請求。": {"zh-Hans": "应用于新的 IRC 连接、OCLR API 和 osu! 数据请求。", "en": "Applies to new IRC connections, OCLR API requests, and osu! data requests."},
  "請輸入有效的代理主機和連接埠（1–65535）。": {"zh-Hans": "请输入有效的代理主机和端口（1–65535）。", "en": "Enter a valid proxy host and port (1–65535)."},
  "無法透過代理連線。請檢查代理設定。": {"zh-Hans": "无法通过代理连接。请检查代理设置。", "en": "Could not connect through the proxy. Check your proxy settings."},
  "房間正在自動核對上一筆操作，請稍候。": {"zh-Hans": "房间正在自动核对上一笔操作，请稍候。", "en": "The previous room operation is being checked automatically. Please wait."},
  "草稿過長，請分批傳送。": {"zh-Hans": "草稿过长，请分批发送。", "en": "The draft is too long. Send it in smaller batches."},
  "訊息不能包含控制字元。": {"zh-Hans": "消息不能包含控制字符。", "en": "Messages cannot contain control characters."},
  "每次最多傳送 10 行訊息。": {"zh-Hans": "每次最多发送 10 行消息。", "en": "Send up to 10 lines at a time."},
  "單行訊息過長，請縮短後再送出。": {"zh-Hans": "单行消息过长，请缩短后再发送。", "en": "A message line is too long. Shorten it before sending."},
  "訊息正在傳送中，請稍候。": {"zh-Hans": "消息正在发送中，请稍候。", "en": "Messages are being sent. Please wait."},
  "傳送已停止，尚未傳送的內容保留在草稿。": {"zh-Hans": "发送已停止，未发送的内容保留在草稿中。", "en": "Sending stopped. Unsent messages remain in the draft."},
  "傳送等待逾時，尚未傳送的內容保留在草稿。": {"zh-Hans": "发送等待超时，未发送的内容保留在草稿中。", "en": "Sending timed out. Unsent messages remain in the draft."},
  "傳送結果待核對": {"zh-Hans": "发送结果待核对", "en": "Send outcome unconfirmed"},
  "Enter 傳送 · Shift+Enter 換行": {"zh-Hans": "Enter 发送 · Shift+Enter 换行", "en": "Enter to send · Shift+Enter for a new line"},
  "傳送快捷鍵": {"zh-Hans": "发送快捷键", "en": "Send shortcut"},
  "摺疊 BanchoBot 查詢回覆": {"zh-Hans": "折叠 BanchoBot 查询回复", "en": "Collapse BanchoBot query replies"},
  "{{v0}} 傳送 · Enter 換行": {"zh-Hans": "{{v0}} 发送 · Enter 换行", "en": "{{v0}} to send · Enter for a new line"},
  "!mp {{v0}} 回覆 · {{v1}} 則": {"zh-Hans": "!mp {{v0}} 回复 · {{v1}} 条", "en": "!mp {{v0}} replies · {{v1}}"},
  "記錄中心": {"zh-Hans": "记录中心", "en": "Records"},
  "記錄分類": {"zh-Hans": "记录分类", "en": "Record categories"},
  "聊天日誌": {"zh-Hans": "聊天日志", "en": "Chat logs"},
  "聊天字號": {"zh-Hans": "聊天字号", "en": "Chat font size"},
  "聊天字型": {"zh-Hans": "聊天字体", "en": "Chat font"},
  "聊天時間戳": {"zh-Hans": "聊天时间戳", "en": "Chat timestamps"},
  "隱藏時間戳": {"zh-Hans": "隐藏时间戳", "en": "Hide timestamps"},
  "時分（HH:mm）": {"zh-Hans": "时分（HH:mm）", "en": "HH:mm"},
  "時分秒（HH:mm:ss）": {"zh-Hans": "时分秒（HH:mm:ss）", "en": "HH:mm:ss"},
  "桌面通知": {"zh-Hans": "桌面通知", "en": "Desktop notifications"},
  "全員就緒": {"zh-Hans": "全员就绪", "en": "All players ready"},
  "比賽開始": {"zh-Hans": "比赛开始", "en": "Match started"},
  "譜面結束": {"zh-Hans": "谱面结束", "en": "Map finished"},
  "僅在背景時通知": {"zh-Hans": "仅在后台时通知", "en": "Notify only in the background"},
  "預設字型": {"zh-Hans": "默认字体", "en": "Default font"},
  "襯線字型": {"zh-Hans": "衬线字体", "en": "Serif"},
  "等寬字型": {"zh-Hans": "等宽字体", "en": "Monospace"},
  "裁判工作臺": {"zh-Hans": "裁判工作台", "en": "Referee workbench"},
  "IRC 聊天": {"zh-Hans": "IRC 聊天", "en": "IRC chat"},
  "開啟 IRC 聊天": {"zh-Hans": "打开 IRC 聊天", "en": "Open IRC chat"},
  "開啟 OCLR 執裁面板": {"zh-Hans": "打开 OCLR 执裁面板", "en": "Open OCLR referee panel"},
  "前往網站核對配置": {"zh-Hans": "前往网站核对配置", "en": "Recheck configuration on website"},
  "連線帳號": {"zh-Hans": "连接账号", "en": "Connected accounts"},
  "OCLR 網站": {"zh-Hans": "OCLR 网站", "en": "OCLR website"},
  "自動更新 OCLR 網站資料": {"zh-Hans": "自动更新 OCLR 网站数据", "en": "Automatically update OCLR website data"},
  "在背景更新場次與裁判面板；關閉後可手動重新整理。": {"zh-Hans": "在后台更新场次与执裁面板；关闭后可手动刷新。", "en": "Update fixtures and the referee panel in the background. Refresh manually when disabled."},
  "IRC 登入": {"zh-Hans": "IRC 登录", "en": "IRC login"},
  "啟動時恢復上次 IRC 登入": {"zh-Hans": "启动时恢复上次 IRC 登录", "en": "Restore the last IRC login on startup"},
  "使用系統安全儲存保存登入；手動登出後不會自動連線。": {"zh-Hans": "使用系统安全存储保存登录；手动登出后不会自动连接。", "en": "Save your login in secure system storage. Signing out prevents automatic connection."},
  "系統安全儲存不可用，無法啟用自動登入。": {"zh-Hans": "系统安全存储不可用，无法启用自动登录。", "en": "Secure system storage is unavailable. Automatic login cannot be enabled."},
  "系統安全儲存不可用，將使用手動登入。": {"zh-Hans": "系统安全存储不可用，将使用手动登录。", "en": "Secure system storage is unavailable. Sign in manually."},
  "設定已變更，請重試。": {"zh-Hans": "设置已变更，请重试。", "en": "Settings changed. Try again."},
  "無法停用登入恢復，請檢查本機檔案權限。": {"zh-Hans": "无法停用登录恢复，请检查本机文件权限。", "en": "Unable to disable login restoration. Check local file permissions."},
  "無法恢復上次 IRC 登入，請手動登入。": {"zh-Hans": "无法恢复上次 IRC 登录，请手动登录。", "en": "Unable to restore the last IRC login. Sign in manually."},
  "重新加入房間": {"zh-Hans": "重新加入房间", "en": "Rejoin room"},
  "帳號名稱相符・已自動核對": {"zh-Hans": "帐号名称相符・已自动核对", "en": "Account names match · Automatically checked"},
  "圖池": {"zh-Hans": "图池", "en": "Pool"},
  "場次來源": {"zh-Hans": "场次来源", "en": "Match source"},
  "同步場次資料": {"zh-Hans": "同步场次数据", "en": "Sync match data"},
  "選擇場次": {"zh-Hans": "选择场次", "en": "Select match"},
  "尚未選擇場次": {"zh-Hans": "尚未选择场次", "en": "No match selected"},
  "已同步": {"zh-Hans": "已同步", "en": "Synced"},
  "本輪圖池": {"zh-Hans": "本轮图池", "en": "Round pool"},
  "選擇 OCLR 場次以同步圖池與隊員。": {"zh-Hans": "选择 OCLR 场次以同步图池与队员。", "en": "Select an OCLR match to sync its pool and teams."},
  "本輪尚無圖池。": {"zh-Hans": "本轮尚无图池。", "en": "No pool for this round."},
  "複製換圖指令": {"zh-Hans": "复制换图指令", "en": "Copy map command"},
  "複製 Mods 指令": {"zh-Hans": "复制 Mods 指令", "en": "Copy Mods command"},
  "兩隊名單": {"zh-Hans": "两队名单", "en": "Team rosters"},
  "連接此房間以邀請隊員": {"zh-Hans": "连接此房间以邀请队员", "en": "Connect this room to invite players"},
  "尚無隊員名單。": {"zh-Hans": "尚无队员名单。", "en": "No roster available."},
  "已在房內": {"zh-Hans": "已在房内", "en": "In room"},
  "未到場": {"zh-Hans": "未到场", "en": "Not in room"},
  "到場狀態未知": {"zh-Hans": "到场状态未知", "en": "Attendance unknown"},
  "邀請 {{v0}}": {"zh-Hans": "邀请 {{v0}}", "en": "Invite {{v0}}"},
  "邀請": {"zh-Hans": "邀请", "en": "Invite"},
  "確認邀請": {"zh-Hans": "确认邀请", "en": "Confirm invite"},
  "前往操作記錄核對": {"zh-Hans": "前往操作记录核对", "en": "Review operation history"},
  "場次資料已失效，請重新同步。": {"zh-Hans": "场次数据已失效，请重新同步。", "en": "Match data changed or expired. Sync again."},
  "隊員資料有缺漏或重複，請在網站核對。": {"zh-Hans": "队员数据有缺漏或重复，请在网站核对。", "en": "Roster data is missing or duplicated. Review it on the website."},
  "此場次不能準備邀請。": {"zh-Hans": "此场次不能准备邀请。", "en": "Invitations are unavailable for this match."},
  "無效的玩家邀請。": {"zh-Hans": "无效的玩家邀请。", "en": "Invalid player invitation."},
  "網站連接請求": {"zh-Hans": "网站连接请求", "en": "Website connection request"},
  "場次已帶入，請啟用網站 IRC。": {"zh-Hans": "场次已带入，请启用网站 IRC。", "en": "Match selected. Enable website IRC."},
  "無法帶入場次，請確認授權與本人指派後重試。": {"zh-Hans": "无法带入场次，请确认授权与本人指派后重试。", "en": "Unable to select the match. Check authorization and your assignment, then retry."},
  "請在瀏覽器完成 OCLR 授權。": {"zh-Hans": "请在浏览器完成 OCLR 授权。", "en": "Complete OCLR authorization in your browser."},
  "正在讀取場次…": {"zh-Hans": "正在读取场次…", "en": "Loading match…"},
  "請登入 IRC，再繼續連接此場次。": {"zh-Hans": "请登录 IRC，再继续连接此场次。", "en": "Sign in to IRC, then continue connecting this match."},
  "繼續連接": {"zh-Hans": "继续连接", "en": "Continue connecting"},

  "已連接，尚未連結比賽房間": {"zh-Hans": "已连接，尚未关联比赛房间", "en": "Connected without a match room"},
  "加入最近建立的房間 #mp_{{v0}}": {"zh-Hans": "加入最近创建的房间 #mp_{{v0}}", "en": "Join last created room #mp_{{v0}}"},
  "連接網站 IRC": {"zh-Hans": "连接网站 IRC", "en": "Connect website IRC"},
  " · {{v0}} 勝": {
    "zh-Hans": " · {{v0}} 胜",
    "en": " · {{v0}} wins"
  },
  " · {{v0}} 重試": {
    "zh-Hans": " · {{v0}} 重试",
    "en": " · Retry at {{v0}}"
  },
  " · 待核對": {
    "zh-Hans": " · 待核对",
    "en": " · Needs review"
  },
  " · 更新授權中": {
    "zh-Hans": " · 更新授权中",
    "en": " · Refreshing authorization"
  },
  " · 第 {{v0}}/5 次重試": {
    "zh-Hans": " · 第 {{v0}}/5 次重试",
    "en": " · Retry {{v0}}/5"
  },
  " · 設定無效": {
    "zh-Hans": " · 设置无效",
    "en": " · Invalid settings"
  },
  " timer 計時 倒數": {
    "zh-Hans": " timer 计时 倒数",
    "en": "timer countdown"
  },
  "，確認玩家、地圖、Mods 與直播已準備完成": {
    "zh-Hans": "，确认玩家、地图、Mods 与直播已准备完成",
    "en": ", and confirmed players, beatmap, Mods and stream are ready"
  },
  "!mp password 〔隱藏〕": {
    "zh-Hans": "!mp password 〔隐藏〕",
    "en": "!mp password [hidden]"
  },
  "。": {
    "zh-Hans": "。",
    "en": "."
  },
  "· 最近 1,000 則": {
    "zh-Hans": "· 最近 1,000 则",
    "en": "· Latest 1,000 entries"
  },
  "{{v0}} · {{v1}} · {{v2}} · {{v3}} 人／隊": {
    "zh-Hans": "{{v0}} · {{v1}} · {{v2}} · {{v3}} 人／队",
    "en": "{{v0}} · {{v1}} · {{v2}} · {{v3}} players/team"
  },
  "{{v0}} 槽位": {
    "zh-Hans": "{{v0}} 槽位",
    "en": "{{v0}} slot"
  },
  "{{v0}} 隊伍": {
    "zh-Hans": "{{v0}} 队伍",
    "en": "{{v0}} team"
  },
  "〔含敏感資訊，已隱藏〕": {
    "zh-Hans": "〔含敏感资讯，已隐藏〕",
    "en": "[Sensitive information hidden]"
  },
  "#osu 或其他頻道": {
    "zh-Hans": "#osu 或其他频道",
    "en": "#osu or another channel"
  },
  "＋ 新建": {
    "zh-Hans": "＋ 新建",
    "en": "＋ New"
  },
  "abort 停止比賽": {
    "zh-Hans": "abort 停止比赛",
    "en": "abort stop match"
  },
  "aborttimer 停止計時": {
    "zh-Hans": "aborttimer 停止计时",
    "en": "aborttimer stop timer"
  },
  "BanchoBot 已確認建立房間 {{v0}}；權限與設定仍需查詢核對。": {
    "zh-Hans": "BanchoBot 已确认建立房间 {{v0}}；权限与设置仍需查询核对。",
    "en": "BanchoBot confirmed room {{v0}} was created. Query settings and permissions to verify them."
  },
  "BanchoBot 私訊僅供讀取": {
    "zh-Hans": "BanchoBot 私讯仅供读取",
    "en": "BanchoBot messages are read-only"
  },
  "BanchoBot 私訊僅供讀取。": {
    "zh-Hans": "BanchoBot 私讯仅供读取。",
    "en": "BanchoBot private messages are read-only."
  },
  "BP 圖池": {
    "zh-Hans": "BP 图池",
    "en": "Ban/pick pool"
  },
  "History 連結相符": {
    "zh-Hans": "History 连结相符",
    "en": "History link matches"
  },
  "invite move team kick 邀請 移位 分隊 移出 玩家": {
    "zh-Hans": "invite move team kick 邀请 移位 分队 移出 玩家",
    "en": "invite move team kick players"
  },
  "IRC 專用密碼": {
    "zh-Hans": "IRC 专用密码",
    "en": "IRC password"
  },
  "IRC 已連線": {
    "zh-Hans": "IRC 已连接",
    "en": "IRC connected"
  },
  "IRC 訊息": {
    "zh-Hans": "IRC 讯息",
    "en": "IRC messages"
  },
  "IRC 頻道": {
    "zh-Hans": "IRC 频道",
    "en": "IRC channel"
  },
  "IRC 頻道名稱": {
    "zh-Hans": "IRC 频道名称",
    "en": "IRC channel name"
  },
  "map beatmap 地圖": {
    "zh-Hans": "map beatmap 地图",
    "en": "map beatmap"
  },
  "Mods 未知": {
    "zh-Hans": "Mods 未知",
    "en": "Mods unknown"
  },
  "mods 模組 freemod": {
    "zh-Hans": "mods 模组 freemod",
    "en": "mods freemod"
  },
  "MP 編號": {
    "zh-Hans": "MP 编号",
    "en": "MP ID"
  },
  "MP 編號或比賽連結": {
    "zh-Hans": "MP 编号或比赛连结",
    "en": "MP ID or match link"
  },
  "name rename configure size password lock unlock host close 房名 規則 容量 密碼 鎖定 房主 關房": {
    "zh-Hans": "name rename configure size password lock unlock host close 房名 规则 容量 密码 锁定 房主 关房",
    "en": "name rename configure size password lock unlock host close"
  },
  "OCLR 回應未通過資料驗證，已停止使用此份資料。": {
    "zh-Hans": "OCLR 回应未通过资料验证，已停止使用此份资料。",
    "en": "OCLR response failed validation and will not be used."
  },
  "OCLR 回應超過安全大小限制，請由網站端調整。": {
    "zh-Hans": "OCLR 回应超过安全大小限制，请由网站端调整。",
    "en": "OCLR response exceeds the size limit. The website needs to reduce it."
  },
  "OCLR 場次": {
    "zh-Hans": "OCLR 场次",
    "en": "OCLR fixtures"
  },
  "OCLR 授權已撤銷，請重新登入。": {
    "zh-Hans": "OCLR 授权已撤销，请重新登入。",
    "en": "OCLR authorization was revoked. Log in again."
  },
  "OCLR 授權已逾時，請重新登入。": {
    "zh-Hans": "OCLR 授权已逾时，请重新登入。",
    "en": "OCLR authorization timed out. Log in again."
  },
  "OCLR 授權已過期，請重新登入。": {
    "zh-Hans": "OCLR 授权已过期，请重新登入。",
    "en": "OCLR authorization expired. Log in again."
  },
  "OCLR 授權缺少裁判面板讀取權限，請重新授權。": {
    "zh-Hans": "OCLR 授权缺少裁判面板读取权限，请重新授权。",
    "en": "OCLR authorization lacks referee-panel access. Authorize again."
  },
  "OCLR 操作未完成，請重新整理或重新授權。": {
    "zh-Hans": "OCLR 操作未完成，请重新整理或重新授权。",
    "en": "OCLR action did not complete. Refresh or authorize again."
  },
  "OCLR 操作未完成。": {
    "zh-Hans": "OCLR 操作未完成。",
    "en": "OCLR action did not complete."
  },
  "OCLR 有效桌面連線已達上限，請到網站撤銷舊連線。": {
    "zh-Hans": "OCLR 有效桌面连接已达上限，请到网站撤销旧连接。",
    "en": "The OCLR desktop session limit was reached. Revoke an old session on the website."
  },
  "OCLR 桌面 API 尚不可用或回應契約不相容，請等待網站端接入。": {
    "zh-Hans": "OCLR 桌面 API 尚不可用或回应契约不相容，请等待网站端接入。",
    "en": "The OCLR desktop API is unavailable or incompatible. Wait for website integration."
  },
  "OCLR 裁判資格已撤銷，已清除私人資料。": {
    "zh-Hans": "OCLR 裁判资格已撤销，已清除私人资料。",
    "en": "OCLR referee access was revoked. Private data was cleared."
  },
  "OCLR 裁判面板": {
    "zh-Hans": "OCLR 裁判面板",
    "en": "OCLR referee panel"
  },
  "OCLR 請求過於頻繁，請等待顯示的重試時間。": {
    "zh-Hans": "OCLR 请求过于频繁，请等待显示的重试时间。",
    "en": "Too many OCLR requests. Wait until the displayed retry time."
  },
  "OCLR 賽事裁判用 IRC 客戶端": {
    "zh-Hans": "OCLR 赛事裁判用 IRC 客户端",
    "en": "IRC client for OCLR tournament referees"
  },
  "osu! 使用者名稱": {
    "zh-Hans": "osu! 使用者名称",
    "en": "osu! username"
  },
  "pool profile freemod 圖池 槽位 連續 mods": {
    "zh-Hans": "pool profile freemod 图池 槽位 连续 mods",
    "en": "pool profile freemod entry sequence mods"
  },
  "start 開賽 倒數": {
    "zh-Hans": "start 开赛 倒数",
    "en": "start countdown"
  },
  "timer 計時 倒數": {
    "zh-Hans": "timer 计时 倒数",
    "en": "timer countdown"
  },
  "一般": {
    "zh-Hans": "一般",
    "en": "General"
  },
  "一般計時": {
    "zh-Hans": "一般计时",
    "en": "Timer"
  },
  "一般計時 ·": {
    "zh-Hans": "一般计时 ·",
    "en": "Timer ·"
  },
  "上次開房結果不明。請先核對 BanchoBot 訊息及既有房間，避免重複建立。": {
    "zh-Hans": "上次开房结果不明。请先核对 BanchoBot 讯息及既有房间，避免重复建立。",
    "en": "The previous room creation result is unknown. Check BanchoBot messages and existing rooms to avoid duplicates."
  },
  "不支援指令或換行": {
    "zh-Hans": "不支援指令或换行",
    "en": "Commands and line breaks are not supported"
  },
  "不支援此房內操作。": {
    "zh-Hans": "不支援此房内操作。",
    "en": "This room action is not supported."
  },
  "不支援此房間設定。": {
    "zh-Hans": "不支援此房间设置。",
    "en": "This room setting is not supported."
  },
  "不支援此逐步計畫。": {
    "zh-Hans": "不支援此逐步计划。",
    "en": "This step-by-step plan is not supported."
  },
  "中止比賽": {
    "zh-Hans": "中止比赛",
    "en": "Abort match"
  },
  "中立": {
    "zh-Hans": "中立",
    "en": "Neutral"
  },
  "主要導覽": {
    "zh-Hans": "主要导览",
    "en": "Main navigation"
  },
  "人工核對": {
    "zh-Hans": "人工核对",
    "en": "Manual review"
  },
  "介面語言": {
    "zh-Hans": "介面语言",
    "en": "Interface language"
  },
  "休眠暫停": {
    "zh-Hans": "休眠暂停",
    "en": "Suspended"
  },
  "伺服器": {
    "zh-Hans": "伺服器",
    "en": "Server"
  },
  "伺服器回覆無法安全讀取，已停止連線。": {
    "zh-Hans": "伺服器回复无法安全读取，已停止连接。",
    "en": "The server response could not be read safely. Connection stopped."
  },
  "伺服器已中斷連線，正在嘗試恢復。": {
    "zh-Hans": "伺服器已中断连接，正在尝试恢复。",
    "en": "The server disconnected. Attempting to reconnect."
  },
  "作業系統": {
    "zh-Hans": "作业系统",
    "en": "Operating system"
  },
  "你的 osu! 名稱": {
    "zh-Hans": "你的 osu! 名称",
    "en": "Your osu! username"
  },
  "使用已保存的帳號": {
    "zh-Hans": "使用已保存的帐号",
    "en": "Use saved account"
  },
  "使用系統安全儲存記住 IRC 登入": {
    "zh-Hans": "使用系统安全存储记住 IRC 登入",
    "en": "Remember IRC login using secure system storage"
  },
  "使用者名稱無法登入，請確認名稱後重試。": {
    "zh-Hans": "使用者名称无法登入，请确认名称后重试。",
    "en": "This username could not log in. Check it and try again."
  },
  "例如 123456": {
    "zh-Hans": "例如 123456",
    "en": "e.g. 123456"
  },
  "例如 OCLR: (Team A) vs (Team B)": {
    "zh-Hans": "例如 OCLR: (Team A) vs (Team B)",
    "en": "e.g. OCLR: (Team A) vs (Team B)"
  },
  "保存加密 IRC 日誌 · 7 天": {
    "zh-Hans": "保存加密 IRC 日志 · 7 天",
    "en": "Save encrypted IRC history · 7 days"
  },
  "保存圖池槽位": {
    "zh-Hans": "保存图池槽位",
    "en": "Save pool entry"
  },
  "保存失敗": {
    "zh-Hans": "保存失败",
    "en": "Save failed"
  },
  "保留連線，可從系統匣、Dock 或工作列重新開啟。": {
    "zh-Hans": "保留连接，可从系统托盘、Dock 或任务栏重新开启。",
    "en": "Keep connections active. Reopen from the tray, Dock or taskbar."
  },
  "個人 Mods 規則尚未確認。": {
    "zh-Hans": "个人 Mods 规则尚未确认。",
    "en": "Individual Mods rules have not been confirmed."
  },
  "停止並登出": {
    "zh-Hans": "停止并登出",
    "en": "Stop and log out"
  },
  "停止剩餘計畫": {
    "zh-Hans": "停止剩余计划",
    "en": "Stop remaining steps"
  },
  "停止失敗。": {
    "zh-Hans": "停止失败。",
    "en": "Could not stop the plan."
  },
  "停止後續步驟": {
    "zh-Hans": "停止后续步骤",
    "en": "Stop subsequent steps"
  },
  "停止投影": {
    "zh-Hans": "停止投影",
    "en": "Stop projection"
  },
  "傳送": {
    "zh-Hans": "传送",
    "en": "Send"
  },
  "傳送中…": {
    "zh-Hans": "传送中…",
    "en": "Sending…"
  },
  "傳送至 {{v0}}": {
    "zh-Hans": "传送至 {{v0}}",
    "en": "Send to {{v0}}"
  },
  "僅供查閱": {
    "zh-Hans": "仅供查阅",
    "en": "Read-only"
  },
  "僅能開啟不含登入資訊的 HTTP／HTTPS 連結。": {
    "zh-Hans": "仅能开启不含登入资讯的 HTTP／HTTPS 连结。",
    "en": "Only HTTP/HTTPS links without embedded credentials can be opened."
  },
  "僅記憶體": {
    "zh-Hans": "仅内存",
    "en": "Memory only"
  },
  "先 Ban：": {
    "zh-Hans": "先 Ban：",
    "en": "First ban: "
  },
  "先 Pick：": {
    "zh-Hans": "先 Pick：",
    "en": "First pick: "
  },
  "最多同時開啟 8 個對話，請先關閉一個分頁再開房。": {
    "zh-Hans": "最多同时开启 8 个对话，请先关闭一个分页再开房。",
    "en": "Up to 8 conversations can be open. Close a tab before creating a room."
  },
  "最多同時開啟 8 個對話；開房中會預留一個分頁，請先關閉不需要的分頁。": {
    "zh-Hans": "最多同时开启 8 个对话；开房中会预留一个分页，请先关闭不需要的分页。",
    "en": "Up to 8 conversations can be open, including a reserved tab during room creation. Close an unused tab first."
  },
  "最多同時開啟 8 個房間；開房中會預留一個分頁，請先離開不需要的分頁。": {
    "zh-Hans": "最多同时开启 8 个房间；开房中会预留一个分页，请先离开不需要的分页。",
    "en": "Up to 8 rooms can be open, including a reserved tab during room creation. Leave an unused room first."
  },
  "最近建立的房間：": {
    "zh-Hans": "最近建立的房间：",
    "en": "Recently created room: "
  },
  "切換地圖": {
    "zh-Hans": "切换地图",
    "en": "Change beatmap"
  },
  "切換執裁場次": {
    "zh-Hans": "切换执裁场次",
    "en": "Select referee fixture"
  },
  "切換至 {{v0}}": {
    "zh-Hans": "切换至 {{v0}}",
    "en": "Switch to {{v0}}"
  },
  "初始化 initialization 計畫 房名 規則": {
    "zh-Hans": "初始化 initialization 计划 房名 规则",
    "en": "initialization plan room name rules"
  },
  "初版僅提供讀取設定與裁判名單。": {
    "zh-Hans": "初版仅提供读取设置与裁判名单。",
    "en": "Only settings and referee-list queries are supported here."
  },
  "刪除 {{v0}} 的日誌？": {
    "zh-Hans": "删除 {{v0}} 的日志？",
    "en": "Delete history for {{v0}}?"
  },
  "刪除失敗": {
    "zh-Hans": "删除失败",
    "en": "Could not delete saved login"
  },
  "前往房間記錄": {
    "zh-Hans": "前往房间记录",
    "en": "Go to rooms"
  },
  "前往網站 MP 審核 ↗": {
    "zh-Hans": "前往网站 MP 审核 ↗",
    "en": "Review MP on website ↗"
  },
  "剩餘約 {{v0}}:{{v1}}": {
    "zh-Hans": "剩余约 {{v0}}:{{v1}}",
    "en": "About {{v0}}:{{v1}} remaining"
  },
  "加入": {
    "zh-Hans": "加入",
    "en": "Join"
  },
  "加入房間": {
    "zh-Hans": "加入房间",
    "en": "Join room"
  },
  "加入房間後即可聊天": {
    "zh-Hans": "加入房间后即可聊天",
    "en": "Join a room to chat"
  },
  "加入房間逾時，請手動重新加入。": {
    "zh-Hans": "加入房间逾时，请手动重新加入。",
    "en": "Joining the room timed out. Join again manually."
  },
  "加入直播裁判": {
    "zh-Hans": "加入直播裁判",
    "en": "Add stream referee"
  },
  "匯出 {{v0}} 日誌（最多 1,000 則）": {
    "zh-Hans": "导出 {{v0}} 日志（最多 1,000 则）",
    "en": "Export history for {{v0}} (up to 1,000 entries)"
  },
  "匯出所選範圍": {
    "zh-Hans": "导出所选范围",
    "en": "Export selected history"
  },
  "匯出本帳號日誌（最多 1,000 則）": {
    "zh-Hans": "导出本帐号日志（最多 1,000 则）",
    "en": "Export account history (up to 1,000 entries)"
  },
  "取得 IRC 專用密碼": {
    "zh-Hans": "取得 IRC 专用密码",
    "en": "Get your IRC password"
  },
  "取消": {
    "zh-Hans": "取消",
    "en": "Cancel"
  },
  "取消 OCLR 授權": {
    "zh-Hans": "取消 OCLR 授权",
    "en": "Cancel OCLR authorization"
  },
  "取消倒數": {
    "zh-Hans": "取消倒数",
    "en": "Cancel countdown"
  },
  "取消計畫預覽": {
    "zh-Hans": "取消计划预览",
    "en": "Cancel plan preview"
  },
  "取消連線": {
    "zh-Hans": "取消连接",
    "en": "Cancel connection"
  },
  "取消預覽": {
    "zh-Hans": "取消预览",
    "en": "Cancel preview"
  },
  "可運作場次": {
    "zh-Hans": "可运作场次",
    "en": "Available fixture"
  },
  "同步中": {
    "zh-Hans": "同步中",
    "en": "Syncing"
  },
  "名單包含重複 UID。": {
    "zh-Hans": "名单包含重复 UID。",
    "en": "The roster contains duplicate UIDs."
  },
  "回到最新訊息 ↓": {
    "zh-Hans": "回到最新讯息 ↓",
    "en": "Jump to latest ↓"
  },
  "圖池已更新，請重新選圖並核對 Mods。": {
    "zh-Hans": "图池已更新，请重新选图并核对 Mods。",
    "en": "The pool changed. Select the beatmap and review Mods again."
  },
  "圖池槽位名稱": {
    "zh-Hans": "图池槽位名称",
    "en": "Pool entry name"
  },
  "圖池槽位名稱或識別值有缺漏或重複。": {
    "zh-Hans": "图池槽位名称或识别值有缺漏或重复。",
    "en": "A pool entry name or ID is missing or duplicated."
  },
  "圖池版本已變更或此槽位不可用。": {
    "zh-Hans": "图池版本已变更或此槽位不可用。",
    "en": "The pool revision changed or this entry is unavailable."
  },
  "圖池版本已變更或超過 200 個槽位。": {
    "zh-Hans": "图池版本已变更或超过 200 个槽位。",
    "en": "The pool revision changed or contains more than 200 entries."
  },
  "圖池資料無效。": {
    "zh-Hans": "图池资料无效。",
    "en": "Invalid pool data."
  },
  "執行結果待核對": {
    "zh-Hans": "执行结果待核对",
    "en": "Execution needs confirmation"
  },
  "執行結果已核對": {
    "zh-Hans": "执行结果已核对",
    "en": "Execution confirmed"
  },
  "執行逐步計畫": {
    "zh-Hans": "执行逐步计划",
    "en": "Run step-by-step plan"
  },
  "執裁階段": {
    "zh-Hans": "执裁阶段",
    "en": "Referee phase"
  },
  "場次、權限或開房狀態已變更，請重新核對。": {
    "zh-Hans": "场次、权限或开房状态已变更，请重新核对。",
    "en": "Fixture, permissions or room creation state changed. Review again."
  },
  "場次列表已變更，請重新整理。": {
    "zh-Hans": "场次列表已变更，请重新整理。",
    "en": "The fixture list changed. Refresh it."
  },
  "場次或帳號已變更。": {
    "zh-Hans": "场次或帐号已变更。",
    "en": "The fixture or account changed."
  },
  "場次資料已變更，請重新核對房名。": {
    "zh-Hans": "场次资料已变更，请重新核对房名。",
    "en": "Fixture data changed. Review the room name again."
  },
  "場次資料已變更，請關閉並重新核對。": {
    "zh-Hans": "场次资料已变更，请关闭并重新核对。",
    "en": "Fixture data changed. Close this form and review it again."
  },
  "場次資料待更新，暫時無法開房。": {
    "zh-Hans": "场次资料待更新，暂时无法开房。",
    "en": "Waiting for updated fixture data. Room creation is unavailable."
  },
  "套用 Mods": {
    "zh-Hans": "套用 Mods",
    "en": "Apply Mods"
  },
  "完成核對": {
    "zh-Hans": "完成核对",
    "en": "Complete review"
  },
  "完整觀測": {
    "zh-Hans": "完整观测",
    "en": "Complete snapshot"
  },
  "密碼操作": {
    "zh-Hans": "密码操作",
    "en": "Password action"
  },
  "將目前房間投影到網站": {
    "zh-Hans": "将目前房间投影到网站",
    "en": "Project current room to website"
  },
  "專案網站": {
    "zh-Hans": "专案网站",
    "en": "Project website"
  },
  "對話資訊": {
    "zh-Hans": "对话资讯",
    "en": "Conversation details"
  },
  "對話類型": {
    "zh-Hans": "对话类型",
    "en": "Conversation type"
  },
  "對象": {
    "zh-Hans": "对象",
    "en": "Target"
  },
  "尚不可用": {
    "zh-Hans": "尚不可用",
    "en": "Unavailable"
  },
  "尚未加入房間": {
    "zh-Hans": "尚未加入房间",
    "en": "No room joined"
  },
  "尚未同步": {
    "zh-Hans": "尚未同步",
    "en": "Not synced"
  },
  "尚未收到完整回覆；請稍後重新查詢，不代表沒有權限。": {
    "zh-Hans": "尚未收到完整回复；请稍后重新查询，不代表没有权限。",
    "en": "The reply is incomplete. Query again later; this does not establish a lack of permission."
  },
  "尚未啟用": {
    "zh-Hans": "尚未启用",
    "en": "Not enabled"
  },
  "尚未核對": {
    "zh-Hans": "尚未核对",
    "en": "Not reviewed"
  },
  "尚未登入": {
    "zh-Hans": "尚未登入",
    "en": "Not logged in"
  },
  "尚未設定": {
    "zh-Hans": "尚未设置",
    "en": "Not configured"
  },
  "尚未設定本場遊戲規則，請在網站補齊設定。": {
    "zh-Hans": "尚未设置本场游戏规则，请在网站补齐设置。",
    "en": "Game rules are missing for this fixture. Configure them on the website."
  },
  "尚未讀取": {
    "zh-Hans": "尚未读取",
    "en": "Not loaded"
  },
  "尚未配對": {
    "zh-Hans": "尚未配对",
    "en": "Not paired"
  },
  "尚無保存圖池。": {
    "zh-Hans": "尚无保存图池。",
    "en": "No saved pool."
  },
  "尚無保存的 Ban／Pick 紀錄。": {
    "zh-Hans": "尚无保存的 Ban／Pick 纪录。",
    "en": "No saved ban/pick records."
  },
  "尚無地圖詳情": {
    "zh-Hans": "尚无地图详情",
    "en": "No beatmap details"
  },
  "展開房內工具": {
    "zh-Hans": "展开房内工具",
    "en": "Expand room tools"
  },
  "工作台": {
    "zh-Hans": "工作台",
    "en": "Workspace"
  },
  "已中止": {
    "zh-Hans": "已中止",
    "en": "Aborted"
  },
  "已保存的登入資料無法讀取。": {
    "zh-Hans": "已保存的登入资料无法读取。",
    "en": "Saved login could not be read."
  },
  "已列於裁判名單": {
    "zh-Hans": "已列于裁判名单",
    "en": "Listed as referee"
  },
  "已加入頻道。": {
    "zh-Hans": "已加入频道。",
    "en": "Joined channel."
  },
  "已取消": {
    "zh-Hans": "已取消",
    "en": "Cancelled"
  },
  "已完成": {
    "zh-Hans": "已完成",
    "en": "Completed"
  },
  "已建立比賽房間 {{v0}}。": {
    "zh-Hans": "已建立比赛房间 {{v0}}。",
    "en": "Created match room {{v0}}."
  },
  "已投影 #mp_{{v0}}": {
    "zh-Hans": "已投影 #mp_{{v0}}",
    "en": "Projecting #mp_{{v0}}"
  },
  "已拒絕 OCLR 授權。": {
    "zh-Hans": "已拒绝 OCLR 授权。",
    "en": "OCLR authorization denied."
  },
  "已拒絕授權，可以關閉此頁。": {
    "zh-Hans": "已拒绝授权，可以关闭此页。",
    "en": "Authorization denied. You may close this page."
  },
  "已有開房結果待核對。": {
    "zh-Hans": "已有开房结果待核对。",
    "en": "A previous room creation result needs review."
  },
  "已核對設定": {
    "zh-Hans": "已核对设置",
    "en": "Settings observed"
  },
  "已結束": {
    "zh-Hans": "已结束",
    "en": "Finished"
  },
  "已複製": {
    "zh-Hans": "已复制",
    "en": "Copied"
  },
  "已觀測到對應回覆": {
    "zh-Hans": "已观测到对应回复",
    "en": "Matching reply observed"
  },
  "已送出": {
    "zh-Hans": "已送出",
    "en": "Sent"
  },
  "已送出，執行結果待核對": {
    "zh-Hans": "已送出，执行结果待核对",
    "en": "Sent; execution needs confirmation"
  },
  "已送出，等待核對。": {
    "zh-Hans": "已送出，等待核对。",
    "en": "Sent; awaiting review."
  },
  "已連線": {
    "zh-Hans": "已连接",
    "en": "Connected"
  },
  "已連線，但系統安全保存失敗；下次請手動登入。": {
    "zh-Hans": "已连接，但系统安全保存失败；下次请手动登入。",
    "en": "Connected, but secure storage failed. Log in manually next time."
  },
  "已進行 {{v0}}:{{v1}} · 剩餘未知": {
    "zh-Hans": "已进行 {{v0}}:{{v1}} · 剩余未知",
    "en": "Elapsed {{v0}}:{{v1}} · Remaining time unknown"
  },
  "已過期，請重查": {
    "zh-Hans": "已过期，请重查",
    "en": "Stale; query again"
  },
  "已開啟的房間": {
    "zh-Hans": "已开启的房间",
    "en": "Open rooms"
  },
  "已離開或被移出房間，請確認房間後重新加入。": {
    "zh-Hans": "已离开或被移出房间，请确认房间后重新加入。",
    "en": "You left or were removed. Check the room and join again."
  },
  "BanchoBot 已確認房間關閉。": {
    "zh-Hans": "BanchoBot 已确认房间关闭。",
    "en": "BanchoBot confirmed the room has closed."
  },
  "帳號連線": {
    "zh-Hans": "帐号连接",
    "en": "Account connection"
  },
  "帳號配對": {
    "zh-Hans": "帐号配对",
    "en": "Account pairing"
  },
  "常用訊息": {
    "zh-Hans": "常用讯息",
    "en": "Message templates"
  },
  "平手": {
    "zh-Hans": "平手",
    "en": "Tied"
  },
  "延遲開賽": {
    "zh-Hans": "延迟开赛",
    "en": "Delayed start"
  },
  "建立並加入": {
    "zh-Hans": "建立并加入",
    "en": "Create and join"
  },
  "建立房間": {
    "zh-Hans": "建立房间",
    "en": "Create room"
  },
  "待核對": {
    "zh-Hans": "待核对",
    "en": "Needs review"
  },
  "待核對操作過多，請先核對歷史記錄。": {
    "zh-Hans": "待核对操作过多，请先核对历史记录。",
    "en": "Too many actions need review. Review operation history first."
  },
  "待核對項目（": {
    "zh-Hans": "待核对项目（",
    "en": "Items to review ("
  },
  "待核對項目（{{v0}}）": {
    "zh-Hans": "待核对项目（{{v0}}）",
    "en": "Items to review ({{v0}})"
  },
  "待送出": {
    "zh-Hans": "待送出",
    "en": "Queued"
  },
  "待開始": {
    "zh-Hans": "待开始",
    "en": "Pending"
  },
  "後重試。": {
    "zh-Hans": "后重试。",
    "en": " before retrying."
  },
  "心跳傳送失敗。": {
    "zh-Hans": "心跳传送失败。",
    "en": "Heartbeat could not be sent."
  },
  "心跳回覆逾時。": {
    "zh-Hans": "心跳回复逾时。",
    "en": "Heartbeat reply timed out."
  },
  "忘記已保存登入": {
    "zh-Hans": "忘记已保存登入",
    "en": "Forget saved login"
  },
  "感謝參賽，請等待裁判核對比賽結果。": {
    "zh-Hans": "感谢参赛，请等待裁判核对比赛结果。",
    "en": "Thank you for playing. Please wait for the referee to verify the result."
  },
  "我已核對房間、玩家身份與變更": {
    "zh-Hans": "我已核对房间、玩家身份与变更",
    "en": "I reviewed the room, player identity and change"
  },
  "我已核對房間、選圖與完整 Mods": {
    "zh-Hans": "我已核对房间、选图与完整 Mods",
    "en": "I reviewed the room, beatmap and all Mods"
  },
  "我已核對房間與 BanchoBot 回覆，停止等待此操作；不會重送": {
    "zh-Hans": "我已核对房间与 BanchoBot 回复，停止等待此操作；不会重送",
    "en": "I reviewed the room and BanchoBot replies; stop waiting without resending"
  },
  "我已核對房間與全部步驟": {
    "zh-Hans": "我已核对房间与全部步骤",
    "en": "I reviewed the room and all steps"
  },
  "我已核對既有房間，確認需要另開新房間": {
    "zh-Hans": "我已核对既有房间，确认需要另开新房间",
    "en": "I checked existing rooms and confirmed a new room is needed"
  },
  "我已核對目標房間、比賽狀態及操作影響": {
    "zh-Hans": "我已核对目标房间、比赛状态及操作影响",
    "en": "I reviewed the target room, match state and action impact"
  },
  "我已核對目標房間與變更": {
    "zh-Hans": "我已核对目标房间与变更",
    "en": "I reviewed the target room and change"
  },
  "我已確認本次 Freemod 個人 Mods 規則": {
    "zh-Hans": "我已确认本次 Freemod 个人 Mods 规则",
    "en": "I confirmed the individual Mods rules for this Freemod selection"
  },
  "我的執裁場次": {
    "zh-Hans": "我的执裁场次",
    "en": "My referee fixtures"
  },
  "房主": {
    "zh-Hans": "房主",
    "en": "Host"
  },
  "房主 · ": {
    "zh-Hans": "房主 · ",
    "en": "Host · "
  },
  "房內工具": {
    "zh-Hans": "房内工具",
    "en": "Room tools"
  },
  "房內工具分類": {
    "zh-Hans": "房内工具分类",
    "en": "Room tool categories"
  },
  "房內快捷操作": {
    "zh-Hans": "房内快捷操作",
    "en": "Room actions"
  },
  "房內操作": {
    "zh-Hans": "房内操作",
    "en": "Room action"
  },
  "房內操作已嘗試送出，結果未確認；請核對 BanchoBot 回覆，再讀取設定。不會自動重送。": {
    "zh-Hans": "房内操作已尝试送出，结果未确认；请核对 BanchoBot 回复，再读取设置。不会自动重送。",
    "en": "The action was attempted but its result is unconfirmed. Review BanchoBot replies, then query settings. It will not be resent automatically."
  },
  "房內沒有玩家，不能開始比賽。": {
    "zh-Hans": "房内没有玩家，不能开始比赛。",
    "en": "The room has no players. The match cannot start."
  },
  "房內玩家": {
    "zh-Hans": "房内玩家",
    "en": "Players"
  },
  "房名來源：": {
    "zh-Hans": "房名来源：",
    "en": "Room name source: "
  },
  "房名與規則計畫": {
    "zh-Hans": "房名与规则计划",
    "en": "Room name and rules plan"
  },
  "房名需為 1–50 字，不含控制字元。": {
    "zh-Hans": "房名需为 1–50 字，不含控制字元。",
    "en": "Room names must be 1–50 characters without control characters."
  },
  "房間 {{v0}} 已建立，但防重送記錄更新失敗；禁止再次開房，請核對後重新登入。": {
    "zh-Hans": "房间 {{v0}} 已建立，但防重送记录更新失败；禁止再次开房，请核对后重新登入。",
    "en": "Room {{v0}} was created, but its recovery record could not be updated. Creating another room is blocked. Review it and log in again."
  },
  "房間不可用或查詢失敗": {
    "zh-Hans": "房间不可用或查询失败",
    "en": "Room unavailable or query failed"
  },
  "房間人數": {
    "zh-Hans": "房间人数",
    "en": "Room capacity"
  },
  "房間名稱": {
    "zh-Hans": "房间名称",
    "en": "Room name"
  },
  "房間名稱不能包含換行或控制字元。": {
    "zh-Hans": "房间名称不能包含换行或控制字元。",
    "en": "Room names cannot contain line breaks or control characters."
  },
  "房間密碼": {
    "zh-Hans": "房间密码",
    "en": "Room password"
  },
  "房間密碼需為 1–64 字，不含空白或控制字元。": {
    "zh-Hans": "房间密码需为 1–64 字，不含空白或控制字元。",
    "en": "Room passwords must be 1–64 characters without whitespace or control characters."
  },
  "房間已切換或關閉，請確認目標後重新操作。": {
    "zh-Hans": "房间已切换或关闭，请确认目标后重新操作。",
    "en": "The room was switched or closed. Check the target and try again."
  },
  "房間操作": {
    "zh-Hans": "房间操作",
    "en": "Room setting action"
  },
  "房間操作未完成。": {
    "zh-Hans": "房间操作未完成。",
    "en": "Room action did not complete."
  },
  "房間核對": {
    "zh-Hans": "房间核对",
    "en": "Room verification"
  },
  "房間聊天訊息": {
    "zh-Hans": "房间聊天讯息",
    "en": "Room chat message"
  },
  "房間規則": {
    "zh-Hans": "房间规则",
    "en": "Room rules"
  },
  "房間觀測已失效，請重新讀取設定。": {
    "zh-Hans": "房间观测已失效，请重新读取设置。",
    "en": "Room observations are stale. Read settings again."
  },
  "房間訊息": {
    "zh-Hans": "房间讯息",
    "en": "Room messages"
  },
  "房間記錄": {
    "zh-Hans": "房间记录",
    "en": "Rooms"
  },
  "房間設定": {
    "zh-Hans": "房间设置",
    "en": "Room settings"
  },
  "房間設定中的直播員": {
    "zh-Hans": "房间设置中的直播员",
    "en": "Streamer in room settings"
  },
  "房間設定確認已失效。": {
    "zh-Hans": "房间设置确认已失效。",
    "en": "Room settings confirmation expired."
  },
  "房間設定過長。": {
    "zh-Hans": "房间设置过长。",
    "en": "Room settings are too long."
  },
  "房間資訊": {
    "zh-Hans": "房间资讯",
    "en": "Room details"
  },
  "手動": {
    "zh-Hans": "手动",
    "en": "Manual"
  },
  "手動名單最多 32 人。": {
    "zh-Hans": "手动名单最多 32 人。",
    "en": "The manual roster supports up to 32 players."
  },
  "手動圖池槽位": {
    "zh-Hans": "手动图池槽位",
    "en": "Manual pool entry"
  },
  "手動圖池與連續換圖": {
    "zh-Hans": "手动图池与连续换图",
    "en": "Manual pool and beatmap sequence"
  },
  "手動玩家操作": {
    "zh-Hans": "手动玩家操作",
    "en": "Manual player actions"
  },
  "手動設定": {
    "zh-Hans": "手动设置",
    "en": "Manual settings"
  },
  "找不到開放中的房間。請確認 MP 編號，或改用新的比賽房間。": {
    "zh-Hans": "找不到开放中的房间。请确认 MP 编号，或改用新的比赛房间。",
    "en": "No open room found. Check the MP ID or use a new match room."
  },
  "投影同步中斷，結果不明的指令不會重送。請重新連接。": {
    "zh-Hans": "投影同步中断，结果不明的指令不会重送。请重新连接。",
    "en": "Projection sync stopped. Commands with unknown results will not be resent. Reconnect projection."
  },
  "指令搜尋結果": {
    "zh-Hans": "指令搜寻结果",
    "en": "Command search results"
  },
  "指令超過 IRC 長度或包含控制字元。": {
    "zh-Hans": "指令超过 IRC 长度或包含控制字元。",
    "en": "The command exceeds the IRC length limit or contains control characters."
  },
  "指定房主": {
    "zh-Hans": "指定房主",
    "en": "Set host"
  },
  "指派場次": {
    "zh-Hans": "指派场次",
    "en": "Assigned fixtures"
  },
  "授權": {
    "zh-Hans": "授权",
    "en": "License"
  },
  "授權回呼已收到，請返回 OCLR IRC 查看登入結果。": {
    "zh-Hans": "授权回呼已收到，请返回 OCLR IRC 查看登入结果。",
    "en": "Authorization callback received. Return to OCLR IRC to check login status."
  },
  "控制器已關閉。": {
    "zh-Hans": "控制器已关闭。",
    "en": "The controller is closed."
  },
  "插入草稿": {
    "zh-Hans": "插入草稿",
    "en": "Insert into draft"
  },
  "換圖": {
    "zh-Hans": "换图",
    "en": "Change beatmap"
  },
  "搜尋房內指令": {
    "zh-Hans": "搜寻房内指令",
    "en": "Search room commands"
  },
  "搜尋指令": {
    "zh-Hans": "搜寻指令",
    "en": "Search commands"
  },
  "操作": {
    "zh-Hans": "操作",
    "en": "Actions"
  },
  "操作已取消。": {
    "zh-Hans": "操作已取消。",
    "en": "Action cancelled."
  },
  "操作已失效。": {
    "zh-Hans": "操作已失效。",
    "en": "Action expired."
  },
  "操作恢復記錄不可用，目前禁止變更。": {
    "zh-Hans": "操作恢复记录不可用，目前禁止变更。",
    "en": "Operation recovery is unavailable. Changes are blocked."
  },
  "操作恢復記錄保存失敗，請先檢查本機儲存。": {
    "zh-Hans": "操作恢复记录保存失败，请先检查本地存储。",
    "en": "Could not save the operation recovery record. Check local storage first."
  },
  "操作未完成，請再試一次。": {
    "zh-Hans": "操作未完成，请再试一次。",
    "en": "Action did not complete. Try again."
  },
  "操作未完成，請核對房間後重新預覽。": {
    "zh-Hans": "操作未完成，请核对房间后重新预览。",
    "en": "Action did not complete. Review the room and preview again."
  },
  "操作未完成。": {
    "zh-Hans": "操作未完成。",
    "en": "Action did not complete."
  },
  "操作狀態已變更。": {
    "zh-Hans": "操作状态已变更。",
    "en": "Operation state changed."
  },
  "操作記錄": {
    "zh-Hans": "操作记录",
    "en": "Operation history"
  },
  "收合房內工具": {
    "zh-Hans": "收合房内工具",
    "en": "Collapse room tools"
  },
  "新建比賽房間": {
    "zh-Hans": "新建比赛房间",
    "en": "Create match room"
  },
  "新房間": {
    "zh-Hans": "新房间",
    "en": "New room"
  },
  "新房間密碼": {
    "zh-Hans": "新房间密码",
    "en": "New room password"
  },
  "日誌不可用或登入已變更。": {
    "zh-Hans": "日志不可用或登入已变更。",
    "en": "History is unavailable or the login changed."
  },
  "日誌範圍": {
    "zh-Hans": "日志范围",
    "en": "History scope"
  },
  "時間待定": {
    "zh-Hans": "时间待定",
    "en": "Time not set"
  },
  "暱稱不符": {
    "zh-Hans": "暱称不符",
    "en": "Nickname mismatch"
  },
  "更換隊伍": {
    "zh-Hans": "更换队伍",
    "en": "Change team"
  },
  "更改房名": {
    "zh-Hans": "更改房名",
    "en": "Rename room"
  },
  "更新面板": {
    "zh-Hans": "更新面板",
    "en": "Refresh panel"
  },
  "有效至 {{v0}}": {
    "zh-Hans": "有效至 {{v0}}",
    "en": "Valid until {{v0}}"
  },
  "服務": {
    "zh-Hans": "服务",
    "en": "Service"
  },
  "未知": {
    "zh-Hans": "未知",
    "en": "Unknown"
  },
  "未知隊伍": {
    "zh-Hans": "未知队伍",
    "en": "Unknown team"
  },
  "未能加入房間。": {
    "zh-Hans": "未能加入房间。",
    "en": "Could not join the room."
  },
  "未能建立房間。": {
    "zh-Hans": "未能建立房间。",
    "en": "Could not create the room."
  },
  "未設定": {
    "zh-Hans": "未设置",
    "en": "Not set"
  },
  "未送出": {
    "zh-Hans": "未送出",
    "en": "Not sent"
  },
  "未連線": {
    "zh-Hans": "未连接",
    "en": "Disconnected"
  },
  "未進行": {
    "zh-Hans": "未进行",
    "en": "Not in progress"
  },
  "本人場次": {
    "zh-Hans": "本人场次",
    "en": "My fixtures"
  },
  "本場比賽房間：{room}": {
    "zh-Hans": "本场比赛房间：{room}",
    "en": "Match room: {room}"
  },
  "本帳號所有對話": {
    "zh-Hans": "本帐号所有对话",
    "en": "All conversations for this account"
  },
  "本機日誌": {
    "zh-Hans": "本地日志",
    "en": "Local history"
  },
  "本機登入資料已清除，遠端撤銷尚未確認；可到 OCLR 網站管理桌面連線。": {
    "zh-Hans": "本地登入资料已清除，远端撤销尚未确认；可到 OCLR 网站管理桌面连接。",
    "en": "Local login cleared; remote revocation is unconfirmed. Manage desktop sessions on the OCLR website."
  },
  "查詢未完成。": {
    "zh-Hans": "查询未完成。",
    "en": "Query did not complete."
  },
  "核對失敗。": {
    "zh-Hans": "核对失败。",
    "en": "Review failed."
  },
  "桌面服務無法回應。": {
    "zh-Hans": "桌面服务无法回应。",
    "en": "The desktop service is not responding."
  },
  "桌面服務無法回應。請先核對房間，勿重複開房。": {
    "zh-Hans": "桌面服务无法回应。请先核对房间，勿重复开房。",
    "en": "The desktop service is not responding. Check existing rooms before creating another."
  },
  "模式與容量": {
    "zh-Hans": "模式与容量",
    "en": "Mode and capacity"
  },
  "次 ·": {
    "zh-Hans": "次 ·",
    "en": " ·"
  },
  "歌曲尚未確認": {
    "zh-Hans": "歌曲尚未确认",
    "en": "Beatmap not confirmed"
  },
  "加密保存已啟用": {
    "zh-Hans": "已启用加密保存",
    "en": "Encrypted logging enabled"
  },
  "正在加入房間…": {
    "zh-Hans": "正在加入房间…",
    "en": "Joining room…"
  },
  "正在建立…": {
    "zh-Hans": "正在建立…",
    "en": "Creating…"
  },
  "正在建立安全回呼": {
    "zh-Hans": "正在建立安全回呼",
    "en": "Creating secure callback"
  },
  "正在登入…": {
    "zh-Hans": "正在登入…",
    "en": "Logging in…"
  },
  "正在等待伺服器回覆…": {
    "zh-Hans": "正在等待伺服器回复…",
    "en": "Waiting for server reply…"
  },
  "正在等待回覆": {
    "zh-Hans": "正在等待回复",
    "en": "Waiting for reply"
  },
  "正在等待離開房間確認，請稍後再加入；持續未確認時請重新登入。": {
    "zh-Hans": "正在等待离开房间确认，请稍后再加入；持续未确认时请重新登入。",
    "en": "Waiting for leave confirmation. Join later; log in again if it remains unconfirmed."
  },
  "正在等待離開頻道確認，請稍後再加入。": {
    "zh-Hans": "正在等待离开频道确认，请稍后再加入。",
    "en": "Waiting for channel leave confirmation. Join later."
  },
  "正在讀取場次房名…": {
    "zh-Hans": "正在读取场次房名…",
    "en": "Loading fixture room name…"
  },
  "正在送出": {
    "zh-Hans": "正在送出",
    "en": "Sending"
  },
  "正在連接…": {
    "zh-Hans": "正在连接…",
    "en": "Connecting…"
  },
  "正在連線": {
    "zh-Hans": "正在连接",
    "en": "Connecting"
  },
  "正在重連": {
    "zh-Hans": "正在重连",
    "en": "Reconnecting"
  },
  "此 OCLR 帳號目前沒有可用的裁判資格。": {
    "zh-Hans": "此 OCLR 帐号目前没有可用的裁判资格。",
    "en": "This OCLR account has no available referee access."
  },
  "此使用者目前無法接收私訊，請核對名稱後重新開啟對話。": {
    "zh-Hans": "此使用者目前无法接收私讯，请核对名称后重新开启对话。",
    "en": "This user cannot receive private messages. Verify the name and reopen the conversation."
  },
  "此分頁不是比賽房間。": {
    "zh-Hans": "此分页不是比赛房间。",
    "en": "This tab is not a match room."
  },
  "此場次已取消，不能準備操作指令。": {
    "zh-Hans": "此场次已取消，不能准备操作指令。",
    "en": "This fixture was cancelled. Commands cannot be prepared."
  },
  "此場次已無法存取，已移除相關資料。": {
    "zh-Hans": "此场次已无法存取，已移除相关资料。",
    "en": "This fixture is no longer accessible. Related data was removed."
  },
  "此場次未開放裁判操作，請在網站核對本人指派與賽事狀態。": {
    "zh-Hans": "此场次未开放裁判操作，请在网站核对本人指派与赛事状态。",
    "en": "Referee actions are unavailable for this fixture. Check your assignment and tournament status on the website."
  },
  "此房間有待核對操作，請先在操作記錄核對結果。": {
    "zh-Hans": "此房间有待核对操作，请先在操作记录核对结果。",
    "en": "This room has an unreviewed action. Review its result in operation history first."
  },
  "此槽位的地圖、Mods 或個人規則無效，請重新設定。": {
    "zh-Hans": "此槽位的地图、Mods 或个人规则无效，请重新设置。",
    "en": "This entry has an invalid beatmap, Mods or individual rules. Configure it again."
  },
  "此網站指令不在允許清單。": {
    "zh-Hans": "此网站指令不在允许清单。",
    "en": "This website command is not allowed."
  },
  "此規則超出桌面首期支援範圍。": {
    "zh-Hans": "此规则超出桌面首期支援范围。",
    "en": "This rule is not supported by the desktop client yet."
  },
  "此輸入區只支援一般聊天；房內指令請使用快捷操作。": {
    "zh-Hans": "此输入区只支援一般聊天；房内指令请使用快捷操作。",
    "en": "This input supports chat only. Use room actions for commands."
  },
  "比賽房間": {
    "zh-Hans": "比赛房间",
    "en": "Match room"
  },
  "比賽房間名稱": {
    "zh-Hans": "比赛房间名称",
    "en": "Match room name"
  },
  "禁圖": {
    "zh-Hans": "禁图",
    "en": "Ban"
  },
  "選圖": {
    "zh-Hans": "选图",
    "en": "Pick"
  },
  "決勝圖": {
    "zh-Hans": "决胜图",
    "en": "Tiebreaker"
  },
  "已撤回": {
    "zh-Hans": "已撤回",
    "en": "Withdrawn"
  },
  "下一步": {
    "zh-Hans": "下一步",
    "en": "Next"
  },
  "系列賽已完成": {
    "zh-Hans": "系列赛已完成",
    "en": "Series complete"
  },
  "沒有下一步": {
    "zh-Hans": "没有下一步",
    "en": "No next step"
  },
  "等待裁判裁定": {
    "zh-Hans": "等待裁判裁定",
    "en": "Awaiting referee ruling"
  },
  "比賽未進行": {
    "zh-Hans": "比赛未进行",
    "en": "Match not in progress"
  },
  "比賽模式": {
    "zh-Hans": "比赛模式",
    "en": "Match mode"
  },
  "比賽狀態": {
    "zh-Hans": "比赛状态",
    "en": "Match status"
  },
  "比賽狀態待核對": {
    "zh-Hans": "比赛状态待核对",
    "en": "Match status needs review"
  },
  "比賽結束": {
    "zh-Hans": "比赛结束",
    "en": "Match ended"
  },
  "比賽進行中，請先核對或中止比賽。": {
    "zh-Hans": "比赛进行中，请先核对或中止比赛。",
    "en": "The match is in progress. Review or abort it first."
  },
  "比賽進行中或開賽倒數待核對。": {
    "zh-Hans": "比赛进行中或开赛倒数待核对。",
    "en": "The match is in progress or its start countdown needs review."
  },
  "比賽階段": {
    "zh-Hans": "比赛阶段",
    "en": "Match phase"
  },
  "沒有可讀的正式名單。": {
    "zh-Hans": "没有可读的正式名单。",
    "en": "No official roster available."
  },
  "沒有符合的指令": {
    "zh-Hans": "没有符合的指令",
    "en": "No matching commands"
  },
  "清除密碼": {
    "zh-Hans": "清除密码",
    "en": "Clear password"
  },
  "清除房主": {
    "zh-Hans": "清除房主",
    "en": "Clear host"
  },
  "清除所選範圍": {
    "zh-Hans": "清除所选范围",
    "en": "Delete selected history"
  },
  "準備 — / —": {
    "zh-Hans": "准备 — / —",
    "en": "Ready — / —"
  },
  "準備 {{v0}} / {{v1}}": {
    "zh-Hans": "准备 {{v0}} / {{v1}}",
    "en": "Ready {{v0}} / {{v1}}"
  },
  "準備授權…": {
    "zh-Hans": "准备授权…",
    "en": "Preparing authorization…"
  },
  "無效的 Mods 組合。": {
    "zh-Hans": "无效的 Mods 组合。",
    "en": "Invalid Mods combination."
  },
  "無效的圖池選擇。": {
    "zh-Hans": "无效的图池选择。",
    "en": "Invalid pool selection."
  },
  "無效的對話。": {
    "zh-Hans": "无效的对话。",
    "en": "Invalid conversation."
  },
  "無效的常用訊息或房間。": {
    "zh-Hans": "无效的常用讯息或房间。",
    "en": "Invalid message template or room."
  },
  "無效的房內操作。": {
    "zh-Hans": "无效的房内操作。",
    "en": "Invalid room action."
  },
  "無效的房間設定。": {
    "zh-Hans": "无效的房间设置。",
    "en": "Invalid room settings."
  },
  "無效的房間請求。": {
    "zh-Hans": "无效的房间请求。",
    "en": "Invalid room request."
  },
  "無效的授權回呼。": {
    "zh-Hans": "无效的授权回呼。",
    "en": "Invalid authorization callback."
  },
  "無效的玩家 UID。": {
    "zh-Hans": "无效的玩家 UID。",
    "en": "Invalid player UID."
  },
  "無效的網站指令。": {
    "zh-Hans": "无效的网站指令。",
    "en": "Invalid website command."
  },
  "無效的網頁連結。": {
    "zh-Hans": "无效的网页连结。",
    "en": "Invalid web link."
  },
  "無效的設定。": {
    "zh-Hans": "无效的设置。",
    "en": "Invalid settings."
  },
  "無效的逐步計畫。": {
    "zh-Hans": "无效的逐步计划。",
    "en": "Invalid step-by-step plan."
  },
  "無效的連結。": {
    "zh-Hans": "无效的连结。",
    "en": "Invalid link."
  },
  "無效的選圖設定。": {
    "zh-Hans": "无效的选图设置。",
    "en": "Invalid beatmap settings."
  },
  "無效的開房請求。": {
    "zh-Hans": "无效的开房请求。",
    "en": "Invalid room creation request."
  },
  "無法保存槽位。": {
    "zh-Hans": "无法保存槽位。",
    "en": "Could not save the entry."
  },
  "無法保存設定，請重試。": {
    "zh-Hans": "无法保存设置，请重试。",
    "en": "Could not save settings. Try again."
  },
  "無法保存開房記錄，或其他視窗已開房。本次指令未送出，請重新登入後核對。": {
    "zh-Hans": "无法保存开房记录，或其他窗口已开房。本次指令未送出，请重新登入后核对。",
    "en": "Could not save room creation intent, or another window already created a room. Nothing was sent. Log in again and review."
  },
  "無法刪除保存資料，請檢查本機檔案權限。": {
    "zh-Hans": "无法删除保存资料，请检查本地档案权限。",
    "en": "Could not delete saved data. Check local file permissions."
  },
  "無法安全保存密碼。": {
    "zh-Hans": "无法安全保存密码。",
    "en": "Could not save the password securely."
  },
  "無法建立本機授權回呼，請檢查連接埠或防火牆。": {
    "zh-Hans": "无法建立本地授权回呼，请检查连接埠或防火墙。",
    "en": "Could not create the local authorization callback. Check the port or firewall."
  },
  "無法建立網站投影，請重新授權或確認場次權限。": {
    "zh-Hans": "无法建立网站投影，请重新授权或确认场次权限。",
    "en": "Could not start website projection. Authorize again or check fixture permissions."
  },
  "無法建立連線，稍後重試。": {
    "zh-Hans": "无法建立连接，稍后重试。",
    "en": "Could not connect. Try again later."
  },
  "無法插入常用訊息。": {
    "zh-Hans": "无法插入常用讯息。",
    "en": "Could not insert the message template."
  },
  "無法更新安全登入資料，請重試。": {
    "zh-Hans": "无法更新安全登入资料，请重试。",
    "en": "Could not update secure login data. Try again."
  },
  "無法更新日誌保存設定。": {
    "zh-Hans": "无法更新日志保存设置。",
    "en": "Could not update history storage settings."
  },
  "無法確認 OCLR 回應，請稍後重試；若正在登入或更新憑證，需重新授權。": {
    "zh-Hans": "无法确认 OCLR 回应，请稍后重试；若正在登入或更新凭证，需重新授权。",
    "en": "Could not verify the OCLR response. Try later; authorize again if login or token refresh was in progress."
  },
  "無法解密已保存的登入資料，請忘記後重新輸入。": {
    "zh-Hans": "无法解密已保存的登入资料，请忘记后重新输入。",
    "en": "Could not decrypt the saved login. Forget it and enter it again."
  },
  "無法讀取 OCLR 連線狀態。": {
    "zh-Hans": "无法读取 OCLR 连接状态。",
    "en": "Could not read OCLR connection status."
  },
  "無法讀取場次，請關閉並重新開啟。": {
    "zh-Hans": "无法读取场次，请关闭并重新开启。",
    "en": "Could not load fixtures. Close and reopen this form."
  },
  "無法讀取開房防重送記錄。請檢查本機儲存後重新登入；目前禁止開房。": {
    "zh-Hans": "无法读取开房防重送记录。请检查本地存储后重新登入；目前禁止开房。",
    "en": "Could not read room creation recovery data. Check local storage and log in again. Room creation is blocked."
  },
  "無法轉入背景。": {
    "zh-Hans": "无法转入背景。",
    "en": "Could not move to the background."
  },
  "無法退出程式。": {
    "zh-Hans": "无法退出程式。",
    "en": "Could not quit the application."
  },
  "無法送出。": {
    "zh-Hans": "无法送出。",
    "en": "Could not send."
  },
  "無法送出此請求。": {
    "zh-Hans": "无法送出此请求。",
    "en": "Could not send this request."
  },
  "無法連接桌面服務，請重新開啟應用程式。": {
    "zh-Hans": "无法连接桌面服务，请重新开启应用程式。",
    "en": "Could not connect to the desktop service. Restart the application."
  },
  "無法開始計畫。": {
    "zh-Hans": "无法开始计划。",
    "en": "Could not start the plan."
  },
  "無法開啟此訊息連結。": {
    "zh-Hans": "无法开启此讯息连结。",
    "en": "Could not open this message link."
  },
  "無法開啟此連結。": {
    "zh-Hans": "无法开启此连结。",
    "en": "Could not open this link."
  },
  "無法預覽。": {
    "zh-Hans": "无法预览。",
    "en": "Could not create a preview."
  },
  "無法預覽圖池槽位。": {
    "zh-Hans": "无法预览图池槽位。",
    "en": "Could not preview this pool entry."
  },
  "無法預覽房間設定。": {
    "zh-Hans": "无法预览房间设置。",
    "en": "Could not preview room settings."
  },
  "無法預覽操作。": {
    "zh-Hans": "无法预览操作。",
    "en": "Could not preview this action."
  },
  "無法預覽計畫。": {
    "zh-Hans": "无法预览计划。",
    "en": "Could not preview the plan."
  },
  "無法預覽選圖計畫。": {
    "zh-Hans": "无法预览选图计划。",
    "en": "Could not preview the beatmap plan."
  },
  "版本": {
    "zh-Hans": "版本",
    "en": "Version"
  },
  "狀態快照": {
    "zh-Hans": "状态快照",
    "en": "Snapshot status"
  },
  "玩家": {
    "zh-Hans": "玩家",
    "en": "Players"
  },
  "玩家不在目前已核對的槽位內。": {
    "zh-Hans": "玩家不在目前已核对的槽位内。",
    "en": "The player is not in the currently verified slots."
  },
  "玩家名稱": {
    "zh-Hans": "玩家名称",
    "en": "Player name"
  },
  "玩家已在目前房間內。": {
    "zh-Hans": "玩家已在目前房间内。",
    "en": "The player is already in this room."
  },
  "玩家操作": {
    "zh-Hans": "玩家操作",
    "en": "Player action"
  },
  "玩家槽位": {
    "zh-Hans": "玩家槽位",
    "en": "Player slots"
  },
  "登入 IRC": {
    "zh-Hans": "登入 IRC",
    "en": "Log in to IRC"
  },
  "登入失敗": {
    "zh-Hans": "登入失败",
    "en": "Login failed"
  },
  "登入失敗。請使用 osu! 帳號設定中的 IRC 專用密碼。": {
    "zh-Hans": "登入失败。请使用 osu! 帐号设置中的 IRC 专用密码。",
    "en": "Login failed. Use the IRC password from your osu! account settings."
  },
  "登入已取消。": {
    "zh-Hans": "登入已取消。",
    "en": "Login cancelled."
  },
  "登入未完成。": {
    "zh-Hans": "登入未完成。",
    "en": "Login did not complete."
  },
  "登入連線失敗，正在重試。": {
    "zh-Hans": "登入连接失败，正在重试。",
    "en": "Login connection failed. Retrying."
  },
  "登入逾時，正在嘗試恢復連線。": {
    "zh-Hans": "登入逾时，正在尝试恢复连接。",
    "en": "Login timed out. Attempting to reconnect."
  },
  "登出": {
    "zh-Hans": "登出",
    "en": "Log out"
  },
  "登出 IRC": {
    "zh-Hans": "登出 IRC",
    "en": "Log out of IRC"
  },
  "登出 OCLR": {
    "zh-Hans": "登出 OCLR",
    "en": "Log out of OCLR"
  },
  "目前不是已核對的分隊模式。": {
    "zh-Hans": "目前不是已核对的分队模式。",
    "en": "The current room is not a verified team mode."
  },
  "目前地圖": {
    "zh-Hans": "目前地图",
    "en": "Current beatmap"
  },
  "目前房間": {
    "zh-Hans": "目前房间",
    "en": "Current room"
  },
  "目前沒有可讀的指派場次。": {
    "zh-Hans": "目前没有可读的指派场次。",
    "en": "No assigned fixtures available."
  },
  "目前無法加入或讀取此房間，請核對房間與帳號權限。": {
    "zh-Hans": "目前无法加入或读取此房间，请核对房间与帐号权限。",
    "en": "This room cannot be joined or queried. Check the room and account permissions."
  },
  "目前玩家": {
    "zh-Hans": "目前玩家",
    "en": "Current player"
  },
  "目前設定已符合，沒有需要送出的步驟。": {
    "zh-Hans": "目前设置已符合，没有需要送出的步骤。",
    "en": "Current settings already match. There are no steps to send."
  },
  "目標槽位": {
    "zh-Hans": "目标槽位",
    "en": "Target slot"
  },
  "目標槽位已有其他玩家。": {
    "zh-Hans": "目标槽位已有其他玩家。",
    "en": "The target slot is occupied by another player."
  },
  "目標隊伍": {
    "zh-Hans": "目标队伍",
    "en": "Target team"
  },
  "確認刪除": {
    "zh-Hans": "确认删除",
    "en": "Confirm deletion"
  },
  "確認已失效或房間狀態已變更，請重新預覽。": {
    "zh-Hans": "确认已失效或房间状态已变更，请重新预览。",
    "en": "Confirmation expired or room state changed. Preview again."
  },
  "確認準備": {
    "zh-Hans": "确认准备",
    "en": "Confirm readiness"
  },
  "確認玩家操作": {
    "zh-Hans": "确认玩家操作",
    "en": "Confirm player action"
  },
  "確認變更": {
    "zh-Hans": "确认变更",
    "en": "Confirm change"
  },
  "確認送出": {
    "zh-Hans": "确认送出",
    "en": "Confirm send"
  },
  "視窗行為": {
    "zh-Hans": "窗口行为",
    "en": "Window behavior"
  },
  "私訊": {
    "zh-Hans": "私讯",
    "en": "Private message"
  },
  "私訊對象名稱": {
    "zh-Hans": "私讯对象名称",
    "en": "Private message recipient"
  },
  "秒數（1–600）": {
    "zh-Hans": "秒数（1–600）",
    "en": "Seconds (1–600)"
  },
  "移出房間": {
    "zh-Hans": "移出房间",
    "en": "Remove from room"
  },
  "移出玩家": {
    "zh-Hans": "移出玩家",
    "en": "Remove player"
  },
  "移動槽位": {
    "zh-Hans": "移动槽位",
    "en": "Move slot"
  },
  "移除": {
    "zh-Hans": "移除",
    "en": "Remove"
  },
  "移除槽位": {
    "zh-Hans": "移除槽位",
    "en": "Remove entry"
  },
  "稍候開賽": {
    "zh-Hans": "稍候开赛",
    "en": "Wait for start"
  },
  "空位": {
    "zh-Hans": "空位",
    "en": "Empty"
  },
  "第": {
    "zh-Hans": "第",
    "en": "Attempt "
  },
  "第三方聲明": {
    "zh-Hans": "第三方声明",
    "en": "Third-party notices"
  },
  "等待 Bancho 確認…": {
    "zh-Hans": "等待 Bancho 确认…",
    "en": "Waiting for Bancho confirmation…"
  },
  "等待伺服器回覆": {
    "zh-Hans": "等待伺服器回复",
    "en": "Waiting for server reply"
  },
  "等待伺服器確認": {
    "zh-Hans": "等待伺服器确认",
    "en": "Waiting for server confirmation"
  },
  "等待回覆": {
    "zh-Hans": "等待回复",
    "en": "Waiting for reply"
  },
  "等待讀回": {
    "zh-Hans": "等待读回",
    "en": "Waiting for updated settings"
  },
  "系統": {
    "zh-Hans": "系统",
    "en": "System"
  },
  "系統安全儲存不可用，未保存密碼。": {
    "zh-Hans": "系统安全存储不可用，未保存密码。",
    "en": "Secure system storage is unavailable. Password was not saved."
  },
  "系統安全儲存不可用，請取消保存後登入。": {
    "zh-Hans": "系统安全存储不可用，请取消保存后登入。",
    "en": "Secure system storage is unavailable. Disable remember login, then log in."
  },
  "系統安全儲存不可用，請手動登入。": {
    "zh-Hans": "系统安全存储不可用，请手动登入。",
    "en": "Secure system storage is unavailable. Log in manually."
  },
  "約 {{v0}}:{{v1}}": {
    "zh-Hans": "约 {{v0}}:{{v1}}",
    "en": "About {{v0}}:{{v1}}"
  },
  "紅隊": {
    "zh-Hans": "红队",
    "en": "Red team"
  },
  "紅隊 · ": {
    "zh-Hans": "红队 · ",
    "en": "Red team · "
  },
  "結果不明": {
    "zh-Hans": "结果不明",
    "en": "Result unknown"
  },
  "結果不明 · 已人工核對": {
    "zh-Hans": "结果不明 · 已人工核对",
    "en": "Result unknown · Reviewed"
  },
  "結果不明 · 待人工核對": {
    "zh-Hans": "结果不明 · 待人工核对",
    "en": "Result unknown · Needs review"
  },
  "結果不明，請核對 BanchoBot 回覆；不會自動重送。": {
    "zh-Hans": "结果不明，请核对 BanchoBot 回复；不会自动重送。",
    "en": "Result unknown. Review BanchoBot replies; nothing will be resent automatically."
  },
  "結果不明，請核對房間。": {
    "zh-Hans": "结果不明，请核对房间。",
    "en": "Result unknown. Check the room."
  },
  "網站": {
    "zh-Hans": "网站",
    "en": "Website"
  },
  "網站 IRC 投影": {
    "zh-Hans": "网站 IRC 投影",
    "en": "Website IRC projection"
  },
  "網站場次依賴已變更，請先在網站重新核對。": {
    "zh-Hans": "网站场次依赖已变更，请先在网站重新核对。",
    "en": "Fixture dependencies changed. Review them on the website first."
  },
  "網站投影已啟用，請先停止。": {
    "zh-Hans": "网站投影已启用，请先停止。",
    "en": "Website projection is active. Stop it first."
  },
  "網路連線失敗，正在嘗試恢復。": {
    "zh-Hans": "网路连接失败，正在尝试恢复。",
    "en": "Network connection failed. Attempting to reconnect."
  },
  "背景執行": {
    "zh-Hans": "后台运行",
    "en": "Run in background"
  },
  "舊版開房記錄無法確認帳號歸屬，請先核對既有房間；不會自動重送。": {
    "zh-Hans": "旧版开房记录无法确认帐号归属，请先核对既有房间；不会自动重送。",
    "en": "Legacy room creation records have no verified owner. Check existing rooms; nothing will be resent automatically."
  },
  "草稿過長，請先縮短訊息。": {
    "zh-Hans": "草稿过长，请先缩短讯息。",
    "en": "The draft is too long. Shorten it first."
  },
  "藍隊": {
    "zh-Hans": "蓝队",
    "en": "Blue team"
  },
  "藍隊 · ": {
    "zh-Hans": "蓝队 · ",
    "en": "Blue team · "
  },
  "裁判名單": {
    "zh-Hans": "裁判名单",
    "en": "Referee list"
  },
  "裁判工作台": {
    "zh-Hans": "裁判工作台",
    "en": "Referee workspace"
  },
  "裁判暫記比分": {
    "zh-Hans": "裁判暂记比分",
    "en": "Provisional referee score"
  },
  "裁判設定": {
    "zh-Hans": "裁判设置",
    "en": "Referee settings"
  },
  "裁判身分": {
    "zh-Hans": "裁判身分",
    "en": "Referee status"
  },
  "複製": {
    "zh-Hans": "复制",
    "en": "Copy"
  },
  "複製 {{v0}}": {
    "zh-Hans": "复制 {{v0}}",
    "en": "Copy {{v0}}"
  },
  "觀測時間": {
    "zh-Hans": "观测时间",
    "en": "Observed at"
  },
  "觀測頻道成員": {
    "zh-Hans": "观测频道成员",
    "en": "Observed channel members"
  },
  "解鎖槽位": {
    "zh-Hans": "解锁槽位",
    "en": "Unlock slots"
  },
  "解鎖隊伍與槽位": {
    "zh-Hans": "解锁队伍与槽位",
    "en": "Unlock teams and slots"
  },
  "計分模式": {
    "zh-Hans": "计分模式",
    "en": "Scoring mode"
  },
  "計畫已變更。": {
    "zh-Hans": "计划已变更。",
    "en": "The plan changed."
  },
  "計畫未開始。": {
    "zh-Hans": "计划未开始。",
    "en": "The plan did not start."
  },
  "計畫確認已失效。": {
    "zh-Hans": "计划确认已失效。",
    "en": "Plan confirmation expired."
  },
  "計畫計分模式": {
    "zh-Hans": "计划计分模式",
    "en": "Planned scoring mode"
  },
  "計畫隊伍模式": {
    "zh-Hans": "计划队伍模式",
    "en": "Planned team mode"
  },
  "訊息不能包含換行或控制字元。": {
    "zh-Hans": "讯息不能包含换行或控制字元。",
    "en": "Messages cannot contain line breaks or control characters."
  },
  "訊息未送出。": {
    "zh-Hans": "讯息未送出。",
    "en": "Message not sent."
  },
  "訊息過長，請縮短後再送出。": {
    "zh-Hans": "讯息过长，请缩短后再送出。",
    "en": "The message is too long. Shorten it before sending."
  },
  "設定": {
    "zh-Hans": "设置",
    "en": "Settings"
  },
  "設定 Mods": {
    "zh-Hans": "设置 Mods",
    "en": "Set Mods"
  },
  "設定密碼": {
    "zh-Hans": "设置密码",
    "en": "Set password"
  },
  "設定快照": {
    "zh-Hans": "设置快照",
    "en": "Settings snapshot"
  },
  "設定或裁判名單待更新": {
    "zh-Hans": "设置或裁判名单待更新",
    "en": "Settings or referee list need refreshing"
  },
  "設定無效。": {
    "zh-Hans": "设置无效。",
    "en": "Invalid settings."
  },
  "設定頁面": {
    "zh-Hans": "设置页面",
    "en": "Settings pages"
  },
  "語言": {
    "zh-Hans": "语言",
    "en": "Language"
  },
  "調整工具欄寬度": {
    "zh-Hans": "调整工具栏宽度",
    "en": "Resize tools panel"
  },
  "請先停止目前的計畫。": {
    "zh-Hans": "请先停止目前的计划。",
    "en": "Stop the current plan first."
  },
  "請先停止目前的選圖計畫。": {
    "zh-Hans": "请先停止目前的选图计划。",
    "en": "Stop the current beatmap plan first."
  },
  "請先加入並選取比賽房間。": {
    "zh-Hans": "请先加入并选取比赛房间。",
    "en": "Join and select a match room first."
  },
  "請先加入可用的比賽房間。": {
    "zh-Hans": "请先加入可用的比赛房间。",
    "en": "Join an available match room first."
  },
  "請先登入 IRC。": {
    "zh-Hans": "请先登入 IRC。",
    "en": "Log in to IRC first."
  },
  "請先登入 osu! IRC。": {
    "zh-Hans": "请先登入 osu! IRC。",
    "en": "Log in to osu! IRC first."
  },
  "請先登入。": {
    "zh-Hans": "请先登入。",
    "en": "Log in first."
  },
  "請先連接 IRC 與 OCLR，並使用相同 osu! 帳號。": {
    "zh-Hans": "请先连接 IRC 与 OCLR，并使用相同 osu! 帐号。",
    "en": "Connect IRC and OCLR using the same osu! account first."
  },
  "請先選擇 OCLR 場次，再連接網站 IRC。": {
    "zh-Hans": "请先选择 OCLR 场次，再连接网站 IRC。",
    "en": "Select an OCLR fixture before connecting website IRC."
  },
  "場次面板尚未取得有效資料，請重新整理場次後再連接。": {
    "zh-Hans": "场次面板尚未取得有效资料，请刷新场次后再连接。",
    "en": "The fixture panel has no current valid data. Refresh it before connecting."
  },
  "請在 IRC 選取已加入的比賽房間，並確認你在裁判名單中。": {
    "zh-Hans": "请在 IRC 选取已加入的比赛房间，并确认你在裁判名单中。",
    "en": "Select a joined match room in IRC and verify that you are on its referee list."
  },
  "請使用相同 osu! 帳號登入、選擇 OCLR 場次，並連接目前房間的網站 IRC。": {
    "zh-Hans": "请使用相同 osu! 帐号登录、选择 OCLR 场次，并连接当前房间的网站 IRC。",
    "en": "Log in with the same osu! account, select an OCLR fixture, and connect website IRC for the current room."
  },
  "請先選取並核對比賽房間。": {
    "zh-Hans": "请先选取并核对比赛房间。",
    "en": "Select and verify a match room first."
  },
  "請先重新讀取完整房間設定。": {
    "zh-Hans": "请先重新读取完整房间设置。",
    "en": "Read complete room settings again first."
  },
  "請先重新讀取裁判名單，確認你的裁判權限。": {
    "zh-Hans": "请先重新读取裁判名单，确认你的裁判权限。",
    "en": "Query the referee list again to verify your permissions."
  },
  "請在瀏覽器確認相同比對碼": {
    "zh-Hans": "请在浏览器确认相同比对码",
    "en": "Confirm the same verification code in your browser"
  },
  "請填寫帳號與 IRC 專用密碼。": {
    "zh-Hans": "请填写帐号与 IRC 专用密码。",
    "en": "Enter your username and IRC password."
  },
  "請填寫有效的 IRC 專用密碼。": {
    "zh-Hans": "请填写有效的 IRC 专用密码。",
    "en": "Enter a valid IRC password."
  },
  "請填寫有效的 osu! 使用者名稱。": {
    "zh-Hans": "请填写有效的 osu! 使用者名称。",
    "en": "Enter a valid osu! username."
  },
  "請於": {
    "zh-Hans": "请于",
    "en": "Wait until "
  },
  "請明確選擇紅隊或藍隊。": {
    "zh-Hans": "请明确选择红队或蓝队。",
    "en": "Choose red team or blue team explicitly."
  },
  "請檢查使用者名稱與 IRC 專用密碼。": {
    "zh-Hans": "请检查使用者名称与 IRC 专用密码。",
    "en": "Check your username and IRC password."
  },
  "請確認地圖與 Mods，準備完成後請按 Ready。": {
    "zh-Hans": "请确认地图与 Mods，准备完成后请按 Ready。",
    "en": "Check the beatmap and Mods, then press Ready when prepared."
  },
  "請確認已核對房間與伺服器回覆。": {
    "zh-Hans": "请确认已核对房间与伺服器回复。",
    "en": "Confirm that you reviewed the room and server replies."
  },
  "請稍候，確認完成後會通知開賽。": {
    "zh-Hans": "请稍候，确认完成后会通知开赛。",
    "en": "Please wait. The start will be announced after checks are complete."
  },
  "請稍候再查詢或送出訊息。": {
    "zh-Hans": "请稍候再查询或送出讯息。",
    "en": "Wait before querying or sending another message."
  },
  "請等待目前房間請求完成，再建立房間。": {
    "zh-Hans": "请等待目前房间请求完成，再建立房间。",
    "en": "Wait for the current room request before creating a room."
  },
  "請輸入 1–50 字的房間名稱。": {
    "zh-Hans": "请输入 1–50 字的房间名称。",
    "en": "Enter a room name of 1–50 characters."
  },
  "請輸入 1–600 秒。": {
    "zh-Hans": "请输入 1–600 秒。",
    "en": "Enter 1–600 seconds."
  },
  "請輸入 MP 編號或 osu! 比賽連結。": {
    "zh-Hans": "请输入 MP 编号或 osu! 比赛连结。",
    "en": "Enter an MP ID or osu! match link."
  },
  "請輸入完整頻道名稱以確認關房。": {
    "zh-Hans": "请输入完整频道名称以确认关房。",
    "en": "Enter the full channel name to confirm closing the room."
  },
  "請輸入有效的玩家名稱或 #UID。": {
    "zh-Hans": "请输入有效的玩家名称或 #UID。",
    "en": "Enter a valid player name or #UID."
  },
  "請輸入房間密碼。": {
    "zh-Hans": "请输入房间密码。",
    "en": "Enter the room password."
  },
  "請輸入有效的 beatmap ID（不是圖組 ID）。": {
    "zh-Hans": "请输入有效的 beatmap ID（不是图组 ID）。",
    "en": "Enter a valid beatmap ID, not a beatmap-set ID."
  },
  "請輸入有效的 MP 編號或 osu! 比賽連結。": {
    "zh-Hans": "请输入有效的 MP 编号或 osu! 比赛连结。",
    "en": "Enter a valid MP ID or osu! match link."
  },
  "請輸入有效的頻道或 osu! 使用者名稱。": {
    "zh-Hans": "请输入有效的频道或 osu! 使用者名称。",
    "en": "Enter a valid channel or osu! username."
  },
  "請輸入訊息。": {
    "zh-Hans": "请输入讯息。",
    "en": "Enter a message."
  },
  "請選擇 1–16 的槽位。": {
    "zh-Hans": "请选择 1–16 的槽位。",
    "en": "Select a slot from 1–16."
  },
  "請選擇有效的隊伍模式、計分與 1–16 個槽位。": {
    "zh-Hans": "请选择有效的队伍模式、计分与 1–16 个槽位。",
    "en": "Select a valid team mode, scoring mode and 1–16 slots."
  },
  "請重新輸入帳號與 IRC 密碼。": {
    "zh-Hans": "请重新输入帐号与 IRC 密码。",
    "en": "Enter your username and IRC password again."
  },
  "請重新開啟表單，確認既有房間與本次開房意圖。": {
    "zh-Hans": "请重新开启表单，确认既有房间与本次开房意图。",
    "en": "Reopen the form and review existing rooms and this room creation request."
  },
  "讀取中": {
    "zh-Hans": "读取中",
    "en": "Loading"
  },
  "讀取中…": {
    "zh-Hans": "读取中…",
    "en": "Loading…"
  },
  "讀取歷史": {
    "zh-Hans": "读取历史",
    "en": "Load history"
  },
  "讀取裁判面板": {
    "zh-Hans": "读取裁判面板",
    "en": "Load referee panel"
  },
  "讀取設定": {
    "zh-Hans": "读取设置",
    "en": "Read settings"
  },
  "貼上 osu! MP 連結或輸入房間編號": {
    "zh-Hans": "贴上 osu! MP 连结或输入房间编号",
    "en": "Paste an osu! MP link or enter a room ID"
  },
  "資料不完整": {
    "zh-Hans": "资料不完整",
    "en": "Incomplete data"
  },
  "資料已更新": {
    "zh-Hans": "资料已更新",
    "en": "Data updated"
  },
  "資料已過期": {
    "zh-Hans": "资料已过期",
    "en": "Data is stale"
  },
  "資料已過期，請重新整理": {
    "zh-Hans": "资料已过期，请重新整理",
    "en": "Data is stale; refresh it"
  },
  "資料已過期或連線尚未就緒，請重新整理。": {
    "zh-Hans": "资料已过期或连接尚未就绪，请重新整理。",
    "en": "Data is stale or the connection is not ready. Refresh it."
  },
  "賽前指令": {
    "zh-Hans": "赛前指令",
    "en": "Pre-match commands"
  },
  "賽前準備": {
    "zh-Hans": "赛前准备",
    "en": "Pre-match preparation"
  },
  "賽後核對": {
    "zh-Hans": "赛后核对",
    "en": "Post-match review"
  },
  "賽果已核准，不能準備新的房間操作。": {
    "zh-Hans": "赛果已核准，不能准备新的房间操作。",
    "en": "The result is approved. New room actions cannot be prepared."
  },
  "跟隨系統": {
    "zh-Hans": "跟随系统",
    "en": "Follow system"
  },
  "載入更多場次": {
    "zh-Hans": "载入更多场次",
    "en": "Load more fixtures"
  },
  "輸入 IRC 專用密碼": {
    "zh-Hans": "输入 IRC 专用密码",
    "en": "Enter your IRC password"
  },
  "玩家名稱或 #UID": {
    "zh-Hans": "玩家名称或 #UID",
    "en": "Player name or #UID"
  },
  "輸入頻道名稱以關閉房間": {
    "zh-Hans": "输入频道名称以关闭房间",
    "en": "Enter the channel name to close the room"
  },
  "轉入背景": {
    "zh-Hans": "转入背景",
    "en": "Move to background"
  },
  "退出程式": {
    "zh-Hans": "退出程式",
    "en": "Quit"
  },
  "送出結果不明，請先核對房間訊息；不會自動重送。": {
    "zh-Hans": "送出结果不明，请先核对房间讯息；不会自动重送。",
    "en": "Delivery is unknown. Check room messages; nothing will be resent automatically."
  },
  "透過瀏覽器登入 OCLR": {
    "zh-Hans": "透过浏览器登入 OCLR",
    "en": "Log in to OCLR in browser"
  },
  "這是介面預覽。請在桌面應用程式中登入。": {
    "zh-Hans": "这是介面预览。请在桌面应用程式中登入。",
    "en": "This is an interface preview. Log in using the desktop application."
  },
  "連接 OCLR": {
    "zh-Hans": "连接 OCLR",
    "en": "Connect OCLR"
  },
  "連接 osu! IRC": {
    "zh-Hans": "连接 osu! IRC",
    "en": "Connect to osu! IRC"
  },
  "連接你的比賽房間": {
    "zh-Hans": "连接你的比赛房间",
    "en": "Connect to your match room"
  },
  "連接埠": {
    "zh-Hans": "连接埠",
    "en": "Port"
  },
  "連結不符": {
    "zh-Hans": "连结不符",
    "en": "Link mismatch"
  },
  "連結已不在本次房間記錄中。": {
    "zh-Hans": "连结已不在本次房间记录中。",
    "en": "This link is no longer in the current room history."
  },
  "連線中斷；聊天與操作不會重送，房間狀態需重新核對。": {
    "zh-Hans": "连接中断；聊天与操作不会重送，房间状态需重新核对。",
    "en": "Disconnected. Chats and actions will not be resent; review room state again."
  },
  "連線傳送緩衝已滿，請稍後再試。": {
    "zh-Hans": "连接传送缓冲已满，请稍后再试。",
    "en": "The connection send buffer is full. Try later."
  },
  "連線失敗": {
    "zh-Hans": "连接失败",
    "en": "Connection failed"
  },
  "連線已中斷，正在嘗試恢復。": {
    "zh-Hans": "连接已中断，正在尝试恢复。",
    "en": "Disconnected. Attempting to reconnect."
  },
  "連線或開房狀態已更新，請關閉並重新開啟此表單。": {
    "zh-Hans": "连接或开房状态已更新，请关闭并重新开启此表单。",
    "en": "Connection or room creation state changed. Close and reopen this form."
  },
  "連線資訊": {
    "zh-Hans": "连接资讯",
    "en": "Connection details"
  },
  "連線長時間沒有回應。": {
    "zh-Hans": "连接长时间没有回应。",
    "en": "The connection has not responded for too long."
  },
  "連續換圖與 Mods": {
    "zh-Hans": "连续换图与 Mods",
    "en": "Beatmap and Mods sequence"
  },
  "連續設定房名與規則": {
    "zh-Hans": "连续设置房名与规则",
    "en": "Set room name and rules in sequence"
  },
  "連續選圖": {
    "zh-Hans": "连续选图",
    "en": "Beatmap sequence"
  },
  "進行中": {
    "zh-Hans": "进行中",
    "en": "In progress"
  },
  "進行中 · In progress": {
    "zh-Hans": "进行中 · In progress",
    "en": "In progress"
  },
  "遊戲規則": {
    "zh-Hans": "游戏规则",
    "en": "Game rules"
  },
  "過多離開請求尚未確認，已中斷連線。請重新登入。": {
    "zh-Hans": "过多离开请求尚未确认，已中断连接。请重新登入。",
    "en": "Too many leave requests are unconfirmed. Disconnected; log in again."
  },
  "選圖確認已失效，請重新預覽與核對。": {
    "zh-Hans": "选图确认已失效，请重新预览与核对。",
    "en": "Beatmap confirmation expired. Preview and review again."
  },
  "選圖與控制指令": {
    "zh-Hans": "选图与控制指令",
    "en": "Beatmap and control commands"
  },
  "選圖計畫尚未完成或地圖／Mods 已變更，請重新套用與核對。": {
    "zh-Hans": "选图计划尚未完成或地图／Mods 已变更，请重新套用与核对。",
    "en": "The beatmap plan is incomplete or beatmap/Mods changed. Apply and review it again."
  },
  "選圖設定或版本無效。": {
    "zh-Hans": "选图设置或版本无效。",
    "en": "Invalid beatmap settings or revision."
  },
  "選擇執裁場次": {
    "zh-Hans": "选择执裁场次",
    "en": "Select a referee fixture"
  },
  "選擇的 Mods 互相衝突。": {
    "zh-Hans": "选择的 Mods 互相冲突。",
    "en": "The selected Mods conflict."
  },
  "邀請玩家": {
    "zh-Hans": "邀请玩家",
    "en": "Invite player"
  },
  "邀請選手": {
    "zh-Hans": "邀请选手",
    "en": "Invite players"
  },
  "部分資料": {
    "zh-Hans": "部分资料",
    "en": "Partial data"
  },
  "重新同步未完成，請手動查詢。": {
    "zh-Hans": "重新同步未完成，请手动查询。",
    "en": "Resync did not complete. Query manually."
  },
  "重新整理場次": {
    "zh-Hans": "重新整理场次",
    "en": "Refresh fixtures"
  },
  "重新連線": {
    "zh-Hans": "重新连接",
    "en": "Reconnect"
  },
  "重試失敗": {
    "zh-Hans": "重试失败",
    "en": "Retry failed"
  },
  "鎖定槽位": {
    "zh-Hans": "锁定槽位",
    "en": "Lock slots"
  },
  "鎖定隊伍與槽位": {
    "zh-Hans": "锁定队伍与槽位",
    "en": "Lock teams and slots"
  },
  "開始套用": {
    "zh-Hans": "开始套用",
    "en": "Apply sequence"
  },
  "開始比賽": {
    "zh-Hans": "开始比赛",
    "en": "Start match"
  },
  "開房傳送未能確認，結果不明。請核對既有房間，再重新連線。": {
    "zh-Hans": "开房传送未能确认，结果不明。请核对既有房间，再重新连接。",
    "en": "Room creation delivery is unconfirmed. Check existing rooms before reconnecting."
  },
  "開房回覆逾時，結果不明。請核對 BanchoBot 訊息與既有房間，再登出並重新登入；不會自動重送。": {
    "zh-Hans": "开房回复逾时，结果不明。请核对 BanchoBot 讯息与既有房间，再登出并重新登入；不会自动重送。",
    "en": "Room creation reply timed out. Check BanchoBot messages and existing rooms, then log out and back in. Nothing will be resent automatically."
  },
  "開房尚未確認或已鎖定。請先核對既有房間，再重新連線。": {
    "zh-Hans": "开房尚未确认或已锁定。请先核对既有房间，再重新连接。",
    "en": "Room creation is unconfirmed or locked. Check existing rooms before reconnecting."
  },
  "開房時連線中斷，結果不明。請核對既有房間；不會自動重送。": {
    "zh-Hans": "开房时连接中断，结果不明。请核对既有房间；不会自动重送。",
    "en": "Disconnected during room creation. The result is unknown. Check existing rooms; nothing will be resent automatically."
  },
  "開房確認已失效。": {
    "zh-Hans": "开房确认已失效。",
    "en": "Room creation confirmation expired."
  },
  "開放槽位": {
    "zh-Hans": "开放槽位",
    "en": "Open slots"
  },
  "開啟 OCLR IRC": {
    "zh-Hans": "开启 OCLR IRC",
    "en": "Open OCLR IRC"
  },
  "開啟帳號設定": {
    "zh-Hans": "开启帐号设置",
    "en": "Open account settings"
  },
  "開啟私訊": {
    "zh-Hans": "开启私讯",
    "en": "Open conversation"
  },
  "開源授權": {
    "zh-Hans": "开源授权",
    "en": "Open-source license"
  },
  "開賽倒數": {
    "zh-Hans": "开赛倒数",
    "en": "Start countdown"
  },
  "開賽倒數 ·": {
    "zh-Hans": "开赛倒数 ·",
    "en": "Start countdown ·"
  },
  "開賽倒數中，請先取消倒數並核對房間。": {
    "zh-Hans": "开赛倒数中，请先取消倒数并核对房间。",
    "en": "The start countdown is active. Cancel it and review the room first."
  },
  "開賽倒數待取消或核對。": {
    "zh-Hans": "开赛倒数待取消或核对。",
    "en": "The start countdown needs cancellation or review."
  },
  "關於": {
    "zh-Hans": "关于",
    "en": "About"
  },
  "關閉": {
    "zh-Hans": "关闭",
    "en": "Close"
  },
  "關閉保存並刪除所有帳號日誌？": {
    "zh-Hans": "关闭保存并删除所有帐号日志？",
    "en": "Stop saving and delete history for all accounts?"
  },
  "關閉房間": {
    "zh-Hans": "关闭房间",
    "en": "Close room"
  },
  "關閉比賽房間": {
    "zh-Hans": "关闭比赛房间",
    "en": "Close match room"
  },
  "關閉視窗後在背景執行": {
    "zh-Hans": "关闭窗口后在后台运行",
    "en": "Keep running in the background when the window is closed"
  },
  "陣容計畫": {
    "zh-Hans": "阵容计划",
    "en": "Lineup plan"
  },
  "隊伍模式": {
    "zh-Hans": "队伍模式",
    "en": "Team mode"
  },
  "隱藏": {
    "zh-Hans": "隐藏",
    "en": "Hide"
  },
  "隱藏密碼": {
    "zh-Hans": "隐藏密码",
    "en": "Hide password"
  },
  "離開 {{v0}}": {
    "zh-Hans": "离开 {{v0}}",
    "en": "Leave {{v0}}"
  },
  "離開確認中：": {
    "zh-Hans": "离开确认中：",
    "en": "Waiting for leave confirmation: "
  },
  "離開頻道時連線中斷。": {
    "zh-Hans": "离开频道时连接中断。",
    "en": "Disconnected while leaving the channel."
  },
  "電腦休眠，已暫停連線。": {
    "zh-Hans": "电脑休眠，已暂停连接。",
    "en": "The computer is sleeping. Connection suspended."
  },
  "電腦已休眠，OCLR 資料已清除；恢復後請重新授權。": {
    "zh-Hans": "电脑已休眠，OCLR 资料已清除；恢复后请重新授权。",
    "en": "The computer slept. OCLR data was cleared; authorize again after waking."
  },
  "面板目前不可用": {
    "zh-Hans": "面板目前不可用",
    "en": "Panel unavailable"
  },
  "預覽 {{v0}}{{v1}}": {
    "zh-Hans": "预览 {{v0}}{{v1}}",
    "en": "Preview {{v0}}{{v1}}"
  },
  "預覽已過期，請重新讀取設定及預覽。": {
    "zh-Hans": "预览已过期，请重新读取设置及预览。",
    "en": "Preview expired. Read settings and preview again."
  },
  "預覽房名與規則計畫": {
    "zh-Hans": "预览房名与规则计划",
    "en": "Preview room name and rules plan"
  },
  "預覽房間設定": {
    "zh-Hans": "预览房间设置",
    "en": "Preview room settings"
  },
  "預覽指令": {
    "zh-Hans": "预览指令",
    "en": "Preview command"
  },
  "預覽玩家操作": {
    "zh-Hans": "预览玩家操作",
    "en": "Preview player action"
  },
  "預覽選圖計畫": {
    "zh-Hans": "预览选图计划",
    "en": "Preview beatmap plan"
  },
  "顯示密碼": {
    "zh-Hans": "显示密码",
    "en": "Show password"
  },
  "BP 播報": { "zh-Hans": "BP 播报", "en": "BP notice" },
  "比分／輪次": { "zh-Hans": "比分／轮次", "en": "Score / Turn" },
  "計時": { "zh-Hans": "计时", "en": "Timer" },
  "開賽／進程": { "zh-Hans": "开赛／进程", "en": "Match" },
  "狀態查詢": { "zh-Hans": "状态查询", "en": "Query" },
  "中止／需介入": { "zh-Hans": "中止／需介入", "en": "Abort / Alert" },
  "傳送不明 · 需介入": { "zh-Hans": "发送不明 · 需介入", "en": "Send unknown · Intervene" },
  "Bancho 錯誤": { "zh-Hans": "Bancho 错误", "en": "Bancho error" },
  "需手動介入": { "zh-Hans": "需手动介入", "en": "Manual intervention" },
  "比賽中止": { "zh-Hans": "比赛中止", "en": "Match aborted" },
  "房間關閉": { "zh-Hans": "房间关闭", "en": "Room closed" },
  "換圖回執": { "zh-Hans": "换图回执", "en": "Map receipt" },
  "Mods 回執 · FreeMod": { "zh-Hans": "Mods 回执 · FreeMod", "en": "Mods receipt · FreeMod" },
  "Mods 回執": { "zh-Hans": "Mods 回执", "en": "Mods receipt" },
  "需核對個人 Mods": { "zh-Hans": "需核对个人 Mods", "en": "Check player Mods" },
  "計時結束": { "zh-Hans": "计时结束", "en": "Timer finished" },
  "計時已結束": { "zh-Hans": "计时已结束", "en": "Timer ended" },
  "計時取消": { "zh-Hans": "计时取消", "en": "Timer aborted" },
  "計時回執": { "zh-Hans": "计时回执", "en": "Timer receipt" },
  "開賽倒數取消": { "zh-Hans": "开赛倒数取消", "en": "Start timer aborted" },
  "需核對開賽": { "zh-Hans": "需核对开赛", "en": "Check match start" },
  "可確認開賽": { "zh-Hans": "可确认开赛", "en": "Ready to start" },
  "待記錄比分": { "zh-Hans": "待记录比分", "en": "Record score" },
  "房間回執": { "zh-Hans": "房间回执", "en": "Room receipt" },
  "玩家回執": { "zh-Hans": "玩家回执", "en": "Player receipt" },
  "BP 撤回": { "zh-Hans": "BP 撤回", "en": "BP withdrawn" },
  "BP 禁圖": { "zh-Hans": "BP 禁图", "en": "BP ban" },
  "BP 選圖": { "zh-Hans": "BP 选图", "en": "BP pick" },
  "BP 決勝圖": { "zh-Hans": "BP 决胜图", "en": "BP tiebreaker" },
  "等待裁定": { "zh-Hans": "等待裁定", "en": "Awaiting ruling" },
  "無下一步": { "zh-Hans": "无下一步", "en": "No next step" },
  "輪次提示": { "zh-Hans": "轮次提示", "en": "Turn notice" },
  "比分播報": { "zh-Hans": "比分播报", "en": "Score notice" },
  "取消計時": { "zh-Hans": "取消计时", "en": "Abort timer" },
  "已取消計時": { "zh-Hans": "已取消计时", "en": "Timer cancelled" },
  "開賽": { "zh-Hans": "开赛", "en": "Start match" },
  "手動中止": { "zh-Hans": "手动中止", "en": "Manual abort" },
  "手動移出": { "zh-Hans": "手动移出", "en": "Manual kick" },
  "其他指令": { "zh-Hans": "其他指令", "en": "Command" },
  "自動": { "zh-Hans": "自动", "en": "Auto" },
  "計畫": { "zh-Hans": "计划", "en": "Plan" },
  "自動進行中": { "zh-Hans": "自动进行中", "en": "Auto running" },
  "自動步驟進行中": { "zh-Hans": "自动步骤进行中", "en": "Auto step running" },
  "下一步：{{v0}}": { "zh-Hans": "下一步：{{v0}}", "en": "Next: {{v0}}" },
  "等待 BanchoBot 確認後核對房間": { "zh-Hans": "等待 BanchoBot 确认后核对房间", "en": "Wait for BanchoBot confirmation, then review room" },
  "自動計畫已中斷": { "zh-Hans": "自动计划已中断", "en": "Auto plan interrupted" },
  "請核對房間設定並手動接管剩餘步驟": { "zh-Hans": "请核对房间设置并手动接管剩余步骤", "en": "Check room settings and take over remaining steps manually" },
  "房間 History 連結不符": { "zh-Hans": "房间 History 链接不符", "en": "Room history link mismatch" },
  "請核對房間編號並避免送出錯誤指令": { "zh-Hans": "请核对房间编号并避免发送错误指令", "en": "Verify the room ID before sending commands" },
  "有未核對的操作結果": { "zh-Hans": "有未核对的操作结果", "en": "Unreviewed operation outcome" },
  "請核對 BanchoBot 回覆並確認是否需手動補發": { "zh-Hans": "请核对 BanchoBot 回复并确认是否需手动补发", "en": "Check BanchoBot replies and decide whether to resend manually" },
  "請核對 BanchoBot 錯誤訊息並手動修正指令": { "zh-Hans": "请核对 BanchoBot 错误消息并手动修正指令", "en": "Check the BanchoBot error and send a corrected command manually" },
  "請核對已撤回的 BP 與目前地圖／Mods": { "zh-Hans": "请核对已撤回的 BP 与当前地图／Mods", "en": "Check the withdrawn BP and current map/Mods" },
  "請確認是否需要重賽、換圖或重新開賽": { "zh-Hans": "请确认是否需要重赛、换图或重新开赛", "en": "Check whether a rematch, map change, or restart is needed" },
  "請核對房間狀態並決定是否手動接管": { "zh-Hans": "请核对房间状态并决定是否手动接管", "en": "Check room state and decide whether to intervene manually" },
  "無需手動介入": { "zh-Hans": "无需手动介入", "en": "No manual action" },
  "比賽進行中": { "zh-Hans": "比赛进行中", "en": "Match in progress" },
  "等待譜面結束後記錄比分": { "zh-Hans": "等待谱面结束后记录比分", "en": "Wait for map completion, then record the score" },
  "待命": { "zh-Hans": "待命", "en": "Idle" },
  "尚未執行房內指令": { "zh-Hans": "尚未执行房内指令", "en": "No room commands yet" },
  "可先讀取設定、核對裁判名單或連接網站 IRC": { "zh-Hans": "可先读取设置、核对裁判名单或连接网站 IRC", "en": "Read settings, check referees, or connect website IRC" },
  "按流程進行": { "zh-Hans": "按流程进行", "en": "On track" },
  "等待自動換圖與下一輪次計時": { "zh-Hans": "等待自动换图与下一轮次计时", "en": "Waiting for auto map change and next-turn timer" },
  "等待自動換圖、套用 Mods 與準備計時": { "zh-Hans": "等待自动换图、应用 Mods 与准备计时", "en": "Waiting for auto map, Mods, and preparation timer" },
  "賽程已完成": { "zh-Hans": "赛程已完成", "en": "Series complete" },
  "核對最終比分後可關閉房間（!mp close）": { "zh-Hans": "核对最终比分后可关闭房间（!mp close）", "en": "Verify the final score, then close the room (!mp close)" },
  "已進入決勝圖輪次": { "zh-Hans": "已进入决胜图轮次", "en": "Tiebreaker round" },
  "等待決勝圖選圖、Mods 與全員就緒": { "zh-Hans": "等待决胜图选图、Mods 与全员就绪", "en": "Waiting for tiebreaker map, Mods, and players ready" },
  "等待隊伍完成下一輪 BP 或準備": { "zh-Hans": "等待队伍完成下一轮 BP 或准备", "en": "Waiting for the next BP action or team preparation" },
  "等待回執": { "zh-Hans": "等待回执", "en": "Awaiting reply" },
  "換圖指令待核對": { "zh-Hans": "换图指令待核对", "en": "Map command pending" },
  "換圖已核對": { "zh-Hans": "换图已核对", "en": "Map confirmed" },
  "等待 BanchoBot 確認換圖，接著套用 Mods": { "zh-Hans": "等待 BanchoBot 确认换图，接着应用 Mods", "en": "Wait for map confirmation, then apply Mods" },
  "下一步：套用並核對 Mods": { "zh-Hans": "下一步：应用并核对 Mods", "en": "Next: apply and verify Mods" },
  "Mods 指令待核對": { "zh-Hans": "Mods 指令待核对", "en": "Mods command pending" },
  "請人工核對玩家個人 Mods，全員就緒後開賽": { "zh-Hans": "请人工核对玩家个人 Mods，全员就绪后开赛", "en": "Verify individual player Mods manually, then start when ready" },
  "等待 BanchoBot 確認 Mods，接著準備計時": { "zh-Hans": "等待 BanchoBot 确认 Mods，接着准备计时", "en": "Wait for Mods confirmation, then preparation timer" },
  "等待準備計時與全員就緒，確認後開賽": { "zh-Hans": "等待准备计时与全员就绪，确认后开赛", "en": "Wait for prep timer and all players ready, then start" },
  "請核對是否介入": { "zh-Hans": "请核对是否介入", "en": "Check intervention" },
  "倒數計時已結束": { "zh-Hans": "倒数计时已结束", "en": "Countdown finished" },
  "請核對玩家狀態，決定是否開賽或裁定": { "zh-Hans": "请核对玩家状态，决定是否开赛或裁定", "en": "Check player readiness to decide whether to start or rule" },
  "計時指令待核對": { "zh-Hans": "计时指令待核对", "en": "Timer command pending" },
  "等待倒數結束或玩家全員就緒": { "zh-Hans": "等待倒数结束或玩家全员就绪", "en": "Wait for timer end or all players ready" },
  "所有玩家已準備就緒": { "zh-Hans": "所有玩家已准备就绪", "en": "All players ready" },
  "核對地圖、Mods 與陣容後發送 !mp start": { "zh-Hans": "核对地图、Mods 与阵容后发送 !mp start", "en": "Verify map, Mods, and roster, then send !mp start" },
  "本張譜面已結束": { "zh-Hans": "本张谱面已结束", "en": "Map finished" },
  "請在 OCLR 面板記錄比分並核對下一輪次": { "zh-Hans": "请在 OCLR 面板记录比分并核对下一轮次", "en": "Record the score in the OCLR panel and verify the next turn" },
  "開賽倒數中": { "zh-Hans": "开赛倒数中", "en": "Start countdown" },
  "開賽指令待核對": { "zh-Hans": "开赛指令待核对", "en": "Start command pending" },
  "等待進入比賽；如需取消可使用 !mp aborttimer": { "zh-Hans": "等待进入比赛；如需取消可使用 !mp aborttimer", "en": "Waiting for match start; use !mp aborttimer to cancel" },
  "房間設定待核對": { "zh-Hans": "房间设置待核对", "en": "Room setup pending" },
  "核對房名、模式與裁判名單後邀請玩家": { "zh-Hans": "核对房名、模式与裁判名单后邀请玩家", "en": "Verify room name, mode, and referees, then invite players" },
  "玩家指令待核對": { "zh-Hans": "玩家指令待核对", "en": "Player command pending" },
  "核對兩隊到場與槽位後進入 BP 流程": { "zh-Hans": "核对两队到场与槽位后进入 BP 流程", "en": "Verify both rosters and slots before starting BP" },
  "請核對狀態": { "zh-Hans": "请核对状态", "en": "Check status" },
  "請核對房間目前狀態後再繼續操作": { "zh-Hans": "请核对房间当前状态后再继续操作", "en": "Check current room state before continuing" },
  "可核對房間設定並繼續下一步操作": { "zh-Hans": "可核对房间设置并继续下一步操作", "en": "Check room settings and continue to the next step" },
  "指令進度與介入提示": { "zh-Hans": "指令进度与介入提示", "en": "Command progress and intervention status" },
  "指令圖例": { "zh-Hans": "指令图例", "en": "Legend" },
  "指令顏色圖例": { "zh-Hans": "指令颜色图例", "en": "Command color legend" },
  "粗左框為送出指令，淺底框為 BanchoBot 回執；紅框或提醒標籤表示需手動核對或介入。": { "zh-Hans": "粗左框为发出指令，浅底框为 BanchoBot 回执；红框或提醒标签表示需手动核对或介入。", "en": "Bold left border marks sent commands; soft box marks BanchoBot receipts; red frame or alert badge signals manual review or intervention." },
  "快捷指令": { "zh-Hans": "快捷指令", "en": "Quick commands" },
  "倒數計時器": { "zh-Hans": "倒计时", "en": "Timers" },
  "房間控制": { "zh-Hans": "房间控制", "en": "Room controls" },
  "整場比賽完成後才能關閉房間。": { "zh-Hans": "整场比赛完成后才能关闭房间。", "en": "Complete the series before closing the room." },
  "自訂指令": { "zh-Hans": "自定义指令", "en": "Custom commands" },
  "主題": { "zh-Hans": "主题", "en": "Theme" },
  "介面主題": { "zh-Hans": "界面主题", "en": "Interface theme" },
  "淺色": { "zh-Hans": "浅色", "en": "Light" },
  "深色": { "zh-Hans": "深色", "en": "Dark" }
}
