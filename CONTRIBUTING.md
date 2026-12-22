# Contributing to `tg-passive-helper`

感謝你對本專案的興趣！在開立 Issue 或提交 Pull Request 前，請先閱讀本文件，確認問題與變更是否符合本專案的維護範圍、安全原則與純 MIT 授權邊界。

Thank you for your interest in this project! Before opening an issue or submitting a pull request, please read this document to make sure your contribution aligns with the project's scope, safety principles, and clean-room MIT licensing boundary.

## 1. 維護範圍 / Project Scope

本倉庫**僅維護單檔純文字瀏覽器 UserScript (`tg-passive-helper.user.js`) 與相關文件**，包含：

This repository maintains **the single-file plain-text UserScript (`tg-passive-helper.user.js`) and its documentation only**, including:

- Telegram Web A（`/a/`）與 Web K（`/k/`）雙版純被動 DOM 適配器（含 `:modal` top-layer 遷移、燈箱與限時動態偵測）。
  - Dual passive DOM adapters for Telegram Web A (`/a/`) and Web K (`/k/`), including `:modal` top-layer migration, lightbox, and story detection.
- 純同源 Service Worker Range 分段串流下載、64MB 三層自適應硬碟直寫引擎（File System Access / OPFS / Memory fallback）與暫存自動清理。
  - Strictly same-origin Service Worker Range streaming, the 64 MB 3-tier adaptive disk-streaming writer (File System Access / OPFS / memory fallback), and automatic temp cleanup.
- `t.me`／`*.t.me`／`telegram.me`／`telegram.dog` 純本機自動跳轉 Telegram Web、可逆式保護解鎖、跨版統一已下載記憶、日期檔名清理與 Telegram 藍懸浮介面。
  - Client-side `t.me` / `*.t.me` / `telegram.me` / `telegram.dog` auto-redirect to Telegram Web, reversible protection unlock, unified cross-client downloaded history, date-stamped filename sanitization, and Telegram-blue floating UI.

### Upstream software issues / 上游軟體問題

本專案**不負責修復 Telegram 平台／網頁版客戶端本身、瀏覽器或腳本管理器的問題**。若問題源於上游軟體，請向對應專案回報：

This project does **not** maintain or fix bugs in Telegram servers/web clients, web browsers, or userscript managers. Please report upstream issues directly to the relevant project:

- Telegram Bugs & Suggestions: https://bugs.telegram.org/
- Tampermonkey: https://github.com/Tampermonkey/tampermonkey/issues
- Violentmonkey: https://github.com/violentmonkey/violentmonkey/issues

## 2. Pull Request 規範 / Pull Request Guidelines

提交 PR 前，請確認符合以下所有核心守則：

Before submitting a pull request, please ensure all core principles below are preserved:

1. **堅守純被動與帳號安全原則。**
   不得新增自動 MTProto API 呼叫、背景聊天紀錄抓取或背景媒體預抓；絕不得讀取、匯出或外傳 Telegram 授權金鑰與 Session（如 `dc1_auth_key`–`dc5_auth_key`、`user_auth`、`tt-global-state`、`stel_ssid`、`stel_token`、`tgme_sync`、Cookie 或 IndexedDB/localStorage 憑證），亦不得繞過伺服器端權限、登入驗證、邀請限制或付費頻道。

   **Preserve passive-first defaults and account safety.**
   Do not add automatic MTProto API calls, background chat scraping, or background media prefetching. Never read, export, or transmit Telegram auth keys or session credentials (`dc1_auth_key`–`dc5_auth_key`, `user_auth`, `tt-global-state`, `stel_ssid`, `stel_token`, `tgme_sync`, cookies, or IndexedDB/localStorage sessions), and never bypass server-side permissions, login gates, invite requirements, or paid channels.

2. **維持零遙測、零 `@connect` 與純同源限制。**
   不得引入任何開發者後端、分析統計、`GM_xmlhttpRequest`、`GM_download`、`GM_openInTab` 或任何 `@connect` 宣告。所有媒體讀取必須維持透過 `sameOriginFetch` 僅限 `web.telegram.org` 同源；`t.me`／`telegram.me`／`telegram.dog` 跳轉必須維持 100% 純本機網址轉換至 `https://web.telegram.org/a/...` 或 `/k/...`。

   **Maintain zero telemetry, zero `@connect`, and strictly same-origin networking.**
   Do not add developer backends, analytics, `GM_xmlhttpRequest`, `GM_download`, `GM_openInTab`, or any `@connect` directives. Keep all media fetches strictly same-origin on `web.telegram.org` via `sameOriginFetch`, and keep `t.me` / `telegram.me` / `telegram.dog` redirects 100% client-side URL translation targeting `https://web.telegram.org/a/...` or `/k/...` only.

3. **維持 Trusted Types CSP 相容性與可逆式保護解鎖。**
   所有 UI 元素須使用 `document.createElement`、`textContent`、`style` 與 `append` 建構，絕不得引入 `innerHTML`、`outerHTML`、`insertAdjacentHTML`、`document.write`、`DOMParser`、`eval` 或 `new Function`。保護解鎖須嚴格限制於 `PROTECTED_SCOPE_SELECTOR` 並透過 `syncUnlockProtectionStyle()` 維持完全可逆。

   **Maintain Trusted Types CSP compatibility and reversible unlock.**
   Build all UI exclusively with `document.createElement`, `textContent`, `style`, and `append`. Never introduce `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `DOMParser`, `eval`, or `new Function`. Keep protection unlock scoped strictly to `PROTECTED_SCOPE_SELECTOR` and cleanly reversible via `syncUnlockProtectionStyle()`.

4. **確保硬碟串流完整性、OPFS 清潔與隱私衛生。**
   保留三層自適應寫入器（`direct` / `opfs` / `memory`）、`64MB` 門檻（`DISK_STREAM_THRESHOLD_BYTES`）、95% OPFS 配額防護、Firefox Xray `toLocalUint8Array` 安全轉換、中止即時清檔、自動延遲回收與 30 分鐘殘留掃描（`OPFS_STALE_MS`）。檔名須安全清理並限制於 `160` 字元以內。提交前請確認未夾帶 `.html` 抓檔、`*.user.txt`、Telegram 金鑰／Cookie、私密頻道 ID／邀請連結（`t.me/+...`）、個人手機號／帳號、匯出 JSON 紀錄或硬編碼本機路徑（`C:\Users\...`）。

   **Ensure disk-streaming integrity, OPFS hygiene, and privacy.**
   Preserve the 3-tier writer (`direct` / `opfs` / `memory`), 64 MB threshold (`DISK_STREAM_THRESHOLD_BYTES`), 95% OPFS quota guard, `toLocalUint8Array` Firefox Xray safety, abort cleanup, automatic delayed cleanup, and 30-minute stale sweep (`OPFS_STALE_MS`). Keep filenames sanitized and capped at `160` chars. Never commit `.html` captures, `*.user.txt`, Telegram keys/cookies, private channel IDs or invite hashes (`t.me/+...`), personal phone numbers/handles, exported JSON backups, or hardcoded local paths (`C:\Users\...`).

5. **維護純 MIT Clean-Room 授權邊界。**
   本專案採純標準 **MIT License**，禁止複製或混入任何授權不相容或具附加限制條款之第三方專案程式碼。

   **Preserve the clean-room MIT licensing boundary.**
   This repository is licensed under the pure **MIT License**. Do not copy or vendor code from license-incompatible or modified-license third-party projects.

6. **通過基本語法與編碼檢查。**
   所有文字檔案須為 UTF-8（無 BOM）＋ LF 換行；提交前請執行：

   **Pass basic syntax and encoding checks.**
   All text files must use UTF-8 (without BOM) and LF line endings. Verify syntax before committing:

   ```powershell
   node --check .\tg-passive-helper.user.js
   ```

## 3. 授權與第三方參考 / Licensing and Third-Party References

本專案採用 MIT License。若 PR 提交新功能或相容性修復，請確保為原創實作或明確符合 MIT 授權相容性，並維持清晰的出處說明。

This project is licensed under the MIT License. Any submitted contributions must be original clean-room implementations or demonstrably MIT-compatible with proper attribution.

---

感謝所有協助改善本專案的貢獻者！

Thank you for helping improve this project!
