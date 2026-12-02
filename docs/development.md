# 開發指南

開發環境、測試與打包操作。開始貢獻前請閱讀 [AGENTS.md](../AGENTS.md)；產品使用方式見 [README](../README.md)，架構與契約見 [文件索引](README.md)。

## 本機開發與執行

需要 Node.js 24+：

```sh
npm ci
npm run dev
```

建立並執行編譯後的版本：

```sh
npm run build
npm start
```

IRC 登入、網站投影與各平台的日誌保存方式見[裁判使用指南](user-guide.md)。記錄中心可依帳號或對話檢視、清除及匯出日誌，每次匯出最近 1,000 則以內的記錄。明確登出 IRC 會清除該帳號的日誌，正常退出程式則保留尚未到期的記錄。

網站關聯房間的一般玩家聊天可依 IRC 帳號加密保存。首次關聯時會清除無法辨識來源的舊記錄。場次資料、網站指令及這些房間的系統與機器人回覆均排除於日誌之外。本機另保存避免重複開房所需的記錄，以及使用者選擇保存的加密 IRC 憑證。詳見[記錄中心](m1/records-center.md)。

常用驗證與打包命令：

```sh
npm run typecheck
npm test
npm run test:ui
```

介面測試需要桌面顯示環境與本機 loopback 連線；Linux CI 使用 Xvfb。各平台打包命令為 `npm run package:win`、`npm run package:linux`、`npm run package:mac`，輸出於 `release/`；macOS 打包需在 macOS 執行。

Linux 的 `npm run package:linux` 會建置共用的 Electron 成品。CI 接著執行 `node scripts/archive-test-build.cjs` 和 `node scripts/create-installers.cjs`，生成 tar.gz、RPM 和 AppImage。兩個指令使用 `GITHUB_SHA` 記錄版本來源，Linux 建包需要 `rpmbuild`、`curl` 及 `desktop-file-validate`。詳見 [Release CI](release-ci.md)。

## 發布

推送與 `package.json` 版本相符的 `v*` tag，會觸發三平台測試、打包與校驗。從 v0.9.0 起，一般版本 tag 發佈為正式版（Latest），帶預發佈後綴的版本則發佈為 Pre-release。發佈要求 macOS Developer ID 簽章與 Apple 公證。手動 dry-run 可在發佈前執行建置驗證。詳見 [Release CI](release-ci.md)。

## 進度與驗證紀錄

- [持續開發紀錄](m1/issue-progress-2026-10-31.md)：逐項修正、驗證與待驗收條件。
- [剩餘工作](desktop-backlog.md)／[早期開發計畫](mvp-plan.md)：後續工作、歷史進度與依賴。
- [README 開發紀錄存檔](development-history.md)：由原 README 移出的歷史進度。

文件調整檢查連結、內容一致性與 `git diff --check` 即可。程式、IPC 或契約修改依 AGENTS.md 執行相關核心及 Electron 驗證；合成結果、真實服務驗證與提交對應的 CI 狀態分別記錄。
