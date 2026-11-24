# JavaScript module map

Use this map when finding the owner of an editor behavior. Start with
`js/items/README.md` for adding or retiring design objects and `CONTEXT.md`
for the room model vocabulary.

## Startup and shared state

`RoomCalculator.html` loads vendored libraries and data first. The editor
scripts then load with `defer` and run in declaration order. Their classic
script bindings support the existing inline HTML handlers and interactions
between the room state and Konva. `js/app/runtime.js` creates the shared
state and registers the synchronous listeners after the owning functions are
available. `js/main.js` starts hydration after those initializers finish.

Format and catalog modules expose their interfaces on `window.VRC`. Prefer
passing explicit data for new rules that do not need the live editor. Work
that changes editor startup should preserve registration order, especially
before IndexedDB hydration. The app runs without a build step.

## Ownership

### Startup

| Module | Owns |
| --- | --- |
| [`js/app/diagnostics.js`](../js/app/diagnostics.js) | Performance overlay and session diagnostics. |
| [`js/app/runtime.js`](../js/app/runtime.js) | Initialize shared editor state and wire browser and Konva handlers. |
| [`js/main.js`](../js/main.js) | Restore history and preferences, load the room, and register the service worker. |

### Design objects

| Module | Owns |
| --- | --- |
| [`js/items/`](../js/items/) | Definitions, artwork, Equipment and replacement choices, and Workspace Designer matching. See `js/items/README.md`. |
| [`js/items/itemKinds.js`](../js/items/itemKinds.js) | Classify item types consistently across editing, rendering, and persistence. |

### Editor state

| Module | Owns |
| --- | --- |
| [`js/state/bundles.js`](../js/state/bundles.js) | Group and Custom Item membership, selection and transforms. |
| [`js/state/canvasSync.js`](../js/state/canvasSync.js) | Reconcile room data and Konva nodes for save, redraw and history. |
| [`js/state/clipboard.js`](../js/state/clipboard.js) | Copy, cut, paste and duplicate placed items and bundles. |
| [`js/state/customItemLibrary.js`](../js/state/customItemLibrary.js) | Own saved library records, meter conversion, and the membership cache. |
| [`js/state/customWindowWalls.js`](../js/state/customWindowWalls.js) | Derive window and wall spans and prune out of range records on export. |
| [`js/state/itemCommands.js`](../js/state/itemCommands.js) | Insert, edit, delete, select and rotate placed items. |
| [`js/state/layers.js`](../js/state/layers.js) | Own reserved layers, defaults, lock and visibility lookups, and URL numbering. |
| [`js/state/roomHistory.js`](../js/state/roomHistory.js) | Undo and redo snapshots and history navigation. |
| [`js/state/roomItems.js`](../js/state/roomItems.js) | Read category views and deduplicate the flat placed item list. |
| [`js/state/roomParts.js`](../js/state/roomParts.js) | Room Part mode, active room state and floor plan membership. |

### Canvas rendering

| Module | Owns |
| --- | --- |
| [`js/render/coverage.js`](../js/render/coverage.js) | Camera, display, microphone and speaker coverage overlays. |
| [`js/render/customItemMenu.js`](../js/render/customItemMenu.js) | Sort and populate the Custom Item gallery. |
| [`js/render/customItemThumbnail.js`](../js/render/customItemThumbnail.js) | Render previews of saved Custom Items. |
| [`js/render/deviceNodes.js`](../js/render/deviceNodes.js) | Image item nodes, equipment labels and composite device geometry. |
| [`js/render/floorPlans.js`](../js/render/floorPlans.js) | Floor plan images on the canvas and their scaling controls. |
| [`js/render/itemGeometry.js`](../js/render/itemGeometry.js) | Coordinate transforms and measurement for placed items. |
| [`js/render/itemImages.js`](../js/render/itemImages.js) | Item image caching, preload and small item highlights. |
| [`js/render/proceduralShapes.js`](../js/render/proceduralShapes.js) | Procedural item rendering and shape specific resize behavior. |
| [`js/render/roomCanvas.js`](../js/render/roomCanvas.js) | Room drawing, grid, title and default wall previews. |

### User interface

| Module | Owns |
| --- | --- |
| [`js/ui/customItems.js`](../js/ui/customItems.js) | Custom Item editing, library persistence and insertion. |
| [`js/ui/dialogs.js`](../js/ui/dialogs.js) | Common dialogs, action menus and status messages. |
| [`js/ui/equipment.js`](../js/ui/equipment.js) | Equipment sidebar and Quick Add picker. |
| [`js/ui/itemDetails.js`](../js/ui/itemDetails.js) | Item Details fields, type changes and formatting controls. |
| [`js/ui/layerPanel.js`](../js/ui/layerPanel.js) | Layer controls and application of VRC layer state to Konva nodes. |
| [`js/ui/quickSetup.js`](../js/ui/quickSetup.js) | Quick Setup equipment and table layout. |
| [`js/ui/reachDialogs.js`](../js/ui/reachDialogs.js) | Certified displays, display reach and speaker reach settings. |
| [`js/ui/roomSettings.js`](../js/ui/roomSettings.js) | Room dimensions, units and default wall controls. |
| [`js/ui/shell.js`](../js/ui/shell.js) | Browser controls, sidebar visibility and scrolling. |
| [`js/ui/splitView.js`](../js/ui/splitView.js) | Workspace Designer split view controls and sizing. |
| [`js/ui/storage.js`](../js/ui/storage.js) | Storage totals and clear controls. |
| [`js/ui/templates.js`](../js/ui/templates.js) | Template selection and restore last design. |

### Input

| Module | Owns |
| --- | --- |
| [`js/input/canvasPointer.js`](../js/input/canvasPointer.js) | Canvas pointer, pan, scroll and zoom interactions. |
| [`js/input/equipmentDrag.js`](../js/input/equipmentDrag.js) | Insert equipment from clicks, drags and touch gestures. |
| [`js/input/keyboard.js`](../js/input/keyboard.js) | Keyboard shortcuts and their dispatch. |
| [`js/input/shapeTools.js`](../js/input/shapeTools.js) | Polygon and path editing, measuring and Window Editor launch. |
| [`js/input/snapping.js`](../js/input/snapping.js) | Snap placed items and selections to increments and guides. |
| [`js/input/wallBuilder.js`](../js/input/wallBuilder.js) | Wall drawing and snapping at wall junctions. |

### File formats and integrations

| Module | Owns |
| --- | --- |
| [`js/io/dxfExport.js`](../js/io/dxfExport.js) | DXF document generation and download. |
| [`js/io/floorPlanFiles.js`](../js/io/floorPlanFiles.js) | Import, validate, store and restore floor plan artwork. |
| [`js/io/imageExport.js`](../js/io/imageExport.js) | Export an image of the current design. |
| [`js/io/inventory.js`](../js/io/inventory.js) | Equipment inventory by room and CSV export. |
| [`js/io/roomFile.js`](../js/io/roomFile.js) | Read and write saved room files and route local file uploads. |
| [`js/io/shareableLink.js`](../js/io/shareableLink.js) | Share link creation, URL loading and application state wiring. |
| [`js/io/shareableUrl.js`](../js/io/shareableUrl.js) | Parse the compact token stream and encode room and item records. |
| [`js/io/shareableUrlState.js`](../js/io/shareableUrlState.js) | Apply decoded room and item fields and rebuild bundle membership. |
| [`js/io/shareableUrlValues.js`](../js/io/shareableUrlValues.js) | Encode and decode compound fields such as wall settings and custom windows. |
| [`js/io/workspaceDesignerBridge.js`](../js/io/workspaceDesignerBridge.js) | Workspace Designer document workflows, messaging and live previews. |
| [`js/io/workspaceDesignerExport.js`](../js/io/workspaceDesignerExport.js) | Encode individual Workspace Designer primitives. |
| [`js/io/workspaceDesignerExportChildren.js`](../js/io/workspaceDesignerExportChildren.js) | Build derived Workspace Designer objects for parent devices, grids, custom walls, and Room Parts. |
| [`js/io/workspaceDesignerImport.js`](../js/io/workspaceDesignerImport.js) | Convert a Workspace Designer document into staged room data. |
| [`js/io/workspaceDesignerRoomExport.js`](../js/io/workspaceDesignerRoomExport.js) | Build a Workspace Designer room document from the active design. |
| [`js/io/workspaceDesignerRoomMetadata.js`](../js/io/workspaceDesignerRoomMetadata.js) | Append VRC metadata for Workspace Designer round trips. |
| [`js/io/xconfig.js`](../js/io/xconfig.js) | RoomOS configuration text import and export. |

### Shared helpers

| Module | Owns |
| --- | --- |
| [`js/util/browser.js`](../js/util/browser.js) | Browser detection and lazy script loading. |
| [`js/util/geometry.js`](../js/util/geometry.js) | Shared geometry helpers. |
| [`js/util/units.js`](../js/util/units.js) | Convert room units, dimensions, and display values. |
| [`js/util/values.js`](../js/util/values.js) | Shared value comparison and numeric helpers. |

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

## Eager script order

The page's script tags are the source of truth. Keep `sw.js` precache entries
in sync when adding or moving an eager script.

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
32. `js/app/diagnostics.js`
33. `js/input/canvasPointer.js`
34. `js/input/equipmentDrag.js`
35. `js/input/keyboard.js`
36. `js/input/shapeTools.js`
37. `js/input/snapping.js`
38. `js/input/wallBuilder.js`
39. `js/io/dxfExport.js`
40. `js/io/floorPlanFiles.js`
41. `js/io/imageExport.js`
42. `js/io/inventory.js`
43. `js/io/roomFile.js`
44. `js/io/shareableLink.js`
45. `js/io/workspaceDesignerBridge.js`
46. `js/io/workspaceDesignerRoomExport.js`
47. `js/io/xconfig.js`
48. `js/items/itemKinds.js`
49. `js/render/coverage.js`
50. `js/render/deviceNodes.js`
51. `js/render/floorPlans.js`
52. `js/render/itemGeometry.js`
53. `js/render/itemImages.js`
54. `js/render/proceduralShapes.js`
55. `js/render/roomCanvas.js`
56. `js/state/bundles.js`
57. `js/state/canvasSync.js`
58. `js/state/clipboard.js`
59. `js/state/itemCommands.js`
60. `js/state/roomHistory.js`
61. `js/state/roomParts.js`
62. `js/ui/customItems.js`
63. `js/ui/dialogs.js`
64. `js/ui/equipment.js`
65. `js/ui/itemDetails.js`
66. `js/ui/layerPanel.js`
67. `js/ui/quickSetup.js`
68. `js/ui/reachDialogs.js`
69. `js/ui/roomSettings.js`
70. `js/ui/shell.js`
71. `js/ui/splitView.js`
72. `js/ui/storage.js`
73. `js/ui/templates.js`
74. `js/util/browser.js`
75. `js/util/geometry.js`
76. `js/util/values.js`
77. `js/app/runtime.js`
78. `js/main.js`
79. `js/pocLoginCloud.js`

## Updating agent context

1. Update this map, affected notes, and matching `CLAUDE.md` references when a module changes ownership.
2. Preserve saved IDs, URL keys, the flat `roomObj.items` array, and the Workspace Designer coordinate conventions.
3. When editing item attributes, check the two item writers in `js/render/`, the two sync paths in `js/state/canvasSync.js`, and the clipboard writer in `js/state/clipboard.js`.
4. Bump `BUILD_VERSION` and check the change on a fresh browser origin.
