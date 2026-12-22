# Changelog

## [1.3.1] - 2026-12-23
### Fixed
- **Greasy Fork 匯入字數相容性修正**：縮短 UserScript Metadata 的 `@name`（66 → 55 字元）、`@name:zh-CN`（67 → 56 字元）、`@name:en`（142 → 88 字元）與 `@description:en`（549 → 380 字元），確保全部語系之名稱與描述皆符合 Greasy Fork 匯入上限（`@name` ≤ 100 字元、`@description` ≤ 500 字元）；核心功能程式碼無變動。

## [1.3.0] - 2026-12-22
### Added
- **首次公開 GitHub 發佈（對齊姊妹專案 [`tsai82118/wb-passive-helper`](https://github.com/tsai82118/wb-passive-helper) 與 [`tsai82118/bili-passive-helper`](https://github.com/tsai82118/bili-passive-helper) 之純被動、零外部依賴與 100% Trusted Types 安全架構）**。
- **Telegram Web A（`/a/`）與 Web K（`/k/`）雙版純被動適配器**：依序偵測全螢幕燈箱（`#MediaViewer`／`.media-viewer-whole`）、限時動態（`#StoryViewer`／`#stories-viewer`）、手動鎖定訊息、滑鼠懸停訊息與視窗中央（`vh * 0.48`）最接近的媒體訊息；支援 Web A `:modal` top-layer 掛載遷移（`ensurePanelTopLayerHost()`），避免面板被燈箱或限時動態遮擋。
- **純同源 Service Worker Range 分段串流下載引擎**：所有讀取嚴格限縮於 `web.telegram.org` 同源 `fetch`（零 `@connect`、零跨網域請求），支援 `blob:`、`data:`、`/a/progressive/...` 與 `/k/stream/...`（含 Firefox `unsafeWindow`／`cloneInto` 404 備援）；影片分段請求（`Range: bytes=<offset>-`）校驗 HTTP `206` `Content-Range` 位移與長度（並相容 HTTP `200` `ReadableStream`），內建單段最多 3 次線性退避重試（`500 * attempt` ms）、`Content-Type`＋魔術位元組副檔名辨識（`jpg`/`png`/`webp`/`gif`/`mp4`/`mov`/`webm`）與 `AbortController` 即時中止。
- **64MB 三層自適應硬碟直寫引擎（`createAdaptiveStreamWriter`）**：
  - `direct`（Chrome/Edge 單一大檔 ≥ 64MB）：透過 `showSaveFilePicker` 直接寫入最終檔案，零暫存、記憶體佔用約 ~2MB。
  - `opfs`（Firefox 111+／Chrome／Edge／Safari）：預計或動態累積達 64MB 時自動升級至 OPFS 磁碟串流（`tg_passive_helper_tmp`），內建 `navigator.storage.estimate()` 95% 可用配額防護、Firefox Xray `toLocalUint8Array` 安全轉換、下載完成自動回收（`delayMs + 30s`）、中止即時清理與啟動後 30 分鐘過期暫存掃描（`OPFS_STALE_MS`）。
  - `memory`：小於 64MB 檔案或無痕視窗 OPFS 丟出 `SecurityError` 時自動優雅降級為記憶體組裝。
- **`t.me`／`*.t.me`／`telegram.me`／`telegram.dog` `document-start` 自動跳轉網頁版**：支援公開頻道／使用者／機器人、`/s/<user>`、`<user>.t.me`、貼文、論壇串、限時動態、相簿、Mini Apps、私密頻道與貼文（`/c/<id>`）、`/+<phone>`、`/+<invite>`、`/joinchat/`、`/addlist/`、`/addstickers/`、`/addemoji/`、`/boost/`、`/share` 與 `/msg/url`；自動略過 `?embed` 與系統路徑（`dl`、`apps`、`faq`、`privacy`、`tos`、`blog`、`auth`、`login`、`oauth` 等）；支援 `?no_web_redirect`／`?stay` 旁路顯示快捷列（`🌐 Web K 開啟`、`🌐 Web A 開啟`、`⚡ 啟用自動跳轉`），並可在選單切換自動（記憶上次 Web K/A）／固定 Web K／固定 Web A。
- **常駐下載進度狀態列與補救控制**：即時顯示進度條、自適應容量單位（`B`/`KB`/`MB`/`GB`）、滑動視窗速度推算、分段等待計時與完成總結；支援 **`⏹ 取消`**、OPFS 完成提示中的 **`🧹 立即清暫存`**，以及批次失敗時的 **`🔄 僅重試失敗項目`**。
- **可逆式保護解鎖（預設開啟）**：透過 `#tg-passive-unlock-style` 可逆樣式讓 Web A `.protector` 穿透與 Web A/K `.is-protected`／`.no-forwards` 文字可選取，並在 `PROTECTED_SCOPE_SELECTOR` 範圍內的捕獲階段解除 `contextmenu`／`dragstart`／`copy` 阻擋；可透過懸浮列 **`🔓 解鎖保護:開`／`🔒 關`** 或腳本選單隨時恢復 Telegram 原生狀態。
- **Web A ⇄ Web K 跨版統一已下載記憶與日期檔名**：正規化 `c:<ch>`／`g:<id>`／`u:<id>`、Web K 32 位元訊息 ID（`normalizeWebKMid`）與 `docKey`，上限 3000 筆並支援 JSON 匯出（`schema: 'tg-passive-helper-downloaded-v1'`）與時間戳合併匯入；檔名格式為 `Telegram_<頻道名>[_YYYYMMDD]_msg<ID>[_p序號].ext`（安全清理並限制於 160 字元）。
- **Telegram 藍可拖放懸浮介面與發佈文件**：採 Telegram 藍（`#3390ec`）配色、雙擊標題列重置位置、可收合為 `TG-A ⬇`／`TG-K ⬇`、100% 零 `innerHTML`；補齊 `@author`／`@license`／`@homepageURL`／`@supportURL`／`@downloadURL`／`@updateURL`／三語 `@description` 發佈 Metadata，以及完整雙語文件、法律／安全政策與 GitHub 社群模板。
