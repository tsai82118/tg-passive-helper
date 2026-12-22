# Security Policy

# 安全性政策

## 1. Scope of This Repository / 本專案的安全維護範圍

本專案僅維護 **`tg-passive-helper.user.js` 瀏覽器腳本本體與相關文件**。本專案不負責修復 Telegram 平台／網頁版客戶端、瀏覽器或腳本管理器（Tampermonkey / Violentmonkey）本身的安全漏洞。

This repository maintains **the `tg-passive-helper.user.js` userscript and its documentation only**. It is not responsible for fixing security vulnerabilities in Telegram, web browsers, or userscript managers (Tampermonkey / Violentmonkey).

### 1.1 請回報給本專案的安全性問題 / Report to This Repository

以下類型的安全問題屬於本專案的維護範圍：

The following security issues fall within the scope of this repository:

- **DOM / XSS 與 Trusted Types CSP 風險：** 網頁訊息文字、頻道名稱或 URL 參數未經安全處理，導致指令碼注入或 CSP 違規。
  - **DOM / XSS and Trusted Types CSP risks:** Untrusted page text, chat titles, or URL parameters handled unsafely in the DOM or causing CSP violations.
- **`t.me` 跳轉開放重導向／URL 注入風險：** `parseTmeUrlToTarget()` 或跳轉邏輯未能將目的地嚴格限制於 `https://web.telegram.org/a/...` 或 `https://web.telegram.org/k/...`，導致任意網域導向或畸形 `tg://` 參數注入。
  - **`t.me` redirect open-redirect / URL injection flaws:** `parseTmeUrlToTarget()` or redirect logic failing to restrict targets strictly to `https://web.telegram.org/a/...` or `https://web.telegram.org/k/...`, or allowing malformed `tg://` parameter injection.
- **權限越界與資料外洩：** 非預期的外部網路連線、新增 `@connect` 或 `GM_xmlhttpRequest`、或任何讀取／外傳 Telegram 授權金鑰、Cookie 或 Session 的行為。
  - **Privilege or data leakage:** Unexpected outbound requests, newly introduced `@connect` or `GM_xmlhttpRequest` usage, or unintended access/exposure of Telegram auth keys, cookies, or session data.
- **OPFS / File System Access 暫存與檔名清理漏洞：** 暫存檔未正確清理、異常副檔名／惡意頻道名稱繞過清理或長度限制（`MAX_FILENAME_LEN`），造成路徑遍歷或磁碟空間洩漏。
  - **OPFS / File System Access temp-file and filename sanitization flaws:** Leaked temporary files or adversarial chat titles/extensions bypassing sanitization or length caps (`MAX_FILENAME_LEN`).

### 1.2 請直接回報上游的安全性問題 / Report Upstream Vulnerabilities

若漏洞源自上游工具或平台本身，請優先通報對應上游安全團隊：

Security vulnerabilities originating in upstream tools or platforms should be reported to their respective security teams:

- **Telegram Security:** `security@telegram.org` / https://telegram.org/privacy
- **Tampermonkey Security:** https://github.com/Tampermonkey/tampermonkey/security
- **Violentmonkey Security:** https://github.com/violentmonkey/violentmonkey/security

## 2. Reporting a Vulnerability / 漏洞回報方式

**請勿在公開 Issues、Discussions 或 Pull Requests 揭露尚未修復的安全漏洞細節、概念驗證程式碼或可直接利用的攻擊方式。**

**Please do not disclose details of unpatched security vulnerabilities, proof-of-concept exploits, or directly exploitable payloads in public Issues, Discussions, or Pull Requests.**

本專案使用 GitHub Private Vulnerability Reporting 接收私下漏洞回報：

This project uses GitHub Private Vulnerability Reporting for confidential disclosures:

1. 前往本倉庫的 **Security → Advisories**。
2. 選擇 **Report a vulnerability**。
3. 提供漏洞影響範圍、受影響版本、重現步驟與建議修補方向。

1. Navigate to this repository's **Security → Advisories** page.
2. Select **Report a vulnerability**.
3. Include the vulnerability's impact, affected versions, reproduction steps, and suggested remediation if available.

**請務必從回報內容與日誌中移除所有 Telegram 認證金鑰（`dc1_auth_key`–`dc5_auth_key`、`user_auth`）、Cookie（`stel_ssid`、`stel_token`、`tgme_sync`）、私密頻道 ID、邀請連結（`t.me/+...`）、電話號碼與個人敏感資訊。**

**Always redact all Telegram auth keys (`dc1_auth_key`–`dc5_auth_key`, `user_auth`), cookies (`stel_ssid`, `stel_token`, `tgme_sync`), private channel IDs, invite hashes (`t.me/+...`), phone numbers, and personal data from reports and logs.**

所有回報均會由維護者盡力審查與調查，但本專案不保證特定的回應或修復時限。

All reports will be reviewed and investigated by the maintainer on a best-effort basis. No specific response or remediation timeframe is guaranteed.

## 3. Supported Versions / 支援版本

本專案僅以 `main` 分支最新發佈版本作為安全修復支援目標：

Security fixes are provided on a best-effort basis for the latest released version on `main` only:

| Version | Support status |
| --- | --- |
| Latest (`1.3.x` / `main`) | Supported on a best-effort basis |
| Older versions | Not supported |

建議使用者始終透過最新版本的 `tg-passive-helper.user.js` 保持更新。

Users are encouraged to stay updated with the latest release of `tg-passive-helper.user.js`.

---

Thank you for helping keep this project and its users safe.

感謝你協助維護本專案及使用者的安全。
