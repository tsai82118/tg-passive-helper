# Project Agent Guidelines

## Mandatory Pre-Commit Audit (Anti-Drift Gate)
Before reporting a task as complete or creating a commit, you MUST perform all checks below:
1. Re-read every numbered requirement in the user's prompt one by one.
2. Run `git diff` (and `git status`) and map each requirement to the exact file and line range changed. If any requirement was skipped or only partially edited, fix it before proceeding.
3. Never weaken or bypass the core security & safety guardrails listed below.
4. Run syntax, encoding, and privacy checks before committing (`node --check .\tg-passive-helper.user.js`, UTF-8 without BOM + LF verification, Trusted Types & `@connect` scan, and sensitive-string scan) and report exact pass/fail output.

## Repository-Specific Guardrails
- **Encoding & Line Endings:**
  - All text files (`.user.js`, `.md`, `.yml`, `.gitignore`, `LICENSE`): **UTF-8 without BOM + LF**.
- **Passive-First & Account Safety:**
  - NEVER add automatic MTProto API calls, background chat-history scraping, or background media prefetching.
  - NEVER read, export, or transmit Telegram auth keys or session credentials (`dc1_auth_key`–`dc5_auth_key`, `user_auth`, `tt-global-state`, `stel_ssid`, `stel_token`, `tgme_sync`, cookies, or IndexedDB/localStorage sessions).
  - NEVER bypass Telegram server-side permissions, login gates, invite requirements, or paid channels.
- **Zero Telemetry & Zero External Connections:**
  - NEVER add developer backends, analytics, `GM_xmlhttpRequest`, `GM_download`, `GM_openInTab`, or any `@connect` directives.
  - Keep all media fetches strictly same-origin on `web.telegram.org` via `sameOriginFetch`.
  - Keep `t.me` / `telegram.me` / `telegram.dog` redirects strictly 100% client-side URL translation targeting `https://web.telegram.org/a/...` or `https://web.telegram.org/k/...` only.
- **Trusted Types CSP Compliance & Reversible Unlock:**
  - NEVER introduce `DOMParser`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, or `new Function` in `tg-passive-helper.user.js`.
  - Keep protection unlock scoped strictly to `PROTECTED_SCOPE_SELECTOR` and cleanly reversible via `syncUnlockProtectionStyle()`.
- **Disk-Streaming Integrity, OPFS Hygiene & Privacy:**
  - Preserve the 3-tier adaptive writer (`direct` / `opfs` / `memory`), `DISK_STREAM_THRESHOLD_BYTES` (`64 * 1024 * 1024`), 95% OPFS storage quota guard (`navigator.storage.estimate()`), `toLocalUint8Array` Firefox Xray safety, abort temp cleanup, automatic cleanup (`delayMs + 30s`), and 30-minute stale OPFS sweep (`OPFS_STALE_MS`).
  - Keep filenames sanitized and capped at `MAX_FILENAME_LEN` (160 chars).
  - Maintain pure MIT clean-room license boundary: NEVER copy or vendor code from third-party repositories with incompatible or modified licenses.
  - NEVER commit local `.html` / SingleFile captures, `*.user.txt`, Telegram auth keys/cookies, private channel IDs or invite hashes (`t.me/+...`), personal phone numbers/handles, exported JSON backups, or hardcoded local paths (`C:\Users\...`).

## Git Commit & Attribution Rules
- NEVER modify `git config user.name` or `git config user.email`.
- NEVER invent unverified `@users.noreply.github.com` addresses.
- Append ONLY the git trailer(s) matching the tool/harness actually contributing to that commit (separated by a blank line at the end of the commit message).
- NEVER copy unrelated tools' trailers from the reference table into a commit unless they actually contributed or the user explicitly specifies them.

### Approved Trailer Reference (Use ONLY Applicable Identities)
- **Gemini Code Assist / Web Architecture & Code Collaboration**:
  Co-authored-by: gemini-code-assist[bot] <176961590+gemini-code-assist[bot]@users.noreply.github.com>
- **Gemini CLI**:
  Co-authored-by: gemini-cli[bot] <218312386+gemini-cli[bot]@users.noreply.github.com>
- **Antigravity (Google DeepMind)**:
  Co-authored-by: Antigravity (Google DeepMind) <noreply@google.com>
- **OpenCode (Meta Muse Ember 1.1)**:
  Co-authored-by: opencode-agent[bot] <219766164+opencode-agent[bot]@users.noreply.github.com>
  Co-authored-by: Meta Muse Ember 1.1 <noreply@meta.ai>
- **OpenCode (DeepSeek V4.1 Flash 1214)**:
  Co-authored-by: opencode-agent[bot] <219766164+opencode-agent[bot]@users.noreply.github.com>
  Co-authored-by: DeepSeek V4.1 Flash 1214 <noreply@deepseek.com>
- **OpenAI Codex (Local CLI / Connector)**:
  Co-authored-by: chatgpt-codex-connector[bot] <199175422+chatgpt-codex-connector[bot]@users.noreply.github.com>
