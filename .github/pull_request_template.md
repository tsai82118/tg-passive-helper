# Pull Request

## 1. 變更摘要 / Summary

<!-- 請簡述此 PR 解決的 Web A/K 適配、同源下載、OPFS／硬碟直寫、t.me 跳轉、保護解鎖、跨版記憶或文件問題，以及主要變更內容。 -->

<!-- Briefly describe the Web A/K adapter, same-origin download, OPFS/disk-streaming, t.me redirect, unlock, cross-client memory, or documentation issue addressed by this PR and summarize the main changes. -->

## 2. 變更類型 / Type of Change

- [ ] Web A（`/a/`）／Web K（`/k/`）雙版適配器、燈箱、限時動態或 `:modal` top-layer 偵測
  - Web A (`/a/`) / Web K (`/k/`) dual adapters, lightbox, stories, or `:modal` top-layer detection
- [ ] 純同源 Service Worker Range 下載、64MB 三層自適應硬碟直寫（File System Access / OPFS / Memory）或暫存回收
  - Same-origin Service Worker Range streaming, 64 MB 3-tier adaptive disk streaming (File System Access / OPFS / memory), or temp cleanup
- [ ] `t.me`／`telegram.me`／`telegram.dog` 自動跳轉、目標選擇器或 `?no_web_redirect`／`?stay` 旁路
  - `t.me` / `telegram.me` / `telegram.dog` auto-redirect, target selector, or `?no_web_redirect` / `?stay` bypass
- [ ] 可逆式保護解鎖、跨版已下載記憶、日期檔名清理或懸浮介面
  - Reversible protection unlock, unified cross-client downloaded history, date-stamped filename sanitization, or floating UI
- [ ] 安全性加固、文件、治理規範或其他維護工作
  - Security hardening, documentation, repository governance, or other maintenance work

## 3. 提交前檢查 / Pre-submission Checklist

- [ ] 確認**維持純被動與零憑證存取**：未新增自動 MTProto 請求、背景抓紀錄或背景預抓；未讀取／匯出 Telegram Auth Key、Cookie 或 Session（`dc*_auth_key`、`user_auth`、`tt-global-state`、`stel_ssid` 等）；未繞過伺服器端權限、登入驗證、邀請或付費頻道限制。
  - Verified **passive-first and zero credential access**: no automatic MTProto calls, background scraping, or prefetching; no reading/exporting of Telegram auth keys, cookies, or sessions; no bypassing server-side permissions, login gates, invite requirements, or paid channels.

- [ ] 確認**零遙測、零 `@connect` 與純同源限制**：未引入第三方伺服器、`GM_xmlhttpRequest`、`GM_download`、`GM_openInTab` 或任何 `@connect`；媒體下載維持僅限 `web.telegram.org` 同源 `sameOriginFetch`；`t.me` 跳轉維持 100% 純本機網址轉換至 `https://web.telegram.org/a/...` 或 `/k/...`。
  - Verified **zero telemetry, zero `@connect`, and same-origin only**: no third-party servers, `GM_xmlhttpRequest`, `GM_download`, `GM_openInTab`, or `@connect`; media fetches stay strictly same-origin on `web.telegram.org`; `t.me` redirects stay 100% client-side targeting `https://web.telegram.org/a/...` or `/k/...`.

- [ ] 確認相容 **Trusted Types CSP**：未引入 `DOMParser`、`innerHTML`、`outerHTML`、`insertAdjacentHTML`、`document.write`、`eval` 或 `new Function`。
  - Verified **Trusted Types CSP compatibility**: no `DOMParser`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, or `new Function` introduced.

- [ ] 確認維持純 **MIT Clean-Room 授權邊界**、保留 64MB 三層寫入器與 OPFS 配額保護／自動回收／30 分鐘殘留掃描、保護解鎖維持僅作用於 `PROTECTED_SCOPE_SELECTOR` 且可逆，並已通過語法檢查（`node --check .\tg-passive-helper.user.js`）。
  - Verified pure **MIT clean-room boundary**, preserved 64 MB 3-tier disk streaming & OPFS quota/cleanup lifecycle, kept protection unlock scoped to `PROTECTED_SCOPE_SELECTOR` and reversible, and passed syntax check (`node --check .\tg-passive-helper.user.js`).

- [ ] 確認檔案編碼為 **UTF-8（無 BOM）+ LF**，且未夾帶 `.html` 抓檔、`*.user.txt`、Telegram 金鑰／Cookie、私密頻道 ID／邀請連結（`t.me/+...`）、個人電話／帳號、匯出紀錄 JSON 或硬編碼本機路徑（`C:\Users\...`）。
  - Verified all files use **UTF-8 (without BOM) + LF**, and no `.html` captures, `*.user.txt`, Telegram keys/cookies, private channel IDs/invite hashes (`t.me/+...`), phone numbers/handles, exported JSON backups, or hardcoded local paths (`C:\Users\...`) are included.

- [ ] 若變更涉及功能、常數或公開文案，已同步更新 `README.md`、`README.en.md` 與 `CHANGELOG.md`。
  - Updated `README.md`, `README.en.md`, and `CHANGELOG.md` as needed for feature, constant, or copy changes.

## 4. 其他說明 / Additional Notes

<!-- 如有測試環境（瀏覽器、腳本管理器版本、Web A / Web K、一般或無痕視窗）、已知限制或補充說明，請填寫於此。 -->

<!-- Include test environment details (browser, userscript manager version, Web A / Web K, normal or private/incognito window), known limitations, or additional notes here. -->
