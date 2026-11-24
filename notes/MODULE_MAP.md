# JavaScript Module Map

This is the current ownership map for application logic moving out of
`js/roomcalc.js`. It distinguishes modules that exist from planned
extractions. Update it with `AGENTS.md`, `CLAUDE.md`, affected feature notes,
script order, and service worker precache entries whenever ownership changes.

## Current script order

The eager scripts in `RoomCalculator.html` load in this order:

1. `js/version.js`
2. `js/konva.min.js`
3. `js/constants.js`
4. `js/items/catalog.js`
5. `js/items/videoDevices.js`
6. `js/items/microphones.js`
7. `js/items/furniture.js`
8. `js/items/shapes.js`
9. `js/items/displays.js`
10. `js/items/equipmentMenu.js`
11. `js/items/workspaceKey.js`
12. `js/items/certifiedDisplays.js`
13. `js/items/menuItemsAndMessages.js`
14. `js/io/workspaceDesignerImport.js`
15. `js/io/shareableUrlValues.js`
16. `js/io/shareableUrl.js`
17. `js/io/shareableUrlState.js`
18. `js/io/workspaceDesignerRoomMetadata.js`
19. `js/io/workspaceDesignerExport.js`
20. `js/state/customItemLibrary.js`
21. `js/state/roomItems.js`
22. `js/state/layers.js`
23. `js/state/customWindowWalls.js`
24. `js/io/workspaceDesignerExportChildren.js`
25. `js/render/customItemThumbnail.js`
26. `js/render/customItemMenu.js`
27. `js/util/units.js`
28. `js/migrations/ceilingKitMounts.js`
29. `js/undoApply.js`
30. `js/idbStorage.js`
31. `js/templates.js`
32. `js/roomcalc.js`

The service worker precaches every eager script. Keep its list in sync with
the HTML. The app has no build step and uses classic script tags.

## Current ownership

| Responsibility | Current module | Notes |
|---|---|---|
| Namespace and shared constants | `js/constants.js` | Boots `window.VRC`. |
| Design objects, images, and Equipment sections | `js/items/` | The catalog merges inherited camera and codec definitions and builds stable ID and URL lookups. See `js/items/README.md` for adding and retiring objects. |
| Workspace Designer device mapping | `js/items/workspaceKey.js` | WD object keys and matching data. |
| Certified display catalogue | `js/items/certifiedDisplays.js` | Append only because saved URLs use indexes. |
| Workspace Designer import conversion | `js/io/workspaceDesignerImport.js` | Converts WD JSON into a staged VRC room result. It receives catalogs, geometry helpers, display values, layer helpers, and import-specific adapters through an explicit context. It does not update the live room, read the DOM, or draw the canvas. |
| Workspace Designer import workflow | `js/roomcalc.js` | `importWorkspaceDesignerFile()` resets and prepares live state, applies returned UI flags and warnings, restores the original unit, then installs and draws the staged room. |
| Workspace Designer derived child generation | `js/io/workspaceDesignerExportChildren.js` | Builds Workspace Designer primitives for Parent Items, Ceiling Grids, Custom Window Walls, and Room Part default walls. It receives catalogue, geometry, room, and push helpers through an explicit context. |
| Workspace Designer VRC room metadata | `js/io/workspaceDesignerRoomMetadata.js` | Appends VRC-only room records and bundle metadata to `data.vrc` during export. It receives the room snapshot and rounding helper explicitly. |
| Workspace Designer text, display, table, furniture, and wall object encoding | `js/io/workspaceDesignerExport.js` | Converts `wdText`, display, table, general furniture, and wall items into Workspace Designer object shapes. The app supplies room dimensions, display constants, catalogue data, center and transform helpers, validation, SVG normalization, display child encoding, and layer/group attachment helpers. Synthetic child construction lives in `js/io/workspaceDesignerExportChildren.js`; remaining item dispatch and workflow orchestration stay in `js/roomcalc.js`. |
| Shareable URL value codecs | `js/io/shareableUrlValues.js` | Owns point scaling, room-part wall digit encoding, URL RGB conversion, and compact custom-window encoding. Compact-window decoding receives UUID generation explicitly. |
| Shareable URL token grammar and encoding | `js/io/shareableUrl.js` | Parses the compact `?x=` character stream and encodes room header tokens, item fragments, `D`/`E`/`F`/`G` room surfaces, and ordered layer, Group, and Custom Item blocks. `encodeRoomEntityBlocks()` returns the blocks and reference maps. The app supplies catalogue, unit, URL reference maps, and conversion helpers through explicit contexts. URL value codecs live in `js/io/shareableUrlValues.js`. |
| Shareable URL room entity state mapping | `js/io/shareableUrlState.js` | Applies parsed room header, visibility, wall, layer, Group, Custom Item, and per-item tokens to the supplied room object, then rebuilds Group and Custom Item membership. DOM sanitization, catalogue access, value decoders from `shareableUrlValues`, UUID generation, and room initialization helpers arrive through an explicit context. |
| Custom Item library record model and membership cache | `js/state/customItemLibrary.js` | Resolves legacy and current names, initializes room membership state, backfills template IDs, finds members, normalizes part geometry, serializes records in meters with explicit field allow-lists, and owns the IDB-hydrated membership set. UI, thumbnail rendering, and IDB writes remain app responsibilities. |
| Flat room item classification and reconciliation | `js/state/roomItems.js` | Buckets `roomObj.items` by catalogue `parentGroup`, provides category reads, and removes duplicate item IDs while preserving first occurrence. Receives room and catalogue explicitly. |
| Custom Window Wall geometry and export pruning | `js/state/customWindowWalls.js` | Derives ordered solid/window/frame spans for both canvas and Workspace Designer rendering, and removes out-of-run window records from export snapshots without mutating live items. |
| VRC layer model rules | `js/state/layers.js` | Owns reserved layer defaults, layer lookup, hidden and locked membership queries, hidden layer filtering for export, and shareable URL number allocation. The app supplies the live layer array explicitly; canvas effects and UI remain in `js/roomcalc.js`. |
| Custom Item thumbnail rendering | `js/render/customItemThumbnail.js` | Builds the 100×100 PNG from library parts. The app provides Konva, DOM, device catalogue, image constructor, asset path, and z-order through an explicit context. |
| Custom Item library menu population | `js/render/customItemMenu.js` | Filters unnamed records, sorts named templates newest first, renders the empty state, and appends tiles supplied by the app. The app supplies IndexedDB, tile construction, and search reapplication through an explicit context. |
| Workspace Designer export orchestration and remaining item dispatch | `js/roomcalc.js` | `exportRoomObjToWorkspace()` owns workflow. Object encoders are in `js/io/workspaceDesignerExport.js`, derived child builders are in `js/io/workspaceDesignerExportChildren.js`, and VRC-only room records are appended by `workspaceDesignerRoomMetadata`. |
| Unit conversion | `js/util/units.js` | Existing module. Some app state remains shared through classic script scope. |
| Room persistence and canvas reconciliation | `js/roomcalc.js` | `roomObj` and the Konva graph remain coupled here. Flat item grouping and deduplication are in `js/state/roomItems.js`. See `notes/TECH_NOTES.md` and `notes/TECH_NOTES_KONVA.md`. |
| Shareable URL parsing workflow | `js/roomcalc.js` | Coordinates token parsing and supplies app dependencies. `js/io/shareableUrlState.js` owns room and per-item state mapping plus membership reconciliation. URL creation policy and format invariants remain here and in `notes/URL_ENCODING.md`. |
| Custom Item editing and IndexedDB writes | `js/roomcalc.js`, `js/idbStorage.js` | Record geometry and membership state are in `js/state/customItemLibrary.js`; thumbnail and library menu rendering are in `js/render/`. Feature rules are in `CLAUDE.md`. |
| Layers tab, Konva layer effects, Groups, rendering, input, and boot | `js/roomcalc.js` | VRC layer data rules are in `js/state/layers.js`; Konva effects and UI orchestration remain here. Groups and input are still coupled to the canvas. |

## Workspace Designer import contract

`window.VRC.io.workspaceDesignerImport.convertDocument(workspaceObj,
sourceRoom, context)` clones the prepared source room and returns:

- `roomObj`: the staged room in meters.
- `unknownObjects`: unrecognized WD objects found during conversion.
- `warnings`: messages for the app workflow to display.
- `ui.removeDefaultWalls` and `ui.addCeiling`: control states derived from
  the imported document.
- `showDualRoomVisionNotice`: whether to schedule the existing delayed notice.

`sourceRoom` is the reset room after the app has prepared it in meters. The
converter does not replace the live `roomObj`. The app applies the returned
draft after the existing delay, restores feet when needed, then performs the
same background image, deduplication, ordering, and draw steps.

The import conversion rules remain in `notes/WORKSPACE_DESIGNER.md`. In
particular, preserve the x/z/y coordinate mapping, meter conversion, flipped
rotation sign, layer-name restoration, `data.vrc` group and Custom Item
reconstruction, and unknown WD attribute preservation.

## Planned extraction direction

The long-term entry point is `js/main.js`, containing startup and cross-domain
wiring. Rename `roomcalc.js` only after it has become that entry point.

Extract around real rules, keeping current persisted data meanings and
user-visible behavior:

| Remaining area | Candidate location | Primary reference |
|---|---|---|
| Remaining Workspace Designer item dispatch and object mapping | `js/roomcalc.js` and `js/io/workspaceDesignerExport.js` | Text, display, table, furniture, and wall encoders plus common child builders are extracted. Remaining bucket dispatch and workflow stay in `js/roomcalc.js`. See `notes/WORKSPACE_DESIGNER.md`. |
| Remaining shareable URL creation workflow | `js/roomcalc.js`, with grammar, encoding, and decode mapping in `js/io/` | `notes/URL_ENCODING.md` |
| Custom Item editing, thumbnail rendering and persistence workflow | `js/roomcalc.js`, `js/idbStorage.js` | Custom Item Library in `CLAUDE.md` |
| Room state and canvas reconciliation | `js/state/roomCanvas.js` | `notes/TECH_NOTES.md`, `notes/TECH_NOTES_KONVA.md` |
| Other drawing and item rendering | `js/render/` | `notes/TECH_NOTES_KONVA.md` |
| Pointer and keyboard interaction | `js/input/` | `notes/KEYBOARD_SHORTCUTS.md`, `notes/TECH_NOTES_KONVA.md` |

These are remaining targets, not commitments to create one module per row.
Revisit each seam as its slice begins. Do not create pass-through modules
just to reproduce this list.

## Agent context checklist

When a function or data rule moves:

1. Update this map and the owning feature note.
2. Update `AGENTS.md` and the corresponding `CLAUDE.md` paths and function
   references.
3. Update eager script order in `RoomCalculator.html` and `sw.js`.
4. Preserve the `data_*` four-place rule, the flat `roomObj.items` shape,
   saved URL meanings, and Workspace Designer round-trip conventions.
5. Bump `BUILD_VERSION` and check the app in a browser with the service worker
   and its caches cleared.
