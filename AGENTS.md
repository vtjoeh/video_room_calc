# Video Room Calculator: shared instructions for AI tools

This is the one file every AI tool starts from. Codex reads it on its own,
and Claude loads it through the `@AGENTS.md` line at the top of `CLAUDE.md`.
Keep it short: Codex only reads the first 32 KB, so detail belongs in the
files it points to.

## What this is

A browser app for laying out Cisco video meeting rooms on a 2D canvas, with a
round trip to Cisco's Workspace Designer for 3D. The editor uses classic
browser scripts and Konva.js, with third-party libraries vendored in `js/`.
TypeScript sources compile into the complete static site under `dist/`.
See `notes/MODULE_MAP.md` for the compile and startup rules.

| Where | What |
|-------|------|
| `RoomCalculator.html`, `style.css` | Page structure and styles |
| `src/main.ts`, `src/js/app/runtime.ts` | Startup, shared editor state, and event wiring |
| `src/js/io/`, `src/js/state/`, `src/js/render/`, `src/js/input/` | Feature modules by responsibility. See `notes/MODULE_MAP.md` for current status |
| `js/version.js` | `APP_VERSION` and `BUILD_VERSION`, read by the page and the service worker |
| `src/js/` | Editable TypeScript sources |
| `dist/` | Generated static site. Deploy this folder's contents |
| `dist/build/` | Generated browser scripts and service worker, ignored in source control |
| `scripts/prepare-site.py` | Explicit list of root site pages and runtime directories copied into `dist/` |
| `src/js/items/objects/` | One TypeScript definition file per design object type, compiled under `dist/build/js/items/objects/` |
| `src/js/items/` | Catalog registration, item classification, Equipment rules, replacement choices, and Workspace Designer mappings. Artwork remains under `js/items/images/` |
| `src/js/util/` | Shared helpers |
| `src/sw.ts`, `sw.js` | Cache-first service worker source and root entry point. Why the version rule below matters |
| `notes/` | Detailed references, one topic per file |
| `scripts/` | Build and deployment helpers. These are not copied into `dist/` |
| `CLAUDE.md` | The full developer reference, 4,500 lines (see below) |

## Where the detail is

`CLAUDE.md` is the full reference: data model, every feature's rules and the
traps found the hard way. Claude has it loaded already. Other tools should
search it for the feature being changed and read that section before editing.
It is being moved into `notes/` a section at a time; until then both places
count.

| Working on | Read first |
|------------|-----------|
| Domain terminology | `CONTEXT.md` |
| Architecture, module locations, persistence, refactor direction | `notes/MODULE_MAP.md`, `notes/TECH_NOTES.md` |
| Adding or retiring a design object | `js/items/README.md`, then `notes/MODULE_MAP.md`. See `notes/ITEM_KEY_MAP.md` for assigned URL keys. |
| Anything Konva | `notes/TECH_NOTES_KONVA.md`, then `notes/KONVA.md` |
| Shareable links (`?x=`) | `notes/URL_ENCODING.md`, then `notes/MODULE_MAP.md` |
| Workspace Designer import and export | `notes/WORKSPACE_DESIGNER.md`, then `notes/MODULE_MAP.md` |
| Custom Item record format, library rules, and menu rendering | Custom Item sections in `CLAUDE.md`, then `notes/MODULE_MAP.md` |
| Flat `roomObj.items` classification and reconciliation | `CLAUDE.md` flat item section, then `notes/MODULE_MAP.md` |
| VRC layer data rules and canvas layer behavior | VRC Layer System in `CLAUDE.md`, then `notes/MODULE_MAP.md` |
| Custom Window Wall geometry and Workspace Designer round-trip | Custom Window Wall in `CLAUDE.md`, `notes/WORKSPACE_DESIGNER.md`, then `notes/MODULE_MAP.md` |
| RoomOS xConfiguration import and export | `notes/XCONFIG.md` |
| CAD DXF export | `notes/DXF_EXPORT.md` |
| Room Parts, multi room floor plans | `notes/MULTI_ROOM_FLOOR_PLAN.md` |
| Page layout, keyboard shortcuts | `notes/UI_LAYOUT.md`, `notes/KEYBOARD_SHORTCUTS.md` |
| Templates | `notes/TEMPLATES.md` |
| Color picker | `notes/COLOR_PICKER.md` |
| Vendored libraries, service worker cache | `notes/DEPENDENCIES_AND_ISSUES.md` |
| Converting a floor plan image or PDF | `notes/FLOORPLAN_TO_VRC.md` |
| Branches and the review commands | `notes/GIT_WORKFLOW.md` |

The table is a starting point, not a full list. Search `notes/` by feature
name or function name. Extend an existing note before starting a new one, and
when a note is added, renamed or moved, update this table.

When moving application logic into a module, update `notes/MODULE_MAP.md`,
the relevant feature note, and the matching `CLAUDE.md` references in the same
change. Keep script load order and service worker precache entries aligned.

**Live code wins.** Where a doc and the code disagree, the code is right and
the doc gets fixed. Read the current version from `js/version.js`, never from
a doc.

## Rules that are easy to break

- **`roomObj.items` is a flat array.** A definition's `type` describes the
  object and drives Equipment placement. Its `parentGroup` drives editor and
  export behavior. Its render order controls canvas stacking. Old files
  with the bucketed shape are migrated on load and must keep loading.
- **Shared optional `data_*` settings belong in `src/js/items/itemNodeData.ts`.**
  Check the renderer for shape-specific defaults and the clipboard for
  fields that need ID remapping. See "Critical Data Flow" in `CLAUDE.md`.
- **`data_*` values are plain JS properties on the Konva node**, not Konva
  attributes. Never `setAttr` them.
- **VRC layers are not Konva layers.** `roomObj.layers` is the user's grouping;
  Konva layers are rendering.
- **The certified display catalogue is append only.** Saved links reference
  entries by index.
- **Saved rooms and shareable links must keep loading.** URL codes and stored
  values never change meaning; add new ones instead.
- **The Workspace Designer is meters only.** VRC x is WD x, VRC y is WD z, VRC
  height (`data_zPosition`) is WD y, and a WD rotation is the VRC angle in
  radians with its sign flipped.

## Every change

1. **Bump `BUILD_VERSION`** in `js/version.js` to the current UTC time,
   `YYYYMMDD-HHMM` (`date -u +%Y%m%d-%H%M`). The service worker serves from its
   cache until that string changes, so a missed bump means nobody sees the
   change. A timestamp means two people never pick the same value.
2. **Keep the static build scope current.** `scripts/prepare-site.py` lists
   root HTML pages and files in `ROOT_FILES`, plus runtime directories in
   `ROOT_DIRS`. When adding, moving, or removing a host-served file outside
   those copied directories, update the lists. When a new runtime directory is
   added or retired, update `ROOT_DIRS`. Keep local asset references,
   `src/sw.ts` precache entries, and the build notes aligned. The build checks
   that every root HTML page is listed, and fails if the list is stale. Edit
   source files, never the generated `dist/` copy.
3. **Comments to a minimum.** Only for intent the code cannot show: a trade
   off, a workaround, a trap. Never narrate the code or the edit. Reasoning
   belongs in the docs.
4. **No em dashes or hyphens to break up sentences**, in user facing strings,
   comments or docs. Use a full stop or a comma.
5. **Check it in the browser**, with the service worker and its caches
   cleared, not only by reading the code.

### Local browser server

Use port `5180` for the local static server. Before starting one, check whether
the Video Room Calculator is already being served there and reuse that server
across threads. Do not start another server on a different port just because
another thread has started one. If the port is occupied by something else,
report the conflict instead of stopping it or choosing another port.

From the repository root, check and start the server with:

```bash
lsof -nP -iTCP:5180 -sTCP:LISTEN
python3 -m http.server 5180
```

Only run the second command when no VRC server is already active. Open
`http://localhost:5180/dist/RoomCalculator.html` for browser checks.

## Git

**An AI tool may stage and commit. It may not publish.**

- Commit each finished change once it has been checked. A failed check means
  no commit, and so does being told not to change anything.
- Stage only the files you changed, by name. Never `git add -A` or `git add .`.
  If a file you changed also holds somebody else's unrelated edits, ask first.
- Say what was committed in the reply, with the short hash.
- Commit messages: a short summary line, a body only when it helps. **No AI
  co author trailer**, whatever a tool's own default says.
- `main` is the maintainer's working branch. A contributor works on a branch
  of their own, named `<tool>/<username>/<topic>` (for example
  `codex/bomcgoni/floorplan-import`), and the maintainer merges it.
- Never push, pull, merge, rebase, reset, amend a pushed commit, switch
  branches, stash, or create or delete a branch or tag without being asked.
  Flag the risk first on anything destructive.

Review happens before a push, not before a commit. A local commit is undone
with `git reset --soft HEAD~1`.

## Public repository

Everything here is public the moment it is pushed.

- No secrets, no server or hosting details, no personal file paths.
- **Personal preferences stay out of the repo**: a preferred model, a
  reasoning level, a branch name, a working style. They go in your own
  `~/.codex/AGENTS.md` or `~/.claude/CLAUDE.md`, which each tool also reads.
- Code belongs in code files, not in these docs, unless the docs need it to
  make sense.

## Skills

A shared workflow lives once, in `notes/`. Each tool gets a thin wrapper in its
own skills folder (`.claude/skills/`, `.agents/skills/`) that names it and
points to the note. Change the note, not the wrappers.
