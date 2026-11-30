# Keyboard Shortcuts

Canonical list of every keyboard shortcut handled by `js/input/keyboard.js`.
This file is a **lazy-loaded reference** — it is intentionally NOT in
the always-applied workspace rules. Open it on demand when adding,
renaming, or debugging a shortcut.

The current bindings live in the keyboard handler near `onkeydown` /
`addEventListener('keydown', …)` in `src/js/app/runtime.ts`.

| Shortcut | Action |
|----------|--------|
| `Space` | Quick add menu |
| `Ctrl+C` | Copy |
| `Ctrl+V` | Paste |
| `Ctrl+X` | Cut |
| `Ctrl+D` | Duplicate |
| `Ctrl+Z` | Undo |
| `Ctrl+Y` / `Shift+Ctrl+Z` | Redo |
| `Ctrl+R` | Rotate 90° |
| `Ctrl+G` | Group selected items (≥2 items required) |
| `Ctrl+Shift+G` | Ungroup (dissolve, keep items) |
| `Ctrl+S` | Save/Download JSON |
| `Ctrl+E` | Export to Workspace Designer |
| `Ctrl+Shift+E` | Export to Cisco xConfiguration .txt |
| `Ctrl+Shift+D` | Export to AutoCAD R12 DXF |
| `Ctrl+I` | Import file |
| `Ctrl+M` | Measuring Tool |
| `Ctrl+3` / `Ctrl+W` | Toggle Split View |
| `Delete` / `Backspace` | Delete selected |
| `Esc` | Deselect all / exit tools |
| `C` | Toggle camera coverage |
| `M` | Toggle microphone coverage |
| `D` | Toggle display coverage |
| `Arrow keys` | Move selected items |
| `Shift` | Draw vertical & horizontal lines in Measure Tool, Wall Builder, or the poly builder (Irregular Room / Path Shape) |
| `Shift` / `Ctrl` / `Cmd` + click | Select/unselect item |

`Cmd` is accepted in place of `Ctrl` on macOS for every shortcut above.

**Other shortcuts:**
- Copy and paste image over the sidebar to quickly upload a background image
- Drag and drop .json file or images on the room canvas to upload
