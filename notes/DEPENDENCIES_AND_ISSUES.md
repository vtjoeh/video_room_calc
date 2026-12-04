# External Dependencies & Common Issues

A short reference for runtime third-party dependencies and a quick
troubleshooting cheat sheet.

This file is a **lazy-loaded reference** — it is intentionally NOT in
the always-applied workspace rules. Open it on demand when adding a
new dependency or diagnosing a reported runtime issue.

---

## Third-party Dependencies

**There are no CDN dependencies.** Every third-party library is
vendored into `js/` and served from the same origin:

| File | Library | Loaded |
|------|---------|--------|
| `js/konva.min.js` | Konva.js | eager, `<script>` in `RoomCalculator.html` |
| `js/purify.min.js` | DOMPurify 3.0.6 | eager, `<script>` in `RoomCalculator.html` |
| `js/qrcode.js` | QR code generator | lazy, on QR code creation |

TypeScript 5.9.3 is pinned as a development-only npm dependency. It is not a
browser dependency. `npm ci` installs it, `npm run typecheck` checks the editor and service worker, and `npm run build` writes one classic script per TypeScript source
under `dist/build/js/`, inside the complete deployable site. `npm run build`
clears and assembles `dist/`; `scripts/prepare-deployment.py` copies only that
site tree when an immutable external deployment directory is needed. Vendored browser libraries remain
unchanged.

DOMPurify was previously pulled from
`cdnjs.cloudflare.com/ajax/libs/dompurify/3.0.6/purify.min.js`. It is
now local, so it works offline, is covered by the service worker
precache (`js/purify.min.js` is in `PRECACHE_ASSETS`), and cannot be
affected by a third-party CDN outage or compromise. Upgrading it means
replacing the file, not editing a URL.

The browser loads the vendored libraries and editor scripts directly.
[MODULE_MAP.md](MODULE_MAP.md) lists their order and responsibilities.
`loadScriptOnce()` in `src/js/util/browser.ts` compiles to `dist/build/js/util/browser.js` and loads optional modules on demand,
including QR codes, RoomOS dropdown overrides, DXF support, the Path Editor,
the Window Editor, and legacy item migration.

## Local persistence

`src/js/idbStorage.ts` exposes the IndexedDB store on `window.idbStore`.
The page loads the compiled script eagerly so the database can open
before `src/main.ts` hydrates undo and redo. The same store keeps floor
plan images and Custom Item library entries.

## PWA / Service Worker caching

`src/sw.ts` owns the **cache-first** service worker (checks `caches.match()`
before ever touching the network) that precaches `RoomCalculator.html`,
the eager and lazy browser scripts, and core assets. Its cache name is
`vrc-pwa-${CACHE_VERSION}`, where `CACHE_VERSION` is
`APP_VERSION + '-' + BUILD_VERSION` (the `-` suffix omitted when
`BUILD_VERSION` is empty), both read from `js/version.js` via
`importScripts()` in the compiled `dist/build/sw.js`. The root `sw.js` loader
keeps the service worker URL and scope stable. Precache requests bypass
the HTTP cache so a new service worker cannot copy a previous build's
scripts into its new cache.

**`js/version.js` is the single source of truth for the app version.**
It carries TWO constants: `APP_VERSION` (the user-visible version) and
`BUILD_VERSION` (a free-form build tag — bump it INSTEAD of
`APP_VERSION` for small pushes that shouldn't change the visible
version number; empty string = no build). Changing EITHER one forces
clients to update. `src/js/app/runtime.ts` reads `APP_VERSION`. Its `version` binding
(line 1) reads the version on the page side and logs
`[VRC] <version> build <build>` to the console at boot so you can
check which build a client is actually running; `sw.js` reads the same
file via `importScripts()`. Bumping either string in `js/version.js`
is therefore the ONLY step required to
get users off a stale cached build — no separate "remember to also
edit `sw.js`" step, because the browser's service-worker update check
does a byte-for-byte comparison of the SW's main script **plus every
file it pulls in via `importScripts()`**, so a changed `version.js`
alone is picked up as a new service worker on the next check (page
load, `registration.update()` call, or the browser's background
~24h check). During activation the worker copies any cached scripts at the
previous Path Editor, Window Editor, and DXF URLs into the new cache before
deleting the old `vrc-pwa-*` caches. A tab open during the TypeScript rollout
can still load those scripts offline. A reloaded tab uses the new build and
its compiled script URLs.

Before this fix (`CACHE_VERSION` was a hardcoded `'v1'` that no commit
ever bumped since PWA support was added), the browser had **no signal
that anything changed** on ordinary app deploys — editing
An editor script change alone doesn't touch `sw.js`'s bytes, so the SW update
check never fires, and the cache-first fetch handler serves the
original install-time copy of every precached file indefinitely. This
is also why `Ctrl+Shift+R` doesn't fix it: hard-reload bypasses the
*browser's* HTTP cache, but a page's requests are still intercepted by
its *active* service worker regardless of how the reload was
triggered, and a cache-first worker answers from its own cache without
ever asking the network.

**If you land a change and still see old behavior while testing**, the
version bump normally handles it, but the reliable manual fallback is
DevTools → Application → **Storage** → **Clear site data** (or,
narrower: Application → Service Workers → Unregister, then Application
→ Cache Storage → delete the `vrc-pwa-*` entry, then reload).

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Canvas not rendering | Check browser console for Konva errors |
| Images not loading | Verify paths in `assets/images/` |
| URL too long | Room has too many objects (>500), use JSON file instead |
| Workspace Designer export fails | Check `workspaceKey` mapping exists |
| App shows stale JS after a deploy | Bump `js/version.js`'s `APP_VERSION` (or just `BUILD_VERSION` to keep the visible version number). If it's already current, see "PWA / Service Worker caching" above for the manual cache-clear fallback |

## Webex storage proof of concept

`src/js/pocLoginCloud.ts` compiles to `dist/build/js/pocLoginCloud.js`. The
editor runs the integration behind `?testLogin=1` and loads the Webex SDK
when a session needs it. Without the flag or its saved setting, startup
requires no Webex SDK request.
