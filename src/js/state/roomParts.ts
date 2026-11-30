/* Room Part mode, active room state and floor plan membership. */

type RoomPartWallName = keyof CanvasSyncRoomState['roomSurfaces'];
type RoomPartToleranceKey = keyof typeof ROOM_PART_TOLERANCE_DEFAULTS;

const ROOM_PART_WALL_NAMES: RoomPartWallName[] = ['leftwall', 'videowall', 'rightwall', 'backwall'];

/* True when the design is a multi-room floor plan: sticky flag OR any Room Part on the canvas (flag doesn't ride the shareable URL, so presence is the fallback). */
function isMultiRoomFloorPlanMode() {
    return !!roomObj.multiRoomFloorPlanMode || roomObjHasRoomPart();
}

function roomObjHasRoomPart() {
    return Array.isArray(roomObj.items) && roomObj.items.some(it => it?.data_deviceid && isRoomPart(it.data_deviceid));
}

/* Called after a Room Part insert; on the design's FIRST part, set the sticky flag and tell the user what just changed. */
function enterRoomFloorPlanModeOnFirstRoomPart() {
    const isFirstPart = roomObj.items.filter(it => it?.data_deviceid && isRoomPart(it.data_deviceid)).length === 1;
    if (roomObj.multiRoomFloorPlanMode && !isFirstPart) return;
    const showAlert = !roomObj.multiRoomFloorPlanMode && isFirstPart;
    roomObj.multiRoomFloorPlanMode = true;
    applyMultiRoomModeUi();
    if (showAlert) {
        alertDialog('Room Floor Plan Mode',
            'Adding a Room Part turns this design into a multi-room floor plan.<br><br>'
            + '<b>Double-click</b> a Room Part to zoom into the room and design it.<br><br>'
            + 'Use the <b>back arrow</b> above the canvas to return to the full floor plan.');
    }
}

/* True when in the floor-plan overview sub-mode (flag on, not zoomed into a room). */
function isMultiRoomOverviewMode() {
    return isMultiRoomFloorPlanMode() && !isActiveRoomPart;
}

/* True when in the per-room sub-mode (flag on, zoomed into a roomPart). */
function isRoomSubMode() {
    return isMultiRoomFloorPlanMode() && isActiveRoomPart;
}

/* True when zoomed into a rectangular boxRoomPart. Wall behavior keys off the ZOOM state, not the multiRoom flag — the flag doesn't ride the shareable URL, and a Room Part's walls must stay per-room regardless. */
function isZoomedIntoBoxRoomPart() {
    return isActiveRoomPart && !!activeRoomPartItem && activeRoomPartItem.data_deviceid === 'boxRoomPart';
}

/* Zoomed into a boxRoomPart whose rotation survived normalization (odd angle) — the native bbox default walls can't represent it, so walls draw/export rotated instead. */
function isActiveRoomPartRotated() {
    return isZoomedIntoBoxRoomPart() && Math.abs(Number(activeRoomPartItem?.rotation) || 0) >= 0.5;
}

/* Default Walls editing target: zoomed into a rectangular boxRoomPart edits per-room attrs; otherwise global roomObj. */
function activeDefaultWallsSurfaces(): CanvasSyncRoomState['roomSurfaces'] {
    if (isZoomedIntoBoxRoomPart() && activeRoomPartItem?.data_roomSurfaces) {
        return activeRoomPartItem.data_roomSurfaces as CanvasSyncRoomState['roomSurfaces'];
    }
    return currentCanvasRoomState().roomSurfaces;
}

function activeDefaultWallsWorkspace(): Partial<CanvasRoomWorkspaceState> {
    if (isZoomedIntoBoxRoomPart() && activeRoomPartItem?.data_workspace) {
        return activeRoomPartItem.data_workspace as Partial<CanvasRoomWorkspaceState>;
    }
    return currentCanvasRoomState().workspace;
}

/* Effective software experience: the zoomed room's data_software when set (either part type), else the design-level default roomObj.software. */
function activeSoftware() {
    if (isActiveRoomPart && typeof activeRoomPartItem?.data_software === 'string' && activeRoomPartItem.data_software) {
        return activeRoomPartItem.data_software;
    }
    return typeof roomObj.software === 'string' ? roomObj.software : undefined;
}

/* Effective room height: the zoomed room's data_roomHeight when set (either part type), else the floor's roomObj.room.roomHeight. */
function activeRoomHeight(): LooseMeasurement {
    const partHeight = activeRoomPartItem?.data_roomHeight;
    if (isActiveRoomPart && (typeof partHeight === 'number' || typeof partHeight === 'string') && partHeight) {
        return partHeight;
    }
    return roomObj.room.roomHeight;
}

/* Settings-tab toggle for the sticky multiRoomFloorPlanMode flag; both directions are confirm-guarded and cancel reverts the checkbox. */
function toggleMultiRoomFloorPlanMode(event?: Event) {
    let checkbox = document.querySelector<HTMLInputElement>('#multiRoomFloorPlanModeCheckBox');
    if (!checkbox) return;

    if (checkbox.checked) {
        /* Checkbox just checked — confirm before turning the mode on. */
        vrcConfirm(
            'Enter Multi-Room Floor Plan Mode?',
            'Room Parts let you lay out several rooms on one floor plan and zoom into each room to design it. '
            + 'Turning this on switches the design into Multi-Room Floor Plan Mode.',
            'Enter',
            function () {
                roomObj.multiRoomFloorPlanMode = true;
                applyMultiRoomModeUi();
                setTimeout(() => { canvasToJson() }, 100);
            },
            function () {
                /* Cancelled — restore the toggle to its off state. */
                checkbox.checked = false;
            }
        );
        return;
    }

    /* Checkbox was just unchecked — confirm before turning the mode off. */
    vrcConfirm(
        'Turn off Multi-Room Floor Plan Mode?',
        'This returns the design to a single room. Your Room Parts and their contents stay on the canvas, '
        + 'but you will no longer be able to zoom into individual rooms.',
        'Turn Off',
        function () {
            if (isActiveRoomPart) {
                showEntireFloor();
            }
            roomObj.multiRoomFloorPlanMode = false;
            applyMultiRoomModeUi();
            setTimeout(() => { canvasToJson() }, 100);
        },
        function () {
            /* Cancelled — restore the toggle to its on state. */
            checkbox.checked = true;
        }
    );
}

/* Keep the Settings-tab toggle in sync with the per-design flag; called when the Settings subtab opens. */
function syncMultiRoomFloorPlanModeToggle() {
    let checkbox = document.querySelector<HTMLInputElement>('#multiRoomFloorPlanModeCheckBox');
    if (checkbox) checkbox.checked = isMultiRoomFloorPlanMode();
}

/* Single source of truth for mode-dependent UI gating; called from drawRoom() and every mode transition. */
function applyMultiRoomModeUi() {
    /* No Room Parts left means this is a plain single room again, so drop the sticky flag before anything below
     * reads it and the whole pass reverts together: Floor to Room, Floor Setup to Room Setup, coverage buttons
     * live, menus rebuilt. Doing it here rather than at each delete site is what covers every route an item can
     * leave by (Delete, cut, ungroup-and-delete, undo/redo, an import that lands on a design with none). */
    if (roomObj.multiRoomFloorPlanMode && !roomObjHasRoomPart()) {
        roomObj.multiRoomFloorPlanMode = false;
        syncMultiRoomFloorPlanModeToggle();
    }

    const overview = isMultiRoomOverviewMode();
    const polyRoomActive = isRoomSubMode() && activeRoomPartItem && activeRoomPartItem.data_deviceid === 'polyRoom';
    const dwMessageOnly = polyRoomActive; /* Default Walls panel is read-only message only for irregular rooms; the overview edits the FLOOR's outside walls (activeDefaultWalls* fall back to the globals there). */

    /* Coverage-shading buttons read as disabled in the MultiRoom overview (per-room concerns) but stay clickable, so a
     * press can say where the overlays live. aria-disabled rather than disabled: the latter drops the button out of the
     * tab order and swallows the click, which is the one thing this needs to keep. */
    ['btnCamShadeToggle', 'btnMicShadeToggle', 'btnDisplayDistance', 'btnSpeakerShadeToggle'].forEach(function (id) {
        const el = document.getElementById(id);
        if (!el) return;
        if (overview) el.setAttribute('aria-disabled', 'true');
        else el.removeAttribute('aria-disabled');
        el.classList.toggle('coverageBtnDisabledMultiRoom', overview);
        /* Hover tooltip explains WHY the button is greyed instead of naming the coverage. */
        const tip = el.parentElement ? el.parentElement.querySelector<HTMLElement>('.tooltiptextTitle') : null;
        if (tip) {
            if (!tip.dataset.defaultHtml) tip.dataset.defaultHtml = tip.innerHTML;
            tip.innerHTML = overview ? 'Not available in Multi-Room Floor Plan mode' : tip.dataset.defaultHtml;
        }
    });

    /* Overview edits the design-level default each room inherits; zoomed in it's per-room. */
    const swLabel = document.getElementById('softwareExperienceLabel');
    if (swLabel) swLabel.textContent = overview ? 'Default Software Experience:' : 'Software Experience:';

    const inRoom = isRoomSubMode();

    /* Room bg-image sub-tab: inside a room hide every setting except Opacity and point the user back to the overview. */
    document.querySelectorAll<HTMLElement>('.bgFloorOnlySetting').forEach(function (el) {
        el.style.display = inRoom ? 'none' : '';
    });
    const bgRoomMsg = document.getElementById('bgImageRoomModeMsg');
    if (bgRoomMsg) bgRoomMsg.style.display = inRoom ? '' : 'none';

    /* Room-tab "Remove Default Walls" applies to the floor's outside walls, so it shows in overview; zoomed in it's hidden (per-room walls live in the Default Walls subtab). */
    const rdwRow = document.getElementById('removeDefaultWallsRow');
    if (rdwRow) rdwRow.style.display = (dwMessageOnly || inRoom) ? 'none' : '';
    const rdwRow2 = document.getElementById('removeDefaultWallsRow2');
    if (rdwRow2) rdwRow2.style.display = dwMessageOnly ? 'none' : '';

    /* Floor vs Room label swaps: the tab reads "Floor" for the whole floor-plan mode; the name label is "Room name:" only when zoomed into a room. */
    const tab = document.getElementById('defaultOpenTab');
    if (tab) tab.textContent = isMultiRoomFloorPlanMode() ? 'Floor' : 'Room';
    const roomSetupTab = document.getElementById('subTabRoomSetup');
    if (roomSetupTab) roomSetupTab.textContent = overview ? 'Floor Setup' : 'Room Setup';
    const roomNameLabel = document.getElementById('roomNameLabel');
    if (roomNameLabel) roomNameLabel.textContent = overview ? 'Floor name:' : 'Room name:';
    const rotateLabel = document.getElementById('rotateRoomLabel');
    if (rotateLabel) rotateLabel.textContent = overview ? 'Rotate Floor:' : 'Rotate Room:';

    /* Zoomed into a room: rotate + Version/Author are floor-level concerns (hidden); per-room notes shown instead. */
    const rotateRow = document.getElementById('rotateRoomRow');
    if (rotateRow) rotateRow.style.display = inRoom ? 'none' : '';
    const vaRow = document.getElementById('versionAuthorRow');
    if (vaRow) vaRow.style.display = inRoom ? 'none' : '';
    const notesRow = document.getElementById('roomNotesRow');
    if (notesRow) notesRow.style.display = inRoom ? '' : 'none';

    /* Zoomed in, the floor Update button (locked dims) is replaced by "Update Room" for the per-room fields (name/software/notes). */
    const floorUpdateBtn = document.getElementById('updateButtonId');
    if (floorUpdateBtn) floorUpdateBtn.style.display = inRoom ? 'none' : '';
    const roomUpdateBtn = document.getElementById('btnUpdateRoomPartFields');
    if (roomUpdateBtn) roomUpdateBtn.style.display = inRoom ? '' : 'none';

    /* Zoomed in, Unit/Width/Length are locked to the floor; pointer-events off the disabled inputs so the wrapper's click guard can explain why. Height stays editable (per-room, inherits the floor default). */
    ['drpMetersFeet', 'roomWidth', 'roomLength'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.style.pointerEvents = inRoom ? 'none' : '';
    });

    /* Default Walls subtab is message-only in overview and for polyRoom; editable for rectangular rooms and normal mode. */
    const dwMsg = document.getElementById('defaultWallsMultiRoomMsg');
    if (dwMsg) {
        dwMsg.style.display = dwMessageOnly ? '' : 'none';
        if (dwMessageOnly) {
            dwMsg.textContent = 'Not available for irregular rooms. Select a rectangular room.';
        }
    }
    const dwSettings = document.getElementById('defaultWallSettings');
    if (dwSettings) {
        if (dwMessageOnly) {
            dwSettings.style.display = 'none';
        } else {
            dwSettings.style.display =
                (activeDefaultWallsWorkspace().removeDefaultWalls === false) ? '' : 'none';
        }
    }

    /* Rebuild the insert menus only when the overview state flips, so the tile set reflects the mode. */
    if (_lastMultiRoomOverviewMenuState !== overview) {
        _lastMultiRoomOverviewMenuState = overview;
        if (typeof createEquipmentMenu === 'function') createEquipmentMenu();
    }

    const mrfpmDiv = document.getElementById('multiRoomFloorPlanModeDiv');
    if (mrfpmDiv) mrfpmDiv.style.display = 'none';
}

/* Status badge beside #controlButtons: active mode or hidden/locked layer counts. */
function updateModeStatusBadge() {
    const el = document.getElementById('modeStatusBadge');
    if (!el) return;
    let html = '';
    /* isMode: blue for active tool; yellow for layer hide/lock counts. */
    let isMode = true;
    if (isWallBuilderOn || isWallWriterOn2) {
        html = 'Wall Builder';
    } else if (isPolyBuilderOn) {
        html = polyBuilderMode === 'customPathEditor' ? 'Path Editor' : 'Irregular Room';
    } else if (movingBackgroundImage) {
        html = 'Move Floor Plan';
    } else if (isMeasuringToolOn) {
        html = 'Measuring Tool';
    } else if (isSelectingTwoPointsOn) {
        html = 'Select 2 Points';
    } else if (roomObj && Array.isArray(roomObj.layers)) {
        const hidden = roomObj.layers.filter(l => !l.visible).length;
        const locked = roomObj.layers.filter(l => l.locked).length;
        if (hidden || locked) {
            const parts = ['Layer:'];
            if (hidden) parts.push(`<i class="icon icon-hide-bold"></i> ${hidden}`);
            if (locked) parts.push(`<i class="icon icon-secure-lock-bold"></i> ${locked}`);
            html = parts.join(' ');
            isMode = false;
        } else {
            isMode = false;
        }
    } else {
        isMode = false;
    }
    el.innerHTML = html;
    el.classList.toggle('mode-status-badge--mode', !!html && isMode);
    /* visibility (not display) keeps the badge slot reserved so toolbar buttons don't jump. */
    el.style.visibility = html ? 'visible' : 'hidden';
    if (html) fitBadgeTextSize(el);
}

/* Shrink badge font until content fits 120px frame (floor 9px). */
function fitBadgeTextSize(el: HTMLElement | null) {
    if (!el) return;
    el.style.fontSize = '';
    let size = parseFloat(getComputedStyle(el).fontSize) || 13;
    const minSize = 9;
    let guard = 30;
    while (el.scrollWidth > el.clientWidth && size > minSize && guard-- > 0) {
        size -= 0.5;
        el.style.fontSize = size + 'px';
    }
}

/* Zoom uses the axis-aligned bbox, so a boxRoomPart rotated a multiple of 90 is rebaked to rotation 0 (bbox UL, w/h swap) with its wall settings shifted one side per clockwise quarter turn. Returns true when the item changed; caller must full-redraw. Odd angles are left alone (zoomed-in walls draw rotated instead). */
function normalizeRoomPartRotation(item: PlacedItemRecord | null | undefined) {
    if (!item || item.data_deviceid !== 'boxRoomPart') return false;

    const rot = (((Number(item.rotation) || 0) % 360) + 360) % 360;
    if (rot < 0.5 || rot > 359.5) {
        if (item.rotation !== 0) item.rotation = 0;
        return false;
    }
    if (Math.abs(rot - Math.round(rot / 90) * 90) > 0.5) return false;

    const quarter = Math.round(rot / 90) % 4;
    const corners = findFourCorners(item);
    const minX = Math.min(corners[0].x, corners[1].x, corners[2].x, corners[3].x);
    const minY = Math.min(corners[0].y, corners[1].y, corners[2].y, corners[3].y);

    if (quarter === 1 || quarter === 3) {
        const w = item.width;
        item.width = item.height;
        item.height = w;
    }
    item.x = minX;
    item.y = minY;
    item.rotation = 0;

    if (item.data_roomSurfaces) {
        const cycle: RoomPartWallName[] = ['videowall', 'rightwall', 'backwall', 'leftwall']; /* clockwise from the top side */
        const surfaces = item.data_roomSurfaces as CanvasSyncRoomState['roomSurfaces'];
        const remapped = structuredClone(surfaces);
        cycle.forEach((side, i) => {
            remapped[cycle[(i + quarter) % 4]] = surfaces[side];
        });
        item.data_roomSurfaces = remapped;
    }
    return true;
}

/* Every boxRoomPart owns walls: seed missing per-room wall attrs (standard walls, on) on the item AND its Konva node, so URL/WD-import/legacy rooms behave like fresh inserts. */
function ensureRoomPartWallDefaults() {
    (roomObj.items || []).forEach(item => {
        if (item.data_deviceid !== 'boxRoomPart') return;

        item.data_roomSurfaces = normalizeRoomPartSurfaces(item.data_roomSurfaces);
        if (!item.data_workspace) item.data_workspace = { removeDefaultWalls: false };

        /* Node mirror matters: updateRoomObjFromTrNode's delete-on-absent branch would wipe an item-only backfill on the next drag. */
        const node = stage.findOne('#' + item.id);
        if (node) {
            node.data_roomSurfaces = normalizeRoomPartSurfaces(node.data_roomSurfaces || item.data_roomSurfaces);
            if (!node.data_workspace) node.data_workspace = structuredClone(item.data_workspace);
        }
    });
}

/* Guarantee all four wall keys (leftwall/videowall/rightwall/backwall) each with a
 * `type`, merging any partial surfaces (e.g. a hand-edited or imported file that only
 * specified the walls it changed) over the defaults. Downstream readers assume every
 * wall is present — a missing key crashes updateDefaultWallsMenu / WD export. */
function normalizeRoomPartSurfaces(surfaces: unknown) {
    const out: CanvasSyncRoomState['roomSurfaces'] = structuredClone(defaultRoomSurfaces);
    if (isUploadedJsonRecord(surfaces)) {
        ROOM_PART_WALL_NAMES.forEach(wall => {
            const override = surfaces[wall];
            if (isUploadedJsonRecord(override)) out[wall] = { ...out[wall], ...override };
        });
    }
    return out;
}

function showEntireFloor(dontSaveUndo = false) {
    blurRoom();

    disableRoomSettings(false);
    requiredRuntimeElement('btnBackToFloorPlan').style.display = 'none';
    zoomInOut('reset');
    activeRoomLength = Number(roomObj.room.roomLength);
    activeRoomWidth = Number(roomObj.room.roomWidth);
    activeRoomX = 0;
    activeRoomY = 0;
    isActiveRoomPart = false;
    roomPartZoomUndoBaselineEntry = null;

    let activeRoomNode = activeRoomPartItem && stage.findOne('#' + activeRoomPartItem.id);

    activeRoomPartItem = null;

    if (activeRoomNode) {

        activeRoomNode.fill('#ADD8E655');
        activeRoomNode.listening(true);
        activeRoomNode.draggable(true);
    }

    drawRoom(true, false, dontSaveUndo);

    /* Back at the floor plan the zoom-undo affordance is gone — re-sync the button. */
    enableBtnUndoRedo();
}

function zoomRoomPart(roomPart: KonvaDrawNode) {
    blurRoom();
    zoomInOut('reset');

    let id = roomPart.id();

    activeRoomPartItem = roomObjItemsMap.get(id);

    /* boxRoomPart: backfill per-room attrs for older designs before drawing. normalize
     * fills any missing wall keys (partial surfaces from a hand-edited / imported file
     * would otherwise crash the walls menu + WD export reading .type / .door). */
    if (activeRoomPartItem && roomPart.data_deviceid === 'boxRoomPart') {
        activeRoomPartItem.data_roomSurfaces = normalizeRoomPartSurfaces(activeRoomPartItem.data_roomSurfaces);
        if (!activeRoomPartItem.data_workspace) {
            activeRoomPartItem.data_workspace = { removeDefaultWalls: false };
        }
        /* 90-multiple rotations are rebaked here so the bbox below and the native default walls line up; the drawRoom(true) full redraw rebuilds the node. */
        normalizeRoomPartRotation(activeRoomPartItem);
    }

    const boundingBox = getBoundingBoxInUnit(roomPart);
    if (!boundingBox) {
        activeRoomPartItem = null;
        return;
    }

    disableRoomSettings(true);
    requiredRuntimeElement('btnBackToFloorPlan').style.display = '';

    activeRoomLength = boundingBox.height;
    activeRoomWidth = boundingBox.width;
    activeRoomX = boundingBox.x;
    activeRoomY = boundingBox.y;
    if ('corners' in boundingBox) {
        activeRoomAbsPoints = boundingBox.corners;
    }


    isActiveRoomPart = true;
    tr.nodes([]);

    /* Remember the undo top at entry so undo can auto-unzoom once every in-room edit is reversed. */
    roomPartZoomUndoBaselineEntry = undoArray.length ? undoArray[undoArray.length - 1] : null;

    drawRoom(true, true, true, true);

    /* Surface the Room details tab on entry so name/size/height/software are immediately editable. */
    const roomDetailsTab = document.getElementById('defaultOpenTab');
    if (roomDetailsTab) roomDetailsTab.click();

    /* Undo now means "back to floor plan" until the first in-room edit — reflect that on the button. */
    enableBtnUndoRedo();
}

function loadRoomPartTolerance() {
    roomPartTolerance = Object.assign({}, ROOM_PART_TOLERANCE_DEFAULTS);
    let stored: unknown;
    try {
        stored = JSON.parse(localStorage.getItem(ROOM_PART_TOLERANCE_KEY) || 'null');
    } catch (e) {
        stored = null;
    }
    if (!isUploadedJsonRecord(stored)) return;
    (Object.keys(ROOM_PART_TOLERANCE_DEFAULTS) as RoomPartToleranceKey[]).forEach(key => {
        const n = Number(stored[key]);
        if (Number.isFinite(n) && Math.abs(n) <= ROOM_PART_TOLERANCE_LIMIT) roomPartTolerance[key] = n;
    });
}

function saveRoomPartTolerance() {
    setItemForLocalStorage(ROOM_PART_TOLERANCE_KEY, JSON.stringify(roomPartTolerance));
}

function resetRoomPartTolerance() {
    roomPartTolerance = Object.assign({}, ROOM_PART_TOLERANCE_DEFAULTS);
    try {
        localStorage.removeItem(ROOM_PART_TOLERANCE_KEY);
    } catch (e) { /* private mode */ }
}

function roomPartToleranceM(key: RoomPartToleranceKey) {
    const n = Number(roomPartTolerance[key]);
    return Number.isFinite(n) ? n : ROOM_PART_TOLERANCE_DEFAULTS[key];
}

function roomPartToleranceUnits(key: RoomPartToleranceKey) {
    return roomPartToleranceM(key) * (roomObj.unit === 'feet' ? 3.28084 : 1);
}

/* The sidebar's tooltips are bound once at load by tooltip2Hover(), which cannot see a panel built
 * later, so each icon here gets the same pair of listeners and the same 1 second delay. Hiding rides
 * the shared closeTooltipTitleText2(), which queries every .tooltiptext on the page. */
function roomPartToleranceHelpIcon(help: string) {
    const host = document.createElement('span');
    host.className = 'tooltip menuToleranceHelp';

    const icon = document.createElement('i');
    icon.className = 'icon icon-info-circle-bold';
    host.appendChild(icon);

    const tip = document.createElement('span');
    tip.className = 'tooltiptext menuToleranceTip';
    tip.textContent = help;
    host.appendChild(tip);

    host.addEventListener('pointerenter', () => {
        toolTipTextTimeout2 = setTimeout(() => {
            tip.style.visibility = 'visible';
            tip.style.opacity = '1';
        }, 1000);
    });
    host.addEventListener('pointerleave', closeTooltipTitleText2);

    return host;
}

function toggleRoomPartToleranceMenu(event?: Event) {
    if (event) event.stopPropagation();
    if (document.getElementById(ROOM_PART_TOLERANCE_MENU_ID)) {
        closeRoomPartToleranceMenu();
        return;
    }
    createRoomPartToleranceMenu();
}

/* Deliberately NOT closed by an outside click: tuning a tolerance means clicking into a Room Part on
 * the canvas and watching what changes, and a panel that vanished on the first of those clicks would
 * have to be reopened for every comparison. Close, ✕ and the Settings button are the ways out. */
function closeRoomPartToleranceMenu() {
    const menu = document.getElementById(ROOM_PART_TOLERANCE_MENU_ID);
    if (menu) menu.remove();
}

function createRoomPartToleranceMenu() {
    const button = document.getElementById('btnRoomPartTolerance');
    if (!button) return;

    const abbr = roomObj.unit === 'feet' ? 'ft' : 'm';

    const menu = document.createElement('div');
    menu.id = ROOM_PART_TOLERANCE_MENU_ID;
    menu.classList.add('menuReach', 'menuTolerance');

    /* The WHOLE head is the drag handle (dragElement binds to <menuId>-dragger), so the title and the
     * empty space either side of it drag too. The gripper icon stays purely as the visual cue. */
    const head = document.createElement('div');
    head.className = 'menuToleranceHead';
    head.id = menu.id + '-dragger';

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'menuToleranceClose';
    close.setAttribute('aria-label', 'Close');
    close.title = 'Close';
    close.textContent = '✕';
    close.addEventListener('click', () => {
        commitRoomPartToleranceMenu(false);
        closeRoomPartToleranceMenu();
    });
    /* Keep the press off the head, or pressing Close and moving would drag the panel instead. */
    close.addEventListener('mousedown', e => e.stopPropagation());
    close.addEventListener('touchstart', e => e.stopPropagation());
    head.appendChild(close);

    const title = document.createElement('div');
    title.className = 'menuToleranceTitle';
    title.textContent = 'Room Part wall tolerance';
    head.appendChild(title);

    const dragger = document.createElement('i');
    dragger.classList.add('icon', 'icon-dragger-vertical-bold', 'menuToleranceGrip');
    head.appendChild(dragger);

    menu.appendChild(head);

    /* The two outlines are what every field below is measured against, so they are named once here
     * rather than four times in the help bubbles. */
    const notice = document.createElement('div');
    notice.className = 'menuToleranceNotice';
    const noticeLead = document.createElement('b');
    noticeLead.textContent = 'These values are for testing.';
    notice.appendChild(noticeLead);
    notice.appendChild(document.createTextNode(' They decide which objects a Room Part sends to the Workspace Designer, and how much of a long wall it keeps. The Room Canvas draws a Room Part as two outlines, the '));
    const noticeInside = document.createElement('b');
    noticeInside.textContent = 'inside wall face';
    notice.appendChild(noticeInside);
    notice.appendChild(document.createTextNode(' and the '));
    const noticeOutside = document.createElement('b');
    noticeOutside.textContent = 'outside wall face';
    notice.appendChild(noticeOutside);
    notice.appendChild(document.createTextNode(', 0.10 m / 0.328 ft apart, which is the thickness of a wall. Everything below is measured from the inside wall face. Saved in this browser only, never in the room file or a shared link.'));
    menu.appendChild(notice);

    ROOM_PART_TOLERANCE_FIELDS.forEach(field => {
        const row = document.createElement('div');
        row.className = 'menuToleranceRow';

        const label = document.createElement('label');
        label.innerHTML = field.label;
        label.setAttribute('for', 'tol-' + field.key);
        label.appendChild(roomPartToleranceHelpIcon(field.help));
        row.appendChild(label);

        const wrap = document.createElement('div');
        wrap.className = 'menuToleranceInputWrap';

        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'decimal';
        input.id = 'tol-' + field.key;
        input.className = 'menuToleranceInput';
        input.dataset.tolKey = field.key;
        input.value = roomPartToleranceDisplay(field.key);
        input.addEventListener('blur', () => commitRoomPartToleranceMenu(true));
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
        });
        wrap.appendChild(input);

        const unit = document.createElement('span');
        unit.className = 'menuToleranceUnit';
        unit.textContent = abbr;
        wrap.appendChild(unit);

        row.appendChild(wrap);
        menu.appendChild(row);
    });

    const buttons = document.createElement('div');
    buttons.className = 'menuToleranceButtons';

    const update = document.createElement('button');
    update.type = 'button';
    update.className = 'button dropDownBtnWhite';
    update.textContent = 'Update';
    update.addEventListener('click', () => commitRoomPartToleranceMenu(true));
    buttons.appendChild(update);

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'button dropDownBtnWhite';
    reset.textContent = 'Reset';
    reset.addEventListener('click', () => {
        resetRoomPartTolerance();
        refreshRoomPartToleranceMenu();
        applyRoomPartToleranceChange();
    });
    buttons.appendChild(reset);

    /* Grouped apart from Update / Reset by a margin, since it dismisses rather than acting on a value. */
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'button dropDownBtnWhite menuToleranceCloseBtn';
    closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', () => {
        commitRoomPartToleranceMenu(false);
        closeRoomPartToleranceMenu();
    });
    buttons.appendChild(closeBtn);

    menu.appendChild(buttons);
    document.body.appendChild(menu);
    positionRoomPartToleranceMenu(menu, button);
    dragElement(menu);
}

/* The button sits at the bottom of a scrolling Settings tab, so anchoring the panel under it put most
 * of it below the fold with no way to reach the fields. Measure once it is in the DOM, flip above the
 * button when it will not fit below, then clamp to the viewport either way. */
function positionRoomPartToleranceMenu(menu: HTMLElement, button: HTMLElement) {
    const gap = 8;
    const rect = button.getBoundingClientRect();
    const h = menu.offsetHeight;
    const w = menu.offsetWidth;

    let top = rect.bottom;
    if (top + h > window.innerHeight - gap) top = rect.top - h;
    top = Math.max(gap, Math.min(top, Math.max(gap, window.innerHeight - h - gap)));

    const left = Math.max(gap, Math.min(rect.left, window.innerWidth - w - gap));

    menu.style.top = (top + window.scrollY) + 'px';
    menu.style.left = (left + window.scrollX) + 'px';
}

/* Stored meters -> the room's current unit, at the 3 decimals the boxes are edited in. */
function roomPartToleranceDisplay(key: RoomPartToleranceKey) {
    return roomPartToleranceUnits(key).toFixed(3);
}

function refreshRoomPartToleranceMenu() {
    const menu = document.getElementById(ROOM_PART_TOLERANCE_MENU_ID);
    if (!menu) return;

    const abbr = roomObj.unit === 'feet' ? 'ft' : 'm';
    menu.querySelectorAll('.menuToleranceUnit').forEach(span => { span.textContent = abbr; });

    ROOM_PART_TOLERANCE_FIELDS.forEach(field => {
        const input = document.querySelector<HTMLInputElement>('#tol-' + field.key);
        if (input) input.value = roomPartToleranceDisplay(field.key);
    });
}

/* Reads every box back rather than only the one that changed, so the Update button and a blur are the
 * same code path. An unreadable or out-of-range box keeps its stored value and is rewritten on screen. */
function commitRoomPartToleranceMenu(redraw: boolean) {
    if (!document.getElementById(ROOM_PART_TOLERANCE_MENU_ID)) return;
    const ratio = roomObj.unit === 'feet' ? 3.28084 : 1;

    ROOM_PART_TOLERANCE_FIELDS.forEach(field => {
        const input = document.querySelector<HTMLInputElement>('#tol-' + field.key);
        if (!input) return;
        const typed = Number(String(input.value).trim());
        if (Number.isFinite(typed) && Math.abs(typed / ratio) <= ROOM_PART_TOLERANCE_LIMIT) {
            roomPartTolerance[field.key] = typed / ratio;
        }
        input.value = roomPartToleranceDisplay(field.key);
    });

    saveRoomPartTolerance();
    if (redraw) applyRoomPartToleranceChange();
}

/* A tolerance only changes what is drawn and exported, never the room itself, so this redraws without
 * writing an undo entry. */
function applyRoomPartToleranceChange() {
    listItemsOffStage();
    drawRoom(true, true, true, true);
    createShareableLink();
}

/* populates the arrary itemsOffStageId.  These are devices not on the stage and not passed to the Shareable Link or the Workspace Designer */
/* Wall-truncation margin: walls this far outside a Room Part outline are still cut against it (unit-adjusted). */
function roomPartBoundsMarginUnits() {
    return roomPartToleranceUnits(roomPartWallCaptureKey());
}

/* Meters twin, for the WD export path, where roomObj2 has already been through convertToMeters(). */
function roomPartBoundsMarginM() {
    return roomPartToleranceM(roomPartWallCaptureKey());
}

/* An irregular part is governed by its own setting on BOTH cuts (the bbox pre-cut and the polyline cut),
 * so the Irregular value alone decides what an irregular room keeps. */
function roomPartWallCaptureKey() {
    return (activeRoomPartItem && activeRoomPartItem.data_deviceid === 'polyRoom')
        ? 'wdPolyWallCapture'
        : 'wdWallCapture';
}

function isRoomPartEdgeDevice(deviceId?: string) {
    const id = String(deviceId || '');
    return ROOM_PART_EDGE_DEVICES.includes(id) || id.startsWith('door');
}

/* The Room Canvas rectangle in floor units: the active part plus the same margin the floor view leaves
 * around the whole room. Everything inside it is drawn, whoever owns it, so an item dragged just past
 * the room does not vanish under the user's pointer. Ownership is a separate question, decided by
 * roomPartItemMarginUnits() above. */
function roomPartCanvasBorder() {
    const mx = pxOffset / scale;
    const myTop = pyOffset / scale;
    const myBottom = (pyOffset + 30) / scale;
    return [
        { x: activeRoomX - mx, y: activeRoomY - myTop },
        { x: activeRoomX + Number(activeRoomWidth) + mx, y: activeRoomY - myTop },
        { x: activeRoomX + Number(activeRoomWidth) + mx, y: activeRoomY + Number(activeRoomLength) + myBottom },
        { x: activeRoomX - mx, y: activeRoomY + Number(activeRoomLength) + myBottom },
    ];
}

/* Item-membership margin: an ordinary item belongs to a Room Part only if it reaches past the inner wall
 * face + 0.07 m (walls are 0.10 thick, so 0.03 INSIDE the outline) — keeps neighbor-room items that touch
 * the shared wall out. Edge devices get 0.13 OUTSIDE instead: the full wall thickness plus that same 0.03,
 * so a wall drawn flush against the outer face of the outline still counts as this room's wall. Over-long
 * walls are no risk, the WD export truncates them to the room's own extent. */
function roomPartItemMarginUnits(deviceId?: string) {
    return roomPartToleranceUnits(isRoomPartEdgeDevice(deviceId) ? 'wdEdgeCapture' : 'wdItemCapture');
}

/* Miter-offset a polygon outward by margin (inward for negative margin); winding detected via the shoelace sign, miter clamped for spike vertices. */
function expandPolygonByMargin(points: GeometryPoint[], margin: number) {
    const n = Array.isArray(points) ? points.length : 0;
    if (n < 3 || !margin) return points;

    let area = 0;
    for (let i = 0; i < n; i++) {
        const a = points[i], b = points[(i + 1) % n];
        area += a.x * b.y - b.x * a.y;
    }
    const cw = area >= 0; /* screen coords are y-down; rect corners in this codebase wind this way */

    const normals: GeometryPoint[] = [];
    for (let i = 0; i < n; i++) {
        const a = points[i], b = points[(i + 1) % n];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len;
        normals.push(cw ? { x: dy, y: -dx } : { x: -dy, y: dx });
    }

    return points.map((v, i) => {
        const n0 = normals[(i - 1 + n) % n], n1 = normals[i];
        const denom = Math.max(1 + (n0.x * n1.x + n0.y * n1.y), 0.2);
        return { x: v.x + margin * (n0.x + n1.x) / denom, y: v.y + margin * (n0.y + n1.y) / denom };
    });
}

function listItemsOffStage() {

    const offStageIds: string[] = [];
    itemsOffStageId = offStageIds;

    let xBoundMin, xBoundMax, yBoundMin, yBoundMax;

    roomPartCanvasOnlyIds = [];

    let border: GeometryPoint[] = [];
    let edgeBorder: GeometryPoint[] | undefined;
    let canvasBorder: GeometryPoint[] | undefined;

    /* get the bounds in scale (feet/meters) */

    if (isActiveRoomPart === false) {
        xBoundMin = -pxOffset / scale;
        yBoundMin = -pyOffset / scale;
        xBoundMax = Number(roomObj.room.roomWidth) + pxOffset / scale;
        yBoundMax = Number(roomObj.room.roomLength) + (pyOffset + 30) / scale;
        border[0] = { x: xBoundMin, y: yBoundMin };
        border[1] = { x: xBoundMax, y: yBoundMin };
        border[2] = { x: xBoundMax, y: yBoundMax };
        border[3] = { x: xBoundMin, y: yBoundMax };

    } else if (activeRoomPartItem) {

        border = expandPolygonByMargin(activeRoomAbsPoints ?? [], roomPartItemMarginUnits());
        edgeBorder = expandPolygonByMargin(activeRoomAbsPoints ?? [], roomPartItemMarginUnits('wallStd'));

    } else {

        const rectBorder = (margin: number) => [
            { x: activeRoomX - margin, y: activeRoomY - margin },
            { x: activeRoomX + Number(activeRoomWidth) + margin, y: activeRoomY - margin },
            { x: activeRoomX + Number(activeRoomWidth) + margin, y: activeRoomY + Number(activeRoomLength) + margin },
            { x: activeRoomX - margin, y: activeRoomY + Number(activeRoomLength) + margin },
        ];
        border = rectBorder(roomPartItemMarginUnits());
        edgeBorder = rectBorder(roomPartItemMarginUnits('wallStd'));

    }

    if (!edgeBorder) edgeBorder = border;
    if (isActiveRoomPart) canvasBorder = roomPartCanvasBorder();

    roomObj.items.forEach(rawItem => {
        let item = structuredClone(rawItem);
        if (!(item.data_deviceid === 'boxRoomPart' || item.data_deviceid === 'polyRoom') && 'data_deviceid' in item) {


            let fourCorners = findFourCorners(item);

            const b = isRoomPartEdgeDevice(item.data_deviceid) ? edgeBorder : border;
            if (!doPolygonsIntersect2(b, fourCorners)) {
                offStageIds.push(item.id);

                /* Canvas-only: outside the room but still on the Room Canvas, so it is drawn and edited
                 * here while the room that owns it is the one that exports it. */
                if (canvasBorder && doPolygonsIntersect2(canvasBorder, fourCorners)) {
                    roomPartCanvasOnlyIds.push(item.id);
                }
            }

        }
    });

}

/* Zoomed into a Room Part: hide every item that is off the Room Canvas entirely, plus its coverage/label
 * nodes, so another room's camera/mic/speaker/display wedges don't reach back into view from off screen.
 * Anything still on the canvas is shown and stays editable. Full redraws recreate everything visible, so
 * this re-runs from the drawRoom tail (after the deleteNegativeShapes image-load delay) and from
 * applyAllLayerStates (layer toggles re-show nodes). */
function applyRoomPartOutsideItemVisibility() {
    if (!isActiveRoomPart) return;
    listItemsOffStage();

    const canvasOnly = new Set(roomPartCanvasOnlyIds);

    clearStaleRoomPartGhosts(canvasOnly);

    (itemsOffStageId ?? []).forEach(id => {
        const node = stage.findOne('#' + id);

        /* Outside the room but on the canvas: shown and fully editable. An item the user has just
         * dragged past the room wall, and a wall shared with the room next door, are both things they
         * are looking at and expect to keep seeing. The grey says this room will not export it, not
         * that it may not be touched. A locked or hidden layer still wins. */
        if (node && canvasOnly.has(id) && !isItemInHiddenLayer(node)) {
            node.show();
            node.listening(!isItemInLockedLayer(node));
            applyRoomGhostOpacity(node, true);
            roomPartGhostedIds.push(id);
            return;
        }

        if (node) node.hide();
        ['audio~', 'speaker~', 'fov~', 'dispDist~', 'label~'].forEach(prefix => {
            const cov = stage.findOne('#' + prefix + id);
            if (cov) cov.hide();
        });
    });
}

/* Un-dim anything the previous pass greyed that this one will not, and start the list again. Both
 * passes below share it, so a node can never be left carrying a grey nothing accounts for. */
function clearStaleRoomPartGhosts(keep: Set<string>) {
    roomPartGhostedIds.forEach(id => {
        if (keep.has(id)) return;
        const node = stage.findOne('#' + id);
        if (node) applyRoomGhostOpacity(node, false);
    });
    roomPartGhostedIds = [];
}

/* Live ownership feedback while an item is being moved: one dragged out of the room greys as soon as it
 * leaves, one dragged back in comes back to full. Every item still on screen that this room will not
 * export is greyed, whether it is a neighbour's wall or something the user has just pushed out past the
 * canvas. Only the grey is touched, deliberately: hiding an item the moment it left would read as a
 * delete, so that still waits for the next redraw. */
function refreshRoomPartGhostState() {
    if (!isActiveRoomPart) return;
    listItemsOffStage();

    const shown = (itemsOffStageId ?? []).filter(id => {
        const node = stage.findOne('#' + id);
        return node && node.isVisible() && !isItemInHiddenLayer(node);
    });

    clearStaleRoomPartGhosts(new Set(shown));

    shown.forEach(id => {
        const node = stage.findOne('#' + id);
        if (node) applyRoomGhostOpacity(node, true);
        roomPartGhostedIds.push(id);
    });
}

/* The room parts swap ends of layerTransform with the zoom. On the floor plan they sit ABOVE every item
 * group, which is what makes a part readable as a room over its own contents. Zoomed into one they drop
 * to the bottom, where a neighbouring part is a backdrop instead of a pale rectangle painted over this
 * room's furniture; only the floor plan image, which lives in layerGrid, is lower.
 *
 * It has to put them BACK, not just lower them: Konva's add() leaves a child that is already in the
 * container where it is, so stageAddLayers() re-adding the groups does not restore the order and a room
 * lowered once would stay low for the rest of the session. */
function applyRoomPartStacking() {
    if (typeof groupRooms === 'undefined' || !groupRooms.getParent()) return;

    if (isActiveRoomPart) {
        groupRooms.zIndex(0);
        return;
    }

    groupRooms.moveToTop();
    groupRoomPartWallsPreview.moveToTop();
    overlayLabels.moveToTop();
    tr.moveToTop();
}
