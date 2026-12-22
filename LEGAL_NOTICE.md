# 法律聲明、使用責任與免責條款 / Legal Notice, User Responsibilities and Disclaimer

## 1. 獨立開源專案 / Independent Open-Source Project

本專案為獨立開發及維護的第三方開源工具，與 Telegram（Telegram FZ-LLC、Telegram Messenger Inc.）或其任何關係企業、子公司及授權合作夥伴均無任何隸屬、贊助、認可或官方合作關係。

Telegram、`t.me` 及其相關商標與服務名稱均屬其各自權利人所有。

This is an independently developed and maintained third-party open-source project. It is not affiliated with, sponsored, endorsed by, or officially associated with Telegram, Telegram FZ-LLC, Telegram Messenger Inc., or any of their affiliates, subsidiaries, or authorized partners.

Telegram, `t.me`, and related trademarks and service names remain the property of their respective owners.

## 2. 平台規範與存取限制 / Platform Terms and Access Restrictions

本工具採用純被動 DOM 讀取、同源 Service Worker 串流存取、純本機 `t.me` 網址轉換跳轉，以及可逆式前端介面保護解鎖，目的在於減少不必要的額外請求並改善使用者本機瀏覽體驗。

但被動讀取、同源請求、`t.me` 網址轉換、前端介面調整或使用者手動觸發的操作，均不代表已取得 Telegram 的明示授權，亦不保證符合其所有服務條款、群組／頻道規範、技術限制或其他適用政策。

使用者應自行確認並遵守當地法律、Telegram 服務條款及其他適用規範。

This tool uses passive DOM reading, same-origin Service Worker streaming, client-side `t.me` URL redirection, and reversible UI-level protection unlock to avoid unnecessary extra requests and improve local browsing usability.

However, passive reading, same-origin requests, URL redirection, client-side UI adjustments, and user-initiated actions do not constitute authorization from Telegram, nor do they guarantee compliance with applicable platform terms, group/channel rules, technical restrictions, or policies.

Users are solely responsible for ensuring that their use complies with applicable laws, Telegram's Terms of Service, and other relevant requirements.

## 3. 著作權、受保護內容與使用責任 / Copyright, Restricted Content and User Responsibilities

本工具**僅在使用者自身已登入的瀏覽器會話中，針對頁面已載入及已渲染之媒體提供本機檢視／下載輔助功能**，不會、亦不提供任何繞過 Telegram 伺服器端權限驗證、登入限制、邀請連結要求或付費頻道存取控制之機制。

本工具不授予使用者任何第三方圖片、影片、GIF、限時動態、文字或其他媒體內容的著作權、授權或其他智慧財產權。

使用者必須自行確認其下載、複製、保存、修改、公開展示、散布或其他利用行為具有適當的權利依據、權利人同意或符合頻道／群組規範。未經授權不得用於侵權散布、隱私侵害、未經許可的商業利用或其他違法用途。

個人備份、研究或教育用途本身，不當然代表所有複製及使用行為均符合適用法律或平台規範。

This tool **operates strictly client-side on media already rendered in the user's own authenticated browser session**. It does not bypass Telegram server-side access controls, login gates, invite requirements, or paid channels.

This tool does not grant users any copyright, license, or other intellectual property rights in third-party photos, videos, GIFs, stories, text, or other media.

Users are solely responsible for ensuring that downloading, copying, storage, modification, redistribution, or other use of media complies with copyright, privacy laws, rights-holder permissions, and channel/group rules. Unauthorized redistribution, privacy violations, commercial exploitation, or other unlawful uses are not permitted.

Personal backup, research, or educational purposes do not automatically make every act of reproduction or use lawful.

## 4. 帳號安全與使用風險 / Account Security and Usage Risks

本專案不保證 Telegram 帳號不會因使用本工具而受到頻率限制（Flood Wait）、功能限制、驗證要求、暫時或永久停權或其他平台執行措施。

使用者應自行評估相關風險，並對其帳號及操作行為負責。

This project does not guarantee that a Telegram account will remain free from rate limits (flood waits), feature restrictions, verification challenges, temporary or permanent suspension, or other platform enforcement actions.

Users are responsible for evaluating these risks and for their own account activity.

## 5. 隱私與資料處理 / Privacy and Data Handling

本工具**不使用開發者自有伺服器進行遙測、分析統計或雲端資料收集，亦不宣告任何 `@connect` 跨網域權限**。

本機已下載標記、偏好設定及懸浮視窗位置僅儲存在使用者的瀏覽器腳本管理器空間；大檔串流暫存僅使用瀏覽器本機同源 OPFS 目錄（`tg_passive_helper_tmp`），並於匯出完成後自動延遲回收與於啟動時清理超過 30 分鐘的殘留檔案。

但使用者應注意：

- `📋 報告` 內容可能包含頻道名稱、Peer ID、訊息 ID、媒體識別碼（`docKey`）及串流連結。
- JSON 備份檔案可能包含本機保存的已下載紀錄清單及頻道名稱。
- 使用者自行複製、匯出、上傳或分享上述資料前，應先移除任何 Telegram 認證金鑰（`dc1_auth_key`–`dc5_auth_key`、`user_auth`）、Cookie（`stel_ssid`、`stel_token`、`tgme_sync`）、私密頻道 ID、邀請連結（`t.me/+...`）、電話號碼及其他個人敏感資訊。

本工具不保證使用者的瀏覽器、腳本管理器、作業系統或其他第三方軟體不會存取相關資料。

This tool **does not use developer-operated servers for telemetry, analytics, or cloud data collection, and declares zero `@connect` cross-origin permissions**.

Local downloaded badges, preferences, and floating panel coordinates are stored solely within your browser's userscript manager storage. Temporary large-file streaming data uses only same-origin browser OPFS storage (`tg_passive_helper_tmp`), which is automatically cleaned up after download and swept of stale files older than 30 minutes on startup.

However, users should be aware that:

- `📋 報告` reports may contain chat titles, Peer IDs, message IDs, `docKey` identifiers, and stream URLs.
- JSON backups may contain locally stored downloaded history and chat titles.
- Users should remove any Telegram auth keys (`dc1_auth_key`–`dc5_auth_key`, `user_auth`), cookies (`stel_ssid`, `stel_token`, `tgme_sync`), private channel IDs, invite hashes (`t.me/+...`), phone numbers, and other personal data before copying, exporting, uploading, or sharing these materials.

This project does not guarantee the security of the user's browser, userscript manager, operating system, or other third-party software.

## 6. 免責與責任限制 / Disclaimer and Limitation of Liability

本軟體依 MIT License 以「現狀」（AS IS）提供，不提供任何明示或默示保證，包括但不限於適售性、特定用途適用性、正確性、持續可用性及不侵權保證。

開發者不保證本工具能持續相容於 Telegram Web A／Web K 未來的 DOM 結構、Service Worker 端點、`t.me` 路由格式，或瀏覽器對 OPFS／File System Access API 的行為變更。

在適用法律允許的最大範圍內，開發者不對因使用、無法使用或不當使用本工具所產生的直接、間接、附帶、特殊或衍生性損害承擔責任。

本條款不排除或限制適用法律明確規定不得排除或限制的責任。

The software is provided under the MIT License on an "AS IS" basis, without warranties of any kind, express or implied, including but not limited to merchantability, fitness for a particular purpose, accuracy, continuous availability, and non-infringement.

The developer does not guarantee continued compatibility with future changes to Telegram Web A/K DOM structures, Service Worker endpoints, `t.me` routing rules, or browser OPFS/File System Access API implementations.

To the maximum extent permitted by applicable law, the developer shall not be liable for direct, indirect, incidental, special, or consequential damages arising from the use, inability to use, or misuse of this software.

Nothing in this section excludes or limits liability that cannot lawfully be excluded or limited under applicable law.

## 7. 授權範圍 / License Scope

本專案原始碼採用標準 MIT License，且為純原生從零實作，不包含其他第三方開源專案之程式碼。

MIT License 僅適用於本專案依法有權授權的程式碼及文件，不包含 Telegram 或其他第三方所擁有的商標、圖片、影片、音訊、媒體資料及其他智慧財產權。

The source code of this project is distributed under the pure MIT License and is independently written without third-party vendored code.

The MIT License applies only to the code and documentation that this project is legally entitled to license. It does not cover trademarks, images, videos, audio, media data, or other intellectual property owned by Telegram or other third parties.
