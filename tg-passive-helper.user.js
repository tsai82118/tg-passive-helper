// ==UserScript==
// @name               Telegram 網頁版被動下載列（Web A/K 原圖・相簿・大檔直寫・保護解鎖・跨版記憶・t.me 跳轉）
// @name:zh-CN         Telegram 网页版被动下载栏（Web A/K 原图・相册・大文件直写・保护解锁・跨版记忆・t.me 跳转）
// @name:en            Telegram Web (A/K) Passive Media Helper (Photos, Disk-Streaming, Unlock & t.me Redirect)
// @namespace          local.telegram.media
// @version            1.4.0
// @author             tsai82118
// @license            MIT
// @homepageURL        https://github.com/tsai82118/tg-passive-helper
// @supportURL         https://github.com/tsai82118/tg-passive-helper/issues
// @downloadURL        https://raw.githubusercontent.com/tsai82118/tg-passive-helper/main/tg-passive-helper.user.js
// @updateURL          https://raw.githubusercontent.com/tsai82118/tg-passive-helper/main/tg-passive-helper.user.js
// @description        同時支援 Telegram Web A (/a/) 與 Web K (/k/)：純被動偵測聊天流、相簿、燈箱與限時動態，Web A 另存自動透過燈箱抓取無損原圖；同源 Range 分段無損下載影片，超過 64MB 自動切換三層硬碟直寫（Chrome/Edge FSA 直寫、Firefox/全平台 OPFS ~2MB 記憶體並自動清暫存）；含完整右鍵穿透／遮罩／文字複製解鎖、日期檔名、A/K 跨版記憶與 t.me 自動跳轉
// @description:zh-CN  同时支持 Telegram Web A (/a/) 与 Web K (/k/)：纯被动检测聊天流、相册、灯箱与限时动态，Web A 另存自动通过灯箱抓取无损原图；同源 Range 分段无损下载视频，超过 64MB 自动切换三层硬盘直写（Chrome/Edge FSA 直写、Firefox/全平台 OPFS ~2MB 内存并自动清缓存）；含完整右键穿透／遮罩／文字复制解锁、日期文件名、A/K 跨版记忆与 t.me 自动跳转
// @description:en     Passive-first helper for Telegram Web A (/a/) & Web K (/k/): detects chat photos, albums, videos/GIFs, lightboxes & stories; auto-fetches full-res Web A photos via lightbox on save; streams videos losslessly via same-origin Range requests with a 64MB 3-tier disk writer (FSA/OPFS ~2MB RAM); full right-click/overlay/copy unlock, date-stamped filenames, unified A/K memory & t.me auto-redirect.
// @match              https://web.telegram.org/a/*
// @match              https://web.telegram.org/a
// @match              https://web.telegram.org/k/*
// @match              https://web.telegram.org/k
// @match              https://t.me/*
// @match              http://t.me/*
// @match              https://*.t.me/*
// @match              http://*.t.me/*
// @match              https://telegram.me/*
// @match              http://telegram.me/*
// @match              https://telegram.dog/*
// @match              http://telegram.dog/*
// @compatible         firefox
// @compatible         chrome
// @compatible         edge
// @grant              GM_registerMenuCommand
// @grant              GM_unregisterMenuCommand
// @grant              GM_setClipboard
// @grant              GM_getValue
// @grant              GM_setValue
// @grant              GM_addStyle
// @grant              unsafeWindow
// @noframes
// @run-at             document-start
// ==/UserScript==

(() => {
  'use strict';

  if (window.top !== window.self) return;

  // ====== t.me / telegram.me / telegram.dog 自動跳轉 Telegram Web (A / K) ======
  const TME_AUTO_REDIRECT_KEY = 'tg_tme_auto_redirect_v1';
  const TME_TARGET_CLIENT_KEY = 'tg_tme_target_client_v1'; // 'auto' | 'K' | 'A'
  const LAST_WEB_CLIENT_KEY = 'tg_last_web_client_v1';     // 'K' | 'A'

  const getTmeAutoRedirect = () => {
    try { return Boolean(GM_getValue(TME_AUTO_REDIRECT_KEY, true)); } catch { return true; }
  };
  const setTmeAutoRedirect = (v) => {
    try { GM_setValue(TME_AUTO_REDIRECT_KEY, Boolean(v)); } catch {}
  };
  const getTmeTargetPref = () => {
    try {
      const v = String(GM_getValue(TME_TARGET_CLIENT_KEY, 'auto') || 'auto');
      return v === 'A' || v === 'K' || v === 'auto' ? v : 'auto';
    } catch { return 'auto'; }
  };
  const setTmeTargetPref = (v) => {
    try { GM_setValue(TME_TARGET_CLIENT_KEY, v === 'A' || v === 'K' ? v : 'auto'); } catch {}
  };
  const getLastWebClient = () => {
    try { return String(GM_getValue(LAST_WEB_CLIENT_KEY, 'K')) === 'A' ? 'A' : 'K'; } catch { return 'K'; }
  };
  const saveLastWebClient = (kind) => {
    try { GM_setValue(LAST_WEB_CLIENT_KEY, kind === 'A' ? 'A' : 'K'); } catch {}
  };
  const resolvePreferredWebClient = () => {
    const pref = getTmeTargetPref();
    return pref === 'A' || pref === 'K' ? pref : getLastWebClient();
  };
  const formatTmeTargetLabel = () => {
    const pref = getTmeTargetPref();
    return pref === 'auto' ? `自動(上次: Web ${getLastWebClient()})` : `固定 Web ${pref}`;
  };

  const CURRENT_HOST_LOWER = location.hostname.toLowerCase();
  if (
    CURRENT_HOST_LOWER === 't.me' ||
    CURRENT_HOST_LOWER === 'telegram.me' ||
    CURRENT_HOST_LOWER === 'telegram.dog' ||
    CURRENT_HOST_LOWER.endsWith('.t.me')
  ) {
    const RESERVED_SUBDOMAINS = new Set([
      'www', 'web', 'a', 'k', 'z', 's', 'c', 'm',
      'addemoji', 'addlist', 'addstickers', 'addstyle', 'addtheme',
      'auction', 'auth', 'boost', 'call', 'confirmphone', 'contact',
      'giftcode', 'invoice', 'joinchat', 'login', 'nft', 'proxy',
      'setlanguage', 'share', 'socks',
    ]);
    const SKIP_PATHS = new Set([
      'dl', 'apps', 'faq', 'privacy', 'tos', 'blog', 'auth', 'login', 'oauth',
      'confirmphone', 'proxy', 'socks', 'invoice', 'nft', 'auction', 'giftcode',
      'passport', 'addtheme', 'addstyle', 'bg', 'call', 'contact', 'newbot', 'm',
    ]);
    const USERNAME_RE = /^[A-Za-z][A-Za-z0-9_]{3,31}$/;

    const buildTgUri = (action, entries = []) => {
      const parts = [];
      for (const [k, v] of entries) {
        if (!k) continue;
        if (v === true) parts.push(encodeURIComponent(k));
        else if (v !== undefined && v !== null && String(v) !== '') {
          const encVal = k === 'admin' ? encodeURIComponent(String(v)).replace(/%20/g, '+') : encodeURIComponent(String(v));
          parts.push(`${encodeURIComponent(k)}=${encVal}`);
        }
      }
      return `tg://${action}${parts.length ? `?${parts.join('&')}` : ''}`;
    };

    const collectParams = (sp, valueKeys = [], flagOrValueKeys = []) => {
      const out = [];
      const seen = new Set();
      for (const k of flagOrValueKeys) {
        if (!sp.has(k) || seen.has(k)) continue;
        seen.add(k);
        const v = sp.get(k);
        out.push(v === '' ? [k, true] : [k, v]);
      }
      for (const k of valueKeys) {
        if (!sp.has(k) || seen.has(k)) continue;
        const v = sp.get(k);
        if (v !== null && v !== '') { seen.add(k); out.push([k, v]); }
      }
      return out;
    };

    const parseTmeUrlToTarget = (rawUrl) => {
      let u;
      try { u = new URL(rawUrl); } catch { return null; }
      const host = u.hostname.toLowerCase();
      const sp = u.searchParams;
      if (sp.has('embed')) return null;

      let segments = u.pathname.split('/').filter(Boolean).map((seg) => {
        try { return decodeURIComponent(seg); } catch { return seg; }
      });
      if (host.endsWith('.t.me')) {
        const sub = host.slice(0, -5);
        if (!sub || sub.includes('.') || sub.length < 4 || RESERVED_SUBDOMAINS.has(sub) || !USERNAME_RE.test(sub)) return null;
        segments = [sub, ...segments];
      }
      if (!segments.length) return null;

      const firstLower = segments[0].toLowerCase();
      if (SKIP_PATHS.has(firstLower)) return null;

      const wrapTg = (tgUri) => ({
        tgUri,
        toWebUrl: (client) => `https://web.telegram.org/${client === 'A' ? 'a' : 'k'}/#?tgaddr=${encodeURIComponent(tgUri)}`,
      });

      if (firstLower === 's') {
        const cand = segments[1] || '';
        if (!USERNAME_RE.test(cand) || SKIP_PATHS.has(cand.toLowerCase())) return null;
        segments = segments.slice(1);
      }
      const head = segments[0];
      const headLower = head.toLowerCase();
      if (!head || SKIP_PATHS.has(headLower)) return null;

      if (headLower === 'c') {
        const chId = segments[1] || '';
        if (!/^\d+$/.test(chId)) return null;
        if (segments.length === 2) {
          if (sp.has('boost')) return wrapTg(buildTgUri('boost', [['channel', chId]]));
          return {
            tgUri: '',
            toWebUrl: (client) => (client === 'A' ? `https://web.telegram.org/a/#-100${chId}` : `https://web.telegram.org/k/#-${chId}`),
          };
        }
        if (segments.length >= 4 && /^\d+$/.test(segments[2]) && /^\d+$/.test(segments[3])) {
          const extra = collectParams(sp, ['comment', 't', 'task', 'option'], ['single']);
          return wrapTg(buildTgUri('privatepost', [['channel', chId], ['thread', segments[2]], ['post', segments[3]], ...extra]));
        }
        if (/^\d+$/.test(segments[2])) {
          const extra = collectParams(sp, ['thread', 'comment', 't', 'task', 'option'], ['single']);
          return wrapTg(buildTgUri('privatepost', [['channel', chId], ['post', segments[2]], ...extra]));
        }
        return null;
      }

      if (head.startsWith('+')) {
        const tail = head.slice(1);
        if (/^\d{7,15}$/.test(tail)) return wrapTg(buildTgUri('resolve', [['phone', tail], ...collectParams(sp, ['text'], ['profile'])]));
        if (/^[A-Za-z0-9_-]{6,}$/.test(tail)) return wrapTg(buildTgUri('join', [['invite', tail]]));
        return null;
      }
      if (headLower === 'joinchat' && segments[1] && /^[A-Za-z0-9_-]{6,}$/.test(segments[1])) {
        return wrapTg(buildTgUri('join', [['invite', segments[1]]]));
      }
      if (headLower === 'addlist' && segments[1]) return wrapTg(buildTgUri('addlist', [['slug', segments[1]]]));
      if (headLower === 'addstickers' && segments[1]) return wrapTg(buildTgUri('addstickers', [['set', segments[1]]]));
      if (headLower === 'addemoji' && segments[1]) return wrapTg(buildTgUri('addemoji', [['set', segments[1]]]));
      if (headLower === 'boost') {
        if (segments[1] && USERNAME_RE.test(segments[1])) return wrapTg(buildTgUri('boost', [['domain', segments[1]]]));
        if (sp.get('c') && /^\d+$/.test(sp.get('c'))) return wrapTg(buildTgUri('boost', [['channel', sp.get('c')]]));
        return null;
      }
      if (headLower === 'share' || (headLower === 'msg' && (segments[1] || '').toLowerCase() === 'url')) {
        const extra = collectParams(sp, ['url', 'text']);
        return extra.length ? wrapTg(buildTgUri('msg_url', extra)) : null;
      }

      if (!USERNAME_RE.test(head)) return null;
      if (segments.length === 1) {
        if (sp.has('boost')) return wrapTg(buildTgUri('boost', [['domain', head]]));
        const extra = collectParams(
          sp,
          ['start', 'startapp', 'admin', 'text', 'album'],
          ['profile', 'direct', 'startgroup', 'startchannel', 'videochat', 'livestream', 'voicechat']
        );
        return wrapTg(buildTgUri('resolve', [['domain', head], ...extra]));
      }
      if (segments[1].toLowerCase() === 's' && segments[2] && (/^\d+$/.test(segments[2]) || segments[2].toLowerCase() === 'live')) {
        return wrapTg(buildTgUri('resolve', [['domain', head], ['story', segments[2].toLowerCase()]]));
      }
      if (segments[1].toLowerCase() === 'a' && segments[2] && /^\d+$/.test(segments[2])) {
        return wrapTg(buildTgUri('resolve', [['domain', head], ['album', segments[2]]]));
      }
      if (segments.length >= 3 && /^\d+$/.test(segments[1]) && /^\d+$/.test(segments[2])) {
        const extra = collectParams(sp, ['comment', 't', 'task', 'option'], ['single']);
        return wrapTg(buildTgUri('resolve', [['domain', head], ['thread', segments[1]], ['post', segments[2]], ...extra]));
      }
      if (/^\d+$/.test(segments[1])) {
        const extra = collectParams(sp, ['thread', 'comment', 't', 'task', 'option'], ['single']);
        return wrapTg(buildTgUri('resolve', [['domain', head], ['post', segments[1]], ...extra]));
      }
      if (/^[A-Za-z0-9_]{3,64}$/.test(segments[1])) {
        return wrapTg(buildTgUri('resolve', [['domain', head], ['appname', segments[1]], ...collectParams(sp, ['startapp', 'mode'])]));
      }
      return null;
    };

    const target = parseTmeUrlToTarget(location.href);
    const sp = new URLSearchParams(location.search);
    const bypass = sp.has('no_web_redirect') || sp.has('stay');
    const redirectNow = (clientOverride = '') => {
      if (!target) return;
      const dest = target.toWebUrl(clientOverride || resolvePreferredWebClient());
      try { window.stop(); } catch {}
      try { location.replace(dest); } catch { location.href = dest; }
    };

    if (target && getTmeAutoRedirect() && !bypass) {
      redirectNow();
      return;
    }

    const mountTmeBar = () => {
      if (!target || !document.body || document.getElementById('tg-tme-web-bar')) return;
      const bar = document.createElement('div');
      bar.id = 'tg-tme-web-bar';
      Object.assign(bar.style, {
        position: 'fixed', top: '14px', right: '14px', zIndex: '2147483647',
        display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap',
        padding: '8px 10px', borderRadius: '10px', background: 'rgba(20, 22, 28, 0.94)',
        color: '#f4f4f6', border: '1px solid rgba(51, 144, 236, 0.45)',
        boxShadow: '0 6px 20px rgba(0,0,0,0.4)', fontSize: '12px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      });
      const mkLink = (text, bg, href) => {
        const a = document.createElement('a');
        a.textContent = text;
        a.href = href;
        Object.assign(a.style, {
          background: bg, color: '#fff', textDecoration: 'none',
          border: '1px solid rgba(255,255,255,0.18)', borderRadius: '6px',
          padding: '5px 9px', fontWeight: '600',
        });
        return a;
      };
      bar.append(
        mkLink('🌐 Web K 開啟', '#3390ec', target.toWebUrl('K')),
        mkLink('🌐 Web A 開啟', '#0e7490', target.toWebUrl('A'))
      );
      if (!getTmeAutoRedirect()) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = '⚡ 啟用自動跳轉';
        Object.assign(btn.style, {
          background: '#16a34a', color: '#fff', border: '1px solid rgba(255,255,255,0.2)',
          borderRadius: '6px', padding: '5px 9px', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
        });
        btn.addEventListener('click', () => { setTmeAutoRedirect(true); redirectNow(); });
        bar.appendChild(btn);
      }
      document.body.appendChild(bar);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountTmeBar, { once: true });
    else mountTmeBar();

    GM_registerMenuCommand(`🔀 t.me 自動跳轉網頁版：目前【${getTmeAutoRedirect() ? '開' : '關'}】`, () => {
      const next = !getTmeAutoRedirect();
      setTmeAutoRedirect(next);
      if (next && target) redirectNow();
      else location.reload();
    });
    GM_registerMenuCommand(`🎯 t.me 跳轉目標：目前【${formatTmeTargetLabel()}】`, () => {
      const cur = getTmeTargetPref();
      setTmeTargetPref(cur === 'auto' ? 'K' : cur === 'K' ? 'A' : 'auto');
      location.reload();
    });
    return;
  }

  // ====== 版本判斷（Web A / Web K）與基本設定 ======
  const CLIENT_KIND = /^\/k(?:\/|$)/i.test(location.pathname) ? 'K' : 'A';
  saveLastWebClient(CLIENT_KIND);
  const PHOTO_RECOMMEND_THRESHOLD = 4;                  // 達 4 張以上亮綠燈推薦批次另存
  const MAX_FILENAME_LEN = 160;                         // 檔名安全上限
  const MAX_DOWNLOADED_RECORDS = 3000;                  // 已下載標記上限（自動淘汰最舊）
  const DISK_STREAM_THRESHOLD_BYTES = 64 * 1024 * 1024; // 達 64MB 自動啟用硬碟串流直寫（OPFS / File System Access）
  const OPFS_TMP_DIR_NAME = 'tg_passive_helper_tmp';
  const OPFS_STALE_MS = 30 * 60 * 1000;                 // 啟動時自動清理超過 30 分鐘的殘留暫存檔

  const DOWNLOADED_STORE_KEY = 'tg_downloaded_v1';
  const POS_STORE_KEY = 'tg_panel_pos_v1';
  const UNLOCK_PROTECT_KEY = 'tg_unlock_protect_v1';
  const WEB_A_AUTO_FULLRES_KEY = 'tg_web_a_auto_fullres_v1';
  const PANEL_ROOT_ID = 'tg-passive-helper-root';
  const UNLOCK_STYLE_ID = 'tg-passive-unlock-style';

  const pageWin =
    typeof unsafeWindow !== 'undefined' && unsafeWindow
      ? unsafeWindow.self || unsafeWindow
      : window;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pad2 = (n) => String(n).padStart(2, '0');

  const fmtTime = (ts) => {
    if (!ts) return '-';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '-';
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };

  const fmtDateCompactFromTs = (unixSecOrMs) => {
    const n = Number(unixSecOrMs);
    if (!Number.isFinite(n) || n <= 0) return '';
    const d = new Date(n < 1e12 ? n * 1000 : n);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
  };

  const EN_MONTHS = {
    january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4,
    may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8,
    september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
  };

  const parseTgDateCompact = (raw) => {
    let s = String(raw || '').trim();
    if (!s) return '';
    s = s
      .replace(/^\s*\d+\s+(?:of|\/)\s+\d+\s*[•·]?\s*/i, '')
      .replace(/(?:\s+at\s+|\s*,\s*|\s+)\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?\s*$/i, '')
      .trim()
      .replace(/,+$/, '')
      .trim();
    if (!s) return '';
    const now = new Date();
    const fmt = (y, mo, day) => `${y}${pad2(mo)}${pad2(day)}`;

    if (/^(?:today|今天|今日)$/i.test(s)) {
      return fmt(now.getFullYear(), now.getMonth() + 1, now.getDate());
    }
    if (/^(?:yesterday|昨天|昨日)$/i.test(s)) {
      const d = new Date(now);
      d.setDate(d.getDate() - 1);
      return fmt(d.getFullYear(), d.getMonth() + 1, d.getDate());
    }

    let m = s.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
    if (m) return fmt(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})月(\d{1,2})日$/);
    if (m) {
      let y = now.getFullYear();
      if (new Date(y, +m[1] - 1, +m[2]).getTime() > now.getTime() + 86400000) y -= 1;
      return fmt(y, +m[1], +m[2]);
    }

    m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) return fmt(+m[1], +m[2], +m[3]);

    m = s.match(/^([A-Za-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
    if (m && EN_MONTHS[m[1].toLowerCase()]) {
      const mo = EN_MONTHS[m[1].toLowerCase()];
      const day = +m[2];
      let y = m[3] ? +m[3] : now.getFullYear();
      if (!m[3] && new Date(y, mo - 1, day).getTime() > now.getTime() + 86400000) y -= 1;
      return fmt(y, mo, day);
    }

    m = s.match(/^(\d{1,2})\s+([A-Za-z]+)(?:,?\s+(\d{4}))?$/);
    if (m && EN_MONTHS[m[2].toLowerCase()]) {
      const mo = EN_MONTHS[m[2].toLowerCase()];
      const day = +m[1];
      let y = m[3] ? +m[3] : now.getFullYear();
      if (!m[3] && new Date(y, mo - 1, day).getTime() > now.getTime() + 86400000) y -= 1;
      return fmt(y, mo, day);
    }

    const parsed = Date.parse(s);
    if (!Number.isNaN(parsed)) {
      const d = new Date(parsed);
      return fmt(d.getFullYear(), d.getMonth() + 1, d.getDate());
    }
    return '';
  };

  const copyText = (text) => {
    try {
      GM_setClipboard(text);
      return true;
    } catch {
      try {
        navigator.clipboard?.writeText(text);
        return true;
      } catch {
        return false;
      }
    }
  };

  // ====== 跨版（Web A ⇄ Web K）正規化工具 ======
  const normalizeWebKMid = (rawMid) => {
    const intPart = String(rawMid || '').trim().split('.')[0];
    if (!/^\d+$/.test(intPart)) return '';
    try {
      const low32 = BigInt(intPart) & 0xFFFFFFFFn;
      return low32 > 0n ? low32.toString() : intPart;
    } catch {
      const n = Number(intPart);
      if (!Number.isFinite(n) || n <= 0) return '';
      return String(n >= 4294967296 ? n % 4294967296 : Math.trunc(n));
    }
  };

  const normalizePeerInfo = (rawPeerId, isChannelHint = false) => {
    const raw = String(rawPeerId || '').trim();
    if (!/^-?\d+$/.test(raw)) return { rawPeerId: raw, canonicalPeer: raw || 'unknown', channelInternalId: '' };
    if (!raw.startsWith('-')) {
      return { rawPeerId: raw, canonicalPeer: `u:${raw}`, channelInternalId: '' };
    }
    const abs = raw.slice(1);
    if (CLIENT_KIND === 'A') {
      if (abs.startsWith('100') && abs.length >= 12) {
        const ch = abs.slice(3);
        return { rawPeerId: raw, canonicalPeer: `c:${ch}`, channelInternalId: ch };
      }
      return { rawPeerId: raw, canonicalPeer: `g:${abs}`, channelInternalId: '' };
    }
    if (isChannelHint || abs.length >= 10) {
      return { rawPeerId: raw, canonicalPeer: `c:${abs}`, channelInternalId: abs };
    }
    return { rawPeerId: raw, canonicalPeer: `g:${abs}`, channelInternalId: '' };
  };

  const parseStreamUrlMeta = (rawUrl) => {
    const url = String(rawUrl || '');
    const out = { docKey: '', size: 0, mimeType: '', origFileName: '' };
    if (!url) return out;

    const progMatch = url.match(/\/progressive\/([^/?#]+)/i);
    if (progMatch) {
      out.docKey = progMatch[1];
      return out;
    }

    const streamIdx = url.indexOf('/stream/');
    if (streamIdx >= 0) {
      const encoded = url.slice(streamIdx + 8).split(/[?#]/)[0];
      try {
        const meta = JSON.parse(decodeURIComponent(encoded));
        if (meta && typeof meta === 'object') {
          const id = meta.location?.id || meta.id || '';
          if (id) out.docKey = `document${id}`;
          if (Number(meta.size) > 0) out.size = Number(meta.size);
          if (meta.mimeType) out.mimeType = String(meta.mimeType);
          if (meta.fileName) out.origFileName = String(meta.fileName);
        }
      } catch {}
    }
    return out;
  };

  // ====== 檔名產生器：Telegram_<頻道名>[_YYYYMMDD]_msg<ID>[_p序號].ext ======
  const sanitizeFilenamePart = (s, trimEdges = true) => {
    let out = String(s || '')
      .replace(/[\u0000-\u001f\u007f<>:"/\\|?*\u200b-\u200d\ufeff]/g, '')
      .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')
      .replace(/\s+/g, '_');
    if (trimEdges) out = out.replace(/^[.\s_]+|[.\s_]+$/g, '');
    return out;
  };

  const buildMediaFilename = (chatName, idStr, suffix = '', ext = 'jpg', dateCompact = '') => {
    const cleanId = sanitizeFilenamePart(idStr, true) || 'media';
    const cleanSuffix = sanitizeFilenamePart(suffix, false);
    const cleanExt = String(ext || 'jpg').replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg';
    const dateSeg = dateCompact ? `_${dateCompact}` : '';
    const tail = `${dateSeg}_${cleanId}${cleanSuffix}.${cleanExt}`;
    const prefix = 'Telegram_';
    let cleanChat = sanitizeFilenamePart(chatName);
    if (!cleanChat) return `Telegram${tail}`;
    const maxChatLen = Math.max(16, MAX_FILENAME_LEN - prefix.length - tail.length);
    if (cleanChat.length > maxChatLen) {
      cleanChat = cleanChat.slice(0, maxChatLen).replace(/[+._-]+$/, '');
    }
    return `${prefix}${cleanChat}${tail}`;
  };

  // ====== 本機儲存工具：A/K 跨版互通已下載記憶 + 懸浮列位置 + 保護解鎖開關 ======
  const parseStoreObj = (key) => {
    try {
      const raw = GM_getValue(key, '');
      if (!raw) return null;
      const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return obj && typeof obj === 'object' ? obj : null;
    } catch {
      return null;
    }
  };

  const getUnlockProtection = () => {
    try { return Boolean(GM_getValue(UNLOCK_PROTECT_KEY, true)); } catch { return true; }
  };
  const setUnlockProtection = (enabled) => {
    try { GM_setValue(UNLOCK_PROTECT_KEY, Boolean(enabled)); } catch {}
  };
  const getWebAAutoFullRes = () => {
    try { return Boolean(GM_getValue(WEB_A_AUTO_FULLRES_KEY, true)); } catch { return true; }
  };
  const setWebAAutoFullRes = (enabled) => {
    try { GM_setValue(WEB_A_AUTO_FULLRES_KEY, Boolean(enabled)); } catch {}
  };

  const loadDownloadedMap = () => parseStoreObj(DOWNLOADED_STORE_KEY) || {};
  const saveDownloadedMap = (map) => {
    try {
      const entries = Object.entries(map);
      if (entries.length > MAX_DOWNLOADED_RECORDS) {
        entries.sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0));
        map = Object.fromEntries(entries.slice(0, MAX_DOWNLOADED_RECORDS));
      }
      GM_setValue(DOWNLOADED_STORE_KEY, JSON.stringify(map));
    } catch {}
  };

  const getBundleDownloadKeys = (bundle) => {
    if (!bundle) return [];
    const keys = [];
    const push = (k) => { if (k && !keys.includes(k)) keys.push(k); };
    const canonPeer = bundle.canonicalPeer || 'unknown';
    const rawPeer = bundle.chatPeerId || '';

    if (bundle.albumMainId) push(`tg:${canonPeer}:msg:${bundle.albumMainId}`);
    if (bundle.msgId) push(`tg:${canonPeer}:msg:${bundle.msgId}`);

    const first = bundle.items?.[0];
    if (first?.docKey) push(`tg:${canonPeer}:doc:${first.docKey}`);

    if (rawPeer && rawPeer !== canonPeer) {
      if (bundle.albumMainId) push(`tg:${rawPeer}:msg:${bundle.albumMainId}`);
      if (bundle.msgId) push(`tg:${rawPeer}:msg:${bundle.msgId}`);
      if (first?.docKey) push(`tg:${rawPeer}:doc:${first.docKey}`);
    }

    if ((bundle.mode === 'viewer' || bundle.mode === 'story') && !first?.docKey && first?.url) {
      push(`tg:${canonPeer}:src:${first.url.slice(-48)}`);
    }
    return keys;
  };

  const getDownloadedRecord = (bundle) => {
    const keys = getBundleDownloadKeys(bundle);
    if (!keys.length) return null;
    const map = loadDownloadedMap();
    for (const k of keys) {
      if (map[k]) return { key: k, ...map[k] };
    }
    return null;
  };

  const markBundleDownloaded = (bundle, kind, count = 1) => {
    const keys = getBundleDownloadKeys(bundle);
    if (!keys.length) return null;
    const map = loadDownloadedMap();
    const entry = {
      at: Date.now(),
      kind: String(kind || 'media'),
      count: Number(count) || 1,
      id: bundle.idLabel || '',
      chat: bundle.chatName || '',
      client: CLIENT_KIND,
    };
    map[keys[0]] = entry;
    const docKeyEntry = keys.find((k) => k.includes(':doc:'));
    if (docKeyEntry && docKeyEntry !== keys[0]) map[docKeyEntry] = entry;
    saveDownloadedMap(map);
    return { key: keys[0], ...entry };
  };

  const clearBundleDownloaded = (bundle) => {
    const keys = getBundleDownloadKeys(bundle);
    if (!keys.length) return 0;
    const map = loadDownloadedMap();
    let removed = 0;
    for (const k of keys) {
      if (map[k]) { delete map[k]; removed++; }
    }
    if (removed) saveDownloadedMap(map);
    return removed;
  };

  const loadSavedPos = () => {
    const obj = parseStoreObj(POS_STORE_KEY);
    if (obj && typeof obj.left === 'number' && typeof obj.top === 'number') {
      return { left: obj.left, top: obj.top };
    }
    return null;
  };
  const savePos = (left, top) => {
    try { GM_setValue(POS_STORE_KEY, JSON.stringify({ left: Math.round(left), top: Math.round(top) })); } catch {}
  };
  const clearSavedPos = () => {
    try { GM_setValue(POS_STORE_KEY, ''); } catch {}
  };

  // ====== 保護解鎖（Web A / Web K 雙邊穿透 .protector 與預覽疊層 + 媒體右鍵與文字複製完整解鎖）======
  let unlockStyleEl = null;
  const UNLOCK_CSS = `
    html .protector,
    html .Message .media-inner canvas.thumbnail,
    html .Message .media-inner img.thumbnail,
    html .Message .media-inner .icon-play,
    html #MediaViewer canvas.thumbnail,
    html .bubble .attachment canvas.canvas-thumbnail,
    html .bubble .attachment canvas.thumbnail,
    html .bubble .album-item canvas.thumbnail,
    html .media-viewer-whole canvas.thumbnail {
      pointer-events: none !important;
    }
    html #MediaViewer .is-protected,
    html #StoryViewer .is-protected,
    html .Message.is-protected img.full-media,
    html .Message.is-protected video.full-media,
    html #MediaViewer img,
    html #MediaViewer video,
    html #StoryViewer img,
    html #StoryViewer video,
    html #RightColumn .Media img.full-media,
    html .no-forwards img,
    html .no-forwards video,
    html .media-viewer-whole.no-forwards img,
    html .media-viewer-whole.no-forwards video,
    html .media-viewer-whole .media-viewer-mover img,
    html .media-viewer-whole .media-viewer-mover video,
    html #stories-viewer img,
    html #stories-viewer video {
      pointer-events: auto !important;
      -webkit-touch-callout: default !important;
      -webkit-user-drag: auto !important;
    }
    html body .Message.is-protected,
    html body .Message.is-protected .text-content,
    html body .Message.is-protected .emoji,
    html body #MediaViewer .MediaViewerFooter,
    html body #MediaViewer .media-text,
    html body .no-forwards,
    html body .no-forwards .bubble-content,
    html body .no-forwards .message,
    html body .no-forwards [data-message-text-source],
    html body .media-viewer-whole.no-forwards,
    html body .media-viewer-whole.no-forwards .media-viewer-caption,
    html body .media-viewer-whole.no-forwards .media-viewer-caption .translatable-message {
      -webkit-user-select: text !important;
      user-select: text !important;
    }
  `;

  const syncUnlockProtectionStyle = () => {
    const enabled = getUnlockProtection();
    if (enabled) {
      const targetParent = document.head || document.documentElement;
      if (!targetParent) return;
      let style = document.getElementById(UNLOCK_STYLE_ID) || (unlockStyleEl?.isConnected ? unlockStyleEl : null);
      if (!style) {
        try {
          style = document.createElement('style');
          style.id = UNLOCK_STYLE_ID;
          style.textContent = UNLOCK_CSS;
          targetParent.appendChild(style);
          unlockStyleEl = style;
          return;
        } catch {
          try {
            if (typeof GM_addStyle === 'function') {
              unlockStyleEl = GM_addStyle(UNLOCK_CSS);
              if (unlockStyleEl) unlockStyleEl.id = UNLOCK_STYLE_ID;
            }
          } catch {}
          return;
        }
      }
      if (style.textContent !== UNLOCK_CSS) style.textContent = UNLOCK_CSS;
      if (document.head) {
        if (style.parentElement !== document.head) {
          document.head.appendChild(style);
        } else {
          let hasLaterStyle = false;
          for (let n = style.nextElementSibling; n; n = n.nextElementSibling) {
            if (n.tagName === 'STYLE' || (n.tagName === 'LINK' && /stylesheet/i.test(n.getAttribute('rel') || ''))) {
              hasLaterStyle = true;
              break;
            }
          }
          if (hasLaterStyle) document.head.appendChild(style);
        }
      }
      unlockStyleEl = style;
    } else {
      try { unlockStyleEl?.remove(); } catch {}
      document.querySelectorAll(`#${UNLOCK_STYLE_ID}`).forEach((node) => {
        try { node.remove(); } catch {}
      });
      unlockStyleEl = null;
    }
  };

  if (document.documentElement) syncUnlockProtectionStyle();

  const PROTECTED_SCOPE_SELECTOR =
    '.is-protected, .no-forwards, #MediaViewer, #StoryViewer, .media-viewer-whole, #stories-viewer, #RightColumn .Media';
  const CONTROL_EXCLUDE_SELECTOR =
    '.VideoPlayerControls, .ckin__controls, .media-viewer-head, .MediaViewerActions, .media-viewer-topbar, .media-viewer-buttons, .zoom-container, button, .Button';
  const MEDIA_CANVAS_SELECTOR =
    '#MediaViewer .MediaViewerContent, #StoryViewer, .media-viewer-whole .media-viewer-movers, #stories-viewer';
  const EDITABLE_SELECTOR =
    'input, textarea, [contenteditable="true"], [contenteditable=""]';

  const toElement = (n) => {
    if (!n) return null;
    if (n.nodeType === 1) return n;
    return n.parentElement || (n.parentNode && n.parentNode.nodeType === 1 ? n.parentNode : null);
  };

  const isSelectionInsideProtected = () => {
    let sel = null;
    try { sel = window.getSelection?.(); } catch { return false; }
    if (!sel || sel.isCollapsed) return false;
    const text = String(sel.toString() || '').trim();
    if (!text) return false;
    const anchorEl = toElement(sel.anchorNode);
    if (anchorEl?.closest?.(PROTECTED_SCOPE_SELECTOR)) return true;
    const focusEl = toElement(sel.focusNode);
    if (focusEl?.closest?.(PROTECTED_SCOPE_SELECTOR)) return true;
    try {
      if (sel.rangeCount > 0) {
        const commonEl = toElement(sel.getRangeAt(0)?.commonAncestorContainer);
        if (commonEl?.closest?.(PROTECTED_SCOPE_SELECTOR)) return true;
      }
    } catch {}
    return false;
  };

  const isRealMediaEl = (el) => {
    if (!el || el.nodeType !== 1) return false;
    if (el.tagName !== 'IMG' && el.tagName !== 'VIDEO') return false;
    if (el.classList?.contains('emoji') || el.classList?.contains('custom-emoji') || el.classList?.contains('media-sticker')) return false;
    if (el.closest?.('.Avatar, .avatar, .emoji, .custom-emoji, custom-emoji-element, .media-sticker')) return false;
    return true;
  };

  const findMediaUnderEvent = (e, el) => {
    if (isRealMediaEl(el)) return el;
    if (
      typeof document.elementsFromPoint === 'function' &&
      Number.isFinite(e?.clientX) &&
      Number.isFinite(e?.clientY)
    ) {
      try {
        const stack = document.elementsFromPoint(e.clientX, e.clientY);
        for (const node of stack) {
          if (!node || node.nodeType !== 1) continue;
          if (node.closest?.(`#${PANEL_ROOT_ID}`)) continue;
          if (isRealMediaEl(node)) return node;
        }
      } catch {}
    }
    return null;
  };

  const shouldPassthroughContextMenu = (e, el) => {
    if (el?.closest?.(`#${PANEL_ROOT_ID}`)) return false;
    if (e.altKey) return true;
    const inProtected = Boolean(el?.closest?.(PROTECTED_SCOPE_SELECTOR));
    const hasProtectedSel = isSelectionInsideProtected();
    if (!inProtected && !hasProtectedSel) return false;
    if (el?.closest?.(CONTROL_EXCLUDE_SELECTOR) && !hasProtectedSel) return false;
    if (findMediaUnderEvent(e, el)) return true;
    if (el?.closest?.(MEDIA_CANVAS_SELECTOR)) return true;
    return hasProtectedSel;
  };

  const stopEventHard = (e) => {
    try { e.stopImmediatePropagation(); } catch {}
    try { e.stopPropagation(); } catch {}
  };

  const ensureImgDraggable = (mediaEl) => {
    if (mediaEl && mediaEl.tagName === 'IMG' && mediaEl.getAttribute('draggable') === 'false') {
      try { mediaEl.draggable = true; } catch {}
    }
  };

  const installProtectionUnlockListeners = () => {
    const onContextMenu = (e) => {
      if (!getUnlockProtection()) return;
      const el = toElement(e.target);
      if (shouldPassthroughContextMenu(e, el)) stopEventHard(e);
    };

    const onMouseDown = (e) => {
      if (!getUnlockProtection()) return;
      const el = toElement(e.target);
      if (!el || el.closest?.(`#${PANEL_ROOT_ID}`)) return;
      const inProtected = Boolean(el.closest?.(PROTECTED_SCOPE_SELECTOR));
      if (inProtected) {
        const media = findMediaUnderEvent(e, el);
        ensureImgDraggable(media);
      }
      if (e.button === 2 && shouldPassthroughContextMenu(e, el)) {
        stopEventHard(e);
      }
    };

    const onMouseUp = (e) => {
      if (!getUnlockProtection()) return;
      if (e.button !== 2) return;
      const el = toElement(e.target);
      if (!el || el.closest?.(`#${PANEL_ROOT_ID}`)) return;
      if (shouldPassthroughContextMenu(e, el)) {
        const media = findMediaUnderEvent(e, el);
        ensureImgDraggable(media);
        stopEventHard(e);
      }
    };

    const onDragStart = (e) => {
      if (!getUnlockProtection()) return;
      const el = toElement(e.target);
      if (!el || el.closest?.(`#${PANEL_ROOT_ID}`)) return;
      const inProtected = Boolean(el.closest?.(PROTECTED_SCOPE_SELECTOR));
      const hasProtectedSel = isSelectionInsideProtected();
      if (!inProtected && !hasProtectedSel) return;
      const media = findMediaUnderEvent(e, el);
      ensureImgDraggable(media);
      if (media || hasProtectedSel) stopEventHard(e);
    };

    const onCopyOrCut = (e) => {
      if (!getUnlockProtection()) return;
      const el = toElement(e.target);
      if (el?.closest?.(`#${PANEL_ROOT_ID}`)) return;
      if (el?.closest?.(PROTECTED_SCOPE_SELECTOR) || isSelectionInsideProtected()) {
        stopEventHard(e);
      }
    };

    const onSelectStart = (e) => {
      if (!getUnlockProtection()) return;
      const el = toElement(e.target);
      if (!el || el.closest?.(`#${PANEL_ROOT_ID}`)) return;
      if (el.closest?.(CONTROL_EXCLUDE_SELECTOR)) return;
      if (el.closest?.(PROTECTED_SCOPE_SELECTOR) || isSelectionInsideProtected()) {
        stopEventHard(e);
      }
    };

    const onKeyDown = (e) => {
      if (!getUnlockProtection()) return;
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (e.key !== 'c' && e.key !== 'C') return;
      const el = toElement(e.target);
      if (el?.closest?.(EDITABLE_SELECTOR)) return;
      if (isSelectionInsideProtected()) stopEventHard(e);
    };

    window.addEventListener('contextmenu', onContextMenu, { capture: true });
    window.addEventListener('mousedown', onMouseDown, { capture: true });
    window.addEventListener('mouseup', onMouseUp, { capture: true });
    window.addEventListener('dragstart', onDragStart, { capture: true });
    window.addEventListener('copy', onCopyOrCut, { capture: true });
    window.addEventListener('cut', onCopyOrCut, { capture: true });
    window.addEventListener('selectstart', onSelectStart, { capture: true });
    window.addEventListener('keydown', onKeyDown, { capture: true });
  };
  installProtectionUnlockListeners();

  // ====== 共用媒體解析工具 & Web A / Web K 雙適配器 ======
  const peerUsernameCache = new Map();
  const webAFullResCache = new Map();
  const MAX_WEB_A_FULLRES_CACHE = 300;
  let currentCanonicalPeer = '';
  let hoveredRawMsgKey = '';
  let pinnedRawMsgKey = '';
  let downloadBusy = false;
  let activeAbortController = null;
  let lastClickedMessageContext = null;
  let isScriptAutoViewerActive = false;
  let webAViewerWasOpen = false;
  let webKViewerWasOpen = false;

  const setWebAFullResCache = (keys, entry) => {
    if (!entry || !entry.url) return;
    for (const k of keys) {
      if (!k) continue;
      if (webAFullResCache.has(k)) webAFullResCache.delete(k);
      webAFullResCache.set(k, entry);
    }
    while (webAFullResCache.size > MAX_WEB_A_FULLRES_CACHE) {
      const oldestKey = webAFullResCache.keys().next().value;
      if (oldestKey === undefined) break;
      webAFullResCache.delete(oldestKey);
    }
  };

  const getWebAFullResCache = (keys) => {
    for (const k of keys) {
      if (!k) continue;
      if (webAFullResCache.has(k)) return webAFullResCache.get(k);
    }
    return null;
  };

  const deleteWebAFullResCache = (keys) => {
    for (const k of keys) {
      if (k) webAFullResCache.delete(k);
    }
  };

  const parseWebAExpectedDims = (mediaInner) => {
    if (!mediaInner) return { expectedWidth: 0, expectedHeight: 0 };
    let rawW = mediaInner.style?.getPropertyValue?.('--media-width') || '';
    let rawAr = mediaInner.style?.getPropertyValue?.('--media-aspect-ratio') || '';
    if ((!rawW || !rawAr) && typeof getComputedStyle === 'function') {
      try {
        const cs = getComputedStyle(mediaInner);
        if (!rawW) rawW = cs.getPropertyValue('--media-width') || '';
        if (!rawAr) rawAr = cs.getPropertyValue('--media-aspect-ratio') || '';
      } catch {}
    }
    const expectedWidth = parseFloat(rawW) || 0;
    const aspectRatio = parseFloat(rawAr) || 0;
    const expectedHeight = expectedWidth > 0 && aspectRatio > 0 ? Math.round(expectedWidth / aspectRatio) : 0;
    return { expectedWidth, expectedHeight };
  };

  const isWebAPreviewOnly = (width, height, expectedWidth, expectedHeight) =>
    (expectedWidth > 0 && width > 0 && expectedWidth > width + 4) ||
    (expectedHeight > 0 && height > 0 && expectedHeight > height + 4) ||
    (expectedWidth === 0 && Math.max(width, height) === 800);

  const resolveAbsMediaUrl = (raw) => {
    const s = String(raw || '').trim();
    if (!s || s === 'data:,' || s.startsWith('data:,')) return '';
    if (/\/img-apple-\d+\/|\/assets\/img\/emoji\/|\/assets\/blank-/i.test(s)) return '';
    if (/^(?:blob:|data:(?:image|video)\/)/i.test(s)) return s;
    try {
      const abs = new URL(s, location.href).href;
      return /^https?:\/\//i.test(abs) ? abs : '';
    } catch {
      return '';
    }
  };

  const buildCleanMessageUrl = (chatMeta, msgId) => {
    if (!chatMeta) return location.href;
    const { username, channelInternalId } = chatMeta;
    if (username) return msgId ? `https://t.me/${username}/${msgId}` : `https://t.me/${username}`;
    if (channelInternalId) {
      return msgId ? `https://t.me/c/${channelInternalId}/${msgId}` : `https://t.me/c/${channelInternalId}`;
    }
    return location.href;
  };

  const isVisibleElement = (el, minW = 20, minH = 20) => {
    if (!el || !el.isConnected) return false;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width >= minW && r.height >= minH;
  };

  // --- Web A (/a/) 適配器 ---
  const adapterA = {
    getChatMeta() {
      let rawPeerId = '';
      const headerAvatar = document.querySelector('.MiddleHeader .ChatInfo .Avatar[data-peer-id]');
      if (headerAvatar) rawPeerId = (headerAvatar.getAttribute('data-peer-id') || '').trim();
      if (!rawPeerId) {
        const msgList = document.querySelector('#MiddleColumn .MessageList[data-list-key]');
        const m = (msgList?.getAttribute('data-list-key') || '').trim().match(/^(-?\d+)_/);
        if (m) rawPeerId = m[1];
      }
      if (!rawPeerId && location.hash) {
        const m = location.hash.match(/^#(-?\d+)/);
        if (m) rawPeerId = m[1];
      }
      const peerInfo = normalizePeerInfo(rawPeerId, false);
      const chatName = (document.querySelector('.MiddleHeader .ChatInfo .fullName')?.textContent || document.title || '')
        .replace(/\s+/g, ' ').trim();

      if (rawPeerId) {
        const rightPeer = document.querySelector('#RightColumn .ProfileInfo .Avatar[data-peer-id]')?.getAttribute('data-peer-id')?.trim();
        if (rightPeer === rawPeerId) {
          for (const el of document.querySelectorAll('#RightColumn .ChatExtra .multiline-item .title')) {
            const m = (el.textContent || '').trim().match(/^(?:https?:\/\/)?t\.me\/([A-Za-z0-9_]{4,})$/i);
            if (m) {
              peerUsernameCache.set(peerInfo.canonicalPeer, m[1]);
              break;
            }
          }
        }
      }
      const username = peerUsernameCache.get(peerInfo.canonicalPeer) || '';
      return { ...peerInfo, chatName, username };
    },

    findMessageByRawKey(rawKey) {
      return rawKey ? document.querySelector(`#MiddleColumn .Message[data-message-id="${rawKey}"]`) : null;
    },

    getHoverMessageFromTarget(target) {
      const msg = target.closest('#MiddleColumn .Message.message-list-item[data-message-id]');
      if (!msg || !msg.querySelector('.content-inner > .media-inner, .content-inner > .Album')) return '';
      return (msg.getAttribute('data-message-id') || '').trim();
    },

    findBestVisibleMessage() {
      const vh = window.innerHeight || 720;
      const focusY = vh * 0.48;
      let bestEl = null;
      let bestDist = Infinity;
      for (const m of document.querySelectorAll('#MiddleColumn .Message.message-list-item[data-message-id]')) {
        if (!m.querySelector('.content-inner > .media-inner, .content-inner > .Album')) continue;
        const r = m.getBoundingClientRect();
        if (r.bottom <= 60 || r.top >= vh - 40) continue;
        const dist = Math.abs((r.top + r.bottom) / 2 - focusY);
        if (dist < bestDist) { bestDist = dist; bestEl = m; }
      }
      return bestEl;
    },

    parseMediaUnit(mediaInner, idx, fallbackSubId) {
      const subMatch = (mediaInner.id || '').match(/album-media-message-(\d+)/);
      const subMsgId = subMatch ? subMatch[1] : fallbackSubId;
      const durText = (mediaInner.querySelector('.message-media-duration')?.textContent || '').trim();
      const isGifBadge = /^gif$/i.test(durText);
      const hasPlayIcon = Boolean(mediaInner.querySelector('.icon-play'));

      const videoEl = mediaInner.querySelector('video.full-media, video');
      const rawVidSrc = videoEl
        ? videoEl.currentSrc || videoEl.src || videoEl.querySelector('source[src]')?.src || ''
        : '';
      const videoUrl = resolveAbsMediaUrl(rawVidSrc);

      if (videoUrl) {
        const meta = parseStreamUrlMeta(videoUrl);
        return {
          kind: isGifBadge ? 'gif' : 'video',
          url: videoUrl,
          docKey: meta.docKey,
          knownSize: meta.size,
          mimeType: meta.mimeType,
          subMsgId,
          index: idx,
          width: Number(videoEl.videoWidth) || 0,
          height: Number(videoEl.videoHeight) || 0,
          duration: durText,
          unloaded: false,
        };
      }

      if (hasPlayIcon || durText) {
        return {
          kind: isGifBadge ? 'gif' : 'video',
          url: '', docKey: '', knownSize: 0, mimeType: '', subMsgId, index: idx,
          width: 0, height: 0, duration: durText, unloaded: true,
        };
      }

      const fullImg = mediaInner.querySelector('img.full-media');
      const imgUrl = resolveAbsMediaUrl(fullImg ? fullImg.currentSrc || fullImg.src || '' : '');
      if (imgUrl) {
        const width = Number(fullImg.naturalWidth) || 0;
        const height = Number(fullImg.naturalHeight) || 0;
        const { expectedWidth, expectedHeight } = parseWebAExpectedDims(mediaInner);
        const isPreviewOnly = isWebAPreviewOnly(width, height, expectedWidth, expectedHeight);
        return {
          kind: 'photo',
          url: imgUrl, docKey: '', knownSize: 0, mimeType: '', subMsgId, index: idx,
          width, height,
          expectedWidth, expectedHeight, isPreviewOnly,
          mediaInnerEl: mediaInner, rawMsgKey: fallbackSubId,
          duration: '', unloaded: false,
        };
      }
      return null;
    },

    inspectMessage(msgEl, chatMeta) {
      if (!msgEl || !msgEl.isConnected) return null;
      const rawMsgKey = (msgEl.getAttribute('data-message-id') || '').trim();
      const msgId = rawMsgKey;
      const isProtected = msgEl.classList.contains('is-protected');
      const albumMainId = (msgEl.querySelector('.bottom-marker')?.getAttribute('data-album-main-id') || '').trim();
      const dateLabel = (msgEl.closest('.message-date-group')?.querySelector('.sticky-date .sticky-date-text')?.textContent || '').trim();
      const dateCompact = parseTgDateCompact(dateLabel);
      const timeText = (msgEl.querySelector('.MessageMeta .message-time')?.textContent || '').trim();

      const items = [];
      const albumInners = msgEl.querySelectorAll('.content-inner > .Album .album-item .media-inner');
      const targets = albumInners.length ? albumInners : msgEl.querySelectorAll('.content-inner > .media-inner');
      targets.forEach((inner, i) => {
        if (inner.closest('.WebPage, .EmbeddedMessage, .message-subheader')) return;
        const parsed = this.parseMediaUnit(inner, i + 1, msgId);
        if (parsed) items.push(parsed);
      });

      const textEl = msgEl.querySelector('.content-inner > .text-content');
      let caption = '';
      if (textEl) {
        const clone = textEl.cloneNode(true);
        clone.querySelectorAll('.MessageMeta, .Reactions').forEach((n) => n.remove());
        caption = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      }

      return {
        mode: 'message', rawMsgKey,
        chatPeerId: chatMeta.rawPeerId, canonicalPeer: chatMeta.canonicalPeer,
        chatName: chatMeta.chatName, username: chatMeta.username,
        msgId, albumMainId, idLabel: msgId ? `msg${msgId}` : 'msg',
        dateLabel, dateCompact, timeText, isProtected, isAlbum: albumInners.length > 0, caption,
        items,
        photos: items.filter((x) => x.kind === 'photo' && !x.unloaded),
        videos: items.filter((x) => (x.kind === 'video' || x.kind === 'gif') && !x.unloaded),
        unloadedVideos: items.filter((x) => x.unloaded),
        cleanUrl: buildCleanMessageUrl(chatMeta, msgId),
      };
    },

    detectViewer(chatMeta) {
      const viewer = document.getElementById('MediaViewer');
      if (!viewer || !isVisibleElement(viewer, 120, 120) || viewer.classList.contains('closing')) {
        if (webAViewerWasOpen && !isScriptAutoViewerActive) {
          lastClickedMessageContext = null;
        }
        webAViewerWasOpen = false;
        return null;
      }

      const ctx =
        lastClickedMessageContext &&
        lastClickedMessageContext.canonicalPeer === chatMeta.canonicalPeer &&
        (webAViewerWasOpen || Date.now() - lastClickedMessageContext.at <= 5000)
          ? lastClickedMessageContext
          : null;
      webAViewerWasOpen = true;

      const slide = viewer.querySelector('.MediaViewerSlide--active') || viewer;
      const items = [];
      const videoEl = slide.querySelector('.VideoPlayer video, video.full-media, video');
      const videoUrl = resolveAbsMediaUrl(videoEl ? videoEl.currentSrc || videoEl.src || videoEl.querySelector('source[src]')?.src || '' : '');

      if (videoUrl) {
        const meta = parseStreamUrlMeta(videoUrl);
        items.push({
          kind: 'video', url: videoUrl, docKey: meta.docKey, knownSize: meta.size, mimeType: meta.mimeType,
          subMsgId: ctx?.subMsgId || '', index: 1,
          width: Number(videoEl.videoWidth) || 0, height: Number(videoEl.videoHeight) || 0, duration: '', unloaded: false,
        });
      } else {
        const imgs = Array.from(slide.querySelectorAll('.MediaViewerContent img, img.full-media, img')).filter((img) => {
          if (img.closest('.Avatar, .SenderInfo, .media-viewer-head, .MediaViewerActions, .emoji, .custom-emoji, .VideoPlayerControls')) return false;
          return Boolean(resolveAbsMediaUrl(img.currentSrc || img.src || ''));
        });
        const nonThumb = imgs.filter((img) => !img.classList.contains('thumbnail'));
        const pool = nonThumb.length ? nonThumb : imgs;
        pool.sort((a, b) => (b.naturalWidth * b.naturalHeight) - (a.naturalWidth * a.naturalHeight));
        const best = pool[0];
        if (best) {
          const url = resolveAbsMediaUrl(best.currentSrc || best.src);
          const width = Number(best.naturalWidth) || 0;
          const height = Number(best.naturalHeight) || 0;
          const expectedWidth = ctx?.expectedWidth || 0;
          const expectedHeight = ctx?.expectedHeight || 0;
          const inlineBlobUrl = ctx?.inlineBlobUrl || '';
          const subMsgId = ctx?.subMsgId || '';
          const rawMsgKey = ctx?.msgId || '';
          const isPreviewOnly = isWebAPreviewOnly(width, height, expectedWidth, expectedHeight);
          items.push({
            kind: 'photo', url, docKey: '', knownSize: 0, mimeType: '',
            subMsgId, rawMsgKey, index: 1,
            width, height, expectedWidth, expectedHeight, isPreviewOnly, inlineBlobUrl,
            duration: '', unloaded: false,
          });
          if (ctx && width > 0 && height > 0) {
            const meetsExpected =
              expectedWidth > 0 && expectedHeight > 0 && width >= expectedWidth - 4 && height >= expectedHeight - 4;
            const beatThumb =
              (ctx.width > 0 && width > ctx.width + 4) || (ctx.height > 0 && height > ctx.height + 4);
            if (meetsExpected || beatThumb) {
              const peerSubKey = subMsgId || rawMsgKey ? `${chatMeta.canonicalPeer}:${subMsgId || rawMsgKey}` : '';
              setWebAFullResCache([peerSubKey, inlineBlobUrl], {
                url, width, height, cachedAt: Date.now(),
              });
            }
          }
        }
      }
      if (!items.length) return null;

      const senderName = (viewer.querySelector('.media-viewer-head .fullName, .SenderInfo .fullName, .SenderInfo .title, .media-viewer-head .sender-name')?.textContent || '').trim();
      const dateRaw = (viewer.querySelector('.media-viewer-head .date-time, .SenderInfo .date-time, .SenderInfo .date')?.textContent || '').trim();
      const dateCompact = parseTgDateCompact(dateRaw) || ctx?.dateCompact || '';
      const docId = items[0].docKey ? items[0].docKey.replace(/^document/i, 'doc').slice(0, 18) : 'viewer';
      const msgId = ctx ? (ctx.subMsgId || ctx.msgId || '') : '';
      const albumMainId = ctx
        ? (ctx.albumMainId || (ctx.subMsgId && ctx.msgId && ctx.subMsgId !== ctx.msgId ? ctx.msgId : ''))
        : '';
      const idLabel = msgId ? `msg${msgId}` : docId;

      return {
        mode: 'viewer', rawMsgKey: ctx?.msgId || '',
        chatPeerId: chatMeta.rawPeerId, canonicalPeer: chatMeta.canonicalPeer,
        chatName: chatMeta.chatName || senderName, username: chatMeta.username,
        msgId, albumMainId, idLabel, dateLabel: dateRaw, dateCompact, timeText: '',
        isProtected: Boolean(viewer.querySelector('.protector')), isAlbum: false,
        caption: (viewer.querySelector('.MediaViewerFooter .text-content, .MediaViewerFooter .media-text')?.textContent || '').trim(),
        items,
        photos: items.filter((x) => x.kind === 'photo'),
        videos: items.filter((x) => x.kind === 'video' || x.kind === 'gif'),
        unloadedVideos: [],
        cleanUrl: buildCleanMessageUrl(chatMeta, msgId),
      };
    },

    detectStory(chatMeta) {
      const story = document.getElementById('StoryViewer');
      if (!story || !isVisibleElement(story, 120, 120)) return null;
      const items = [];
      const videoEl = story.querySelector('video');
      const videoUrl = resolveAbsMediaUrl(videoEl ? videoEl.currentSrc || videoEl.src || videoEl.querySelector('source[src]')?.src || '' : '');
      if (videoUrl) {
        const meta = parseStreamUrlMeta(videoUrl);
        items.push({
          kind: 'video', url: videoUrl, docKey: meta.docKey, knownSize: meta.size, mimeType: meta.mimeType, subMsgId: '', index: 1,
          width: Number(videoEl.videoWidth) || 0, height: Number(videoEl.videoHeight) || 0, duration: '', unloaded: false,
        });
      } else {
        const imgs = Array.from(story.querySelectorAll('img')).filter((img) => {
          if (img.closest('.Avatar, .emoji, .custom-emoji')) return false;
          return Boolean(resolveAbsMediaUrl(img.currentSrc || img.src || '')) && !img.classList.contains('thumbnail');
        });
        imgs.sort((a, b) => (b.naturalWidth * b.naturalHeight) - (a.naturalWidth * a.naturalHeight));
        if (imgs[0]) {
          items.push({
            kind: 'photo', url: resolveAbsMediaUrl(imgs[0].currentSrc || imgs[0].src), docKey: '', knownSize: 0, mimeType: '', subMsgId: '', index: 1,
            width: Number(imgs[0].naturalWidth) || 0, height: Number(imgs[0].naturalHeight) || 0, duration: '', unloaded: false,
          });
        }
      }
      if (!items.length) return null;
      const author = (story.querySelector('.peer-title, .fullName')?.textContent || chatMeta.chatName || 'Story').trim();
      return {
        mode: 'story', rawMsgKey: '', chatPeerId: chatMeta.rawPeerId || 'story', canonicalPeer: chatMeta.canonicalPeer || 'story',
        chatName: author, username: '', msgId: '', albumMainId: '', idLabel: 'story', dateLabel: 'Story',
        dateCompact: parseTgDateCompact('today'), timeText: '', isProtected: Boolean(story.querySelector('.protector')),
        isAlbum: false, caption: '', items, photos: items.filter((x) => x.kind === 'photo'),
        videos: items.filter((x) => x.kind === 'video'), unloadedVideos: [], cleanUrl: location.href,
      };
    },

    getModalHost() {
      const viewer = document.getElementById('MediaViewer');
      const story = document.getElementById('StoryViewer');
      try {
        if (viewer && viewer.matches(':modal')) return viewer;
        if (story && story.matches(':modal')) return story;
      } catch {}
      return document.body;
    },
  };

  // --- Web K (/k/) 適配器 ---
  const adapterK = {
    getActiveChatRoot() {
      return document.querySelector('#column-center .chat.active') || document.querySelector('#column-center .chat');
    },

    getChatMeta() {
      const chatRoot = this.getActiveChatRoot();
      let rawPeerId = '';
      const topAvatar = chatRoot?.querySelector('.topbar .person-avatar[data-peer-id], .topbar .peer-title[data-peer-id]');
      if (topAvatar) rawPeerId = (topAvatar.getAttribute('data-peer-id') || '').trim();
      if (!rawPeerId && location.hash) {
        const m = location.hash.match(/^#(-?\d+)/);
        if (m) rawPeerId = m[1];
      }
      const isChannelHint = Boolean(chatRoot?.querySelector('.bubbles-inner.is-broadcast, .bubble.channel-post'));
      const peerInfo = normalizePeerInfo(rawPeerId, isChannelHint);

      const chatName = (
        chatRoot?.querySelector('.topbar .user-title .peer-title')?.textContent ||
        document.title ||
        ''
      ).replace(/\s+/g, ' ').trim();

      if (peerInfo.canonicalPeer !== 'unknown' && location.hash) {
        const hm = location.hash.match(/^#@([A-Za-z0-9_]{4,})(?:$|\/|\?)/);
        if (hm) peerUsernameCache.set(peerInfo.canonicalPeer, hm[1]);
      }

      if (rawPeerId) {
        const rightPeer = document.querySelector('#column-right .profile-name .peer-title[data-peer-id]')?.getAttribute('data-peer-id')?.trim();
        if (rightPeer === rawPeerId) {
          for (const el of document.querySelectorAll('#column-right .row-title')) {
            const m = (el.textContent || '').trim().match(/^(?:https?:\/\/)?t\.me\/([A-Za-z0-9_]{4,})$/i);
            if (m) {
              peerUsernameCache.set(peerInfo.canonicalPeer, m[1]);
              break;
            }
          }
        }
      }

      const username = peerUsernameCache.get(peerInfo.canonicalPeer) || '';
      return { ...peerInfo, chatName, username };
    },

    findMessageByRawKey(rawKey) {
      if (!rawKey) return null;
      const chatRoot = this.getActiveChatRoot();
      return chatRoot ? chatRoot.querySelector(`.bubble[data-mid="${rawKey}"]:not(.service):not(.is-sponsored)`) : null;
    },

    getHoverMessageFromTarget(target) {
      const bubble = target.closest('#column-center .chat.active .bubble[data-mid]:not(.service):not(.is-sponsored)');
      if (!bubble || !bubble.querySelector('.bubble-content > .attachment')) return '';
      return (bubble.getAttribute('data-mid') || '').trim();
    },

    findBestVisibleMessage() {
      const chatRoot = this.getActiveChatRoot();
      if (!chatRoot) return null;
      const vh = window.innerHeight || 720;
      const focusY = vh * 0.48;
      let bestEl = null;
      let bestDist = Infinity;
      for (const b of chatRoot.querySelectorAll('.bubble[data-mid]:not(.service):not(.is-sponsored)')) {
        if (!b.querySelector('.bubble-content > .attachment')) continue;
        const r = b.getBoundingClientRect();
        if (r.bottom <= 60 || r.top >= vh - 40) continue;
        const dist = Math.abs((r.top + r.bottom) / 2 - focusY);
        if (dist < bestDist) { bestDist = dist; bestEl = b; }
      }
      return bestEl;
    },

    parseMediaUnit(container, idx, fallbackSubId, isBubbleVideo = false) {
      if (!container) return null;
      const rawItemMid = (container.getAttribute('data-mid') || '').trim();
      const subMsgId = rawItemMid ? normalizeWebKMid(rawItemMid) : fallbackSubId;

      const durEl = container.querySelector('.video-time');
      const durText = (durEl?.textContent || '').replace(/[\uE000-\uF8FF]/g, '').trim();
      const isGif = container.classList.contains('media-gif-wrapper') || /^gif$/i.test(durText);
      const isVideoBox = isGif || isBubbleVideo || Boolean(durEl) || Boolean(container.querySelector('video.media-video'));

      const videoEl = container.querySelector('video.media-video, video:not(.media-sticker)');
      const rawVidSrc = videoEl
        ? videoEl.currentSrc || videoEl.src || videoEl.getAttribute('src') || videoEl.querySelector('source[src]')?.src || ''
        : '';
      const videoUrl = resolveAbsMediaUrl(rawVidSrc);

      if (videoUrl) {
        const meta = parseStreamUrlMeta(videoUrl);
        const attrDocId = (container.getAttribute('data-doc-id') || '').trim();
        return {
          kind: isGif ? 'gif' : 'video',
          url: videoUrl,
          docKey: meta.docKey || (attrDocId ? `document${attrDocId}` : ''),
          knownSize: meta.size,
          mimeType: meta.mimeType,
          subMsgId,
          index: idx,
          width: Number(videoEl.videoWidth) || 0,
          height: Number(videoEl.videoHeight) || 0,
          duration: durText,
          unloaded: false,
        };
      }

      if (isVideoBox) {
        const attrDocId = (container.getAttribute('data-doc-id') || '').trim();
        return {
          kind: isGif ? 'gif' : 'video',
          url: '', docKey: attrDocId ? `document${attrDocId}` : '', knownSize: 0, mimeType: '',
          subMsgId, index: idx, width: 0, height: 0, duration: durText, unloaded: true,
        };
      }

      const imgs = Array.from(container.querySelectorAll('img.media-photo')).filter(
        (img) => !img.classList.contains('thumbnail') && !img.closest('.reply, .webpage, custom-emoji-element')
      );
      const imgEl = imgs[imgs.length - 1] || null;
      const imgUrl = resolveAbsMediaUrl(imgEl ? imgEl.currentSrc || imgEl.src || '' : '');
      if (imgUrl) {
        return {
          kind: 'photo',
          url: imgUrl, docKey: '', knownSize: 0, mimeType: '', subMsgId, index: idx,
          width: Number(imgEl.naturalWidth) || 0, height: Number(imgEl.naturalHeight) || 0,
          duration: '', unloaded: false,
        };
      }
      return null;
    },

    inspectMessage(bubbleEl, chatMeta) {
      if (!bubbleEl || !bubbleEl.isConnected) return null;
      const rawMsgKey = (bubbleEl.getAttribute('data-mid') || '').trim();
      const msgId = normalizeWebKMid(rawMsgKey);
      const isProtected = bubbleEl.classList.contains('no-forwards');
      const isAlbum = bubbleEl.classList.contains('is-album');
      const isBubbleVideo = bubbleEl.classList.contains('video') && !isAlbum;

      const tsRaw = (bubbleEl.getAttribute('data-timestamp') || '').trim();
      const dateLabel = (
        bubbleEl.closest('.bubbles-date-group')?.querySelector('.bubble.is-date .service-msg')?.textContent || ''
      ).trim();
      const dateCompact = fmtDateCompactFromTs(tsRaw) || parseTgDateCompact(dateLabel);
      const timeText = (bubbleEl.querySelector('.time-inner > .i18n:last-of-type')?.textContent || '').trim();

      const items = [];
      const attachment = bubbleEl.querySelector('.bubble-content > .attachment');
      if (attachment) {
        const albumItems = attachment.querySelectorAll(':scope > .album-item');
        if (albumItems.length) {
          albumItems.forEach((itemEl, i) => {
            const parsed = this.parseMediaUnit(itemEl, i + 1, msgId, false);
            if (parsed) items.push(parsed);
          });
        } else {
          const parsed = this.parseMediaUnit(attachment, 1, msgId, isBubbleVideo);
          if (parsed) items.push(parsed);
        }
      }

      const msgTextEl = bubbleEl.querySelector('.bubble-content > .message');
      let caption = '';
      if (msgTextEl) {
        const clone = msgTextEl.cloneNode(true);
        clone.querySelectorAll('reactions-element, .time, .webpage, custom-emoji-renderer-element').forEach((n) => n.remove());
        caption = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      }

      return {
        mode: 'message', rawMsgKey,
        chatPeerId: chatMeta.rawPeerId, canonicalPeer: chatMeta.canonicalPeer,
        chatName: chatMeta.chatName, username: chatMeta.username,
        msgId, albumMainId: isAlbum ? msgId : '', idLabel: msgId ? `msg${msgId}` : 'msg',
        dateLabel: dateLabel || (tsRaw ? fmtTime(Number(tsRaw) * 1000) : ''),
        dateCompact, timeText, isProtected, isAlbum, caption,
        items,
        photos: items.filter((x) => x.kind === 'photo' && !x.unloaded),
        videos: items.filter((x) => (x.kind === 'video' || x.kind === 'gif') && !x.unloaded),
        unloadedVideos: items.filter((x) => x.unloaded),
        cleanUrl: buildCleanMessageUrl(chatMeta, msgId),
      };
    },

    detectViewer(chatMeta) {
      const viewer = document.querySelector('.media-viewer-whole.active') || document.querySelector('.media-viewer-whole');
      if (!viewer || !isVisibleElement(viewer, 120, 120)) {
        if (webKViewerWasOpen) {
          lastClickedMessageContext = null;
        }
        webKViewerWasOpen = false;
        return null;
      }

      const ctx =
        lastClickedMessageContext &&
        lastClickedMessageContext.canonicalPeer === chatMeta.canonicalPeer &&
        (webKViewerWasOpen || Date.now() - lastClickedMessageContext.at <= 5000)
          ? lastClickedMessageContext
          : null;
      webKViewerWasOpen = true;

      const mover =
        viewer.querySelector('.media-viewer-movers .media-viewer-mover.center') ||
        viewer.querySelector('.media-viewer-movers .media-viewer-mover.active .media-viewer-aspecter') ||
        viewer.querySelector('.media-viewer-movers .media-viewer-mover.active') ||
        viewer.querySelector('.media-viewer-movers .media-viewer-mover-wrapper.is-open .media-viewer-mover') ||
        viewer.querySelector('.media-viewer-movers .media-viewer-aspecter') ||
        viewer.querySelector('.media-viewer-movers');
      if (!mover) return null;

      const items = [];
      const videoEl = mover.querySelector('video:not(.media-sticker)');
      const videoUrl = resolveAbsMediaUrl(
        videoEl ? videoEl.currentSrc || videoEl.src || videoEl.getAttribute('src') || videoEl.querySelector('source[src]')?.src || '' : ''
      );

      if (videoUrl) {
        const meta = parseStreamUrlMeta(videoUrl);
        items.push({
          kind: 'video', url: videoUrl, docKey: meta.docKey, knownSize: meta.size, mimeType: meta.mimeType,
          subMsgId: ctx?.subMsgId || '', index: 1,
          width: Number(videoEl.videoWidth) || 0, height: Number(videoEl.videoHeight) || 0, duration: '', unloaded: false,
        });
      } else {
        const imgs = Array.from(mover.querySelectorAll('img')).filter((img) => {
          if (img.closest('.avatar, .media-viewer-topbar, .media-viewer-buttons, .media-viewer-album-thumbs, .media-viewer-caption, custom-emoji-element')) return false;
          if (img.classList.contains('emoji') || img.classList.contains('media-sticker')) return false;
          return Boolean(resolveAbsMediaUrl(img.currentSrc || img.src || ''));
        });
        imgs.sort((a, b) => {
          const areaDiff = ((Number(b.naturalWidth) || 0) * (Number(b.naturalHeight) || 0)) - ((Number(a.naturalWidth) || 0) * (Number(a.naturalHeight) || 0));
          if (areaDiff !== 0) return areaDiff;
          return (a.classList.contains('thumbnail') ? 1 : 0) - (b.classList.contains('thumbnail') ? 1 : 0);
        });
        const best = imgs[0];
        if (best) {
          items.push({
            kind: 'photo', url: resolveAbsMediaUrl(best.currentSrc || best.src), docKey: '', knownSize: 0, mimeType: '',
            subMsgId: ctx?.subMsgId || '', index: 1,
            width: Number(best.naturalWidth) || 0, height: Number(best.naturalHeight) || 0, duration: '', unloaded: false,
          });
        }
      }
      if (!items.length) return null;

      const senderName = (viewer.querySelector('.media-viewer-author .peer-title, .media-viewer-name')?.textContent || '').trim();
      const dateEl = viewer.querySelector('.media-viewer-date');
      let dateRaw = '';
      if (dateEl) {
        const clone = dateEl.cloneNode(true);
        clone.querySelectorAll('.media-viewer-date-extra, .media-viewer-date-dot').forEach((n) => n.remove());
        dateRaw = (clone.textContent || '').trim();
      }
      dateRaw = dateRaw.replace(/^\s*\d+\s+(?:of|\/)\s+\d+\s*[•·]?\s*/i, '').trim();
      const dateCompact = parseTgDateCompact(dateRaw) || ctx?.dateCompact || '';
      const docId = items[0].docKey ? items[0].docKey.replace(/^document/i, 'doc').slice(0, 18) : 'viewer';
      const msgId = ctx ? (ctx.subMsgId || ctx.msgId || '') : '';
      const albumMainId = ctx
        ? (ctx.albumMainId || (ctx.subMsgId && ctx.msgId && ctx.subMsgId !== ctx.msgId ? ctx.msgId : ''))
        : '';
      const idLabel = msgId ? `msg${msgId}` : docId;

      return {
        mode: 'viewer', rawMsgKey: ctx?.msgId || '',
        chatPeerId: chatMeta.rawPeerId, canonicalPeer: chatMeta.canonicalPeer,
        chatName: chatMeta.chatName || senderName, username: chatMeta.username,
        msgId, albumMainId, idLabel, dateLabel: dateRaw, dateCompact, timeText: '',
        isProtected: viewer.classList.contains('no-forwards'), isAlbum: false,
        caption: (viewer.querySelector('.media-viewer-caption')?.textContent || '').trim(),
        items,
        photos: items.filter((x) => x.kind === 'photo'),
        videos: items.filter((x) => x.kind === 'video' || x.kind === 'gif'),
        unloadedVideos: [],
        cleanUrl: buildCleanMessageUrl(chatMeta, msgId),
      };
    },

    detectStory(chatMeta) {
      const story = document.getElementById('stories-viewer');
      if (!story || !story.childElementCount || !isVisibleElement(story, 120, 120)) return null;

      const items = [];
      const videoEl = story.querySelector('video.media-video, video:not(.media-sticker)');
      const videoUrl = resolveAbsMediaUrl(
        videoEl ? videoEl.currentSrc || videoEl.src || videoEl.getAttribute('src') || videoEl.querySelector('source[src]')?.src || '' : ''
      );
      if (videoUrl) {
        const meta = parseStreamUrlMeta(videoUrl);
        items.push({
          kind: 'video', url: videoUrl, docKey: meta.docKey, knownSize: meta.size, mimeType: meta.mimeType, subMsgId: '', index: 1,
          width: Number(videoEl.videoWidth) || 0, height: Number(videoEl.videoHeight) || 0, duration: '', unloaded: false,
        });
      } else {
        const imgs = Array.from(story.querySelectorAll('img.media-photo, img')).filter((img) => {
          if (img.closest('.avatar, custom-emoji-element')) return false;
          if (img.classList.contains('emoji') || img.classList.contains('media-sticker') || img.classList.contains('thumbnail')) return false;
          return Boolean(resolveAbsMediaUrl(img.currentSrc || img.src || ''));
        });
        imgs.sort((a, b) => (b.naturalWidth * b.naturalHeight) - (a.naturalWidth * a.naturalHeight));
        if (imgs[0]) {
          items.push({
            kind: 'photo', url: resolveAbsMediaUrl(imgs[0].currentSrc || imgs[0].src), docKey: '', knownSize: 0, mimeType: '', subMsgId: '', index: 1,
            width: Number(imgs[0].naturalWidth) || 0, height: Number(imgs[0].naturalHeight) || 0, duration: '', unloaded: false,
          });
        }
      }
      if (!items.length) return null;
      const author = (story.querySelector('.peer-title')?.textContent || chatMeta.chatName || 'Story').trim();
      return {
        mode: 'story', rawMsgKey: '', chatPeerId: chatMeta.rawPeerId || 'story', canonicalPeer: chatMeta.canonicalPeer || 'story',
        chatName: author, username: '', msgId: '', albumMainId: '', idLabel: 'story', dateLabel: 'Story',
        dateCompact: parseTgDateCompact('today'), timeText: '', isProtected: story.classList.contains('no-forwards'),
        isAlbum: false, caption: '', items, photos: items.filter((x) => x.kind === 'photo'),
        videos: items.filter((x) => x.kind === 'video'), unloadedVideos: [], cleanUrl: location.href,
      };
    },

    getModalHost() {
      return document.body;
    },
  };

  const activeAdapter = CLIENT_KIND === 'K' ? adapterK : adapterA;

  const getCurrentMediaBundle = () => {
    const chatMeta = activeAdapter.getChatMeta();
    if (chatMeta.canonicalPeer !== 'unknown' && chatMeta.canonicalPeer !== currentCanonicalPeer) {
      currentCanonicalPeer = chatMeta.canonicalPeer;
      hoveredRawMsgKey = '';
      pinnedRawMsgKey = '';
      lastClickedMessageContext = null;
    }

    const viewerBundle = activeAdapter.detectViewer(chatMeta);
    if (viewerBundle) return viewerBundle;
    const storyBundle = activeAdapter.detectStory(chatMeta);
    if (storyBundle) return storyBundle;

    if (pinnedRawMsgKey) {
      const pinnedEl = activeAdapter.findMessageByRawKey(pinnedRawMsgKey);
      if (pinnedEl) return activeAdapter.inspectMessage(pinnedEl, chatMeta);
    }
    if (hoveredRawMsgKey) {
      const hoverEl = activeAdapter.findMessageByRawKey(hoveredRawMsgKey);
      if (hoverEl) return activeAdapter.inspectMessage(hoverEl, chatMeta);
    }
    const visibleEl = activeAdapter.findBestVisibleMessage();
    if (visibleEl) return activeAdapter.inspectMessage(visibleEl, chatMeta);

    return {
      mode: 'idle', rawMsgKey: '',
      chatPeerId: chatMeta.rawPeerId, canonicalPeer: chatMeta.canonicalPeer,
      chatName: chatMeta.chatName, username: chatMeta.username,
      msgId: '', albumMainId: '', idLabel: '', dateLabel: '', dateCompact: '', timeText: '',
      isProtected: false, isAlbum: false, caption: '',
      items: [], photos: [], videos: [], unloadedVideos: [],
      cleanUrl: buildCleanMessageUrl(chatMeta, ''),
    };
  };

  // ====== 格式化、副檔名偵測與三層自適應磁碟串流寫入器 ======
  const fmtBytes = (bytes) => {
    const n = Number(bytes) || 0;
    if (n <= 0) return '';
    if (n < 1024) return `${Math.round(n)} B`;
    if (n < 100 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    if (n < 1048576) return `${Math.round(n / 1024)} KB`;
    if (n < 10 * 1048576) return `${(n / 1048576).toFixed(2)} MB`;
    if (n < 100 * 1048576) return `${(n / 1048576).toFixed(1)} MB`;
    if (n < 1073741824) return `${Math.round(n / 1048576)} MB`;
    return `${(n / 1073741824).toFixed(2)} GB`;
  };

  const fmtByteProgress = (loaded, total) => {
    const l = Math.max(0, Number(loaded) || 0);
    const t = Math.max(0, Number(total) || 0);
    if (t > 0) {
      if (t >= 1073741824) return `${(l / 1073741824).toFixed(2)}/${(t / 1073741824).toFixed(2)} GB`;
      if (t >= 100 * 1048576) return `${Math.round(l / 1048576)}/${Math.round(t / 1048576)} MB`;
      if (t >= 1048576) return `${(l / 1048576).toFixed(1)}/${(t / 1048576).toFixed(1)} MB`;
      if (t >= 1024) return `${(l / 1024).toFixed(1)}/${(t / 1024).toFixed(1)} KB`;
      return `${Math.round(l)}/${Math.round(t)} B`;
    }
    return l > 0 ? `已接收 ${fmtBytes(l)}` : '連線中...';
  };

  const fmtSpeed = (bytesPerSec) => {
    const bps = Number(bytesPerSec) || 0;
    if (!Number.isFinite(bps) || bps <= 0) return '';
    if (bps < 1024) return `${Math.round(bps)} B/s`;
    if (bps < 100 * 1024) return `${(bps / 1024).toFixed(1)} KB/s`;
    if (bps < 1048576) return `${Math.round(bps / 1024)} KB/s`;
    if (bps < 10 * 1048576) return `${(bps / 1048576).toFixed(2)} MB/s`;
    return `${(bps / 1048576).toFixed(1)} MB/s`;
  };

  const fmtElapsed = (ms) => {
    const sec = Math.max(0, Number(ms) || 0) / 1000;
    if (sec < 10) return `${sec.toFixed(1)}s`;
    if (sec < 60) return `${Math.round(sec)}s`;
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return s > 0 ? `${m}m${s}s` : `${m}m`;
  };

  const createSpeedEstimator = (windowMs = 1500) => {
    let startedAt = Date.now();
    let lastLoaded = 0;
    let samples = [{ t: startedAt, bytes: 0 }];
    const reset = (now = Date.now()) => {
      startedAt = now; lastLoaded = 0; samples = [{ t: now, bytes: 0 }];
    };
    const update = (loaded, total = 0, now = Date.now()) => {
      const l = Math.max(0, Number(loaded) || 0);
      const t = Math.max(0, Number(total) || 0);
      if (l < lastLoaded) reset(now);
      lastLoaded = l;
      samples.push({ t: now, bytes: l });
      while (samples.length > 2 && now - samples[1].t > windowMs) samples.shift();
      const anchor = samples[0];
      const dtMs = now - anchor.t;
      const dBytes = l - anchor.bytes;
      let speedBps = 0;
      if (dtMs >= 120 && dBytes > 0) speedBps = (dBytes * 1000) / dtMs;
      else if (t > 0 && l >= t && l > 0) speedBps = (l * 1000) / Math.max(now - startedAt, 100);
      const pct = t > 0 ? Math.min(100, Math.round((l / t) * 100)) : null;
      return { pct, sizeText: fmtByteProgress(l, t), speedBps, speedText: fmtSpeed(speedBps), elapsedMs: Math.max(0, now - startedAt) };
    };
    return { reset, update };
  };

  const detectExtFromMagicAndMime = (headBytes, mimeType = '', fallbackExt = 'mp4') => {
    const ct = String(mimeType || '').toLowerCase();
    if (ct.includes('image/png')) return 'png';
    if (ct.includes('image/webp')) return 'webp';
    if (ct.includes('image/gif')) return 'gif';
    if (ct.includes('image/jpeg')) return 'jpg';
    if (ct.includes('video/webm')) return 'webm';
    if (ct.includes('video/quicktime')) return 'mov';
    if (ct.includes('video/mp4')) return 'mp4';
    if (headBytes && headBytes.length >= 12) {
      const b = headBytes;
      if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
      if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
      if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'gif';
      if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) return 'webp';
      if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
        const brand = String.fromCharCode(b[8], b[9], b[10], b[11]).toLowerCase();
        return brand.startsWith('qt') ? 'mov' : 'mp4';
      }
      if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'webm';
    }
    return fallbackExt;
  };

  const replaceFilenameExt = (filename, newExt) => {
    const cleanExt = String(newExt || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    if (!cleanExt) return filename;
    return /\.[a-z0-9]+$/i.test(filename) ? filename.replace(/\.[a-z0-9]+$/i, `.${cleanExt}`) : `${filename}.${cleanExt}`;
  };

  // 將單一分段轉為本沙盒乾淨 Uint8Array（防止 Firefox 跨 compartment Xray 寫入失敗，單段僅 ~512KB–1MB）
  const toLocalUint8Array = async (blobOrU8) => {
    if (blobOrU8 instanceof Uint8Array) {
      return blobOrU8.buffer instanceof ArrayBuffer ? blobOrU8 : new Uint8Array(blobOrU8);
    }
    const ab = await blobOrU8.arrayBuffer();
    const view = new Uint8Array(ab);
    return view.buffer instanceof ArrayBuffer ? view : new Uint8Array(view);
  };

  // ====== OPFS 磁碟暫存管理（支援 Firefox 111+ / Chrome 86+ / Edge 86+ / Safari 26+）======
  const getStorageManager = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function') {
      return navigator.storage;
    }
    if (typeof pageWin?.navigator?.storage?.getDirectory === 'function') {
      return pageWin.navigator.storage;
    }
    return null;
  };

  const getOpfsTmpDir = async (create = true) => {
    const sm = getStorageManager();
    if (!sm) throw new Error('此瀏覽器不支援 OPFS');
    const root = await sm.getDirectory();
    return root.getDirectoryHandle(OPFS_TMP_DIR_NAME, { create });
  };

  const sweepStaleOpfsTempFiles = async (forceAll = false) => {
    let removed = 0;
    let freedBytes = 0;
    try {
      const dir = await getOpfsTmpDir(false);
      const now = Date.now();
      const namesToRemove = [];
      for await (const [name, handle] of dir.entries()) {
        if (handle.kind !== 'file') continue;
        const m = name.match(/^tgdl_(\d+)_/);
        const createdAt = m ? Number(m[1]) : 0;
        if (forceAll || !createdAt || now - createdAt >= OPFS_STALE_MS) {
          try {
            const f = await handle.getFile();
            freedBytes += Number(f?.size) || 0;
          } catch {}
          namesToRemove.push(name);
        }
      }
      for (const name of namesToRemove) {
        try {
          await dir.removeEntry(name);
          removed++;
        } catch {}
      }
    } catch {}
    return { removed, freedBytes };
  };

  const handleCleanOpfsCacheManual = async () => {
    if (downloadBusy) {
      showToast('下載進行中，請待完成或取消後再清理磁碟暫存', true);
      return;
    }
    const { removed, freedBytes } = await sweepStaleOpfsTempFiles(true);
    if (removed > 0) {
      showToast(`🧹 已清除 ${removed} 個 OPFS 磁碟暫存檔（釋放 ${fmtBytes(freedBytes) || '0 B'}）`);
    } else {
      showToast('🧹 目前沒有任何 OPFS 磁碟暫存檔');
    }
  };

  const tryPreOpenDirectSaveHandle = async (task) => {
    if (!task || task.kind === 'photo') return null;
    if (!(task.knownSize >= DISK_STREAM_THRESHOLD_BYTES)) return null;
    const picker =
      typeof pageWin.showSaveFilePicker === 'function'
        ? pageWin.showSaveFilePicker.bind(pageWin)
        : typeof window.showSaveFilePicker === 'function'
        ? window.showSaveFilePicker.bind(window)
        : null;
    if (!picker) return null;
    try {
      const ext = detectExtFromMagicAndMime(null, task.mimeType, 'mp4');
      const suggestedName = replaceFilenameExt(task.filename, ext);
      return await picker({
        suggestedName,
        types: [{ description: 'Video', accept: { [task.mimeType || 'video/mp4']: [`.${ext}`] } }],
      });
    } catch (err) {
      if (err?.name === 'AbortError') return 'USER_CANCELLED';
      return null;
    }
  };

  const saveBlobViaAnchor = (blobOrFile, filename, sizeHint = 0) => {
    const objUrl = URL.createObjectURL(blobOrFile);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { if (a.parentNode) a.parentNode.removeChild(a); }, 2000);
    const sz = sizeHint || blobOrFile?.size || 0;
    const revokeMs = Math.max(120000, Math.min(900000, Math.round(sz / (4 * 1024 * 1024)) * 1000));
    setTimeout(() => { try { URL.revokeObjectURL(objUrl); } catch {} }, revokeMs);
    return revokeMs;
  };

  /**
   * 三層自適應寫入器：
   * 1) direct：Chrome/Edge File System Access 直寫最終檔（0 暫存、~2MB RAM）
   * 2) opfs：Firefox/Chrome/Edge/Safari 達 64MB 自動動態升級 OPFS 磁碟串流（無需彈窗、~2MB RAM、自動清理暫存）
   * 3) memory：<64MB 小檔或無痕模式降級，記憶體快速組裝
   */
  const createAdaptiveStreamWriter = ({ expectedSize = 0, preOpenedDirectHandle = null, onModeChange = null } = {}) => {
    let mode = 'memory';
    let opfsFailed = false;
    let writable = null;
    let opfsDir = null;
    let opfsTmpName = '';
    let opfsFileHandle = null;
    let memChunks = [];
    let memBytes = 0;
    let firstBytes = null;
    let totalWritten = 0;

    const notifyMode = (tag) => {
      if (onModeChange) {
        try { onModeChange(tag); } catch {}
      }
    };

    const promoteToOpfs = async (estSize) => {
      if (mode !== 'memory' || opfsFailed) return false;
      try {
        const sm = getStorageManager();
        if (!sm) throw new Error('不支援 OPFS');
        if (typeof sm.estimate === 'function' && estSize > 0) {
          try {
            const est = await sm.estimate();
            const avail = Number(est?.quota || 0) - Number(est?.usage || 0);
            if (avail > 0 && estSize > avail * 0.95) {
              throw new Error(`OPFS 磁碟可用配額不足 (${fmtBytes(avail)})`);
            }
          } catch (quotaErr) {
            if (/配額不足/.test(quotaErr?.message || '')) throw quotaErr;
          }
        }
        const dir = await getOpfsTmpDir(true);
        const tmpName = `tgdl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.tmp`;
        const fh = await dir.getFileHandle(tmpName, { create: true });
        const w = await fh.createWritable();

        for (const prevU8 of memChunks) {
          await w.write(prevU8);
        }
        memChunks = [];
        memBytes = 0;
        opfsDir = dir;
        opfsTmpName = tmpName;
        opfsFileHandle = fh;
        writable = w;
        mode = 'opfs';
        notifyMode('OPFS磁碟串流');
        return true;
      } catch (err) {
        opfsFailed = true;
        try { await writable?.abort(); } catch {}
        if (opfsDir && opfsTmpName) {
          try { await opfsDir.removeEntry(opfsTmpName); } catch {}
        }
        writable = null; opfsDir = null; opfsTmpName = ''; opfsFileHandle = null;
        const reason = err?.name === 'SecurityError' ? '無痕視窗不支援OPFS' : (err?.message || 'OPFS不可用');
        notifyMode(`記憶體(${reason})`);
        return false;
      }
    };

    const init = async () => {
      if (preOpenedDirectHandle) {
        writable = await preOpenedDirectHandle.createWritable();
        mode = 'direct';
        notifyMode('硬碟直寫');
        return;
      }
      if (expectedSize >= DISK_STREAM_THRESHOLD_BYTES) {
        await promoteToOpfs(expectedSize);
      } else {
        notifyMode('記憶體');
      }
    };

    const writeChunk = async (blobOrU8, updatedTotalSize = 0) => {
      const u8 = await toLocalUint8Array(blobOrU8);
      if (!u8.byteLength) return;
      if (!firstBytes) firstBytes = u8.slice(0, 16);

      if (
        mode === 'memory' &&
        !opfsFailed &&
        (updatedTotalSize >= DISK_STREAM_THRESHOLD_BYTES || memBytes + u8.byteLength >= DISK_STREAM_THRESHOLD_BYTES)
      ) {
        await promoteToOpfs(Math.max(updatedTotalSize, memBytes + u8.byteLength));
      }

      if (mode === 'direct' || mode === 'opfs') {
        await writable.write(u8);
      } else {
        memChunks.push(u8);
        memBytes += u8.byteLength;
      }
      totalWritten += u8.byteLength;
    };

    const finalize = async ({ finalFilename, mimeType = 'video/mp4' }) => {
      const ext = detectExtFromMagicAndMime(firstBytes, mimeType, 'mp4');
      const resolvedName = replaceFilenameExt(finalFilename, ext);

      if (mode === 'direct') {
        await writable.close();
        writable = null;
        return {
          size: totalWritten,
          finalName: preOpenedDirectHandle?.name || resolvedName,
          mode: 'direct',
          modeLabel: '硬碟直寫',
          cleanupOpfs: null,
        };
      }

      if (mode === 'opfs') {
        await writable.close();
        writable = null;
        const diskFile = await opfsFileHandle.getFile();
        const fileSize = diskFile.size || totalWritten;
        const delayMs = saveBlobViaAnchor(diskFile, resolvedName, fileSize);

        const dirRef = opfsDir;
        const nameRef = opfsTmpName;
        let cleaned = false;
        const cleanupOpfs = async () => {
          if (cleaned || !dirRef || !nameRef) return false;
          cleaned = true;
          try { await dirRef.removeEntry(nameRef); return true; } catch { return false; }
        };
        setTimeout(() => { cleanupOpfs(); }, delayMs + 30000);

        opfsDir = null; opfsTmpName = ''; opfsFileHandle = null;
        return {
          size: fileSize,
          finalName: resolvedName,
          mode: 'opfs',
          modeLabel: 'OPFS磁碟串流',
          cleanupOpfs,
        };
      }

      const merged = new Blob(memChunks, { type: mimeType || 'video/mp4' });
      memChunks = [];
      memBytes = 0;
      if (!merged.size) throw new Error('合併後檔案大小為 0');
      saveBlobViaAnchor(merged, resolvedName, merged.size);
      return {
        size: merged.size,
        finalName: resolvedName,
        mode: 'memory',
        modeLabel: '記憶體',
        cleanupOpfs: null,
      };
    };

    const abort = async () => {
      if (writable) {
        try { await writable.abort(); } catch {}
        writable = null;
      }
      if (opfsDir && opfsTmpName) {
        try { await opfsDir.removeEntry(opfsTmpName); } catch {}
      }
      opfsDir = null; opfsTmpName = ''; opfsFileHandle = null;
      memChunks = []; memBytes = 0;
    };

    return { init, writeChunk, finalize, abort, getMode: () => mode };
  };

  // ====== 同源 fetch 與圖片／影片串流下載引擎 ======
  const isSwStreamUrl = (url) => /\/(?:progressive|stream)\//i.test(String(url || ''));

  const sameOriginFetch = async (url, init = {}) => {
    const primary = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
    const secondary = pageWin !== window && typeof pageWin.fetch === 'function' ? pageWin.fetch.bind(pageWin) : null;

    if (primary) {
      try {
        const res = await primary(url, init);
        if (res.status !== 404 || !secondary || !isSwStreamUrl(url)) return res;
      } catch (err) {
        if (init?.signal?.aborted || err?.name === 'AbortError' || !secondary) throw err;
      }
    }
    if (secondary) {
      let pageInit = init;
      if (typeof cloneInto === 'function' && init && typeof init === 'object') {
        const plain = {};
        if (init.method) plain.method = init.method;
        if (init.headers) plain.headers = init.headers;
        pageInit = cloneInto(plain, pageWin);
      }
      return secondary(url, pageInit);
    }
    throw new Error('瀏覽器不支援 fetch');
  };

  // ====== Web A 原圖自動升級引擎（僅在按下另存時按需透過 #MediaViewer 抓取原圖）======
  const isWebAViewerOpen = () => {
    const viewer = document.getElementById('MediaViewer');
    return Boolean(viewer && isVisibleElement(viewer, 120, 120) && !viewer.classList.contains('closing'));
  };

  const findWebAViewerActivePhoto = (viewer = document.getElementById('MediaViewer')) => {
    if (!viewer) return null;
    const slide = viewer.querySelector('.MediaViewerSlide--active') || viewer;
    const imgs = Array.from(slide.querySelectorAll('.MediaViewerContent img, img.full-media, img')).filter((img) => {
      if (img.classList.contains('thumbnail')) return false;
      if (img.closest('.Avatar, .SenderInfo, .media-viewer-head, .MediaViewerActions, .emoji, .custom-emoji, .VideoPlayerControls')) return false;
      return Boolean(resolveAbsMediaUrl(img.currentSrc || img.src || ''));
    });
    if (!imgs.length) return null;
    imgs.sort((a, b) => ((Number(b.naturalWidth) || 0) * (Number(b.naturalHeight) || 0)) - ((Number(a.naturalWidth) || 0) * (Number(a.naturalHeight) || 0)));
    return imgs[0];
  };

  const isUrlInWebAChatThumbs = (url) => {
    if (!url) return false;
    try {
      for (const img of document.querySelectorAll('#MiddleColumn .Message img.full-media')) {
        const src = resolveAbsMediaUrl(img.currentSrc || img.src || '');
        if (src && src === url) return true;
      }
    } catch {}
    return false;
  };

  const closeWebAViewerAndWait = async () => {
    try {
      if (ui.root && document.body && ui.root.parentElement !== document.body) {
        document.body.appendChild(ui.root);
      }
    } catch {}
    const viewer = document.getElementById('MediaViewer');
    if (viewer && isWebAViewerOpen()) {
      const closeIcon = viewer.querySelector('.MediaViewerActions .icon-close');
      const closeBtn = closeIcon?.closest('button') || viewer.querySelector('button[aria-label="Close"], button[title="Close"]');
      if (closeBtn) {
        try { closeBtn.click(); } catch {}
      }
      await sleep(250);
      if (isWebAViewerOpen()) {
        const escOpts = { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true };
        try { viewer.dispatchEvent(new KeyboardEvent('keydown', escOpts)); } catch {}
        try { document.dispatchEvent(new KeyboardEvent('keydown', escOpts)); } catch {}
      }
    }
    const deadline = Date.now() + 1500;
    while (isWebAViewerOpen() && Date.now() < deadline) {
      await sleep(50);
    }
    webAViewerWasOpen = false;
  };

  const waitForWebAViewerFullRes = (task, { timeoutMs = 8000, signal = null } = {}) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) { reject(new Error('已取消下載')); return; }

      let settled = false;
      let observer = null;
      let pollTimer = null;
      let timeoutTimer = null;
      let settleTimer = null;
      let bestSeen = null;

      const cleanup = () => {
        if (observer) { try { observer.disconnect(); } catch {} observer = null; }
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        if (timeoutTimer) { clearTimeout(timeoutTimer); timeoutTimer = null; }
        if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
        if (signal) signal.removeEventListener('abort', onAbort);
      };

      const finish = (result) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(result);
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('已取消下載'));
      };

      const check = () => {
        if (settled) return;
        if (signal?.aborted) { onAbort(); return; }
        const viewer = document.getElementById('MediaViewer');
        if (!viewer || !isWebAViewerOpen()) return;
        ensurePanelTopLayerHost();

        const img = findWebAViewerActivePhoto(viewer);
        if (!img || !img.complete) return;
        const curUrl = resolveAbsMediaUrl(img.currentSrc || img.src || '');
        const w = Number(img.naturalWidth) || 0;
        const h = Number(img.naturalHeight) || 0;
        if (!curUrl || w <= 0 || h <= 0) return;

        if (!bestSeen || w * h >= bestSeen.width * bestSeen.height) {
          bestSeen = { url: curUrl, width: w, height: h };
        }

        // 最快路徑：已達標預估原圖尺寸
        if (
          task.expectedWidth > 0 &&
          task.expectedHeight > 0 &&
          w >= task.expectedWidth - 4 &&
          h >= task.expectedHeight - 4
        ) {
          finish({ url: curUrl, width: w, height: h, upgraded: true, degradedToPreview: false });
          return;
        }

        // 已升級超越原預覽圖尺寸（穩定 200ms 確認無更高解析度替換）
        const beatTask =
          curUrl !== task.url &&
          ((task.width > 0 && w > task.width + 4) || (task.height > 0 && h > task.height + 4));
        const viewerUpgraded =
          Boolean(task.fromViewer) &&
          curUrl !== task.inlineBlobUrl &&
          !isUrlInWebAChatThumbs(curUrl) &&
          Math.max(w, h) > 800;

        if (beatTask || viewerUpgraded) {
          if (!settleTimer) {
            settleTimer = setTimeout(() => {
              const finalItem = bestSeen || { url: curUrl, width: w, height: h };
              finish({ url: finalItem.url, width: finalItem.width, height: finalItem.height, upgraded: true, degradedToPreview: false });
            }, 200);
          }
        }
      };

      if (signal) signal.addEventListener('abort', onAbort, { once: true });
      try {
        const obsRoot = document.getElementById('MediaViewer') || document.body;
        if (obsRoot) {
          observer = new MutationObserver(check);
          observer.observe(obsRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'class', 'style', 'open'] });
        }
      } catch {}
      pollTimer = setInterval(check, 80);
      timeoutTimer = setTimeout(() => {
        const finalItem = bestSeen || { url: task.url, width: task.width || 0, height: task.height || 0 };
        const stillPreview =
          (task.expectedWidth > 0 && finalItem.width > 0 && task.expectedWidth > finalItem.width + 4) ||
          (task.expectedHeight > 0 && finalItem.height > 0 && task.expectedHeight > finalItem.height + 4) ||
          (task.expectedWidth === 0 && Math.max(finalItem.width, finalItem.height) === 800) ||
          (finalItem.url === task.url && Boolean(task.isPreviewOnly));
        finish({
          url: finalItem.url,
          width: finalItem.width,
          height: finalItem.height,
          upgraded: !stillPreview,
          degradedToPreview: stillPreview,
        });
      }, timeoutMs);
      check();
    });

  const findWebAMediaTargetEl = (task) => {
    if (task.mediaInnerEl && task.mediaInnerEl.isConnected) return task.mediaInnerEl;
    if (task.subMsgId) {
      const bySub = document.getElementById(`album-media-message-${task.subMsgId}`);
      if (bySub) return bySub;
    }
    if (task.rawMsgKey) {
      const byMsg = document.querySelector(`#MiddleColumn .Message[data-message-id="${task.rawMsgKey}"] .content-inner > .media-inner`);
      if (byMsg) return byMsg;
    }
    return null;
  };

  const resolveWebAFullResPhoto = async (task, { signal = null, onStatus = null } = {}) => {
    const peerSubKey =
      task.canonicalPeer && (task.subMsgId || task.rawMsgKey)
        ? `${task.canonicalPeer}:${task.subMsgId || task.rawMsgKey}`
        : '';
    const cacheKeys = [peerSubKey, task.inlineBlobUrl || task.url];

    // 分支 1：使用者已手動開啟燈箱（不可自動關閉燈箱）
    if (task.fromViewer) {
      const maybePreview =
        Math.max(task.width || 0, task.height || 0) === 800 ||
        (task.expectedWidth > 0 && task.width > 0 && task.expectedWidth > task.width + 4) ||
        (task.expectedHeight > 0 && task.height > 0 && task.expectedHeight > task.height + 4) ||
        (Boolean(task.inlineBlobUrl) && task.url === task.inlineBlobUrl) ||
        isUrlInWebAChatThumbs(task.url);
      if (!maybePreview) return null;

      if (onStatus) onStatus('🔍 燈箱原圖載入中，稍候高畫質替換...');
      const resolved = await waitForWebAViewerFullRes(task, { timeoutMs: 3000, signal });
      let blob = null;
      try {
        const res = await sameOriginFetch(resolved.url, { signal });
        if (res.ok) {
          const b = await res.blob();
          if (b && b.size >= 128) blob = b;
        }
      } catch (err) {
        if (signal?.aborted || err?.name === 'AbortError' || err?.message === '已取消下載') throw new Error('已取消下載');
      }
      if (blob && !resolved.degradedToPreview) {
        setWebAFullResCache(cacheKeys, { url: resolved.url, width: resolved.width, height: resolved.height, cachedAt: Date.now() });
      }
      return {
        url: resolved.url,
        blob,
        width: resolved.width,
        height: resolved.height,
        degradedToPreview: Boolean(resolved.degradedToPreview),
      };
    }

    // 分支 2：聊天流縮圖按需透過燈箱抓原圖
    const cached = getWebAFullResCache(cacheKeys);
    if (cached && cached.url) {
      try {
        const res = await sameOriginFetch(cached.url, { signal });
        if (res.ok) {
          const blob = await res.blob();
          if (blob && blob.size >= 128) {
            return { url: cached.url, blob, width: cached.width, height: cached.height, degradedToPreview: false };
          }
        }
      } catch (err) {
        if (signal?.aborted || err?.name === 'AbortError' || err?.message === '已取消下載') throw new Error('已取消下載');
      }
      deleteWebAFullResCache(cacheKeys);
    }

    const alreadyInViewer = isWebAViewerOpen();
    let openedByScript = false;
    isScriptAutoViewerActive = true;
    try {
      if (!alreadyInViewer) {
        const targetEl = findWebAMediaTargetEl(task);
        if (!targetEl) {
          return { url: task.url, blob: null, width: task.width, height: task.height, degradedToPreview: true };
        }
        if (onStatus) onStatus('🔍 正在透過燈箱載入原圖...');
        try { targetEl.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch {}
        try { targetEl.click(); } catch {}

        const t1 = Date.now() + 300;
        while (!isWebAViewerOpen() && Date.now() < t1) {
          if (signal?.aborted) throw new Error('已取消下載');
          await sleep(50);
        }
        if (!isWebAViewerOpen()) {
          const innerImg = targetEl.querySelector('img.full-media');
          if (innerImg) {
            try { innerImg.click(); } catch {}
          }
          const t2 = Date.now() + 700;
          while (!isWebAViewerOpen() && Date.now() < t2) {
            if (signal?.aborted) throw new Error('已取消下載');
            await sleep(50);
          }
        }
        if (!isWebAViewerOpen()) {
          return { url: task.url, blob: null, width: task.width, height: task.height, degradedToPreview: true };
        }
        openedByScript = true;
        ensurePanelTopLayerHost();
      }

      if (onStatus) onStatus('🔍 等待燈箱原圖載入完成...');
      const resolved = await waitForWebAViewerFullRes(task, { timeoutMs: 8000, signal });

      // 關鍵：關閉燈箱前立即 fetch 讀出 Blob，避免關閉後 blob: URL 被撤銷
      let blob = null;
      try {
        const res = await sameOriginFetch(resolved.url, { signal });
        if (res.ok) {
          const b = await res.blob();
          if (b && b.size >= 128) blob = b;
        }
      } catch (err) {
        if (signal?.aborted || err?.name === 'AbortError' || err?.message === '已取消下載') throw new Error('已取消下載');
      }

      if (blob && !resolved.degradedToPreview) {
        setWebAFullResCache(cacheKeys, { url: resolved.url, width: resolved.width, height: resolved.height, cachedAt: Date.now() });
      }
      return {
        url: resolved.url,
        blob,
        width: resolved.width,
        height: resolved.height,
        degradedToPreview: Boolean(resolved.degradedToPreview),
      };
    } finally {
      if (openedByScript) {
        await closeWebAViewerAndWait();
      }
      isScriptAutoViewerActive = false;
      ensurePanelTopLayerHost();
    }
  };

  const downloadPhotoTask = async (task, { onProgress = null, onStatus = null, signal = null } = {}) => {
    let fetchUrl = task.url;
    let blob = null;
    let degradedToPreview = false;

    if (
      CLIENT_KIND === 'A' &&
      task.kind === 'photo' &&
      (task.fromViewer || (task.isPreviewOnly && getWebAAutoFullRes()))
    ) {
      const upgraded = await resolveWebAFullResPhoto(task, { signal, onStatus });
      if (upgraded) {
        fetchUrl = upgraded.url || task.url;
        blob = upgraded.blob || null;
        degradedToPreview = Boolean(upgraded.degradedToPreview);
      }
    }

    if (!blob) {
      const res = await sameOriginFetch(fetchUrl, { signal });
      if (!res.ok) throw new Error(`圖片讀取失敗 (HTTP ${res.status})`);
      blob = await res.blob();
    }
    if (!blob || blob.size < 128) throw new Error('圖片資料為空（可能已被虛擬滾動釋放，請捲回畫面或點開燈箱重試）');
    if (onProgress) onProgress(blob.size, blob.size);
    const head = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
    const ext = detectExtFromMagicAndMime(head, blob.type, 'jpg');
    const finalName = replaceFilenameExt(task.filename, ext);
    saveBlobViaAnchor(blob, finalName, blob.size);
    return { size: blob.size, finalName, mode: 'memory', modeLabel: '記憶體', cleanupOpfs: null, degradedToPreview };
  };

  const downloadVideoTask = async (task, { onProgress = null, onModeChange = null, signal = null, preOpenedDirectHandle = null } = {}) => {
    const url = task.url;
    const streamMeta = parseStreamUrlMeta(url);
    const knownTotal = task.knownSize || streamMeta.size || 0;
    const writer = createAdaptiveStreamWriter({
      expectedSize: knownTotal,
      preOpenedDirectHandle,
      onModeChange,
    });

    try {
      await writer.init();

      // 1. blob: 或 data:：以 ReadableStream 逐段讀取並支援超過 64MB 自動直寫 OPFS
      if (/^blob:|^data:/i.test(url)) {
        const res = await sameOriginFetch(url, { signal });
        if (!res.ok) throw new Error(`影片讀取失敗 (HTTP ${res.status})`);
        const mime = (res.headers.get('content-type') || task.mimeType || 'video/mp4').split(';')[0].trim();
        const totalHdr = Number(res.headers.get('content-length')) || knownTotal;

        if (res.body && typeof res.body.getReader === 'function') {
          const reader = res.body.getReader();
          let loaded = 0;
          while (true) {
            if (signal?.aborted) { try { await reader.cancel(); } catch {} throw new Error('已取消下載'); }
            const { done, value } = await reader.read();
            if (done) break;
            if (value?.byteLength) {
              await writer.writeChunk(value, totalHdr);
              loaded += value.byteLength;
              if (onProgress) onProgress(loaded, totalHdr);
            }
          }
        } else {
          const blob = await res.blob();
          if (!blob || blob.size < 256) throw new Error('影片 Blob 無效');
          await writer.writeChunk(blob, blob.size);
          if (onProgress) onProgress(blob.size, blob.size);
        }
        return await writer.finalize({ finalFilename: task.filename, mimeType: mime });
      }

      // 2. Service Worker /a/progressive/... 與 /k/stream/... 分段 Range 串流直寫
      let nextOffset = 0;
      let totalSize = knownTotal;
      let detectedMime = task.mimeType || streamMeta.mimeType || '';

      while (true) {
        if (signal?.aborted) throw new Error('已取消下載');

        let chunkResult = null;
        let chunkErr = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const res = await sameOriginFetch(url, {
              method: 'GET',
              headers: { Range: `bytes=${nextOffset}-` },
              signal,
            });
            if (res.status !== 206 && res.status !== 200) throw new Error(`HTTP ${res.status}`);
            const ct = res.headers.get('content-type') || '';
            const mime = ct ? ct.split(';')[0].trim() : '';

            // HTTP 200 完整串流回應：改用 ReadableStream 逐段直寫硬碟
            if (res.status === 200) {
              const totalHdr = Number(res.headers.get('content-length')) || totalSize;
              if (mime && !detectedMime) detectedMime = mime;
              if (res.body && typeof res.body.getReader === 'function') {
                const reader = res.body.getReader();
                let streamed = 0;
                while (true) {
                  if (signal?.aborted) { try { await reader.cancel(); } catch {} throw new Error('已取消下載'); }
                  const { done, value } = await reader.read();
                  if (done) break;
                  if (value?.byteLength) {
                    await writer.writeChunk(value, totalHdr);
                    streamed += value.byteLength;
                    if (onProgress) onProgress(streamed, totalHdr);
                  }
                }
                if (totalHdr > 0 && streamed < totalHdr) {
                  throw new Error(`串流不完整 (${streamed}/${totalHdr})`);
                }
                chunkResult = { done: true, alreadyWritten: true, next: streamed, total: totalHdr || streamed, mime };
                chunkErr = null;
                break;
              }
              const fullBlob = await res.blob();
              if (!fullBlob || fullBlob.size < 256) throw new Error('串流回傳空檔');
              if (totalHdr > 0 && fullBlob.size < totalHdr) {
                throw new Error(`回傳不完整 (${fullBlob.size}/${totalHdr})`);
              }
              chunkResult = { done: true, alreadyWritten: false, blob: fullBlob, next: fullBlob.size, total: totalHdr || fullBlob.size, mime };
              chunkErr = null;
              break;
            }

            // HTTP 206 Partial Content：校驗位移與長度後立即刷入寫入器
            const cr = res.headers.get('content-range') || '';
            const m = cr.match(/^bytes\s+(\d+)-(\d+)\/(\d+|\*)$/i);
            if (!m) throw new Error(`無法解析 Content-Range (${cr || '空'})`);
            const start = Number(m[1]);
            const end = Number(m[2]);
            const total = m[3] === '*' ? 0 : Number(m[3]);
            if (start !== nextOffset) throw new Error(`分段位移不一致（預期 ${nextOffset}，收到 ${start}）`);

            const expectedLen = end - start + 1;
            const partBlob = await res.blob();
            if (!partBlob || partBlob.size !== expectedLen) {
              throw new Error(`分段長度不完整 (${partBlob?.size || 0}/${expectedLen})`);
            }
            chunkResult = { done: false, alreadyWritten: false, blob: partBlob, next: end + 1, total, mime };
            chunkErr = null;
            break;
          } catch (err) {
            if (signal?.aborted || err?.name === 'AbortError' || err?.message === '已取消下載') {
              throw new Error('已取消下載');
            }
            chunkErr = err;
          }
          if (attempt < 3) await sleep(500 * attempt);
        }

        if (chunkErr || !chunkResult) throw chunkErr || new Error('分段請求失敗');
        if (chunkResult.mime && !detectedMime) detectedMime = chunkResult.mime;
        if (chunkResult.total > 0) totalSize = chunkResult.total;

        if (!chunkResult.alreadyWritten && chunkResult.blob) {
          await writer.writeChunk(chunkResult.blob, totalSize);
        }
        nextOffset = chunkResult.next;
        if (onProgress) onProgress(nextOffset, totalSize);

        if (chunkResult.done) break;
        if (totalSize > 0 && nextOffset >= totalSize) break;
        if (totalSize === 0 && chunkResult.blob && chunkResult.blob.size < 512 * 1024) break;
      }

      if (writer.getMode() === 'opfs') {
        updateToastProgress({ meta: '⏳ 已寫完磁碟暫存，正在匯出至下載資料夾...', metaColor: '#86efac', progressPct: 100 });
      }
      return await writer.finalize({ finalFilename: task.filename, mimeType: detectedMime || 'video/mp4' });
    } catch (err) {
      await writer.abort();
      throw err;
    }
  };

  // ====== 任務建立與批次下載流程 ======
  const buildTasks = (bundle, filterKind = 'all') => {
    const list =
      filterKind === 'photo'
        ? bundle.photos
        : filterKind === 'video'
        ? bundle.videos
        : [...bundle.photos, ...bundle.videos];
    const total = list.length;
    return list.map((item, i) => {
      const idx = item.index || i + 1;
      const suffix = total > 1 || bundle.isAlbum ? `_p${idx}` : '';
      const defaultExt = item.kind === 'photo' ? 'jpg' : 'mp4';
      const idStr = item.subMsgId && !bundle.isAlbum ? `msg${item.subMsgId}` : bundle.idLabel || 'media';
      return {
        kind: item.kind,
        label: item.kind === 'photo' ? `圖#${idx}` : item.kind === 'gif' ? `GIF#${idx}` : `影#${idx}`,
        url: item.url,
        knownSize: Number(item.knownSize) || 0,
        mimeType: item.mimeType || '',
        width: Number(item.width) || 0,
        height: Number(item.height) || 0,
        expectedWidth: Number(item.expectedWidth) || 0,
        expectedHeight: Number(item.expectedHeight) || 0,
        isPreviewOnly: Boolean(item.isPreviewOnly),
        mediaInnerEl: item.mediaInnerEl || null,
        rawMsgKey: item.rawMsgKey || bundle.rawMsgKey || '',
        subMsgId: item.subMsgId || '',
        canonicalPeer: bundle.canonicalPeer || '',
        fromViewer: bundle.mode === 'viewer',
        inlineBlobUrl: item.inlineBlobUrl || (item.kind === 'photo' && bundle.mode !== 'viewer' ? item.url : ''),
        filename: buildMediaFilename(bundle.chatName, idStr, suffix, defaultExt, bundle.dateCompact),
      };
    });
  };

  const createDownloadStatusReporter = ({ ownerKey = '', titleText = '', barColor = '#3390ec' } = {}) => {
    const startedAt = Date.now();
    let lastProgressAt = startedAt;
    let lastRenderAt = 0;
    let lastLoaded = 0;
    let lastTotal = 0;
    let modeTag = '';
    let stopped = false;
    const estimator = createSpeedEstimator(1500);

    showToast(titleText, false, 0, {
      sticky: true,
      allowClose: false,
      ownerKey,
      meta: '連線中...',
      metaColor: '#9dd9ff',
      progressPct: 0,
      barColor,
      actions: [
        {
          label: '⏹ 取消',
          bg: '#8a2c2c',
          title: '中止下載並立即刪除未完成暫存檔',
          onClick: () => { try { activeAbortController?.abort(); } catch {} },
        },
      ],
    });

    const prefixTag = () => (modeTag ? `[${modeTag}] ` : '');

    const timer = setInterval(() => {
      if (stopped) return;
      const now = Date.now();
      const idleMs = now - lastProgressAt;
      if (idleMs < 1500) return;
      if (lastLoaded === 0) {
        updateToastProgress({ meta: `${prefixTag()}等待 Telegram 節點回應 (${Math.round((now - startedAt) / 1000)}s)...`, metaColor: '#fde68a' });
      } else {
        const pct = lastTotal > 0 ? Math.min(100, Math.round((lastLoaded / lastTotal) * 100)) : null;
        updateToastProgress({
          meta: `${prefixTag()}${pct !== null ? `${pct}% · ` : ''}${fmtByteProgress(lastLoaded, lastTotal)} · 等待下一分段 (${Math.round(idleMs / 1000)}s)`,
          metaColor: '#fde68a',
        });
      }
    }, 500);

    const onModeChange = (tag) => {
      modeTag = String(tag || '');
      if (!stopped && lastLoaded === 0) {
        updateToastProgress({ meta: `${prefixTag()}連線中...`, metaColor: '#9dd9ff' });
      }
    };

    const onProgress = (loaded, total = 0) => {
      if (stopped) return;
      const now = Date.now();
      const hadBytes = lastLoaded > 0;
      lastProgressAt = now;
      lastLoaded = Math.max(0, Number(loaded) || 0);
      lastTotal = Math.max(0, Number(total) || 0);
      const st = estimator.update(lastLoaded, lastTotal, now);
      const isComplete = lastTotal > 0 && lastLoaded >= lastTotal;
      if (hadBytes && !isComplete && now - lastRenderAt < 100) return;
      lastRenderAt = now;
      updateToastProgress({
        meta: `${prefixTag()}${st.pct !== null ? `${st.pct}% · ` : ''}${st.sizeText}${st.speedText ? ` · ${st.speedText}` : ''}`,
        metaColor: '#9dd9ff',
        progressPct: st.pct !== null ? st.pct : lastLoaded > 0 ? 50 : 0,
        barColor,
      });
    };

    const onStatus = (text) => {
      if (stopped) return;
      lastProgressAt = Date.now();
      updateToastProgress({ meta: String(text || ''), metaColor: '#9dd9ff' });
    };

    const stop = () => {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
    };
    return { onProgress, onModeChange, onStatus, stop };
  };

  const runBatchTasks = async ({
    bundle, tasks, batchTitle, unitLabel, downloadedKind, isRetry = false, singleDirectHandle = null,
  }) => {
    if (downloadBusy) { showToast('下載進行中，請稍候或先點取消...', true); return; }
    if (!tasks.length) return;

    const ownerKey = getBundleOwnerKey(bundle);
    const batchStartAt = Date.now();
    downloadBusy = true;
    activeAbortController = new AbortController();
    const { signal } = activeAbortController;
    updateUi();

    const okTasks = [];
    const failedTasks = [];
    const opfsCleaners = [];
    let lastSavedName = '';
    let lastModeLabel = '';
    let totalBytesSaved = 0;
    let degradedPreviewCount = 0;
    let wasCancelled = false;

    try {
      for (let i = 0; i < tasks.length; i++) {
        if (signal.aborted) { wasCancelled = true; break; }
        const task = tasks[i];
        const prefix = isRetry ? '重試失敗項目' : `正在另存${batchTitle}`;
        const reporter = createDownloadStatusReporter({
          ownerKey,
          titleText: `⏳ ${prefix} (${i + 1}/${tasks.length}) [${task.label}]：${task.filename}`,
        });
        try {
          const directHandle = i === 0 && tasks.length === 1 ? singleDirectHandle : null;
          const res = task.kind === 'photo'
            ? await downloadPhotoTask(task, { onProgress: reporter.onProgress, onStatus: reporter.onStatus, signal })
            : await downloadVideoTask(task, {
                onProgress: reporter.onProgress,
                onModeChange: reporter.onModeChange,
                signal,
                preOpenedDirectHandle: directHandle,
              });
          totalBytesSaved += Number(res?.size) || 0;
          if (res?.degradedToPreview) degradedPreviewCount++;
          okTasks.push(task);
          lastSavedName = res?.finalName || task.filename;
          if (res?.modeLabel) lastModeLabel = res.modeLabel;
          if (typeof res?.cleanupOpfs === 'function') opfsCleaners.push(res.cleanupOpfs);
        } catch (err) {
          if (signal.aborted || err?.message === '已取消下載') { wasCancelled = true; break; }
          failedTasks.push({ ...task, error: err?.message || String(err || '下載失敗') });
        } finally {
          reporter.stop();
        }
        if (i < tasks.length - 1 && !signal.aborted) await sleep(240);
      }

      if (okTasks.length > 0) markBundleDownloaded(bundle, downloadedKind, okTasks.length);

      const elapsedMs = Math.max(1, Date.now() - batchStartAt);
      const summaryMeta = [
        lastModeLabel && lastModeLabel !== '記憶體' ? lastModeLabel : '',
        totalBytesSaved > 0 ? `共 ${fmtBytes(totalBytesSaved)}` : '',
        `耗時 ${fmtElapsed(elapsedMs)}`,
        totalBytesSaved > 0 ? `均速 ${fmtSpeed(totalBytesSaved / (elapsedMs / 1000))}` : '',
        degradedPreviewCount > 0 ? `其中 ${degradedPreviewCount} 張逾時退回預覽圖` : '',
      ].filter(Boolean).join(' · ');

      const opfsCleanAction = opfsCleaners.length
        ? [{
            label: '🧹 立即清暫存',
            bg: '#3a3a46',
            title: '確認瀏覽器已把檔案存進下載資料夾後，可點此立即釋放 OPFS 暫存空間（否則也會自動回收）',
            onClick: async () => {
              let n = 0;
              for (const fn of opfsCleaners) { if (await fn()) n++; }
              showToast(n > 0 ? `✓ 已立即釋放 ${n} 個 OPFS 磁碟暫存檔` : '✓ 磁碟暫存檔先前已自動清除');
            },
          }]
        : [];

      if (wasCancelled) {
        showToast(`⏹ 已中止下載並清除未完成暫存（已完成 ${okTasks.length} ${unitLabel}）`, true, 4500, { meta: summaryMeta });
      } else if (failedTasks.length === 0) {
        showToast(`✓ 已完成另存全部 ${okTasks.length} ${unitLabel}${batchTitle}！（末檔：${lastSavedName}）`, false, 0, {
          sticky: true,
          allowClose: true,
          ownerKey,
          meta: summaryMeta,
          metaColor: '#86efac',
          progressPct: 100,
          barColor: '#22c55e',
          actions: opfsCleanAction,
        });
      } else {
        const labelsText = failedTasks.map((t) => `${t.label}(${t.error})`).join('、');
        showToast(
          `⚠️ ${batchTitle}另存完成：成功 ${okTasks.length}、失敗 ${failedTasks.length}（${labelsText}）`,
          true,
          0,
          {
            sticky: true,
            allowClose: true,
            ownerKey,
            meta: summaryMeta,
            metaColor: '#fde68a',
            progressPct: 100,
            barColor: '#f59e0b',
            actions: [
              {
                label: `🔄 僅重試失敗項目 (${failedTasks.length})`,
                bg: '#b45309',
                onClick: () => runBatchTasks({ bundle, tasks: failedTasks, batchTitle, unitLabel, downloadedKind, isRetry: true }),
              },
              ...opfsCleanAction,
            ],
          }
        );
      }
    } finally {
      downloadBusy = false;
      activeAbortController = null;
      updateUi();
    }
  };

  // ====== 互動指令 ======
  const handleCopyUrl = () => {
    const bundle = getCurrentMediaBundle();
    copyText(bundle.cleanUrl);
    showToast(`✓ 已複製連結：${bundle.cleanUrl}`);
  };

  const handleTogglePin = () => {
    const bundle = getCurrentMediaBundle();
    if (pinnedRawMsgKey) {
      pinnedRawMsgKey = '';
      updateUi();
      showToast('🔓 已解除訊息鎖定（恢復跟隨滑鼠懸停／燈箱）');
      return;
    }
    if (bundle.mode === 'message' && bundle.rawMsgKey) {
      pinnedRawMsgKey = bundle.rawMsgKey;
      updateUi();
      showToast(`📌 已鎖定訊息 ${bundle.idLabel}（滾動聊天室時維持此目標）`);
    } else {
      showToast('請先將滑鼠移到聊天室的媒體訊息上再點鎖定', true);
    }
  };

  const handleSavePhotos = () => {
    const bundle = getCurrentMediaBundle();
    const tasks = buildTasks(bundle, 'photo');
    if (!tasks.length) { showToast('目前目標未偵測到已載入的圖片', true); return; }
    runBatchTasks({
      bundle, tasks, batchTitle: bundle.isAlbum ? '相簿原圖' : '圖片', unitLabel: '張', downloadedKind: '照片',
    });
  };

  const handleSaveVideos = async () => {
    if (downloadBusy) { showToast('下載進行中，請稍候或先點取消...', true); return; }
    const bundle = getCurrentMediaBundle();
    const tasks = buildTasks(bundle, 'video');
    if (!tasks.length) {
      if (bundle.unloadedVideos.length) {
        showToast('影片尚未載入串流來源，請先點擊該影片開啟燈箱播放一次！', true, 6000);
      } else {
        showToast('目前目標未偵測到影片或 GIF', true);
      }
      return;
    }
    let directHandle = null;
    if (tasks.length === 1) {
      directHandle = await tryPreOpenDirectSaveHandle(tasks[0]);
      if (directHandle === 'USER_CANCELLED') return;
    }
    runBatchTasks({
      bundle,
      tasks,
      batchTitle: tasks.every((t) => t.kind === 'gif') ? 'GIF' : '影片',
      unitLabel: '部',
      downloadedKind: '影片',
      singleDirectHandle: directHandle,
    });
  };

  const handleSaveAll = async () => {
    if (downloadBusy) { showToast('下載進行中，請稍候或先點取消...', true); return; }
    const bundle = getCurrentMediaBundle();
    const tasks = buildTasks(bundle, 'all');
    if (!tasks.length) { showToast('目前目標無可下載媒體', true); return; }
    let directHandle = null;
    if (tasks.length === 1) {
      directHandle = await tryPreOpenDirectSaveHandle(tasks[0]);
      if (directHandle === 'USER_CANCELLED') return;
    }
    runBatchTasks({
      bundle, tasks, batchTitle: '全部媒體', unitLabel: '個', downloadedKind: '全部媒體', singleDirectHandle: directHandle,
    });
  };

  const handleMarkDownloaded = () => {
    const bundle = getCurrentMediaBundle();
    const keys = getBundleDownloadKeys(bundle);
    if (!keys.length) { showToast('目前沒有可標記的訊息或媒體 ID', true); return; }
    const rec = markBundleDownloaded(bundle, bundle.videos.length ? '影片' : '照片', Math.max(1, bundle.items.length));
    updateUi();
    showToast(`✓ 已標記 [${bundle.idLabel}] 為已下載（${fmtTime(rec?.at)}）`);
  };

  const handleClearDownloaded = () => {
    const bundle = getCurrentMediaBundle();
    const removed = clearBundleDownloaded(bundle);
    updateUi();
    showToast(removed ? '✓ 已清除本則「已下載」標記' : '本則目前沒有已下載標記');
  };

  const handleToggleUnlock = () => {
    const next = !getUnlockProtection();
    setUnlockProtection(next);
    syncUnlockProtectionStyle();
    updateUi();
    showToast(
      next
        ? '🔓 已開啟保護解鎖（允許媒體右鍵、穿透遮罩與選取複製受保護文字）'
        : '🔒 已關閉保護解鎖（恢復 Telegram 原生狀態）'
    );
  };

  const handleDumpReport = () => {
    const b = getCurrentMediaBundle();
    const dlRec = getDownloadedRecord(b);
    const hasPicker = typeof pageWin.showSaveFilePicker === 'function' || typeof window.showSaveFilePicker === 'function';
    const hasOpfs = Boolean(getStorageManager());
    const lines = [
      `=== Telegram Web ${CLIENT_KIND} 媒體偵測報告 ===`,
      `頻道／對話: ${b.chatName || '(未知)'} (raw:${b.chatPeerId || '-'} / canon:${b.canonicalPeer || '-'})`,
      `定位模式: ${b.mode}${pinnedRawMsgKey ? ` [已鎖定 ${b.idLabel}]` : ''}`,
      `大檔寫入能力: FileSystemAccess=${hasPicker ? '支援' : '不支援'} / OPFS磁碟串流=${hasOpfs ? '支援' : '不支援'} (門檻 ${fmtBytes(DISK_STREAM_THRESHOLD_BYTES)})`,
      `乾淨連結: ${b.cleanUrl}`,
      `訊息日期: ${b.dateLabel || '-'}${b.dateCompact ? ` (${b.dateCompact})` : ''} ${b.timeText || ''}`.trim(),
      `受保護頻道: ${b.isProtected ? '是 (禁止轉發／儲存)' : '否'}`,
      `已下載過: ${dlRec ? `是 (${dlRec.kind}×${dlRec.count} @ ${fmtTime(dlRec.at)})` : '否'}`,
      `偵測項目: ${b.photos.length} 圖 / ${b.videos.length} 影片(GIF) / ${b.unloadedVideos.length} 未載入影片`,
      '',
    ];
    b.items.forEach((it, i) => {
      const sz = it.knownSize ? ` · ${fmtBytes(it.knownSize)}` : '';
      let dimText = `${it.width || '?'}x${it.height || '?'}`;
      if (it.kind === 'photo' && it.isPreviewOnly) {
        const expText = it.expectedWidth && it.expectedHeight ? `，原圖約 ${it.expectedWidth}x${it.expectedHeight}` : '';
        dimText += ` [預覽${expText}]`;
      }
      lines.push(`#${i + 1} [${it.kind}${it.unloaded ? ':未載入' : ''}] ${dimText}${it.duration ? ` (${it.duration})` : ''}${sz}`);
      if (it.docKey) lines.push(`    docKey: ${it.docKey}`);
      if (it.url) lines.push(`    ${it.url}`);
    });
    copyText(lines.join('\n'));
    showToast(`✓ 已複製偵測報告（Web ${CLIENT_KIND}｜${b.photos.length} 圖 + ${b.videos.length} 影片）`);
  };

  const handleExportDownloaded = () => {
    const map = loadDownloadedMap();
    const count = Object.keys(map).length;
    if (!count) { showToast('目前沒有任何已下載紀錄可匯出', true); return; }
    copyText(JSON.stringify({ schema: 'tg-passive-helper-downloaded-v1', exportedAt: new Date().toISOString(), downloaded: map }, null, 2));
    showToast(`✓ 已複製 ${count} 筆 Telegram 已下載紀錄 JSON`);
  };

  const handleImportDownloaded = () => {
    const raw = prompt('請貼上先前匯出的已下載紀錄 JSON（依較新時間戳合併）：');
    if (!raw || !raw.trim()) return;
    try {
      const parsed = JSON.parse(raw);
      const incoming = parsed?.downloaded && typeof parsed.downloaded === 'object' ? parsed.downloaded : parsed;
      if (!incoming || typeof incoming !== 'object') throw new Error('格式錯誤');
      const current = loadDownloadedMap();
      let merged = 0;
      for (const [k, rec] of Object.entries(incoming)) {
        if (!k || !rec || typeof rec !== 'object') continue;
        const inAt = Number(rec.at) || 0;
        const prevAt = Number(current[k]?.at) || 0;
        if (!current[k] || inAt >= prevAt) {
          current[k] = {
            at: inAt || Date.now(),
            kind: String(rec.kind || 'media'),
            count: Number(rec.count) || 1,
            id: String(rec.id || ''),
            chat: String(rec.chat || ''),
            client: String(rec.client || ''),
          };
          merged++;
        }
      }
      saveDownloadedMap(current);
      updateUi();
      showToast(`✓ 已成功匯入／合併 ${merged} 筆已下載紀錄`);
    } catch (e) {
      showToast(`匯入失敗：${e?.message || e}`, true);
    }
  };

  const handleManageDownloaded = () => {
    const map = loadDownloadedMap();
    const entries = Object.entries(map);
    if (!entries.length) { showToast('目前沒有任何本機「已下載」紀錄'); return; }
    const preview = entries
      .sort((a, b) => (b[1].at || 0) - (a[1].at || 0))
      .slice(0, 25)
      .map(([k, r], i) => `${i + 1}. ${r.chat ? `[${r.chat}] ` : ''}${r.id || k} ${r.kind}×${r.count} (${fmtTime(r.at)})`)
      .join('\n');
    if (confirm(`本機 Telegram「已下載」紀錄（A/K 跨版共用，共 ${entries.length} 筆，顯示最近 25 筆）：\n\n${preview}\n\n按「確定」清空全部，按「取消」保留。`)) {
      saveDownloadedMap({});
      updateUi();
      showToast('✓ 已清空全部本機「已下載」紀錄');
    }
  };

  // ====== 懸浮控制列（Telegram 藍 #3390ec・100% Trusted Types 安全）======
  const ui = {
    root: null, panel: null, miniBtn: null,
    privBadge: null, dlBadge: null, badge: null,
    info: null, hint: null, hintText: null,
    btnRow: null, urlBtn: null, pinBtn: null, markDlBtn: null, dumpBtn: null,
    mediaRow: null, savePhotosBtn: null, saveVideosBtn: null, saveAllBtn: null, unlockBtn: null,
    toast: null, toastMsg: null, toastMeta: null, toastBarWrap: null, toastBarFill: null,
    toastActions: null, toastTimer: null, stickyToastOwnerKey: '',
    userCollapsed: false, miniWasDragged: false,
  };

  const makeEl = (tag, styles = {}, text = '') => {
    const el = document.createElement(tag);
    Object.assign(el.style, styles);
    if (text) el.textContent = text;
    return el;
  };

  const makeBtn = (label, bg, onClick) => {
    const btn = makeEl('button', {
      background: bg, color: '#fff', border: '1px solid rgba(255,255,255,0.18)',
      borderRadius: '6px', padding: '5px 8px', fontSize: '12px', fontWeight: '600',
      cursor: 'pointer', lineHeight: '1.2', whiteSpace: 'nowrap',
    }, label);
    btn.type = 'button';
    btn.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    return btn;
  };

  const clampAndApplyPos = (left, top) => {
    if (!ui.root) return;
    const rect = ui.root.getBoundingClientRect();
    const w = rect.width || 310;
    const h = rect.height || 100;
    const clampedL = Math.min(Math.max(8, left), Math.max(8, window.innerWidth - w - 8));
    const clampedT = Math.min(Math.max(8, top), Math.max(8, window.innerHeight - h - 8));
    ui.root.style.left = `${Math.round(clampedL)}px`;
    ui.root.style.top = `${Math.round(clampedT)}px`;
    ui.root.style.right = 'auto';
  };

  const applySavedPos = () => {
    if (!ui.root) return;
    const saved = loadSavedPos();
    if (saved) clampAndApplyPos(saved.left, saved.top);
    else {
      ui.root.style.left = 'auto';
      ui.root.style.right = '16px';
      ui.root.style.top = '72px';
    }
  };

  const resetPanelPos = () => {
    clearSavedPos();
    applySavedPos();
    showToast('✓ 已重置懸浮列位置至右上角');
  };

  const attachDrag = (handleEl, { isMini = false } = {}) => {
    handleEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (!isMini && e.target.closest('button')) return;
      const rect = ui.root.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const origLeft = rect.left;
      const origTop = rect.top;
      let dragged = false;
      if (!isMini) handleEl.style.cursor = 'grabbing';
      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!dragged && Math.hypot(dx, dy) < 5) return;
        dragged = true;
        clampAndApplyPos(origLeft + dx, origTop + dy);
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (!isMini) handleEl.style.cursor = 'grab';
        if (dragged) {
          const finalRect = ui.root.getBoundingClientRect();
          savePos(finalRect.left, finalRect.top);
          if (isMini) {
            ui.miniWasDragged = true;
            setTimeout(() => { ui.miniWasDragged = false; }, 100);
          }
        }
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  };

  const getBundleOwnerKey = (b) => {
    if (!b) return 'idle';
    return `${b.canonicalPeer}:${b.mode}:${b.msgId || b.items?.[0]?.docKey || b.items?.[0]?.url || ''}`;
  };

  const hideToast = () => {
    clearTimeout(ui.toastTimer);
    ui.toastTimer = null;
    ui.stickyToastOwnerKey = '';
    if (ui.toast) ui.toast.style.display = 'none';
    if (ui.toastMsg) ui.toastMsg.textContent = '';
    if (ui.toastMeta) { ui.toastMeta.textContent = ''; ui.toastMeta.style.display = 'none'; }
    if (ui.toastBarWrap) ui.toastBarWrap.style.display = 'none';
    if (ui.toastBarFill) ui.toastBarFill.style.width = '0%';
    if (ui.toastActions) {
      while (ui.toastActions.firstChild) ui.toastActions.removeChild(ui.toastActions.firstChild);
      ui.toastActions.style.display = 'none';
    }
  };

  const updateToastProgress = ({ meta = '', metaColor = '', progressPct = null, barColor = '' } = {}) => {
    if (ui.toastMeta) {
      ui.toastMeta.textContent = meta || '';
      ui.toastMeta.style.display = meta ? 'block' : 'none';
      if (metaColor) ui.toastMeta.style.color = metaColor;
    }
    if (ui.toastBarWrap && ui.toastBarFill && typeof progressPct === 'number' && Number.isFinite(progressPct)) {
      ui.toastBarWrap.style.display = 'block';
      ui.toastBarFill.style.width = `${Math.min(100, Math.max(0, Math.round(progressPct)))}%`;
      if (barColor) ui.toastBarFill.style.background = barColor;
    }
  };

  const showToast = (msg, isWarn = false, duration = 4500, options = null) => {
    if (!ui.toast || !ui.toastMsg || !ui.toastActions) return;
    if (ui.panel && ui.panel.style.display === 'none') {
      ui.panel.style.display = 'flex';
      ui.miniBtn.style.display = 'none';
      applySavedPos();
    }
    clearTimeout(ui.toastTimer);
    ui.toastTimer = null;

    ui.toastMsg.textContent = msg;
    ui.toastMsg.style.color = isWarn ? '#ffd166' : '#7ef29d';

    if (ui.toastMeta) {
      const metaText = typeof options?.meta === 'string' ? options.meta : '';
      ui.toastMeta.textContent = metaText;
      ui.toastMeta.style.display = metaText ? 'block' : 'none';
      ui.toastMeta.style.color = options?.metaColor || (isWarn ? '#fde68a' : '#9dd9ff');
    }

    if (ui.toastBarWrap && ui.toastBarFill) {
      if (typeof options?.progressPct === 'number' && Number.isFinite(options.progressPct)) {
        ui.toastBarWrap.style.display = 'block';
        ui.toastBarFill.style.width = `${Math.min(100, Math.max(0, Math.round(options.progressPct)))}%`;
        ui.toastBarFill.style.background = options?.barColor || (isWarn ? '#f59e0b' : '#3390ec');
      } else {
        ui.toastBarWrap.style.display = 'none';
        ui.toastBarFill.style.width = '0%';
      }
    }

    while (ui.toastActions.firstChild) ui.toastActions.removeChild(ui.toastActions.firstChild);
    const actions = Array.isArray(options?.actions) ? options.actions : [];
    const sticky = Boolean(options?.sticky || duration === 0);
    const allowClose = options?.allowClose !== false;

    if (actions.length || (sticky && allowClose)) {
      for (const act of actions) {
        if (!act?.label || typeof act.onClick !== 'function') continue;
        const btn = makeBtn(act.label, act.bg || '#3a3a46', () => act.onClick());
        Object.assign(btn.style, { padding: '3px 7px', fontSize: '11px' });
        if (act.title) btn.title = act.title;
        ui.toastActions.appendChild(btn);
      }
      if (allowClose) {
        const closeBtn = makeBtn('✕', 'rgba(255,255,255,0.12)', () => hideToast());
        Object.assign(closeBtn.style, { padding: '3px 6px', fontSize: '11px', color: '#ccc', marginLeft: 'auto' });
        ui.toastActions.appendChild(closeBtn);
      }
      ui.toastActions.style.display = 'flex';
    } else {
      ui.toastActions.style.display = 'none';
    }

    ui.toast.style.display = 'flex';
    if (sticky) {
      ui.stickyToastOwnerKey = String(options?.ownerKey || '');
    } else {
      ui.stickyToastOwnerKey = '';
      ui.toastTimer = setTimeout(() => hideToast(), duration);
    }
    const saved = loadSavedPos();
    if (saved) clampAndApplyPos(saved.left, saved.top);
  };

  const setCollapsed = (collapsed, manual = false) => {
    if (manual) ui.userCollapsed = collapsed;
    if (!ui.panel || !ui.miniBtn) return;
    ui.panel.style.display = collapsed ? 'none' : 'flex';
    ui.miniBtn.style.display = collapsed ? 'inline-flex' : 'none';
    const saved = loadSavedPos();
    if (saved) clampAndApplyPos(saved.left, saved.top);
  };

  const ensurePanelTopLayerHost = () => {
    if (!ui.root || !document.body) return;
    const targetHost = activeAdapter.getModalHost() || document.body;
    if (ui.root.parentElement !== targetHost) targetHost.appendChild(ui.root);
  };

  const mountUi = () => {
    if (!document.body || (ui.root && ui.root.isConnected)) return;

    const root = makeEl('div', {
      position: 'fixed', top: '72px', right: '16px', zIndex: '2147483647',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', userSelect: 'none',
    });
    root.id = PANEL_ROOT_ID;
    root.addEventListener('click', (e) => e.stopPropagation());
    root.addEventListener('mousedown', (e) => e.stopPropagation());

    const miniBtn = makeBtn(`TG-${CLIENT_KIND} ⬇`, 'rgba(20, 24, 32, 0.94)', () => {
      if (ui.miniWasDragged) return;
      setCollapsed(false, true);
    });
    Object.assign(miniBtn.style, {
      display: 'none',
      border: '1.5px solid #3390ec',
      color: '#7dd3fc',
      boxShadow: '0 4px 14px rgba(51, 144, 236, 0.35)',
    });
    miniBtn.title = '點擊展開 Telegram 下載列，按住可拖動位置';

    const panel = makeEl('div', {
      display: 'flex', flexDirection: 'column', gap: '6px',
      minWidth: '305px', maxWidth: '450px', padding: '8px 10px',
      background: 'rgba(20, 22, 28, 0.93)', backdropFilter: 'blur(8px)', color: '#f4f4f6',
      border: '1px solid rgba(51, 144, 236, 0.38)', borderRadius: '10px',
      boxShadow: '0 6px 20px rgba(0,0,0,0.45)', fontSize: '12px',
    });

    const header = makeEl('div', {
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: '6px', cursor: 'grab', paddingBottom: '2px',
    });
    header.title = '按住拖動位置；雙擊重置回右上角';
    header.addEventListener('dblclick', (e) => {
      if (e.target.closest('button')) return;
      e.stopPropagation();
      resetPanelPos();
    });

    const titleWrap = makeEl('div', { display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' });
    const dragGrip = makeEl('span', { color: '#777', fontSize: '12px', letterSpacing: '-1px' }, '⋮⋮');
    const title = makeEl('span', { fontWeight: '700', color: '#5eb5f7' }, `TG下載(${CLIENT_KIND})`);
    const privBadge = makeEl('span', {
      padding: '2px 5px', borderRadius: '4px', fontSize: '11px', fontWeight: '700',
      background: 'rgba(255,255,255,0.1)', color: '#bbb',
    }, '...');
    const dlBadge = makeEl('span', {
      display: 'none', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700',
      background: 'rgba(34, 197, 94, 0.25)', color: '#86efac', border: '1px solid rgba(134, 239, 172, 0.45)',
      cursor: 'pointer',
    }, '✓ 已下載');
    dlBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm('要清除本則的「✓ 已下載」標記嗎？')) handleClearDownloaded();
    });
    const badge = makeEl('span', {
      padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700',
      background: 'rgba(255,255,255,0.12)', color: '#ccc',
    }, '待偵測');
    titleWrap.append(dragGrip, title, privBadge, dlBadge, badge);

    const hideBtn = makeBtn('—', 'transparent', () => setCollapsed(true, true));
    Object.assign(hideBtn.style, { padding: '1px 6px', border: 'none', color: '#aaa' });
    header.append(titleWrap, hideBtn);

    const info = makeEl('div', { fontSize: '11px', color: '#c9c9d1', lineHeight: '1.35', wordBreak: 'break-all' }, '移至訊息或點開燈箱自動偵測...');
    const hint = makeEl('div', {
      display: 'none', alignItems: 'center', fontSize: '11px', lineHeight: '1.35',
      padding: '4px 6px', borderRadius: '5px', background: 'rgba(51, 144, 236, 0.14)', color: '#8cd0ff',
    });
    const hintText = makeEl('span', { flex: '1', wordBreak: 'break-word' });
    hint.appendChild(hintText);

    const btnRow = makeEl('div', { display: 'flex', gap: '5px', flexWrap: 'wrap' });
    const urlBtn = makeBtn('🔗 複製連結', '#3390ec', handleCopyUrl);
    const pinBtn = makeBtn('📌 鎖定此則', '#3a3a46', handleTogglePin);
    const markDlBtn = makeBtn('✓ 標記已下載', '#264032', handleMarkDownloaded);
    const dumpBtn = makeBtn('📋 報告', '#3a3a46', handleDumpReport);
    btnRow.append(urlBtn, pinBtn, markDlBtn, dumpBtn);

    const mediaRow = makeEl('div', {
      display: 'flex', gap: '5px', flexWrap: 'wrap',
      paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.1)',
    });
    const savePhotosBtn = makeBtn('💾 另存原圖', '#2b593f', handleSavePhotos);
    const saveVideosBtn = makeBtn('🎬 另存影片', '#0e7490', handleSaveVideos);
    const saveAllBtn = makeBtn('📦 全部另存', '#6d28d9', handleSaveAll);
    const unlockBtn = makeBtn('🔓 解鎖保護:開', '#1f6f4a', handleToggleUnlock);
    mediaRow.append(savePhotosBtn, saveVideosBtn, saveAllBtn, unlockBtn);

    const toast = makeEl('div', {
      display: 'none', flexDirection: 'column', gap: '5px', fontSize: '11px', lineHeight: '1.35',
      paddingTop: '5px', borderTop: '1px solid rgba(255,255,255,0.12)',
    });
    const toastMsg = makeEl('div', { wordBreak: 'break-word' });
    const toastMeta = makeEl('div', { display: 'none', fontSize: '10.5px', color: '#9dd9ff', fontVariantNumeric: 'tabular-nums' });
    const toastBarWrap = makeEl('div', {
      display: 'none', width: '100%', height: '3px', borderRadius: '2px',
      background: 'rgba(255,255,255,0.12)', overflow: 'hidden',
    });
    const toastBarFill = makeEl('div', { height: '100%', width: '0%', background: '#3390ec', transition: 'width 0.12s linear' });
    toastBarWrap.appendChild(toastBarFill);
    const toastActions = makeEl('div', { display: 'none', gap: '5px', flexWrap: 'wrap', alignItems: 'center' });
    toast.append(toastMsg, toastMeta, toastBarWrap, toastActions);

    panel.append(header, info, hint, btnRow, mediaRow, toast);
    root.append(miniBtn, panel);
    document.body.appendChild(root);

    Object.assign(ui, {
      root, panel, miniBtn, privBadge, dlBadge, badge, info, hint, hintText,
      btnRow, urlBtn, pinBtn, markDlBtn, dumpBtn,
      mediaRow, savePhotosBtn, saveVideosBtn, saveAllBtn, unlockBtn,
      toast, toastMsg, toastMeta, toastBarWrap, toastBarFill, toastActions,
    });

    attachDrag(header, { isMini: false });
    attachDrag(miniBtn, { isMini: true });
    applySavedPos();
    syncUnlockProtectionStyle();
    updateUi();
  };

  let uiTimer = null;
  const scheduleUiUpdate = (delay = 120) => {
    if (uiTimer) return;
    uiTimer = setTimeout(() => {
      uiTimer = null;
      updateUi();
    }, delay);
  };

  const updateUi = () => {
    if (!ui.root || !ui.root.isConnected) {
      mountUi();
      if (!ui.root) return;
    }
    syncUnlockProtectionStyle();
    ensurePanelTopLayerHost();

    const bundle = getCurrentMediaBundle();
    const ownerKey = getBundleOwnerKey(bundle);
    if (!downloadBusy && ui.stickyToastOwnerKey && ownerKey !== ui.stickyToastOwnerKey) {
      hideToast();
    }

    const { mode, chatName, idLabel, dateCompact, isProtected, isAlbum, photos, videos, unloadedVideos, caption } = bundle;
    const pCount = photos.length;
    const vCount = videos.length;
    const uCount = unloadedVideos.length;

    const dlRec = getDownloadedRecord(bundle);
    if (dlRec) {
      ui.dlBadge.style.display = 'inline-block';
      ui.dlBadge.title = `已於 ${fmtTime(dlRec.at)} 記錄（${dlRec.kind} ×${dlRec.count}）｜點擊清除`;
    } else {
      ui.dlBadge.style.display = 'none';
    }

    const shortChat = chatName ? ` ${chatName.length > 14 ? chatName.slice(0, 14) + '…' : chatName}` : '';
    if (mode === 'viewer') {
      ui.privBadge.textContent = `🔍 燈箱${isProtected ? '🛡️' : ''}${shortChat}`;
      ui.privBadge.style.background = 'rgba(51, 144, 236, 0.28)';
      ui.privBadge.style.color = '#7dd3fc';
    } else if (mode === 'story') {
      ui.privBadge.textContent = `⭕ Story${shortChat}`;
      ui.privBadge.style.background = 'rgba(168, 85, 247, 0.28)';
      ui.privBadge.style.color = '#d8b4fe';
    } else if (isProtected) {
      ui.privBadge.textContent = `🛡️ 受保護${shortChat}`;
      ui.privBadge.style.background = 'rgba(245, 158, 11, 0.24)';
      ui.privBadge.style.color = '#fde68a';
    } else {
      ui.privBadge.textContent = `💬${shortChat || ' 對話'}`;
      ui.privBadge.style.background = 'rgba(46, 204, 113, 0.2)';
      ui.privBadge.style.color = '#7ef29d';
    }

    ui.pinBtn.style.display = mode === 'message' || pinnedRawMsgKey ? 'inline-block' : 'none';
    ui.pinBtn.textContent = pinnedRawMsgKey ? `📌 已鎖定(${idLabel || 'msg'})` : '📌 鎖定此則';
    ui.pinBtn.style.background = pinnedRawMsgKey ? '#0077b6' : '#3a3a46';

    ui.markDlBtn.textContent = dlRec ? '✓ 已標記' : '✓ 標記已下載';
    ui.markDlBtn.style.opacity = getBundleDownloadKeys(bundle).length ? '1' : '0.45';

    const unlockOn = getUnlockProtection();
    ui.unlockBtn.textContent = unlockOn ? '🔓 解鎖保護:開' : '🔒 解鎖保護:關';
    ui.unlockBtn.style.background = unlockOn ? '#1f6f4a' : '#3a3a46';
    ui.unlockBtn.style.border = unlockOn ? '1px solid #86efac' : '1px solid rgba(255,255,255,0.18)';

    ui.savePhotosBtn.style.display = pCount > 0 ? 'inline-block' : 'none';
    if (pCount > 0) {
      const recommend = pCount >= PHOTO_RECOMMEND_THRESHOLD;
      ui.savePhotosBtn.disabled = downloadBusy;
      ui.savePhotosBtn.style.opacity = downloadBusy ? '0.7' : '1';
      ui.savePhotosBtn.textContent = downloadBusy
        ? '⏳ 另存中...'
        : recommend
        ? `⭐ 另存相簿 (${pCount}張)`
        : pCount > 1
        ? `💾 另存原圖 (${pCount}張)`
        : '💾 另存此原圖';
      ui.savePhotosBtn.style.background = recommend ? '#16a34a' : '#2b593f';
      ui.savePhotosBtn.style.border = recommend ? '1px solid #86efac' : '1px solid rgba(255,255,255,0.18)';
    }

    ui.saveVideosBtn.style.display = vCount > 0 || uCount > 0 ? 'inline-block' : 'none';
    if (vCount > 0) {
      const allGif = videos.every((v) => v.kind === 'gif');
      const isLarge = vCount === 1 && videos[0].knownSize >= DISK_STREAM_THRESHOLD_BYTES;
      const sizeHint = vCount === 1 && videos[0].knownSize ? ` (${fmtBytes(videos[0].knownSize)})` : '';
      ui.saveVideosBtn.disabled = downloadBusy;
      ui.saveVideosBtn.style.opacity = downloadBusy ? '0.7' : '1';
      ui.saveVideosBtn.textContent = downloadBusy
        ? '⏳ 串流寫入中...'
        : allGif
        ? `🎞️ 另存 GIF${vCount > 1 ? ` (${vCount})` : sizeHint}`
        : `${isLarge ? '💿 串流直寫' : '🎬 另存影片'}${vCount > 1 ? ` (${vCount}部)` : sizeHint}`;
      ui.saveVideosBtn.style.background = isLarge ? '#0f766e' : '#0e7490';
    } else if (uCount > 0) {
      ui.saveVideosBtn.disabled = false;
      ui.saveVideosBtn.style.opacity = '0.75';
      ui.saveVideosBtn.textContent = `🎬 需點開影片 (${uCount})`;
      ui.saveVideosBtn.style.background = '#8a4b08';
    }

    ui.saveAllBtn.style.display = pCount > 0 && vCount > 0 ? 'inline-block' : 'none';
    if (pCount > 0 && vCount > 0) {
      ui.saveAllBtn.disabled = downloadBusy;
      ui.saveAllBtn.textContent = downloadBusy ? '⏳ 處理中...' : `📦 全部另存 (${pCount + vCount})`;
    }

    const totalReady = pCount + vCount;
    const dateTag = dateCompact ? ` · ${dateCompact}` : '';
    if (!totalReady && !uCount) {
      ui.badge.textContent = '待偵測';
      ui.badge.style.background = 'rgba(255,255,255,0.12)';
      ui.badge.style.color = '#aaa';
      ui.info.textContent = chatName
        ? `目前頻道：${chatName}｜將滑鼠移到照片／相簿／影片訊息上，或點開全螢幕燈箱`
        : '請開啟任一聊天室／頻道並瀏覽圖片或影片';
      ui.hint.style.display = 'none';
      return;
    }

    const parts = [];
    if (pCount) parts.push(`🖼️${pCount}圖`);
    if (vCount) parts.push(`🎬${vCount}影`);
    if (uCount) parts.push(`⏳${uCount}未載入`);
    ui.badge.textContent = parts.join('+');
    ui.badge.style.background = 'rgba(51, 144, 236, 0.24)';
    ui.badge.style.color = '#7dd3fc';

    const first = bundle.items[0];
    let firstDim = first?.width && first?.height ? `（${first.width}×${first.height}）` : '';
    if (first?.kind === 'photo' && first.isPreviewOnly && first.expectedWidth && first.expectedHeight) {
      firstDim = `（${first.width || '?'}×${first.height || '?'} → 原圖約 ${first.expectedWidth}×${first.expectedHeight}）`;
    }
    const firstSize = first?.knownSize ? ` · ${fmtBytes(first.knownSize)}` : '';
    const capSnippet = caption ? `｜${caption.slice(0, 28)}${caption.length > 28 ? '…' : ''}` : '';
    ui.info.textContent = `[${idLabel}${dateTag}${isAlbum ? '·相簿' : ''}${firstSize}]${firstDim}${capSnippet}`;

    ui.hint.style.display = 'flex';
    const hasWebAPreview = CLIENT_KIND === 'A' && mode === 'message' && photos.some((p) => p.isPreviewOnly);
    if (uCount > 0 && vCount === 0) {
      ui.hintText.textContent = '💡 偵測到影片尚未載入串流來源 → 點擊開啟燈箱（或開始播放）後即可一鍵分段直寫下載';
      ui.hint.style.background = 'rgba(245, 158, 11, 0.16)';
      ui.hintText.style.color = '#fde68a';
    } else if (vCount > 0 && videos.some((v) => v.knownSize >= DISK_STREAM_THRESHOLD_BYTES)) {
      ui.hintText.textContent = '💿 大型影片已偵測 → 下載時將自動啟用硬碟串流直寫（低記憶體佔用）';
      ui.hint.style.background = 'rgba(15, 118, 110, 0.22)';
      ui.hintText.style.color = '#5eead4';
    } else if (mode === 'viewer') {
      ui.hintText.textContent = vCount > 0
        ? '💡 燈箱影片已就緒 → 超過 64MB 將自動切換 OPFS 磁碟串流直寫不爆記憶體'
        : CLIENT_KIND === 'A' && photos.some((p) => p.isPreviewOnly)
        ? '💡 燈箱原圖載入中 → 按下另存時會自動等候高畫質原圖替換完成再存檔'
        : '💡 燈箱原圖已就緒 → 直接點「💾 另存此原圖」即可無損存檔';
      ui.hint.style.background = 'rgba(51, 144, 236, 0.15)';
      ui.hintText.style.color = '#8cd0ff';
    } else if (hasWebAPreview && getWebAAutoFullRes()) {
      ui.hintText.textContent = isAlbum && pCount >= PHOTO_RECOMMEND_THRESHOLD
        ? `💡 Web A 預覽圖偵測（${pCount} 張）→ 點「⭐ 另存相簿」將自動透過燈箱抓取原圖`
        : '💡 Web A 聊天流目前為預覽圖 → 按下另存時將自動透過燈箱抓取原圖';
      ui.hint.style.background = 'rgba(22, 163, 74, 0.18)';
      ui.hintText.style.color = '#86efac';
    } else if (hasWebAPreview) {
      ui.hintText.textContent = '💡 Web A 預覽圖偵測（已停用自動開燈箱抓原圖；可手動開燈箱或從選單開啟）';
      ui.hint.style.background = 'rgba(245, 158, 11, 0.16)';
      ui.hintText.style.color = '#fde68a';
    } else if (isAlbum && pCount >= PHOTO_RECOMMEND_THRESHOLD) {
      ui.hintText.textContent = `💡 偵測到 ${pCount} 張相簿圖片 → 推薦直接點「⭐ 另存相簿」一次批次儲存`;
      ui.hintText.style.background = 'rgba(22, 163, 74, 0.18)';
      ui.hintText.style.color = '#86efac';
    } else {
      ui.hintText.textContent = '💡 聊天流懸停偵測中（點「📌 鎖定此則」可固定目標；大於 64MB 影片會自動改走磁碟串流）';
      ui.hintText.style.background = 'rgba(51, 144, 236, 0.14)';
      ui.hintText.style.color = '#8cd0ff';
    }
  };

  // ====== 啟動與互動監聽 ======
  const startWatch = () => {
    syncUnlockProtectionStyle();
    mountUi();
    setTimeout(() => { sweepStaleOpfsTempFiles(false); }, 5000);

    document.addEventListener('mouseover', (e) => {
      if (pinnedRawMsgKey) return;
      const t = e.target;
      if (!t || !(t instanceof Element) || t.closest(`#${PANEL_ROOT_ID}`)) return;
      const rawKey = activeAdapter.getHoverMessageFromTarget(t);
      if (rawKey && rawKey !== hoveredRawMsgKey) {
        hoveredRawMsgKey = rawKey;
        scheduleUiUpdate(60);
      }
    }, true);

    document.addEventListener('click', (e) => {
      if (!isScriptAutoViewerActive) {
        const el = toElement(e.target);
        if (el && !el.closest(`#${PANEL_ROOT_ID}`)) {
          if (CLIENT_KIND === 'A') {
            if (el.closest('#MediaViewer .navigation.prev, #MediaViewer .navigation.next, #MediaViewer .MediaViewerActions .navigation')) {
              lastClickedMessageContext = null;
            } else {
              const msgEl = el.closest('#MiddleColumn .Message[data-message-id]');
              if (msgEl) {
                const mediaInner = el.closest('.media-inner') || msgEl.querySelector('.content-inner > .media-inner');
                const subMatch = (mediaInner?.id || '').match(/album-media-message-(\d+)/);
                const msgId = (msgEl.getAttribute('data-message-id') || '').trim();
                const albumMainId = (msgEl.querySelector('.bottom-marker')?.getAttribute('data-album-main-id') || '').trim();
                const subMsgId = subMatch ? subMatch[1] : msgId;
                const dateLabel = (msgEl.closest('.message-date-group')?.querySelector('.sticky-date .sticky-date-text')?.textContent || '').trim();
                const dateCompact = parseTgDateCompact(dateLabel);
                const fullImg = mediaInner?.querySelector('img.full-media');
                const inlineBlobUrl = resolveAbsMediaUrl(fullImg ? fullImg.currentSrc || fullImg.src || '' : '');
                const { expectedWidth, expectedHeight } = parseWebAExpectedDims(mediaInner);
                const chatMeta = activeAdapter.getChatMeta();
                lastClickedMessageContext = {
                  canonicalPeer: chatMeta.canonicalPeer,
                  msgId,
                  albumMainId,
                  subMsgId,
                  dateCompact,
                  inlineBlobUrl,
                  expectedWidth,
                  expectedHeight,
                  width: Number(fullImg?.naturalWidth) || 0,
                  height: Number(fullImg?.naturalHeight) || 0,
                  at: Date.now(),
                };
              }
            }
          } else if (CLIENT_KIND === 'K') {
            if (el.closest('.media-viewer-whole .media-viewer-prev-button, .media-viewer-whole .media-viewer-next-button, .media-viewer-whole .media-viewer-switcher, .media-viewer-whole .media-viewer-album-thumbs')) {
              lastClickedMessageContext = null;
            } else {
              const bubbleEl = el.closest('#column-center .chat.active .bubble[data-mid]:not(.service):not(.is-sponsored)');
              if (bubbleEl) {
                const rawMsgKey = (bubbleEl.getAttribute('data-mid') || '').trim();
                const msgId = normalizeWebKMid(rawMsgKey);
                const isAlbum = bubbleEl.classList.contains('is-album');
                const albumItem = el.closest('.album-item[data-mid]');
                const rawItemMid = (albumItem?.getAttribute('data-mid') || '').trim();
                const subMsgId = rawItemMid ? normalizeWebKMid(rawItemMid) : msgId;
                const tsRaw = (bubbleEl.getAttribute('data-timestamp') || '').trim();
                const dateLabel = (
                  bubbleEl.closest('.bubbles-date-group')?.querySelector('.bubble.is-date .service-msg')?.textContent || ''
                ).trim();
                const dateCompact = fmtDateCompactFromTs(tsRaw) || parseTgDateCompact(dateLabel);
                const chatMeta = activeAdapter.getChatMeta();
                lastClickedMessageContext = {
                  canonicalPeer: chatMeta.canonicalPeer,
                  msgId,
                  albumMainId: isAlbum ? msgId : '',
                  subMsgId,
                  dateCompact,
                  inlineBlobUrl: '',
                  expectedWidth: 0,
                  expectedHeight: 0,
                  width: 0,
                  height: 0,
                  at: Date.now(),
                };
              }
            }
          }
        }
      }
      scheduleUiUpdate(150);
      setTimeout(updateUi, 500);
    }, true);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (!isScriptAutoViewerActive) lastClickedMessageContext = null;
      }
      if (e.key === 'Escape' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        scheduleUiUpdate(120);
        setTimeout(updateUi, 450);
      }
    }, true);

    window.addEventListener('hashchange', () => {
      hoveredRawMsgKey = '';
      pinnedRawMsgKey = '';
      lastClickedMessageContext = null;
      scheduleUiUpdate(150);
    });

    window.addEventListener('resize', () => {
      const saved = loadSavedPos();
      if (saved) clampAndApplyPos(saved.left, saved.top);
    });

    setInterval(() => {
      if (!ui.root || !ui.root.isConnected) mountUi();
      syncUnlockProtectionStyle();
      updateUi();
    }, 900);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startWatch, { once: true });
  } else {
    startWatch();
  }

  GM_registerMenuCommand('💾 另存目前目標原圖 / 相簿', handleSavePhotos);
  GM_registerMenuCommand('🎬 另存目前目標影片 / GIF（大檔自動硬碟串流）', handleSaveVideos);
  GM_registerMenuCommand('📦 全部另存（原圖＋影片）', handleSaveAll);
  GM_registerMenuCommand('🔗 複製目前訊息乾淨 t.me 連結', handleCopyUrl);
  GM_registerMenuCommand('🔓 切換保護解鎖（右鍵／遮罩／文字複製）', handleToggleUnlock);
  let webAFullResMenuId = null;
  const registerWebAFullResMenu = () => {
    if (webAFullResMenuId !== null && typeof GM_unregisterMenuCommand === 'function') {
      try { GM_unregisterMenuCommand(webAFullResMenuId); } catch {}
      webAFullResMenuId = null;
    }
    const label = `🖼️ Web A 另存自動透過燈箱抓取原圖：目前【${getWebAAutoFullRes() ? '開' : '關'}】`;
    const id = GM_registerMenuCommand(label, () => {
      const next = !getWebAAutoFullRes();
      setWebAAutoFullRes(next);
      registerWebAFullResMenu();
      updateUi();
      showToast(
        next
          ? '🖼️ 已開啟 Web A 另存自動透過燈箱抓取原圖'
          : '🖼️ 已關閉 Web A 自動透過燈箱抓取原圖（僅下載聊天流已載入版本）'
      );
    });
    if (id !== undefined) webAFullResMenuId = id;
  };
  registerWebAFullResMenu();
  GM_registerMenuCommand('✅ 標記本則為「已下載」', handleMarkDownloaded);
  GM_registerMenuCommand('↩️ 清除本則「已下載」標記', handleClearDownloaded);
  GM_registerMenuCommand('📋 複製偵測報告', handleDumpReport);
  GM_registerMenuCommand('🧹 清理大檔磁碟暫存 (OPFS)', handleCleanOpfsCacheManual);
  GM_registerMenuCommand('📤 匯出「已下載」紀錄 JSON', handleExportDownloaded);
  GM_registerMenuCommand('📥 匯入並合併「已下載」紀錄 JSON', handleImportDownloaded);
  GM_registerMenuCommand('🗂️ 檢視/清空本機「已下載」紀錄', handleManageDownloaded);
  GM_registerMenuCommand('🔀 切換 t.me 自動跳轉網頁版（開／關）', () => {
    const next = !getTmeAutoRedirect();
    setTmeAutoRedirect(next);
    showToast(
      next
        ? `🔀 已開啟 t.me 自動跳轉網頁版（目標：${formatTmeTargetLabel()}）`
        : '🔀 已關閉 t.me 自動跳轉（開啟 t.me 時改顯示手動按鈕）'
    );
  });
  GM_registerMenuCommand('🎯 切換 t.me 跳轉目標（自動／Web K／Web A）', () => {
    const cur = getTmeTargetPref();
    setTmeTargetPref(cur === 'auto' ? 'K' : cur === 'K' ? 'A' : 'auto');
    showToast(`🎯 t.me 跳轉目標已切換為：${formatTmeTargetLabel()}`);
  });
  GM_registerMenuCommand('📐 重置懸浮列位置 (回右上角)', resetPanelPos);
})();
