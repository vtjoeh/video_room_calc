# Design objects

The definitions in [`src/js/items/objects/`](../../src/js/items/objects/) are the source of truth for design object identity and declarative settings. Files are grouped by domain, and a file may register definitions in more than one editor render group. A placed item refers to a definition by `data_deviceid`.

The catalog projects definitions into the editor and Workspace Designer interfaces. Shared modules own algorithms. Keep item facts such as dimensions, artwork, placement, Equipment visibility, URL key, Workspace Designer mapping, picker choices, and replacement membership in the item definition.

## Add an item

1. Add one definition to the existing domain file, or add a new `src/js/items/objects/*.ts` file when it improves discovery. Set a unique permanent `id`, unused two letter uppercase URL `key`, display `name`, and existing `type`. Use `pickerOnly: true` only for a tile that opens a choice instead of placing an item.
2. Declare geometry in millimeters, rendering and artwork, Equipment placement, capabilities, and Workspace Designer mapping on that definition. Reuse an existing type, renderer, and mapping whenever they express the item behavior.
3. Add picker choices as `choices` on the picker definition. Put an item's `replacementGroup` and `replacementOrder` on its definition when it can replace related items. Retired entries are filtered from new choices.
4. Add artwork under `js/items/images/` and reference its filenames from the definition. The definition checker verifies that referenced files exist.
5. Run `npm run items:keys:update` to refresh the URL key map. The item script loader and service worker precache are generated from the files in `objects/` during every build.

For a standard item that uses existing behavior, editing one definition is sufficient, plus adding its artwork when needed. Equipment sections already associated with the item's `type` need no separate edit. To use an existing section for a new type, declare `equipment.section` on the definition. Adding a genuinely new sidebar section still requires its UI container and section behavior.

## Retire an item compatibly

Set `retired: true` on its definition. Keep its `id` and URL `key`; old room files and shareable links may refer to them. Keep artwork and format mappings needed to render or exchange previously saved designs. The catalog retains the definition for loading, while Equipment, Quick Add, and new replacement choices omit it. Do not reuse the retired ID or key.

## Add behavior

First check whether a definition field or existing typed capability already describes the item. Declare data in the definition when the behavior already exists. Do not add an ID check for a new item to a renderer, insert handler, picker, or exporter.

When an item needs a genuinely new algorithm, implement it once in the shared module that owns that responsibility, then add a named, typed strategy to the catalog definition shape and handle it in that module. Keep handlers grouped by responsibility. Workspace Designer algorithms already use the typed `workspaceDesigner.kind: 'generated'` strategy and its `strategy` union in `src/types/catalog.d.ts`. Extend that union and its shared exporter/importer handling when adding a new generated mapping. Existing item-specific branches are compatibility behavior; migrate them when touching their owning feature.

## Ordering and validation

The catalog preserves shipped URL key ordering for legacy categories. The render order registry in `src/js/items/renderOrderGroups.ts` names canvas paint bands. For matching orders, later placed items normally draw on top. Saved rooms preserve placed-item sequence. Certified display entries are append only because saved rooms store their indexes.

Run `npm run items:keys:check` to check unique IDs and keys, choice and replacement references, artwork paths, loaded definitions, and generated script registries. The check is also part of `npm test`.
