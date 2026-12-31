# Changelog

## [1.4.0] - 2026-12-31
### Fixed
- **Telegram Web A 原圖自動升級引擎（解決聊天流僅抓到 800px 預覽圖）**：強化 `adapterA.parseMediaUnit` 解析 `.media-inner` 的 `--media-width` 與 `--media-aspect-ratio` 推算真實原圖尺寸並標記 `isPreviewOnly`（瀏覽懸停階段維持 100% 純被動、不開啟燈箱）；僅在使用者按下另存按鈕時按需透過 `resolveWebAFullResPhoto()` 開啟 `#MediaViewer` 等候高畫質原圖替換完成（達標即退／升級穩定 200ms／8000ms 逾時安全降級提醒），在關閉燈箱前立即 fetch 讀出 Blob 防止 `blob:` 提前釋放，並於 `finally` 保證關閉腳本開啟的燈箱與還原 `#tg-passive-helper-root` 掛載。新增工作階段快取（`webAFullResCache`，上限 300 筆）、手動燈箱 3000ms 競態等待（不自動關閉使用者開啟的燈箱）與可切換選單項目 **`🖼️ Web A 另存自動透過燈箱抓取原圖`**（儲存鍵 `tg_web_a_auto_fullres_v1`，預設開啟）；Web K 既有聊天流原圖下載行為維持不變。
- **Telegram Web K 燈箱原圖定位與日期解析修復**：重寫 `adapterK.detectViewer` 依序鎖定 `.media-viewer-mover.center`／`.media-viewer-mover.active`／`.media-viewer-mover-wrapper.is-open .media-viewer-mover`（絕不 fallback 至包含 `.media-viewer-album-thumbs` 的整個容器），明確排除底部相簿縮圖列，改依像素面積排序並不再誤濾主圖 `img.thumbnail`；複製 `.media-viewer-date` 移除 `.media-viewer-date-extra` 與 `.media-viewer-date-dot` 計數器前綴；同時於 Web K 泡泡選擇器排除 `:not(.is-sponsored)` 廣告泡泡。
- **徹底修復 Web A 與 Web K 雙邊右鍵穿透與複製解鎖**：重寫 `UNLOCK_CSS` 穿透 `.protector`、Web A 聊天流預覽 `<canvas>`/`<img>`/`.icon-play` 及 Web K `canvas.canvas-thumbnail`/`canvas.thumbnail` 預覽疊層（保留 Web K `.media-viewer-mover img.thumbnail` 可命中），壓過 `#MediaViewer .is-protected` 與 `.media-viewer-whole.no-forwards img` 等限制，並以 `html body` 高特異性解鎖 `#MediaViewer` 說明文、`#RightColumn .Media`、Web K 容器級 `.no-forwards`、`[data-message-text-source]` 與 `.translatable-message` 文字選取；`syncUnlockProtectionStyle()` 改為維護單一 `<style id="tg-passive-unlock-style">` 並保持置於 `<head>` 尾端以覆蓋延遲載入的樣式 chunk；全部攔截監聽改綁於 `window` capture 階段並使用 `stopImmediatePropagation()`（涵蓋 `contextmenu`、`mousedown`/`mouseup` 僅右鍵、`dragstart`、`copy`、`cut`、`selectstart`、`Ctrl/Cmd+C` `keydown`，並排除 `.zoom-container` 控制區），相容 Firefox `Text` 節點與 `elementsFromPoint` 穿透偵測，同時保留非保護區／未選取文字區之原生 Telegram 右鍵選單與任意位置 `Alt + 右鍵` 原生選單逃生門。
- **雙版燈箱選擇器、日期解析與訊息關聯修復**：Web A 燈箱補上 `.SenderInfo .title`、`.SenderInfo .date` 與 `.MediaViewerFooter .media-text` 選擇器；強化 `parseTgDateCompact()` 自動剝除開頭計數器（如 `591 of 613`）與結尾時間（如 `Dec 7, 17:25`、`Dec 7, 2025, 17:25`、`Dec 7 at 05:25 PM`、`12月7日 17:25`）確保燈箱存檔帶出 `_YYYYMMDD` 日期戳；新增雙版通用 `lastClickedMessageContext` 追蹤剛點擊的訊息／相簿子項目 ID 與日期（切換幻燈片／縮圖列／關閉燈箱／切換對話時自動清除），使燈箱內也能正確顯示「`✓ 已下載`」徽章並產出正確檔名。

### Changed
- 偵測報告（`📋 報告`）與面板資訊列針對 Web A 預覽圖明確標示 `[預覽，原圖約 WxH]` 與自動抓原圖提示；批次完成摘要新增逾時退回預覽圖張數提醒；新增 `@grant GM_unregisterMenuCommand` 以支援選單標籤即時更新（維持零 `@connect` 與 100% Trusted Types 安全），並更新 Greasy Fork 相容之三語 `@description` 與 `@version 1.4.0`。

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
