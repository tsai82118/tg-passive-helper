# Contributors / 貢獻者名單

## Project Maintainer / 專案作者與維護者

- **Peter Tsai ([`@tsai82118`](https://github.com/tsai82118))**
  - 專案發起、Passive-First 安全原則與 Telegram Web A / Web K / `t.me` 互動規格制定；承襲 [`wb-passive-helper`](https://github.com/tsai82118/wb-passive-helper) 與 [`bili-passive-helper`](https://github.com/tsai82118/bili-passive-helper) 之姊妹架構設計；實機測試驗證、跨版已下載記憶／64MB 硬碟直寫／`t.me` 自動跳轉需求提出及最終驗收。
  - Project originator and maintainer; defined the Passive-First safety principles and Telegram Web A / Web K / `t.me` interaction specs; designed the sister architecture lineage from [`wb-passive-helper`](https://github.com/tsai82118/wb-passive-helper) and [`bili-passive-helper`](https://github.com/tsai82118/bili-passive-helper); performed real-world testing, feature direction (unified A/K memory, 64 MB disk streaming, `t.me` auto-redirect), and final acceptance verification.

## AI Co-Authors & Engineering Assistants / AI 共同開發者

- **Google Gemini（AI 協作開發）**
  - 以純原生 JavaScript、零外部依賴、零 `@connect`、100% Trusted Types 安全（全程零 `innerHTML`）獨立實作 `tg-passive-helper.user.js`：包含 Web A/K 雙版純被動 DOM 適配器與 `:modal` top-layer 遷移、同源 Service Worker Range 分段串流下載、64MB 三層自適應硬碟直寫引擎（File System Access / OPFS / Memory fallback 與自動／手動清理）、`t.me`／`telegram.me`／`telegram.dog` `document-start` 自動跳轉網頁版、可逆式保護解鎖、A/K 跨版統一已下載記憶（上限 3000 筆與 JSON 匯出／合併）、精準日期檔名與 Telegram 藍可拖放懸浮介面。
  - Implemented `tg-passive-helper.user.js` clean-room in pure vanilla JS (zero external dependencies, zero `@connect`, 100% Trusted Types safe without `innerHTML`): dual Web A/K passive DOM adapters with `:modal` top-layer migration, same-origin Service Worker Range streaming, 64 MB 3-tier adaptive disk-streaming engine (File System Access / OPFS / memory fallback with auto/manual cleanup), `t.me` / `telegram.me` / `telegram.dog` `document-start` auto-redirect, reversible protection unlock, unified cross-client downloaded history (3,000 cap with JSON export/merge), date-stamped filenames, and Telegram-blue draggable UI.

- **Antigravity (Google DeepMind)**
  - 參考姊妹專案 `bili-passive-helper` 補齊 `tg-passive-helper.user.js` 發佈 Metadata 標頭（`@author`、`@license`、`@homepageURL`、`@supportURL`、`@downloadURL`、`@updateURL` 與三語 `@description`），撰寫完整雙語文件、法律／安全政策、GitHub 社群模板，並執行語法、編碼（UTF-8 無 BOM + LF）、Trusted Types 與隱私稽核。
  - Aligned `tg-passive-helper.user.js` release metadata headers (`@author`, `@license`, `@homepageURL`, `@supportURL`, `@downloadURL`, `@updateURL`, and trilingual `@description` fields) against `bili-passive-helper`, authored bilingual documentation, legal/security policies, and GitHub community templates, and executed syntax, encoding (UTF-8 no-BOM + LF), Trusted Types, and privacy audits.

- **OpenCode / Meta Muse Ember 1.1**
  - 負責依據 `AGENTS.md` 進行發佈前最終檢核、Git 倉庫初始化、Commit／Push 推送與 GitHub Release 發佈作業。
  - Handles final pre-publish verification against `AGENTS.md`, local Git repository initialization, commit/push workflows, and GitHub release publishing.

> **Attribution Note:** AI-assisted commits in this repository may include the following trailers for transparent attribution and GitHub UI recognition (use only trailers matching the tools that actually contributed to a given commit):
> - `Co-authored-by: gemini-code-assist[bot] <176961590+gemini-code-assist[bot]@users.noreply.github.com>`
> - `Co-authored-by: gemini-cli[bot] <218312386+gemini-cli[bot]@users.noreply.github.com>`
> - `Co-authored-by: Antigravity (Google DeepMind) <noreply@google.com>`
> - `Co-authored-by: opencode-agent[bot] <219766164+opencode-agent[bot]@users.noreply.github.com>`
> - `Co-authored-by: Meta Muse Ember 1.1 <noreply@meta.ai>`

## Architectural Lineage, Ecosystem & License Boundary Audit / 專案關聯與授權邊界稽核

| 專案 / 工具 (Project / Tool) | 關聯性質 (Relationship) | 是否含其程式碼 (Vendored Code) | 授權影響 (License Impact) |
| :--- | :--- | :--- | :--- |
| **[tsai82118/wb-passive-helper](https://github.com/tsai82118/wb-passive-helper)** | 架構原型與姊妹專案（Passive-First、進度狀態列、失敗重試、已下載記憶與懸浮列 UX） | 同作者架構延伸 | 同為純 **MIT License** |
| **[tsai82118/bili-passive-helper](https://github.com/tsai82118/bili-passive-helper)** | 姊妹專案與文件／倉庫治理模板參考（`AGENTS.md`、雙語政策與 GitHub Templates 結構） | 同作者治理模板延伸 | 同為純 **MIT License** |

- **授權純淨聲明 / Clean-Room License Statement**:
  - 本專案以純 **MIT License** 發佈，未引用或複製任何第三方開源專案程式碼；所有模組皆以純原生 JavaScript 從零獨立實作。
  - This project is released under pure **MIT License** with zero third-party code copied or vendored; all modules are implemented clean-room from scratch in vanilla JavaScript.
