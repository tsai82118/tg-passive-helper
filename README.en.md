[繁體中文](https://github.com/tsai82118/tg-passive-helper/blob/main/README.md) | [English](https://github.com/tsai82118/tg-passive-helper/blob/main/README.en.md)

# Telegram Web Passive Media Helper (`tg-passive-helper`)

A **100% local, passive-by-default, zero-cross-origin, zero-telemetry** media helper UserScript for Telegram Web A (`/a/`) and Web K (`/k/`).

Built on the sister architecture of [`wb-passive-helper`](https://github.com/tsai82118/wb-passive-helper) and [`bili-passive-helper`](https://github.com/tsai82118/bili-passive-helper), it passively inspects DOM elements already rendered in your browser and downloads media strictly via same-origin Service Worker streams—with **zero `@connect` rules** and **zero external servers**. Highlights include one-click photo/album/GIF/video saving, a **3-tier disk-streaming engine above 64 MB** (~2 MB constant RAM), reversible protection unlock (right-click/overlay/copy), unified Web A ⇄ Web K downloaded history, and `t.me` auto-redirect to Telegram Web.

---

## One-Click Install

Recommended with **[Tampermonkey](https://www.tampermonkey.net/)** or the open-source MIT userscript manager **[Violentmonkey](https://github.com/violentmonkey/violentmonkey)** (uses only `GM_registerMenuCommand`, `GM_unregisterMenuCommand`, `GM_setClipboard`, `GM_getValue`, `GM_setValue`, `GM_addStyle`, and `unsafeWindow`—**zero `@connect` declarations**):

👉 **[Install Latest (`tg-passive-helper.user.js`)](https://raw.githubusercontent.com/tsai82118/tg-passive-helper/main/tg-passive-helper.user.js)**

> Single plain-text `.user.js` file with zero compiled binaries or external build dependencies—easy to audit line by line before installing.

---

## Requirements

- **Browser**: Firefox (`111+` recommended for OPFS), Chrome, or Microsoft Edge with Tampermonkey or Violentmonkey installed.
- **Large-File Disk Streaming (≥ 64 MB)**:
  - **Chrome / Edge (single large video)**: Uses the **File System Access API (`showSaveFilePicker`)** to stream directly to the final destination file with zero temp copies and ~2 MB RAM usage.
  - **Firefox / all modern browsers / batch large downloads**: Automatically promotes to **OPFS (Origin Private File System) disk streaming** with no picker dialog, low constant RAM usage, and automatic cleanup after export.
  - **Private / Incognito windows**: If the browser disables OPFS (`SecurityError`), the writer gracefully falls back to in-memory `Blob` assembly and notes the reason in the status bar.

---

## Supported Pages & Features

Supports the following URLs and domains:

- **Telegram Web A**: `https://web.telegram.org/a`, `https://web.telegram.org/a/*`
- **Telegram Web K**: `https://web.telegram.org/k`, `https://web.telegram.org/k/*`
- **`t.me` Redirect Links**: `https://t.me/*`, `http://t.me/*`, `https://*.t.me/*`, `http://*.t.me/*`, `https://telegram.me/*`, `http://telegram.me/*`, `https://telegram.dog/*`, `http://telegram.dog/*`

Core features:

- **Dual Passive DOM Adapters (Web A & Web K)**:
  - Detection priority: **Media Lightbox** (`#MediaViewer` / `.media-viewer-whole`, targeting modern Web K `.media-viewer-mover.center` full-res images while excluding album thumbnail strips and counter prefixes) → **Stories Viewer** (`#StoryViewer` / `#stories-viewer`) → **Pinned message** → **Hovered message** → **Best visible media message near viewport center (`vh * 0.48`, excluding `:not(.is-sponsored)`)**.
  - Tracks clicked chat-to-lightbox `msgId` and date context across both Web A and Web K (cleared on slide switch/close), makes zero MTProto API calls, performs zero background chat scraping, and never reads session/auth keys. Includes Web A `:modal` top-layer host migration (`ensurePanelTopLayerHost()`) so the panel stays visible over fullscreen lightboxes and stories.
- **Same-Origin Service Worker Range Streaming Engine**:
  - Fetches media strictly same-origin on `web.telegram.org` via `sameOriginFetch` (`blob:`, `data:`, `/a/progressive/...`, `/k/stream/...`), with Firefox `unsafeWindow` / `cloneInto` fallback on HTTP 404 for SW stream URLs.
  - Videos use `Range: bytes=<offset>-` chunking with HTTP `206` `Content-Range` offset & length verification (also compatible with HTTP `200` `ReadableStream`), up to 3 retries per chunk (`500 * attempt` ms backoff), `Content-Type` + magic-byte extension detection (`jpg`, `png`, `webp`, `gif`, `mp4`, `mov`, `webm`), and instant `AbortController` cancellation.
- **3-Tier Adaptive Disk-Streaming Engine (64 MB Threshold)**:
  - **`direct`**: Chrome/Edge `showSaveFilePicker` direct write for single videos ≥ 64 MB (0 temp files, ~2 MB RAM).
  - **`opfs`**: Automatic OPFS disk streaming (`tg_passive_helper_tmp`) on Firefox 111+ / Chrome / Edge / Safari when expected or dynamically accumulated size reaches 64 MB, with a 95% storage quota guard (`navigator.storage.estimate()`), `toLocalUint8Array` Firefox Xray safety, automatic cleanup (`delayMs + 30s`), immediate abort cleanup, and a startup sweep of stale temp files older than 30 minutes (`OPFS_STALE_MS`).
  - **`memory`**: Fast in-memory `Blob` assembly for files under 64 MB or graceful fallback when OPFS is unavailable in private/incognito windows.
- **`t.me` / `telegram.me` / `telegram.dog` Auto-Redirect to Telegram Web (`document-start`)**:
  - 100% client-side URL translation to `https://web.telegram.org/{a|k}/#?tgaddr=...` (and `/c/<id>` root links to `/a/#-100<id>` or `/k/#-<id>`).
  - Supports public channels/users/bots, `/s/<user>`, `<user>.t.me`, posts, forum threads, stories, albums, Mini Apps, private channels/posts (`/c/...`), `/+<phone>`, `/+<invite>`, `/joinchat/`, `/addlist/`, `/addstickers/`, `/addemoji/`, `/boost/`, `/share`, and `/msg/url`.
  - Automatically skips `?embed` and system paths (`dl`, `apps`, `faq`, `privacy`, `tos`, `blog`, `auth`, `login`, `oauth`, etc.).
  - Append `?no_web_redirect` or `?stay` to stay on the page and display a quick bar (`🌐 Web K 開啟`, `🌐 Web A 開啟`, `⚡ 啟用自動跳轉`).
- **Web A On-Demand Full-Res Photo Upgrade (via Lightbox)**:
  - Stays 100% passive while browsing (parses `--media-width` / `--media-aspect-ratio` on `.media-inner` and reports preview vs. expected full-res dimensions). Only when you click Save does `resolveWebAFullResPhoto()` open `#MediaViewer` on demand, wait for the high-res image (fast-path match / 200 ms stability / 8000 ms safe fallback notice), fetch the `Blob` before closing the viewer, cache it in session memory, and always close script-opened viewers on cancel/error. When saving from a viewer you opened manually, it waits up to 3000 ms for resolution upgrade without closing the viewer. Toggleable via the menu (on by default).
- **Reversible Protection Unlock (On by Default)**:
  - Maintains a single `<style id="tg-passive-unlock-style">` pinned at the end of `<head>` to pass through `.protector` and chat preview canvas overlays (keeping Web K's `.media-viewer-mover img.thumbnail` clickable), restore hit-testing and text selection on protected Web A/K media (`#MediaViewer`, `#RightColumn .Media`, `.media-viewer-whole.no-forwards`, container-level `.no-forwards`), and run `window` capture-phase `stopImmediatePropagation()` for media right-click (`mousedown`/`mouseup`/`contextmenu`), drag, copy, cut, `selectstart`, and `Ctrl/Cmd+C` (with universal **`Alt + Right-Click`** native-menu escape hatch, while keeping Telegram's native menu on non-media unselected areas).
  - Click **`🔓 解鎖保護:開`** to switch to **`🔒 解鎖保護:關`** (or toggle via manager menu) to remove the stylesheet and restore Telegram's native behavior immediately.
- **Persistent Download Status Bar & Recovery Controls**:
  - Shows a live progress bar, adaptive byte units (`B`/`KB`/`MB`/`GB`), sliding-window transfer speed, stall/wait timer, and completion summary (mode, total bytes, elapsed time, average speed).
  - Provides **`⏹ 取消`** during transfers, **`🧹 立即清暫存`** on OPFS completion, and **`🔄 僅重試失敗項目`** when any batch item fails.
- **Unified Web A ⇄ Web K Downloaded Memory & Date-Stamped Filenames**:
  - Normalizes `c:<ch>` / `g:<id>` / `u:<id>`, 32-bit Web K message IDs (`normalizeWebKMid`), and `docKey` so `✓ 已下載` badges are shared across Web A and Web K (capped at `3000` records, oldest evicted).
  - Supports JSON export (`schema: 'tg-passive-helper-downloaded-v1'`) and timestamp-aware merge import.
- **Telegram-Blue Draggable Floating UI**:
  - Styled in Telegram Blue (`#3390ec`), draggable with remembered coordinates (double-click header to reset), collapsible to `TG-A ⬇` / `TG-K ⬇`, and built 100% with `document.createElement` + `textContent` for Trusted Types CSP safety (zero `innerHTML`).

---

## Button & Menu Reference

> [!TIP]
> The floating panel uses a two-row layout that updates automatically as you hover, pin messages, or open lightboxes/stories.

| Row | Button | Description |
| :--- | :--- | :--- |
| Row 1 | **`🔗 複製連結`** | Copies a clean `t.me` link (`https://t.me/<user>/<id>` for public chats, or `https://t.me/c/<ch>/<id>` for private channels). |
| Row 1 | **`📌 鎖定此則`** / **`📌 已鎖定(msg...)`** | Pins the current message target so scrolling or hovering elsewhere will not change it. |
| Row 1 | **`✓ 標記已下載`** / **`✓ 已標記`** | Manually records the current message/media in unified Web A ⇄ Web K downloaded history (click the header `✓ 已下載` badge to clear). |
| Row 1 | **`📋 報告`** | Copies a diagnostic report (client version, normalized peer info, FSA/OPFS capability, clean URL, date, protection status, and media list). |
| Row 2 | **`💾 另存此原圖`** / **`💾 另存原圖 (N張)`** / **`⭐ 另存相簿 (N張)`** | Saves loaded photos or albums (highlighted `⭐ 另存相簿` when 4+ photos are detected). |
| Row 2 | **`🎬 另存影片`** / **`💿 串流直寫`** / **`🎞️ 另存 GIF`** / **`🎬 需點開影片`** | Streams videos or GIFs via Range chunking (shows `💿 串流直寫` for single videos ≥ 64 MB); prompts to play/open once if unloaded. |
| Row 2 | **`📦 全部另存`** | Shown when both photos and videos/GIFs are detected; downloads all items sequentially with per-item failure recovery. |
| Row 2 | **`🔓 解鎖保護:開`** / **`🔒 解鎖保護:關`** | Toggles reversible protection unlock (right-click, overlay pass-through, and text copy; on by default). |

> [!NOTE]
> **Usage Notes:**
> 1. **Unloaded Videos (`🎬 需點開影片`)**: Telegram Web loads video streams lazily. Click the video to open the lightbox (or start playback once) so a `blob:` / `progressive` / `stream` URL is available.
> 2. **64 MB Disk Streaming & OPFS Cleanup**: Single videos ≥ 64 MB on Chrome/Edge trigger `showSaveFilePicker` directly (cancelling the dialog aborts the download). Firefox and batch large downloads automatically use OPFS temp storage; click **`🧹 立即清暫存`** after verifying the browser saved the file, or let automatic delayed cleanup and the 30-minute startup sweep reclaim space.
> 3. **Reversible Unlock Scope**: Scoped strictly to `PROTECTED_SCOPE_SELECTOR` (keeping Telegram's message menu on unprotected/unselected areas, with universal **`Alt + Right-Click`** for the browser's native menu). It never alters Telegram server permissions or bypasses login gates, invite links, or paid channels.
> 4. **Bypassing `t.me` Auto-Redirect**: Append `?no_web_redirect` or `?stay` to stay on the preview page, or toggle auto-redirect off in the userscript manager menu.

### Userscript Manager Menu Commands (`GM_registerMenuCommand`)

**On `web.telegram.org` (Web A / Web K — 16 commands):**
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

**On `t.me` / `telegram.me` / `telegram.dog` (2 commands):**
- **`🔀 t.me 自動跳轉網頁版：目前【開／關】`**
- **`🎯 t.me 跳轉目標：目前【自動(上次: Web K/A)／固定 Web K／固定 Web A】`**

---

## Filename Convention & Constants

All downloaded media use a sanitized, date-stamped filename (date segment omitted when unavailable; extension auto-corrected from `Content-Type` and magic bytes):

```text
Single photo : Telegram_chatName_20261222_msg1234.jpg
Album item   : Telegram_chatName_20261222_msg1234_p1.jpg
Video / GIF  : Telegram_chatName_20261222_msg1234.mp4
Viewer/Story : Telegram_chatName_20261222_viewer.jpg / _doc123456.mp4 / _story.mp4
```

- Filenames are sanitized and capped at `160` characters (`MAX_FILENAME_LEN`).

Top-level constants in `tg-passive-helper.user.js`:

```javascript
const PHOTO_RECOMMEND_THRESHOLD = 4;                  // Highlight batch save at 4+ photos
const MAX_FILENAME_LEN = 160;                         // Max filename length
const MAX_DOWNLOADED_RECORDS = 3000;                  // Max local downloaded markers (oldest evicted)
const DISK_STREAM_THRESHOLD_BYTES = 64 * 1024 * 1024; // Switch to disk streaming at 64 MB (OPFS / File System Access)
const OPFS_TMP_DIR_NAME = 'tg_passive_helper_tmp';
const OPFS_STALE_MS = 30 * 60 * 1000;                 // Sweep stale OPFS temp files older than 30 min on startup
```

---

## Permissions & Privacy Transparency

This script declares **zero `@connect` rules**, performs **zero cross-origin requests**, and has **no developer backend, analytics, or telemetry**. All preferences and downloaded markers stay strictly inside your local userscript manager storage, and large-file temp data uses same-origin browser OPFS only:

- **No `@connect` / No `GM_xmlhttpRequest` / No `GM_download` / No `GM_openInTab`**: All media downloads use strictly same-origin `fetch` on `web.telegram.org`—never contacting external domains.
- `GM_getValue` / `GM_setValue` (7 keys):
  - `tg_downloaded_v1` (unified Web A ⇄ Web K downloaded history, max 3000 records)
  - `tg_panel_pos_v1` (floating panel `{ left, top }` coordinates)
  - `tg_unlock_protect_v1` (protection unlock toggle, default `true`)
  - `tg_web_a_auto_fullres_v1` (Web A auto full-res via lightbox on save toggle, default `true`)
  - `tg_tme_auto_redirect_v1` (`t.me` auto-redirect toggle, default `true`)
  - `tg_tme_target_client_v1` (`t.me` target preference: `'auto'` | `'K'` | `'A'`, default `'auto'`)
  - `tg_last_web_client_v1` (last visited Telegram Web client: `'K'` | `'A'`, default `'K'`)
- `GM_setClipboard`: Copies clean `t.me` links, diagnostic reports, and JSON backups.
- `GM_registerMenuCommand` / `GM_unregisterMenuCommand`: Registers and live-updates quick actions and toggles in the userscript manager menu.
- `GM_addStyle`: Injects the reversible protection-unlock stylesheet (`#tg-passive-unlock-style`), cleanly removed when toggled off.
- `unsafeWindow`: Accesses `showSaveFilePicker` on Chrome/Edge and provides Firefox `cloneInto` fallback on HTTP 404 for SW stream URLs (never reads or exports Telegram auth keys or sessions).
- **Local temp storage**: OPFS directory `tg_passive_helper_tmp`, auto-cleaned after download and swept of files older than 30 minutes on startup.

---

## Risk Notice & Disclaimer

- This is an independent third-party open-source project unaffiliated with Telegram (Telegram FZ-LLC / Telegram Messenger Inc.); passive extraction and same-origin downloads do not constitute platform authorization or guarantee compliance with all platform terms.
- This script operates solely on media already rendered in your own browser session and **does not bypass Telegram server-side permissions, login gates, invite requirements, or paid channel access controls**.
- No guarantee is made against account rate limits or platform restrictions. Redact private channel IDs, invite hashes, personal phone numbers/handles, auth keys, cookies, and sensitive data before sharing **`📋 報告`** outputs or exported JSON backups.
- Read the complete terms and liability notice in **[LEGAL_NOTICE.md](https://github.com/tsai82118/tg-passive-helper/blob/main/LEGAL_NOTICE.md)**.

---

## 🤝 Contributions & Credits

See [CONTRIBUTORS.md](https://github.com/tsai82118/tg-passive-helper/blob/main/CONTRIBUTORS.md) for detailed roles and the clean-room license boundary audit:

### Author & Maintainer

- **[@tsai82118](https://github.com/tsai82118)** — Project owner, Passive-First specification, sister architecture lineage from [`wb-passive-helper`](https://github.com/tsai82118/wb-passive-helper) and [`bili-passive-helper`](https://github.com/tsai82118/bili-passive-helper), real-world testing, feature direction (unified A/K memory, disk streaming, `t.me` redirect), and final acceptance verification.

### AI Co-Development

- **Google Gemini (AI Coding Assistant)** — Core `tg-passive-helper.user.js` implementation (dual Web A/K adapters, same-origin Range streaming engine, 64 MB 3-tier adaptive disk-streaming writer, OPFS lifecycle management, `t.me` redirect parser, unified memory, and Trusted Types-safe floating UI).
- **Local Coding Agent (Antigravity)** — Prepared release metadata, bilingual READMEs, legal/security policies, GitHub community templates, and static audits aligned with `bili-passive-helper`.
- **OpenCode / Meta Muse Ember 1.1** — Handles final pre-publish verification against `AGENTS.md`, local Git repository initialization, commit/push workflows, and GitHub release publishing.

### Architectural Lineage

- **[tsai82118/wb-passive-helper](https://github.com/tsai82118/wb-passive-helper)** (MIT) — Sister project and original architectural foundation.
- **[tsai82118/bili-passive-helper](https://github.com/tsai82118/bili-passive-helper)** (MIT) — Sister project and documentation/governance reference.

> **Clean-Room License Note:** Released under pure **MIT License** as an independent vanilla JavaScript implementation with zero third-party code copied or vendored.

---

## License

Licensed under the [MIT License](https://github.com/tsai82118/tg-passive-helper/blob/main/LICENSE).
