# Design objects

The [object catalog](../../src/js/items/objects/) contains one TypeScript definition file per type. Start
with [tables.ts](../../src/js/items/objects/tables.ts) for a table,
[microphones.ts](../../src/js/items/objects/microphones.ts) for a microphone,
[cameras.ts](../../src/js/items/objects/cameras.ts) for a camera, or
[ceilingFixtures.ts](../../src/js/items/objects/ceilingFixtures.ts) for a ceiling fixture.
A placed item refers to a catalog definition by `data_deviceid`.

Catalog registration and lookup, Equipment rules, and replacement choices
live in this folder alongside `objects/` and `images/`.

Each Design object has one definition containing `videoRoomCalculator`
and `workspaceDesigner` settings. For example, the Chair maps to one
native Workspace Designer object, while the Ceiling Fan describes four
parts in meters and remains one placed item in VRC. A picker entry
describes only its Equipment tile.

The catalog projects the authored settings into the existing editor
and export interfaces. The [render order registry](../../src/js/items/renderOrderGroups.ts)
contains the named positions used in object definitions. For matching
orders, later placed items normally draw on top. The `structureBack`,
`floorObjectsBack`, and `videoEquipmentBack` bands keep the earlier
placed item on top. Saved rooms preserve the placed item sequence.

| Setting | What it controls |
| --- | --- |
| First argument to `registerItems` | Chooses the editor and export behavior via `parentGroup`. Follow a nearby item with the same behavior. |
| `type` | Identifies the kind of object and its default Equipment section. |
| `videoRoomCalculator.geometry` | Catalog dimensions in millimeters and the point stored as a placed item’s coordinates. The anchor also drives canvas positioning, bounds, and Workspace Designer assembly offsets. |
| `videoRoomCalculator.render` | Canvas artwork, image or procedural rendering, shape options, and paint order. Use a named group reference or a finite number. Higher numbers draw above lower numbers. |
| `videoRoomCalculator.equipment` | Optional sidebar placement, visibility and order. |
| `workspaceDesigner` | Native mapping, fixed assembly, or a description of an existing generated, metadata, fallback or omitted export. |

## URL key registry

Placeable definitions have a unique two letter uppercase URL key. Retired
definitions retain their keys for saved links. Explicit `pickerOnly` entries
open a choice of objects and omit the URL key.
The [generated key map](../../notes/ITEM_KEY_MAP.md) lists assigned keys and
their source files. Run `npm run items:keys:update` after a catalog edit,
or `npm run items:keys:check` for a read only check.
The check runs in `npm test` and requires Node 22.18 or later for native
TypeScript execution. The app builds its URL lookup from the catalog.

## Add a table

1. Put its definition in `src/js/items/objects/tables.ts` with a unique `id` and unused uppercase
   URL `key`. Keep dimensions in millimeters. Copy the render family and
   resize settings from the closest existing table.
2. Put its images in `images/` and reference them under `render.properties.images`.
   Use `menu` for the Equipment tile and `top` for an image based canvas object.
   Procedural tables draw their own top view.
3. The `table` type already goes to the Tables section. Add
   `equipment: { order: 25 }` only if you want it between existing tiles
   with order 20 and 30. Items without an order appear after ordered tiles.
4. Define its Workspace Designer mapping in the same object. The catalog
   adds native and assembled mappings to the runtime table. Use
   `src/js/items/itemTypeChoices.ts` if it can replace another design object in
   Item Details. Check Equipment, Quick Add, insertion, and a saved link.

## Move or hide a sidebar tile

- `src/js/items/equipmentMenu.ts` connects types to Equipment sections. A section can
  accept several types. For example, the Microphones & Speakers section
  accepts both `microphone` and `speaker`. Change this mapping when adding a
  new type to the sidebar.
- When adding a new type file, load its compiled output after `build/js/items/catalog.js` and before
  `build/js/items/equipmentMenu.js` in `RoomCalculator.html`. Add its path to the
  precache list in `src/sw.ts`.
- `equipment: { section: 'ciscoDesktop' }` overrides the item's default
  section. Section names match the HTML container prefix.
- `equipment: { legacyOnly: true }` shows the tile when the legacy items
  setting is enabled. Combine it with `section` or `order` as needed.
- `equipment: false` omits the permanent tile. Eligible items can still
  appear in Equipment search or Quick Add.
- `retired: true` keeps the definition available for saved designs and
  excludes the item from default Equipment, Quick Add, and new replacement
  choices. Keep its saved ID, URL key, and any artwork or format mappings.

The catalog maintains the order of shipped definitions for search and
rendering. New definitions need no entry in that compatibility list.
Append certified display models to `certifiedDisplays.js` to preserve their
saved indexes.
