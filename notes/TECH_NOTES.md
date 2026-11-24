# Technical Notes & Refactor Targets

A running log of architectural debt, known workarounds, and refactor goals.
Future AI sessions and developers can use this to remember WHY
certain code looks the way it does and what the long-term direction is.

This file is **not** end-user documentation. It is engineering notes only.

For the catalogue of Konva.js footguns specific to this codebase
(selectors, `data_*` properties, Transformer behaviour, why
`stage.toJSON()` is not viable here, etc.), see `TECH_NOTES_KONVA.md`.
That file is lazy-loaded — open it on demand when touching Konva code.

---

## 1. setTimeout-based synchronization between roomObj and Konva

### Symptom

There are many `setTimeout(...)` calls scattered throughout `roomcalc.js`
that exist purely to delay an operation until "the canvas catches up".
Examples (non-exhaustive):

- `setTimeout(() => { canvasToJson(); }, 1000)` at the end of
  `getQueryString()` to let initial drawing complete before reading state.
- The undo flow zooms out before applying an undo (rather than just
  applying it in place), to avoid items disappearing when zoomed in.

### Root cause

`roomObj` (the in-memory state) and the Konva node graph (the canvas
representation) are two separate sources of truth that have drifted apart
in subtle ways:

- Mutations sometimes happen on Konva nodes first, sometimes on `roomObj`
  first. `canvasToJson()` is the reconciler.
- `drawRoom(true)` rebuilds the entire Konva graph from `roomObj`. This is
  the heavy hammer used after most state changes.
- Konva's auto-draw (since v8 — we ship v9.3.12 with
  `Konva.autoDrawEnabled = true`) means any mutation queues a redraw on
  the next `requestAnimationFrame` automatically. So changes are not
  visible synchronously. Code that reads pixel positions immediately
  after a mutation gets stale data — the same problem an explicit
  `batchDraw()` would have, just one we no longer trigger by hand.
  See `TECH_NOTES_KONVA.md` trap #12 for the auto-draw convention.
- Active room "zoom" mode (`isActiveRoomPart`) maintains a *transformed*
  view of the canvas; reapplying state while in this mode triggers
  ordering bugs because nodes are deleted before their replacements exist.

### Long-term direction (Phase 4 + 5)

1. **Single source of truth.** `roomObj` is canonical; Konva nodes are
   derived. Every user action mutates `roomObj` first, then a single
   `requestRedraw()` call reconciles Konva to match.
2. **Centralize redraws.** Replace ad-hoc `setTimeout(..., n)` calls
   with a debounced `requestRedraw()` queue that runs once per
   animation frame. Konva v8+ already auto-batches per-mutation, so
   the goal here is to schedule deterministic *post-redraw* hooks
   (e.g. "after the next frame, run canvasToJson"), not to add explicit
   `batchDraw()` calls. (The old `layer.batchDraw()` calls were removed
   in May 2026 — see `TECH_NOTES_KONVA.md` trap #12.)
3. **Delta-based undo / redo (Phase 5).** Instead of snapshotting the
   entire `roomObj`, undo / redo records the *change*: which item, which
   field, before / after value. Applying an undo mutates the specific
   Konva nodes that changed instead of rebuilding the world. This:
   - Removes the need to zoom out before undo.
   - Makes undo / redo near-instant even on large rooms.
   - Reduces memory pressure (currently each snapshot is a full
     `structuredClone(roomObj)`).
4. **Audit and remove every `setTimeout(..., n)` that exists for sync
   reasons.** They are guesses, not guarantees. Replace each with either:
   - A `requestRedraw()` call followed by a microtask, OR
   - A direct, deterministic call after a sync `layer.draw()` (the
     auto-draw runs on the next rAF, so it doesn't help here — only a
     sync `draw()` updates pixels in the same tick).

### Constraint

The user (and end users) must NOT see any UX change from this work. A bug
fix is the only justification for a behavior change.

---

## 2. Single-file architecture

### Current state

`roomcalc.js` is one ~36,000-line file containing every concern:
state, rendering, input handling, URL encoding, file I/O, exporters,
importers, layer system, etc.

### Direction (Phases 2 + 3)

Split into focused modules under `js/` using a `window.VRC` namespace
(no build step required). Suggested order:

1. Pure data: `js/items/workspaceKey.js`
2. Self-contained leaves: `js/util/uuid.js`, `js/util/geometry.js`,
   `js/util/units.js`
3. Saved-data migrations: one module per migration under
   `js/migrations/`, exposed through `window.VRC.migrations`.
4. State + I/O: `js/state/layers.js`, `js/state/url.js`,
   `js/io/dxfExport.js`, `js/io/workspaceExport.js`,
   `js/io/workspaceImport.js`, `js/io/xconfig.js`
5. Rendering: `js/render/itemRender.js`, `js/render/wallBuilder.js`
6. Glue: a slim `js/main.js` that wires everything together.

### Status (May 2026)

Shipped to `next`:

- `js/constants.js` — global constants + `window.VRC` namespace bootstrap
- `js/items/workspaceKey.js` — Workspace Designer device map (~270 lines)
- `js/util/units.js` — `convertToUnit`, `convertToMeters`, `convertMetersFeet`

(`js/util/uuid.js` / `createUuid()` were reverted at some point after this
snapshot — the codebase-wide convention is `crypto.randomUUID()` called
directly. See the "Latent bug fixed in passing" note in
`notes/MULTI_ROOM_FLOOR_PLAN.md`.)

Net ~244 lines came out of `roomcalc.js`. Pattern (IIFE + `window.VRC.<ns>`,
plus a thin alias block at the top of `roomcalc.js`) is documented in
those files and proven to work across classic `<script>` tags without
the top-level `const` collision that bit the first `workspaceKey`
attempt.

**Paused after `util/units.js`.** The remaining Phase 2 leaves
(`js/util/geometry.js` for `round` / `getDistanceA` /
the `pointAtDistanceFromP2TowardP1` cluster / `polylineSelfIntersects`,
and a possible `js/data/devices.js` for the ~1,300-line device-spec
arrays) are **deferred** because they don't unblock the next planned
feature (Groups). Refactor without a forcing function tends to
over-design; better to let Groups pull on selection / iteration / undo
and refactor *those* areas in the same change. Resume Phase 2 leaf
work opportunistically — when a future feature happens to need it, or
between features.

### Current extraction status (November 2026)

The refactor branch has resumed with a behavior-preserving Workspace
Designer import extraction. `js/io/workspaceDesignerImport.js` owns WD
document mapping and returns a staged room result. `importWorkspaceDesignerFile()`
in `js/roomcalc.js` retains live state changes, UI updates, unit restoration,
and redraw. `notes/MODULE_MAP.md` is the current inventory and must be updated
with each extraction, along with `CLAUDE.md`, the affected feature note, script
loading, and service worker precache references.

### Convention

```javascript
window.VRC = window.VRC || {};
window.VRC.<module> = (function () {
    function publicFn() { /* ... */ }
    function privateFn() { /* ... */ }
    return { publicFn };
})();
```

Inside `roomcalc.js` (or its successor), bring locals back via aliasing so
the rest of the body barely changes:

```javascript
const layers = VRC.layers;
```

This keeps the diff per extraction small and reviewable.

---

## 3. Lazy loading

### Current

`qrcode.js` and `drpDownOverride.js` are lazy-loaded via
`setExternalScripts()` in `roomcalc.js`. Other large optional code
(`dxfWriter.js`, `dxfBlockLibrary.js`, `templates.js`) is eager-loaded
even though most users never use those features.

### Direction (Phase 1)

Lazy-load:
- `dxfWriter.js` + `dxfBlockLibrary.js` → only when the user clicks
  Export DXF.
- `templates.js` → only when the new-room dialog opens.

Use the improved `loadScriptOnce()` helper (added in Phase 0) which has
double-load protection and error handling.

### Update (May 2026): templates.js lazy-load reverted

The `templates.js` lazy-load was reverted in May 2026. It now ships in
the eager `<script>` block of `RoomCalculator.html` (just before
`roomcalc.js`), and `ensureTemplatesPopulated()` runs synchronously
from the top of `onLoad()`. Rationale: the New Room dialog opens on
every fresh page load with no `?x=` URL params, and opening it with
blurred placeholder tiles that wait for a separate script fetch felt
visibly slow. The file is ~10 KB of pure data so the eager-load cost
is negligible. PNG thumbnails under `assets/images/templates/`
still load with their natural network delay — that part remains "lazy"
in the user-visible sense.

---

## 4. Future feature impact on the refactor

These features are NOT to be built yet, but the refactor should make them
feasible without another big rewrite:

### Group functionality (PowerPoint-style)

**Status: shipped (May 2026) — MVP, URL encoding, copy/paste, and
Workspace Designer round-trip are all live.**

Items keep their individual Konva parent groups; a separate light-blue
bounding-box rect (`data_deviceid='group'`, opacity 0 → 0.2 on select)
lives in `groupGroupRects`. Members carry `data_groupId` on both the
Konva node and the roomObj item (matches the `data_layerId` convention).

End-user details (selection, drag, Details panel, group-rect props)
live in **VRC Group System** in `CLAUDE.md`. URL spec lives in
**Group URL Encoding** in `CLAUDE.md`. The persistence invariants below
are the load-bearing rules to keep in mind for future changes.

#### Persistence invariants

- `allNodeShapeGroups` does NOT include `groupGroupRects`. Every node
  walk that emits items must guard with
  `if (node.data_deviceid === 'group') return;`.
- `groupMembers` is **derived** from items whose `data_groupId`
  matches the groupid — never serialize as-is.
- Group `x`/`y`/`width`/`height`/`data_zPosition`/`rotation` ARE
  serialized in URL (in the `H{n}` block) and JSON. They must be
  encoded explicitly, not derived at load time — because item images
  load asynchronously and any synchronous bounds recompute would see
  zero members. `updateGroupBounds()` is only a defensive fallback
  for malformed inputs (guarded by `if (!g.width || !g.height)`).
- `ungroupItems(groupId, true)` = ungroup (keep items).
  `ungroupItems(groupId, false)` = hard delete.

### Improved zoom (native Konva pan + zoom)

- Replace `zoomInOut()` math with `stage.scale({x: z, y: z})` plus
  `stage.position()` for pan.
- Wheel + pinch handlers compute zoom around the pointer.
- Every coordinate conversion (mouse → world, world → label position,
  etc.) must go through a single helper that knows the current scale and
  pan offset.

Refactor implication: hunt down and centralize all `pxOffset`-based math
during Phase 3 so the zoom rewrite touches one place, not 200.

### Performance for large rooms

- Profile first.
- Likely wins: Konva `node.cache()` on static items, fewer Konva layers,
  throttled label updates, spatial index for hit testing, virtualized
  rendering of off-screen items.
- The delta-based undo / redo from item 1 above is also a perf win.

---

## 5. Logging conventions (for future modules)

- `console.error(...)` for actual bugs and unexpected failures.
- `console.warn(...)` for recoverable problems users may want to know about.
- `console.info(...)` for high-level lifecycle events (load, save, import,
  export).
- `console.debug(...)` for detail useful only when investigating an issue.
- Never log secrets, raw session IDs, or full unsanitized user input.

---

## 6. Things deliberately left as-is

These are NOT bugs and should not be "fixed":

- The IDs `'theCanvas'` and `'theId'` on the Konva stage are placeholders
  but harmless. Leave them.
- `layerBackgroundImageFloor` is a `Konva.Group` despite its name. The
  comment block above the declaration explains the history. Renaming it
  would touch many call sites for no functional gain. Defer until the
  rendering module is extracted (Phase 3).

---

## 7. Image caches & temp-stage hygiene (July 2026 refactor)

Konva registers every `new Konva.Stage(...)` in the global
`Konva.stages` array and only `stage.destroy()` removes it (verified
against the shipped konva.min.js 9.3.12 and the official
Avoid_Memory_Leaks guidance). Two temp-stage builders used to leak one
hidden stage per call; both now route through a cached builder that
destroys its stage after `toDataURL()`:

- `getCachedImage(src, onReady)` — per-URL `HTMLImageElement` cache.
  Every device art consumer (item inserts, default doors, wallWindow
  fill pattern, un-highlight restore) shares one decoded element per
  source. Callbacks always fire async (microtask when already loaded)
  so caller ordering matches the old per-item `onload` timing.
  `preLoadTopImages()` seeds this cache at boot.
- `getHighlightImageDataUrl(deviceId, onReady)` — per-device cache of
  the orange small-item highlight composite. Builds the temp stage at
  most once per device per session, then `tempStage.destroy()` +
  container removal.

Rules for future temp stages: always `stage.destroy()` when done
(removing the container div is NOT enough), and destroy any
`Konva.Tween` after use (none in the codebase today).

---

## 8. Wall Builder snap-to-wall

`findWallBuilderSnap(px, py)` finds the nearest wall to snap a new wall's
start/end onto, in canvas-pixel space (`convertMouseToCanvasPixel`). It is
called from the `wallBuilderRect` pointerdown (start point) and pointermove
(live end point), gated by the `snapToWallCheckBox` toggle (`snapToWallEnabled`,
persisted to localStorage, default ON).

Two snap modes per candidate, ends win over centerline:

- **end**: within 0.18 m of a wall centerline endpoint -> snap to that endpoint.
- **line**: within 0.10 m of the centerline (interior, `0.02 < t < 0.98`) ->
  snap to the projected point.

Holding **Shift** makes `findWallBuilderSnap` return `null` immediately
(`!snapToWallEnabled || isShiftKeyDown`), so snap never fires and the existing
Shift axis-lock (`isShiftKeyDown && !snapped` in the pointermove handler) always
takes full precedence — the wall stays strictly horizontal or vertical.

Candidates come from two sources:

- **Interior walls**: `groupTables` children whose `data_deviceid` starts with
  `wall` (excluding the `wallChairs` family). Centerline endpoints are derived
  from `findFourCornersOfNode`. The most recently drawn wall
  (`lastInsertedWallId`, set in `insertWallBasedOnPixelXY`, cleared in
  `wallBuilderRestart`) is excluded so a chain does not snap back onto the
  segment it is extending from.
- **Outer walls**: `getOuterWallSnapSegments()` synthesises four virtual wall
  centrelines directly from the room footprint (`pxOffset/pyOffset`, `scale`,
  `activeRoomWidth/activeRoomLength`, and the `0.115 m` default wall thickness).
  Computing from geometry rather than from the drawn nodes means snapping works
  identically whether **Remove Default Walls** is on (single grey `outsideWall`
  stroke) or off (four `defaultOutsideWall*` rects). The function returns `[]`
  in MultiRoom overview or if `#outsideWall` is absent.

  Each of the four centrelines spans the FULL outer perimeter, so the four
  corners yield **8 distinct end snap points** (two per corner, one per wall):
  e.g. at the top-left outer corner the videowall end sits at offset
  `(0, +half_thickness)` and the left-wall end at `(+half_thickness, 0)`. Offset
  is half the wall thickness (`0.115/2 = 0.0575 m`), i.e. each wall's true
  centreline; the bottom-right corner mirrors this with negative offsets. The
  outline corners extend left/right walls to overlap the video/back walls.

Highlight (`showWallBuilderSnapHighlight`): a solid baby-blue (`#89CFF0`)
`wallSnapRect` square marks the snap point. The `wallSnapOutline` polygon
highlights the whole wall for `line` snaps and for ALL outer-wall snaps. Outer
walls always highlight the full wall because their ends overlap at room corners,
making end-only markers ambiguous. Both helper nodes live in `layerSelectionBox`,
which shares the canvas-pixel coordinate space.
