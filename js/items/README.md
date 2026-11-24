# Design objects

The files in this folder define the built-in devices, furniture, shapes, and
Room Parts. A placed instance lives in the room's flat `items` array and refers
to its definition by `data_deviceid`.

| File | Definitions |
| --- | --- |
| `videoDevices.js` | Video systems and cameras, including inherited variants |
| `microphones.js` | Microphones, speakers, navigators, and equipment picker entries |
| `furniture.js` | Tables, walls, chairs, doors, and accessories |
| `displays.js` | Display and projector definitions and sizing defaults |
| `shapes.js` | Stage floors, boxes, annotations, and Room Parts |
| `equipmentMenu.js` | Equipment order, visibility, and Item Type choices |
| `menuItemsAndMessages.js` | Picker choices and device specific insertion messages |
| `workspaceKey.js` | Workspace Designer matching and export data |
| `certifiedDisplays.js` | Indexed certified display models |
| `images/` | Top views, Equipment images, and shared object artwork |

## Add a design object

1. Add a definition next to a similar object. Give it a unique `id` and
   unused uppercase URL `key`. The catalog builds its ID and URL lookups
   from these definitions. Device dimensions use millimeters.
2. Put its artwork in `images/` and reference the file names in
   `topImage` and `frontImage`, where applicable. Existing render families
   can draw some items without a top view.
3. Add its ID to the desired Equipment section in `equipmentMenu.js`.
   Quick Add already searches named definitions using its existing visibility
   rules. Add the ID to a replacement group if it can replace an existing
   object from Item Details. Use `workspaceKey.js` for objects that round trip through Workspace
   Designer.
4. Check Equipment, Quick Add, insertion, and reloading a shared link. For
   supported objects, check the Workspace Designer round trip.

To retire a shipped object from the item pickers, set `retired: true` on its
definition. Keep its ID, URL key, artwork, and Workspace Designer
mapping available for existing designs. Certified display indexes are
append only. The catalog distinguishes picker entries without a URL key
from placeable item definitions.
