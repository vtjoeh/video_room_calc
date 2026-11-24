@AGENTS.md

# Video Room Calculator - Developer Reference

The shared rules for every AI tool are in `AGENTS.md`, loaded above. This
file is the full developer reference behind them.

## Overview

The **Video Room Calculator** is a web-based tool for designing Cisco video collaboration room layouts. It provides a 2D canvas for placing equipment (cameras, microphones, displays, tables, chairs) and integrates with Cisco's Workspace Designer for 3D visualization.

**Author:** Joe Hughes (Cisco)
**Version:** v0.1.631
**License:** MIT NON-AI

---

## Project Structure

```
video_room_calculator/
├── RoomCalculator.html      # Main entry point
├── style.css                # Styles with CSS custom properties
├── AGENTS.md                # Shared rules for every AI tool (Claude loads it via @AGENTS.md)
├── CLAUDE.md                # This developer reference
├── README.md                # Project description, links to RELEASE_NOTES.md / FAQ.md / collabexperience.com, license/attribution
├── FAQ.md                   # Frequently asked questions
├── LICENSE                  # MIT NON-AI license
├── notes/                          # Lazy-loaded references (not in CLAUDE.md context)
│   ├── GIT_WORKFLOW.md             # Branching, tagging, day-to-day cheatsheet
│   ├── FLOORPLAN_TO_VRC.md         # Floor plan image/PDF to .vrc.json workflow (shared by the Claude and Codex skills)
│   ├── TECH_NOTES.md               # Engineering notes & refactor targets
│   ├── MODULE_MAP.md                # Current module ownership, load order, and extraction status
│   ├── TECH_NOTES_KONVA.md         # Konva.js footguns specific to this codebase
│   ├── KONVA.md                    # Konva.js API/CSS cheat sheet (companion to footgun file)
│   ├── URL_ENCODING.md             # `?x=…` shareable-link format (items / layers / groups)
│   ├── WORKSPACE_DESIGNER.md       # Cisco WD JSON round-trip (incl. Group block)
│   ├── XCONFIG.md                  # Cisco xConfiguration .txt import + export
│   ├── DXF_EXPORT.md               # AutoCAD R12 DXF export (layers, blocks, internals)
│   ├── UI_LAYOUT.md                # HTML structure + CSS organization quick map
│   ├── TEMPLATES.md                # Templates system blurb
│   ├── KEYBOARD_SHORTCUTS.md       # Canonical keyboard shortcut list
│   └── DEPENDENCIES_AND_ISSUES.md  # Vendored third-party deps + common issues cheat sheet
├── js/
│   ├── version.js           # APP_VERSION + BUILD_VERSION single source of truth (loaded first; also read by sw.js via importScripts — bumping EITHER forces the PWA cache refresh; bump BUILD_VERSION alone for small pushes that keep the visible version)
│   ├── konva.min.js         # Canvas rendering library (third party, minified)
│   ├── constants.js         # Global constants + window.VRC namespace bootstrap (loaded first)
│   ├── items/              # Design object catalog, definitions, menu settings, and images
│   │   ├── workspaceKey.js  # Workspace Designer object map (Phase 2 extract; window.VRC.workspaceKey)
│   │   └── certifiedDisplays.js # Certified-display catalogue (window.VRC.certifiedDisplays; APPEND-ONLY — see "Certified Display item" below)
│   ├── util/
│   │   └── units.js         # convertToUnit / convertToMeters / convertMetersFeet (Phase 2 extract; window.VRC.util)
│   ├── migrations/
│   │   ├── ceilingKitMounts.js # Legacy ceiling-kit mount normalization (window.VRC.migrations)
│   │   └── legacyItemsShape.js # Legacy bucketed items migration (lazy-loaded)
│   ├── undoApply.js         # VRC.undoApply diff helpers for incremental undo/redo restore (Konva-free; see "Incremental undo/redo restore" below)
│   ├── idbStorage.js        # IndexedDB wrapper (undo/redo + bg image library + VRC Custom Item Library)
│   ├── io/
│   │   ├── workspaceDesignerImport.js # WD document to staged VRC room conversion (window.VRC.io.workspaceDesignerImport)
│   │   ├── shareableUrlValues.js # ?x= point, room-part wall, RGB, and custom-window value codecs (window.VRC.io.shareableUrlValues)
│   │   ├── shareableUrl.js # ?x= token parser, room header, item, room surface, and L/H/J block encoders (window.VRC.io.shareableUrl)
│   │   ├── shareableUrlState.js # ?x= room and per-item mapping plus Group and Custom Item membership reconciliation (window.VRC.io.shareableUrlState)
│   │   ├── workspaceDesignerRoomMetadata.js # VRC-only WD room metadata serialization
│   │   └── workspaceDesignerExport.js # WD text, display, table, furniture, and wall object encoding (window.VRC.io.workspaceDesignerExport)
│   ├── state/
│   │   ├── customWindowWalls.js # Custom Window Wall segment geometry and export pruning (window.VRC.state.customWindowWalls)
│   │   ├── customItemLibrary.js # Custom Item record naming, geometry and room-to-meter serialization
│   │   ├── roomItems.js # Flat roomObj.items category reads, bucketing and deduplication
│   │   └── layers.js # VRC layer defaults, lookups, visibility decisions, and URL numbering
│   ├── render/
│   │   ├── customItemThumbnail.js # Konva thumbnail rendering for Custom Item library records
│   │   └── customItemMenu.js # Named record filtering, newest-first ordering, and library menu population
│   ├── roomcalc.js          # App entry and remaining application logic (~33,000 lines; modular refactor in progress)
│   ├── templates.js         # Pre-built room templates             (eager-loaded so the New Room dialog opens with tiles populated)
│   ├── qrcode.js            # QR code generation                   (lazy-loaded — first QR render)
│   ├── drpDownOverride.js   # Dropdown UI for RoomOS               (lazy-loaded — RoomOS only)
│   ├── dxfWriter.js         # DXF (CAD) writer                     (lazy-loaded — first DXF export)
│   └── dxfBlockLibrary.js   # DXF symbol block library             (lazy-loaded — first DXF export)
├── scripts/                 # Optional helper tools, never deployed (prepare-deployment.py)
├── data/                    # Device specifications
│   ├── README.md            # Documentation for data files
│   ├── videoDevices.json    # Video device specs
│   ├── cameras.json         # Camera specs
│   └── microphones.json     # Microphone & navigator specs
├── assets/
│   ├── images/              # 173 device/furniture images
│   │   └── templates/       # Template preview images
│   ├── Inter-VariableFont.ttf
│   ├── MomentumFontIcon.woff2
│   ├── momentum-icons.css
│   └── favicon.ico
```

The current module inventory, loading order, and planned extraction status
live in [notes/MODULE_MAP.md](notes/MODULE_MAP.md). Update it whenever logic
moves out of `roomcalc.js`.

There is no build step. Open `RoomCalculator.html` directly in a browser.

The eager-loaded `<script>` order is `version.js` → `konva.min.js` →
`constants.js` → object catalog and definitions under `items/` → `items/workspaceKey.js` → `items/certifiedDisplays.js` →
`items/menuItemsAndMessages.js` → `io/workspaceDesignerImport.js` →
`io/shareableUrlValues.js` → `io/shareableUrl.js` → `io/shareableUrlState.js` →
`io/workspaceDesignerRoomMetadata.js` →
`io/workspaceDesignerExport.js` → `state/customItemLibrary.js` →
`state/roomItems.js` → `state/layers.js` → `state/customWindowWalls.js` →
`io/workspaceDesignerExportChildren.js` → `render/customItemThumbnail.js` →
`render/customItemMenu.js` → `util/units.js` →
`migrations/ceilingKitMounts.js` → `undoApply.js` → `idbStorage.js` →
`templates.js` → `roomcalc.js`. The full current list is in
`notes/MODULE_MAP.md`. `version.js` is the
single source of truth for `APP_VERSION` (also read by `sw.js` via
`importScripts()` — see "PWA / Service Worker caching" in
`notes/DEPENDENCIES_AND_ISSUES.md`); it carries no `VRC` surface and
loads first because everything else may want it. Every other module
before `roomcalc.js` attaches to the shared `window.VRC` namespace
(per the convention in `notes/TECH_NOTES.md`); `roomcalc.js` then aliases
the public names back into local `const` bindings near the top of the
file so existing call sites stay unchanged. See the Phase 2 header
comment in `roomcalc.js` and the IIFE pattern note in
`js/items/workspaceKey.js`. `templates.js` is plain data (`const templates
= [...]`) and carries no `VRC` surface — it is eager-loaded so the New
Room dialog can render its tiles synchronously the first time it opens.

The lazy-loaded scripts (`qrcode.js`, `drpDownOverride.js`,
`dxfWriter.js`, `dxfBlockLibrary.js`, `migrations/legacyItemsShape.js`) are
pulled in on demand by `loadScriptOnce()` and are *not* listed in
`RoomCalculator.html`.

`notes/TECH_NOTES.md` documents the long-term refactor direction. Read it
before doing structural changes. `notes/GIT_WORKFLOW.md` describes the
`main` / `next` branching model.

---

## Technology Stack

| Technology | Purpose |
|------------|---------|
| **Vanilla JavaScript** | Core application logic |
| **Konva.js** | HTML5 Canvas rendering, drag-and-drop, transformations |
| **DOMPurify** | HTML/SVG sanitization (vendored at `js/purify.min.js`, not a CDN) |
| **CSS3** | Styling, responsive design, animations |
| **SVG** | Some icons and graphics |

---

## Architecture

### Core Data Structure: `roomObj`

The entire room state is stored in a single object (`roomObj`) defined near the top of `js/roomcalc.js`:

```javascript
roomObj = {
  roomId: "uuid",           // Unique room identifier
  name: "Room Name",        // Display name
  version: "v0.1.631",      // App version
  unit: "feet",             // "feet" or "meters"
  room: {
    roomWidth: 26,          // In current unit
    roomLength: 20,
    roomHeight: ""          // Optional
  },
  software: "",             // "webex", "mtr", "zoomRooms" or "google"
  authorVersion: "",        // User-defined version
  items: [                  // FLAT array. Each item's category is derived
                            // dynamically from
                            // allDeviceTypes[item.data_deviceid].parentGroup
                            // (e.g. 'videoDevices' / 'chairs' / 'tables' / ...) —
                            // there is NO bucket-by-category map here.
                            // Insertion order is preserved; no sorting at write
                            // time. Legacy `.vrc.json` files that carry the
                            // older `items: { videoDevices: [...], ... }` shape
                            // are auto-migrated on read via
                            // `js/migrations/legacyItemsShape.js` (see "Legacy
                            // items shape migration" below).
    { data_deviceid: "roomBarPro", id: "uuid", x: 1.2, y: 3.4, /* ... */ },
    { data_deviceid: "tblRect",    id: "uuid", x: 2.5, y: 4.5, /* ... */ }
    // ...
  ],
  workspace: {
    removeDefaultWalls: false,
    addCeiling: false
  },
  roomSurfaces: {           // Wall configurations
    leftwall: { type: 'regular', acousticTreatment: true },
    videowall: { type: 'regular', acousticTreatment: false },
    rightwall: { type: 'regular', acousticTreatment: false },
    backwall: { type: 'regular', acousticTreatment: false }
  },
  overlaysVisible: {           // visibility of the 5 coverage/visualization overlays + gridlines
    cameraCoverage: true,      // (NOT related to roomObj.layers / VRC Layers — historical misnomer was `layersVisible`)
    displayDistanceCoverage: true,
    microphoneCoverage: true,
    speakerCoverage: true,
    gridLines: true,
    overlayLabels: false
  },
  layers: [                   // VRC Layer system for organizing items (distinct from Konva layers)
    { name: 'Default',  visible: true, locked: false, layerid: '0' },   // reserved - cannot be deleted
    { name: 'Ceiling',  visible: true, locked: false, layerid: '1' },   // reserved - cannot be deleted
    { name: 'Furniture', visible: true, locked: false, layerid: 'uuid' } // custom layers use crypto.randomUUID()
  ],
  // items carry an optional data_layerId = layerid string; omitted for Default layer ('0')
  groups: [                   // VRC Group system (PowerPoint-style grouping)
    {
      groupid: "uuid",
      name: "Group 1",
      data_layerId: "0",      // VRC layer shared by all members (matches item.data_layerId convention)
      x: 1.5,                 // bounding rect top-left, in current unit
      y: 3.84,
      width: 2.5,
      height: 3.5,
      rotation: 0,
      data_zPosition: 0,      // lowest z-position of members
      groupMembers: ["item-uuid-1", "item-uuid-2"]
    }
  ]
  // items carry an optional data_groupId = groupid string; omitted if not in a group
}
```

### Legacy items shape migration

Pre–May 2026 `roomObj.items` was an object-of-arrays keyed by
`parentGroup`:

```javascript
items: { videoDevices: [], chairs: [], tables: [], stageFloors: [],
         boxes: [], displays: [], speakers: [], microphones: [],
         touchPanels: [] }
```

That bucket structure was a cache — `allDeviceTypes[item.data_deviceid].parentGroup`
is the actual source of truth for an item's category. The current
shape is a flat array; the buckets are removed entirely.

Backward compatibility is transparent. Three load paths can encounter
the legacy shape:

| Load path | Where | Behaviour |
|-----------|-------|-----------|
| `.vrc.json` file import | `importJson()` in `js/roomcalc.js` | Inline shape check; if legacy, lazy-loads `js/migrations/legacyItemsShape.js` via `loadScriptOnce(VRC.constants.SCRIPT_MIGRATE_LEGACY_ITEMS)`, runs the migration, then continues the import. |
| IndexedDB undo/redo hydration | Boot IIFE in `js/roomcalc.js` (after `idbReady.then(...)`) | Walks `undoArray` + `redoArray`; if any entry has the legacy shape, lazy-loads the helper and runs `window.VRC.migrations.migrateLegacyItemsShape(entry)` across both arrays before `onLoad()`. |
| Shareable URL parser and item encoder | `VRC.io.shareableUrl.parseTokens()` / `encodeItem()` and `VRC.io.shareableUrlState.applyItemToken()` | Parses and encodes compact token records, then maps decoded records into the flat array; no migration needed. |

`js/migrations/legacyItemsShape.js` exposes a single function
`window.VRC.migrations.migrateLegacyItemsShape(obj)`:

- No-op if `obj.items` is already an array.
- Otherwise flattens the bucket map into a single array (insertion
  order across buckets is preserved by iterating `for..in` in
  declaration order).
- Logs `[VRC] Migrating legacy items shape …` once per session via a
  module-local sentinel.

`js/state/roomItems.js` owns the flat item helpers. Each method receives
the room and device catalogue explicitly:

- `VRC.state.roomItems.getItemsByParentGroup('videoDevices', roomObj, allDeviceTypes)` — filter (O(n)).
- `VRC.state.roomItems.firstItemOfParentGroup('videoDevices', roomObj, allDeviceTypes)` — first match (O(n) until hit).
- `VRC.state.roomItems.bucketItemsByParentGroup(roomObj, allDeviceTypes)` — one O(n) pass returning the category buckets used by WD, xConfig, and other exporters.
- `VRC.state.roomItems.dedupe(roomObj)` — removes later duplicate IDs and preserves the first item.

**Performance rules (locked in by the flatten refactor):**

1. **Multi-category reads MUST bucket once.** Any function that
   reads 2+ parentGroups calls `VRC.state.roomItems.bucketItemsByParentGroup()` once at
   the top — O(n) total — rather than calling
   `VRC.state.roomItems.getItemsByParentGroup()` N times (which would be O(N×n)).
2. **`updateRoomObjFromTrNode()` push branch MUST NOT linear-scan.**
   The function uses `roomObjItemsMap.get(node.id())` at the top; if
   the map says "not found", it just pushes to `roomObj.items` and
   registers the new entry in the map — no `findIndex` scan.
3. **Single-item lookups MUST use `roomObjItemsMap.get(id)`** — O(1)
   instead of an O(n) array scan. (The four legacy
   `toggle*SingleItem` functions that motivated this rule were removed
   in July 2026 as dead code — the Reach coverage menus are the live
   per-item toggle surface.)

The canvas uses multiple Konva layers for rendering (defined near the top of `js/roomcalc.js`):

| Layer | Purpose |
|-------|---------|
| `stage` | Main Konva stage container |
| `layerGrid` | Grid lines and room outline (true `Konva.Layer`) |
| `layerBackgroundImageFloor` | Floor plan background images (actually a `Konva.Group` despite the name — see [notes/TECH_NOTES.md](notes/TECH_NOTES.md) §6) |
| `layerTransform` | All draggable objects (true `Konva.Layer`) |
| `layerSelectionBox` | Selection rectangle (true `Konva.Layer`) |

The next five live inside `layerTransform` as `Konva.Group`s, not as their own `Konva.Layer`s. They are toggled via `roomObj.overlaysVisible` (see `overlaysVisible` in the `roomObj` shape above). Each variable name, the Konva `name:` attribute, and the matching key in `overlaysVisible` are all the same string — the dynamic dispatch in `applyAllLayerStates` relies on it.

| Konva.Group (variable / `name:` / `overlaysVisible` key) | Purpose |
|----------------------------------------------------------|---------|
| `cameraCoverage` | Camera FOV visualization |
| `microphoneCoverage` | Microphone coverage visualization |
| `speakerCoverage` | Speaker coverage visualization |
| `displayDistanceCoverage` | Display viewing-distance lines |
| `overlayLabels` | Item label tooltips |

### Groups (within layerTransform)

| Group | Purpose |
|-------|---------|
| `groupVideoDevices` | Cameras, Room Bars, Boards |
| `groupMicrophones` | Table/Ceiling mics |
| `groupChairs` | Chairs and seating |
| `groupTables` | Tables and surfaces |
| `groupDisplays` | Screens and monitors |
| `groupStageFloors` | Stage/floor elements |

---

## Critical Data Flow: Item Updates

**IMPORTANT:** When adding new `data_*` attributes to items, you must update THREE places:

### Flow: Item Update → Konva Node → roomObj

1. **User clicks Update** → `updateItem()` reads form values
2. **Node rebuilt** → `insertShapeItem()` or `insertTable()` creates Konva node
3. **Custom data added** → `data_*` attributes set on the Konva node object
4. **Sync to roomObj** → `canvasToJson()` reads `data_*` from nodes and writes to `roomObj.items`

### Adding a new data_* attribute requires changes in:

| Location | Function | Purpose |
|----------|----------|---------|
| `insertShapeItem()` | `imageItem.data_xxx = attrs.data_xxx` | Set on Konva node for non-table items |
| `insertTable()` | `tblWallFlr.data_xxx = attrs.data_xxx` | Set on Konva node for tables/walls |
| `canvasToJson()` → `updateRoomObjFromTrNode()` | `itemAttr.data_xxx = node.data_xxx`, then `roomObj.items.push(itemAttr)` (new item) or patch on the existing `roomObjItemsMap.get(id)` entry | Read from node, write to the flat `roomObj.items` array. The legacy nested `getNodesJson()` was removed in May 2026 when `roomObj.items` was flattened — see the short pointer comment in `canvasToJson()`. |
| `copyToCanvasClipBoard()` | `newAttr.data_xxx = node.data_xxx` | Preserve during copy/paste |

### Why this matters:
- Konva only supports standard attributes (x, y, width, rotation, etc.)
- Custom `data_*` attributes are stored directly on the node object
- `canvasToJson()` calls `updateRoomObjFromTrNode()`, which syncs the current `tr.nodes()` selection back to `roomObj.items` (the source of truth). For brand-new items (e.g. just pasted), this is the *only* writer that creates the `roomObj.items[]` entry, so the field MUST be added to its `itemAttr` builder. Mirror it on both code paths inside that function: the `roomObjItemsMap.get(...)`-hit branch (existing item — patch on the existing entry) AND the `else` branch (new item — push a fresh `itemAttr`).
- If you skip any step, the attribute will appear to save but then disappear when clicking another item, OR — more subtly — round-trip correctly for items created in-place but vanish for items created via paste/duplicate (the bug pattern that broke group URL persistence on copy/paste in May 2026).

Recent example: `data_fontSize` (wdText / vrcText text items) follows the same four-place rule — wired into `insertTable()`, the defensive mirror in `insertShapeItem()` → `updateNodeAttributes()`, the push + map-hit branches in `updateRoomObjFromTrNode()`, and `copyToCanvasClipBoard()`. The Details-panel form input is read in `updateItem()` under the `isTextItem(item.data_deviceid)` branch (single helper that returns `true` for both `wdText` and `vrcText` — see "VRC-only text item (vrcText)" below).

---

## Configurable Fill & Opacity (configurableColor / wdOpacity)

Items whose device definition carries `configurableColor: true` and / or
`wdOpacity: true` can have their canvas fill and opacity overridden
per-item via the compact `#fillDiv` row in the Details panel.

Current participants:

| Item | configurableColor | wdOpacity | Device default fill | Device default opacity |
|------|-------------------|-----------|---------------------|------------------------|
| `box`         | ✓ | ✓ | `#FFFFFF99` | 1 |
| `carpet`      | ✓ | ✓ | `#FFFFFF99` | 1 |
| `stageFloor`  | ✓ | ✓ | `#FFFFFF99` | 1 |
| `wallStd`     | ✓ | ✓ | `gray`      | 0.8 |
| `columnRect`  | ✓ | ✓ | `gray`      | 0.8 |
| `cylinder`    | ✓ | ✓ | `grey`      | 0.4 (device-def `opacity`) |
| `cone`        | ✓ | ✓ | `grey`      | 0.4 (device-def `opacity`) |
| `sphere`      | ✓ | — | radial gradient (`white → grey → grey`) | 0.8 |
| `pathShape`   | ✓ | ✓ | `#D3D3D3` (with `data_labelField` JSON `"color"` / `"opacity"` as a secondary fallback — see "pathShape precedence" below) | device-def `opacity` (currently `1 / scale`-driven local default ≈ `0.8` after the `wdOpacity` adjustment chain) |
| `wdText`      | ✓ | — | (canvas: blue tag `#588ce5ff` with white text — not affected by the picker; WD-export `color` defaults to `"black"` and IS driven by the picker) | n/a |
| `vrcText`     | ✓ | ✓ | (canvas: white tag with `opacity: 0.1` — not affected by the picker; the picker drives the inner text fill / opacity, same as wdText) | n/a |
| `ceilingGrid` | ✓ | ✓ | grid line stroke `black` (`data_fill` overrides the stroke colour; an explicit black pick is treated as "no colour" on WD export → WD renders the default grey) | 1 |

Each Konva-rendering branch reads `attrs.data_fill || <device-default>`
for fill and `(attrs.data_opacity == null ? <device-default> :
Number(attrs.data_opacity))` for opacity. The device defaults are the
historical hardcoded values, so when the user clicks Reset (which
triggers a rebuild with `data_fill` / `data_opacity` deleted), the item
falls back to exactly what it looked like before configurable color
existed.

### Concept

- `configurableColor: true` → device exposes a native HTML5 color picker
  in the Details panel; the user's pick is stored as
  `item.data_fill = '#RRGGBB'` and overrides the rect's Konva `fill`.
- `wdOpacity: true` → device exposes an opacity number input (0–1 with
  0.01 precision); stored as `item.data_opacity = <number>` and overrides
  the rect's Konva `opacity`. Default (1.0) ⇒ attribute omitted entirely.

Both attributes are **absent ⇒ device default**. The "reset" button
(`#btnFillReset`, `resetFillToDefault()`) sets the picker back to
`#FFFFFF` and opacity to `''`, then routes through `updateItem()`,
which deletes both attrs and rebuilds the Konva node — the rebuilt
node picks up the device defaults via the `|| <default>` fallback in
each rendering branch.

### Sphere gradient (configurableColor-only)

Sphere is rendered as a Konva.Shape with a radial gradient set inside
`sceneFunc`. The body color reads `shape.data_fill || 'grey'` at draw
time. The inner stop stays `white` so the 3D highlight effect is
preserved even when the sphere is tinted to a custom color. Sphere is
intentionally `configurableColor: true` only (no `wdOpacity`) — the
device-def fallback opacity (0.8) renders the sphere with a soft, semi-
transparent body that matches the original look.

`shape.data_fill` is populated by the four-place rule writer line
(`tblWallFlr.data_fill = attrs.data_fill || null`) which runs AFTER
the `new Konva.Shape({...})` constructor but BEFORE the first redraw,
so the `sceneFunc`'s read sees the correct value on every draw,
including the very first one.

### Cone (cylinder variant with `data_radius2`)

`cone` is a sibling of `cylinder`. WD has no native cone object so
the export rides the existing `cylinder` `objectType` and adds a
`radius2` attribute; on import a `cylinder` carrying `radius2` is
re-routed to `cone` after the scoring loop in `workspaceDesignerImport.convertItem()`.

| Surface | Convention |
|---------|------------|
| `data_deviceid` | `'cone'` |
| URL key (item prefix) | `WQ` (next free `W_` slot at the time — `WL` is pathShape, `WM` is credenza, `WN` is tblBullet, `WO`/`WP` are wallChairs* variants; `wdText` later moved to `WR` after the duplicate-`WM` collision with credenza was discovered) |
| URL per-item attribute | `y{N}` where N = `data_radius2 × 100` in current unit (mm in meters mode, hundredths of a foot in feet mode). Decoder gates on `data_deviceid === 'cone'`; `y` continues to mean `data_lineWidth` for `dimensionLine` items. |
| `roomObj.items` shape | `item.width = 2 × radius1` (cylinder convention; `item.height` is forced equal to `item.width` in `updateItem()`); `item.data_radius2 = <radius2>` (raw radius value, not a diameter). |
| Konva render | Single `Konva.Shape` with `sceneFunc` that draws two concentric ellipses — outer radius = `width / 2` (in pixels, since `shape.getAttr('width')` is already pixel-converted), inner radius = `data_radius2 × scale` (where `scale` is pixels-per-current-unit, the same global other items use to convert `attrs.width` → pixels via `attrs.width * scale`). Each `fillStrokeShape` call paints both fill and stroke; the overlap doubles the effective opacity inside the inner circle, producing the "filled inner disc + outer ring" look from the menu image. **DO NOT use `unitScale`** — that variable is `scale * 3.28084` in feet mode (pixels-per-meter, used for meters-anchored minimums elsewhere). Using `unitScale` would render `data_radius2` as if it were a meter value, blowing the inner circle up by ~3.28× in feet mode (the bug fixed in v0.1.65x). |
| `getSelfRect` override | The cone branch overrides `tblWallFlr.getSelfRect` to return `{x: -offset, y: -offset, width: d, height: d}` where `d = max(width, 2 × data_radius2 × scale)`. Without this, when `radius2 > radius1` the visible outer circle would extend beyond the Konva-default `{0, 0, width, height}` bounding box and the Transformer / hit detection would clip to the smaller width-derived box. Same `scale`-vs-`unitScale` rule as the `sceneFunc`. |
| Resize handles | None. `enableCopyDelBtn()` routes cone selections to `tr.resizeEnabled(false)` (its own branch — sibling to the sphere/cylinder/columnRect branch that does enable a `bottom-right` anchor). Cones are resized exclusively by typing into the Radius / Radius2 inputs in the Details panel, since both radii are independent of each other (and either can be larger). |
| Details panel | "Width" relabels to "Radius" (the input shows `width / 2`); "Length" hidden (a circle has no second axis); a new "Radius2" input is shown for cone, populated from `data_radius2`. `updateFormatDetails()` is split into TWO cone blocks: the early block (just below the panel-show switch) toggles label text + length-div / radius2-div visibility; the late block (immediately after the canonical `itemWidth.value = round(shape.width()/scale)` line and the dimensionLine override) writes the half-of-width value into the Radius input AND fills the Radius2 input. Splitting was required because the early block's value-write was being clobbered by the canonical assignment (the bug fixed in v0.1.65x). `updateItem()` reads the radius input and writes `item.width = 2 × radius1`, then forces `item.height = item.width` via the existing `sphere/cylinder/cone` branch. |
| WD export | `VRC.io.workspaceDesignerExport.encodeWallItem()` cone branch: `objectType: 'cylinder'`, `radius`, `radius2`, `length` (from `data_vHeight` or room height), and the standard tilt/rotation/slant rotation triple. `width`/`height` are deleted before push. WD JSON is meters-only, so `convertToMeters()` (in [js/util/units.js](js/util/units.js)) MUST scale `data_radius2` by `ratio = 1/3.28084` in feet mode — same as it does for `width`/`height`/`data_vHeight`. The companion `convertItemUnitBasedOnRatio()` (used by the in-app feet↔meters toggle) already includes `data_radius2`; the two paths must stay in sync. |
| WD import | Post-scoring override at the end of the WD import loop converts `wdItem.objectType === 'cylinder' && 'radius2' in wdItem` to `candidateKeyName = 'cone'`. The width/height/data_vHeight/position branches all extend the existing cylinder cases to cover cone, and a final block deletes both `wdItem.radius` and `wdItem.radius2` so they don't survive into `roomObj.items`. |
| Defaults | Radius = 0.1 m (0.33 ft), Radius2 = 0.3 m (0.98 ft), Height (data_vHeight) = 0.8 m (2.63 ft). Defaults are applied in three places: (1) `insertTable()` width default (`width = 0.2 × scale` → diameter 0.2 m → radius1 0.1 m); (2) the cone `else if` branch in `insertTable()` (sets `tblWallFlr.data_radius2` when `attrs.data_radius2 == null`); (3) the cone device-def has `default_vHeight: 800` (mm), which `insertItemFromMenu()` reads and writes to `attrs.data_vHeight` BEFORE the `roomObj.items.push(attrs)` so the value survives the first canvasToJson cycle. **Why no insertTable() default for `data_vHeight`?** Because `updateRoomObjFromTrNode()`'s patch branch (the map-hit code that runs when an item is already in `roomObjItemsMap`) does NOT mirror `data_vHeight` from the Konva node back into the roomObj item — only the push branch carries `data_vHeight` forward via the initial `attrs`. A Konva-node-only `data_vHeight` default in `insertTable()` would be lost on the very next canvasToJson, leaving the Details panel showing a blank Height field with the room-height placeholder. The Equipment menu does NOT expose a cone tile (see "Menu absence" below); these defaults fire on Quick Add insertion and on `.vrc.json` / URL / WD import paths. |
| Menu absence | Cone is **not** in the `wallsMenu` array in `createItemsOnMenu` — the user cannot add a fresh cone from the Equipment menu. The device definition remains in `allDeviceTypes` so cones loaded from existing `.vrc.json` files, shareable URLs (`WQ` prefix), and WD imports (the `cylinder + radius2` post-scoring override in `workspaceDesignerImport.convertItem()`) continue to render and round-trip cleanly. To re-enable the menu tile, add `'cone'` back to `wallsMenu` in `js/roomcalc.js`. |
| 0.999 opacity sentinel | Inherited from pathShape — see "cone-only WD opacity sentinel (`0.999`)" above. Same export clamp, same import-side snap-back. |

### Ceiling Pole (`cylinderPole`)

A cylinder that hangs DOWN from the ceiling. Identical to `cylinder`
(render, resize handle, fill/opacity) except the user enters the BASE
elevation (`data_zPosition`, stored) and the height is always
**derived**: height = ceiling height − z. `data_vHeight` is NEVER
stored — `updateItem()` and the WD import both delete it. Because only
z is stored, the top stays pinned to the ceiling with no special
casing anywhere: bundle Z changes move z like any member, and room
height changes just change the derived height.

| Surface | Convention |
|---------|------------|
| Device id | `cylinderPole` — deliberately starts with `cylinder` so the `startsWith('cylinder')` branches (Details enable-states, bottom-right resize anchor) apply with no extra wiring. Every `=== 'cylinder'` branch got an explicit `\|\| 'cylinderPole'` (insert default size, `insertTable` render, `updateItem` height=width, DXF circle, WD import size/z/radius branches). |
| Defaults | Insert seeds `data_zPosition = ceilingPoleDerivedHeight(3 ft)` = ceiling − 0.9144 m (the complement math is symmetric), so a fresh pole is 3 ft long under the current ceiling. Diameter 0.1524 m = 0.5 ft (own default in `insertTable()` — NOT the 0.45 m cylinder default). In the walls menu after `cylinder`. |
| Details panel | Z input is EDITABLE (normal populate); the Height input is **disabled** and shows `ceilingPoleDerivedHeight(z)` = `activeRoomHeight() \|\| defaultWallHeight` − z (current unit, clamped ≥ 0.01), recomputed on every populate. The pole override sits right after the `startsWith('cylinder')` enable branch (which would otherwise re-enable it). |
| URL key | `WU`. `b` carries z as usual; `j` (vHeight) is never emitted. |
| WD export | Cylinder branch in `VRC.io.workspaceDesignerExport.encodeWallItem()`: `length = max(0.01, ceiling − z)`, `position[1] = z + length/2` (WD cylinder position y is the CENTER; ceiling = `context.roomHeight \|\| context.defaultWallHeight`, meters, supplied through the explicit WD export context). Round-trip identity via the frontSpeaker pattern: dispatch prefixes the id `cylinderPole~`, `workspaceKey.cylinderPole = { objectType: 'cylinder', idRegex: '^cylinderPole~' }` sits BELOW `workspaceKey.cylinder` (tie rule), and the import strips the prefix, keeps the computed z (`position[1] − length/2`), and deletes `data_vHeight`. |
| Group / CustomItem Z | No special case: `applyBundleDeltaZToMember(m, deltaZ)` (shared by `updateGroupItem` / `updateCustomItemItem`) moves the pole's stored z like any member; the derived height shrinks/grows automatically so the top stays at the ceiling. |

### Hanging on a wire: Ceiling Mic Pro and Ceiling Speaker Pro

Workspace Designer now renders the mounting kit from the device's own
`mount` attribute. Export one device object, never a second
`objectType: "ceilingMount"` object. A suspended device also carries
`ceilingHeight` in meters. Its position remains the VRC item's configured
elevation.

| Device | VRC mount values | Workspace Designer mount values | Default (no `data_mount`) |
|---|---|---|---|
| `ceilingMicPro` | `ceilingMount` / `ceilingBracket` / `dropCeilingGrid` | `suspended` / `normal` / `recessed` | the wire (`suspended`) |
| `loudspeakerPro` (WD `loudspeaker`, model `Ceiling Speaker Pro`) | `suspended` / `normal` / `recessed` | same values | `normal`, the bracket |

Mic mount names are translated only for WD export and import, so saved VRC
files keep their existing values. Import consumes `ceilingHeight`; the room
height comes from the WD room shape. VRC file loads, shareable links, and undo
snapshot restores normalize legacy mount strings and cross-format values to
the current option and index. Missing mounts become the device's current
default.

Speaker coverage has no inner hole unless the device def sets
`innerSpeakerRadius`, in millimeters like `speakerRadius`.

### Ceiling-hung family (`isCeilingHungItem`)

The Ceiling Pole semantics (stored base z, derived height = ceiling − z,
`data_vHeight` never stored) are shared by four devices through the
`isCeilingHungItem(deviceId)` helper: `cylinderPole`, `wallStdHeader`
(Door Header Wall, key `WV`), `wallGlassHeader` (Door Header Glass, key
`WW`), and `boxdrop` (Ceiling Drop Box, key `WX`). The helper gates the
insert z seed (3 ft drop), the Details Height disable + derived populate,
the `updateItem()` vHeight delete, the WD export override (walls/boxes:
`height = max(0.01, ceiling − z)`, `position[1] = z + height/2`; the pole
keeps its own cylinder `length` branch), the WD export id prefix
(`<deviceid>~`, generic in both the tables-bucket wall branch and the
boxes-bucket push), and the WD import prefix strip + late
`data_vHeight` delete.

The three new devices are NOT in any Equipment menu (cone pattern);
they arrive via import, URL, or programmatic insert. Their
`workspaceKey` entries sit BELOW their generic counterparts
(`wallStd` / `wallGlass` / `box`, tie rule) with `idRegex` claims.
`wallStdHeader` renders and exports as a standard 0.10 m thick wall;
`wallGlassHeader` mirrors `wallGlass` (glass model, WD pane length
0.03, forced 0.10 width on import). Both share Item-Type
`deviceGroups[23]` so they can be swapped into each other. `boxdrop`
renders as a `box` and supports `lineTypeOption` (see below). Resize
anchors come free from the `startsWith('wall')` / `startsWith('box')`
branches in `resizeTableOrWall()`.

### VRC Line Type (`data_lineType`)

Devices whose def carries `lineTypeOption: true` (`box`, `stageFloor`,
`boxdrop`) expose a **VRC Line Type** dropdown (`#itemLineTypeDiv` /
`#drpLineType`) directly above the Color row in the Details panel:
Dotted Line (default) or Solid Line. A dropdown (not a checkbox) so
more dash patterns can be added later. Stored as
`item.data_lineType = 'solid'` only when non-default; absent = the
device-def `dash`. Render reads
`dash: (attrs.data_lineType === 'solid') ? [] : deviceDef.dash` in the
box/boxdrop and stageFloor `insertTable()` branches. Canvas-only —
the WD 3D view ignores it, but it round-trips through WD JSON as the
vrc-prefixed `vrcLineType` attr (consumed + stripped on import so it
never leaks into `data_labelField`). URL: 2-char `lt` code (`lt1` =
solid), decoder gated on the device-def flag. Standard four-place rule
wiring (`insertTable` writer, `updateNodeAttributes` mirror,
`updateRoomObjFromTrNode` push + map-hit delete-on-absent,
`copyToCanvasClipBoard`). `#itemLineTypeDiv` is in both group-details
`hideIds` lists. Footgun: the deselect restore in
`removeShadingTrNodes()` re-applies the device-def `dash` to the live
node; it must stay line-type aware (`node.data_lineType === 'solid' ?
[] : deviceDef.dash`) or every deselect silently reverts a solid item
to dotted.

### pathShape precedence

`pathShape` is a first-class participant in the `configurableColor` /
`wdOpacity` system, but its `insertTable()` branch still understands the
legacy `data_labelField` JSON `{"color":"…","opacity":…}` shape as a
fallback (xConfig Arrows and hand-authored Item-Label JSON depend on
this). Precedence at render time (symmetric for fill and opacity):

```
attrs.data_fill      || (label-JSON "color")    || '#D3D3D3'
attrs.data_opacity   ?? (label-JSON "opacity")  ?? device-def opacity
```

The Details panel inputs always win — picker > label-JSON > device
default. Items created without a picker hex (xConfig Arrows, legacy
pathShapes) keep rendering exactly as before via the label-JSON
fallback. The same precedence applies on the WD export side (see
"Workspace Designer Round-Trip" below).

#### pathShape-only WD opacity sentinel (`0.999`)

Two pathShape-specific WD quirks the round-trip works around:

1. If `color` is sent without an `opacity`, the WD silently drops the
   color tint. Mitigated by `VRC.io.workspaceDesignerExport.encodeFurnitureItem()` always emitting
   an `opacity` whenever `workspaceItem.color` is set (defaults to `"1"`
   when no picker override).
2. For pathShape specifically, an emitted opacity of EXACTLY `1`
   ALSO prevents `color` from rendering. The fix: clamp pathShape
   opacity down to `"0.999"` whenever the final emitted value would be
   `1` / `"1"`. Visually indistinguishable. Covers all three sources
   of opacity on the `workspaceItem` (the `"1"` auto-default from #1,
   `parseDataLabelFieldJson()` injecting a label-JSON `{"opacity": 1}`
   as the number `1`, and any defensive emit-`1` path).

The `0.999` value is mirrored on the **import** side: the WD-import
opacity branch (the `deviceType.wdOpacity` block) treats `opacity >= 0.999`
as the implicit "no override" for pathShape specifically, snapping it
back to no `data_opacity` so a `VRC → WD JSON → VRC` round-trip
preserves the "default" state. Real user overrides (`0.5`, `0.7`, …)
are untouched.

#### pathShape sub-path winding normalization (WD export)

The WD triangulates a pathShape's SVG path treating any sub-path wound
OPPOSITE to the first as a HOLE; a "hole" lying outside its solid
collapses into degenerate geometry (a thin sliver) in the 3D render.
Whether a multi-sub-path shape rendered correctly therefore depended
purely on which rotational direction the user happened to draw each
sub-path — "sometimes works great, sometimes fails."

Fix: `normalizeSvgPathWindingForWd(pathStr)` (next to
`parsePathShapeLabelFieldJson` in `js/roomcalc.js`) normalizes winding
by CONTAINMENT, applied at the WD-export boundary only (in the
`VRC.io.workspaceDesignerExport.encodeFurnitureItem()`, right after
`parseDataLabelFieldJson()` puts `path` on
the workspaceItem). Each sub-path's containment depth = how many other
real sub-paths fully enclose it (anchors-inside-anchors test): even
depth = solid, odd depth = hole. **The WD's solid direction is
ABSOLUTE, not relative to the first sub-path**: solids must have a
POSITIVE shoelace sum (in the path's own y-down coords), holes
negative. (An all-negative path happens to render because the WD falls
back to "no solids found → treat everything as solid" — which is why
single solids drawn either direction always worked — but a negative
solid plus a positive hole classifies INVERTED: the hole renders as a
raised solid and the solid becomes a ghost, the "hole got reversed"
bug.) Single-sub-path paths are returned byte-identical (winding is
irrelevant for one solid). This fixes accidental opposite-wound
disjoint solids (the sliver bug) AND renders intentional holes (Path
Editor "Add a Hole") correctly no matter which direction the user drew
either sub-path; islands (solid inside a hole, depth 2) also work.
The stored `data_labelField` path is never modified, so the VRC canvas,
`.vrc.json`, and shareable URLs are untouched. The helper handles the
absolute M/L/C/Q/Z set the Path Editor emits and bails (returns the
original string) on arcs, relative commands, or H/V/S/T; it also
returns the original string byte-identical when no sub-path needs
reversal. Reversal walks segments back-to-front with control points
flipped (C c1 c2 end → C c2 c1 origStart); the Z close edge is
direction-agnostic so it carries over.

#### cone-only WD opacity sentinel (`0.999`)

The `cone` device has the same pair of WD quirks as `pathShape`
(opacity-1 + color drops the tint), so the same `0.999` sentinel
applies. `VRC.io.workspaceDesignerExport.encodeWallItem()` defaults `opacity` to `"1"` whenever
`workspaceItem.color` is set, then clamps a final `opacity == 1` down to
`"0.999"` for cone specifically. The WD-import `deviceType.wdOpacity`
branch treats `opacity >= 0.999` on a `cone` (same condition that
applies to `pathShape`) as the implicit "no override" so a `VRC → WD
JSON → VRC` round-trip of a default-opacity cone returns to the
default state instead of pinning `data_opacity = 0.999`.

### Data shape

```javascript
item.data_fill    = '#FFAA00';  // 6-digit hex (uppercase), absent ⇒ default
item.data_opacity = 0.5;        // 0 ≤ n < 1, absent ⇒ 1.0 (default)
```

`data_fill` is intentionally a different attribute from the existing
`data_color = { value, index }` dropdown system (used by roomBar etc.).
The two systems never coexist on a single device — a device has either
a `colors:` array (dropdown) or `configurableColor: true` (free hex).

### Where `data_fill` / `data_opacity` Must Be Updated

Same four-place rule as `data_groupId` / `data_color` / `data_layerId`:

| Location | Function | Done? |
|----------|----------|-------|
| `insertTable()` | `tblWallFlr.data_fill = attrs.data_fill \|\| null; tblWallFlr.data_opacity = …`. Also wires the Konva rect's actual `fill` and `opacity` from these attrs (with the hardcoded fallback) | ✓ |
| `insertShapeItem()` → `updateNodeAttributes()` | Defensive mirror — box/carpet/stageFloor route through `insertTable`, but the four-place rule wants both writers consistent | ✓ |
| `canvasToJson()` → `updateRoomObjFromTrNode()` | Push branch AND map-hit branch. Map-hit branch uses the explicit-delete-on-absent pattern (`delete item.data_fill`) so a node rebuilt without `data_fill` (e.g. after the user clicks the Reset button, which routes through `updateItem()` → `insertTable()`/`insertShapeItem()` with the attr unset) propagates the deletion back to `roomObj.items` | ✓ |
| `copyToCanvasClipBoard()` | Preserve both on copy/paste | ✓ |

### URL Encoding

Per-item URL letters (in `VRC.io.shareableUrl.encodeItem()` and
`VRC.io.shareableUrlState.applyItemToken()`):

| Letter | Field | Format | Notes |
|--------|-------|--------|-------|
| `u` | `data_fill` | `u{RRR}{GGG}{BBB}` zero-padded RGB triple (always 9 digits) | `#FFFFFF` → `u255255255`. Encoder uses cached `hexToUrlRgb()`; decoder uses uncached `urlRgbToHex()` |
| `v` | `data_opacity` | `v{NN}` where NN = opacity × 100 | `v50` = 0.50, `v0` = 0. Default (1.0) omitted entirely |

The `_hexToUrlRgbCache` Map (session-lifetime) keeps the hot
encode path cheap — the URL is regenerated on every drag/resize/paste,
but each unique hex only converts once per session.

### Workspace Designer Round-Trip

**Export** — two parallel push functions, each with a `data_fill` /
`data_opacity` block gated on the device-def flags:

- `VRC.io.workspaceDesignerExport.encodeWallItem()` (`wallStd` / `columnRect` / `cylinder` /
  `sphere` / `box` / `carpet` / `stageFloor`): `workspaceItem.color =
  data_fill` (hex), `workspaceItem.opacity = String(data_opacity)`
  (string to match the existing `wallGlass` / `circulationSpace`
  convention).
- `VRC.io.workspaceDesignerExport.encodeFurnitureItem()` (currently `pathShape` only on the
  `configurableColor` path): the `data_fill` / `data_opacity` push runs
  **after** `parseDataLabelFieldJson()` so the Details picker wins over
  a legacy label-JSON `"color"` / `"opacity"`. After that, two
  pathShape-aware adjustments fire (both detailed in the "pathShape
  precedence" section above):
   - whenever `workspaceItem.color` is set without an `opacity`, default
     `opacity` to `"1"` (WD drops the tint otherwise);
   - for pathShape only, clamp a final `opacity == 1` down to `"0.999"`
     (WD drops the tint again at exactly `1` for pathShape).

**Import**: `wdItem.color` is fed through `normalizeColorToHex()`, which
accepts both hex (`"#RRGGBB"`) and CSS named colors (`"AliceBlue"`,
`"red"`, …). The DOM probe (`document.createElement('div')` → set
`style.color` → `getComputedStyle()`) leans on the browser's CSS parser
so we don't ship a named-color table. Results are cached in
`_namedColorToHexCache` (invalid names cache as `null`). `wdItem.opacity`
is parsed via `parseFloat` and clamped to [0, 1) — with one
pathShape-specific exception: opacity `>= 0.999` snaps back to the
implicit "no override" (no `data_opacity` set) so a VRC → WD JSON → VRC
round-trip of a default-opacity pathShape returns to the default state
instead of pinning `data_opacity = 0.999`. Real overrides (any value
`< 0.999`) are preserved untouched.

Both import paths only fire when `deviceType.configurableColor` /
`deviceType.wdOpacity` are set, so the existing roomBar-style dropdown
`data_color` import (gated on `deviceType.colors`) is unaffected.

### Reset semantics

`resetFillToDefault()` routes through the standard `updateItem()`
pipeline rather than mutating the Konva node directly. The button
handler sets `#itemFill` back to `#FFFFFF` (the populate-time "no
override" sentinel — same value `updateFormatDetails()` uses for items
without a `data_fill`) and `#itemOpacity` back to `''`, then calls
`updateItem()`. `updateItem()` reads those values, deletes `data_fill`
/ `data_opacity` from the item, destroys and rebuilds the Konva node
via `insertTable()` / `insertShapeItem()`, and lets the rebuilt node's
default fallbacks (`attrs.data_fill || '#FFFFFF99'`, `attrs.data_opacity
== null ? 1 : ...`) repaint the rect to the device defaults. Same
path every other Details-panel control uses, so future updateItem()
behaviour (coverage node sync, label rebuild, canvasToJson flush,
post-update reselect) is picked up automatically.

`#FFFFFF` is the **shared "no override" sentinel** between
`updateFormatDetails()` and `updateItem()`: populate shows it when
`data_fill` is absent; `updateItem()` treats it (case-insensitive) as
"delete `data_fill`". Together they make `#FFFFFF` a closed loop —
an item without a fill override populates as `#FFFFFF`, saving
unchanged round-trips cleanly with no spurious `data_fill: "#FFFFFF"`
landing in the JSON / URL.

Trade-off: users who want an EXPLICIT pure-white override (rather
than the device's translucent-white default `#FFFFFF99`) have to pick
`#FEFEFE` or similar — visually indistinguishable from pure white on
canvas but semantically explicit in the data. Acceptable because the
device default already paints white-with-alpha, so "I want this item
white" is satisfied by simply clearing the override.

---

## Key Functions Reference

### Initialization & Loading

| Function | Line | Description |
|----------|------|-------------|
| `onLoad()` | — | Main entry point, parses URL, initializes canvas |
| `getQueryString()` | — | Parses URL parameters into roomObj |
| `VRC.io.shareableUrl.parseTokens()` / `VRC.io.shareableUrlState` | — | Parses compressed URL tokens and maps room and item state, then rebuilds Group and Custom Item member lists. `parseShortenedXYUrl()` supplies app dependencies and coordinates decode |
| `loadTemplate()` | - | Loads a template by URL string |

### Drawing & Rendering

| Function | Line | Description |
|----------|------|-------------|
| `drawRoom()` | — | Main redraw function |
| `kDrawGrid()` | — | Draws grid lines |
| `drawOutsideWall()` | — | Renders room walls |
| `clearShapeNodesFromStage()` | — | Clears canvas for redraw |

### Item Management

| Function | Line | Description |
|----------|------|-------------|
| `updateItem()` | - | Updates selected item properties |
| `duplicateItems()` | — | Duplicates selected items |
| `deleteTrNodes()` | - | Deletes selected items |
| `copyItems()` | — | Copies to clipboard |
| `pasteItems()` | — | Pastes from clipboard |

### Undo/Redo

| Function | Line | Description |
|----------|------|-------------|
| `btnUndoClicked()` | — | Handles undo |
| `btnRedoClicked()` | — | Handles redo |
| `enableBtnUndoRedo()` | — | Updates button states |
| `restoreSnapshotToCanvas(prev, next)` | — | Routes a snapshot restore through the incremental fast path or the full-redraw fallback. Called from `btnUndoClicked()` / `btnRedoClicked()` after the popped/pushed entry is selected. Installs `next` on the global `roomObj` and `unit`, then either calls `applyRoomObjDelta(prev, next)` or `zoomInOut('reset')` + `drawRoom(true, true, true)` based on `VRC.undoApply.requiresFullRedraw(prev, next)` |
| `applyRoomObjDelta(prev, next)` | — | Incremental restore orchestrator: diffs items / groups / customItems / layers / overlays via `VRC.undoApply`, destroys + re-inserts only the changed Konva nodes, and reattaches selection via `trNodesFromUuids(next.trNodes, false)`. Sits next to `roomObjToCanvas()`. MUST NOT call `saveToUndoArray()` or `canvasToJson()` (would corrupt the timeline). Detaches `tr.nodes([])` up front per the documented bulk-mutate pattern in `notes/TECH_NOTES_KONVA.md` |

### Incremental undo/redo restore

The undo/redo button handlers were originally a full canvas rebuild via
`drawRoom(true, true, true)` — every undo destroyed every Konva node and
re-inserted the whole world from `roomObj`. As of the incremental-restore
refactor, undo/redo apply a targeted Konva patcher when safe and fall back
to the original `drawRoom()` path otherwise. Snapshot storage is unchanged:
the IDB `undoEntries` / `redoEntries` stores still hold full
`structuredClone(roomObj)` records, so existing browser undo stacks
continue to work across the upgrade.

```mermaid
flowchart LR
    btn["btnUndoClicked / btnRedoClicked"] --> restore["restoreSnapshotToCanvas(prev, next)"]
    restore --> classifier{"VRC.undoApply.requiresFullRedraw"}
    classifier -->|true| fallback["zoomInOut(reset) + drawRoom(true,true,true)"]
    classifier -->|false| fast["applyRoomObjDelta(prev, next)"]
    fast --> diff["VRC.undoApply.diffItems / diffGroups / diffCustomItems / diffLayers / diffOverlays"]
    diff --> patch["destroy + insertItem / insertGroupRect / insertCustomItemRect / applyAllLayerStates / overlay toggles"]
    patch --> sel["trNodesFromUuids(next.trNodes, false)"]
```

#### Undo auto-unzoom out of a Room Part

Zoom state (`isActiveRoomPart` / `activeRoomPartItem` / `activeRoomX/Y`) is
runtime-only — it is NOT stored in undo snapshots, so a restore never
changes the zoom by itself. Without help, undoing edits made while zoomed
into a Room Part would leave the user zoomed in even after every in-room
change is reversed, hiding the full floor plan.

`zoomRoomPart()` captures `roomPartZoomUndoBaselineEntry` = the object
reference on top of `undoArray` at zoom-in (the pre-in-room-edit state;
zoom-in itself pushes nothing — its `drawRoom(true,true,true,true)` runs
with `dontSaveUndo=true`). Each in-room edit pushes above it. In
`btnUndoClicked()`, after the restore, if the array top is that same
reference again (identity compare — all in-room edits undone) and we're
still zoomed in, it calls `showEntireFloor(true)`. The `true` sets
`drawRoom`'s `dontSaveUndo`, so the unzoom's redraw does NOT schedule
`canvasToJson()` → `saveToUndoArray()` and the redo stack the undo just
built is preserved. `showEntireFloor()` clears the baseline; a manual
Back-to-Floor-Plan click clears it too. If the baseline entry is shifted
off the bottom by the 100-entry cap (100+ edits in one room session), the
identity never matches and it degrades to the old "stay zoomed" behaviour.
Redo does not re-zoom (out of scope) — redoing an in-room edit after the
auto-unzoom applies it at the floor-plan view.

The zoom-in is also its own undo STEP when no in-room edit followed it:
`btnUndoClicked()` checks BEFORE popping — if still zoomed and the array
top is (identity) the baseline entry, the click just calls
`showEntireFloor(true)` and returns without popping a real edit (memory
only; nothing is written to IDB for this pseudo-step).
`enableBtnUndoRedo()` mirrors the same check so the Undo button is
clickable in that state even when `undoArray.length <= 1`, and both
`zoomRoomPart()` and `showEntireFloor()` re-run it so the button tracks
zoom transitions. With in-room edits present the pre-pop check never
fires — the unzoom rides the same click that reverses the last in-room
edit, as before.

#### Classifier — when the fast path runs

`VRC.undoApply.requiresFullRedraw(prev, next)` returns **true** (→ legacy
`drawRoom()` fallback) when ANY of these differ between snapshots:

- `unit` (feet ↔ meters reflows every coordinate)
- `room.roomWidth` / `room.roomLength` / `room.roomHeight`
- `roomSurfaces.*` (wall types / acoustic treatment redraws walls)
- `workspace.removeDefaultWalls` / `workspace.addCeiling` / `workspace.theme`
- `software` (changes some device wiring on insert)
- `backgroundImage.bgImageId` (image swap — the existing
  `rehydrateBackgroundImageFromIdb()` path handles it via the rebuild)
- More than `VRC.undoApply.MAX_PATCHABLE_ITEM_DELTAS` (currently `50`)
  items differ — past this threshold the per-node destroy + reinsert
  overhead overtakes the global teardown.

Otherwise returns **false** and the fast path runs.

#### Fast path — what gets patched

| Change kind | Action |
|-------------|--------|
| Removed item | Destroy node + coverage children (`#audio~${id}` / `#speaker~${id}` / `#fov~${id}` / `#dispDist~${id}`) + labels (`#label~${id}`). Remove from `roomObjItemsMap` and `canvasNodesMap`. |
| Added item | `insertItem(item, item.id)` (the same call `roomObjToCanvas()` uses, so coverage / label children are rebuilt as a side effect). Add to `roomObjItemsMap`. |
| Changed item | Destroy + coverage cleanup, then `insertItem(item, item.id)` (mirrors `updateItem()`'s destroy-and-rebuild pattern). |
| Removed group / customItem | Find the matching rect in `groupGroupRects` / `groupCustomItemRects` and destroy it. |
| Added / changed group | `insertGroupRect(group)` — it already self-destroys any stale rect for the same id. |
| Added / changed customItem | `insertCustomItemRect(customItem)` — same self-destroy. |
| Any layer list change (add / remove / rename / visible / locked) | `applyAllLayerStates()` + `renderLayersList()`. The delta is collapsed to a single boolean because every layer-list change has the same response. |
| Any `roomObj.overlaysVisible.*` change | Re-invoke the matching toggle (`cameraCoverageVisible(true/false)` etc.) with an explicit boolean — bypasses the `state === 'buttonPress'` branch so the toggle never calls back into `saveToUndoArray()`. |
| `roomObj.backgroundImage` geometry/opacity change (same `bgImageId` — a swap forces the fallback) | `insertKonvaBackgroundImageFloor()` re-creates the node from the restored `roomObj`. The insert always subtracts `activeRoomX/Y` (0 when not zoomed into a Room Part), so the image lands correctly in both the floor view and a zoomed-in room — `backgroundImage.x/y` are stored in floor coords and `canvasToJson()` adds `activeRoomX/Y` back on write. |
| Selection (`roomObj.trNodes`) | `trNodesFromUuids(next.trNodes, false)` — the existing 200 ms timeout means freshly-inserted nodes are findable by id; `save=false` prevents a `canvasToJson()` write-back. |

#### Why this is safe

- **Conservative classifier**: anything that would require rebuilding the
  grid, walls, scale, offsets, or background image bytes triggers the
  fallback. We're never *worse* than the previous full-redraw path.
- **Reversibility**: deleting the `VRC.undoApply` script tag (or making
  `requiresFullRedraw` return `true` unconditionally) restores the old
  behavior. The fast path is purely additive.
- **No undo re-entry**: the orchestrator MUST NOT call `saveToUndoArray()`
  or `canvasToJson()` — the overlay-toggle functions, `insertItem()`,
  `insertGroupRect()`, `insertCustomItemRect()`, `applyAllLayerStates()`,
  and `renderLayersList()` are all save-free, and we pass `save=false`
  to `trNodesFromUuids`.
- **No `zoomInOut('reset')` on the fast path**: the legacy reset was a
  workaround for the documented "items disappear while zoomed in during
  full rebuild" bug in `notes/TECH_NOTES.md` §1. The fast path doesn't
  destroy unrelated nodes, so the workaround is unnecessary. The reset
  is still applied inside the fallback branch for safety.
- **`tr.nodes([])` detach up front**: the fast path destroys nodes that
  may currently be in `tr.nodes()`. Detaching first matches the
  bulk-mutate pattern documented in `notes/TECH_NOTES_KONVA.md`.

#### Write-path dedup (selection-only changes skipped)

`saveToUndoArray()` runs three dedup branches in order:

1. **Exact match** (`strRoomObj === strUndoArrayLastItem`) — no-op.
2. **Selection-only change** — `VRC.undoApply.isOnlyTrNodesChanged(current, last)`
   returns true when the two snapshots are byte-identical after
   stripping `roomObj.trNodes`. In that case the function skips the
   `undoArray.push`, skips the `idbStore.undoAdd` write, and **preserves**
   the existing `redoArray`. The user clicked a different item on the
   canvas but no real edit happened, so the undo stack should not grow
   and the redo stack should not be destroyed.
3. **Real new edit** — push to `undoArray`, write to IDB, clear redo
   (matches the original "new edit invalidates redo" behaviour).

The trNodes-only branch is the reason `roomObj.trNodes` ("Does not need
to be saved in URL" — see the comment at the top of `roomcalc.js`) never
makes it into the undo stack as a standalone entry. Snapshots pushed for
real edits still capture whatever `trNodes` was current at push time —
the snapshot *shape* is unchanged. Selection IS restored on undo/redo
because each real snapshot continues to carry the selection that was
active at the moment of that edit.

The redo-on-exact-dedup case got the same fix as a side benefit: the
old code cleared `redoArray` unconditionally on every `saveToUndoArray()`
call, even on an exact-dedup no-op. The new code only clears redo when
a real new edit is pushed (`!trNodesOnlyChange` AND the exact-dedup
branch falls through).

#### Backward compatibility

| Surface | Behaviour after this change |
|---------|------------------------------|
| `.vrc.json` import/export | Unchanged. |
| Shareable URL (`?x=…`) | Unchanged. |
| IDB schema (`undoEntries` / `redoEntries`, v2) | Unchanged. Same one-record-per-snapshot, same 100-entry cap, same shape (full `roomObj` minus `backgroundImageFile`). |
| Existing browser undo stacks | Survive the upgrade verbatim. |
| `roomObj` shape | Unchanged. |
| Legacy items-shape migration | Unchanged ([js/migrations/legacyItemsShape.js](js/migrations/legacyItemsShape.js)). |

#### Module surface ([js/undoApply.js](js/undoApply.js))

`window.VRC.undoApply` is a Konva-free pure-data module loaded eagerly
before `js/roomcalc.js`. It exposes:

```js
VRC.undoApply.requiresFullRedraw(prev, next)        -> boolean
VRC.undoApply.diffItems(prev, next)                 -> { removedIds, addedIds, changedIds }
VRC.undoApply.diffGroups(prev, next)                -> { removedIds, addedIds, changedIds }
VRC.undoApply.diffCustomItems(prev, next)           -> { removedIds, addedIds, changedIds }
VRC.undoApply.diffLayers(prev, next)                -> boolean
VRC.undoApply.diffOverlays(prev, next)              -> Array<string>
VRC.undoApply.isOnlyTrNodesChanged(current, last)   -> boolean  (write-path dedup; used by saveToUndoArray)
VRC.undoApply.MAX_PATCHABLE_ITEM_DELTAS             -> 50
```

The diffs use `JSON.stringify` equality (snapshots all come from
`structuredClone(roomObj)` so key order is stable across both sides).
All ids are sets; orchestrator iteration order is `removedIds` →
`changedIds` → `addedIds` (destroy before insert).

#### Forward-compatible foundations

- **Future delta storage (the `notes/TECH_NOTES.md` "Phase 5"
  direction)**: the diff functions here ARE the diff primitive a
  delta-storage refactor would need. To switch storage from full
  snapshots to incremental deltas, `saveToUndoArray()` would compute
  the delta via the same `VRC.undoApply.diff*` helpers and persist it
  instead of (or alongside) the full snapshot; the restore side
  already knows how to apply diffs.
- **Future multi-room mode**: `applyRoomObjDelta(prev, next)` is
  `roomObj`-shape-only; it doesn't care whether `prev`/`next` come
  from a single global `roomObj` or one of many entries in a
  `roomObjs[i]` array. The diff helpers are equally shape-agnostic.

### Groups

| Function | Line | Description |
|----------|------|-------------|
| `createGroup(nodesToGroup?)` | — | Groups current selection (or supplied nodes) into a new VRC Group. Filter excludes both `data_deviceid==='group'` AND `data_deviceid==='customItem'` rects — only real items become Group members. A CustomItem rect in the selection is dropped from `finalNodes`; its member items (already pulled in by `expandSelectionForGroups()`) are added to the new Group individually with shared `data_groupId`, and the CustomItem rect remains its own bundle. **`data_customItemId` on the members is left untouched** — a Group can contain CustomItems (see "Group / CustomItem nesting model"). Calls `expandSelectionForGroups()` after setting `tr.nodes()` so an immediate Ctrl+C captures the CustomItem rect too. |
| `ungroupItems(groupId, keepItems)` | — | Dissolves Group; `keepItems=false` also destroys members. **`data_customItemId` on members is left untouched** — ungrouping a Group never destroys a nested CustomItem (see "Group / CustomItem nesting model"). |
| `ungroupSelectedItems()` | — | Calls `ungroupItems(..., true)` for all groups in selection |
| `insertGroupRect(groupObj)` | — | Creates the Konva Rect (`fill:'#8FD9FB'`, `stroke:'blue'`, `opacity:0` by default; `listening:false`, `draggable:true`; no per-rect drag handlers; rides in `tr.nodes()`). Selection visual is opacity-only — `updateTrNodesShading()` raises opacity to 0.2 on select, `removeShadingTrNodes()` drops it back to 0 on deselect |
| `updateGroupBounds(groupId)` | — | Recalculates group rect bounds from member `getMemberBoundingRect()` (matches the Transformer's tight blue box exactly) |
| `getMemberBoundingRect(node)` | — | `node.getClientRect({ skipShadow: true, relativeTo: layerTransform })` — same call the Transformer uses internally; correctly handles rotation, stroke, image offsets, and the `smallItemsHighlight` outline trick |
| `getGroupById(groupId)` | — | Finds a group object in `roomObj.groups` |
| `getGroupMemberNodes(groupId)` | — | Returns member Konva nodes across all item groups |
| `ensureGroups(obj?)` | — | Ensures `roomObj.groups` array exists |
| `expandSelectionForGroups()` | — | Expands `tr.nodes()` to `[rect, ...members]` whenever any group-related node is selected |
| `getActiveGroupSelection(nodes?)` | — | Returns `{ rectNode, group, groupId }` when the selection is exactly one Group rect plus only members of that same group; `null` otherwise. Used by `enableCopyDelBtn()` to recognise a "single conceptual item" Group selection and route to the single-item Details panel |
| `getRotatedRectCenter(rectNode)` | — | Visual centre of a (possibly rotated) Konva.Rect in `layerTransform`-local coords. Used as the rotation pivot for `updateGroupItem()` |
| `rotateNodeAroundPoint(node, cx, cy, deltaR)` | — | Rigid rotation of a Konva node around an arbitrary parent-space point (rotates origin around the point AND increments the node's own rotation by deltaR) |
| `populateGroupDetails(rectNode)` | — | Renders the Details panel for a Group: shows Label/Layer/X/Y/Z/Rotation, hides irrelevant divs, disables Width/Length |
| `refreshGroupDetailsFromCanvas()` | — | Lightweight live-refresh of the Group's X / Y / Rotation / Width / Length form inputs from the rect's current canvas state. Hooked into `tr.on('dragmove')`, `tr.on('transform')`, `tr.on('dragend')`, `tr.on('transformend')` and `followGroupDragFromMember()` so the panel tracks the canvas while the user drags or rotates the group. No-op when the active selection isn't a single Group bundle |
| `updateGroupItem(group)` | — | Group fast-path inside `updateItem()`: applies X/Y/Z deltas to all members + rect, rotates members rigidly around the rect centre, and cascades label/layer changes. Z delta uses `Number(m.data_zPosition) \|\| 0` per member so missing/NaN values are treated as 0. Also calls `updateShading()` per-member so FOV/audio/display-distance/labels follow |
| `beginGroupDragFollow(node)` | — | Captures the pre-drag snapshot of every sibling + Group rect + every CustomItem rect "fully contained" in the dragged Group (see `getCustomItemRectsAllInGroup()`). **MUST be called from `dragstart`**, not `dragmove` — by the first dragmove `target.x()` has already advanced past its pre-drag value, baking that offset into the snapshot and causing the rect/siblings to drift behind by the first-frame jump |
| `getCustomItemRectsAllInGroup(groupId)` | — | Returns every CustomItem rect whose members ALL belong to `groupId`. Used by `beginGroupDragFollow()` and `updateGroupItem()` so a Group drag/rotate also carries its fully-contained CustomItem rects. Excludes split-membership CustomItems (members in multiple Groups) — shifting their rect with one Group's drag would visually detach it from the un-moved members. The Transformer-drag path doesn't need this (`expandSelectionForGroups()` already adds every overlapping CustomItem rect to `tr.nodes()`). |
| `followGroupDragFromMember(node)` | — | Member-direct drag follower; shifts siblings + Group rect + every snapshotted CustomItem rect by absolute delta from snapshot. Calls `updateShading(sibling)` for every moved item-member (skipping the Group rect AND CustomItem rects, neither of which has coverage) so each member's `#fov~` / `#audio~` / `#dispDist~` / `#speaker~` / `#label~` coverage tracks the move. Falls back to `beginGroupDragFollow()` if no snapshot exists |
| `endGroupDragFollow()` | — | Clears the drag-follow snapshot (called from all `dragend` paths) |

### URL & Sharing

| Function | Line | Description |
|----------|------|-------------|
| `createShareableLink()` | — | Generates shareable URL |
| `copyLinkToClipboard()` | — | Copies link to clipboard |
| `VRC.io.shareableUrl.encodeItem()` | — | Encodes a single item from an explicit context |

### File Operations

| Function | Line | Description |
|----------|------|-------------|
| `downloadRoomObj()` | - | Downloads VRC JSON |
| `downloadFileWorkspace()` | - | Exports to Workspace Designer format |
| `downloadCanvasPNG()` | — | Downloads PNG image |
| `routeUploadedFileText()` | - | Detects file format (VRC JSON / WD JSON / xConfig .txt) and routes to correct importer. Used by both file picker and drag-and-drop. |
| `importWorkspaceDesignerFile()` | - | App-side WD import workflow. Applies the staged room returned by `window.VRC.io.workspaceDesignerImport.convertDocument()`, updates controls, restores the user's unit, and redraws. |
| `parseXConfigText()` | - | Parses Cisco xConfiguration .txt content into `{cameras, microphones}` arrays |
| `importXConfigFile()` | - | Builds a fresh roomObj from a parsed xConfiguration dump |
| `exportXConfigFile()` | - | Reverse of `importXConfigFile()` — writes the current room out as an xConfiguration .txt download. Bound to `Ctrl/Cmd+Shift+E`. |

### Unit Conversion

| Function | Line | Description |
|----------|------|-------------|
| `convertMetersFeet()` | — | Converts between units. Walks `roomObj.items` AND `roomObj.groups` (group rect geometry is also stored in unit-space and would otherwise drift away from its members on the next `drawRoom()`). Lives in `js/util/units.js`. |
| `convertToMeters()` | — | Normalizes to meters |
| `convertToUnit()` | — | Converts value to current unit |

---

## HTML & CSS Layout

The page is a fixed top header (`ContainerHeader`) over a
three-column body (`sidebar`, `ContainerRoomSvg` with the Konva
canvas, optional details). All modal dialogs (`newRoomDialog`,
`dialogSave`, `dialogQuestions`, `modalWorkspace`, `dialogQuickAdd`)
are siblings of the body. The CSS uses a single primary colour
variable (`--active: #0352a6`) and four responsive breakpoints
(900 / 783 / 650 / 405 px).

Sidebar tab structure (2026-07 redesign): the **Room** tab owns the
room-level sub-tabs — Room Setup (`#RoomSetup`), Default Walls
(`#DefaultWalls`), Background (`#BackgroundImage`), Settings
(`#SettingDetails`) — via `openSubTab2()`, which is scoped to the
clicked bar's `.tabcontent`. The **Details** tab (`#Item`) is a pure
item inspector with no sub-tab bar (`subTabItemDetails` no longer
exists; `tabItem.click()` alone surfaces the inspector, and
`#ItemDetails` keeps `.subtabcontent2` for styling/scroll-hints while
staying permanently visible). The `#controlButtons` toolbar carries a
Wall Builder toggle (`#btnWallBuilder` → `btnWallBuilderClicked()`;
active-state class synced inside `wallBuilderOn()` both branches so
the Equipment tile and Esc-exit paths stay consistent).

Two labels in there follow the mode, both from `applyMultiRoomModeUi()`
and both keyed on `overview` (multi-room floor plan mode with no Room
Part entered), which is the same switch behind `Floor name:` and
`Rotate Floor:`. It runs from the tail of `drawRoom()`, so entering and
leaving a Room Part both carry it.

| Element | Overview | Otherwise |
|---------|----------|-----------|
| `#subTabRoomSetup` | `Floor Setup` | `Room Setup` |
| The `4) ` on the Opacity row | shown | hidden |

The Opacity step number is a `<span class="bgFloorOnlySetting">`, the
same hook that hides steps 1, 2, 3 and 5 inside a Room Part. Opacity is
the one setting a Room Part may still change, so on its own the `4)`
numbered a list with no other numbers in it. **The row's `<label>` is a
flex container**, so that span computes to `display: block` and still
lays out on the line: do not read that as a wrapping bug.

### The coverage buttons on the floor plan

Camera, microphone, display and speaker coverage are per-room overlays, so
in the overview the four `#btnCamShadeToggle` / `#btnMicShadeToggle` /
`#btnDisplayDistance` / `#btnSpeakerShadeToggle` buttons are greyed by
`applyMultiRoomModeUi()` — **and stay clickable**, because a greyed control
that does nothing at all reads as broken. A press says where the overlays
actually live.

| Concern | Where |
|---------|-------|
| Why not `disabled` | The attribute drops the button out of the tab order and swallows the click, which is the one thing this needs to keep. `aria-disabled="true"` says the same to assistive tech while the press still lands, and `.coverageBtnDisabledMultiRoom` (opacity 0.5, grey text, greyed `.holdIndicator`) is what makes it LOOK disabled |
| Why the CSS may not say `pointer-events: none` | It used to, as a second lock on top of `disabled`. Both are gone: either one silently swallows the press before `coverageBlockedInFloorPlanMode()` can answer, and the button goes back to being mute |
| Where the guard sits | `coverageBlockedInFloorPlanMode(announce)`, checked at the top of BOTH listeners in `addButtonListeners()`. `pointerdown` returns silently (which also means the hold-to-multi-select timer never starts, so no device menu opens); `pointerup` is the one that raises the dialog, since announcing on both would give two dialogs for one click |
| Not gated behind "Don't show this again" | `alertDialog()`'s third argument is deliberately omitted. The dialog is the ONLY feedback a greyed button gives, so letting it be silenced restores the "this button does nothing" problem it exists to solve |
| The programmatic callers are untouched | The guard is on the buttons, not on `cameraCoverageVisible()` and friends, so the undo fast path and `applyAllLayerStates()` still drive the overlays freely |
| The tooltip already agreed | `applyMultiRoomModeUi()` swaps the hover text to `Not available in Multi-Room Floor Plan mode` in overview and restores `tip.dataset.defaultHtml` on the way out |

### Losing the last Room Part leaves Multi-Room mode

A design with no Room Parts left is a plain single room again, so it drops
out of Multi-Room Floor Plan Mode on its own: the coverage buttons come back
to life, `Floor` reverts to `Room`, `Floor Setup` to `Room Setup`,
`Floor name:` / `Rotate Floor:` / `Default Software Experience:` to their
room wording, and the Equipment menu is rebuilt with the full device set
instead of the overview's walls-and-Room-Parts subset.

**The self-heal lives at the top of `applyMultiRoomModeUi()`**, not at each
delete site: that one function is what paints every mode-dependent surface,
so clearing `roomObj.multiRoomFloorPlanMode` there means the entire pass
below reverts together and every route an item can leave by is covered at
once.

| Concern | Where |
|---------|-------|
| Why not gate on the sticky flag | The old check in `deleteTrNodes()` was `deletedRoomPart && roomObj.multiRoomFloorPlanMode && !roomObjHasRoomPart()`. **The flag does not ride the shareable URL**, so a design that arrived by link is in the mode purely because `roomObjHasRoomPart()` is true; its flag is already false, the guard never fired, `applyMultiRoomModeUi()` was never called, and the design sat wearing the Floor labels with no Room Part left to justify them. Confirmed live before the fix. `deleteTrNodes()` now calls `applyMultiRoomModeUi()` on ANY Room Part delete and lets it decide |
| Undo and redo | The fast path (`applyRoomObjDelta()`) never redraws, so it never reached `drawRoom()`'s tail where `applyMultiRoomModeUi()` normally runs — undoing or redoing across the first or last Room Part left the labels and buttons in the previous mode's dress. The orchestrator now calls it just before setting `document.title`. The fallback branch was always fine |
| Which routes this covers | Delete key and the toolbar Delete (`deleteTrNodes()`), undo/redo, and anything that redraws. A route that removes an item without either is still covered the moment the next `drawRoom()` runs |
| Restoring the flag | Nothing re-sets it here; adding a Room Part again runs `enterRoomFloorPlanModeOnFirstRoomPart()`, which sets it and shows the one-time explainer. Undo restores whatever the snapshot held, so undoing the delete puts both the part and the flag back |
| One Room Part is still Multi-Room | The mode ends only at zero. Deleting one of two leaves the design in the overview, which is right: it still has a Room Part to zoom into |
| The Settings toggle | `syncMultiRoomFloorPlanModeToggle()` is called alongside so `#multiRoomFloorPlanModeCheckBox` tracks the flag, even though `applyMultiRoomModeUi()` currently hides `#multiRoomFloorPlanModeDiv` outright |

The sub-tab bar is a fixed **336px at every viewport width** (measured at
1280, 760 and 400 — the sidebar does not scale), so the four labels have
to total under that or the bar goes to two rows and pushes the whole
panel down 28px on a tab that already scrolls. The current set is 304px.
`Background Image` reads better still but is 343px and wraps; it only
fits if `Default Walls` shortens to `Walls` (299px), which was the
reason not to, since the Equipment tab already has a Wall Builder and a
tab called `Walls` beside it reads as where walls are added. There is
about 32px of headroom, so a FIFTH sub-tab does not fit at any label
length and would need a different format rather than a second row.

See `notes/UI_LAYOUT.md` for the full layout map, key ID/class
tables, and breakpoint specifics. The actual source files
(`RoomCalculator.html`, `style.css`) are always the source of truth —
the notes file is a quick map.

---

## Workspace Designer Integration

The app exports to (and imports from) Cisco's Workspace Designer
using `workspaceKey` mappings in `js/items/workspaceKey.js`. Quick
coordinate mapping: VRC x = WD x, VRC y = WD z, VRC `data_zPosition`
= WD y, VRC degrees = `-1 * radians`.

See `notes/WORKSPACE_DESIGNER.md` for the per-item mapping conventions
and the VRC Group and CustomItem round-trip (the WD's own per-object
`"groupId"` plus the room-level `data.vrc.groups[]` and
`data.vrc.customItems[]` blocks).

---

## Parent Items (composite WD export)

A "Parent Item" is a single VRC item (e.g.
`genericSecurityCamera`) that has no native Workspace Designer object
type and is therefore exported as **multiple WD primitives**
(cylinder + sphere + box + ...) plus a metadata block in the WD JSON
that round-trips the original parent record. The parent itself lives
as a normal entry in `roomObj.items[]` — the composite-export
behaviour is purely a WD-layer concern. URL encoding,
`.vrc.json` import/export, undo/redo, copy/paste, layers, groups, and
custom items are all unaffected and require no special handling.

The mechanism is opt-in per device via two new fields in
`workspaceKey[deviceid]`:

```javascript
workspaceKey.genericSecurityCamera = {
    parentItem: true,
    childItemParts: [
        {
            data_deviceid: 'cylinder',
            x: 0.0025, y: 0.0025,
            width: 0.12, height: 0.12,
            rotation: 0,
            data_tilt: 0, data_slant: 0,
            data_zPosition: 0.05,
            data_vHeight: 0.05,
        },
        {
            data_deviceid: 'sphere',
            x: 0.0125, y: 0.0125,
            width: 0.1, height: 0.1,
            rotation: 0,
            data_zPosition: 0,
            data_vHeight: 0.1,
            data_fill: '#595959',
        },
    ],
};
```

Each entry in `childItemParts` is a flat VRC item template in
**meters**, with `x` / `y` as the offset from the parent's upper-left
corner in the parent's local (un-rotated) frame, and `width` / `height`
as the X / Y extents — exactly the convention `roomObj.items` already
uses. `rotation`, `data_zPosition`, `data_vHeight`, `data_tilt`,
`data_slant` are added to the parent's values at export time;
`data_fill`, `data_opacity`, `data_radius2`, `data_labelField` pass
through verbatim when present.

**A `cylinderPole` child part ignores its template `data_vHeight`.**
`isCeilingHungItem()` devices (`cylinderPole`, `wallStdHeader`,
`wallGlassHeader`, `boxdrop`) always derive their length as the
room's actual ceiling height minus their base z, the same rule that
applies to a standalone canvas instance (see "Ceiling Pole" below).
Inside a parentItem template this means the pole's length is NOT the
part's `data_vHeight`; it dynamically stretches to reach whatever
ceiling height the room actually has, so omit `data_vHeight` from a
`cylinderPole` part entirely (`workspaceKey.ceilingFan`'s pole is the
worked example). `pushParentItemChildren()`'s `supported` dispatch
list must include `'cylinderPole'` or the child is silently dropped
with a `console.warn` instead of exported.

### Round-trip flow

```mermaid
flowchart LR
    parentItem["roomObj.items entry<br/>data_deviceid: 'genericSecurityCamera'"]
    wsKey["workspaceKey.genericSecurityCamera<br/>parentItem: true<br/>childItemParts: [cylinder, sphere]"]
    parentBlock["data.vrc.parentItems[]<br/>full parent record (meters)"]
    children["customObjects[]<br/>cylinder + sphere<br/>each carries vrcParent: '&lt;parentUuid&gt;'"]
    wd["WD JSON file"]
    importDrop["Import: drop every wdItem with .vrcParent"]
    importRestore["Import: restore parents from data.vrc.parentItems[]"]
    rebuilt["roomObj.items entry<br/>(rebuilt with same id)"]

    parentItem --> wsKey
    wsKey -->|export| parentBlock
    wsKey -->|export| children
    parentBlock --> wd
    children --> wd
    wd --> importDrop
    wd --> importRestore
    importRestore --> rebuilt
```

### Wire shape — vrc-prefixed back-refs on each child

Each child WD object emitted via `pushParentItemChildren()` carries
two VRC-namespaced back-references:

| Per-child WD attribute | Source | Purpose |
|------------------------|--------|---------|
| `vrcParent` | `parent.id` (instance UUID) | Drop discriminator on import — every WD object with this attr is removed from `wdItems` BEFORE the workspaceKey scoring loop runs |
| `vrcParentDeviceId` | `parent.data_deviceid` | Optional second ref for human-readability and resilience to a missing `data.vrc.parentItems[]` block |

Both are vrc-prefixed because they are VRC-specific additions to a
WD top-level `customObjects[]` entry. The WD-team contract today
formally agrees only on `group` (the existing per-item Group ref);
anything else VRC writes onto a top-level customObjects entry that
ISN'T part of the agreed schema starts with `vrc` to protect against
collisions with future native WD attributes. (Pre-existing exceptions
`group`, `customItem`, `comment`, `layer` are locked in by prior
round-trips.)

The room-level metadata block lives at
`workspaceObj.data.vrc.parentItems[]` — already inside the
`data.vrc.*` namespace, so no additional prefix is required (mirror
of `data.vrc.groups[]` / `data.vrc.customItems[]` /
`data.vrc.vrcTexts[]`).

### Inheritance from parent → child

Each emitted child WD object inherits these attributes from the
parent so a layer hide / Group / CustomItem / hidden-in-Designer flag
applied to the parent flows to every WD primitive:

- `data_layerId` → emitted as `layerName` via `setLayerOnWorkspaceItem()`
- `data_groupId`, else `data_customItemId` → emitted as `groupId`
- `data_hiddenInDesigner` → emitted as `hidden: true`

### Parent anchor heuristic — UL vs. visual-center

`childItemParts` coordinates are documented as offsets from the
parent's **upper-left** corner in the parent's local (un-rotated)
frame. That convention works directly for **UL-anchored device
classes** — `parentGroup` of `tables` / `stageFloors` / `boxes` /
`rooms` — whose stored `(item.x, item.y)` is the upper-left corner.
**Center-anchored device classes** — `videoDevices` / `microphones` /
`chairs` / `displays` (including `genericSecurityCamera` and `room55`)
— are different: the canvas renders them with `offsetX = w/2` /
`offsetY = h/2` so the user's `(item.x, item.y)` is the **visual
centre** of the icon, not its upper-left.

> **The UL-vs-center decision keys off the device CLASS
> (`parentGroup`), NOT off whether the instance carries `width` /
> `height`.** This is the exact convention `partAnchorIsUL()` uses in
> `partAnchorIsUL()` in `js/render/customItemThumbnail.js`. An earlier cut keyed it off
> `parent.width != null`, which broke on reload: a center-anchored
> parent (e.g. `room55`, a `videoDevice`) has **no** `width` / `height`
> when freshly inserted but **gains** them after any canvas round-trip
> (page reload, undo/redo — `drawRoom()` → `canvasToJson()` reads the
> Konva node's width/height back into `roomObj.items`). The instance
> check therefore flipped the anchor from center to UL on the next
> export, shifting every child by ~half the extent (the "refresh
> breaks alignment" bug). The class-based check is reload-stable.

`pushParentItemChildren()` resolves both cases with a **pivot +
anchor-offset** model evaluated at the top of the function:

| Device class (`parentGroup`) | Effective extent | Pivot (rotation centre) | Anchor offset (local frame) |
|------------------------------|------------------|-------------------------|------------------------------|
| UL-anchored (`tables` / `stageFloors` / `boxes` / `rooms`) | the explicit `parent.width` / `parent.height` | `(parent.x, parent.y)` — the stored UL, which is also the rotation pivot | `(0, 0)` |
| Center-anchored (everything else: `videoDevices` / `microphones` / `chairs` / `displays`) | `parent.width` / `parent.height` if present, else `(allDeviceTypes[deviceid].width / 1000, allDeviceTypes[deviceid].depth / 1000)` (mm → m; `roomObj2` is already meters by this point because `convertToMeters()` ran on the clone before the bucket dispatch) | `(parent.x, parent.y)` — the stored centre, which is the rotation pivot for centre-anchored items | `(−effW/2, −effH/2)` |

Per child the world position is then:

```
localX = part.x + anchorOffX
localY = part.y + anchorOffY
worldX = pivotX + localX·cos(rot) − localY·sin(rot)
worldY = pivotY + localX·sin(rot) + localY·cos(rot)
```

**The anchor offset is part of the local vector and MUST be rotated
with it.** The first cut of this code subtracted `effW/2` / `effH/2`
in *world* axes (`parentULx = parent.x − effW/2`) and then rotated
only the part offset around that pre-shifted point. That happens to
be correct at rotation 0 but drifts every child by up to a half-extent
(~1–1.5 m on `room55`) at 90° / 180° / −90°, which is the
"only rotation 0 lines up" bug. Folding the anchor offset into the
local vector before the single rotation about the true pivot fixes
all four quadrants (verified against a `room55` parentItem stacked on
the equivalent CustomItem at rot 0 / 90 / 180 / −90: max error drops
from ~1.0–1.5 m to ~0.02–0.10 m, the residual being the by-eye
placement offset between the two stacked instances).

It also subsumes the earlier `genericSecurityCamera` ~62.5 mm offset
fix (centre-vs-UL). The model is parent-item-only — it does not
affect `VRC.io.workspaceDesignerExport.encodeWallItem()` for non-parent items, and the
CustomItem export path is untouched (CustomItem members are real
`roomObj.items` with their own absolute world coords, exported
directly).

### Authoring helper (test-mode-only)

Composing a new `childItemParts` block by hand is tedious — the
quickest path is to draft the layout as a CustomItem on the canvas,
save it to the Library, then convert. The Edit Custom Item dialog
(`#dialogCustomItemEdit`, opened via the ellipsis on a Quick Add
tile) carries a hidden orange button **"Copy as parentItem
template"** that copies a paste-ready snippet to the clipboard:

```javascript
workspaceKey.<idDerivedFromName> = {
    parentItem: true,
    childItemParts: [
        { data_deviceid: 'cylinder', x: ..., y: ..., width: ..., height: ..., rotation: ..., data_zPosition: ..., data_vHeight: ... },
        ...
    ],
};
```

Visibility is gated on `localStorage.getItem('test') === 'true'` —
the same test-mode flag set by appending `?test` to the URL (see the
`urlParams.has('test')` branch in the boot IIFE). The button is
rewired on every dialog open so the captured `baseId` always tracks
the clicked tile.

The conversion itself is essentially a field whitelist + JSON
pretty-print: the IDB library record's `customItemParts` array
already stores parts in **meters**, in the **CustomItem-local frame**
with **UL=0,0 origin** and **rotation normalized to (-180°, 180°]**
— exactly the convention `pushParentItemChildren()` expects. The
helper drops runtime-only fields the customItem exporter carries
(`data_diagonalInches`, `data_fovHidden`, `data_audioHidden`, etc.)
that parentItem children never use, slugifies the customItem name
into a JS-identifier device id, and writes the snippet via
`navigator.clipboard.writeText`. On clipboard failure (rare; permission
policy / non-secure context) the snippet is `console.info`-logged
and an `alertDialog` points the user there.

Two numeric normalizations run before serialization:

1. **`data_zPosition` is rebased so the lowest part sits at 0.** The
   helper finds the minimum `data_zPosition` across all parts and
   subtracts it from every part. Because `pushParentItemChildren()`
   ADDS the parent's `data_zPosition` back to every child on export,
   this hands the resting height to the user via the parent item:
   the parent's `data_zPosition` = 0 puts the assembly on the ground,
   and the device's `defaultVert` raises it on insert. Without this a
   tall layout authored near the ceiling (e.g. a ceiling fan) would
   export floating at its authored height no matter where it was
   dropped.

   **A part with no `data_zPosition` counts as 0 (the floor) in the
   minimum.** This is essential: a mixed assembly with base/stand
   parts at implicit 0 plus elevated parts (a panel at 0.85, a
   cylinder at 1.54) already rests on the floor, so `minZ` resolves to
   0 and NOTHING shifts — the vertical structure is preserved. The
   shift only fires when EVERY part carries an explicit elevation and
   none is at the floor (the ceiling-fan case). An earlier cut scanned
   only parts that carried an explicit numeric `data_zPosition`, which
   mis-computed the floor as the lowest *elevated* part and collapsed
   the panel/cylinder down onto the base boxes on export (the
   "everything renders flat" bug).
2. **`x`, `y`, `data_zPosition` are rounded to 4 decimal places** so
   the pasted template stays human-readable (other fields are left at
   full precision — width / height / rotation come straight from the
   record).

| Concern | Location |
|---------|----------|
| Button HTML | `#customItemEditCopyAsParentBtn` in `RoomCalculator.html` (next to `#customItemEditExportBtn` / `#customItemEditRemoveBtn`; `display: none` by default; orange `#ff8c00` background with black text and `#d97400` border) |
| Visibility wire-up | `openEditCustomItemDialog()` in `js/roomcalc.js` — toggles `display` based on `localStorage.getItem('test') === 'true'` on every open, then rewires `onclick` to the captured `baseId` |
| Conversion handler | `copyCustomItemAsParentTemplate(baseId)` in `js/roomcalc.js`, just below `openEditCustomItemDialog`. Reads from the Quick Add cache (`_customItemQuickAddRecordsCache`) when populated; falls back to a fresh `idbStore.customItemGet(baseId)`. Field whitelist mirrors the set read by `VRC.io.workspaceDesignerExportChildren.pushParentItemChildren()` |

### What is intentionally NOT in scope

- **URL / `.vrc.json` round-trip**: unchanged — the parent rides
  existing surfaces; children only exist in WD JSON exports.
- **Per-instance child overrides**: v1 children are pure templates.
  If the user wants a cone instead of a cylinder for the housing,
  they edit the workspaceKey definition (or add a sibling device id
  with a different template).
- **`data_color` propagation from parent to child**: out of scope; if
  a child needs a tunable color, parent-side overrides can be added
  later via an `inheritColor: true` flag on the part template.

### Implementation cross-reference

| Concern | Location |
|---------|----------|
| `workspaceKey` definition (new schema fields) | `parentItem: true` + `childItemParts: [...]` in `js/items/workspaceKey.js` |
| Export — pre-pass | `exportRoomObjToWorkspace()` in `js/roomcalc.js`, immediately after `const wdBuckets = VRC.state.roomItems.bucketItemsByParentGroup(roomObj2, allDeviceTypes)`. Walks every bucket; pulls flagged items out via `bucket.splice(i, 1)` BEFORE the per-bucket push runs |
| Export — children dispatcher | `VRC.io.workspaceDesignerExportChildren.pushParentItemChildren(parent, wsKey, context)`. Builds a synthetic VRC item per template part, then dispatches by class: **display-class children** (`allDeviceTypes[childId].parentGroup === 'displays'`) use `workspaceObjDisplayPush()`, which adapts `VRC.io.workspaceDesignerExport.encodeDisplayItem()` to emit the WD object; **wall-class children** (cylinder / sphere / cone / box / wall / columnRect / floor / carpet / stageFloor) go through `workspaceObjWallPush()`. Tags the just-pushed `customObjects[]` entry with `vrcParent` / `vrcParentDeviceId` after the push (outside the push helper so it stays parentItem-agnostic). Resolves the parent's effective UL anchor at the top — see "Parent anchor heuristic" above |
| Export — parent metadata builder | `VRC.io.workspaceDesignerExportChildren.buildParentItemExportRecord(item, context)`. Mirrors the `data.vrc.customItems[]` builder pattern; emits meters, VRC top-left, `layerName` for non-Default layer, optional pass-through fields (`data_tilt`, `data_slant`, `data_vHeight`, `data_fill`, `data_opacity`, `data_color`, `data_role`, `data_mount`, `data_hiddenInDesigner`, `data_labelField`) when present |
| Import — drop children | `workspaceDesignerImport.convertDocument()` scoring loop, immediately inside `if (wdItem) { ... }` at the top: `if (wdItem.vrcParent) { delete wdItems[i]; continue; }`. Runs BEFORE every other scoring guard so children never produce a `cylinder` / `sphere` VRC item |
| Import — restore parents | `workspaceDesignerImport.convertDocument()`, block immediately after the `data.vrc.dimensionLines` restore and BEFORE the `data.vrc.groups` / `data.vrc.customItems` restore (so the bundle-membership rebuild passes pick up the restored parent items). Resolves `layerName` via `workspaceDesignerImport.resolveImportLayerName()`, maps `group` → `data_groupId`, `customItem` → `data_customItemId` |

See `notes/WORKSPACE_DESIGNER.md` → "VRC Parent Item Round-Trip" for
the wire-shape table and additional context on the coordinate model.

---

## Ceiling Grid item (`ceilingGrid`)

`ceilingGrid` is a resizable `boxes`-class device rendered as a **single
`Konva.Shape`** whose `sceneFunc` strokes a grid of lines. It follows the
`cone` precedent for canvas/attribute wiring, participates in the
`configurableColor` / `wdOpacity` system (default black lines), and uses a
**hybrid** Workspace Designer round-trip (verbatim parent record in
`data.vrc.ceilingGrids[]` + one thin box per grid line in
`customObjects[]`).

### Geometry model
- Item `width` = horizontal extent, `height` = vertical (Y) extent.
  Default insert **6' × 8'** (`1.8288 m × 2.4384 m`, authored in meters
  in `insertTable()` and converted to feet by the existing feet-mode
  block — same physical size in both units).
- `data_gridWidth` (tile X spacing, default **2'** / `0.6 m`) → vertical
  lines spaced every `gridWidth` along X.
- `data_gridLength` (tile Y spacing, default **4'** / `1.2 m`) →
  horizontal lines spaced every `gridLength` along Y.
- `data_firstGridWidth` / `data_firstGridLength` (optional, current
  unit): size of the FIRST tile along each axis — the classic "cut
  tile at the wall" layout. When set (> 0), the first interior line
  lands at that offset and the rest continue at the regular spacing;
  blank or 0 means no override (regular spacing from the edge, exactly
  as before). Stored only when > 0; blanking the Details input deletes
  the attr.
- Both grid fields are stored in the **current unit** (like cone's
  `data_radius2`); `convertMetersFeet()` / `convertItemUnitBasedOnRatio()`
  / `convertToMeters()` toggle them. Defaults are unit-aware (feet → 2/4,
  meters → 0.6/1.2), seeded in `insertItemFromMenu()` so they survive the
  first `canvasToJson` cycle.
- Grid lines are a fixed **24 mm** wide: canvas `strokeWidth = 0.024 *
  unitScale` (pixels-per-meter); tile spacing uses `* scale`
  (pixels-per-current-unit). The `sceneFunc` reads `shape.data_gridWidth`
  / `shape.data_gridLength` (closure-stable, like the cone reads
  `shape.data_radius2`) and draws interior lines plus the closing right /
  bottom edges. A `hitFunc` fills the whole bounding rect so the user can
  click/drag anywhere inside the grid, not just on the thin lines.
- `defaultVert: 2500` (mm → **2.5 m**): new grids seed
  `data_zPosition = 2.5 m`, and **Z alone is the grid plane height** —
  the Details Height field is hidden for `ceilingGrid` (and `vheight`
  removed from `resizeable`). Legacy items that stored a
  `data_vHeight` still export at `z + vHeight`; `updateItem()` folds
  it into z and deletes it on the next edit. Each exported grid-line
  box has WD Y height = **0.05 m**.

### Insert / render / resize
- Device def lives in the `boxes` array (`id:'ceilingGrid'`, `key:'WS'`,
  `family:'resizeItem'`, `configurableColor:true`, `wdOpacity:true`,
  `defaultVert:2500`) and IS in `wallsMenu` (unlike cone).
- `insertItemFromMenu()` seeds the unit-aware grid defaults; `insertTable()`
  has the `Konva.Shape` `sceneFunc` branch; `enableCopyDelBtn()` enables
  all 8 resize anchors.
- **Auto layer**: every menu-inserted grid is assigned to a shared VRC
  layer named **Ceiling Grid** (found by exact name, created unlocked
  via `addLayer()` on first use — replaces the old insertMessages
  recommendation alert, which was removed from
  `js/items/menuItemsAndMessages.js`). A one-time `alertDialog` fires
  only when the layer is created, telling the user the grid was placed
  on the new layer and to lock it via the Layers tab. Paste / URL / WD
  / `.vrc.json` imports keep their own stored layer.

### Details panel
- `#itemGridWidthDiv` / `#itemGridLengthDiv` inputs sit just below
  `#itemRadius2Div`. `updateFormatDetails()` shows + populates them for
  `ceilingGrid` (and they are in the two group-details `hideIds` reset
  lists); Width / Length stay visible (the grid is a plain rectangle).
  `updateItem()` reads the two inputs into `item.data_gridWidth` /
  `item.data_gridLength`.

### Details panel — First Grid Width / First Grid Length
`#itemFirstGridWidthDiv` / `#itemFirstGridLengthDiv` sit in their own
row directly under the Grid Width / Length row (both in the two
group-details `hideIds` reset lists). Populate shows blank when the
attr is absent; `updateItem()` stores `> 0` values and DELETES the
attrs on blank / 0 (unlike gridWidth/Length, which only overwrite).

### Four-place rule (`data_gridWidth`, `data_gridLength`, `data_firstGridWidth`, `data_firstGridLength`)
Same four-place rule as `data_radius2` / `data_fill`: `insertTable()`
writer + `insertShapeItem()` → `updateNodeAttributes()` mirror;
`updateRoomObjFromTrNode()` push branch AND map-hit branch
(explicit-delete-on-absent); `copyToCanvasClipBoard()`. All four fields
are walked by both unit-conversion loops
(`convertItemUnitBasedOnRatio()` + `convertToMeters()`) and by the
`data.vrc.ceilingGrids[]` meters whitelist on WD export.

### URL encoding
New item prefix `WS`. Two 2-char per-item codes gated on
`data_deviceid === 'ceilingGrid'` (accumulated by the parser state
machine like `cd` / `ll`): `gw` = `data_gridWidth × 100`, `gl` =
`data_gridLength × 100` (current unit), plus `fw` / `fl` =
`data_firstGridWidth` / `data_firstGridLength × 100` (emitted only when
stored). `data_fill` / `data_opacity` ride the existing `u` / `v`
letters; `width` / `height` ride `c` / `e`.

### Workspace Designer round-trip (hybrid)
- **Export** — the `wdBuckets.boxes` dispatch routes `ceilingGrid` to
  `VRC.io.workspaceDesignerExportChildren.pushCeilingGridChildren(item, context)` instead of the single-box
  `workspaceObjWallPush`. That helper emits one thin box per grid line
  (`id: gridLines~v~<row>~<itemId>` for verticals, `gridLines~h~<row>~…`
  for horizontals; footprint 24 mm × extent; WD Y height 0.05 m; parent
  rotation/zPosition/layer/group/customItem/hidden inherited) via the
  shared `workspaceObjWallPush`. The parent record is written verbatim
  (meters, VRC top-left, `layerName`) to
  `workspaceObj.data.vrc.ceilingGrids[]`.
  - **Color rule:** each grid-line box emits `color` only when
    `item.data_fill` is set **and not** black (`#000000` / `black`);
    otherwise the colour is omitted so WD renders its default grey
    (trade-off: an explicit black pick reads as "no colour" on export).
    `data_opacity` rides along whenever set.
- **Import** — every `wdItem` whose `id` starts with `gridLines~` is
  dropped at the top of the scoring loop (next to the `vrcParent` drop),
  and each `data.vrc.ceilingGrids[]` entry is restored into
  `roomObj2.items` (resolving `layerName`) BEFORE the groups / customItems
  restore blocks.

### Out of scope
- `.vrc.json` round-trip needs no special handling (plain fields on
  `roomObj.items`). Undo/redo, Groups, CustomItems work automatically
  (single node, no full-redraw trigger).

---

## Certified Display item (`certifiedDisplay`)

`certifiedDisplay` is a `displays`-class device whose physical size is
**locked** to a Cisco-certified display model the user picks on insert.
The catalogue lives in `js/items/certifiedDisplays.js`
(`window.VRC.certifiedDisplays`, aliased as the `certifiedDisplays`
const in `roomcalc.js`).

### Catalogue data shape (`certifiedDisplays.js`)

```javascript
{ index: 0, size: 43, model: 'samsung-qmc-43', aspect: '16:9', name: 'Samsung QMC 43' }
```

- `index` = array position. **APPEND-ONLY**: never reorder or remove
  entries — `data_certifiedDisplayIndex` (and the URL `cd<index>` code)
  reference entries by position, so a reorder/removal resolves
  previously-saved URLs / `.vrc.json` files to the wrong (or a missing)
  display. Only append new entries at the end.
- `size` = diagonal inches; locks `data_diagonalInches` and the canvas size.
- `model` / `aspect` = Workspace Designer attributes (round-tripped via WD JSON).
- `name` = picker label; the read rule is `name || model` (helper
  `certifiedDisplayLabel(entry)`).

### Source of truth: `data_certifiedDisplayIndex`

The per-item attribute `data_certifiedDisplayIndex` (a number) is the
source of truth. `model` / `size` / `aspect` are **derived** from
`certifiedDisplays[index]` at render / URL-encode / WD-export time —
they are NOT stored on `roomObj.items`. `data_diagonalInches` IS stored
(backfilled from the entry's `size`) because the existing display
render path reads it; it is treated as locked and the Details-panel
diagonal field is hidden.

### Insert flow (picker modal)

- `certifiedDisplay` is in the `displaysMenu` and the Item-Type
  dropdown. Its device `key` is `DK` (was a `DA` collision with
  `displaySngl`).
- `insertItemFromMenu()` has an early branch: when
  `data_deviceid === 'certifiedDisplay'` and no index is set yet, it
  calls `openCertifiedDisplayDialog(attrs)` and returns (mirror of the
  cameras' `rolesDialog` flow). `openCertifiedDisplayDialog()` **reuses
  the shared `roleSelectionDialog`** (the same button-list dialog the
  cameras' "How do you want to use the camera?" prompt uses) — NOT a
  dropdown. It sets `#headerRoleSelection` to "Select a Certified
  Display", clears `#roleSelection`, and renders one `.roleSelectButton`
  per catalogue entry (label via `certifiedDisplayLabel`). Clicking a
  button stamps the picked index + locked size
  (`applyCertifiedDisplayIndexToAttrs`), closes the dialog, defaults
  `data_role` to Single Screen (index 0), then completes the insert
  (`finishCertifiedDisplayInsert`). Closing the dialog without a pick
  aborts the insert.
- Paste / `.vrc.json` / URL / WD import bypass the modal (they don't go
  through `insertItemFromMenu()`); the `data_certifiedDisplayIndex` guard
  also lets a programmatic caller pre-set the index to skip the dialog.

### Details panel

`certifiedDisplayDiv` / `certifiedDisplaySelect` sits just below the
Item-Type dropdown. `updateFormatDetails()` shows + populates it for
`certifiedDisplay` (and hides it otherwise; it is also in the two
group-details `hideIds` reset lists). `itemDiagonalTvDiv` is hidden for
`certifiedDisplay` (the same regex exclusion as `brdPro|boardPro|webexDesk`).
`updateItem()` resolves the index from the dropdown when it's the active
control, else the item's existing index, else the first catalogue entry,
then calls `applyCertifiedDisplayIndexToAttrs()` to override
`data_diagonalInches` with the locked size. `data_role` is left as-is, so
switching an existing display to `certifiedDisplay` via the Item-Type
dropdown **preserves the previously-picked screen role** (fresh inserts
default to Single Screen).

### Four-place rule for `data_certifiedDisplayIndex`

| Location | Function | Done? |
|----------|----------|-------|
| `insertShapeItem()` → `updateNodeAttributes()` | `node.data_certifiedDisplayIndex = attrs.data_certifiedDisplayIndex ?? null` | ✓ |
| `updateRoomObjFromTrNode()` | push branch + map-hit branch (explicit-delete-on-absent) | ✓ |
| `copyToCanvasClipBoard()` | carried on `newAttr` for copy/paste/duplicate | ✓ |

### URL encoding — the 2-char `cd` code

All single lowercase letters are taken, and `g` (`data_diagonalInches`)
is redundant for `certifiedDisplay` (derivable from the index). The
index uses a dedicated **2-char code `cd`**, handled like the existing
`ll` layer code. `shareableUrl.parseTokens()` accumulates consecutive
lowercase letters into one key, so `cd<index>` parses
cleanly as long as the token carries its own number (it always does).

- Encoder (`VRC.io.shareableUrl.encodeItem`): for `certifiedDisplay`, emit
  `cd<index>` and SKIP the `g` emission.
- Decoder (`VRC.io.shareableUrlState.applyItemToken()`): on `item.cd`, set
  `data_certifiedDisplayIndex` and backfill `data_diagonalInches` from
  `certifiedDisplays[index].size`.

### Workspace Designer round-trip

- `workspaceKey.certifiedDisplay = { objectType: 'screen', yOffset: -0.01 }`.
- **Export** (`VRC.io.workspaceDesignerExport.encodeDisplayItem()`, called by `workspaceObjDisplayPush()`): looks up
  `certifiedDisplays[data_certifiedDisplayIndex]` and sets
  `workspaceItem.model` / `aspect` / `size`. Because the size is locked
  to the model, the `validateDisplaySizeAndModel()` guard passes and the
  `model` survives.
- **Import**: a post-scoring override in the scoring loop (next to the
  cone `cylinder+radius2` override) reroutes `objectType === 'screen'`
  with a known `model` to `candidateKeyName = 'certifiedDisplay'`;
  `workspaceDesignerImport.convertItem()` then resolves the index from the model, locks
  the diagonal to the entry's size, and clears `model` / `aspect` so they
  don't survive into `roomObj.items`.

### `.vrc.json`

No special handling — `data_certifiedDisplayIndex` is a plain field on
`roomObj.items`.

---

## Custom Window Wall (`wallCustomWindow`) + Window Editor

A `wallBox`-family wall (key `WY`, fixed 0.10 m thickness like `wallStd`,
`configurableColor` + `wdOpacity` for the solid portions) that carries an
editable list of windows and door/window frames along its run:
`item.data_customWindows = [{ id, type, distFromLeft, width, height,
baseZ, data_fill?, data_opacity? }]`, all in current unit. `type` is
`'window' | 'windowFrame' | 'doorFrame'`. No rotation field — frames
never rotate independently of the wall.

**Item-Type dropdown**: `wallCustomWindow` shares `deviceGroups[4]`
with `wallGlass` / `wallWindow` / `wallStd` in `updateDevicesDropDown()`
— switching a plain wall to Custom Window Wall (or back) via the
Details panel's Item-Type dropdown just swaps `data_deviceid` in
place, same as any other group swap.

**Converting AWAY from `wallCustomWindow` discards
`data_customWindows`, and converting back gives an empty wall.** Only
the `wallCustomWindow` branch of `insertTable()` puts
`data_customWindows` on the Konva node, so a rebuilt `wallStd` node
carries none, and `updateRoomObjFromTrNode()`'s delete-on-absent
map-hit branch then drops it from the item. Undo recovers it. (An
earlier version of this doc claimed the array "rides along harmlessly
... if the user switches away and back" — it does not. That impression
came from the `#customWindowsData` bug below, which happened to hand
the same list back in that one sequence.)

**Footgun — the hidden `#customWindowsData` mirror must be synced for
EVERY selected item, not just custom window walls.** `updateItem()`
reads that field whenever the Item-Type dropdown currently reads
`wallCustomWindow`, so any list left sitting in it gets adopted.
`updateFormatDetails()` originally wrote the mirror only inside its
`isCustomWindowWall` branch, which meant selecting a plain wall left
the *previous* custom window wall's JSON in the field — and converting
that plain wall via the Item-Type dropdown silently gave it a copy of
the other wall's windows and doorways (confirmed live, then fixed).
The sync now runs unconditionally from `shape.data_customWindows || []`,
so a fresh wall reads `[]`. Any future control that mirrors per-item
state into a shared hidden field needs the same treatment: **clear it
on every selection change, not only when the field is relevant.**

**Solid wall segments are DERIVED, never stored.** `VRC.state.customWindowWalls.computeSegments(runUnit, windows)` in
`js/state/customWindowWalls.js` sorts
the array by `distFromLeft` and returns the ordered list of spans —
solid gaps plus each window/frame span — shared by the canvas
`sceneFunc` and the WD export child builder so both always agree.

### Door Frame vs Window Frame

Both are literal holes (no WD wall object) in their `[baseZ, baseZ +
height]` band. The only difference: **Door Frame locks `baseZ = 0`**
(no solid segment below it, open to the floor) — "same as a Window
Frame except no bottom wall." Window Frame keeps solid wall above
*and* below its opening, same as Window; only `type: 'window'` gets a
translucent WD wall object in that band, default `data_fill =
'#2FA6C0'` / `data_opacity = 0.15`. The Window Editor UI (below)
labels `type: 'doorFrame'` as **"Open Doorway"** — display text only,
the wire-format `type` value is unchanged for compatibility.

**Window glass thickness**: the WD glass piece is always **0.04 m**
thick regardless of the wall's own thickness, centered on the wall's
mid-thickness plane (`pushCustomWindowWallChildren()`'s
`WINDOW_GLASS_WIDTH_M` constant + a `localXOffset = (wallThickness -
0.04) / 2` passed into `pushPiece()`/`worldFromLocal()`). Solid
segments and window/door jambs stay flush with the wall's full
thickness (`localXOffset = 0`, the default). Because
`VRC.io.workspaceDesignerExport.encodeWallItem()` positions boxes by CENTER
(`getItemCenter()`), a symmetric offset-and-narrow like this produces
the *same* `position[0]`/center as a full-thickness piece at the same
run-offset — don't mistake matching center coordinates for "the
offset did nothing"; the thinner `length` field (in
`VRC.io.workspaceDesignerExport.encodeWallItem()`, `workspaceItem.length = item.width` —
WD's `length` is the thickness axis, WD's `width` is the run-length
axis; the two are swapped relative to what the names suggest) is what
actually carries the gap. For the default 0.10 m
wall this yields exactly the requested 0.03 m gap on each face; for a
resized wall (`wallCustomWindow` has `resizeable: ['depth', ...]`,
so thickness is user-adjustable) the gap stays symmetric rather than
assuming a fixed 0.10 m.

### Canvas rendering (2D top-view indicator only)

`insertTable()`'s `wallCustomWindow` branch draws the derived segments
as sequential filled rects along the local Y axis (the wall's run):
solid gaps in the device's normal wall color (`data_fill || 'gray'`),
any window/frame span in solid black — an undifferentiated quick
visual (the real editing surfaces the type). **Footgun**: the
sceneFunc paints per-segment colors with raw `ctx.fillStyle` / `fill()`
calls, which draw on the scene canvas only — unlike
`ctx.fillStrokeShape(shape)`, they do **not** register a hit region.
Without an explicit `hitFunc` (a full-footprint rect via
`fillStrokeShape`, same fix `ceilingGrid` needed), the item cannot be
clicked, dragged, or double-clicked at all. Always pair a multi-color
custom `sceneFunc` with an explicit `hitFunc`.

### Four-place rule + unit conversion

Same `structuredClone()` pattern as `data_roomSurfaces` at all four
sites (`insertTable()` writer, `updateNodeAttributes()` mirror,
`updateRoomObjFromTrNode()` push + map-hit delete-on-absent,
`copyToCanvasClipBoard()` — the clipboard copy also mints fresh
`crypto.randomUUID()`s for every sub-record so pasted/duplicated walls
don't share array references). The array's four numeric fields
(`distFromLeft`, `width`, `height`, `baseZ`) are also walked in BOTH
unit-conversion loops: `convertItemUnitBasedOnRatio()` (roomcalc.js,
feet/meters toggle) and `convertToMeters()` (`js/util/units.js`, WD
export path) — a new per-item array field needs both, not just one.

### Orphaned records after shortening the wall (export-time pruning only)

Resizing a `wallCustomWindow` shorter than a `distFromLeft` already on
it does NOT delete that record — `data_customWindows` is edited
exclusively through the Window Editor, and the main canvas resize
handle has no view into per-record geometry to reconcile against. The
stale record is harmless on the canvas itself:
`VRC.state.customWindowWalls.computeSegments()` already clamps `start`/`end` to
`[0, runUnit]`, so a record with `distFromLeft >= runUnit` (the item's
current `height`) contributes a zero-length segment and is invisible
in both the 2D sceneFunc and the WD child-segment export. But it still
rides along as dead data forever once the wall is shortened again
after being lengthened, or if the room is inspected via `.vrc.json` /
the Window Editor's own record list.

`VRC.state.customWindowWalls.pruneForExport(items)` in
`js/state/customWindowWalls.js` drops any
`data_customWindows` record whose `distFromLeft >= item.height` —
the same "invisible" test the segment builder already applies,
made explicit and run once at read time instead of live-editing the
canvas. It's non-destructive: returns the same array reference
untouched when nothing needs pruning, otherwise a new array with only
the affected `wallCustomWindow` items shallow-cloned (`{ ...item,
data_customWindows: pruned }`) so a caller holding a live reference to
`roomObj.items` is never mutated as a side effect of a read-only
export. Called from two places, both read paths, neither of which
touches the live canvas or `roomObj`:

- `createShareableLink()`, on `linkSrc.items` right after
  `buildRoomModeLinkSource()` — this matters because the non-room-part
  branch of that function returns `items: roomObj.items` by reference,
  not a clone, so mutating in place there would have silently edited
  the live room.
- `buildRoomObjJsonPayload()` (the `.vrc.json` download / save path),
  on `roomObj2.items` right after the `structuredClone(roomObj)` —
  already a clone by that point, so this call is just for consistency
  with the shareable-link call site rather than a mutation-safety
  requirement.

Deliberately NOT pruned inside the Window Editor or on a live canvas
resize: the record is only "orphaned," not lost, while the wall is
short, and lengthening the wall back out restores it exactly where it
was. Pruning is a read-time cleanup for the two artifacts that leave
the app (a shared link, a saved file), not a live-editing behavior.

### URL encoding — `cw`, a tilde-wrapped compact blob

Unlike every other per-item field, the whole array travels as **one
token**: `cw~<compact tokens>~`, gated on `data_deviceid ===
'wallCustomWindow'`. This reuses the same free-form tilde mechanism
`data_labelField`'s bare `~text~` uses (the `shareableUrl.parseTokens()`
tokenizer's `OpenLowLetterTilde` state accumulates ANY lowercase-letter
key immediately followed by `~...~` into the token record as a raw
string, not `text`-specific, just keyed under `cw` instead of the
reserved bare tilde slot. This was the right call over inventing
per-sub-field letters (`r`'s space-separated-number scheme can't carry
JSON's `{`, `"`, `:`, `,`) or a room-level `H{n}`-style array (that
pattern fits Groups/CustomItems' 1-record-to-many-items membership
model; a `data_customWindows` array is owned 1:1 by a single item, so
keeping it directly on the item is simpler and avoids inventing
`_urlNum` bookkeeping for a list that's never shared).

**The blob's CONTENTS are a compact per-record token format, not
JSON** (a follow-up: the original `JSON.stringify` + `encodeURIComponent`
blob cost ~150–250+ chars PER RECORD — full UUID, JSON punctuation,
spelled-out field/type names — the dominant contributor to a Custom
Window Wall shareable link's length). `encodeCustomWindowsCompact()` /
`decodeCustomWindowsToken()` / `decodeCustomWindowsCompact()` (js/
roomcalc.js, next to `hexToUrlRgb()`/`urlRgbToHex()`) implement it.
Mimics the outer `x=` link's own conventions: each record is a
self-delimiting UPPERCASE type letter (`W`=window, `F`=windowFrame/
"Open Window", `D`=doorFrame/"Open Doorway") followed by the IMPLICIT
first number (`distFromLeft × 100`, bare digits, matching the outer
per-item x-position convention), then lowercase-lettered fields reusing
the SAME letters the outer format already uses for the same concepts:
`c`=width×100, `e`=height×100, `b`=baseZ×100 (omitted for `D` — always
0), `u`=fill as the outer format's 9-digit zero-padded RGB triple
(shares `hexToUrlRgb()`/`urlRgbToHex()` with the item-level `u` code),
`v`=opacity×100 (`u`/`v` only emitted when non-default, same rule every
other letter follows). **No id** — a record's `id` is a pure
client-side UI tracking key (used only for selection inside a single
Window Editor session; nothing else references it, not even the WD
JSON export's child piece ids, which key off the PARENT wall's id) and
is freely regenerated with `crypto.randomUUID()` on decode. Records
concatenate with NO separator — a fresh uppercase `W`/`F`/`D`
unambiguously starts the next record, same as the outer tokenizer
already treating an uppercase letter as an item boundary. Pure
alphanumeric, so unlike the JSON blob it needs no
`encodeURIComponent`/`+`-escaping at all. Confirmed live: the user's
own worked example (one window, default fill/opacity) shrank from a
~215-char `cw~...~` token to `cw~W100c328e492b200~` (21 chars).

**Backward compatibility**: `decodeCustomWindowsToken()` auto-detects
which format a `cw` value is in — the legacy JSON blob always decodes
(via `decodeURIComponent`) to a string starting with `[`; the compact
format always starts with an uppercase `W`/`F`/`D`. Links saved before
this change (the feature isn't in production yet, but test links
already existed) keep loading correctly through the legacy `JSON.parse`
branch; the encoder always emits the new compact format going forward.
Confirmed live in both directions: a legacy link still restores its
records correctly (through the normal unit-conversion pipeline, same as
any other item — no special-casing needed there), and a link containing
the SAME data encoded either way produces byte-identical
`data_customWindows` after decode (modulo the regenerated `id` and the
±1 cm/±1% rounding the ×100 integer encoding already applies to every
other item's dimensions in this app).

See `notes/URL_ENCODING.md` → "Custom Window Wall (`cw`) compact
encoding" for the full format table and worked examples.

### Workspace Designer round-trip (hybrid, mirrors Ceiling Grid)

- **Parent record**: `data.vrc.customWindowWalls[]` — the item
  round-trips verbatim (meters, `layerName` for non-Default layer,
  including the full `data_customWindows` array converted to meters).
  Source of truth for lossless round-trip.
- **Children**: `VRC.io.workspaceDesignerExportChildren.pushCustomWindowWallChildren(parent, context)`
  walks `VRC.state.customWindowWalls.computeSegments()` and pushes each span via the
  shared `workspaceObjWallPush()` with a synthetic `wallStd`-typed
  item. A window/frame band can yield up to 3 children: solid-below
  (skipped when `baseZ === 0` — this is what makes Door Frame's "no
  bottom wall" rule work with zero special-casing beyond forcing
  `baseZ`), solid-above, and — window only — the tinted glass piece
  itself. A solid gap segment yields exactly 1 full-height child. Every
  child id is prefixed `customWindow~<row>~<itemId>`, dropped on
  import in the scoring loop (same pattern as `gridLines~`).
- **Dispatch**: the `wallCustomWindow` check in the `wdBuckets.tables`
  loop MUST come before the generic `data_deviceid.startsWith('wall')`
  branch — `wallCustomWindow` also starts with `'wall'`, so without
  this ordering it would fall through to a single plain wall export
  and lose the whole window list.
- **Import restore**: `data.vrc.customWindowWalls[]` restored into
  `roomObj2.items` before the groups/customItems restore blocks (same
  ordering rule as every other `data.vrc.*` metadata block).

### Window Editor (`js/windowEditor/`)

Lazy-loaded mini-app for editing `data_customWindows`, architecturally
identical to the Path Editor (`js/pathEditor/`): a `<dialog>`-based
modal with its own Konva stage, `window.VRC.windowEditor = { open(opts)
}`, loaded via `loadScriptOnce(VRC.constants.SCRIPT_WINDOW_EDITOR)`
from `openWindowEditor()` in `js/roomcalc.js` (mirrors
`openSvgPathEditor()`: resolves the item, converts to meters going in,
writes the result back through the Details-field + `updateItem()`
pipeline — Wall Height into the existing `#itemVheight` field, the
window list into a hidden `#customWindowsData` JSON mirror that
`updateItem()` reads into `item.data_customWindows`). Opened from the
Details panel's `Edit Windows...` button (`#editWindowsDiv`, gated on
`data_deviceid === 'wallCustomWindow'`).

**Coordinate model**: an ELEVATION view, internally always in meters
regardless of the room's display unit — X = distance along the wall's
run, Y = Z-elevation measured DOWN FROM THE CEILING (`canvasY =
wallHeightM - elevationZ`) so the floor sits at the bottom edge of the
wall outline and the ceiling at the top, matching Konva's y-down
convention. Each record keeps the wire field names
(`distFromLeft`/`width`/`height`/`baseZ`); only the Konva rect's `y` /
`height` are the ceiling-relative flip, computed at render time by
`zToCanvasY()` / `canvasYToZ()`.

**Unit-aware display (`opts.unit`)**: `openWindowEditor()` passes
`unit: roomObj.unit` alongside the meters geometry. The Konva model,
`neighborBounds`, drag/resize clamps, and defaults all stay in meters
exactly as before — only the five sidebar text fields (Wall Height,
Width, Height, Base Elevation, Distance to Left) and their unit-suffix
spans convert on populate (`roundDisplay()`/`mToDisplay()`) and parse
on apply (`displayToM()`), via `toMeters = unit==='feet' ? 1/3.28084 :
1`. This keeps every geometry function unit-agnostic while showing
feet when the room is in feet mode. (Path Editor, by contrast, is
deliberately always-meters with no unit-aware display — that
precedent does not apply here; the Window Editor's numbers are
real-world wall dimensions the user types directly, so this editor
got the unit-aware treatment on explicit request.)

**Exclusive horizontal slices, no vertical constraint**: every record
occupies an exclusive `[distFromLeft, distFromLeft + width)` span
(`neighborBounds(id)` finds the immediate left/right neighbor edges
from the sorted list). Dragging is clamped via Konva's `dragBoundFunc`
(converts the prospective ABSOLUTE — i.e. stage-zoom/pan-inclusive —
position back to meters via the inverse stage transform, clamps, then
re-projects to absolute pixels so the clamp stays correct at any zoom
level); resizing via the Transformer's `boundBoxFunc`. Vertical
position/size is unconstrained apart from staying within `[0,
wallHeightM]` — EXCEPT an Open Doorway (`type: 'doorFrame'`), whose
bottom is permanently pinned to the floor: see "Open Doorway floor
pin" below. No rotation (`rotateEnabled: false`, `Transformer` has no
rotate anchor).

**Open Doorway floor pin.** Earlier builds only enforced `baseZ = 0`
in the text-field path (`applyFieldsToSelection()`); the DRAG path
recomputed `baseZ` from the rect's live Y position with no type check,
so a doorway could be dragged up off the floor. Fixed two ways, both
in `windowEditor.js`: (1) `makeDragBoundFunc()` hard-codes `clampedY =
wallHeightM - rec.height` for `type === 'doorFrame'`, skipping the
normal `[0, wallHeightM - height]` clamp entirely — the doorway can
only slide horizontally. (2) `selectWindow()` sets
`tr.enabledAnchors([...])` to a doorway-specific list with no
`bottom-*` entries, so there is no resize handle that could pull the
bottom edge up either (Konva keeps the anchor nodes in the tree with
`visible(false)` rather than removing them — confirmed live, not a
guess). Because only top/middle anchors remain, a height resize always
moves the TOP edge and leaves the already-floor-pinned bottom
untouched, so `transformend`'s generic `baseZ =
canvasYToZ(rect.y()+rect.height())` recompute naturally lands back on
0 with no extra type branch needed. `open()` also defensively snaps
any doorway record's `baseZ` back to 0 on load, in case a room saved
before this fix carries a stale non-zero value.

**Snap to Objects** (toolbar checkbox, `#vrcweSnapToggle`, ON by
default, `snapEnabled` persists for the page session). Mirrors the
main VRC's snap-to-objects concept but scoped to this 2D elevation
view: `collectSnapCandidatesX/Y(excludeId)` gather the wall ends plus
every OTHER record's edges (left/right in X; ceiling-relative top/
bottom in Y), and `nearestSnap(value, candidates, thresholdM)` picks
the closest one within `SNAP_PX / stage.scaleX()` meters. Wired into
both `makeDragBoundFunc()` (snap-then-reclamp against the neighbor
bounds, so a snap can never violate the exclusive-slice rule) and
`transformerBoundBoxFunc()` (snaps only the edges that actually moved
vs. `oldBox`, so a doorway's disabled bottom edge is never snap-
eligible — no extra type check needed, same "structurally impossible"
pattern as the floor pin). A magenta dashed guide line is drawn on a
dedicated top-most `snapLayer` while a snap is active
(`drawSnapGuides(x, y)`), cleared on `dragend`/`transformend`.

**Toolbar**: Insert Window / Insert Open Window / Insert Open Doorway,
Copy / Paste / Duplicate / Delete (also Ctrl+C / Ctrl+V / Ctrl+D /
Delete keys), Undo / Redo (local snapshot stack, same 100-entry-cap
model as Path Editor's, forgotten on close), zoom +/− buttons, the
Snap to Objects checkbox, drag to pan, scroll to zoom.

**An open Workspace Designer follows the edit.** `opts.onChange(result)`
carries the same payload `onClose` does and fires on each settled change,
so the 3D view rebuilds the wall while the editor is still up rather than
only once it closes.

| Concern | Where |
|---------|-------|
| Settled, not per frame | `commitChange()` (= `refreshAll()` + `notifyChange()`) replaces the bare `refreshAll()` at every mutation site, plus the rects' own `dragend` and `transformend`. The caller's answer to one of these is a whole WD export, which is far too much to run on each frame of a drag. `notifyChange()` coalesces on a 120 ms timer on top of that |
| Why `refreshAll()` is still called directly in two places | A window resize and the first fit both re-render, and neither is an edit |
| It is NOT `updateItem()` | That rebuilds the Konva node and spends an undo step, and a session in the editor is meant to be one step. The glue writes `data_customWindows` and `data_vHeight` straight onto the roomObj item and mirrors them onto the node, which is enough: the WD export reads `roomObj`, and the 2D `sceneFunc` reads the node's own `data_customWindows` at draw time. Confirmed live: a whole session of inserts, a delete and a drag still lands as exactly one undo entry |
| Nothing listening, nothing done | `isWorkspaceViewOpen()` (a window that is open, the test iframe, or the split view) gates the whole handler, so with no 3D view up the editor behaves exactly as it did: `roomObj` is untouched until Close. `postMessageToWorkspacNow()` builds the entire export before it checks, which is fine once per redraw and not fine while somebody is dragging |
| Undo and redo report too | They are edits from the 3D view's point of view, so both go through `commitChange()` |

**Right-click puts the item where the pointer is.** The toolbar's Insert
buttons hunt for the first gap that fits, which is the wrong answer when
the user already knows where the window goes. `#vrcweCtxMenu` (Copy,
Paste, and the three Inserts) opens on the stage's `contextmenu` and
remembers the wall-run position it was opened at (`ctxMenuX`);
`placeAtPointer()` then CENTRES the item there, clamped into the gap that
position sits in.

| Concern | Where |
|---------|-------|
| What decides the enabled entries | `recordAtX()`, a COLUMN test rather than a hit test. The wall is sliced exclusively along its run, so the whole column above and below a window is spoken for: pointing anywhere in it offers Copy and nothing else, which is the same answer the user would get from the window itself. In an open gap the three Inserts are live and Copy is not, since there is nothing under the pointer to copy |
| Copy also selects | Right-clicking a window selects it before the menu opens, so the side panel names what Copy just took |
| Paste | Enabled only in a gap, and only with something on the clipboard. It narrows to the gap exactly as the toolbar's does, through the same `placeWithNarrowConfirm()` |
| Nothing to place into | `placeAtPointer()` refuses a gap of `MIN_DIM_M` or less with `showMessageDialog()` rather than the toolbar's `alertNoRoom()` hint. The hint bar is at the top of the window and the answer is about the spot the user just clicked on, so it says so where they are looking. Same `<dialog>` as the confirm, Cancel hidden and the button reading OK |
| It has to be a CHILD of the editor dialog | A modal `<dialog>` renders in the browser's top layer, which beats any z-index outside its own subtree. The same rule sent the shared colour picker behind the editor (see `openColorPickerForSelection`), so the menu is built inside `dlg` and positioned `fixed`. Confirmed live with `elementFromPoint` on the Copy button |
| Placed by measurement | Shown at the pointer, then clamped to the viewport from its own measured box, so a right click in the bottom right corner does not put half the menu off screen |
| Ways out | An action, a press anywhere else (a CAPTURE-phase `pointerdown` on `document`, so the press closes the menu before the stage starts a pan under it), a zoom, a pan, or Escape. Escape is taken at the top of `handleEditorKeydown` and returns, or the editor's own Escape branch would close the whole editor along with the menu |

**Keyboard**: Ctrl+C / Ctrl+V / Ctrl+D / Delete, Ctrl+Z / Shift+Ctrl+Z /
Ctrl+Y, Escape, and the four arrows.

| Concern | Where |
|---------|-------|
| Ctrl+V aims at the pointer | A keyboard paste has no event of its own to read a position from, so `hoverX` (the stage's `mousemove`, cleared on `mouseleave`) stands in for one. Where the pointer is resting cannot take the item, it falls back to the ordinary gap search rather than refusing: a shortcut that does nothing is worse than one that places it somewhere sensible. That is what `placeAtPointer`'s `onNoRoom` is for — the right-click menu passes nothing and gets the message instead, since the user aimed at that spot deliberately |
| Arrows move the selection | `nudgeSelection()`, clamped exactly as a drag is: inside the neighbouring records horizontally, inside the wall vertically, and an Open Doorway stays on the floor. The step is in the room's own unit, 0.1 ft or 0.05 m, times ten with Shift |
| One undo entry per run | `NUDGE_UNDO_GAP_MS` (700 ms) coalesces a run of presses, the same shape as the Path Editor's typing, or holding an arrow down would fill the stack. Confirmed live: six quick presses undo as one, two presses a second apart undo separately |
| Not while typing | Every one of these is gated on the focused element not being an `INPUT`, so an arrow in the Width box still moves the caret |

**Auto-narrow + Cancel/Continue confirm** (`fitAndPlace()` /
`placeWithNarrowConfirm()`, shared by Insert, Paste, and Duplicate).
Earlier builds failed outright ("no room" hint) whenever nothing was
wide enough for the new item's natural size. Now: `firstAvailableGap()`
still wins when something fits at full size; otherwise
`largestAvailableGap()` narrows the request to the widest open gap
instead of refusing. If that narrowed width drops under
`NARROW_CONFIRM_THRESHOLD_M` (0.5 m, a fixed physical threshold
regardless of display unit), a small Cancel/Continue `<dialog>`
(`showConfirmDialog()`) gates the placement, its message formatted in
the room's current unit via `formatLenForMsg()`.

**It asks only when the item was actually made smaller.** The gate is
`width < desiredWidth` AND under the threshold, not the final width on
its own. Gating on the width alone was wrong in a way that fired
constantly: an item that is **narrow by nature** — a copied or
duplicated 0.3 m window — fits a wide-open wall perfectly and was still
asked about every single time, with a message that reported its own
width back as the space available ("Only 0.97 ft of space is available
here", on an empty 20 ft wall). Every caller therefore passes its
desired width as the fourth argument, and the message now names both
numbers. Confirmed live: pasting and duplicating a 0.97 ft window on an
open wall is silent, while squeezing a full 3.28 ft window into a
0.98 ft gap still asks.

The confirm dialog is appended to
`document.body` — a SIBLING of the main editor `dlg`, never a child —
mirroring Path Editor's `#vrcpeDrawChoice` precedent: the main dialog's
own keydown handler treats Escape as "apply and close the whole
editor" and fires on bubble regardless of which `<dialog>` is
top-of-modal-stack, so nesting the confirm inside `dlg` would let an
Escape meant only to cancel the confirm also close the editor.

**Duplicate** (`duplicateSelected()`, toolbar button + Ctrl+D). Places
the copy so the gap BEFORE it repeats the gap the original already has
to ITS left (`gapLeft = rec.distFromLeft - neighborBounds(rec.id
).leftEdge`; the wall's own left end counts as "the wall" when there's
no left neighbor, since `neighborBounds` already returns `leftEdge=0`
in that case) — the fastest way to lay out an evenly-spaced row of
windows: duplicate once, then duplicate the duplicate, etc. A bounded
while-loop first pushes the naive repeat-gap start past any record it
would otherwise land inside (only possible when a wider neighbor
further down the wall overlaps the naive position), then the same
tightest-bounding-gap scan `fitAndPlace()` uses computes how much room
is actually available there; narrows and/or confirms exactly like
Insert/Paste via the shared `placeWithNarrowConfirm()`.

**Footgun (found and fixed) — a native modal `<dialog>` does not
reliably trap focus inside itself, and a bubble-phase keydown listener
on the dialog element only ever sees events whose TARGET is one of its
own descendants.** The editor's keydown handling used to be a plain
`dlg.addEventListener('keydown', ...)`. A click on the Konva `<canvas>`
(not natively focusable) could leave `document.activeElement` as
`document.body` — NOT a descendant of `dlg` — and a keydown dispatched
there bubbles straight from `body` to `document`, completely bypassing
that listener. The MAIN APP's own document-level keydown handler
(`onKeyDown` in roomcalc.js) was still listening at that point, and —
since `tr.nodes()` on the MAIN canvas still holds the wall the entire
time this editor is open (by design, for easy re-selection on close) —
a bare Delete/Backspace press deleted the WALL ITSELF from the main
canvas, silently, mid-edit. Confirmed live and exactly matches a bug
report: insert 2 windows, click the 2nd to select it (focus lands on
`body`), press Delete — the wall vanishes from the main canvas
immediately, well before Close is even clicked; the Window Editor's
own display looked completely normal throughout, so the loss was only
noticed after closing. (One existing branch — Delete/Backspace — also
independently forgot to call `stopPropagation()`, which would have let
the event keep bubbling past `dlg` even in the cases where the old
listener DID fire; both problems are fixed by the same change.)

Fixed by switching to a **capture-phase listener on `document`**
(`document.addEventListener('keydown', handleEditorKeydown, true)`,
registered once in `buildDialog()`, gated on `dlg.open` so it's inert
whenever the editor isn't showing): a capture-phase listener on
`document` sees every keydown everywhere, before any bubble-phase
listener anywhere (including `onKeyDown`) gets a chance, and calling
`stopPropagation()` there halts the event's propagation entirely —
nothing downstream ever sees it, regardless of where focus happens to
be. The nested Cancel/Continue confirm `<dialog>` needed its own
carve-out: while it's open, `handleEditorKeydown` no longer tries to
lean on the confirm's native cancel-on-Escape default action either —
an earlier version of this fix did exactly that (leaving Escape
untouched so the browser's own dialog-close default action would
fire), but that turned out to be similarly unreliable in this
embedding: leaving Escape unstopped let it ALSO reach `onKeyDown`,
whose own Escape branch calls `e.preventDefault()` (among other
disruptive things — `closeAllDialogModals()`, clearing `tr.nodes()`)
— and that `preventDefault()` silently cancels the confirm dialog's
native close-on-Escape default action too, so the confirm was
observed staying stuck open with Escape doing nothing (confirmed
live). Both Escape cases (the confirm dialog and the main editor
dialog itself) are now handled with an explicit, unconditional
`e.preventDefault(); e.stopPropagation();` plus a direct `.close()`
call, matching the pattern the Close button already used, rather than
depending on the browser's native default action firing at any
particular point in an event's propagation — a lesson worth reusing
anywhere else in this codebase that currently leaves a key "unstopped"
hoping a browser default handles it.

**Footgun — `dlg.showModal()` does not guarantee a synchronous layout
pass in every embedding.** `ui.canvas.clientWidth/Height` (and
therefore the just-built Konva stage's size) can still read 0
immediately after `buildStage()` in some environments, which silently
clamps the initial `fitView()` to `MIN_PX_PER_M` and parks the view off
in a corner. Fixed by `fitViewWhenReady()`: retries via
`requestAnimationFrame` until `ui.canvas.clientWidth/Height` are
actually nonzero, re-sizing the stage on the successful attempt before
calling `fitView()`. (Path Editor calls `fitView()` synchronously right
after `buildStage()` and has not hit this in practice, but the same
risk exists there — if it ever does, this is the fix to port over.)

**Footgun (historical) — Konva layer add-order controls z-order, and
it was backwards.** The wall outline's `Konva.Layer` has an OPAQUE
fill (`#f2f2f2`) covering the whole wall footprint. `konvaStage.add(
...)` was originally called `gridLayer, wallLayer, itemLayer` —
later-added layers paint on top, so the opaque wall layer silently
covered the grid AND the dotted segment-boundary guide lines
underneath it; both existed in code and were completely invisible on
screen (this is what a bug report showing a plain flat wall with no
grid turned out to be). Fixed by reordering to `wallLayer, gridLayer,
itemLayer, snapLayer`. The uniform background grid was then removed
outright on a follow-up request (see below) — `gridLayer` now carries
only the dotted segment-boundary guides — but the layer ORDER fix and
`gridLayer`'s existence (for those guides) both remain.

**No background grid.** `drawGrid()` no longer draws the uniform 1 m
tick-mark grid — only the wall outline (`wallLayer`) and the dotted
segment-boundary guides at every item's left/right edge (`gridLayer`)
remain. Removed on explicit request; the dotted guides were judged
sufficient for alignment and the plain grid was visual noise.

**Color/opacity for the selected window uses the exact same shared
popover the rest of VRC uses** (`js/colorPicker.js` /
`window.VRC_openColorPicker`), not a separate native `<input
type="color">`. The color row is a `fillSwatchBtn` + `fillSwatchColor`
span (same markup/CSS classes as the Details panel's
`#itemFillSwatch`) plus two HIDDEN inputs (`#vrcweColorFill` /
`#vrcweColorOpacity`) that `VRC_openColorPicker` reads/writes by id —
this works because the picker module is entirely DOM-id-driven and
was already reusable for any `fillId`/`opacityId`/`swatchId` triple,
not actually coupled to the main Details panel the way an earlier
version of this doc assumed. The editor lazy-loads `js/colorPicker.js`
itself on first use (`ensureColorPickerLoaded()`, a small inline
loader — NOT `loadScriptOnce`/`VRC.constants`, since this module
intentionally reads no VRC globals) rather than depending on the main
app having already opened a picker elsewhere. Same default (`#2FA6C0`
/ `0.15`) as the WD export.

**Footgun — a native `<dialog>` shown via `showModal()` renders in the
browser's top layer, which always wins over z-index for anything
outside that dialog's own subtree.** `colorPickerPopover`
(`js/colorPicker.js`) is a normal `<div>` singleton, lazily built and
appended to `document.body` the first time ANY caller opens it —
fine for the main app (no competing modal), but opening it from
inside the Window Editor's modal `<dialog>` drew the popover BEHIND
the editor regardless of its `z-index: 100000` (confirmed live via a
bug report screenshot). Fixed generically in the shared module:
`VRC_openColorPicker(cfg)` now accepts an optional `cfg.container` and
reparents the popover singleton into it (`targetParent.appendChild(
dom.root)`) before opening, defaulting to `document.body` when omitted
so every other caller (the Details panel's `openFillPicker()`) is
unaffected. The Window Editor passes `container: dlg` — its own
`<dialog>` element — so the popover becomes part of the SAME top-layer
entry and renders above the editor's own content. `position: fixed`
positioning (`positionPopover()`, viewport-relative) is unaffected by
which DOM subtree the popover lives in, confirmed live.

`js/windowEditor/windowEditor.js` and `.css` are both in `sw.js`
`PRECACHE_ASSETS` (mirrors the Path Editor entries).

**Insert leaves a 1 ft gap to the left, if available.** `fitAndPlace()`
takes an optional `marginM`; `insertNewWindow()` (backing all three
Insert toolbar buttons) passes `INSERT_LEFT_GAP_M = 0.3048` (1 ft).
It first tries a gap wide enough for `margin + desiredWidth` and
places the item `margin` in from that gap's start; if nothing is wide
enough for both, it falls back to the pre-existing no-margin logic
(flush placement, then narrow-to-fit) — the gap is best-effort, never
a hard requirement that blocks the insert. Paste and Duplicate call
`fitAndPlace()` with no margin (`marginM` defaults to 0), unchanged —
the 1 ft gap is an Insert-only nicety, not a placement invariant.

**Wall vanishing in the WD 3D view when an opening spans BOTH the
full wall width and the full wall height.** `pushCustomWindowWallChildren()`
pushes a solid-below piece only when `baseZ > 0` and a solid-above
piece only when `top < wallVHeight`; a doorFrame/windowFrame band that
is simultaneously full-width (no leftover solid GAP segment elsewhere
on the wall) and floor-to-ceiling (baseZ=0, height=wallVHeight — e.g.
a doorway dragged/resized to fill the entire wall) satisfies neither
condition, so ZERO `customObjects` children get pushed for that
`wallCustomWindow` item — confirmed live (0 pieces), even though the
room-level `data.vrc.customWindowWalls[]` parent record still
round-trips fine (so no data is lost, only the 3D visual). A single
degenerate opening should never make the whole item unselectable/
invisible in 3D, so after the segments loop, if `idx` (the running
push counter) is still 0, a thin sentinel header strip (`Math.min(0.05,
wallVHeight)` tall, full run width, at the very top of the wall,
using the item's own fill/opacity) is pushed as a fallback. Purely a
3D-visibility fallback — it carries no `data_*` payload the import
path reads, since `customWindow~`-prefixed children are always
dropped on import regardless of content and the parent is restored
from `data.vrc.customWindowWalls[]` verbatim.

**Defaults**: Open Doorway height defaults to **6.5 ft** (`6.5 *
0.3048` m, `DOOR_DEFAULT_HEIGHT_M`); Window / Open Window base
elevation defaults to **2 ft** (`2 * 0.3048` m,
`WINDOW_DEFAULT_BASE_Z_M`). Both constants live next to
`defaultSizeFor()` in `windowEditor.js` and are always expressed in
meters — the internal model is meters regardless of display unit, so
these are physical constants, not something that gets reconverted per
room unit.

**"Window Frame" → "Open Window" (display only).** `typeLabel()` and
the toolbar's `#vrcweInsertFrame` button/tooltip now say "Open
Window"; the wire-format `type: 'windowFrame'` value, and every
internal reference to it (`VRC.state.customWindowWalls.computeSegments()`,
`pushCustomWindowWallChildren`, CLAUDE.md's own "Door Frame vs Window
Frame" section above), are unchanged. Mirrors the earlier Door →
"Open Doorway" rename (same pattern: GUI label only).

**Z hidden in the main Details panel.** `updateFormatDetails()`'s
generic (non-text, non-dimensionLine) branch hides `#itemZpositionDiv`
for `wallCustomWindow` the same way it already does for Room Parts
(`isRoomPartShape`) — the wall itself always sits at floor level, and
each window/frame's own elevation is edited per-record via the Window
Editor's Base Elevation field, so the item-level Z has no meaning
here.

**Color picker Reset + the 100% opacity bug.** Both trace back to one
assumption baked into the shared `js/colorPicker.js` popover: opacity
`1.0` (100%) is the app-wide "no override" sentinel, stored as `''`
(empty string) so it round-trips through `updateItem()`'s
delete-on-default rule (see "Reset semantics" above) — correct for
every device whose OWN default opacity happens to be 1.0, which is
most `configurableColor`/`wdOpacity` devices, but NOT the Window
Editor's glass window (default `0.15`). Two separate consequences,
both confirmed live and both fixed in the shared module (so every
other caller's behavior is untouched):
- **Reset** unconditionally hard-coded white/100% (`h=0,s=0,v=1,
  alpha=1`) — correct for the main Details panel, where white/100% IS
  the "no override" sentinel, but wrong for the Window Editor, whose
  "no override" is `#2FA6C0`/`0.15`. Fixed with `cfg.resetHex` /
  `cfg.resetAlpha` (both optional, default white/1 so every existing
  caller is unaffected); the Reset handler now converts
  `state.cfg.resetHex` to HSV instead of hard-coding white.
- **100% opacity silently became 0% (window/wall invisible)**: with
  the picker writing `''` for 100%, `windowEditor.js`'s
  `applyFieldsToSelection()` read it via `Number(ui.colorOpacity.value)`
  — but `Number('') === 0`, NOT `NaN`, so the `!isFinite(op)` guard
  never caught it and the window's `data_opacity` silently became `0`
  (glass fully transparent in the WD 3D view; visually reads as "the
  window disappeared," and if the window dominates the wall's visible
  area, "the whole wall disappeared"). Fixed two ways: (1)
  `VRC_openColorPicker` now takes `cfg.omitOpacityAtFull` (default
  `true`, preserving the app-wide sentinel for every other caller);
  the Window Editor passes `false` so 100% is written and read back as
  a real `'1'`. (2) Defense in depth in `applyFieldsToSelection()`
  itself — an empty opacity value is now explicitly treated as "no
  valid override" (falls back to `DEFAULT_WINDOW_OPACITY`) rather than
  being trusted as a literal `0` via `Number('')`.

**Footgun (found and fixed) — the shareable-link `_` (repeat-item)
shorthand didn't exclude the `cw~<JSON>~` blob's own parsing state,
so the JSON's own field names corrupted the parse.** In
`VRC.io.shareableUrl.parseTokens()`, `char === '_'` is special-cased to mean
"clone the previous item" (the shorthand that lets `B100100000_` etc.
repeat a device without retyping its whole prefix) and was guarded
against firing on `!= charType.BetweenTilde` (the bare `~text~` label
state) — but NOT against `charType.BetweenLowLetterTilde` (the
`cw~<JSON>~` blob's own state, which any lowercase-key-plus-tilde
token uses, added for `cw`). `data_customWindows`'s field names
`data_fill` and `data_opacity` both contain a literal underscore,
which `encodeURIComponent` does NOT escape (it's in the unreserved
set along with `-`/`.`/`~`/`!`/`*`/`'`/`(`/`)`), so every underscore
inside the encoded blob reached the token parser as a literal `_` and
triggered "clone the previous item" MID-BLOB — confirmed live: a room
with one `wallCustomWindow` (two window records, each carrying
`data_fill`/`data_opacity`) round-tripped through
`createShareableLink()` and back as 2 duplicate `wallCustomWindow`
items plus a phantom `stageFloor` item, with the JSON blob shredded
across ~27 bogus parsed objects. Fixed with a one-line guard addition
(`&& lastCharType != charType.BetweenLowLetterTilde`) — confirmed live
post-fix: the same link now restores exactly 1 item with both window
records fully intact. This was a latent bug in the shared token parser,
not something specific to `cw`'s encoding scheme — any future
lowercase-key `~...~` blob whose content can contain a literal
underscore would have hit the same corruption. (The `H{n}`-style
room-level array encoding VRC Groups use was considered as an
alternative for `cw` while investigating this, but the actual bug
turned out to be a one-line tokenizer defect, not a shape problem with
the tilde-blob approach — see "URL encoding — `cw`, a tilde-wrapped
JSON blob" above for why the tilde-blob shape itself was still the
right call over a `H{n}`-style array for a field that's owned 1:1 by a
single item.)

---

## Custom Reach Display (`displayCustom`) — AVIXA DISCAS coverage

`displayCustom` is a `displays`-class device (key `DL`) whose coverage
overlay draws the **area of conformance per AVIXA DISCAS Basic Decision
Making (BDM) (ANSI/AVIXA V201.01)** instead of the generic
display-distance wedge: the two 60°-from-perpendicular horizontal
viewing-angle lines drawn from each image edge toward the opposite
side, the closest-viewer line (parallel to the screen), and the
farthest-viewer boundary.

**Only BDM is implemented — ADM (Analytic Decision Making) was
deliberately left out.** ADM's acuity-based farthest-viewer formula
(`FV = 3438 × IH / contentResolution`, one arcminute per line) demands
an impractically large display at typical content resolutions — e.g.
viewing an 8K image from 6′ recommends a 184″ diagonal — which is not
a useful planning number for the conference-room displays this device
models. If ADM is ever reconsidered, the deleted logic (mode toggle,
`data_discasMode`/`data_imageResolution` attrs, `dm`/`ir` URL codes) is
recoverable from git history.

**The far boundary is TWO arcs of radius FV, each centered on an image
EDGE, crossing at the centerline** (`yCross = √(FV² − (IW/2)²)`) — the
slightly pointed, leaf-shaped far edge in AVIXA's own BDM plan-view
figures, NOT a single arc centered on the image center. This keeps
every conforming viewer within FV of *both* edges (i.e., of every part
of the image); a single center-arc would put an on-axis viewer
`√(FV² + (IW/2)²)` from each edge, violating the criterion. The right
half of the region is governed entirely by the LEFT edge (its 60° line
AND its FV arc), so each far corner falls at exactly distance FV along
the opposite edge's 60° line: `(±(sin60°·FV − IW/2), 0.5·FV)`.
Verified numerically: every sampled boundary point ≤ FV from both
edges.

### Formulas (verified against AVIXA CTS-Prep worked examples)

| Quantity | Formula |
|----------|---------|
| Farthest Viewer | `FV = IH × %EH × 2` (element ≥ 1/200th of viewing distance) |
| Closest Viewer | `CV = max(0, IH + IO) × 1.732` (sight line to top of image ≤ 30° above eye level); `IO = zPosition − eyeLevel` |
| Image Height | `IH = diagonal / √(1 + aspect²)` (inches → current unit) |

All math lives in `discasResolveSettings()` / `discasComputeGeometry()`
in `js/roomcalc.js` (near the certifiedDisplay helpers). Numbers were
validated against AVIXA's published example: 75″ 16:9 → IH 36.8″, FV
18.4 ft @3 %EH, CV 63.7″ (IO = 0).

### Storage — minimum set, defaults never stored

| Attr | Default (absent) | Notes |
|------|-------------------|-------|
| `data_diagonalInches` | — | existing attr, URL letter `g` |
| `data_percentElementHeight` | 3 | |
| `data_aspectRatio` | 1.78 (16:9) | 2.33 = 21:9, 1.33 = 4:3 |
| `data_eyeLevel` | 1.2 m / 3.94 ft (AVIXA seated) | current-unit value; standing = 1.5 m; converted by `convertItemUnitBasedOnRatio()` |

CV/FV/IH/IW are always derived, never stored. The four-place rule is
wired for all three attrs (`updateNodeAttributes`,
`updateRoomObjFromTrNode` push + map-hit delete-on-absent,
`copyToCanvasClipBoard`).

### URL encoding — 2-char codes (parsed like `ll`/`cd`), gated on the device id

`pe` = %EH ×10, `ar` = aspect ×100, `el` = eye level ×100 (current
unit). Only non-defaults are emitted; `g`/`b` carry diagonal/elevation
as usual.

### UI — the DISCAS modal (`#dialogDiscas`)

Opens on insert (`insertItemFromMenu` early branch — mirror of the
certifiedDisplay gate; paste/import bypass it) and from the Details
panel's `DISCAS Settings…` button (`#discasSettingsDiv`, shown only for
`displayCustom`; in both group-details `hideIds` lists). Inputs:
diagonal, aspect, %EH, eye level (seated/standing/custom),
bottom-of-image height (maps to `data_zPosition`); read-only Image
size / Closest / Farthest outputs recompute live
(`discasRecalcOutputs()`), including a red `#discasOutWarning` when the
conformance area is empty (FV ≤ IW/2 or the far boundary lands inside
the near boundary — e.g. a very low %EH on a wide display; mirrors the
canvas `hasArea` test). **Closing without Apply during an insert lands
the display with the standard defaults** (never aborts —
`wireDiscasDialogClose`). Every input carries an 'i' tooltip with
paraphrased (not copied) guidance, and the footer credits the
standard: "Based on the AVIXA DISCAS standard (ANSI/AVIXA V201.01)"
with a link and a non-affiliation note.

### Details panel — Image Aspect Ratio dropdown (`#itemDiscasAspectDiv`)

Sits directly under the Display Diagonal Inches field
(`#itemDiagonalTvDiv`) in the Details panel and mirrors
`#discasAspectSelect` in the DISCAS dialog exactly — same three
options (16:9 1.78 / 21:9 2.33 / 4:3 1.33), same underlying
`item.data_aspectRatio` field, same default-omission threshold. Both
controls read/write the same item field, so they naturally stay in
sync without any two-way binding — each just reads fresh state when
it opens/populates. `updateFormatDetails()` shows the div only for
`displayCustom` and populates it from
`Number(shape.data_aspectRatio) || DISCAS_DEFAULT_ASPECT`;
`updateItem()` writes it back with the same
`Math.abs(aspect - DISCAS_DEFAULT_ASPECT) > 0.001` store-or-delete
rule `applyDiscasValuesToTarget()` uses. In both group-details
`hideIds` lists next to `itemDiagonalTvDiv`.

### Canvas rendering

Two `Konva.Shape` sceneFuncs in the standard `dispDist~{id}` coverage
group (so drag-follow via `updateShading`, the D-key toggle, VRC-layer
hiding, and `data_dispDistHidden` all apply unchanged): a filled
conformance region (closest line → 60° boundary → right-edge FV arc →
centerline crease → left-edge FV arc → boundary; see the two-arc far
boundary note at the top of this section) and a dashed
construction-lines shape (the two 60° lines + the closest chord).
Local frame: image centered on the group origin along x, viewers
toward +y; the wedge apex (where the crossing 60° lines meet) is at
`(IW/2) × tan30°`, and the near boundary is `max(CV, apex)`. The
canvas footprint is aspect-aware (both `insertShapeItem`'s display
width branch and `updateWidthOfDisplay()` compute `25.4 × A/√(1+A²)`
mm per diagonal inch).

### Workspace Designer

Exports as a plain `screen` (`workspaceKey.displayCustom`); DISCAS
attrs never leave the VRC. A 21:9 aspect pick maps to WD's native
`aspect: '21:9'` in `VRC.io.workspaceDesignerExport.encodeDisplayItem()`. On import, plain WD
screens still resolve to `displaySngl_2` (scoring ties keep the first
`workspaceKey` entry), so `displayCustom` never steals generic screen
imports; a WD round-trip intentionally comes back as a standard
display.

---

## Speaker Reach (audio/test-mode feature)

Per-item override of the hardcoded device `speakerRadius` / `speakerDeg`
speaker-coverage specs. **Speaker coverage itself is public; only the
editor is gated.** The toolbar button (`#btnSpeakerShadeToggle`) is
always shown and `speakerCoverageVisible()` honours the stored flag for
everyone, so a shared URL `B` flag or imported JSON with speaker
coverage on now shows it. Every item's coverage draws from
`speakerComputeGeometry()`, so a stored override (`data_speakerCalc`
and friends) is drawn for everyone too: the override is part of the
design, the gate is only on changing it. The default is off
(`overlaysVisible.speakerCoverage: false`), so an existing room is
unchanged unless it was saved with the flag on.

The Details-panel `#speakerReachDiv` button is the one thing behind
`isAudioTestMode()`, true when `localStorage.audio === 'true'` OR
`localStorage.test === 'true'` (gated in `updateFormatDetails()`).
`?audio` (also `?audio=1` / `on`) persists the flag and shows an
`alertDialog` saying Speaker Reach is a testing feature; `?audio=0` /
`off` clears it. `?test` enables it as well. `#speakerReachDiv`
opens `#dialogSpeakerReach`, a DISCAS-style dialog with a
**Calculation Method dropdown** whose AVIXA option adapts to the
device class:

| `speakerMount` (device def; inferred `speakerDeg === 360 → 'ceiling'` when absent) | Methods |
|---|---|
| `ceiling` (`speaker`, `loudspeaker`) | Simplified Reach (radius) \| **AVIXA Coverage Cone** — radius = (mount height − ear height) × tan(coverage angle / 2), always drawn 360°; dialog shows CTS spacing guides (edge-to-edge 2r, min overlap r√2, edge-to-center r) |
| `front` (`frontSpeaker` + Cisco bars/Desks) | Simplified Reach (distance + dispersion angle) \| **AVIXA SPL** — reach(m) = 10^((sensitivity + 10·log₁₀(power) − target SPL)/20), −6 dB per doubling |

Cisco devices participate via the AVIXA front model for now (their own
formula comes later); with no stored attrs they resolve to their
hardcoded specs, so existing rooms render identically.

- **New device**: `frontSpeaker` "Front of Room Speaker (generic)*",
  key `NC`, reuses the ceilingSpeaker art, no menu tile (mirror of
  `loudspeaker`).
- **WD export**: WD has no generic front-of-room speaker model, so
  `workspaceKey.frontSpeaker` exports a fixed-size `objectType: 'box'`
  (1 ft × 1 ft footprint, 2 ft tall = 0.3048 × 0.3048 × 0.6096 m) with
  `vertOffset: 0.3048` (WD box position y is the box CENTER; the offset
  keeps `data_zPosition` = base elevation on export AND the reverse on
  import). Round-trip identity rides the stageFloor pattern: the export
  id is prefixed `frontSpeaker~` in the microphones-bucket push, the
  key's `idRegex: '^frontSpeaker~'` gives it +100 in import scoring
  (300 beats plain box's 200), and `workspaceDesignerImport.convertItem()` strips the
  prefix so the original UUID survives. **The workspaceKey entry MUST
  stay BELOW `workspaceKey.box`** — scoring ties keep the FIRST entry,
  so a generic WD box (200 vs 200) must resolve to `box`, not
  `frontSpeaker`.
- **Attrs** (store-only-non-default, defaults deleted): `data_speakerCalc`
  ('cone'/'spl'; absent = simple), `data_speakerRadius` +
  `data_speakerEarLevel` (current-unit lengths, converted by
  `convertItemUnitBasedOnRatio`), `data_speakerDeg`,
  `data_speakerConeAngle`, `data_speakerSensitivity`,
  `data_speakerPower`, `data_speakerTargetSpl`. The shared list
  `SPEAKER_REACH_ATTRS` drives the four-place rule (node mirror in
  `updateNodeAttributes`, `updateRoomObjFromTrNode` push + map-hit
  delete-on-absent, `copyToCanvasClipBoard`).
- **Resolve/derive**: `speakerResolveSettings(src)` /
  `speakerComputeGeometry(src)` (next to the DISCAS helpers; ear-level
  presets reuse `discasEyeLevelDefault/Standing`). The `speaker~`
  coverage builder in `insertShapeItem()` draws from
  `speakerComputeGeometry({...attrs, data_deviceid})` — current-unit
  radius × `scale`, per-item deg.
- **Dialog commit**: `confirmSpeakerReachDialog()` applies attrs then
  destroy-and-reinserts the node + coverage (same block as
  `confirmDiscasDialog`). Cone mode's Mounting Height writes
  `data_zPosition` (it IS the item's elevation).
- **URL codes** (2-char, parsed like `ll`/`cd`, only stored values
  emitted; gated on `'speakerRadius' in allDeviceTypes[id]`):
  `sm` method (1=cone, 2=spl), `sr` radius ×100, `sg` deg ×10,
  `sn` cone angle ×10, `sh` ear level ×100, `sq` sensitivity ×10,
  `sw` power ×10, `st` target SPL ×10.
- **Defaults**: cone angle 90°; SPL 86 dB / 2 W / 76 dB target — chosen
  so the computed reach (~4.5 m) lands near the generic front speaker's
  4 m spec. WD export: speaker reach never rides (VRC-only overlay).

---

## Room Kit EQX composite render (`isRoomKitEqx`)

The three EQX variants (`roomKitEqx` / `roomKitEqxFS` / `roomKitEqxWS`) no
longer stretch their top-view art with Display Diagonal Inches. Each renders
as a **Konva.Group** (mirror of the wallChairs pattern): a transparent
`.roomKitEqx-bg` hit/highlight Rect + the fixed-footprint base art
(`.roomKitEqx-base`, device-def width 3362 mm — the physical frame doesn't
change between 65/75/85″ displays) + a `.roomKitEqx-display` overlay drawn
from `displayDblBlack-top.png` whose width tracks `data_diagonalInches`
(same `displayWidth / diagonalInches` formula the displayDbl item uses; at
85″ it extends past the frame, as on the real device). Children are rebuilt
by `layoutRoomKitEqxChildren()` from: `insertShapeItem()` →
`updateNodeAttributes()` tail (insert + diagonal update), and
`updateShapesBasedOnNewScale()` (canvas rescale). Overlay depth placement:
the floor-stand art is deep enough that the display rides within it
(`0.53 × h`, just in front of the frame bar); the wall variants' footprint
is deepened by one `displayDepth` in `insertShapeItem()` (152 mm frame +
90 mm display = 242 mm) so the base art paints at its natural device-def
depth and the display sits fully in front of it. The overlay image element is shared/cached via
`getEqxDisplayOverlayImage()` (first load back-fills existing overlays).
Because the node is a Group, EQX joins the composite-highlight family
(`isTextItem`/`isDimensionLine`/`isWallChairs`) in `updateTrNodesShading()`
/ `removeShadingTrNodes()` / `getCompositeHighlightRect()` — never call
stroke methods on the top-level node. Item data, URL encoding, and the WD
export (codec + quad cam + two `display-KitEQX-L/R~` screens) are unchanged.

---

## Row of Chairs: the count is derived, never stored

`roomObj.items` holds a wallChairs row's LENGTH, not how many chairs are in
it. Every reader recomputes
`Math.floor(height / spacing + WALL_CHAIRS_COUNT_EPSILON)` — the canvas
(`layoutWallChairsChildren()`), the WD / DXF / xConfig export
(`expandChairs()`), the Details panel's Number of Chairs box, and the
transformend snap. The whole design rests on one invariant: **`height` is
exactly `count × spacing`**, which `updateItem()` (`item.height =
round(numChairs * spacing)`) and the snap both write.

Anything that changes `height` and `spacing` by different amounts breaks
that invariant, and the row silently renders one chair fewer. It reads as a
canvas glitch, but the loss is real and permanent: the roomObj height is
what it is, so the missing chair is gone from the WD export and the
Inventory too, and switching back does not bring it back.

| Concern | Where |
|---------|-------|
| Why the count is not just stored | Historical, and changing it now means the four-place rule, a URL letter, the WD/DXF export and every old `.vrc.json`. Preserving the invariant at each writer is the cheap version of the same guarantee |
| The bug this section exists for | `convertItemUnitBasedOnRatio()` rounds `data_chairSpacing` to 2dp (`round()` defaults to `place = -2`) but converts `height` at FULL precision. In meters that turns 2.35 ft into 0.72 rather than 0.716280, and 6 × 0.716280 / 0.72 = 5.969 — under 6 by more than the epsilon, so **6 chairs became 5 on a single feet-to-meters switch**. Confirmed live, including that switching back left it at 5 |
| The fix | The count is captured at the top of `convertItemUnitBasedOnRatio()` (using the OLD unit's spacing — `convertMetersFeet()` sets `roomObj.unit` to the new one BEFORE calling this, so the old unit is the other one) and `height` is rebuilt as `round(count × newSpacing)` after the spacing converts. The count is preserved by construction, and the row stays flush with its last chair |
| Which rows were at risk | Only ones carrying an explicit `data_chairSpacing`, which is any row whose Distance between Center of Chairs box has ever been typed in — **including typing the default 2.35, which stores it**. A row left alone stores no spacing, so `getChairSpacing()` returns the full-precision default and nothing rounds. That is why this went unnoticed |
| Which way round | Feet to meters is the bad direction (8% of spacings lose a chair at 6, 17% at 10); meters to feet is nearly clean, because a metre-scale spacing loses relatively less to 2dp than a foot-scale one |
| What is NOT affected | Save / load, shareable links, undo/redo, Room Part zoom, and window resize were all measured clean before the fix: they quantise `height` to 2dp but never touch `spacing`, and `WALL_CHAIRS_COUNT_EPSILON` (0.02) already covers that. Do not read this as the epsilon being too small |
| The epsilon is not the lever | It was already raised once (0.0001 to 0.02) for a related drop. Raising it further to paper over a broken invariant is how a phantom chair appears mid-drag instead. Fix the writer |
| Regression cover | A sweep of every 2dp spacing in range × counts 1 to 24 × ten alternating unit switches, each with a save/URL quantisation in between: 267,600 conversions, zero losses |
| The spacing itself still drifts | 1.50 ft round-trips to 1.51, because 2dp is the stored precision. The row length follows it (9.00 to 9.06) so the row stays flush. Only the COUNT is guaranteed |

---

## polyRoom Point Editing (floor-overview only)

Selecting exactly one `polyRoom` in the multi-room **floor overview**
(`isMultiRoomOverviewMode()`) surfaces a white draggable `Konva.Circle`
on every vertex; dragging a circle reshapes the room outline live.
There is no explicit mode button — the selection IS the mode. Zoomed
into a Room Part, all Room Part nodes are hidden/unlistening, so
editing is naturally impossible there.

- **Module**: the `polyRoomEdit` block in `js/roomcalc.js` right after
  `convertPointsToPixel()`. State: `polyRoomEditNodeId` (re-resolved
  via `stage.findOne` on every use — full redraws leave stale node refs
  in `tr.nodes()`), `_polyRoomEditSuppressed`,
  `_polyRoomEditPreDragPoints`.
- **Hooks**: `syncPolyRoomEditPoints()` runs at the top of
  `enableCopyDelBtn()` (every selection change) and at the tail of
  `drawRoom()`. `applyPolyRoomEditZoomScale()` runs in `zoomInOut()`
  next to `applyMeasureToolZoomScale()` — circles counter-scale
  `1/zoomScaleX` so they keep constant visual size at any zoom.
- **Rotation-safe**: point editing works at any rotation. Circle
  placement maps through `node.getAbsoluteTransform(stage)` (which
  includes rotation), drags map back through its inverse, and the
  dragend renormalization computes the new origin via
  `node.getTransform().point({minX,minY})` so rotated polyRooms don't
  shift on commit. During a live Transformer rotation the circles
  track each frame — `tr.on('transform')` calls
  `refreshPolyRoomEditPointPositions()` (one matrix point-map per
  vertex, trivially cheap) and `tr.on('transformend')` settles them
  via `syncPolyRoomEditPoints()`.
- **Coordinate model**: circles live in `layerSelectionBox`
  (logical un-zoomed layer pixels); positions map through
  `node.getAbsoluteTransform(stage)` (excludes stage pan/zoom), drags
  map back through its inverse — rotation-safe. On **dragend** the
  points are renormalized to the creation convention (origin =
  points-bbox min, via `node.getTransform().point({minX,minY})` so
  rotated polyRooms don't shift), `node.width/height` are set so
  `updateRoomObjFromTrNode`'s rooms-branch `attrs.width` read is real,
  the roomObj entry is patched directly (`updateRoomObjFromTrNode`'s
  map-hit branch never writes `points` — dead `item.itemAttr` guard),
  then `updateShading` + `updateFormatDetails` + `canvasToJson()`.
- **Self-intersection**: dragend that produces a crossing outline
  reverts to `_polyRoomEditPreDragPoints` + `alertDialog` (mirror of
  the poly builder's rule).
- **Exit rules**: deselect / zoom-into-room exits; a `pointerdown`
  outside `#ContainerRoomSvg` (sidebar, header, dialogs) hides the
  circles (`_polyRoomEditSuppressed`) until the next canvas
  mousedown — the zoom toolbar counts as *inside* so zooming keeps the
  mode alive.
- **Stage-handler guards**: `stageOnMousedownTouchstart` and
  `stageOnClickTap` early-return on `POLYROOM_EDIT_CIRCLE_NAME`
  targets so a circle press never starts a selection rectangle or gets
  captured into `tr.nodes()`.
- **Related fix (resize)**: `updateShapesBasedOnNewScale()`'s `points`
  branch used the absolute-coords offset formula for ALL nodes; canvas
  items (polyRoom) store NODE-LOCAL points, so any window resize
  visually shifted a polyRoom (roomObj stayed correct; the node drifted
  until the next full redraw — and a point-edit commit would have
  persisted the drift). Item nodes (`'data_deviceid' in node`) now
  scale points by pure ratio; the offset form remains for
  layerSelectionBox overlays. The even/odd `pxOffset`/`pyOffset` swap
  in that map was also corrected.
- **Z removed for Room Parts**: `updateFormatDetails()` hides
  `#itemZpositionDiv` for `boxRoomPart`/`polyRoom` (they sit on the
  floor by definition) via the existing `isRoomPartShape` flag.

---

## Which items a Room Part captures

Entering a Room Part hides only what is off the Room Canvas entirely.
**What the canvas DRAWS and what the WD export SENDS are two separate
questions**, and the canvas is deliberately the more generous of the
two: everything on screen stays on screen, but only the room's own
items are exported from here.

`listItemsOffStage()` answers both in one pass and fills two arrays:

| Array | Means | Read by |
|-------|-------|---------|
| `itemsOffStageId` | not this room's item | the shareable link, the WD export (`convertToMeters` drops them), the Inventory CSV, the coverage menus |
| `roomPartCanvasOnlyIds` | a subset of the above that the canvas still draws, greyed and fully editable | `applyRoomPartOutsideItemVisibility()` and `refreshRoomPartGhostState()` only |

Two margins decide OWNERSHIP, each offsetting the part outline:

| Class | Tolerance | Default | Why |
|-------|-----------|---------|-----|
| Ordinary items (chairs, tables, video devices, …) | `wdItemCapture` | **-0.03 m**, INSIDE | Walls are 0.10 thick, so this sits just past the inner face and an item pushed against the shared wall from the NEXT room stays out |
| Edge devices (`isRoomPartEdgeDevice`) | `wdEdgeCapture` | **+0.145 m**, OUTSIDE | The 0.115 the canvas actually draws the outside wall face at, plus that same 0.03, so a wall drawn flush against the outer LINE still counts as this room's wall. It was 0.13 (a nominal 0.10 wall plus the 0.03), which fell 0.015 short of the line the user is aiming at |

VISIBILITY is not a tolerance at all: `roomPartCanvasBorder()` is the
Room Canvas rectangle, the active part plus the same margin
(`pxOffset` / `pyOffset`) the floor view leaves around the whole room,
which is exactly the area the stage draws. Anything touching it is
drawn, whatever it is and whoever owns it.

`isRoomPartEdgeDevice(deviceId)` is `ROOM_PART_EDGE_DEVICES` (every
wall variant, `columnRect`, `navigatorWall`) plus any id starting
`door`. It is deliberately not `family === 'wallBox'`, which also
holds `box`, `boxdrop`, `carpet`, `stageFloor` and the room parts
themselves, none of which may reach outward on the EXPORT rule.

| Concern | Where |
|---------|-------|
| Why the canvas rectangle rather than a device list | An item dragged just past the room wall but still plainly on screen used to VANISH, which reads as a delete and is the single most confusing thing the zoomed view did. Nothing that is drawable is hidden any more, so the only items that disappear are the ones that were already off screen |
| Every device class, not just structure | Walls, doors, boxes AND chairs, tables, cameras, displays. An earlier cut drew neighbouring structure only, on the grounds that a neighbour's coverage wedge should not bleed in; the vanishing act above outweighed it, and the coverage is taken off the greyed item instead (next row) |
| A canvas-only item IS interactive | It can be selected, moved, resized and deleted from inside the room, the same as anything the room owns. A wall on a shared boundary is one object serving two rooms, and the room the user is standing in is the only place they can see what a nudge to it does. Only a locked VRC layer takes that away (`node.listening(!isItemInLockedLayer(node))`) |
| A canvas-only item is greyed | `applyRoomGhostOpacity()` at `ROOM_PART_GHOST_OPACITY` (0.35). The grey means "this room will not export it", not "you may not touch it". There is no toggle: it is the only thing on screen that distinguishes the two |
| Its coverage comes OFF, not down | Camera, mic, speaker and display coverage (`ROOM_PART_COVERAGE_PREFIXES`) is **hidden** for a greyed item rather than dimmed with it: a wedge cast by the room next door is the one thing the zoomed view is there to keep out, and a faint one still reads as this room's. `setRoomPartCoverageVisible()` does both halves, and coming back on goes through `applyLayerStateToCoverageNodes()` so the per-item `data_*Hidden` flags and the VRC layer decide it. The label rides the dim instead, since it only names the item. Confirmed live: a Room Bar dragged out of the room loses its FOV and greys, dragged back in gets both back, and one carrying `data_fovHidden` stays off through the whole round trip |
| Two levels of coverage visibility | This sets the coverage NODE's own `visible`; the overlay buttons hide the whole `cameraCoverage` / `microphoneCoverage` / … `Konva.Group`. They compose, so nothing here can override a global toggle |
| The grey follows the item across the boundary | `refreshRoomPartGhostState()` runs from the debounced tail of `canvasToJson()`, so dragging a shared wall into the room brings it back to full opacity and dragging it out greys it. It greys **everything still visible that this room will not export**, canvas rectangle or not, so an item pushed past the edge is grey for as long as it is on screen. It touches ONLY the grey: hiding an item the moment it left would read as a delete, so that still waits for the next redraw |
| Why the ghost list is kept | `roomPartGhostedIds` is what the last pass actually greyed. `clearStaleRoomPartGhosts()` un-greys anything the next pass will not, including an item on its way to being hidden. Without it the grey is one-way: an item would come back at 0.35 the next time it was shown |
| Two dimming reasons compose | `applyNodeDimming(node, flag, on)` recomputes opacity as a product of ONE captured `data_baseOpacity`. Letting the locked-layer dim and the ghost dim each capture their own "original" made whichever ran second bake the first one's dimmed value in, and the node never came back to full |
| A hidden VRC layer still wins | The pass only calls `show()` when `isItemInHiddenLayer(node)` is false |
| Wall truncation is a different number | `roomPartBoundsMarginUnits()` / `roomPartBoundsMarginM()` — how much wall is KEPT and trimmed to on export, not who owns it. It is what makes the outward reach safe: a captured neighbour wall is cut back to this room's own extent before it reaches the WD JSON. An irregular part uses its own value on BOTH cuts (the bbox pre-cut and the polyline cut), via `roomPartWallCaptureKey()`, so one setting decides what an irregular room keeps |

### Room Parts swap ends of the stack with the zoom

`applyRoomPartStacking()`, called from the tail of `stageAddLayers()`,
puts `groupRooms` at one end of `layerTransform` or the other:

| Where | groupRooms | Why |
|-------|------------|-----|
| Floor plan | ABOVE every item group, just under `groupRoomPartWallsPreview` | A part has to read as a room over its own contents. This is the original order and the one `stageAddLayers()` adds in |
| Zoomed into a part | `zIndex(0)`, the bottom | A neighbouring part is a backdrop, not a pale rectangle painted over this room's furniture. Only the floor plan image, which lives in `layerGrid`, is lower |

**It must put them BACK, not just lower them.** Konva's `add()` leaves
a child that is already in the container exactly where it is, so
`stageAddLayers()` re-adding the groups does NOT rebuild the order:
`layerTransform`'s order is set once at first load and nothing else
touches it. A one-way `zIndex(0)` therefore left the floor plan wearing
the zoomed-in stacking for the rest of the session, with every room
part underneath the furniture (confirmed live). The floor branch calls
`moveToTop()` on `groupRooms`, `groupRoomPartWallsPreview`,
`overlayLabels` and `tr` in that order, which is the tail
`stageAddLayers()` builds.

Walls and doors need nothing of their own: with the room parts at the
bottom, every item already draws above them, so structure keeps its
ordinary place among the item groups. An earlier cut re-parented walls
into a `groupRoomModeWalls` added last; that group is gone, along with
the `wallsOnTop` toggle that switched it off.

**Footgun it left behind: a node's parent group is not its device
class.** Four selection paths decided resizability by comparing
`getParent()` against `groupTables` / `groupStageFloors` /
`groupBoxes` / `groupRooms`, and every wall silently lost its resize
handles while the re-parenting was in place. `isResizableParentGroup(node)`
is now the one test all four use. Two other places asked the same
question about anchoring rather than resizing (the upper-left vs
centre branch in `copyToCanvasClipBoard()`, and the table height
default in the overlap check); both read
`allDeviceTypes[id].parentGroup` instead, which is what the node's
parent was standing in for all along. **Anything else keyed on a
node's parent group needs the same treatment.**

### The tolerance panel (Room → Settings)

Every number above was a hardcoded constant; **Room Part wall
tolerance** opens a `.menuReach` popover (same floating-div and
`dragElement()` handle as `deviceMenu-hasCamera`) that edits them live.
Four numbers, all about the WD export, and nothing else: the panel had
a `canvasStructure` distance and two checkboxes when the canvas drew a
tolerance-picked subset of the neighbours, and all three went when the
Room Canvas rectangle took that job over. A stored blob still carrying
them is harmless, since `loadRoomPartTolerance()` only reads the keys
`ROOM_PART_TOLERANCE_DEFAULTS` names.

| Concern | Where |
|---------|-------|
| Stored in meters, shown in the room's unit | `ROOM_PART_TOLERANCE_DEFAULTS` is meters, `roomPartToleranceUnits()` converts on read, the boxes are 3 decimals. A feet/meters switch therefore never changes what a saved value MEANS; `updateFeetMetersToggleBtn()` calls `refreshRoomPartToleranceMenu()` so an open popover restates itself |
| Persistence | `localStorage.roomPartTolerance`, one JSON blob. Never in the room file, the shareable link or the WD export, so a tolerance is this browser's testing state and cannot travel to someone else's room |
| Commit | `commitRoomPartToleranceMenu()` reads EVERY box back, so a blur, the Update button and an outside-click dismissal are one code path. An unreadable or out-of-range value (`ROOM_PART_TOLERANCE_LIMIT`, 50 m) keeps its stored value and is rewritten on screen |
| Redraw | `applyRoomPartToleranceChange()` re-runs `listItemsOffStage()` then `drawRoom(true, true, true, true)` with `dontSaveUndo` set: a tolerance changes what is drawn and exported, never the room, so it must not spend an undo step |
| It is draggable, like the coverage menus | The id `<menuId>-dragger` is on the whole HEAD, so the title and the space around it drag as well as the gripper icon; the `✕` stops propagation on mousedown so pressing it cannot drag. Its shadow is the CSS default here rather than something drag paints on, so the panel reads as moveable before it is moved |
| Placed by measurement, not by anchor | The button sits at the bottom of a scrolling Settings tab, so anchoring under it put most of the panel below the fold. `positionRoomPartToleranceMenu()` measures after append, flips above the button when it will not fit below, then clamps to the viewport either way |
| An outside click does NOT close it | Tuning a tolerance means clicking into a Room Part on the canvas and watching what changes, so the panel has to survive that click. Close, the `✕` and the Settings button are the three ways out, and all of them commit first. A value typed and then abandoned still lands, because the input's own blur commits |
| Per-setting help | `roomPartToleranceHelpIcon()` builds the `i` and its bubble. `tooltip2Hover()` binds the sidebar's tooltips ONCE at load and cannot see a panel built later, so each icon gets its own pointerenter/pointerleave pair with the same 1 second delay; hiding rides the shared `closeTooltipTitleText2()`, which queries every `.tooltiptext` on the page |

Full table, rationale and the bug this fixed:
[notes/MULTI_ROOM_FLOOR_PLAN.md](notes/MULTI_ROOM_FLOOR_PLAN.md) →
"Which items a Room Part captures".

---

## SVG Path Editor (`js/pathEditor/`)

User-facing name is **"Path Editor"** (the underlying format is still
SVG paths, and the folder/internal function names keep the `svg`/`Svg`
spelling — only display strings say "Path Editor").

A lazy-loaded, self-contained visual editor for `pathShape` items —
the native replacement for pointing users at external SVG tools. All
editor code lives in `js/pathEditor/` (`pathEditor.js` +
`pathEditor.css`) so it stays separable from core VRC;
`window.VRC.pathEditor.open(opts)` is the only surface, Konva (already
global) the only dependency, and nothing in the module reads VRC
globals — the roomcalc.js glue passes everything in through `opts`.

### Entry points & modes

The editor has a **Draw Mode** and an **Edit Mode** (toolbar toggle):

- **Fresh insert**: `insertItemFromMenu()`'s pathShape branch calls
  `openPathShapeDrawChooser(uuid)` (reuses the shared
  `roleSelectionDialog`, same pattern as certifiedDisplay), offering
  **"Open Path Editor Mode"** (→ `openSvgPathEditor(uuid, 'draw')`) or
  **"Draw Simple Path on Room Canvas"** (→ `simplePathEditor(uuid)`,
  the polyBuilder). When the Path Editor is chosen it opens in Draw
  mode with a BLANK canvas (the placeholder path is ignored; closing
  without drawing returns null from `finishAndApply()` so the item
  keeps its placeholder).
- **Details → Items**: the `labelPathId` row carries only the Path
  Editor button (`openSvgPathEditor()`, no mode arg → **Edit mode**).
  The Draw Simple Path BUTTON was removed but `simplePathEditor()` /
  the polyBuilder plumbing is intentionally left intact in case the
  button returns.
- **Instructions alert**: every successful open (Draw or Edit mode)
  chains an `alertDialog('Path Editor', ..., 'pathEditor')` after
  `window.VRC.pathEditor.open(...)` resolves — mirrors the
  `polyBuilderOn(true, 'customPathEditor')` alert shown for Draw
  Simple Path (key `'simplePathEditor'`; same bullet-list style; both
  carry the shared "Don't show this again" checkbox — see the
  alertDialog `dontShowAgainKey` note below). Since `open()` is
  `async`, `.then()` waits for the stage to finish building before the
  alert's `showModal()` stacks the two native `<dialog>`s (alert
  renders on top because it's shown after).
- **Draw mode** mirrors the Draw Simple Path builder: click to place
  points sequentially (the Line/Curve buttons pick the segment type —
  **keys L / C toggle them while drawing**; both buttons are disabled
  in Edit mode, where the Line→Curve / Curve→Line conversion buttons
  take over), a dotted rubber band
  follows the pointer from the last placed point (recreate it when its
  node is destroyed OR detached — `rebuildPreview()`'s
  `destroyChildren()` kills it while the module reference survives),
  and the enlarged first point of the CURRENT subpath closes it on
  click — closing **auto-switches to Edit mode**. Clicking the **Draw
  Mode toolbar button** with a non-empty path opens a small nested
  choice dialog (`#vrcpeDrawChoice`, appended to `document.body` so
  its keystrokes don't hit the editor's Esc-applies keydown handler):
  **Add New Sub-Path** keeps the path and the next click starts
  another `M` subpath (drawing operates on the LAST subpath —
  `lastSubpathOpen()` / `currentSubpathStart()`); **Add a Hole** (see
  below; disabled until a closed subpath exists); or **Erase & Start
  Over**, which clears everything. (The old one-time
  `#vrcpeSubpathWarn` "Sub-Paths may not export correctly" caveat was
  removed once WD-export winding normalization landed — sub-paths now
  export correctly.)
  No dragging/selection/controls while drawing. **Leaving draw mode
  with an open subpath auto-closes it with `Z`** (`closeOpenSubpath()`,
  3+ anchors required — fewer would be a degenerate closed line):
  fires from the Edit Mode button and from `finishAndApply()` (which
  covers Close, Esc, and any dialog close).
- **Add a Hole** (`drawingHole` flag): the choice dialog's hole option
  shows an instruction dialog (`#vrcpeHoleInfo`: "Draw the hole fully
  inside your existing shape…") and then enters draw mode with a
  hole-specific hint. The subpath is drawn exactly like any other; on
  close, `finalizeHoleSubpath()` validates that every anchor of the
  new subpath lies inside another closed subpath (`pointInPoly` on
  anchor polygons — curve bulges approximated). Valid → the subpath's
  winding is flipped to OPPOSITE its container if needed
  (`reverseSubpathInPlace()` — C controls swap, arc sweep flags flip)
  so both the canvas fill and the WD cut it out. Invalid → the subpath
  is removed, `#vrcpeHoleFail` explains, and hole-draw mode stays
  active for another attempt. `closeOpenSubpath()` runs the same
  finalize when the user leaves draw mode mid-hole; `drawingHole`
  resets on `open()`, Erase & Start Over, and every draw-mode exit.
- **Edit mode**: everything else below (drag, select, insert, convert,
  delete). **Hovering a point enlarges it slightly and fills it baby
  blue (`#89CFF0`)**; the orange bezier control handles also enlarge
  on hover (to ~the anchor hover size, color unchanged) so both kinds
  of point read as clickable. The preview
  path gets a light `#D3D3D366` fill with `fillRule: 'evenodd'` in
  Edit mode only (an open subpath would paint as if closed in Draw
  mode), so solids and holes read at a glance.

### Coordinate model (the important part)

The editor canvas is **item-local meters, y-down** — 1 editor unit =
1 m, the path centered around the origin exactly as stored in the
labelField JSON (path coords are meters; the Konva render multiplies
by `scale × (feet ? 3.28084 : 1)`). (Center axis lines were removed
per feedback — plain grid only.) The background image and the room
wall outline are translated by **minus the item anchor** so they sit
at their true positions relative to the path. `openSvgPathEditor()` (roomcalc.js) converts on
the way in: item `x/y` (room units, floor coords) → anchor meters
(passed for the bg/walls translation); labelField JSON `"scale"`
multipliers and item `rotation` are **baked into the path
coordinates**; the background image rect (`roomObj.backgroundImage`,
room units, opacity 0–100) → meters + 0–1 opacity, image element
reused from `getKonvaBackgroundImageFloor()`. On close the editor
re-centers the path on its anchor bbox center (Draw Simple Path
convention: item x/y = center), returns the new center in FLOOR
meters (anchor + local delta), and the glue writes
`#itemX`/`#itemY`/`#itemRotation` (=0, rotation was baked)/
`#labelPath`, strips the now-baked `"scale"` key from the
`#labelField` JSON, and calls `updateItem()` — the same pipeline the
simple builder uses, so undo/URL/labelField-merge come free.

### Editor behaviour

- Supported commands: M L H V C S Q T A Z, absolute + relative
  (H/V→L, S→C, T→Q normalized on parse; output is absolute
  M L C Q A Z). Packed arc-flag shorthand (`011`) is not tokenized.
- **Draw-mode clicks**: first click places the M, each further click
  appends L or C (**Line / Curve buttons**); the **first point is
  enlarged and highlights yellow on hover — clicking it (or near it)
  closes the path** (mirror of the polyBuilder finish circle) and
  switches to Edit. **Edit-mode clicks**: click a segment to insert a
  point at that spot (de Casteljau split for C/Q); click a point to
  select it — the selected point and the segment into it draw
  **purple** (`#8000c8`); empty-space clicks just deselect.
- Draggable anchors (adjacent control points move rigidly with the
  anchor) + orange bezier control handles with dashed tethers.
  **Selection restyles handles in place — never rebuild handles in a
  mousedown handler**: destroying the node under the pointer kills
  the drag before it starts (the "points won't drag" bug).
- Line ↔ Curve conversion and Delete Point for the selected anchor;
  the **left side pane (≥200 px)** holds the path textarea, synced
  both ways (invalid input = red border, last good model kept). The
  Revert button was removed once undo/redo landed. No snap, no fill
  toggle — stroke-only preview.
- **Closing while the Curve tool is active** appends an editable `C`
  segment back to the subpath start (collinear controls — straight
  until dragged) before the `Z`, so the closing edge can be curved.
  Line-tool closes keep the plain `Z` (implicit straight edge).
- **Pressing an anchor in Edit mode highlights its segment's numbers
  in the textarea** (`highlightSelectedSegmentText()` /
  `segTextRange()`) — on mousedown (touch skipped: focusing would pop
  the on-screen keyboard), and the highlight TRACKS the numbers while
  the point is dragged: `refreshPathOnly()` builds the per-seg strings
  once per frame and reuses them for the Konva path, the textarea,
  and the re-applied selection range (assigning `.value` collapses the
  selection; the single pass is cheaper than the old double
  serialize). Selection is only visible in a focused textarea, so the
  textarea takes focus (deferred — focusing during the native
  mousedown dispatch gets undone by the canvas click's default focus
  handling). While that programmatic selection is untouched
  (`_progSelRange`), the Delete key still means "delete the selected
  point"; any real typing clears the flag and Delete reverts to text
  editing.
- **The reverse direction too**: a caret placed (click / arrows /
  typing) in the textarea selects the matching segment on canvas —
  purple overlay + purple anchor + convert/delete buttons enabled
  (`updateCaretHighlight()`: caret's segment = count of command
  letters up to the caret, 1:1 with segs because the editor always
  serializes explicit command letters).
- **Undo / Redo** (toolbar buttons with the VRC's Momentum
  `icon-undo-regular` / `icon-redo-regular` icons + Ctrl/Cmd+Z,
  Shift+Ctrl/Cmd+Z, Ctrl/Cmd+Y): snapshot stack of the segs model (`pushUndo()` captures
  the PRE-mutation state; 100-entry cap; new edit clears redo). Every
  mutation path is instrumented — draw clicks, path close, convert,
  delete, split, anchor/control `dragstart`, Erase & Start Over, and
  textarea edits (per-keystroke pushes coalesce via an 800 ms window). The shortcuts also fire while typing in the textarea
  (`preventDefault` suppresses native text undo — the model is the
  source of truth and the textarea is rewritten by `refreshAll()`
  anyway). Stacks reset on every `open()`.
- **Zoom + / − toolbar buttons** (mirror of the main VRC zoom
  controls): `zoomBy(1.2 / (1/1.2))` steps about the canvas center,
  clamped to the same `MIN_PX_PER_M`/`MAX_PX_PER_M` range the wheel
  zoom uses. Wheel-zoom-to-cursor and drag-pan are unchanged.
- Close button (and Esc) **applies the path back** — there is no
  cancel path; Revert-then-Close is the undo story inside the
  editor, and the standard VRC undo covers the rest.
- 1 m grid with adaptive step/labels, wheel zoom to cursor, drag to
  pan; **room walls** drawn from `roomWM/roomLM` in the local frame,
  styled to match the main canvas's `drawOutsideWall()` (0.115 m grey
  band + thin `#888` outer line + `#555` room outline); view fits the
  union of the path bbox and the walls so the room context is visible
  on open. Zoom clamps: `MIN_PX_PER_M = 8` (zoom-out capped — the old
  `2` let the shape shrink to a speck) / `MAX_PX_PER_M = 10000`.
  **Handle sizing**: `handleRadius()` is 6 px on screen but capped at
  `MAX_HANDLE_WORLD_M = 0.15` world meters, so zoomed-out handles stop
  growing and can't bury the shape under overlapping circles.
- **Room Part context**: when the editor opens while zoomed into a
  Room Part (`isActiveRoomPart`), the roomcalc glue passes
  `roomOffsetXM/YM` + `roomWM/LM` from `activeRoomX/Y/Width/Length`
  plus a `wallStyle` — `'walls'` (boxRoomPart with default walls →
  grey band) or `'line'` (light blue `#ADD8E6` wall-width 0.115 m
  outline, used for default-walls-removed parts) — and, for a
  `polyRoom`, `roomPolyM` (the `activeRoomAbsPoints` outline in floor
  meters, drawn as a closed light blue line). `fitView()` fits to the
  part's rect / poly bbox, so the editor opens zoomed into that room.
- Toolbar buttons carry `title` tooltips, including the shortcut keys
  (L = Line, C = Curve, Delete = Delete Point, Esc = Close).

### Footguns (learned the hard way)

- The dialog `close` event is **unreliably delivered in some embedded
  browsers** — sometimes never, sometimes late after a re-open (which
  destroyed the new session's stage). Hence: `finishAndApply()` is
  idempotent, invoked directly from the Close button and the Esc
  keydown, and the `close` listener ignores events that arrive while
  `dlg.open` is true.
- The stylesheet must not set a bare `display: flex` on the dialog —
  it overrides the UA's `display: none` for closed dialogs and leaves
  a ghost on screen. `#vrcPathEditorDialog[open]` carries the flex.
- Stage construction must wait for `pathEditor.css` to load
  (`await cssReady`) — without it the flex layout hasn't run and the
  Konva stage is created 0-high. A ResizeObserver on the canvas div
  covers later size changes.
- A dialog-level `keydown` handler stops propagation (except Esc) so
  VRC's document-level shortcuts (Delete = delete item, Space =
  Quick Add) can't fire while editing; Delete/Backspace inside the
  editor deletes the selected anchor instead.
- **Draw-mode clicks must not be eaten by existing geometry.** The
  stage `click` handler only fires when `e.target === konvaStage`, so
  anything listening near the pointer swallows the click silently:
  `previewPath`'s 14 px `hitStrokeWidth` made clicks "do nothing"
  wherever they crossed a drawn segment, and existing anchors did the
  same. Fix: in draw mode `previewPath` and all anchors are
  `listening: false` EXCEPT the closable first point of the open
  subpath. Related: the stage is draggable with Konva's default
  `dragDistance` of 0, so 1 px of jitter during a click became a pan
  and Konva suppressed the click entirely (the intermittent flavor of
  the same bug) — `konvaStage.dragDistance(4)` fixes it.

Both files are in `sw.js` `PRECACHE_ASSETS`; the script is loaded via
`loadScriptOnce(VRC.constants.SCRIPT_PATH_EDITOR)`.

---

## alertDialog "Don't show this again" (dontShowAgainKey)

`alertDialog(headerHtml, mainHtml, dontShowAgainKey)` takes an optional
third arg. When present, the modal shows a **"Don't show this again"**
checkbox (`#dialogAlertDontShowRow` in `RoomCalculator.html`); checking
it persists `localStorage['dontShowAgain~<key>'] = 'true'` and future
calls with the same key return without showing. The save happens on the
checkbox `change` event, NOT on dialog close — the `<dialog>` 'close'
event is delivered async and can race a follow-up `alertDialog()` call
that overwrites the shared key/checkbox state. Unchecking before close
removes the localStorage entry. Keyless calls hide the row.

Current keys: `pathEditor` (Path Editor instructions),
`simplePathEditor` (Draw Simple Path instructions), and the
`insertMessages` entries in `js/items/menuItemsAndMessages.js` via their
optional `dontShowAgainKey` field (`insertSwitch`,
`insertCodecRoomVision`, `insertCodec`). The old ceilingGrid
insertMessages entry was removed — the Ceiling Grid auto-layer flow
shows its own keyless one-time dialog instead (fires only when the
"Ceiling Grid" layer is created). Gate only OK-only informational
dialogs — never errors or dialogs that gather input.

---

## VRC-only text item (vrcText)

`vrcText` is a sibling device of `wdText`. Both render as a `Konva.Label`
containing a `Konva.Tag` background plus a `Konva.Text` child; the
rendering differences are the tag background and the glyph weight
(wdText is a bold, stroked label that mirrors WD's hard-printed text;
vrcText is an intentionally lightweight annotation):

| Device    | Tag fill   | Tag opacity | Glyph `fontStyle` | Glyph `strokeWidth` | Inner text fill (default) | Inner text opacity (default) |
|-----------|------------|-------------|-------------------|---------------------|---------------------------|------------------------------|
| `wdText`  | `#e0e0e0`  | `1`         | `'bold'`          | `1` (`stroke: 'black'`) | `'black'` (driven by `#itemFill` picker) | `1` (driven by `#itemOpacity` picker) |
| `vrcText` | `'white'`  | `0.1`       | `'normal'`        | `0` (stroke disabled)   | `'black'` (driven by `#itemFill` picker) | `1` (driven by `#itemOpacity` picker) |

The glyph stroke and font weight are coupled on purpose: a 1px black
stroke on a regular-weight Helvetica reads as semi-bold, so vrcText
disables the stroke at the same time it drops `fontStyle` back to
`'normal'`. wdText keeps the stroke so a light fill (white / yellow)
stays readable against the opaque grey tag.

Everything else — `data_fontSize`, `configurableColor`, `wdOpacity`,
tilt/lean, rotation, the multi-line `\n` literal handling, the
Details-panel surface, the four-place rule for `data_fontSize`, the URL
`w{n}` font-size encoding, perfectDrawEnabled guarding, the
`removeShadingTrNodes` / `updateTrNodesShading` skip, the
`computeWdTextKonvaFontSize` scale calibration, the `addLabel` skip in
`insertTable` — applies identically to both. The single helper
`isTextItem(deviceId)` is the membership test; every Konva.Label-only
branch routes through it so adding a third text-like item is a
one-line edit.

### wdText labelField convention — `comment` lives INSIDE the JSON blob

`wdText` reuses `data_labelField` as both the rendered glyph AND a
forward-compat carrier for WD attributes VRC doesn't model. The free-
text prefix is the rendered text; the trailing `{...}` JSON blob holds
`comment` + any unknown WD attrs. So a wdText whose WD JSON had
`text: "Love"`, `comment: "my comment"`, and `attributeX: "test"` ends
up with `data_labelField === 'Love {"attributeX":"test", "comment":"my comment"}'`
on the VRC side; the renderer paints `Love` only.

**Rule:** `wdText` puts `comment` INSIDE the JSON blob; every other
boxes-bucket item puts `comment` OUTSIDE the JSON blob as the free-text
prefix (because for those items the rendered glyph slot is unused, so
`comment` takes it). Round-trip is symmetric on import (`wdItem.text`
becomes the prefix, the early `comment` extraction is skipped for
wdText so `wdItem.comment` falls into the late "unused keys" merger
which PREPENDS the captured text to `JSON.stringify(wdItem)`) and on
export (`VRC.io.workspaceDesignerExport.encodeTextItem()` parses `/{.*}/` out of the labelField
and spreads `...extras` onto `workspaceItem` BEFORE the known fields so
VRC-authoritative `text/position/rotation/size/color/opacity` always
win). Full table + cross-reference rows in
`notes/WORKSPACE_DESIGNER.md` → "Comment & unknown-attribute
preservation". `vrcText` is unaffected — it doesn't ride
`customObjects` at all (full record stashed verbatim in
`data.vrc.vrcTexts[]`).

### Workspace Designer round-trip — the only meaningful divergence

Workspace Designer has no rendering for `vrcText`. To keep WD-side
imports clean (`vrcText` items don't appear as anomalous untyped
objects in WD's canvas) while still surviving a "Save Workspace" →
"Open Workspace" round-trip, the export deliberately **skips** the
`customObjects` push for vrcText and instead writes the full item
record into `workspaceObj.data.vrc.vrcTexts[]` — same VRC-namespaced
escape hatch the background image, VRC Groups, and VRC CustomItems
use.

```mermaid
flowchart TB
    canvas["Canvas vrcText<br/>(white tag @ opacity 0.1)"]
    items["roomObj.items[]"]
    bucket["wdBuckets.boxes<br/>(after convertToMeters)"]
    dispatch{"wdBuckets.boxes dispatch"}
    skip["SKIP customObjects"]
    wdtext["customObjects (wdText)"]
    walls["customObjects (boxes)"]
    vrcBlock["workspaceObj.data.vrc.vrcTexts[]<br/>(verbatim, meters, layerName)"]
    wdFile["WD JSON file"]
    restore["Import: push verbatim to roomObj2.items<br/>(BEFORE groups/customItems restore)"]
    rebuild["insertTable -> Konva.Label<br/>render with white tag"]

    canvas --> items
    items --> bucket
    bucket --> dispatch
    dispatch -->|wdText| wdtext
    dispatch -->|vrcText| skip
    dispatch -->|other| walls
    items -. iterate, pick vrcText .-> vrcBlock
    vrcBlock --> wdFile
    wdFile --> vrcBlock
    vrcBlock --> restore
    restore --> rebuild
    rebuild --> canvas
```

### Wire shape — `workspaceObj.data.vrc.vrcTexts[]`

The wire entry is the **full `roomObj.items[]` record**, with three
adjustments:

1. **Always meters.** `x` / `y` / `width` / `height` / `data_zPosition`
   are multiplied by `(1 / 3.28084)` when `roomObj.unit === 'feet'`.
   Mirror of the `data.vrc.groups` / `data.vrc.customItems` blocks.
2. **`data_layerId` → `layerName`.** The layer's display name (string)
   is emitted instead of the UUID so hand-edited WD JSON stays
   human-readable and round-trips don't break when the receiving file
   regenerates layer UUIDs. Default ('0') is implicit. Import resolves
   the name back to a UUID via `workspaceDesignerImport.resolveImportLayerName()` (creates a
   custom layer if the name isn't already present).
3. **`data_groupId` / `data_customItemId` pass through verbatim**, both
   of them, since this record is VRC's own and not a WD object. The vrcText restore runs **before** the
   `data.vrc.groups` / `data.vrc.customItems` restore blocks so the
   group / customItem membership-rebuild passes (which scan
   `roomObj2.items` for matching ids) pick them up automatically.

Implementation cross-reference:

| Site | Where | Behaviour |
|------|-------|-----------|
| Device def | `boxes` array in `js/roomcalc.js` (`id: 'vrcText'`, `key: 'XA'`, `family: 'wdText'`) | URL prefix `XA`; family aligned with wdText so any family-gated code path (currently the WD-import position-math skip) treats them identically |
| Menu | `wallsMenu` array in `createItemsOnMenu` setup | **NOT included** — cone has no menu surface (see "Menu absence" row in the cone section above). The device-def stays in `allDeviceTypes` for round-trip support; only the menu tile is suppressed |
| Render | `insertTable()` text branch | Single branch (`isTextItem(insertDevice.id)`) with `isVrcText` boolean choosing tag fill/opacity |
| WD export — skip | `(wdBuckets.boxes || []).forEach` dispatch | Explicit `else if (item.data_deviceid === 'vrcText') { /* skip */ }` branch sits between wdText and the default wallPush |
| WD export — emit | `workspaceDesignerRoomMetadata.append()`, after the `data.vrc.customItems` emission block | Iterates `roomObj.items`, picks `vrcText`, converts units, swaps layer UUID for layerName |
| WD import — restore | Right after the `data.vrc.backgroundImage` block, **before** groups / customItems restore | `resolveImportLayerName` for layer, push verbatim to `roomObj2.items` |

### Adding a third text-like item

The pattern is now centralized:

1. Add the device-def with `family: 'wdText'` and (typically) a unique
   2-char URL key.
2. Add the device id to `isTextItem(deviceId)` near the top of
   `js/roomcalc.js`.
3. Add the device id to the `insertTable()` text branch with the
   appropriate tag fill / opacity override.
4. Add the device id to the appropriate `wallsMenu` (or other menu)
   array.
5. If the device should be VRC-only like vrcText, mirror the
   `data.vrc.vrcTexts` skip/emit/restore pattern; otherwise add a
   matching `workspaceObjTextPush`-style export branch.

Every other surface (URL encode/decode, font-size on zoom,
removeShadingTrNodes / updateTrNodesShading skip, Details panel,
`updateItem`, copy/paste of `data_fontSize`, the `addLabel` skip in
`insertTable`, etc.) routes through `isTextItem()` and picks up the
new device automatically.

---

## URL Encoding Format

Shareable links are a compressed `?…` query string. Uppercase 2-char
prefixes mark item types (`AB`=Room Bar, `MA`=Ceiling Mic Pro,
`TA`=Rectangle Table, `WA`=Wall, etc.); lowercase letters encode item
attributes (x is implicit, `a`=y, `b`=z, `c`=width, `d`=length,
`f`=rotation, `m`=color, `s`=group ref, `ll`=layer ref,
`cd`=certified-display index, `~text~`=label).
Room-level prefixes: `A` (unit/version), `B` (visibility flags),
`C~ver~` (author version), `D`/`E`/`F`/`G` (walls), `L{n}` (layers),
`H{n}` (groups), and `J{n}` (Custom Items). The room header, `D`/`E`/`F`/`G`
room surface, `L`/`H`/`J` entity block, and item token encoders live in
`js/io/shareableUrl.js`; remaining room URL composition and decode state
mapping remain in `js/roomcalc.js`.

See `notes/URL_ENCODING.md` for the full attribute table, the
complete item-prefix tables, the `B` visibility-flag positions, the
`L{n}` layer encoding, the `H{n}` group encoding (incl. why x/y/z/w/h
are explicit and not derived), worked examples, and the encoder /
parser cross-reference table.

### What the copied hyperlink is called

`copyLinkToClipboard()` writes the clipboard twice over: the plain text
is the address, and the `text/html` flavour is an `<a>` whose text is
`shareLinkDisplayName()`. That name is what somebody reads in whatever
they paste it into, which is a different job from the name stored
inside the link.

| Concern | Where |
|---------|-------|
| Inside a Room Part it names both | `Level 2 - Huddle 4`: the link holds only that one room, so the floor it came from is the context a reader needs. The floor name is `roomObj.name` and the room's is `activeRoomPartItem.data_labelField`, the same field the Room Setup tab edits |
| It is NOT what the link stores | `buildRoomModeLinkSource()` still stores the Room Part's name alone, so opening the link gives a design called `Huddle 4` rather than a doubled-up name. The two are deliberately different |
| Either half may be missing | A blank floor or a blank room name leaves just the other one, and a room named the same as its floor is not repeated (compared case-insensitively). With neither, the old `Video Room Calculator` fallback stands, plus the first video device |
| On the floor plan | Nothing changed: `isActiveRoomPart` is false, so the name is the floor's alone |

---

## VRC Group System

VRC Groups bundle multiple canvas items so they move and rotate as a unit (PowerPoint-style). Groups are a **logical grouping** separate from Konva.js layers.

### Concept

A VRC Group lets the user:
- **Move** all member items together by dragging the Group rect
- **Rotate** all member items together around the Group rect center
- **Delete** the whole group (group rect + all members) in one operation
- **Ungroup** (dissolve) without losing items (Ctrl/Cmd+Shift+G)

### Data Structure

```javascript
roomObj.groups = [
    {
        groupid: "uuid",          // unique identifier (the group's own UUID; stays as `groupid` for parallelism with `roomObj.layers[].layerid`)
        name: "Group 1",          // display name (editable)
        data_layerId: "0",        // VRC layer all members share (matches item.data_layerId convention)
        x: 1.5,                   // top-left of bounding rect, in current unit
        y: 3.84,
        width: 2.5,               // outer bounds in current unit
        height: 3.5,
        rotation: 0,              // degrees
        data_zPosition: 0,        // lowest z of all members
        groupMembers: ["uuid1", "uuid2"]  // item IDs
    }
]
```

Each item in `roomObj.items` carries:
```javascript
item.data_groupId = "groupid-string"  // omitted if not in a group (matches the node.data_groupId Konva attribute)
```

On the Konva node:
```javascript
node.data_groupId = "groupid-string"  // null if not in a group
```

### Selection model

The Group rect **always travels with its members in `tr.nodes()`**. Once any group-related node is selected, `expandSelectionForGroups()` adds the rect plus every member, and Konva's Transformer then moves and rotates the whole bundle natively (preserving relative positions).

- **Group rect**: `listening: false` (passive visual anchor), `draggable: true` (so the Transformer can carry it).
- **Member items**: `listening: true` (the user clicks any member to initiate the group selection), `draggable: true`.
- The user typically clicks any member item to select the group; the selection then expands to `[rect, ...members]`.

### Drag behaviour: Transformer drag vs. member-direct drag

There are two distinct drag paths to keep in mind:

1. **Transformer drag** — user grabs the Transformer's bounding box. `tr.isDragging() === true`. Konva moves every node in `tr.nodes()` natively, preserving relative positions. No manual sync is needed.
2. **Member-direct drag** — user click-drags directly on a single member. Konva's drag system moves only that one node; siblings + Group rect + any CustomItem rects fully contained in the Group would otherwise stay put. The member's **`dragstart`** handler calls `beginGroupDragFollow(node)`, which snapshots the pre-drag positions of every sibling + the Group rect + every "fully-contained" CustomItem rect (via `getCustomItemRectsAllInGroup()`). The member's **`dragmove`** handler then calls `followGroupDragFromMember(node)`, which applies absolute deltas to every snapshotted node AND calls `updateShading(sibling)` for every moved item-member (skipping the Group rect AND CustomItem rects — neither has its own coverage) so each member's `#fov~` / `#audio~` / `#dispDist~` / `#speaker~` / `#label~` coverage tracks the move. Both helpers no-op when `tr.isDragging()` is true to avoid double-shifting during Transformer drags.

   **Why "fully contained" CustomItem rects are part of the Group's drag-follow:** in the common "3 CustomItems inside 1 Group" pattern, every CustomItem's members all share the same `data_groupId`. The Transformer-drag path handles this transparently because `expandSelectionForGroups()` adds every overlapping CustomItem rect to `tr.nodes()`. The member-direct drag path bypasses Transformer entirely, so without snapshotting those rects in `beginGroupDragFollow()` the Group's chairs would slide out from under the un-moved CustomItem rects. The "all members in this Group" rule ensures we only carry CustomItems whose entire shape is rigid with the Group; a CustomItem with members split across multiple Groups stays put because shifting its rect would visually detach it from the un-moved members.

**Why snapshot in `dragstart`, not `dragmove`?** By the first dragmove fires, Konva has already advanced the dragged node's `x()` / `y()` past their pre-drag values (the few-pixel jump it takes for Konva to recognise a drag). Snapshotting at that point bakes the offset into `startPos`, so every subsequent `dx = target.x() - startPos.x` underreports the true delta by exactly that initial jump — and the rect/siblings drift behind the dragged member by that amount for the rest of the drag. `dragstart` fires before any positional change, so capturing then keeps `startPos` at the true pre-drag value and the deltas stay accurate from the very first dragmove. `followGroupDragFromMember()` retains a fallback `beginGroupDragFollow()` call in case any code path skips the dragstart hook.

The snapshot is cleared on each `dragend` (member's `dragend`, table's `dragend`, and `tr.on('dragend')` all call `endGroupDragFollow()`).

#### Snap to Objects on a Group bundle

The "Snap to Objects" feature (`snapToGuideLines()`) and the grid snapper (`snapCenterToIncrement()`) both engage on Group bundle drags via the bundle-aware helper `snapBundleToGuideLines()`. The bundle's RECT is the snap source — members never contribute snap edges. `getLineGuideStops()` accepts an `excludeBundle = { groupId, customItemId }` arg so the dragged bundle's own rect is excluded as a snap target; the same filter also drops every node carrying any `data_groupId` / `data_customItemId` from the candidate list, so only bundle rects + non-bundled items remain as snap targets. Drag-style branches:

- **Transformer drag** (`tr.isDragging() === true`): the rect has already moved with everyone. Snap delta is computed against the rect's current bounds and applied to the rect + every member (Konva won't propagate to siblings during a Transformer drag, so we shift them all manually). Idempotent across re-fires within a frame — after the first apply the rect sits exactly on the snap line, so the next dragmove's call computes delta = 0.
- **Member-direct drag** (`tr.isDragging() === false`): only `e.target` has moved. `_groupDragSnapshot` is read to project the rect's would-be position (`rect.startPos + member.dragDelta`); snap is computed against that projection; the snap delta is applied to `e.target` only. The existing `followGroupDragFromMember()` at the tail of the dragmove handler then propagates the new delta (drag delta + snap delta) to the rest of the bundle.

#### Snap to Objects on Item Resize

PowerPoint-style snap engages when the user drags a Transformer resize handle on a single, axis-aligned item. Implemented via `tr.boundBoxFunc(snapResizeBoundBox)` registered once at module init (right after the `tr = new Konva.Transformer(...)` block). `boundBoxFunc` is invoked by Konva inside the transform calculation, BEFORE the new scale/position is applied to the node, so the snapped box becomes the actual applied transform — no one-frame visual lag.

Eligibility (any miss → return `newBox` unchanged):

- `snapGuidelinesCheckBox` checked
- `tr.nodes().length === 1`
- node's `data_deviceid` is not `'group'` / `'customItem'` / `'pathShape'` / `'cone'`
- `tr.getActiveAnchor()` is set and not `'rotater'`
- rotation ∈ {0°, 90°, 180°, 270°}

Anchor names decode to LOCAL (pre-rotation) edges. `mapLocalEdgesToWorld(local, rot)` rotates those into the visible world-AABB edges, so corner anchors (e.g. `bottom-right`) snap both axes simultaneously. `worldAabbFromBox(box, rot)` and `boxFromWorldAabb(aabb, rot)` are inverses of each other and handle the local↔world width/height swap that occurs at rot 90° / 270°. Snap targets come from `getLineGuideStops(node, true)` — same source list the drag-snap path uses; `resize=true` excludes center edges, matching PowerPoint's edge-only resize-snap behaviour. Each moving edge picks the nearest stop within `GUIDELINE_OFFSET` (5 px). Magenta guides render via the existing `drawSnapGuides()` and are cleared in `tr.on('transformend')`.

**Konva `boundBoxFunc` rotation units footgun:** the `oldBox` / `newBox` objects Konva passes to `boundBoxFunc` carry `rotation` in **RADIANS**, not degrees — Konva's `_fitNodesInto` builds the box via `i.getAngle(this.rotation())`, which is the degrees→radians converter when `Konva.angleDeg=true` (the default). `snapResizeBoundBox` converts via `rotation * 180 / Math.PI` and matches against {0, 90, 180, 270} with a 0.5° tolerance for floating-point drift. On return, the snapped box's `rotation` field is overwritten with the original `newBox.rotation` (radians passthrough) so Konva's downstream matrix math (`h.rotate(t.rotation)`) gets the units it expects. This is unrelated to `node.rotation()` on the actual Konva node, which uses degrees per the `Konva.angleDeg` setting. See [notes/TECH_NOTES_KONVA.md](notes/TECH_NOTES_KONVA.md) — degrees-vs-radians is a recurring Konva footgun.

`boundBoxFunc` does NOT fire during drag, so the existing drag-snap path (`snapToGuideLines(e)` from per-item `dragmove` handlers) is untouched. Bundles already have `tr.resizeEnabled(false)`, so the bundle guard on `data_deviceid === 'group' | 'customItem'` is defensive.

#### Selection promotion in `dragmove`

The existing item `dragmove` handlers in `tblWallFlr` and `imageItem` contain a "promote to tr.nodes() if not already there" block (so click-then-drag on an unselected item still works). For group members this would clobber the whole-group selection down to just the dragged item. Both handlers now branch on `data_groupId`:

- **Group member** → `tr.nodes([target])` then `expandSelectionForGroups()` to re-add the rect + every sibling.
- **Non-group item** → original behaviour (single-item selection + conditional resize anchors).

### Konva Layout

The Group rect lives in `groupGroupRects` (a `Konva.Group` added to `layerTransform` **before** all item groups so it renders behind items):

```
layerTransform
  └── groupGroupRects        ← Group rects (light blue / dashed blue stroke; opacity 0 default, 0.2 when selected)
  └── groupStageFloors
  └── groupTables
  └── groupChairs
  └── ... (item groups)
  └── groupVideoDevices
  └── groupMicrophones
```

### Group Rect Properties

| Property | Value |
|----------|-------|
| `data_deviceid` | `'group'` |
| `data_groupId` | the group's UUID |
| `data_layerId` | inherited from members |
| `data_labelField` | the group's `name` |
| `fill` | `'#8FD9FB'` (light blue, baked-in) |
| `stroke` | `'blue'`, `strokeWidth:1`, `dash:[6,4]` |
| `opacity` | `0` by default (rect is visually absent), raised to `0.2` while selected by `updateTrNodesShading()` and dropped back to `0` by `removeShadingTrNodes()`. Selection state therefore conveys via opacity only — stroke/fill never change |
| `draggable` | `true` (so Transformer can carry it in `tr.nodes()`) |
| `listening` | `false` (passive visual anchor; user selects via any member item) |
| Bounds | Computed from `getMemberBoundingRect()` (Konva `getClientRect`); flush with the items, **no padding** so the rect matches the Transformer's tight blue box exactly |
| Transformer | rotation-only (`tr.enabledAnchors([])`, `tr.resizeEnabled(false)`) — once grouped, items always move together as a unit, so resize is meaningless |

### Right-click menu behaviour

The right-click menu's **Group** entry is disabled when:
- Fewer than 2 items are selected (excluding the Group rect itself), OR
- All selected items already belong to the same single Group (regrouping the same items would just dissolve and recreate the existing Group — a no-op).

CustomItem state is **NOT** a factor — see "Group / CustomItem nesting model" below for why.

The **Ungroup** entry is enabled whenever the selection contains a Group rect or any Group member. (When the selection is purely a CustomItem bundle with no Group involvement, Ungroup is naturally disabled because no member carries a `data_groupId`.)

The same two rules drive the **Create Group** entry on the ellipse menu (`#itemActionsMenu` built by `toggleItemActionsMenu()`), so the right-click menu and the ellipse menu always agree about when Group is offered.

### Group / CustomItem nesting model

The Group and CustomItem systems are intentionally asymmetric:

> **A Group CAN contain CustomItems.**
> **A CustomItem CANNOT contain Groups.**

This rule is enforced at three places, summarized here:

| Operation | Effect on `data_groupId` | Effect on `data_customItemId` |
|-----------|--------------------------|--------------------------------|
| `createGroup()` | Sets it on every member to the new Group's id (after dissolving any pre-existing Groups the items were in) | **Untouched.** A Group containing items that were already CustomItem members keeps those CustomItems alive. |
| `createCustomItem()` | **Dissolves every touched Group** via `ungroupItems(id, true)`. After create, every member has `data_groupId === null`. | Sets it on every member to the new CustomItem's id (after dissolving any pre-existing CustomItems the items were in). |
| `ungroupItems(id, true)` (right-click "Ungroup", `Ctrl/Cmd+Shift+G`) | Cleared on each member; rect destroyed; `roomObj.groups[]` entry removed | **Untouched.** Ungrouping a Group preserves any nested CustomItems intact. |
| `ungroupCustomItem(id, true)` ("Remove Custom Item") | **Untouched.** Dissolving a CustomItem leaves the Group it was nested in alone. | Cleared on each member; rect destroyed; `roomObj.customItems[]` entry removed |

**An item can therefore carry both `data_groupId` AND `data_customItemId` simultaneously** when a CustomItem is nested inside a Group. The CustomItem rect tags along during Group drags via `getCustomItemRectsAllInGroup()` (see "Member-direct drag" below). Selection precedence remains Group > CustomItem (a click on a doubly-nested member expands to the Group bundle; clicking the CustomItem rect directly is what surfaces the CustomItem bundle).

#### Create-action enable matrix

| Selection state | Create Group | Create Custom Item |
|-----------------|--------------|--------------------|
| 2+ items, no shared bundle | enabled → creates Group | enabled → creates CustomItem |
| Some/all items in one or more Groups | enabled → dissolves any pre-existing Groups, creates a single new Group covering the selection (CustomItems on those items survive) | enabled → dissolves every touched Group, then creates the CustomItem |
| All items share one Group | disabled (no-op regroup) | enabled → dissolves that Group, then creates the CustomItem |
| All items share one CustomItem | enabled → wraps the CustomItem in a new Group (a Group containing exactly that one CustomItem is a legitimate state) | disabled (no-op recreate) |
| Items from multiple CustomItems | enabled → wraps them all in a single Group (the canonical "multiple CustomItems added to a Group" case — every CustomItem is preserved) | enabled → dissolves all the source CustomItems, creates a single new CustomItem covering everything |

**Group → CustomItem is always destructive of Group state**, but **CustomItem → Group is always non-destructive of CustomItem state**. The asymmetry is the entire point of the model.

**Side effect on the Group → CustomItem path — co-tenants lose Group membership.** If Group G has members `[A, B, C, D]` and the user selects `A, B` for a new CustomItem, dissolving G also clears `data_groupId` on `C, D` (they are not in the new CustomItem; they simply become loose items). This is the trade-off of keeping the dissolve a single atomic call to `ungroupItems()`. The surgical alternative (remove only `A, B` from G's `groupMembers` and recompute the rect) would frequently leave a Group of size <2, which the rest of the code does not gracefully tolerate.

In practice the co-tenant side effect is rare because `expandSelectionForGroups()` expands any partial-Group selection back to the whole Group bundle before the user can act on it.

### Key Group Functions

| Function | Purpose |
|----------|---------|
| `createGroup(nodesToGroup?)` | Groups current `tr.nodes()` (or passed nodes). Filter excludes existing Group rects AND CustomItem rects (only real items can be Group members; CustomItem rects in the selection contribute their member items via `expandSelectionForGroups()` and stay as their own independent bundle). Members keep their existing `data_customItemId` — a Group can wrap one or more CustomItems. Layer conflict → moves all to `drpAddItemLayer`. Re-runs `expandSelectionForGroups()` at the end so an immediate Ctrl+C still includes any CustomItem rect that was filtered out of `finalNodes`. |
| `ungroupItems(groupId, keepItems)` | `keepItems=true` = Ungroup (keep items). `keepItems=false` = hard-delete members too. Either way, `data_customItemId` on members is left intact — a CustomItem nested inside a Group survives ungrouping. |
| `ungroupSelectedItems()` | Calls `ungroupItems(..., true)` for all groups in `tr.nodes()`. |
| `insertGroupRect(groupObj)` | Creates the Konva Rect (`fill:'#8FD9FB'`, `stroke:'blue'`, `opacity:0`; `listening:false`, `draggable:true`; no per-rect drag handlers; rides in `tr.nodes()` and is moved by Konva natively). |
| `updateGroupBounds(groupId)` | Recalculates group rect pixel bounds from member `getMemberBoundingRect()`. **Currently used only at create time** (rect travels with members during drags). Kept available for future "rebuild after Details-panel edit". |
| `getMemberBoundingRect(node)` | `node.getClientRect({ skipShadow: true, relativeTo: layerTransform })` — same call the Transformer uses internally. Returns the tight visual bbox in `layerTransform`-local coords. |
| `getGroupById(groupId)` | Finds a group object in `roomObj.groups`. |
| `getGroupMemberNodes(groupId)` | Returns all Konva nodes across all item groups whose `data_groupId` matches. |
| `ensureGroups(obj?)` | Ensures `roomObj.groups` (or `obj.groups`) exists as an array. |
| `expandSelectionForGroups()` | Post-click/drag-select hook that expands `tr.nodes()` to `[rect, ...members]` whenever any group-related node is selected. |
| `followGroupDragFromMember(node)` | Called from each member's `dragmove`; shifts siblings + Group rect + every CustomItem rect "fully contained" in the dragged Group to match a member-direct drag. No-op during a Transformer drag (`tr.isDragging()`). |
| `endGroupDragFollow()` | Called from `dragend` handlers (member, table, `tr`) to clear the drag-follow snapshot. |

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd+G` | Group selected items |
| `Ctrl/Cmd+Shift+G` | Ungroup (dissolve, keep items) |

### Critical Guards

**`updateRoomObjFromTrNode()`** — must skip group rects (Konva nodes
with `data_deviceid === 'group'` carry no `allDeviceTypes` mapping, so
the `parentGroup` lookup at the top of the loop short-circuits with a
`console.error` — defensive guards in any new walker code should do the
same):
```javascript
if (node.data_deviceid === 'group') return;
```

> The active canvas → `roomObj.items` writer is
> `updateRoomObjFromTrNode()`, called from the top of `canvasToJson()`.
> See the "Where `data_groupId` Must Be Updated" table below. (The
> legacy nested `getNodesJson()` was removed when `roomObj.items` was
> flattened in May 2026.)

**`updateTrNodesShading()`** — members excluded from blue outline:
```javascript
if (node.data_groupId && node.data_deviceid !== 'group') return;
```

**`allNodeShapeGroups`** does NOT include `groupGroupRects`. Group rects are managed separately.

### Where `data_groupId` Must Be Updated

When adding new data to items, the four-place rule still applies. For `data_groupId` specifically:

| Location | Function | Done? |
|----------|----------|-------|
| `insertShapeItem()` → `updateNodeAttributes()` | `node.data_groupId = attrs.data_groupId \|\| null` | ✓ |
| `insertTable()` | `tblWallFlr.data_groupId = attrs.data_groupId \|\| null` | ✓ |
| `canvasToJson()` → `updateRoomObjFromTrNode()` | `if (node.data_groupId) itemAttr.data_groupId = node.data_groupId` (push branch); also patches the existing entry's `data_groupId` in the `roomObjItemsMap`-hit branch so groups added/removed via direct `roomObj.items[].data_groupId` mutation stay in sync after the next canvasToJson | ✓ |
| `copyToCanvasClipBoard()` | Copy `data_groupId` with UUID remapping on paste | ✓ |

> **Why this matters:** the actual canvas → `roomObj.items` writer is
> `updateRoomObjFromTrNode()`, which only walks `tr.nodes()`. After a
> paste/duplicate, the new items aren't in `roomObjItemsMap` yet, so
> they go through the "push fresh `itemAttr`" branch — which means the
> writer code itself must include the field, otherwise it's silently
> dropped on the round-trip and `createShareableLink()` emits no
> `s{n}` for the affected members (URL persistence breaks for pasted
> groups). (The legacy nested `getNodesJson()` was removed in May 2026
> when `roomObj.items` was flattened from an object-of-arrays to a
> flat array.)

### Details panel for a selected Group

When the current selection is exactly one Group's bundle (the rect plus only members of that same group), the right-hand Details panel shows **Group fields** instead of either single-item or multi-item fields. Detection happens in `enableCopyDelBtn()` via `getActiveGroupSelection()`; if it returns a match, the single-item Details panel is shown and `updateFormatDetails()` is called with the Group rect's id.

Fields shown for a Group:
- **Group Name** (the `Item Label:` field re-labelled; backed by `group.name` and `rectNode.data_labelField`)
- **Layer** (backed by `group.data_layerId`; the dropdown's `onchange` handler calls `updateItemLayer()` which has a Group-rect branch that cascades the layer to every member)
- **X / Y** (backed by `rectNode.x()` / `rectNode.y()` — the rect's unrotated top-left, same convention as tables/walls)
- **Z** (backed by `group.data_zPosition`)
- **Width / Length** — display-only (`disabled = true`); these reflect the bounding box of the members and are recomputed by `updateGroupBounds()` / the Konva Transformer, never typed in directly
- **Rotation** (backed by `rectNode.rotation()`)

Fields hidden for a Group: `itemNameDiv`, `labelPathId`, `itemTopElevationDiv`, `itemDiagonalTvDiv`, `itemVheightDiv`, `trapNarrowWidthDiv`, `tblRectRadiusRow`, `tblRectRadiusDiv`, `tblRectRadiusRightDiv`, `itemTiltSlantDiv`, `itemTiltDiv`, `itemSlantDiv`, `itemOffsetDiv`, `roleDiv`, `mountDiv`, `colorDiv`. The non-group branch of `updateFormatDetails()` re-shows `itemNameDiv` at the top so a subsequent click on a normal item finds the div in its default-visible state.

Click-on-a-member also reroutes to Group fields: `updateFormatDetails()` swaps the clicked member's `shape` over to the Group rect when `shape.data_groupId` is set, so the very first click immediately shows Group details (no flicker between member details and group details).

### Update flow for a selected Group

`updateItem()` has a fast-path at the top: if the displayed `itemId` matches a `roomObj.groups[].groupid`, it routes to `updateGroupItem(group)` and returns before any of the per-item logic runs (which is built around `roomObjItemsMap.get(id)` and would otherwise silently no-op for groups).

`updateGroupItem(group)` reads the form values, computes deltas against the current state, then:

1. **Translation** (`deltaX`, `deltaY` in pixels): every member node + the rect + every CustomItem rect "fully contained" in this Group (via `getCustomItemRectsAllInGroup()`) get `node.x(node.x() + dX)` and `node.y(node.y() + dY)`. Done first so the rotation pivot computed next is the new visual centre. The fully-contained CustomItem rects ride along for the same reason they do in member-direct drag (see "Member-direct drag" above) — without this, a Details-panel X/Y edit on a Group would leave the CustomItem rects floating where they were.
2. **Rotation** (`deltaR` degrees): rigid rotation around the rect's (post-translation) visual centre via `rotateNodeAroundPoint(node, cx, cy, deltaR)`. The helper rotates the node's origin around `(cx, cy)` AND adds `deltaR` to the node's own rotation — that combination keeps every point of the node rigid with the rotation around `(cx, cy)`. Applied to every member, to the Group rect, and to every fully-contained CustomItem rect.
3. **Z elevation** (`deltaZ`): added to every member's `data_zPosition`. A member with no `data_zPosition` (or a NaN/non-numeric value) is treated as `0` via `Number(m.data_zPosition) || 0`, so the resulting value lands at exactly `deltaZ` for those members. The `if (deltaZ !== 0)` guard avoids polluting nodes that previously had no `data_zPosition` with an explicit `0` when the user didn't actually change Z. The group object's `data_zPosition` is then set to the new form value (matches the new minimum since everyone shifted by the same delta).
4. **Group name**: written to `group.name` and `rectNode.data_labelField`.
5. **Layer cascade**: if the layer changed, `group.data_layerId`, `rectNode.data_layerId`, and every member's `data_layerId` are updated and `applyLayerStateToNode()` is run on each.
6. **Coverage realignment**: `updateShading(member)` is called on every member so `#fov~`, `#audio~`, `#dispDist~`, `#speaker~`, and `#label~` nodes follow the moves. (`updateShading()` reads each member's current centre/rotation and re-positions the coverage node — same call the per-member `dragmove` and `transform` handlers make natively.)

Width/Length deltas are intentionally NOT applied because the form fields are disabled. Rotation delta is computed as `newRot - currentRot` without normalising to the shortest path; member rotations may end up with values outside `[-360, 360]` after large rotations, which Konva renders correctly but produces unusual values in the saved JSON. If this becomes a UX issue, normalise `deltaR` to `[-180, 180]` and explicitly set the rect's rotation back to `newRot` after the rigid rotation completes.

### Live Details-panel refresh during drag and rotate

When a Group is selected and the user moves or rotates it on the canvas (rather than typing into the form), `refreshGroupDetailsFromCanvas()` updates the Details panel's `itemX`, `itemY`, `itemRotation`, `itemWidth`, `itemLength` inputs from the current rect state. This mirrors the per-item `if (tr.nodes().length === 1) updateFormatDetails(...)` call in the `imageItem`/`tblWallFlr` `dragmove` handlers, but is keyed off `getActiveGroupSelection()` so it's a no-op outside Group selections.

Hook points:

| Event | Why |
|-------|-----|
| `tr.on('dragmove')` | Transformer-driven group drag — Konva moves all nodes natively, so the rect's x/y reflect the drag in real time |
| `tr.on('dragend')`   | Final flush after Transformer drag (catches missed-frame edge cases) |
| `tr.on('transform')` | Group rotation (rotate anchor) — rotates every node around the bbox centre, so rect.x/y AND rect.rotation update mid-drag. Refresh runs before the existing `if (trNodesLength !== 1) return` early-out because group bundles have `trNodesLength > 1` |
| `tr.on('transformend')` | Final flush after rotation |
| `followGroupDragFromMember()` | Member-direct drag — refresh fires after the snapshot delta is applied to siblings + rect |

### Done (recent)

- **Copy / paste / duplicate (Ctrl/Cmd+C, V, D, and the right-click menu)**
 — Group rects ride through the clipboard as a special
 `{ isGroupRect, oldGroupId, groupAttrs }` entry alongside the regular
 member entries (which carry `data_groupId` in `newAttr`). On paste,
 every Group rect in the clipboard mints a fresh `groupid` via
 `crypto.randomUUID()`; member items get their `data_groupId` remapped to the
 new id, a fresh `roomObj.groups` entry is pushed (with the offset
 top-left and `groupMembers` rebuilt from the new uuids), and
 `insertGroupRect()` materializes the rect on canvas. Members of
 incomplete groups (rect missing OR some members absent) paste as
 ungrouped, mirroring the URL/WD-import "drop empty groups" rule.
 The new bundle (rect + all members) is selected after paste so the
 Details panel immediately shows Group fields. Clipboard is
 JSON-serialized to `localStorage`, so cross-tab copy/paste works too.
 See `copyToCanvasClipBoard()` and `pasteItems()` for the
 implementation.
- **URL encoding** — `H{n}` room-level prefix for group definitions plus
 `s{n}` on items. See the "Group URL Encoding" section in
 `notes/URL_ENCODING.md` for the format and the implementation
 cross-reference table.
- **Workspace Designer round-trip** — items carry their `data_groupId`
 on the WD JSON as the WD's own `"groupId"` attribute, and the
 Group rect's geometry / metadata round-trips via
 `workspaceObj.data.vrc.groups[]`. See the stub immediately below and
 `notes/WORKSPACE_DESIGNER.md` for the full format and the
 implementation cross-reference table.

### Workspace Designer Group Round-Trip

The Workspace Designer groups objects by a `"groupId"` attribute, and
VRC writes both its Groups and its CustomItems through it. Each member
carries its bundle's id, and the bundle itself (geometry, metadata,
`layerName`) is stashed in `workspaceObj.data.vrc.groups[]` or
`data.vrc.customItems[]` (always meters, VRC top-left coords). An item
in a CustomItem that sits inside a Group carries the **outer Group**,
so the WD moves the whole Group as one, and the CustomItem record lists
those items in `customItemMembers`. On import `groupId` and the older
`group` read the same; an id that matches a CustomItem record becomes
`data_customItemId`; an id with no record at all was made in the WD and
becomes a new VRC Group, sized once its members are drawn
(`measureGroupBoundsWhenDrawn()`). Empty bundles are filtered.

See `notes/WORKSPACE_DESIGNER.md` for the JSON shape, the coordinate
asymmetry between items and groups, hidden-layer handling, and the
implementation cross-reference table.

---

## VRC Custom Item System

VRC Custom Items are a **second, parallel** flat grouping mechanism
that runs alongside Groups. Concept-wise they bundle a set of items so
they move and rotate as a unit, the same way Groups do — but they have
their own selection precedence, their own data structures, and their
own UI surfaces. The existing Group system is unchanged.

Both mechanisms are **flat** (one layer deep). Multiple Custom Items
may live inside a Group (a Custom Item's members can additionally
share a `data_groupId`), but a Group cannot live inside a Custom Item.

**Important rule: a CustomItem rect is NEVER a Group member.** When the
user creates a Group with a CustomItem rect in the selection,
`createGroup()` filters the CustomItem rect out of `finalNodes`. The
CustomItem's *member items* (already pulled in by
`expandSelectionForGroups()`) are added to the new Group individually
with shared `data_groupId`; the CustomItem rect remains an independent
bundle. This keeps `roomObj.groups[].groupMembers` strictly a list of
real items, which is what `copyToCanvasClipBoard()`'s completeness
check (and the URL / WD round-trips) assume. The
`getCustomItemRectsAllInGroup()` helper then makes the CustomItem rect
ride along when the new Group is dragged or rotated. The mirror rule
already holds for `createCustomItem()` — Group rects are filtered out
and only items become CustomItem members.

### Selection precedence: Group > Custom Item > single

Clicking any item in a Group selects the whole Group bundle. Only when
the clicked item is **not** in a Group does the Custom Item bundle
take over and select all of its members. This precedence is enforced
in `expandSelectionForGroups()` and `getActiveCustomItemSelection()`.

### Data structure

```javascript
roomObj.customItems = [
    {
        customitemid: "uuid",          // per-INSTANCE id, regenerated on paste/duplicate (mirrors group.groupid)
        customItemBaseId: "uuid",      // per-TEMPLATE id, "family" id — STABLE across copies, pastes, exports,
                                       // and IDB library entries. Two canvas instances of the same library
                                       // template share one customItemBaseId. See "VRC Custom Item Library"
        name: "Custom Item 1",         // editable display name (customItemName in the export format; legacy alias data_labelField still read on import)
        data_layerId: "0",             // VRC layer all members share
        x: 1.5,                        // top-left of bounding rect, in current unit
        y: 3.84,
        width: 2.5,
        height: 3.5,
        rotation: 0,
        data_zPosition: 0,
        customItemMembers: ["uuid1", "uuid2"]  // item IDs
    }
]
```

Each item in `roomObj.items` carries:

```javascript
item.data_customItemId = "customitemid-string"   // omitted if not in a customItem
item.data_groupId       = "groupid-string"        // omitted if not in a group; can coexist with data_customItemId
```

**`customitemid` vs `customItemBaseId` — when to use which:**
- `customitemid` is the **instance** id. It's regenerated on paste/duplicate (the new copy is a distinct bundle on the canvas). All four-place-rule wiring (`data_customItemId` on member nodes, clipboard remapping, etc.) uses `customitemid`.
- `customItemBaseId` is the **template / "family"** id. It persists across copies, paste, export, and IDB library round-trips. It's the **primary key** of the `customItems` IndexedDB store and the dedup key on import. Every copy of a CustomItem on the canvas points back to the same library template via this id.
- Edits to ANY canvas instance with a matching baseId auto-save back to the same library record (see auto-save flow in "VRC Custom Item Library"). The "strict family" model means there is no per-instance override of the template — diverging two instances requires explicitly changing one's `customItemBaseId` (no UI for this in v1).

### Konva rendering

Custom Item rects live in `groupCustomItemRects` (a `Konva.Group`
added to `layerTransform` AFTER `groupGroupRects` so a Custom Item
visually sits on top of a Group it lives in, but still renders behind
the items themselves):

```
layerTransform
  ├── groupGroupRects        ← Group rects (light blue / dashed blue)
  ├── groupCustomItemRects   ← CustomItem rects (light green / dashed green)
  ├── groupStageFloors
  └── ...item groups
```

The rect's appearance and behaviour mirror the Group rect with two
visual tweaks:

| Property | Group rect | CustomItem rect |
|----------|------------|-----------------|
| `fill`   | `'#8FD9FB'` | `'#B6EAB0'` |
| `stroke` | `'blue'`, `dash:[6,4]` | `'green'`, `dash:[4,4]` |
| `data_deviceid` | `'group'` | `'customItem'` |
| Default `opacity` | `0` (opacity-only highlight on select) | `0` (same) |

### Snap to Objects on a CustomItem bundle

Snap to Objects and the grid snapper engage on CustomItem drags via the same `snapBundleToGuideLines()` helper used for Groups (see "Snap to Objects on a Group bundle" in the Group section above). The CustomItem rect drives the snap; member items never contribute snap edges. `getLineGuideStops()` drops every node carrying a `data_groupId` / `data_customItemId` — only bundle rects + non-bundled items remain as snap targets — and the `excludeBundle` arg additionally excludes the dragged CustomItem's own rect. Drag-style branches mirror the Group case (Transformer drag shifts rect + every member; member-direct drag shifts `e.target` and lets `followCustomItemDragFromMember()` propagate the snap delta).

### UI

Custom Item actions are exposed via two surfaces:

1. The per-item ellipse button (`#btnUpdateItemEllipse` /
   `#btnMultiUpdateItemEllipse`) next to the `Update Item` /
   `Update Multiple Items` buttons in the Details panel — this is the
   primary surface and carries the full set of CustomItem actions
   (create, unjoin, export, library add/remove).
2. The canvas right-click menu — carries `Create Custom Item` only
   (see "Right-click menu CustomItem entry" below). The right-click
   surface is intentionally a subset so the menu stays compact.

The ellipse menu (`#itemActionsMenu`, built by
`toggleItemActionsMenu()`) carries:

| Menu item | Enabled when |
|-----------|--------------|
| `Create Group` | 2+ items selected, AND not all already in the same Group, AND the selection is NOT *exactly* one CustomItem bundle. The single-CustomItem-bundle case is excluded because the bundle is already a logical grouping; wrapping it in a 1-CustomItem Group would be a no-op visually. **Mixed selections (CustomItem bundle + outside item) still allow Group creation** — wrapping one or more CustomItems in a Group is supported and preserves every CustomItem (see "Group / CustomItem nesting model" above) |
| `Ungroup` | Selection contains a Group rect or a Group member. Ungrouping never destroys nested CustomItems |
| `Create Custom Item` | 2+ items selected, **OR** a single `pathShape` selected. Not all already in the same Custom Item. **Every** Group touched by any selected item is auto-dissolved during creation (Group → CustomItem is always destructive of Group state — even Group co-tenants outside the selection lose their `data_groupId`). The menu item stays enabled regardless of Group state. Clicking opens the name-required dialog `#dialogCustomItemAdd` (see below) — `createCustomItem()` is never invoked without a name from this surface. **Single-pathShape exception**: Custom Path Shapes are user-authored geometry, so wrapping a lone pathShape in a CustomItem is a legitimate "save this shape to the library" workflow — the usual "redundant 1-item bundle" objection doesn't apply |
| `Unjoin Custom Item` | Selection is *exactly* one CustomItem bundle (one CustomItem rect plus only its members; no Group rect). Same predicate as `getActiveCustomItemSelection()` — i.e. enabled in exactly the cases where the Details panel shows the "Custom Item Name:" field. Multi-CustomItem selections, bare-member selections (no rect), and Group-containing selections all leave this disabled; the user is expected to click into the specific CustomItem bundle they want to dissolve. Unjoining a CustomItem never destroys the Group it was nested in |
| `Export Custom Item` | Single CustomItem bundle selected. Opens a `.vrcCustomItems.json` file save dialog and concurrently persists to the IDB library. Pre-condition: the bundle must have a non-empty `name`; otherwise `exportCustomItem()` surfaces a "Custom Item Name Required" `alertDialog`. See "VRC Custom Item Library" |
| `Add to Custom Library` | Single CustomItem bundle selected AND its `customItemBaseId` is NOT currently in the in-memory `customItemLibraryIds` cache (i.e. not in IDB). Shown mutually exclusive with `Remove from Library` |
| `Remove from Library` | Single CustomItem bundle selected AND its `customItemBaseId` IS in the library. Deletes the IDB record and unmarks the cache. The canvas instance is untouched — the bundle still works, it just won't auto-save on edits or appear in the Quick Add palette |

#### Right-click menu CustomItem entry

The canvas right-click menu (built by `createRightClickMenu()`) carries
a single CustomItem action — `Create Custom Item` — sitting just below
`Quick Add`, where the legacy `Zoom 100%` entry used to live. Zoom
reset is still available through the toolbar zoom controls and the
existing zoom keyboard shortcuts, so removing it from the right-click
menu loses no functionality. `Unjoin Custom Item`, `Export Custom
Item`, `Add to Custom Library`, and `Remove from Library` remain
ellipse-only — those actions need the Details panel context (single
CustomItem bundle selected) and would be noise on the right-click
menu.

Both surfaces use the same `canGroup` / `canCustomItem` formulas (see
`createRightClickMenu()` and `toggleItemActionsMenu()`), so they
always agree about when Group / Create Custom Item is offered. The
right-click click handler dispatches to `openCreateCustomItemDialog()`
— same entrypoint as the ellipse menu — so the name-required dialog
flow is identical no matter which surface the user invoked from.

#### Entering a Room Part on touch devices

Entering (zooming into) a `boxRoomPart` / `polyRoom` is normally a
Konva `dblclick` on the item (wired in `insertTable()`; calls
`zoomRoomPart(tblWallFlr)`). That handler is bound to `'dblclick
dbltap'` — Konva fires a separate `dbltap` event name for a
touch double-tap rather than `dblclick`, so both are needed for the
gesture to work on a touchscreen.

Two menu-based alternatives exist for touch devices where a
timing-sensitive double-tap is awkward, mirroring the CustomItem
pattern above:

- **Right-click menu**: an `Enter Room` entry sits just below
  `Duplicate`, rendered ONLY when the pointer is over a Room Part
  (`enterRoomTarget` — the `resolveItemAncestor()` of the
  `layerTransform.getIntersection()` hit — is a `boxRoomPart` /
  `polyRoom`; the dispatch zooms that captured node, so it works even
  when the Room Part is part of a multi-selection). The menu's
  existing long-press-to-right-click path (`rightClickTouchTimer`,
  armed whenever `mobileDevice !== 'false'` — covers
  iOS/Android/RoomOS/Tesla) makes this reachable on touch without any
  double-tap timing at all. Note: like a left-click, the hit test
  returns the TOPMOST node — a table lying inside a Room Part's rect
  can still be right-clicked wherever the table itself is the top hit.
- **Ellipse menu** (`toggleItemActionsMenu()`): `Enter Room` leads the
  menu (above Create Group), shown only for a single-Room-Part
  selection (`tr.nodes().length === 1 && (data_deviceid ===
  'boxRoomPart' || 'polyRoom')`). This is the most touch-robust path —
  plain taps only (select the item, tap `...`, tap `Enter Room`).

No "already zoomed in" guard is needed on either surface: Room Part
nodes are hidden/unlistening while zoomed into another Room Part (see
"polyRoom Point Editing" above), so `tr.nodes()` can never contain one
in that state.

#### Right-click select-under-pointer & rebuild dedup

`createRightClickMenu()` selects the item under the pointer BEFORE
building any entry (same rules as left-click select: `draggable()`
gate, `expandSelectionForGroups()`, table-resize enable,
`enableCopyDelBtn()` + `updateFormatDetails()`), so every entry's
enable-state is computed against the item actually being
right-clicked. A right-click inside an existing selection leaves the
selection untouched so multi-select actions still target the whole
set. This replaced the old unconditional `setTimeout(...500)` rebuild
in the stage `mouseup` handler, which flashed every entry from
disabled to active half a second after the menu opened. The rebuild
survives as a fast (50 ms) CONDITIONAL refresh: the menu stamps
`dataset.trSnapshot` (joined `tr.nodes()` ids) at build time, and the
mouseup hook only re-creates an open menu when the current selection
no longer matches — in practice only the touch long-press path, where
the tap at finger-lift can still change `tr.nodes()` after the menu
appeared.

#### `Create Custom Item` name-required dialog

The ellipse-menu entry routes through `openCreateCustomItemDialog()`,
which opens the `<dialog id="dialogCustomItemAdd">` modal (mirroring
the established `dialogLayerAdd` pattern) with three fields and
Cancel / Create buttons:

- **Custom Item Name** (required) — sanitized via `DOMPurify`; empty
  input surfaces a "Custom Item Name Required" `alertDialog`
- **Author** (optional) — free-form, up to 80 chars
- **Description** (optional) — free-form textarea, up to 500 chars

The handler `confirmCreateCustomItemFromDialog()` trims and
`DOMPurify`-sanitizes every field, surfaces a "Custom Item Name
Required" `alertDialog` on empty / all-script-stripped name, and
calls `createCustomItem(undefined, cleanedName, cleanedAuthor,
cleanedDesc)`. `version` is hard-coded to `'1'` inside
`createCustomItem` — the wire format reserves the string shape but
the dialog doesn't surface a version field today.

This enforces the invariant that **user-created CustomItems always
have a name**. Imported CustomItems (VRC `.vrc.json`, Workspace
Designer JSON, shortened URLs, `.vrcCustomItems` library imports) are
exempt — those paths build the customItem record directly on
`roomObj.customItems` without going through `createCustomItem()`, so
they can carry an unnamed (or `customItemName: ""` / legacy `data_labelField: ""`) bundle through.
Unnamed bundles are **canvas-only** — they never enter the Library DB
(see "Unnamed customItems" in the Library section below).

#### `Edit Custom Item` library dialog

The Quick Add palette renders each library customItem tile with an
ellipsis (`...`) button in the upper-right (Momentum `icon-more-bold`,
class `customItemTileDeleteBtn` — name kept for CSS reuse, see
`style.css`). Clicking the ellipsis opens
`<dialog id="dialogCustomItemEdit">` via `openEditCustomItemDialog(baseId)`:

- Reads from the Quick Add cache (`_customItemQuickAddRecordsCache`)
  to populate Name / Author / Description; falls back to a fresh
  `idbStore.customItemGet(baseId)` if the cache lacks the record.
- **Save** routes through `confirmEditCustomItemFromDialog()`:
  validates a non-empty name, sanitizes every field, `customItemPut`s
  the merged record (preserving `customItemParts`, `width`, `height`,
  `menuImage`, `addedAt`), then **cascades** Name / Author /
  Description onto every live canvas instance with a matching
  `customItemBaseId` (strict-family model — see "Strict-family model"
  below).
- **Export from Library** → `exportCustomItemRecordFromLibrary(baseId)`:
  reads the verbatim IDB record and writes it to disk as
  `<safe-name>.vrcCustomItems.json`. Does NOT rebuild `menuImage` /
  `customItemParts`, since the user is editing descriptive metadata
  only.
- **Delete** and **Remove From Library** both route through
  `openDeleteCustomItemFromLibraryDialog()` (the existing trash-icon
  confirmation flow), so the destructive path is identical to the
  pre-2026-05-14 inline trash behaviour — just gated behind one extra
  click.

### Keyboard shortcuts

There are no dedicated CustomItem shortcuts. `Ctrl/Cmd+G` and
`Ctrl/Cmd+Shift+G` continue to operate on Groups only.

### URL encoding

Custom Items use the room-level `J{n}` prefix and the per-item `t{n}`
reference, mirror of `H{n}` / `s{n}` for Groups. An item that belongs
to both a Group and a Custom Item carries `s{n}` AND `t{n}` (in that
order). When `s` and `t` are both present the Group's layer wins
(matches the selection-precedence rule). See
`notes/URL_ENCODING.md` → "CustomItem URL Encoding" for the format,
the bug fix in `deleteBlankDotKeys()` that made `t` safe to use as a
per-item ref, and the implementation cross-reference table.

### Workspace Designer round-trip

A CustomItem is a group to the Workspace Designer: its members carry
its `customitemid` as `"groupId"`, unless they are also in a Group, in
which case they carry the Group's id and the CustomItem record lists
them in `customItemMembers`. The rect's geometry and metadata ride in
`workspaceObj.data.vrc.customItems[]`. Files from before this used a
separate `"customItem"` attribute, which still imports.

See `notes/WORKSPACE_DESIGNER.md` → "VRC Group and CustomItem Round-Trip" for
the JSON shape and implementation cross-reference table.

### Where `data_customItemId` Must Be Updated

Same four-place rule as `data_groupId` and `data_layerId`:

| Location | Function | Done? |
|----------|----------|-------|
| `insertShapeItem()` → `updateNodeAttributes()` | `node.data_customItemId = attrs.data_customItemId \|\| null` | ✓ |
| `insertTable()` | `tblWallFlr.data_customItemId = attrs.data_customItemId \|\| null` | ✓ |
| `canvasToJson()` → `updateRoomObjFromTrNode()` | `if (node.data_customItemId) itemAttr.data_customItemId = node.data_customItemId` (push branch + map-hit branch) | ✓ |
| `copyToCanvasClipBoard()` / `pasteItems()` | Copy `data_customItemId` with UUID remapping on paste; CustomItem rect rides through clipboard as `{ isCustomItemRect: true, ... }` | ✓ |

### Key CustomItem functions

| Function | Purpose |
|----------|---------|
| `createCustomItem(nodesToGroup?, name?)` | Bundle current `tr.nodes()` (or supplied nodes) into a new VRC CustomItem. Filter mirrors `createGroup()` (excludes Group rects and CustomItem rects). The optional second `name` arg is supplied by `confirmCreateCustomItemFromDialog()` — empty fallback (`name=''`) is allowed at the signature level for hypothetical programmatic callers but the menu surface forces a non-empty name through the dialog. Stamps a fresh `customItemBaseId` (template id) on the new bundle. Selection floor is 2+ real items, with a **single-item exception for a lone `pathShape`** — Custom Path Shapes are user-authored geometry that the user often wants to save to the library as a standalone template, so the 2+ rule that prevents redundant 1-item bundles for normal devices doesn't apply. Pre-create cleanup, in order: (1) dissolves any existing CustomItem memberships of the selected items, (2) dissolves **every** Group touched by any selected item via `ungroupItems(id, true)` — clears `data_groupId` on each member node + roomObj.items entry, destroys the Group rect, removes the entry from `roomObj.groups`. After cleanup every selected item is guaranteed to have no `data_groupId`. Group co-tenants (members of dissolved Groups that were not in the selection) also lose their `data_groupId` and become loose items — see "Group / CustomItem bundle precedence on create" for the rationale. After creation, fires `persistCustomItemToLibrary()` to add the template to the VRC Custom Item Library |
| `openCreateCustomItemDialog()` | Opens the `<dialog id="dialogCustomItemAdd">` name-required modal. Pre-validates the selection (≥ 2 valid item nodes) BEFORE prompting so the user doesn't type a name that can't be used. Routed from the `Create Custom Item` ellipse-menu entry |
| `confirmCreateCustomItemFromDialog()` | "Create" button handler: trims + `DOMPurify`-sanitizes the input, rejects empty/all-script results with a follow-up `alertDialog`, then calls `createCustomItem(undefined, cleanedName)` |
| `ungroupCustomItem(customItemId, keepItems)` | Dissolve a CustomItem; `keepItems=false` also destroys members. `data_groupId` on members is left intact — unjoining a CustomItem never destroys the Group it was nested in (see "Group / CustomItem nesting model"). Does NOT remove the template from the Library DB — that's a separate explicit action (`removeCustomItemFromLibrary`) |
| `ungroupSelectedCustomItems()` | Walks the selection and dissolves every CustomItem referenced in it (handler for the "Unjoin Custom Item" menu entry) |
| `insertCustomItemRect(customItemObj)` | Materialize the green Konva.Rect on `groupCustomItemRects` (mirror of `insertGroupRect()`) |
| `updateCustomItemBounds(customItemId)` | Recalculate the rect's bounds from `getMemberBoundingRect()`. Called every frame during a member-drag; tail-end calls `maybeAutoSaveCustomItemEdit(customItem)` so the library record stays current with canvas edits |
| `getCustomItemById()` / `getCustomItemMemberNodes()` / `ensureCustomItems()` / `ensureCustomItemBaseIds()` | Helpers parallel to the Group equivalents. `ensureCustomItemBaseIds` is the defensive backfill — stamps a fresh `customItemBaseId` on any customItem in `roomObj.customItems` that lacks one (older room JSONs predating the library work) |
| `getActiveCustomItemSelection(nodes?)` | Returns `{ rectNode, customItem, customItemId }` when the selection is exactly one CustomItem rect plus only its members AND no Group rect is present (Group precedence). Single source of truth for both `Unjoin Custom Item` enable state AND the new `canGroup &&= !singleCustomItemBundleSelected` clause |
| `populateCustomItemDetails()` / `refreshCustomItemDetailsFromCanvas()` | Drive the Details panel for a selected CustomItem |
| `updateCustomItemItem(customItem)` | Apply Details-panel edits (X/Y/Z/rotation/name/layer) to a CustomItem and its members. Tail-end calls `maybeAutoSaveCustomItemEdit(customItem)` so library record stays current |
| `beginCustomItemDragFollow()` / `followCustomItemDragFromMember()` / `endCustomItemDragFollow()` | Member-direct drag follower (parallel to the Group versions). Both followers run during drag — the Group follower runs first; the CustomItem follower detects the overlap to avoid double-shifting items that are in both bundles |
| `persistCustomItemToLibrary(customItem)` | Build the export record, generate the menu image, upsert to IDB, mark the in-memory cache. Returns a Promise resolving to the saved `customItemBaseId` (or `null`). **Silently skips unnamed customItems** (canvas-only invariant) |
| `maybeAutoSaveCustomItemEdit(customItem)` | Debounced auto-save (750 ms per `customItemBaseId`) — fires from `updateCustomItemItem` (Details-panel edits) and `updateCustomItemBounds` (drags). Only fires for templates ALREADY in the library; silent no-op otherwise |
| `addCustomItemToLibrary(customItem)` | Explicit "Add to Custom Library" menu handler. Thin wrapper over `persistCustomItemToLibrary` + toast |
| `removeCustomItemFromLibrary(customItem)` | Explicit "Remove from Library" handler. `idbStore.customItemDelete` + `unmarkCustomItemInLibrary` + toast |
| `exportCustomItem(customItem)` | "Export Custom Item" handler. Name-required precheck, builds record, generates menuImage, persists to library AND downloads `<safe-name>.vrcCustomItems.json` |
| `VRC.state.customItemLibrary.buildExportRecord(customItem, roomObj, allDeviceTypes)` | Build the JSON record: meters, parts normalized to CustomItem-local frame (upper-left at 0,0, rotation 0), whitelisted fields only |
| `VRC.render.customItemThumbnail.create(record, context)` | 100×100 PNG thumbnail (parts fit in 90×90, centered). Spawns a temp Konva stage, awaits all part-image loads with `Promise.all`, then `stage.toDataURL({ pixelRatio: 1, mimeType: 'image/png' })` |
| `getPartRenderRect(item, customItem, unit, deviceTypes)` | Private helper in `js/state/customItemLibrary.js` that computes local-frame geometry for the export record |
| `validateCustomItemRecord(rec)` | Strict schema validator for an incoming `.vrcCustomItems` entry. Returns `{ valid, error? }` |
| `insertCustomItemAtRoomCenter(record)` | Inverse of `customItemLibrary.buildExportRecord` — materializes a customItem at room center from a library record. Used by the single-record auto-insert branch of `importCustomItemsFile` |
| `importCustomItemsFile(jsonFile)` | Top-level import orchestrator. Validate → bucket (saved/already-had/unnamed/failed) → IDB upsert (new only) → optional auto-insert → summary dialog |
| `hydrateCustomItemLibraryIds()` | Boot-time `await idbStore.customItemGetAllIds()` → `customItemLibraryIds` cache fill |
| `isCustomItemInLibrary(baseId)` / `markCustomItemInLibrary(baseId)` / `unmarkCustomItemInLibrary(baseId)` | Synchronous reads/writes against the in-memory cache `customItemLibraryIds` |

### Where `customItemBaseId` Must Be Updated

Mirror of the four-place rule for `data_groupId` / `data_customItemId` /
`data_layerId`, but applied to the **template-id propagation** paths.
The rule: every flow that creates or rehydrates a `customItem` MUST
ensure `customItemBaseId` is present.

| Location | Function | Behaviour |
|----------|----------|-----------|
| Manual create | `createCustomItem()` | Stamps a fresh `crypto.randomUUID()` — this is the new template's family id |
| Copy / paste | `copyToCanvasClipBoard()` / `pasteItems()` | **PRESERVES** the original `customItemBaseId` from the source bundle. Two pasted copies of the same source bundle share one `customItemBaseId` (strict family model). Only `customitemid` (the instance id) is regenerated on paste |
| Workspace Designer round-trip | WD export (`exportedCustomItem.customItemBaseId`) / WD import (read into `roomObj.customItems[].customItemBaseId`) | Round-trips through `workspaceObj.data.vrc.customItems[]` so a customItem created in VRC, exported to WD JSON, and re-imported retains its library identity |
| Boot / load backfill | `ensureCustomItemBaseIds(obj)` | Defensive: stamps a fresh id on any customItem that lacks one. Called from `canvasToJson()`, the WD import post-processing step, the VRC `.vrc.json` import path, and the shortened-URL `VRC.io.shareableUrlState.finishRoomFromTokens()` |

---

## VRC Custom Item Library

A browser-local IndexedDB-backed library of CustomItem **templates**.
Templates created by the user (manual `Create Custom Item`) and templates
imported from `.vrcCustomItems.json` files are saved here so they can be
re-applied across sessions and (PR2) surfaced as searchable tiles in the
Quick Add palette.

The library lives entirely in the user's browser — it is **not** synced,
**not** uploaded, and **not** part of the room JSON. Saving a room file
does NOT include the library; loading a room JSON does NOT auto-add its
embedded customItems to the library. Library membership is **explicit**
and per-template, gated on the actions in the table above.

`js/state/customItemLibrary.js` owns the record name fallback, room array
initialization, template ID backfill, member lookup, part geometry
normalization, meter conversion, field allow-lists, and membership cache.
Thumbnail rendering lives in
`js/render/customItemThumbnail.js`. Library menu population, including
unnamed-record filtering and newest-first ordering, lives in
`js/render/customItemMenu.js`. Tile construction, drag and insert behavior,
the dialog, IndexedDB writes, and room editing workflow remain in
`js/roomcalc.js` and `js/idbStorage.js`. See
`notes/MODULE_MAP.md` for the current split.

### Strict-family model: one template, many instances

Every CustomItem in `roomObj.customItems` carries a `customItemBaseId`.
Copies (paste, duplicate) inherit it; edits to ANY canvas instance with
a matching baseId auto-save back to the same library record. There is
no per-instance override of template geometry / parts — diverging two
instances requires explicitly changing one's `customItemBaseId` (no UI
for this in v1).

This is intentional: the user's mental model is "this template is the
roomBar-plus-displays setup I keep dropping into different rooms" —
they expect edits to flow back to the template, not branch silently.

### IndexedDB schema (`vrcRoomCalc` DB, store `customItems`, v2)

```javascript
{
    customItemBaseId: "uuid",       // primary key
    customItemName: "name",         // export-format name (mirrors customItem.name in roomObj).
                                    //   Legacy alias `data_labelField` is still read on
                                    //   import / open but no longer written — rows
                                    //   auto-migrate to the new key on first customItemPut.
    author: "Friendly Name",        // optional, set via Create / Edit dialog (free-form)
    description: "Short blurb",     // optional, set via Create / Edit dialog (free-form, up to 500 chars)
    version: "1",                   // wire format reserves string; UI writes "1" today
    width: 2.5,                     // METERS (export format is unit-stable)
    height: 3.5,                    // METERS
    customItemParts: [              // members in CustomItem-LOCAL frame (UL at 0,0, rotation 0)
        {
            data_deviceid: "roomBarPro",
            x: 0.577, y: 0.179,     // METERS, local to CustomItem upper-left
            width: 0.5, height: 1.0,
            rotation: 0,
            data_zPosition: 1.77,
            data_vHeight: 0,
            data_color: { value: "light", index: 0 },
            // ... whitelisted per-part fields only
        },
        // ...
    ],
    menuImage: "data:image/png;base64,iVBOR...",  // 100×100 PNG, transparent bg
    addedAt:   "2026-05-11T20:45:13.219Z",  // ISO 8601 UTC (NOT epoch ms — readable in DevTools)
    updatedAt: "2026-05-11T21:02:48.001Z"   // bumped on every put
}
```

Constants:
- `STORE_CUSTOMITEMS = 'customItems'`
- `MAX_CUSTOM_ITEMS = 1000` — FIFO eviction by `addedAt` only on insert of a **new** record (updates of existing baseIds preserve `addedAt` and never evict). Raised from 200 after measuring 1000 synthetic records with real thumbnails: 2.4 MB stored, `customItemGetAll` 21 ms, 1000 tiles built in 12 ms and laid out in 24 ms, every thumbnail decoded, 8 MB heap. The cost scales with the tile grid, and both surfaces that render it (`populateCustomItemsMenuContainer()` and the Quick Add palette) build every named record at once, so a much larger cap would want virtualized tiles first
- DB schema bump: v1 → v2 added the `customItems` store. The `onupgradeneeded` handler uses `if (!db.objectStoreNames.contains(...))` per store, so existing v1 data (undo/redo, bgImages) is untouched on upgrade

### In-memory library membership cache

The membership `Set` and IDB hydration live in
`VRC.state.customItemLibrary`. `roomcalc.js` supplies the button-state
callback and owns the sidebar tile removal when a record is deleted.

Module-level `Set<string>` of every `customItemBaseId` present in IDB.
Hydrated once on boot via `hydrateCustomItemLibraryIds()` (fire-and-forget
in the boot IIFE), then kept in sync by:
- `markCustomItemInLibrary(baseId)` — called after every successful `customItemPut`
- `unmarkCustomItemInLibrary(baseId)` — called after every successful `customItemDelete`

The cache exists so the itemActionsMenu can decide "Add to Custom Library"
vs "Remove from Library" **synchronously** at menu-render time — an IDB
round trip would either flicker the menu or force the menu construction
async.

Trade-off: the cache is single-tab. If the user has VRC open in two tabs
and removes a template from tab A, tab B's cache is stale until a refresh.
Cross-tab BroadcastChannel sync is out of scope for v1.

### Library auto-save invariants

`maybeAutoSaveCustomItemEdit(customItem)` is the workhorse. Wired into:
- `updateCustomItemItem()` — Details-panel edits
- `updateCustomItemBounds()` — every frame during a member drag

A per-baseId `setTimeout` of 750 ms coalesces the drag-frame storm into a
single IDB upsert when motion stops. Key invariants:
- **Only fires for templates ALREADY in the library** — silent no-op if
  `!isCustomItemInLibrary(baseId)`. URL-loaded / room-JSON-loaded
  customItems do NOT sneak into the library on a drag
- **Re-resolves the customItem at timer fire** via `getCustomItemById(customitemid)`
  — an ungroup/delete during the debounce window cleanly no-ops
- **No toast** on auto-save — drag flows are frequent. Toasts only fire
  for the initial create, explicit `Add to Library`, and import

### Name key migration (`data_labelField` → `customItemName`)

The export record / IDB row's user-visible name lives under the
canonical key `customItemName`. The pre-May-2026 key `data_labelField`
is still **read** by every consumer (so older `.vrcCustomItems.json`
files and existing browser IDB rows keep working) but is **never
written** by current code. The migration is single-shot per row: the
first `customItemPut` after the upgrade rewrites the entry under the
new key and drops the legacy alias. Files exported from an unmigrated
row are also normalized on the way out by `exportCustomItemRecordFromLibrary`.

Implementation cross-reference:

| Site | Where | Behaviour |
|------|-------|-----------|
| Helper | `VRC.state.customItemLibrary.getRecordName(rec)` | `String(rec.customItemName \|\| rec.data_labelField \|\| '')` — single source of truth for the read path |
| Write — file export | `VRC.state.customItemLibrary.buildExportRecord()` | Emits `customItemName` only |
| Write — IDB | `customItemPut` in `js/idbStorage.js` | Reads either key, persists `customItemName` only (no `data_labelField` in the stored entry) |
| Write — Edit dialog | `confirmEditCustomItemFromDialog` in `js/roomcalc.js` | Sets `rec.customItemName` and `delete rec.data_labelField` before `customItemPut`; the Quick Add cache merge mirrors the same drop |
| Write — Export-from-Library | `exportCustomItemRecordFromLibrary` in `js/roomcalc.js` | Normalises the fetched copy before `JSON.stringify` so never-edited legacy rows still produce a clean output file |

If you add a NEW consumer that reads the customItem name from a
library/export record, route it through
`VRC.state.customItemLibrary.getRecordName(rec)`
— never read either raw key directly.

### Unnamed customItems (canvas-only invariant)

CustomItems with empty/whitespace `name` (== `customItemName` on the
export record; legacy alias `data_labelField`) are
**canvas-only**. They live in `roomObj.customItems` (so undo/redo,
save-to-VRC, and shareable URLs preserve them) but they NEVER enter
the Library DB.

Enforcement points:
- `persistCustomItemToLibrary(customItem)` early-returns when name is empty.
  This blocks both the (impossible-by-construction) unnamed manual create
  AND the auto-save path from importing-then-dragging an unnamed bundle
- `importCustomItemsFile` buckets schema-valid-but-unnamed records as
  "Not saved to Library (no name)" in the summary dialog. The canvas
  instance is still inserted for single-record files — the user explicitly
  dropped a file expecting something visual

Promoting an unnamed canvas customItem to the library: set a name via the
Details panel, then click `Add to Custom Library` in the ellipse menu.

### Export format: `.vrcCustomItems.json`

File payload (single-record shape today; array reserves room for future
multi-record library exports):

```json
{
  "vrcCustomItems": [
    {
      "customItemBaseId": "<uuid>",
      "customItemName": "Friendly Name",
      "width": 2.5, "height": 3.5,
      "customItemParts": [ /* ... */ ],
      "menuImage": "data:image/png;base64,...",
      "addedAt": "2026-05-11T20:45:13.219Z",
      "updatedAt": "2026-05-11T21:02:48.001Z"
    }
  ]
}
```

Coordinate normalization on export (`customItemLibrary.buildExportRecord`):
- **All measurements are METERS**, regardless of the room's current unit
- The CustomItem itself is exported with `rotation = 0` and implicit
  origin at upper-left (`x` and `y` are NOT included on the record)
- Each part's `x` / `y` is the offset from the CustomItem's
  upper-left in the **CustomItem's local frame** (CustomItem
  rotation 0). On import, restoring world coordinates is a plain
  translate-by-roomCenter — no inverse rotation math
- Each part's `rotation` is the part rotation **relative to** the
  CustomItem (so a CustomItem rotated 30° with a part rotated 45° on
  the canvas exports part rotation as 15°)
- Per-part `data_zPosition` is preserved; the CustomItem itself does
  NOT export its own `data_zPosition` (set to 0 on import-derived
  minimum)
- Field allow-list: `customItemLibrary.partVerbatimFields` (objects /
  enums kept as-is) and `customItemLibrary.partUnitScaledFields` (numeric
  fields like `data_zPosition`, `data_vHeight` converted feet↔meters).
  `cornerRadius` (number or array) and `points` (array) are handled
  specially. Everything else is dropped — hand-edited files with
  arbitrary keys do NOT leak through to roomObj on import

### Menu image generation (`VRC.render.customItemThumbnail.create`)

Generates the `menuImage` data URL (PNG, 100×100). Mirrors the existing
`createHighlightImage()` pattern: spawn a temp `<div>` → temp Konva
`Stage` → render each part to its own `Konva.Image` / `Konva.Rect` →
`stage.toDataURL({ pixelRatio: 1, mimeType: 'image/png' })`.

Why PNG instead of JPEG: PNG natively supports alpha so the thumbnail
has a transparent background (essential for tile compositing in the
future Quick Add palette).

Critical detail: every Konva image-bearing part decodes asynchronously
(`new Image().onload`). The function collects all `Image.onload`
promises and `Promise.all()`s them BEFORE calling `toDataURL` — without
this, the snapshot would capture a half-loaded composite. (The existing
`createHighlightImage` has a latent race here; the new function does not.)

Parts are scaled so the bundle fits inside a centered 90×90 box (10px
margin on every side) within the 100×100 frame.

### Import flow

Entry: `importJson()` detects `Array.isArray(jsonFile.vrcCustomItems)`
**before** the room/customObjects branches (narrowest discriminator,
also skips the `dialogLoadingTemplate` modal flicker for this small
import shape).

`importCustomItemsFile(jsonFile)` then:
1. Validate every record via `validateCustomItemRecord` (schema-only;
   no IDB)
2. For each VALID record, bucket using `isCustomItemInLibrary(baseId)`:
   - baseId already in cache → **Already existed** (no overwrite — see below)
   - baseId new AND name non-empty → queued for IDB save
   - baseId new AND name empty → **Not saved to Library (no name)**,
     canvas-only
3. Persist queued records (`customItemPut`), then mark cache
4. **If exactly one valid record in the file**, materialize it on the
   room canvas at center via `insertCustomItemAtRoomCenter()`
5. Show the summary dialog with the four buckets (Saved /
   Already existed / Not saved (no name) / Errors)

#### No-overwrite-on-import policy

When a `.vrcCustomItems` record carries a `customItemBaseId` already in
the local library, the import **does NOT overwrite** the existing
record. The local copy wins because:
- `maybeAutoSaveCustomItemEdit` continuously syncs canvas edits to IDB,
  so the local record likely reflects fresher edits than the imported file
- Re-importing an old export file should NEVER silently clobber a
  fresher local edit (would be a data-loss bug invisible to the user)
- The user can explicitly `Remove from Library` and then re-import to
  force a replacement — this is the documented escape hatch

The canvas auto-insert (for single-record files) still fires regardless
of bucket — the user dropped a file expecting something visual to happen.

#### Toast vs. dialog

The summary dialog is the loud channel (alertDialog, blocks until
dismissed). The toast is supplementary:
- Single newly saved record + inserted on canvas → "Imported 1 Custom Item — saved to library"
- Multiple newly saved → "Imported N Custom Items — saved to library"
- All-already-existed / all-no-name / all-failed → no toast (the dialog
  is enough)

### Library API (`idbStorage.js`)

| Function | Purpose |
|----------|---------|
| `customItemPut(record)` | Upsert by `customItemBaseId`. Preserves `addedAt` on update, bumps `updatedAt` to `new Date().toISOString()`. FIFO eviction triggered only on new-record inserts that push count over `MAX_CUSTOM_ITEMS` |
| `customItemGet(baseId)` | Read a single record (full payload incl. menuImage) |
| `customItemGetAll()` | Read all records, newest-first by `updatedAt` (string compare works on ISO 8601) |
| `customItemGetAllIds()` | Lightweight — IDs only, used by `hydrateCustomItemLibraryIds` |
| `customItemDelete(baseId)` | Delete one record |
| `customItemHas(baseId)` | `store.count(IDBKeyRange.only(baseId)) > 0` — cheaper than `get` when you only need the boolean. **NOTE**: most callers should prefer the synchronous `isCustomItemInLibrary(baseId)` against the in-memory cache instead |
| `customItemMax()` | Returns `MAX_CUSTOM_ITEMS` (for UI surfaces wanting to display the cap) |

---

## VRC Layer System

VRC Layers are a **logical grouping** mechanism for canvas items, entirely separate from Konva.js layers.

### Concept

A VRC Layer lets the user:
- **Show / hide** all items assigned to the layer (`node.show()` / `node.hide()`)
- **Lock / unlock** all items in the layer (`node.listening(true/false)`)

### Layers Tab UI

The Layers tab uses a 5-column row layout: `[hide/show btn] [lock/unlock btn] [name] [select items btn] [delete btn]`.
The layer data rules for reserved layers, visibility and lock queries, hidden-item
export filtering, and URL layer numbering live in `js/state/layers.js`. The
canvas effects and Layers tab workflow remain in `js/roomcalc.js`.

A **header row** at the top of the list mirrors the same columns and exposes global actions across **all** layers:
- **Global hide/show button** — if any layer is hidden, shows all; otherwise hides all (and clears the canvas selection).
- **Global lock/unlock button** — if any layer is locked, unlocks all; otherwise locks all (and clears the canvas selection).

The header row uses two `.layer-header-spacer` placeholders (one for the per-row "select items" column, one for the "delete" column) so the global hide/lock buttons stay column-aligned with the per-row hide/lock buttons.

Per-row behavior:
- Clicking the **layer name** opens an inline rename input (custom layers only). Reserved layers (Default / Ceiling) ignore the click.
- Toggling **hide** or **lock** on a layer immediately removes that layer's nodes from the current `tr.nodes()` selection (via `removeLayerNodesFromSelection()`).
- Clicking **select items** (`icon-selection-bold`) calls `selectLayerItems(layerid)` to replace the current `tr.nodes()` with every item on this layer (items on other layers are dropped, mirroring a rectangular drag-select around the layer's items). Disabled when:
  - the layer is hidden (items aren't interactively visible on the canvas)
  - the layer is locked (items aren't interactively selectable on the canvas)
  - the layer is empty (nothing to select — count comes from `getLayerItemCount(layerid)`, which sources from the same `selectAllNodes()` list `selectLayerItems()` uses, so the count and the resulting selection are always in sync)

  When enabled the button carries both `layer-icon-btn`, `layer-select-btn`, and `layer-btn-active`. The dedicated `layer-select-btn` class is what gives it distinct `:hover` (darker, more saturated blue) and `:active` (mouse-down: even darker + `transform: scale(0.94)` "pressed-in" feel) styling without changing how the existing vis/lock buttons feel on hover. The base `.layer-icon-btn` already carries a `transition: background 0.1s, border-color 0.1s` so the state changes ease in and out smoothly. The button's tooltip shows the live item count (`"Select N items in this layer"`) when enabled, and explains the disabled reason otherwise.

  The count is recomputed every time `renderLayersList()` runs. `renderLayersList()` is called at the tail of `drawRoom()`, so any canvas mutation (add / delete / paste / duplicate / undo / redo / layer reassign) refreshes the count automatically — there's no separate "items changed → refresh layers tab" wiring to maintain.

### Data Structure

```javascript
roomObj.layers = [
  { name: 'Default',   visible: true, locked: false, layerid: '0' },  // reserved
  { name: 'Ceiling',   visible: true, locked: false, layerid: '1' },  // reserved
  { name: 'Furniture', visible: true, locked: false, layerid: 'uuid' } // custom
]
```

- `layerid: '0'` = Default (implicit, items without `data_layerId` belong here)
- `layerid: '1'` = Ceiling (reserved for ceiling microphones etc.)
- Custom layers use `crypto.randomUUID()` for their `layerid`
- An internal `_urlNum` (20, 21, …) is assigned during URL encoding to map UUIDs ↔ URL numbers

Items carry an optional `data_layerId` attribute:
```javascript
item.data_layerId = '0';            // Default  (usually omitted from JSON/URL)
item.data_layerId = '1';            // Ceiling
item.data_layerId = 'some-uuid';    // custom layer
```

### Reserved Layer IDs

| `layerid` | Name | Notes |
|-----------|------|-------|
| `'0'` | Default | Cannot be renamed or deleted |
| `'1'` | Ceiling | Cannot be renamed or deleted |
| `'2'`–`'19'` | Reserved | For future built-in layers |

### Key Layer Functions

| Function | Purpose |
|----------|---------|
| `getDefaultLayers()` | App wrapper over `VRC.state.layers.getDefault()` |
| `ensureDefaultLayers(layers)` | App wrapper over `VRC.state.layers.ensureDefault()` |
| `getLayerById(layerId)` | App wrapper over `VRC.state.layers.getById()` with `roomObj.layers` |
| `isItemInHiddenLayer(itemOrNode)` / `isItemInLockedLayer(itemOrNode)` | App wrappers over `VRC.state.layers` membership queries with `roomObj.layers` |
| `removeHiddenLayerItemsForExport(roomObj2)` | App wrapper over `VRC.state.layers.removeHiddenItemsForExport()` |
| `nextLayerUrlNumber()` | App wrapper over `VRC.state.layers.nextUrlNumber()` with `roomObj.layers` |
| `addLayer(name)` | Creates a new custom layer with a UUID |
| `deleteLayer(layerId)` | Removes a custom layer; items reassigned to Default |
| `renameLayer(layerId, name)` | Renames a custom layer (unique name check) |
| `toggleLayerVisible(layerId)` | Flips `visible`; calls `applyAllLayerStates()`; removes layer's items from selection if now hidden |
| `toggleLayerLocked(layerId)` | Flips `locked`; calls `applyAllLayerStates()`; removes layer's items from selection if now locked |
| `toggleAllLayersVisible()` | Global hide/show button: if any layer hidden → show all; else hide all (clears selection on hide) |
| `toggleAllLayersLocked()` | Global lock button: if any layer locked → unlock all; else lock all (clears selection on lock) |
| `removeLayerNodesFromSelection(layerId)` | Filters out the layer's nodes from current `tr.nodes()` |
| `applyLayerStateToNode(node, layerId)` | Shows/hides and enables/disables a single node, dims its opacity to 0.7× when locked (via `applyLayerLockOpacity()`), and applies the same to its coverage nodes (`audio~`, `speaker~`, `fov~`, `dispDist~`, `label~`) via `applyLayerStateToCoverageNodes()` |
| `applyLayerLockOpacity(node, locked)` | Dims a node to 0.7× of its original opacity when its layer is locked, and restores it when unlocked. Original opacity is captured once in `node.data_originalOpacity`; `node.data_lockOpacityApplied` tracks the dim state to keep repeat calls idempotent |
| `applyLayerStateToCoverageNodes(node, layerVisible)` | Shows/hides the per-item coverage and label nodes based on layer visibility AND the per-item `data_audioHidden`, `data_speakerHidden`, `data_fovHidden`, `data_dispDistHidden` flags |
| `applyAllLayerStates()` | Re-applies all layer states to all canvas nodes (and coverage layers) |
| `isItemInHiddenLayer(itemOrNode)` | Returns true if the item/node's `data_layerId` resolves to a layer with `visible=false` |
| `removeHiddenLayerItemsForExport(roomObj2)` | Used by `exportRoomObjToWorkspace()` to drop every item whose layer is hidden from the cloned roomObj before export (mutates the cloned roomObj) |
| `applyLabelLayerVisibility()` | Iterates all `Konva.Label` children of `overlayLabels` and hides the ones whose parent item is in a hidden VRC layer (called by `overlayLabelsVisible(true)`) |
| `selectLayerItems(layerId)` | Selects all items in a layer via `tr.nodes()`. Bound to the per-layer "select items" button in the Layers tab (`icon-selection-bold`). Mirrors the rectangular drag-select finalize path: sources candidates from `selectAllNodes()` (NOT `getAllCanvasNodes()` — see footgun below), filters by `listening() && isVisible()` so locked/hidden-layer items are never picked up, replaces the current selection (items on other layers are dropped), expands Group / CustomItem bundles via `expandSelectionForGroups()`, then calls `refreshCopyDelBtnState()` (NOT `enableCopyDelBtn()`) so the user stays on the Layers tab. The Layers-tab button is also disabled when the layer is locked / hidden / empty, so the `listening() && isVisible()` filter is purely defensive. **Footgun:** the seemingly-equivalent `getAllCanvasNodes()` (which does `layerTransform.find('Image, Rect, Circle, Shape, Line, RegularPolygon')`) picks up nested child shapes inside compound items (sub-rects of outerWall constructs, internal polyRoom lines, etc.). Passing those nested children to `tr.nodes()` blows the Konva stack — the Transformer's `getClientRect` / cache-reset cycle recurses through their parents and fires Maximum-call-stack `RangeError`s. `selectAllNodes()` is the safe top-level item list (direct children of `groupVideoDevices`/`groupChairs`/… plus the Group/CustomItem rect groups) and is what the rectangular drag-select uses |
| `getLayerItemCount(layerId)` | Counts selectable items in a layer. Used by `renderLayersList()` to (a) disable the per-layer "select items" button when the count is 0, and (b) show the count in the button's tooltip. Pulls from the same `selectAllNodes()` source list `selectLayerItems()` uses (excluding Group / CustomItem rects, which aren't standalone items), so the count is always exactly "how many items would land in `tr.nodes()` if the user clicked the button". Defensive null-check on `groupVideoDevices` because `renderLayersList()` can run before the device groups are constructed during early init |
| `renderLayersList()` | Rebuilds the Layers tab HTML (header row + per-layer rows) and refreshes dropdowns |
| `populateLayerDropdown(id, selected)` | Fills a `<select>` with current layers |
| `updateItemLayer(nodeId, layerId)` | Changes one item's layer |
| `updateMultipleItemsLayer(layerId)` | Changes all selected items' layer |

### Where `data_layerId` Must Be Updated

When adding new data to items, the critical four places still apply (see Critical Data Flow above). For `data_layerId` specifically:

| Location | Function | Done? |
|----------|----------|-------|
| `insertShapeItem()` → `updateNodeAttributes()` | `node.data_layerId = attrs.data_layerId \|\| '0'` | ✓ |
| `insertTable()` | `tblWallFlr.data_layerId = attrs.data_layerId \|\| '0'` | ✓ |
| `canvasToJson()` → `updateRoomObjFromTrNode()` | Save `data_layerId` to `itemAttr` (the legacy nested `getNodesJson()` was removed in May 2026 when `roomObj.items` was flattened — see the short pointer comment in `canvasToJson()`) | ✓ |
| `copyToCanvasClipBoard()` | Copy `data_layerId` in `newAttr` | ✓ |

### Layer Encoding in `_layerUrlEncodeMap`

The global `_layerUrlEncodeMap` maps `layerid → urlNumber (20+)` and is rebuilt each time `createShareableLink()` runs. It is used only during URL encoding; for decoding, the `_urlNum` property is set directly on the layer object.

### Hidden Layers: Coverage Nodes & Workspace Designer Export

When a VRC layer is **hidden** (`visible=false`):

1. **Item nodes** are hidden via `node.hide()` (already part of `applyLayerStateToNode`).
2. **Per-item coverage / label nodes** are also hidden:
   - `#audio~{id}` (microphone shading)
   - `#speaker~{id}` (speaker shading)
   - `#fov~{id}` (camera FOV shading)
   - `#dispDist~{id}` (display distance arc)
   - `#label~{id}` (Konva.Label tooltip)

   This is handled by `applyLayerStateToCoverageNodes(node, layerVisible)`. When the layer becomes visible again, coverage visibility is **restored from the per-item flags** (`data_audioHidden`, `data_speakerHidden`, `data_fovHidden`, `data_dispDistHidden`). Labels have no per-item flag and simply follow the layer's visibility.

3. **Workspace Designer export**: `exportRoomObjToWorkspace()` calls `removeHiddenLayerItemsForExport(roomObj2)` immediately after `convertToMeters()`. This **drops** every cloned item whose layer is hidden, so it is never sent to the Workspace Designer (the workspace `customObjects` array does not include them at all). Items with the per-item `data_hiddenInDesigner` flag are still emitted as `{ "hidden": true }` by the existing `workspaceObj*Push()` helpers — that path is unchanged.

The per-item coverage toggles (the Reach menu checkboxes) flip the `data_*Hidden` flag, but the actual coverage node visibility applied is `layerVisible && !perItemHidden` — so toggling a single item back on while its layer is hidden keeps it visually hidden until the layer is shown again.

`addLabel()` also checks `isItemInHiddenLayer(node)` so newly-created labels for items in hidden layers start out hidden.

---

## File Import & xConfiguration .txt Support

VRC supports importing **three** distinct file formats through the
same UI (open-file picker and drag-and-drop): VRC JSON, Workspace
Designer JSON, and Cisco xConfiguration `.txt`. Detection is done by
**content** (in `routeUploadedFileText()`), not file extension.

The xConfig variant is bidirectional — `Ctrl/Cmd+Shift+E` writes a
matching `.xconfig.txt` that re-imports cleanly through the same
parser (`parseXConfigText()`).

See `notes/XCONFIG.md` for the full detection pipeline, the three
xConfig line formats, the coordinate model + Quad Camera handling,
the xConfig XYZ tracking columns, room-sizing rules, and the export
contract (label format checks, summary dialog, etc.).

### The floor plan's bytes: `backgroundImageFile`

`roomObj.backgroundImage` is the geometry (position, size, rotation,
opacity, `bgImageId`) and rides in every undo snapshot.
`roomObj.backgroundImageFile` is the picture itself as a data URL, and it
is **stripped from every snapshot** by `saveToUndoArray()`, since keeping
it would multiply a multi-MB image by the stack depth. Three separate
things then have to agree, and a saved room that looks right on screen
but opens with no floor plan is what happens when they do not.

| Concern | Where |
|---------|-------|
| What actually paints the canvas | The module-level `backgroundImageFloor` `<img>` (`js/roomcalc.js`), which `insertKonvaBackgroundImageFloor()` hands to the `Konva.Image`. It is **independent of `roomObj`**, so the picture stays on screen no matter what happens to `backgroundImageFile`. That is exactly why losing the field is invisible until the file is reopened |
| Recovery after an undo | `rehydrateBackgroundImageFromIdb()` re-reads the blob from the "Recent Floor Plans" IDB library by `bgImageId`, and only that. It cannot help once the entry is gone, which the 10-entry FIFO (`MAX_BG_IMAGES`) and the library's own delete button both arrange, and it does nothing at all when `bgImageId` was never stamped (IDB unavailable) |
| **Carry the bytes across a restore** | `restoreSnapshotToCanvas()` copies `prev.backgroundImageFile` onto `next` when `next` has a `backgroundImage` and the two `bgImageId`s match, which is the same test `requiresFullRedraw()` uses to decide the picture did not change. Gating on the id is what stops a genuine image swap inheriting the wrong bytes on undo |
| **Anything visible is saveable** | `currentBackgroundImageDataUrl()` is the one reader the `.vrc.json` save goes through (`buildRoomObjJsonPayload()`, its only caller). It prefers `backgroundImageFloor.src`, then `roomObj.backgroundImageFile`, then **re-encodes the loaded `<img>` through a canvas**. The last step is the backstop: the `<img>` is what the user is looking at, so if the picture is on screen the save has something to write. It stamps the result back onto `roomObj` so the next save and the rehydrate skip the work |
| **Never sent to the Workspace Designer** | `exportRoomObjToWorkspace()` writes neither `data.vrc.backgroundImageFile` nor `data.vrc.backgroundImage`; both blocks are commented out, along with the Room Part frame shift of `roomObj2.backgroundImage` that only existed to feed them. That covers every route to the WD, the downloaded file and every postMessage (split view, floating iframe, new tab), since all of them go through that one function. Confirmed live with an 11.6 KB floor plan on the room: each export was 640 to 730 bytes with no field name, no image data, no `bgImageId` and nothing under `data.vrc` but `workspace`. The image stays in VRC and in its own `.vrc.json` save. The WD import still reads `data.vrc.backgroundImageFile`, so a WD file made before this still brings its floor plan back |
| Why a `blob:` URL is never persisted | Rehydration leaves `backgroundImageFloor.src` as a session-scoped `blob:`, which is dead on reload or in someone else's browser. `isValidBackgroundImageDataUrl()` is the gate, and it is why the rasterizing fallback exists at all: a `blob:`-backed `<img>` plus an evicted library entry used to save a room carrying `backgroundImage` geometry and no picture |
| Reproducing the loss | Upload a floor plan, force the rehydrate path (reload, or clear `backgroundImageFile` and call `rehydrateBackgroundImageFromIdb()`), delete that entry from the IDB library, then make one edit and undo it. Before the fix the save wrote 1.9 KB with no image while the canvas still showed it; after, it writes the same bytes the original did |

### One picture, one Recent Floor Plans entry

`bgImagesAdd()` (`js/idbStorage.js`) is the only writer of the library and
it deduplicates on a **SHA-256 of the blob's bytes**, resolving to the id of
the entry already holding them instead of storing a second copy. Both
callers stamp whatever it returns onto `roomObj.backgroundImage.bgImageId`,
so a repeat ingest quietly rebinds the room to the entry that is already
there.

| Concern | Where |
|---------|-------|
| Why duplicates piled up | Two paths add. The upload in `processBackgroundImageFile()` minted a fresh id every time the same file was picked. Worse, `persistImportedBackgroundImageToIdb()` only skipped when the room's stored `bgImageId` still resolved to a record, and it stamps the new id **in memory only** — so opening the same saved `.vrc.json` five times, or opening one made in another browser, added a copy per open. With `MAX_BG_IMAGES` at 10 a handful of reopens flushed every other plan out of the library |
| Why bytes and not name plus size | Identical bytes mean identical pixels AND identical dimensions, which is what the user actually means by "the same image", and nothing else can collide. A name is renameable and a byte count is a weak key, and a false match would silently refuse to store a genuinely different plan. The data URL an import rebuilds through `dataUrlToBlob()` is byte-identical to the uploaded file, which is what makes the reopen case dedup at all |
| Records from before this | They carry no `hash`, so `bgImagesFindDuplicate()` hashes them on the spot and writes the hash back. That backfill is the point: without it the fix would only prevent NEW duplicates and would leave the ones already in the library sitting there forever, since nothing evicts them once adds stop |
| `addedAt` is not bumped on a hit | A hit is the same picture with the same history. Bumping it would reshuffle the picker's newest-first order and change what the FIFO evicts, and `bgImagesUpdate()`'s allow-list deliberately protects that key. The name is left alone for the same reason |
| Cost | One pass over at most `MAX_BG_IMAGES` records, and every hash after the first backfill is already stored. Measured at 8 ms for four 40 KB blobs, all of it off the critical path (the caller only awaits it to learn the id) |
| When it is skipped | `crypto.subtle` needs a secure context. https and `file://` both qualify, plain http on a LAN address does not, so `hashBlob()` answers null there and the old add-every-time behaviour returns rather than failing |
| Not a dedup path | `loadPickedFloorPlan()` passes `skipBgImagesAdd`, so applying a plan from the picker never re-enters this |

### SVG floor plans are sanitized at ingest

The Floor Plan background image accepts SVG (`accept="image/*"` matches
`image/svg+xml`; the drag-drop handler tests
`file.type.startsWith('image/')`; clipboard paste too). An SVG can
carry `<script>`, `on*` handlers, `<foreignObject>`, and external
references.

**Those can never execute inside VRC**, because every render path
routes the image through an `HTMLImageElement` (`backgroundImageFloor.src
= <data URL>`) or a CSS `background-image` — the browser's *secure
static mode*, which disables scripting, event handlers, and external
resource loads. Nothing in the codebase renders a user SVG inline (no
`innerHTML` of file content, no `DOMParser`, no `iframe` / `object` /
`embed`, no `window.open` of a blob/data URL). Verified live with a
hostile SVG carrying all four vectors: zero script execution, zero
network callbacks, and the canvas stays untainted so PNG export still
works.

VRC sanitizes anyway, for two reasons that survive that guarantee:

1. **VRC would otherwise be a carrier.** The bytes are persisted
   verbatim into `roomObj.backgroundImageFile` (and therefore into
   `.vrc.json` downloads) and as a Blob in the IDB "Recent Floor
   Plans" library. A shared room file would hand a live payload to
   whatever opens it next. The Workspace Designer export no longer
   carries the image at all.
2. **The safety is incidental, not enforced.** It holds only while
   nothing inlines the SVG. A future "import SVG as a pathShape"
   feature would silently void it; sanitizing at ingest makes the
   property structural.

| Helper (`js/roomcalc.js`, just above `processBackgroundImageFile()`) | Role |
|---|---|
| `sanitizeSvgMarkup(svgText)` | The single policy point. `DOMPurify.sanitize` with `USE_PROFILES: { svg: true, svgFilters: true }` plus `ADD_TAGS: ['use']`. The SVG profile already forbids `<script>` and `<foreignObject>` and allows no `on*` attributes. Returns `''` (⇒ reject) when DOMPurify is missing or the result contains no `<svg` — **fails closed**. Logs a count to the console whenever anything was stripped. |
| `svgSelfContainedUriHook(node, data)` | `uponSanitizeAttribute` hook, added and removed around each sanitize call. Drops `href` / `xlink:href` / `src` unless the value is a `#fragment` or a `data:image/…` URI, so an embedded raster survives but an external reference cannot become a tracking pixel / IP leak in any consumer that renders the file outside secure static mode. |
| `isSvgUpload(file)` | `file.type` starts with `image/svg`, or the name ends `.svg`. |
| `sanitizeSvgFile(file, displayName)` | `Promise<File\|null>` for the File/Blob path. |
| `sanitizeSvgDataUrl(dataUrl)` | Synchronous counterpart for the import paths, which carry a data URL. Non-SVG data URLs pass through **byte-identical**; SVG is decoded (base64 or percent-encoded), sanitized, and re-emitted as base64. |

Three ingest points, all covered:

| Path | Where | Behaviour |
|---|---|---|
| Upload / drag-drop / paste / IDB replay | Guard at the top of `processBackgroundImageFile()` | Re-enters itself with the cleaned `File` under `options.svgSanitized`, so the IDB blob, the `roomObj` data URL, and every downstream export are all clean. A rejected SVG surfaces an `alertDialog` suggesting PNG/JPEG. |
| `.vrc.json` import | `importJson()`, immediately before the `backgroundImageFile` branch | Sanitizes `roomObj.backgroundImageFile` in place. An empty result falls through to the pre-existing invalid-image branch (strip + IDB rehydration fallback). |
| Workspace Designer import | `workspaceDesignerImport.convertDocument()` reads `data.vrc.backgroundImageFile`; `importWorkspaceDesignerFile()` installs it | Same, and deletes the key outright when the SVG sanitizes to nothing. Only a WD file made before the export stopped sending the image still has this key. |

**Why `use` is re-allowed:** DOMPurify's default SVG profile strips
`<use>`, but CAD-exported floor plans rely on it for symbol reuse, so
a strict sanitize would visibly break legitimate files. External
`use` references are already inert under secure static mode.

**Footgun — `ALLOWED_URI_REGEXP` is not a URI-attribute filter.**
Restricting external references by tightening that option looks
right and is badly wrong: DOMPurify tests it against **every**
attribute value, not just URI-bearing ones. The permissive default
(`…|[^a-z]|[a-z+\.\-]+…`) is what lets ordinary geometry values pass,
so narrowing it to something like `/^#/` silently deletes `viewBox`,
`width`, `height`, and `r`, leaving a valid-but-blank SVG (confirmed
live). Filter URIs with an `uponSanitizeAttribute` hook keyed on the
specific attribute names instead — which is what
`svgSelfContainedUriHook` does.

---

## CAD DXF Export

Exports the room as an AutoCAD R12 (AC1009) `.dxf` file via the
**Save** dialog → **Export CAD DXF (meters)** menu item, or
**`Ctrl/Cmd+Shift+D`**. Always meters, always AIA / NCS layer scheme.
Implementation lives in `js/dxfWriter.js`, `js/dxfBlockLibrary.js`,
and `exportDxfFile()` in `js/roomcalc.js`.

See `notes/DXF_EXPORT.md` for the full layer table, block library,
coordinate transform, and instructions for adding a new device block.

---

## Templates System

Pre-built room templates surface in the **Templates** tab of
`#newRoomDialog`. Each template is a single encoded `?x=…` URL fed
to `loadTemplate(url)`. Definitions live in `js/templates.js`
(eager-loaded with the other scripts in `RoomCalculator.html`).
`ensureTemplatesPopulated()` is called synchronously from the top of
`onLoad()`, so the dialog's tiles are in the DOM before the no-URL-
params boot path opens it; PNG thumbnails under
`assets/images/templates/` then load with their natural network delay.

See `notes/TEMPLATES.md` for the entry shape, the placeholder-swap
flow in `populateTemplates()`, and the (now defensive-only) loading-
state CSS contract.

---

## Keyboard Shortcuts

See `notes/KEYBOARD_SHORTCUTS.md` for the canonical list of every
keyboard shortcut bound by `js/roomcalc.js` (Cmd is accepted in place
of Ctrl on macOS). The handler lives near the `keydown` listener
registration in `js/roomcalc.js`.

### Canvas focus invariant

For canvas shortcuts (especially the bare `Space` key → Quick Add) to
work reliably, keyboard focus must be on the stage container, not on a
previously-clicked button (e.g. `Update Item`) — pressing space while
a `<button>` has focus fires that button's click action by default.

`addListeners(stage)` enforces this in three places:

1. **Once at registration**: `stage.container().tabIndex = 1` so the
 container is keyboard-focusable.
2. **Every `mousedown`/`touchstart` on the stage** (top of the handler,
 before any early returns): `stage.container().focus({ preventScroll: true })`
 — covers single clicks on items, empty-area clicks, and the start of
 a drag-select rectangle.
3. **End of the drag-select `mouseup`/`touchend`**: another
 `focus({ preventScroll: true })` re-assertion in case focus was
 stolen mid-drag by an interleaved blur/focus event.

`preventScroll: true` keeps the `#scroll-container` parent from jumping
when focus lands on the canvas.

---

## Development Notes

### Code Style

Comment and wording rules are in `AGENTS.md` under "Every change".

### To Make Changes:

1. **Modify roomcalc.js** for logic changes
2. **Modify style.css** for styling changes
3. **Modify RoomCalculator.html** for layout changes
4. Refresh browser to see changes (no build step needed)
5. **Bump `BUILD_VERSION`** as `AGENTS.md` describes under "Every change".

### Key Areas for Common Modifications:

- **Add a design object:** Follow `js/items/README.md` for definitions, menu placement, artwork, and Workspace Designer mappings.
- **Change UI layout:** Edit HTML structure and CSS
- **Modify coverage visualization:** Look for `*Coverage` / `overlayLabels` Konva.Groups (`cameraCoverage`, `microphoneCoverage`, `speakerCoverage`, `displayDistanceCoverage`, `overlayLabels`)
- **Change toolbar:** Edit `#controlButtons` in HTML
- **Add new template:** Add to `templates.js`

### Testing:

- Open `RoomCalculator.html` directly in browser
- Use browser DevTools for debugging
- Check console for errors
- Test on different screen sizes for responsive behavior

---

## Konva.js Notes

> **Working on Konva code? Read `notes/TECH_NOTES_KONVA.md` first.**
> It documents the 26 Konva.js footguns that have bitten this project
> (selector limits, the `data_*` JS-property convention vs `setAttr`,
> Transformer scale-not-size, `findOne` vs `find[0]`, why
> `stage.toJSON()` is NOT viable here, the
> `tr.nodes([])`-detach-before-bulk-mutate speed pattern, etc.).

**IMPORTANT:** Konva.js uses CSS-like property names in JavaScript
objects, but these are NOT CSS properties (e.g. `fill`, `stroke`,
`strokeWidth`, `cornerRadius`, `rotation` in **degrees**). Items store
their VRC-specific data as plain JS properties on the node:
`node.data_deviceid`, `node.data_zPosition`, `node.data_labelField`,
etc.

See `notes/KONVA.md` for the API/CSS-vs-Konva cheat sheet, common
Konva methods used in VRC, and the VRC-specific Konva patterns.

---

## External Dependencies & Common Issues

There are **no CDN dependencies** — every third-party library is
vendored into `js/` and served same-origin (**DOMPurify** at
`js/purify.min.js`, **Konva** at `js/konva.min.js`). There is no build
step. See `notes/DEPENDENCIES_AND_ISSUES.md` for the script-load order
and a short troubleshooting cheat sheet.

---

## File Modification Guide

| To Change... | Edit This File |
|--------------|----------------|
| App behavior/logic | `js/roomcalc.js` |
| Visual styling | `style.css` |
| Page structure | `RoomCalculator.html` |
| Room templates | `js/templates.js` |
| Design object images | `js/items/images/` |
| Icons | `assets/momentum-icons.css` |

---

## Git Branching Model

This repo uses a two-branch workflow. Full details and command reference live
in `notes/GIT_WORKFLOW.md`.

| Branch | Purpose |
|--------|---------|
| `main` | Stable. Always something the author would be willing to deploy. Day-to-day work (bug fixes, features, refactors) goes here. |
| `next` | Optional parallel work-in-progress the author wants kept off the live site until ready. |

Tags (e.g. `v0.1.645`) mark deployed/stable snapshots and are pushed to
`origin` alongside the branch.

### When an AI assistant is working in this repo

The git rule is in `AGENTS.md` under "Git". See `notes/GIT_WORKFLOW.md`
for the day-to-day cheat sheet, the merge-forward pattern for hotfixes, and
the "everything went wrong" recovery steps.
