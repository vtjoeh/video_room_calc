# Editor module map

Use this map when finding the owner of an editor behavior. Start with
`js/items/README.md` for adding or retiring design objects and `CONTEXT.md`
for the room model vocabulary.

## TypeScript build

TypeScript files under `src/js/` compile individually to the matching path
under `dist/build/js/`. The output remains classic scripts so eager and deferred
script order, lexical globals, and inline HTML handlers keep their existing
behavior. `npm ci`, `npm run typecheck`, `npm run build`, and
`npm test` are the local commands. The service worker uses a separate strict
WebWorker configuration, emits `dist/build/sw.js`, and runs through the root
`sw.js` loader to retain its scope. `npm run build` clears and assembles the
complete static site under `dist/`, including its HTML pages, assets, runtime
libraries, and compiled scripts. Deploy the contents of `dist/`. The browser
paths remain relative to that site root, so scripts still load from `./build/`.
The root page and static directory inputs are explicitly listed in
`scripts/prepare-site.py`. Keep those lists aligned when host-served files are
added, moved, or removed; the build fails if a root HTML page is missing from
the list or a listed page no longer exists. Files added under the copied
`assets/` and `js/` directories are included recursively.
Generated files are ignored in the source checkout. Do not add imports or
exports to a script until its browser loading contract has been migrated with it.

Two first-party JavaScript files support startup and deployment.

| File | Purpose |
| --- | --- |
| `js/version.js` | Supplies the same app version and build stamp to the page and service worker. The build writes a content-based build ID into `dist/js/version.js`. |
| `sw.js` | Loads `./build/sw.js` from the root service worker URL so its registration and cache scope stay stable. |

## Startup and shared state

`RoomCalculator.html` loads vendored libraries and data first. The editor
scripts then load with `defer` and run in declaration order. Their classic
script bindings support the existing inline HTML handlers and interactions
between the room state and Konva. `src/js/app/runtime.ts` creates the shared
state and registers the synchronous listeners after the owning functions are
available. TypeScript checks these classic script bindings directly. Ambient
declarations describe browser, vendor, and shared version globals.
`src/main.ts` starts hydration after those initializers finish.

Format and catalog modules expose their interfaces on `window.VRC`. Prefer
passing explicit data for new rules that do not need the live editor. Work
that changes editor startup should preserve registration order, especially
before IndexedDB hydration. TypeScript compiles before the static app
is served; the browser still runs classic scripts without a server runtime.
Feature state and constants live with their owning scripts. Runtime owns the
shared editor state and calls feature registration functions in startup order.

## Ownership

### Startup

| Module | Owns |
| --- | --- |
| [`src/js/theme.ts`](../src/js/theme.ts) | Apply and persist the selected theme and control the accessible theme picker. Compiles to `dist/build/js/theme.js` and loads in the page head. |
| [`src/js/constants.ts`](../src/js/constants.ts) | Initialize the VRC namespace and provide typed shared script paths and query keys. Compiles to `dist/build/js/constants.js`. |
| [`src/js/app/diagnostics.ts`](../src/js/app/diagnostics.ts) | Typed performance overlay and session diagnostics. Compiles to `dist/build/js/app/diagnostics.js`. |
| [`src/js/app/runtime.ts`](../src/js/app/runtime.ts) | Initialize shared editor state and wire browser and Konva handlers. Compiles to `dist/build/js/app/runtime.js`. |
| [`src/main.ts`](../src/main.ts) | Restore history and preferences, load the room, and register the service worker. |
| [`src/sw.ts`](../src/sw.ts) | Precache the app, retain cached legacy lazy scripts during a rollout, and serve cached assets through the root `sw.js` loader. |

### Design objects

`js/items/README.md` is the authoring guide. Item definitions own identity, artwork references, rendering settings, Equipment placement, picker choices, replacement membership, and Workspace Designer mappings. `scripts/update-item-script-registry.py` generates the classic script tags in `RoomCalculator.html` and matching item precache entries in `src/sw.ts` from every TypeScript file under `src/js/items/objects/`; `npm run build` runs it before copying and compiling the site. The checker validates loader and precache parity, ID and URL key uniqueness, artwork references, and picker/replacement references. The URL key map is regenerated with `npm run items:keys:update`.

| Module | Owns |
| --- | --- |
| [`src/js/items/objects/`](../src/js/items/objects/) | Strictly checked design definitions, compiled to `dist/build/js/items/objects/` in generated alphabetical script order. See `js/items/README.md`. |
| [`js/items/images/`](../js/items/images/) | Shared design object artwork. |
| [`src/js/items/catalog.ts`](../src/js/items/catalog.ts) | Register object and picker definitions, project authored anchor, renderer, order, and other settings to the editor and Workspace Designer interfaces, and build ID and URL lookups. Compiles to `dist/build/js/items/catalog.js`. Shared catalog types live in `src/types/catalog.d.ts`. |
| [`src/js/items/renderOrderGroups.ts`](../src/js/items/renderOrderGroups.ts) | Declare named canvas render order values for Design objects. |
| [`scripts/check-item-keys.mts`](../scripts/check-item-keys.mts) | Validate IDs, URL keys, artwork, picker and replacement references, loader and precache parity, and refresh the documentation key map in update mode. |
| [`src/js/items/equipmentMenu.ts`](../src/js/items/equipmentMenu.ts) | Map catalog types to sidebar sections, applying placement and legacy visibility. Compiles to `dist/build/js/items/equipmentMenu.js`. |
| [`src/js/items/itemTypeChoices.ts`](../src/js/items/itemTypeChoices.ts) | Find supported replacements and picker variants from the `replacementGroup`, `replacementOrder`, and `choices` fields projected from item definitions. Compiles to `dist/build/js/items/itemTypeChoices.js`. |
| [`src/js/items/workspaceKey.ts`](../src/js/items/workspaceKey.ts) | Build the Workspace Designer table from object definitions and format support entries, preserving import precedence. Compiles to `dist/build/js/items/workspaceKey.js`. |
| [`src/js/items/certifiedDisplays.ts`](../src/js/items/certifiedDisplays.ts) | Own append-only certified display entries and saved indexes. Compiles to `dist/build/js/items/certifiedDisplays.js`. |
| [`src/js/items/itemKinds.ts`](../src/js/items/itemKinds.ts) | Shared checks for item behavior used in editing, rendering, and persistence. Compiles to `dist/build/js/items/itemKinds.js`. |
| [`src/js/items/itemNodeData.ts`](../src/js/items/itemNodeData.ts) | Optional placed-item settings shared by node creation, canvas sync, and clipboard copy. Compiles to `dist/build/js/items/itemNodeData.js`. |

### Editor state

| Module | Owns |
| --- | --- |
| [`src/js/state/bundles.ts`](../src/js/state/bundles.ts) | Group and Custom Item membership, selection and transforms. Compiles to `dist/build/js/state/bundles.js`. |
| [`src/js/state/canvasSync.ts`](../src/js/state/canvasSync.ts) | Reconcile flat room items, VRC bundle records, overlay state, and Konva nodes for save, redraw and history. Compiles to `dist/build/js/state/canvasSync.js`. |
| [`src/js/state/clipboard.ts`](../src/js/state/clipboard.ts) | Keep distinct clipboard records for placed items and complete Groups or Custom Items, then remap their IDs during paste. Compiles to `dist/build/js/state/clipboard.js`. |
| [`src/js/idbStorage.ts`](../src/js/idbStorage.ts) | IndexedDB transactions, undo and redo hydration, and persisted floor plan and Custom Item records. Compiles to `dist/build/js/idbStorage.js`. |
| [`src/js/state/customItemLibrary.ts`](../src/js/state/customItemLibrary.ts) | Own typed saved Custom Item records, meter conversion, and the library membership cache. Compiles to `dist/build/js/state/customItemLibrary.js`. |
| [`src/js/state/customWindowWalls.ts`](../src/js/state/customWindowWalls.ts) | Derive window and wall spans from unknown records and prune out of range records on export. Compiles to `dist/build/js/state/customWindowWalls.js`. |
| [`src/js/state/itemCommands.ts`](../src/js/state/itemCommands.ts) | Insert, edit, delete, select and rotate placed items. Compiles to `dist/build/js/state/itemCommands.js`. |
| [`src/js/state/layers.ts`](../src/js/state/layers.ts) | Own reserved layers, defaults, lock and visibility lookups, and URL numbering. Compiles to `dist/build/js/state/layers.js`. |
| [`src/js/state/roomHistory.ts`](../src/js/state/roomHistory.ts) | Own undo/redo snapshots, validate restored room records, and navigate history. Compiles to `dist/build/js/state/roomHistory.js`. |
| [`src/js/state/roomItems.ts`](../src/js/state/roomItems.ts) | Read category views and deduplicate the flat placed item list. Compiles to `dist/build/js/state/roomItems.js`. |
| [`src/js/state/undoApply.ts`](../src/js/state/undoApply.ts) | Classify room snapshot diffs for incremental undo and redo. Compiles to `dist/build/js/state/undoApply.js`. |
| [`src/js/state/roomParts.ts`](../src/js/state/roomParts.ts) | Room Part mode, active room state and floor plan membership. Compiles to `dist/build/js/state/roomParts.js`. |

### Canvas rendering

| Module | Owns |
| --- | --- |
| [`src/js/render/coverage.ts`](../src/js/render/coverage.ts) | Camera, display, microphone and speaker coverage overlays. |
| [`src/js/render/customItemMenu.ts`](../src/js/render/customItemMenu.ts) | Sort and populate typed saved Custom Item records in the sidebar. Compiles to `dist/build/js/render/customItemMenu.js`. |
| [`src/js/render/customItemThumbnail.ts`](../src/js/render/customItemThumbnail.ts) | Render previews of saved Custom Items with a temporary Konva stage. Compiles to `dist/build/js/render/customItemThumbnail.js`. |
| [`src/js/render/deviceNodes.ts`](../src/js/render/deviceNodes.ts) | Image item nodes, equipment labels and composite device geometry. |
| [`src/js/render/floorPlans.ts`](../src/js/render/floorPlans.ts) | Floor plan images on the canvas and their scaling controls. |
| [`src/js/render/itemGeometry.ts`](../src/js/render/itemGeometry.ts) | Strict coordinate transforms and measurement for placed items. |
| [`src/js/render/itemImages.ts`](../src/js/render/itemImages.ts) | Typed image caching, preload, and small item highlights. Compiles to `dist/build/js/render/itemImages.js`. |
| [`src/js/render/proceduralShapes.ts`](../src/js/render/proceduralShapes.ts) | Procedural item rendering and shape specific resize behavior. |
| [`src/js/render/itemStack.ts`](../src/js/render/itemStack.ts) | Paint bands, overlay positions, and stable canvas ordering from item definitions and placed item sequence. |
| [`src/js/render/roomCanvas.ts`](../src/js/render/roomCanvas.ts) | Room drawing, grid, title and default wall previews. |

### User interface

| Module | Owns |
| --- | --- |
| [`src/js/ui/customItems.ts`](../src/js/ui/customItems.ts) | Custom Item editing, library persistence and insertion. |
| [`src/js/ui/dialogs.ts`](../src/js/ui/dialogs.ts) | Common dialogs, action menus and status messages. |
| [`src/js/ui/equipment.ts`](../src/js/ui/equipment.ts) | Equipment sidebar and Quick Add picker. |
| [`src/js/ui/itemDetails.ts`](../src/js/ui/itemDetails.ts) | Item Details fields, type changes, formatting controls and pending text insertion. |
| [`src/js/colorPicker.ts`](../src/js/colorPicker.ts) | Lazily render and apply shared color and opacity controls. Compiles to `dist/build/js/colorPicker.js`. |
| [`src/js/ui/layerPanel.ts`](../src/js/ui/layerPanel.ts) | Manage VRC layer records and apply visibility and lock state to Konva nodes. Compiles to `dist/build/js/ui/layerPanel.js`. |
| [`src/js/ui/quickSetup.ts`](../src/js/ui/quickSetup.ts) | Type checked Quick Setup device and layout creation. Compiles to `dist/build/js/ui/quickSetup.js`. |
| [`src/js/ui/dropdownOverride.ts`](../src/js/ui/dropdownOverride.ts) | Lazy RoomOS dropdown dialog fallback. Compiles to `dist/build/js/ui/dropdownOverride.js`. |
| [`src/js/ui/reachDialogs.ts`](../src/js/ui/reachDialogs.ts) | Certified display selection, display and speaker reach defaults, and reach dialog state. Compiles to `dist/build/js/ui/reachDialogs.js`. |
| [`src/js/ui/roomSettings.ts`](../src/js/ui/roomSettings.ts) | Room dimensions, units and default wall controls. |
| [`src/js/ui/shell.ts`](../src/js/ui/shell.ts) | Strictly typed tabs, sidebar controls, and scroll hints. Compiles to `dist/build/js/ui/shell.js`. |
| [`src/js/ui/splitView.ts`](../src/js/ui/splitView.ts) | Own Workspace Designer split view state, controls, sizing thresholds, and drag behavior. Compiles to `dist/build/js/ui/splitView.js`. |
| [`src/js/ui/storage.ts`](../src/js/ui/storage.ts) | Typed IndexedDB usage summaries and local data controls. Compiles to `dist/build/js/ui/storage.js`. |
| [`src/js/ui/templates.ts`](../src/js/ui/templates.ts) | Typed template selection, room restoration, and default unit handling. Compiles to `dist/build/js/ui/templates.js`. |

### Input

| Module | Owns |
| --- | --- |
| [`src/js/pathEditor/pathEditor.ts`](../src/js/pathEditor/pathEditor.ts) | Lazy SVG Path Editor, loaded from `dist/build/js/pathEditor/pathEditor.js`. |
| [`src/js/windowEditor/windowEditor.ts`](../src/js/windowEditor/windowEditor.ts) | Lazy Window Editor, loaded from `dist/build/js/windowEditor/windowEditor.js`. |
| [`src/js/input/canvasPointer.ts`](../src/js/input/canvasPointer.ts) | Canvas pointer, pan, scroll and zoom interactions. |
| [`src/js/input/equipmentDrag.ts`](../src/js/input/equipmentDrag.ts) | Insert equipment from clicks, drags and touch gestures. Own the state and thresholds for dragging after a long press. |
| [`src/js/input/keyboard.ts`](../src/js/input/keyboard.ts) | Strict keyboard shortcut dispatch with typed browser events and editor action contracts. Compiles to `dist/build/js/input/keyboard.js`. |
| [`src/js/input/shapeTools.ts`](../src/js/input/shapeTools.ts) | Polygon and path editing, measuring and Window Editor launch. Own PolyRoom point editing state, handles, and outside click handling. |
| [`src/js/input/snapping.ts`](../src/js/input/snapping.ts) | Snap placed items and selections to increments and guides. |
| [`src/js/input/wallBuilder.ts`](../src/js/input/wallBuilder.ts) | Wall drawing and snapping at wall junctions. |

### File formats and integrations

| Module | Owns |
| --- | --- |
| [`src/js/pocLoginCloud.ts`](../src/js/pocLoginCloud.ts) | Webex storage proof of concept, guarded by `?testLogin=1`. |
| [`src/js/dxfWriter.ts`](../src/js/dxfWriter.ts) | Write AutoCAD R12 geometry and text. Loads on DXF export from `dist/build/js/dxfWriter.js`. |
| [`src/js/dxfBlockLibrary.ts`](../src/js/dxfBlockLibrary.ts) | Route DXF layers and define reusable device blocks. Loads on DXF export from `dist/build/js/dxfBlockLibrary.js`. |
| [`src/js/io/dxfExport.ts`](../src/js/io/dxfExport.ts) | DXF document generation and download. |
| [`src/js/io/floorPlanFiles.ts`](../src/js/io/floorPlanFiles.ts) | Import, validate, store and restore floor plan artwork. Compiles to `dist/build/js/io/floorPlanFiles.js`. |
| [`src/js/io/imageExport.ts`](../src/js/io/imageExport.ts) | Typed PNG and transparent PNG exports from the canvas. Compiles to `dist/build/js/io/imageExport.js`. |
| [`src/js/io/inventory.ts`](../src/js/io/inventory.ts) | Strictly checked equipment inventory grouping and CSV export. Compiles to `dist/build/js/io/inventory.js`. |
| [`src/js/io/roomFile.ts`](../src/js/io/roomFile.ts) | Read untrusted uploads, route file formats, and build VRC save payloads. Compiles to `dist/build/js/io/roomFile.js`. |
| [`src/js/io/shareableLink.ts`](../src/js/io/shareableLink.ts) | Share link creation, URL loading and application state wiring. Compiles to `dist/build/js/io/shareableLink.js`. |
| [`src/js/io/shareableUrl.ts`](../src/js/io/shareableUrl.ts) | Parse the compact token stream and encode room and item records. Compiles to `dist/build/js/io/shareableUrl.js`. |
| [`src/js/io/shareableUrlState.ts`](../src/js/io/shareableUrlState.ts) | Validate URL token values, apply decoded room and item fields, and rebuild bundle membership. Compiles to `dist/build/js/io/shareableUrlState.js`. |
| [`src/js/io/shareableUrlValues.ts`](../src/js/io/shareableUrlValues.ts) | Encode and decode compound fields such as wall settings and custom windows. Compiles to `dist/build/js/io/shareableUrlValues.js`. |
| [`src/js/io/workspaceDesignerBridge.ts`](../src/js/io/workspaceDesignerBridge.ts) | Workspace Designer document workflows, messaging and live previews. Compiles to `dist/build/js/io/workspaceDesignerBridge.js`. |
| [`src/js/io/workspaceDesignerExport.ts`](../src/js/io/workspaceDesignerExport.ts) | Encode individual Workspace Designer primitives. Compiles to `dist/build/js/io/workspaceDesignerExport.js`. |
| [`src/js/io/workspaceDesignerExportChildren.ts`](../src/js/io/workspaceDesignerExportChildren.ts) | Build derived Workspace Designer objects for parent devices, grids, custom walls, and Room Parts. |
| [`src/js/io/workspaceDesignerImport.ts`](../src/js/io/workspaceDesignerImport.ts) | Validate and convert a Workspace Designer document into staged room data. Compiles to `dist/build/js/io/workspaceDesignerImport.js`. |
| [`src/js/io/workspaceDesignerRoomExport.ts`](../src/js/io/workspaceDesignerRoomExport.ts) | Build a Workspace Designer room document from the active design. Compiles to `dist/build/js/io/workspaceDesignerRoomExport.js`. |
| [`src/js/io/workspaceDesignerRoomMetadata.ts`](../src/js/io/workspaceDesignerRoomMetadata.ts) | Append VRC metadata for Workspace Designer round trips. Compiles to `dist/build/js/io/workspaceDesignerRoomMetadata.js`. |
| [`src/js/io/xconfig.ts`](../src/js/io/xconfig.ts) | Parse and export RoomOS configuration text and stage imported devices. Compiles to `dist/build/js/io/xconfig.js`. |

### Shared helpers

| Module | Owns |
| --- | --- |
| [`src/js/util/browser.ts`](../src/js/util/browser.ts) | Checked DOM lookups, browser detection, and lazy script loading. Compiles to `dist/build/js/util/browser.js`. |
| [`src/js/util/geometry.ts`](../src/js/util/geometry.ts) | Strictly typed polygon, segment, and point geometry helpers. Compiles to `dist/build/js/util/geometry.js`. |
| [`src/js/util/units.ts`](../src/js/util/units.ts) | Convert room units, dimensions, and display values. Own cone, ceiling grid, and Custom Window Wall measurement conversion. Compiles to `dist/build/js/util/units.js`. |
| [`src/js/util/values.ts`](../src/js/util/values.ts) | Shared record guard, value comparison, and numeric helpers. Compiles to `dist/build/js/util/values.js`. |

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
file importer checks position and rotation before it prepares that room.
Malformed transforms leave the live room intact. The app applies a valid draft
after the existing delay, restores feet when needed, then performs the same
background image, deduplication, ordering, and draw steps.

The import conversion rules remain in `notes/WORKSPACE_DESIGNER.md`. In
particular, preserve the x/z/y coordinate mapping, meter conversion, flipped
rotation sign, layer-name restoration, `data.vrc` group and Custom Item
reconstruction, and unknown WD attribute preservation.

## Eager script order

The page's script tags are the source of truth. Keep `src/sw.ts` precache entries
in sync when adding or moving an eager script. The page head loads
`build/js/theme.js` and then `js/purify.min.js` before the scripts below.

1. `js/version.js`
2. `js/konva.min.js`
3. `src/js/constants.ts` → `dist/build/js/constants.js`
4. `src/js/items/catalog.ts` → `dist/build/js/items/catalog.js`
5. `src/js/items/objects/accessibility.ts` → `dist/build/js/items/objects/accessibility.js`
6. `src/js/items/objects/annotations.ts` → `dist/build/js/items/objects/annotations.js`
7. `src/js/items/objects/cabinets.ts` → `dist/build/js/items/objects/cabinets.js`
8. `src/js/items/objects/cables.ts` → `dist/build/js/items/objects/cables.js`
9. `src/js/items/objects/cameras.ts` → `dist/build/js/items/objects/cameras.js`
10. `src/js/items/objects/ceilingFixtures.ts` → `dist/build/js/items/objects/ceilingFixtures.js`
11. `src/js/items/objects/chairs.ts` → `dist/build/js/items/objects/chairs.js`
12. `src/js/items/objects/codecs.ts` → `dist/build/js/items/objects/codecs.js`
13. `src/js/items/objects/columns.ts` → `dist/build/js/items/objects/columns.js`
14. `src/js/items/objects/desktopEquipment.ts` → `dist/build/js/items/objects/desktopEquipment.js`
15. `src/js/items/objects/displays.ts` → `dist/build/js/items/objects/displays.js`
16. `src/js/items/objects/doors.ts` → `dist/build/js/items/objects/doors.js`
17. `src/js/items/objects/floorSurfaces.ts` → `dist/build/js/items/objects/floorSurfaces.js`
18. `src/js/items/objects/headsets.ts` → `dist/build/js/items/objects/headsets.js`
19. `src/js/items/objects/microphones.ts` → `dist/build/js/items/objects/microphones.js`
20. `src/js/items/objects/navigators.ts` → `dist/build/js/items/objects/navigators.js`
21. `src/js/items/objects/people.ts` → `dist/build/js/items/objects/people.js`
22. `src/js/items/objects/phones.ts` → `dist/build/js/items/objects/phones.js`
23. `src/js/items/objects/plants.ts` → `dist/build/js/items/objects/plants.js`
24. `src/js/items/objects/projectors.ts` → `dist/build/js/items/objects/projectors.js`
25. `src/js/items/objects/roomParts.ts` → `dist/build/js/items/objects/roomParts.js`
26. `src/js/items/objects/shapes.ts` → `dist/build/js/items/objects/shapes.js`
27. `src/js/items/objects/sofas.ts` → `dist/build/js/items/objects/sofas.js`
28. `src/js/items/objects/speakers.ts` → `dist/build/js/items/objects/speakers.js`
29. `src/js/items/objects/switches.ts` → `dist/build/js/items/objects/switches.js`
30. `src/js/items/objects/tables.ts` → `dist/build/js/items/objects/tables.js`
31. `src/js/items/objects/unknownObjects.ts` → `dist/build/js/items/objects/unknownObjects.js`
32. `src/js/items/objects/videoDevices.ts` → `dist/build/js/items/objects/videoDevices.js`
33. `src/js/items/objects/walls.ts` → `dist/build/js/items/objects/walls.js`
34. `src/js/items/equipmentMenu.ts` → `dist/build/js/items/equipmentMenu.js`
35. `src/js/items/itemTypeChoices.ts` → `dist/build/js/items/itemTypeChoices.js`
36. `src/js/items/workspaceKey.ts` → `dist/build/js/items/workspaceKey.js`
37. `src/js/items/certifiedDisplays.ts` → `dist/build/js/items/certifiedDisplays.js`
38. `src/js/items/menuItemsAndMessages.ts` → `dist/build/js/items/menuItemsAndMessages.js`
39. `src/js/io/workspaceDesignerImport.ts` → `dist/build/js/io/workspaceDesignerImport.js`
40. `src/js/io/shareableUrlValues.ts` → `dist/build/js/io/shareableUrlValues.js`
41. `src/js/io/shareableUrl.ts` → `dist/build/js/io/shareableUrl.js`
42. `src/js/io/shareableUrlState.ts` → `dist/build/js/io/shareableUrlState.js`
43. `src/js/io/workspaceDesignerRoomMetadata.ts` → `dist/build/js/io/workspaceDesignerRoomMetadata.js`
44. `src/js/io/workspaceDesignerExport.ts` → `dist/build/js/io/workspaceDesignerExport.js`
45. `src/js/state/customItemLibrary.ts` → `dist/build/js/state/customItemLibrary.js`
46. `src/js/state/roomItems.ts` → `dist/build/js/state/roomItems.js`
47. `src/js/state/layers.ts` → `dist/build/js/state/layers.js`
48. `src/js/state/customWindowWalls.ts` → `dist/build/js/state/customWindowWalls.js`
49. `src/js/io/workspaceDesignerExportChildren.ts` → `dist/build/js/io/workspaceDesignerExportChildren.js`
50. `src/js/render/customItemThumbnail.ts` → `dist/build/js/render/customItemThumbnail.js`
51. `src/js/render/customItemMenu.ts` → `dist/build/js/render/customItemMenu.js`
52. `src/js/util/units.ts` → `dist/build/js/util/units.js`
53. `src/js/migrations/ceilingKitMounts.ts` → `dist/build/js/migrations/ceilingKitMounts.js`
54. `src/js/state/undoApply.ts` → `dist/build/js/state/undoApply.js`
55. `src/js/idbStorage.ts` → `dist/build/js/idbStorage.js`
56. `src/js/templates.ts` → `dist/build/js/templates.js`
57. `src/js/app/diagnostics.ts` → `dist/build/js/app/diagnostics.js`
58. `dist/build/js/input/canvasPointer.js`
59. `dist/build/js/input/equipmentDrag.js`
60. `src/js/input/keyboard.ts` → `dist/build/js/input/keyboard.js`
61. `dist/build/js/input/shapeTools.js`
62. `dist/build/js/input/snapping.js`
63. `dist/build/js/input/wallBuilder.js`
64. `dist/build/js/io/dxfExport.js`
65. `src/js/io/floorPlanFiles.ts` → `dist/build/js/io/floorPlanFiles.js`
66. `src/js/io/imageExport.ts` → `dist/build/js/io/imageExport.js`
67. `src/js/io/inventory.ts` → `dist/build/js/io/inventory.js`
68. `src/js/io/roomFile.ts` → `dist/build/js/io/roomFile.js`
69. `src/js/io/shareableLink.ts` → `dist/build/js/io/shareableLink.js`
70. `src/js/io/workspaceDesignerBridge.ts` → `dist/build/js/io/workspaceDesignerBridge.js`
71. `src/js/io/workspaceDesignerRoomExport.ts` → `dist/build/js/io/workspaceDesignerRoomExport.js`
72. `src/js/io/xconfig.ts` → `dist/build/js/io/xconfig.js`
73. `src/js/items/itemKinds.ts` → `dist/build/js/items/itemKinds.js`
74. `src/js/items/itemNodeData.ts` → `dist/build/js/items/itemNodeData.js`
75. `dist/build/js/render/coverage.js`
76. `dist/build/js/render/deviceNodes.js`
77. `src/js/render/floorPlans.ts` → `dist/build/js/render/floorPlans.js`
78. `src/js/render/itemGeometry.ts` → `dist/build/js/render/itemGeometry.js`
79. `src/js/render/itemImages.ts` → `dist/build/js/render/itemImages.js`
80. `dist/build/js/render/proceduralShapes.js`
81. `src/js/render/itemStack.ts` → `dist/build/js/render/itemStack.js`
82. `dist/build/js/render/roomCanvas.js`
83. `src/js/state/bundles.ts` → `dist/build/js/state/bundles.js`
84. `src/js/state/canvasSync.ts` → `dist/build/js/state/canvasSync.js`
85. `src/js/state/clipboard.ts` → `dist/build/js/state/clipboard.js`
86. `src/js/state/itemCommands.ts` → `dist/build/js/state/itemCommands.js`
87. `src/js/state/roomHistory.ts` → `dist/build/js/state/roomHistory.js`
88. `src/js/state/roomParts.ts` → `dist/build/js/state/roomParts.js`
89. `dist/build/js/ui/customItems.js`
90. `dist/build/js/ui/dialogs.js`
91. `dist/build/js/ui/equipment.js`
92. `dist/build/js/ui/itemDetails.js`
93. `src/js/ui/layerPanel.ts` → `dist/build/js/ui/layerPanel.js`
94. `src/js/ui/quickSetup.ts` → `dist/build/js/ui/quickSetup.js`
95. `src/js/ui/reachDialogs.ts` → `dist/build/js/ui/reachDialogs.js`
96. `dist/build/js/ui/roomSettings.js`
97. `src/js/ui/shell.ts` → `dist/build/js/ui/shell.js`
98. `src/js/ui/splitView.ts` → `dist/build/js/ui/splitView.js`
99. `src/js/ui/storage.ts` → `dist/build/js/ui/storage.js`
100. `src/js/ui/templates.ts` → `dist/build/js/ui/templates.js`
101. `src/js/util/browser.ts` → `dist/build/js/util/browser.js`
102. `src/js/util/geometry.ts` → `dist/build/js/util/geometry.js`
103. `src/js/util/values.ts` → `dist/build/js/util/values.js`
104. `src/js/app/runtime.ts` → `dist/build/js/app/runtime.js`
105. `src/main.ts` → `dist/build/main.js`
106. `dist/build/js/pocLoginCloud.js`

## Updating agent context

1. Update this map, affected notes, and matching `CLAUDE.md` references when a module changes ownership.
2. Preserve saved IDs, URL keys, the flat `roomObj.items` array, and the Workspace Designer coordinate conventions.
3. Add shared optional item settings to `src/js/items/itemNodeData.ts`. Check the renderer and clipboard when a field has shape defaults or needs ID remapping.
4. Bump `BUILD_VERSION` and check the change on a fresh browser origin.
