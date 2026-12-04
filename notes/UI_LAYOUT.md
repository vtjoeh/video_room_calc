# HTML Structure & CSS Organization

A reference for the page structure of `RoomCalculator.html` and the
layout / styling conventions in `style.css`.

This file is a **lazy-loaded reference** — it is intentionally NOT in
the always-applied workspace rules. Open it on demand when working on
the dialog/sidebar/canvas layout, adding a new dialog, or changing
responsive behavior.

The HTML and CSS rarely change shape; when you do touch them, prefer
reading the actual source files (`RoomCalculator.html`, `style.css`)
which are always the source of truth — this file is just a quick map.

---

## Main Layout (Three-Column)

```
┌─────────────────────────────────────────────────────────┐
│                    ContainerHeader                       │  <- Fixed top bar
├──────────────┬─────────────────────────┬────────────────┤
│   sidebar    │   ContainerRoomSvg      │                │
│              │   ┌─controlButtons─┐    │                │
│  Room Tab    │   │ [cam][mic][dsp]│    │                │
│  Equipment   │   └────────────────┘    │                │
│  Details     │   ┌─scroll-container─┐  │                │
│              │   │                   │  │                │
│              │   │   Canvas (Konva) │  │                │
│              │   │                   │  │                │
│              │   └───────────────────┘  │                │
└──────────────┴─────────────────────────┴────────────────┘
```

## Key HTML Element IDs

| ID | Purpose |
|----|---------|
| `ContainerHeader` | Top navigation bar |
| `sidebar` | Left panel with tabs |
| `ContainerRoomSvg` | Canvas container |
| `canvasDiv` | Konva stage mount point |
| `scroll-container` | Scrollable canvas wrapper |
| `controlButtons` | Toolbar above canvas (incl. `btnWallBuilder` — Wall Builder toggle, `icon-pen-bold`) |

## Sidebar Tabs (2026-07 redesign)

Main tabs (`openTab()`): **Room** (`defaultOpenTab` → `#Room`),
**Equipment** (`tabEquipment` → `#Insert`), **Layers** (`tabLayers` →
`#Layers`), **Details** (`tabItem` → `#Item`).

**Room** carries the room-level sub-tabs (`openSubTab2()`, scoped to the
clicked bar's `.tabcontent`):

| Button id | Panel id | Contents |
|-----------|----------|----------|
| `subTabRoomSetup` | `RoomSetup` | name / unit / W×L×H / software / rotate / version / `#quickSetup` |
| `subTabDefaultWalls` | `DefaultWalls` | wall picker, material, acoustic, door location |
| `subTabRoomFloorPlan` | `BackgroundImage` | floor-plan upload, 2-point scale, opacity, move/delete |
| `detailsSettings` | `SettingDetails` | app settings, WD site, Custom Item export, storage |

**Details** (`#Item`) is a pure item inspector — NO sub-tab bar.
`#ItemDetails` keeps class `subtabcontent2` (styling + scroll hints)
and stays permanently `display:block`; `openSubTab2()` is scoped via
`closest('.tabcontent')` so Room sub-tab switching can never hide it.
Programmatic navigation: `tabItem.click()` alone opens the inspector;
room-level panels need `defaultOpenTab.click()` + the sub-tab button's
`.click()`. (`subTabItemDetails` no longer exists — do not reference.)

## Dialog Modals

| ID | Purpose |
|----|---------|
| `newRoomDialog` | New room / templates dialog |
| `dialogSave` | Save/export options |
| `dialogQuestions` | Help and documentation |
| `modalWorkspace` | Workspace Designer preview |
| `dialogQuickAdd` | Quick add search (spacebar) |

---

## Key CSS Classes

| Class | Purpose |
|-------|---------|
| `.ContainerHeader` | Fixed header bar |
| `.ContainerInputsFeedback` | Sidebar panel containers |
| `.tabcontent` | Tab panel content |
| `.subtabcontent` | Nested tab content |
| `.inputField` | Form field wrapper |
| `.button` | Primary button style |
| `.btn` | Icon button in toolbar |
| `.button-group` | Grouped toolbar buttons |
| `.flexItems` | Equipment menu items |
| `.dialog` | Modal dialog base |
| `.tooltip` | Hover tooltip |

## Momentum Design

The main page, FAQ, release notes and both editors use the stable Webex theme
tokens and typography from `assets/momentum-tokens.css`. The header's Theme
selector defaults to System and remembers the user's choice on this browser.
It uses Momentum's select pattern with an in-page listbox below the trigger.
`js/theme.js` applies the saved preference before the page paints and follows
`prefers-color-scheme` changes in System mode. The appearance preference is
stored separately from room files and survives the app's local data reset.
The room canvas, editor canvases and equipment thumbnails use light surfaces
to keep drawing colors and dark equipment artwork readable in either theme.
[Momentum color and theming](https://momentum.design/en/foundations/color/)

### Surface variables and the theme lab

Each large surface has a variable of its own at the top of `style.css`, so one
can be tuned without moving the others. Each defaults to the Momentum token it
used before, so they change nothing on their own.

| Variable | Surface |
|----------|---------|
| `--vrc-page-bg` | The page behind everything |
| `--vrc-header-bg`, `--vrc-header-border` | The top header bar and its bottom line |
| `--vrc-panel-bg` | The sidebar card |
| `--vrc-toolbar-bg` | The canvas toolbar's button groups |
| `--vrc-dialog-bg` | Dialogs, the right click menu and popover menus |
| `--vrc-input-bg` | Text boxes and dropdowns |
| `--vrc-canvas-surround`, `--vrc-canvas-floor` | The canvas margin and the room floor |
| `--vrc-button-bg` (plus `-hover`, `-pressed`), `--vrc-button-text` | The solid main buttons: Update, Update Item, Add Layer, Download File, 3D View |
| `--vrc-picker-bg`, `--vrc-picker-border`, `--vrc-picker-menu-bg`, `--vrc-picker-selected-bg` | The Theme dropdown in the header: its box, outline, menu and selected row |

The canvas is drawn by Konva, which cannot read CSS, so `canvasSurfaceColor()`
reads the two canvas variables and `applyCanvasSurfaceColors()` repaints them
on `vrc:themechange`. The room floor is its own rectangle under the grid lines,
which is what lets the margin around the room be a different colour. The ruler
numbers sit on the margin, so `canvasInkColor()` turns them white when the
margin is dark.

The header can wear the other scheme: the token sets in `momentum-tokens.css`
also apply to an element with `vrc-scheme-light` or `vrc-scheme-dark`, so a
dark header on a light page gets dark-scheme text, hover and button colours.
The button and Theme dropdown variables are declared again on that header so
they resolve in its scheme, and the lab's header knobs sit on `.ContainerHeader`
so they win over both.

`?themelab` in the address opens `js/themeLab.js`, a floating panel with a
colour per surface, the three Momentum base colours, presets, a header style
choice, Copy CSS and Paste CSS (which loads what Copy CSS wrote, so a set of
values can be handed to someone else). A copy served from a folder named
`themelab` in any case, such as `rc/themeLab`, has it on without the
parameter. It stays on for the tab (`?themelab=off` turns it off, in that
folder too),
keeps its values per theme in `localStorage.vrcThemeLab`, and never touches a
room file. A modal dialog makes the panel inert, so its Sample dialog button
opens the Save dialog non-modally instead.

With the lab on, a theme that has nothing saved yet starts from a default
preset (`DEFAULT_PRESET` in `themeLab.js`: Soft grey, blue header for Light and
Charcoal for Dark), and Reset this theme goes back to it. Those two are also the
colours the app ships with, written out in `style.css` under the header rules,
so change both places together. The lab puts `vrc-lab` on the page while it is
on, which switches the shipped colours off, and Plain Momentum in the list is
the untouched token look. The Preset box names the preset the current
colours match exactly, or reads Custom. The address name is matched in any
case, so `?themeLab` works too. None of this applies without the lab.

`theme.js` adds the lab's script only when the lab is on, so nobody else
downloads it. The saved colours go on as soon as it runs, and the panel itself
is built after the page's `load` event when the browser is idle. A dragged
panel is pinned by left and top, so `keepPanelOnScreen()` pulls it back inside
the window when the panel is built and on every resize. The saved position is
left alone, so the panel returns to it when the window grows again.

The app loads a local copy of Inter and the Momentum icon font. When updating
the icon package, copy the glyph mappings used by the HTML and JavaScript from
the same package version as `MomentumFontIcon.woff2`. Use `currentColor` for
monochrome interface icons so the surrounding control sets their color.
[Momentum icon catalog](https://momentum.design/en/tokens/icons/)

## Responsive Breakpoints

| Breakpoint | Changes |
|------------|---------|
| `max-width: 900px` | Sidebar overlays canvas and main header actions switch to icons |
| `max-width: 783px` | Full-screen dialogs |
| `max-width: 650px` | Hide the header title and compact the Theme and 3D View controls |
| `max-width: 405px` | iPhone SE specific adjustments |
