[繁體中文](https://github.com/tsai82118/tg-passive-helper/blob/main/README.md) | [English](https://github.com/tsai82118/tg-passive-helper/blob/main/README.en.md)

# Telegram Web Passive Media Helper (`tg-passive-helper`)

一個**純本機、預設純被動讀取、零跨網域連線與零遙測**的 Telegram 網頁版（Web A `/a/` 與 Web K `/k/`）媒體輔助 UserScript。

架構承襲姊妹專案 [`wb-passive-helper`](https://github.com/tsai82118/wb-passive-helper) 與 [`bili-passive-helper`](https://github.com/tsai82118/bili-passive-helper)，僅被動讀取使用者目前瀏覽器已渲染的 DOM 與同源 Service Worker 串流，零 `@connect`、零外部伺服器外連，支援一鍵另存原圖／相簿／GIF／無損影片、超過 **64MB** 自動切換三層硬碟直寫引擎（記憶體佔用恆定約 ~2MB）、可逆式保護解鎖（右鍵／遮罩／文字複製）、Web A ⇄ Web K 跨版統一已下載記憶，以及 `t.me` 連結自動跳轉 Telegram Web。

---

## 一鍵安裝

建議搭配開源腳本管理器 **[Tampermonkey](https://www.tampermonkey.net/)** 或 **[Violentmonkey（暴力猴）](https://github.com/violentmonkey/violentmonkey)** 使用（僅需 `GM_registerMenuCommand`、`GM_unregisterMenuCommand`、`GM_setClipboard`、`GM_getValue`、`GM_setValue`、`GM_addStyle` 與 `unsafeWindow`，**不宣告任何 `@connect`**）：

👉 **[點此一鍵安裝最新版本 (`tg-passive-helper.user.js`)](https://raw.githubusercontent.com/tsai82118/tg-passive-helper/main/tg-passive-helper.user.js)**

> 單一純文字 `.user.js` 檔案、無任何二進位執行檔或外部編譯依賴，安裝前可直接逐行檢視原始碼。

---

## 環境需求

- **瀏覽器**：Firefox（建議 `111+` 以支援 OPFS）／Chrome／Microsoft Edge（已安裝 Tampermonkey 或 Violentmonkey）。
- **大檔硬碟直寫能力（≥ 64MB）**：
  - **Chrome / Edge（單一大型影片）**：優先使用 **File System Access API (`showSaveFilePicker`)** 直接寫入最終檔案，零暫存、記憶體佔用恆定約 ~2MB。
  - **Firefox / 其他現代瀏覽器 / 批次多部大檔**：自動切換 **OPFS（Origin Private File System）磁碟串流**，無需彈出儲存視窗即可低記憶體寫入暫存檔，完成後匯出至下載夾並自動回收暫存。
  - **無痕／隱私視窗**：若瀏覽器停用 OPFS（丟出 `SecurityError`），會自動優雅降級為記憶體組裝並於狀態列提示。

---

## 支援頁面與核心功能

支援以下頁面與網域：

- **Telegram Web A**：`https://web.telegram.org/a`、`https://web.telegram.org/a/*`
- **Telegram Web K**：`https://web.telegram.org/k`、`https://web.telegram.org/k/*`
- **`t.me` 連結跳轉**：`https://t.me/*`、`http://t.me/*`、`https://*.t.me/*`、`http://*.t.me/*`、`https://telegram.me/*`、`http://telegram.me/*`、`https://telegram.dog/*`、`http://telegram.dog/*`

核心功能：

- **雙版（Web A / Web K）純被動 DOM 適配引擎**：
  - 偵測優先順序：**全螢幕燈箱**（`#MediaViewer`／`.media-viewer-whole`；支援現代 Web K `.media-viewer-mover.center` 原圖定位並排除底部縮圖列與日期計數器）→ **限時動態**（`#StoryViewer`／`#stories-viewer`）→ **手動鎖定訊息** → **滑鼠懸停訊息** → **視窗中央（`vh * 0.48`）最接近的媒體訊息**（排除 `:not(.is-sponsored)` 廣告泡泡）。
  - 支援聊天流點擊進入燈箱時的雙版 `msgId`／日期關聯（切換幻燈片或關閉燈箱自動清除），不發送額外 MTProto 請求、不背景抓取聊天紀錄、不讀取任何登入授權金鑰或 Session；Web A 開啟 `:modal` 燈箱／限時動態時會自動遷移面板掛載層級（`ensurePanelTopLayerHost()`），確保懸浮列不被遮擋。
- **純同源 Service Worker Range 分段下載引擎**：
  - 所有媒體下載僅透過 `sameOriginFetch` 對 `web.telegram.org` 同源的 `blob:`、`data:`、`/a/progressive/...` 與 `/k/stream/...` 讀取（含 Firefox `unsafeWindow`／`cloneInto` 404 備援）。
  - 影片以 `Range: bytes=<offset>-` 逐段驗證 HTTP `206` `Content-Range` 位移與長度（相容 HTTP `200` `ReadableStream`），單段最多重試 3 次（`500 * attempt` ms 退避），依 `Content-Type` 與檔案魔術位元組自動辨識 `jpg`/`png`/`webp`/`gif`/`mp4`/`mov`/`webm` 副檔名，並支援 `AbortController` 即時中止。
- **64MB 三層自適應硬碟直寫引擎（`createAdaptiveStreamWriter`）**：
  - **`direct`**：Chrome/Edge 單一影片 ≥ 64MB 時透過 `showSaveFilePicker` 直寫最終檔（0 暫存、~2MB RAM）。
  - **`opfs`**：Firefox `111+`／Chrome／Edge／Safari 預計或動態累積達 64MB 時自動升級至 OPFS 暫存資料夾（`tg_passive_helper_tmp`），含 `navigator.storage.estimate()` 95% 配額保護、Firefox Xray `toLocalUint8Array` 安全轉換、下載後自動清除（`delayMs + 30s`）、中止即時刪除，以及啟動後自動掃描清除超過 30 分鐘的殘留暫存檔（`OPFS_STALE_MS`）。
  - **`memory`**：小於 64MB 的檔案或無痕視窗降級情境使用記憶體 `Blob` 組裝。
- **`t.me`／`telegram.me`／`telegram.dog` 自動跳轉網頁版（`document-start`）**：
  - 純本機網址轉換跳轉至 `https://web.telegram.org/{a|k}/#?tgaddr=...`（私密頻道根連結 `/c/<id>` 轉為 `/a/#-100<id>` 或 `/k/#-<id>`）。
  - 支援公開頻道／使用者／機器人、`/s/<user>`、`<user>.t.me`、貼文、論壇串、限時動態、相簿、Mini Apps、私密頻道與貼文（`/c/...`）、`/+<phone>`、`/+<invite>`、`/joinchat/`、`/addlist/`、`/addstickers/`、`/addemoji/`、`/boost/`、`/share` 與 `/msg/url`。
  - 自動略過 `?embed` 與系統路徑（`dl`、`apps`、`faq`、`privacy`、`tos`、`blog`、`auth`、`login`、`oauth` 等）。
  - 網址加上 `?no_web_redirect` 或 `?stay` 可暫時停留原頁，並顯示快捷浮動列（**`🌐 Web K 開啟`**、**`🌐 Web A 開啟`**、**`⚡ 啟用自動跳轉`**）。
- **Web A 原圖自動升級（按需透過燈箱抓取）**：
  - 懸停瀏覽期間維持 100% 純被動（解析 `.media-inner` 的 `--media-width`／`--media-aspect-ratio` 並於偵測報告標示預覽與預估原圖尺寸）；僅在使用者按下另存按鈕時按需開啟 `#MediaViewer` 等候高畫質原圖替換（達標即退／穩定 200ms／8000ms 逾時安全降級），關閉燈箱前立即 fetch 讀出 Blob 並寫入工作階段快取，中止或錯誤時保證關閉燈箱；手動開啟燈箱時則最多等待 3000ms 且不會自動關閉。可由選單切換開關（預設開啟）。
- **可逆式保護解鎖（預設開啟）**：
  - 透過置於 `<head>` 尾端的單一 `<style id="tg-passive-unlock-style">` 穿透 `.protector` 與聊天流預覽畫布疊層（保留 Web K `.media-viewer-mover img.thumbnail` 可命中），恢復 Web A/K 受保護媒體（含 `#MediaViewer`、`#RightColumn .Media`、`.media-viewer-whole.no-forwards` 與容器級 `.no-forwards`）右鍵與文字選取，並於 `window` 捕獲階段精準放行媒體右鍵（`mousedown`/`mouseup`/`contextmenu`）、拖曳、複製與 `Ctrl/Cmd+C`（支援任意位置 **`Alt + 右鍵`** 強制開啟瀏覽器原生選單；聊天室非媒體未選取區仍保留 Telegram 原生選單）。
  - 點擊懸浮列 **`🔓 解鎖保護:開`** 切換為 **`🔒 解鎖保護:關`**（或於腳本選單切換）即可完整移除樣式並恢復 Telegram 原生狀態。
- **常駐下載進度狀態列與補救控制**：
  - 即時顯示進度條、自適應容量單位（`B`/`KB`/`MB`/`GB`）、滑動視窗速度推算、節點等待計時與完成總結（模式、總容量、耗時、均速）。
  - 下載中提供 **`⏹ 取消`**；OPFS 完成後提供 **`🧹 立即清暫存`**；批次部分失敗時列出原因並提供 **`🔄 僅重試失敗項目`**。
- **Web A ⇄ Web K 跨版統一已下載記憶與精準日期檔名**：
  - 自動正規化 `c:<ch>`／`g:<id>`／`u:<id>`、Web K 32 位元訊息 ID（`normalizeWebKMid`）與 `docKey`，在 Web A 與 Web K 之間互通「`✓ 已下載`」標記（上限 `3000` 筆，自動淘汰最舊）。
  - 支援 JSON 匯出（`schema: 'tg-passive-helper-downloaded-v1'`）與依較新時間戳合併匯入。
- **Telegram 藍可拖放懸浮介面**：
  - 採 Telegram 藍（`#3390ec`）配色、拖放記憶位置（雙擊標題列重置回右上角）、收合為 `TG-A ⬇`／`TG-K ⬇` 小藥丸，全程 100% 透過 `document.createElement` + `textContent` 建構，符合 Trusted Types CSP（零 `innerHTML`）。

---

## 按鈕與選單速查表

> [!TIP]
> 以下為懸浮控制列雙排預設按鈕配置（滑鼠移至訊息、鎖定訊息或點開燈箱／限時動態時自動更新顯示）。

| 排數 | 按鈕 | 功能說明 |
| :--- | :--- | :--- |
| 第一排 | **`🔗 複製連結`** | 複製目前頻道／訊息的乾淨 `t.me` 連結（有公開使用者名稱時用 `https://t.me/<user>/<id>`，私密頻道用 `https://t.me/c/<ch>/<id>`）。 |
| 第一排 | **`📌 鎖定此則`** / **`📌 已鎖定(msg...)`** | 鎖定目前偵測到的訊息，避免滾動聊天室或移動滑鼠時切換目標。 |
| 第一排 | **`✓ 標記已下載`** / **`✓ 已標記`** | 手動將目前訊息／媒體寫入跨版共用「已下載」紀錄（點擊標題列 `✓ 已下載` 徽章可清除）。 |
| 第一排 | **`📋 報告`** | 複製完整偵測報告（含版本、Peer 正規化資訊、大檔寫入能力、乾淨連結、日期、受保護狀態與媒體清單）。 |
| 第二排 | **`💾 另存此原圖`** / **`💾 另存原圖 (N張)`** / **`⭐ 另存相簿 (N張)`** | 另存目前目標已載入的圖片或相簿（達 `4` 張以上亮綠燈變為 `⭐ 另存相簿` 推薦批次儲存）。 |
| 第二排 | **`🎬 另存影片`** / **`💿 串流直寫`** / **`🎞️ 另存 GIF`** / **`🎬 需點開影片`** | 以 Range 分段下載影片或 GIF（單部影片達 `64MB` 時顯示 `💿 串流直寫`）；未載入串流來源時提示先點開播放一次。 |
| 第二排 | **`📦 全部另存`** | 同時偵測到圖片與影片／GIF 時顯示；依序下載全部項目並追蹤失敗項。 |
| 第二排 | **`🔓 解鎖保護:開`** / **`🔒 解鎖保護:關`** | 一鍵開啟或關閉保護解鎖（右鍵、遮罩穿透與文字複製；預設開啟，關閉即恢復 Telegram 原生狀態）。 |

> [!NOTE]
> **使用行為提醒：**
> 1. **未載入串流來源的影片（`🎬 需點開影片`）**：Telegram Web 採延遲載入，若影片尚未生成 `blob:`／`progressive`／`stream` 來源，請先點擊該影片開啟燈箱（或開始播放一次），按鈕即會切換為可下載狀態。
> 2. **64MB 大檔硬碟串流與 OPFS 清理**：Chrome/Edge 單部 ≥ 64MB 影片會彈出 `showSaveFilePicker` 直寫最終檔（若取消選擇會直接中止本次下載）；Firefox 與批次大檔會自動走 OPFS 暫存，完成後建議確認瀏覽器已寫入下載資料夾再點 **`🧹 立即清暫存`**（不點也會自動延遲回收，且啟動後 30 分鐘會自動掃描殘留檔）。
> 3. **可逆式保護解鎖範圍**：僅作用於受保護訊息／媒體檢視器範圍（`PROTECTED_SCOPE_SELECTOR`，非保護區仍保留 Telegram 訊息選單；任意位置按 **`Alt + 右鍵`** 可強制叫出瀏覽器原生選單），不會修改 Telegram 伺服器端權限或繞過登入、邀請與付費頻道限制。
> 4. **`t.me` 自動跳轉旁路**：若想暫時停留在 `t.me` 預覽頁，可在網址加上 `?no_web_redirect` 或 `?stay`，或在腳本選單暫時關閉自動跳轉。

### 腳本管理器選單指令（`GM_registerMenuCommand`）

**在 `web.telegram.org`（Web A / Web K）上（共 16 項）：**
- **`💾 另存目前目標原圖 / 相簿`**
- **`🎬 另存目前目標影片 / GIF（大檔自動硬碟串流）`**
- **`📦 全部另存（原圖＋影片）`**
- **`🔗 複製目前訊息乾淨 t.me 連結`**
- **`🔓 切換保護解鎖（右鍵／遮罩／文字複製）`**
- **`🖼️ Web A 另存自動透過燈箱抓取原圖：目前【開／關】`**
- **`✅ 標記本則為「已下載」`**
- **`↩️ 清除本則「已下載」標記`**
- **`📋 複製偵測報告`**
- **`🧹 清理大檔磁碟暫存 (OPFS)`**
- **`📤 匯出「已下載」紀錄 JSON`**
- **`📥 匯入並合併「已下載」紀錄 JSON`**
- **`🗂️ 檢視/清空本機「已下載」紀錄`**
- **`🔀 切換 t.me 自動跳轉網頁版（開／關）`**
- **`🎯 切換 t.me 跳轉目標（自動／Web K／Web A）`**
- **`📐 重置懸浮列位置 (回右上角)`**

**在 `t.me`／`telegram.me`／`telegram.dog` 上（共 2 項）：**
- **`🔀 t.me 自動跳轉網頁版：目前【開／關】`**
- **`🎯 t.me 跳轉目標：目前【自動(上次: Web K/A)／固定 Web K／固定 Web A】`**

---

## 檔名規則與頂部設定

所有媒體統一採用含日期的歸檔檔名（無日期時省略日期段；副檔名依 `Content-Type` 與魔術位元組自動校正）：

```text
單張／單圖  ：Telegram_頻道名稱_20261222_msg1234.jpg
相簿／多媒體：Telegram_頻道名稱_20261222_msg1234_p1.jpg
影片／GIF   ：Telegram_頻道名稱_20261222_msg1234.mp4
燈箱／Story ：Telegram_頻道名稱_20261222_viewer.jpg / _doc123456.mp4 / _story.mp4
```

- 總檔名長度上限為 `160` 字元，過長時自動截短頻道名稱並清理不合法字元。

腳本頂部（`tg-passive-helper.user.js`）提供以下常數：

```javascript
const PHOTO_RECOMMEND_THRESHOLD = 4;                  // 達 4 張以上亮綠燈推薦批次另存
const MAX_FILENAME_LEN = 160;                         // 檔名安全上限
const MAX_DOWNLOADED_RECORDS = 3000;                  // 已下載標記上限（自動淘汰最舊）
const DISK_STREAM_THRESHOLD_BYTES = 64 * 1024 * 1024; // 達 64MB 自動啟用硬碟串流直寫（OPFS / File System Access）
const OPFS_TMP_DIR_NAME = 'tg_passive_helper_tmp';
const OPFS_STALE_MS = 30 * 60 * 1000;                 // 啟動時自動清理超過 30 分鐘的殘留暫存檔
```

---

## 權限與隱私透明說明

本腳本**零 `@connect`、零跨網域請求、零開發者伺服器、零遙測統計與零雲端上傳**，所有偏好設定與已下載紀錄僅儲存在你本機的腳本管理器空間，大檔暫存僅使用瀏覽器本機同源 OPFS：

- **無 `@connect`／無 `GM_xmlhttpRequest`／無 `GM_download`／無 `GM_openInTab`**：所有媒體讀取僅透過同源 `fetch` 存取 `web.telegram.org` 自身已授權的媒體來源，絕不連線至任何第三方網域。
- `GM_getValue` / `GM_setValue`（共 7 個鍵）：
  - `tg_downloaded_v1`（Web A ⇄ Web K 跨版已下載紀錄，上限 3000 筆）
  - `tg_panel_pos_v1`（懸浮列座標 `{ left, top }`）
  - `tg_unlock_protect_v1`（保護解鎖開關，預設 `true`）
  - `tg_web_a_auto_fullres_v1`（Web A 另存自動透過燈箱抓取原圖開關，預設 `true`）
  - `tg_tme_auto_redirect_v1`（`t.me` 自動跳轉開關，預設 `true`）
  - `tg_tme_target_client_v1`（`t.me` 跳轉目標偏好：`'auto'`／`'K'`／`'A'`，預設 `'auto'`）
  - `tg_last_web_client_v1`（上次開啟的 Telegram Web 版本：`'K'`／`'A'`，預設 `'K'`）
- `GM_setClipboard`：複製乾淨 `t.me` 連結、偵測報告與已下載紀錄 JSON 備份。
- `GM_registerMenuCommand` / `GM_unregisterMenuCommand`：註冊與即時更新腳本管理器右鍵／下拉選單指令。
- `GM_addStyle`：注入可逆式保護解鎖 CSS（`#tg-passive-unlock-style`），關閉時完整移除。
- `unsafeWindow`：用於在 Chrome/Edge 存取 `showSaveFilePicker`，並於 Firefox 提供同源 `fetch` 的 `cloneInto` 404 備援（不會讀取或匯出 Telegram 登入金鑰／Session）。
- **本機暫存目錄**：OPFS 目錄 `tg_passive_helper_tmp`，下載完成後自動刪除並於啟動時清理超過 30 分鐘的殘留檔案。

---

## 風險提示與免責聲明

- 本專案為獨立第三方開源工具，與 Telegram（Telegram FZ-LLC／Telegram Messenger Inc.）無任何隸屬或授權關係；純被動讀取與同源下載架構亦不代表已取得平台授權或必然符合所有服務條款。
- 本腳本僅作用於使用者自身瀏覽器已載入與已渲染的內容，**不會、亦不提供任何繞過 Telegram 伺服器端權限、登入驗證、邀請連結或付費頻道存取控制之機制**。
- 本專案不保證帳號免於平台限制或頻率控管；分享 **`📋 報告`** 或匯出 JSON 紀錄前，請務必移除任何私密頻道 ID、邀請連結、個人帳號／電話、Cookie、Auth Key 或敏感資訊。
- 完整法律聲明、使用責任與責任限制條款請詳閱 **[LEGAL_NOTICE.md](https://github.com/tsai82118/tg-passive-helper/blob/main/LEGAL_NOTICE.md)**。

---

## 🤝 貢獻與專案來源（Contributions & Credits）

詳細貢獻分工與授權邊界稽核請參閱 [CONTRIBUTORS.md](https://github.com/tsai82118/tg-passive-helper/blob/main/CONTRIBUTORS.md)：

### 專案作者與維護者

- **[@tsai82118](https://github.com/tsai82118)**
  - 專案發起、Passive-First 安全原則與 Web A / Web K / `t.me` 互動規格制定
  - 原始姊妹架構設計（承襲 [`wb-passive-helper`](https://github.com/tsai82118/wb-passive-helper) 與 [`bili-passive-helper`](https://github.com/tsai82118/bili-passive-helper)）
  - 實機測試驗證、跨版記憶與大檔直寫需求提出及最終驗收

### AI 協作開發貢獻

- **Google Gemini（AI 協作開發）** — 核心 `tg-passive-helper.user.js` 實作（雙版適配器、同源 Range 分段引擎、64MB 三層自適應硬碟直寫、OPFS 暫存管理、`t.me` 跳轉解析器、跨版記憶與 Trusted Types 安全懸浮列）
- **Antigravity (Google DeepMind)** — 參考 `bili-passive-helper` 整理發佈 Metadata、雙語 README、法律／安全政策、GitHub 社群模板與靜態稽核
- **OpenCode / Meta Muse Ember 1.1** — 依據 `AGENTS.md` 執行發佈前最終檢核、Git 倉庫初始化、Commit／Push 與 GitHub Release 發佈

### 參考架構

- **[tsai82118/wb-passive-helper](https://github.com/tsai82118/wb-passive-helper)**（MIT License）— 姊妹專案與原始架構基礎。
- **[tsai82118/bili-passive-helper](https://github.com/tsai82118/bili-passive-helper)**（MIT License）— 姊妹專案與文件／發佈治理規範參考。

> **授權純淨聲明**：本專案採純標準 **MIT License**，全程以純原生 JavaScript 從零獨立實作，未引用或複製任何第三方開源專案程式碼。

---

## License

本專案採用 [MIT License](https://github.com/tsai82118/tg-passive-helper/blob/main/LICENSE) 授權。
