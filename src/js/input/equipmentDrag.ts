/* Insert equipment from clicks, drags and touch gestures. */

let newInsertItem: HTMLImageElement | null = null;

/* Wait for a long press so a swipe can still scroll the tile list. */
const TOUCH_DRAG_HOLD_MS = 300;
const TOUCH_DRAG_MOVE_TOL_PX = 10;
let _touchDragArmed = false;
let _touchDragTimer: number | null = null;
let _touchDragStart: GeometryPoint & { target: EventTarget | null } | null = null;

type EquipmentInsertAttributes = Partial<PlacedItemRecord> & GeometryPoint;

function dragStart(event: DragEvent) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !event.dataTransfer) return;

    /** Firefox on Windows requires the event.originalEvent.dataTransfer.setData be used. The following command really doesn't do anything except allow for drag to work. */
    event.dataTransfer.setData("text/plain", target.id)
    event.dataTransfer.effectAllowed = "copy";
    draggedElementId = target.id;

    /* Safari drags the whole DIV by default and doesn't like event.dataTransfer.setDragImage, therefore temporarily removing the CSS class and then adding back in ondrag. */

    /*  come back to this later;
    if (isSafari) {

        draggedElement = event.target;
        tempClass = draggedElement.className;
        draggedElement.className = 'flexItemsTemp';
        draggedElement.width = width;
    }
    */

    /* Using css element :hover when user hovers over choice, but on drag the hover background is carried with Chrome. Therefore, reset the hover image so background is transparent. */
    if (navigator.userAgent.match(/Chrome/i) || navigator.userAgent.match(/Firefox/i)) {
        const img = new Image();
        img.id = 'dragging-image';
        const source = target.children[0] || target;
        if (source instanceof HTMLImageElement) img.src = source.src;

        img.draggable = true;
        event.dataTransfer.setDragImage(img, img.width / 2, img.height / 2);
    }
}

function drag(event: DragEvent) {

    event.preventDefault();
    dragClientX = event.clientX;
    dragClientY = event.clientY;

    /* come back to later
    if (isSafari && draggedElement.className === 'flexItemsTemp') {
        draggedElement.className = tempClass;
    }
    */

    let canvasDiv = document.getElementById('canvasDiv')!;

    /* scroll down if Canvas is below the dragged element */
    let rect = canvasDiv.getBoundingClientRect();
    if (((rect.top) * 0.8) > dragClientY) {

        window.scroll({
            top: rect.top,
            behavior: "smooth",
        }
        );
    }
}

function dragEnd(event: DragEvent | TouchEvent) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.id === '') {
        /*  target.id is just an empty string.  Abort! */
        return;
    }

    let canvas = document.getElementById('canvasDiv')!;
    let canvasBound = canvas.getBoundingClientRect();

    dx = scrollContainer.scrollLeft;
    dy = scrollContainer.scrollTop;

    if ('clientX' in event && !isSafari) {
        dragClientX = event.clientX;
        dragClientY = event.clientY;
    }

    let canvasPixelX = (Number(dragClientX) - canvasBound.x + dx) / zoomScaleX;
    let canvasPixelY = (Number(dragClientY) - canvasBound.y + dy) / zoomScaleY;

    let unitX = (canvasPixelX - pxOffset) / scale + activeRoomX;
    let unitY = (canvasPixelY - pxOffset) / scale + activeRoomY;

    let deviceIdGroupName = target.id.split('-');

    if (canvasPixelX < 10 || canvasPixelY < 10) return; /* break out funciton and do not insert image if the X or Y coordinate is negative with slight buffer */


    let attrs = { x: unitX, y: unitY };

    insertItemFromMenu(deviceIdGroupName[1], attrs);


    dragClientX = 0;
    dragClientY = 0;

}

function pointerupInsertMenu(_event: PointerEvent): void {}

/* insertItemFromMenu() will: 1) set the defeaultVert height, 2) show the Roles dialog if applicable and 3) show multi-video device warning if applicable */
function insertItemFromMenu(data_deviceid: string, attrs: EquipmentInsertAttributes) {

    polyBuilderOn(false);
    wallBuilderOn(false);
    wallBuilderOn2(false);
    if (isMeasuringToolOn) hideMeasuringTool();


    if (data_deviceid.startsWith('dummyMenu')) {

        showDummyMenuItems(data_deviceid, attrs);

        return;
    };

    /* Menu-only alias: stored items are always plain boxRoomPart; this tile just pre-disables the walls. */
    if (data_deviceid === 'boxRoomPartNoWalls') {
        data_deviceid = 'boxRoomPart';
        attrs.data_workspace = { removeDefaultWalls: true };
    }

    if (data_deviceid === 'polyRoom') {
        polyBuilderOn(true, 'polyRoom')
        return;
    }

    if (data_deviceid === 'wallBuilder') {
        wallBuilderOn(true);
        return;
    }

    /* Assign the new item to the Layers-tab "Add Items to:" layer (default '0'), unless the caller already set one. */
    if (!('data_layerId' in attrs)) {
        attrs.data_layerId = getDefaultLayerForNewItems();
    }

    if ('defaultVert' in allDeviceTypes[data_deviceid]) {
        let defaultVert = Number(allDeviceTypes[data_deviceid].defaultVert) / 1000;
        if (roomObj.unit === 'feet') {
            defaultVert = round(defaultVert * 3.28084)
        }
        attrs.data_zPosition = defaultVert;
    }

    if ('defaultLean' in allDeviceTypes[data_deviceid]) {

        attrs.data_slant = allDeviceTypes[data_deviceid].defaultLean;
    }

    if ('defaultTilt' in allDeviceTypes[data_deviceid]) {

        attrs.data_tilt = allDeviceTypes[data_deviceid].defaultTilt;
    }


    if ('default_vHeight' in allDeviceTypes[data_deviceid]) {
        let default_vHeight = Number(allDeviceTypes[data_deviceid].default_vHeight) / 1000;
        if (roomObj.unit === 'feet') {
            default_vHeight = round(default_vHeight * 3.28084)
        }
        attrs.data_vHeight = default_vHeight;
    }

    if (data_deviceid === 'cone' && attrs.data_radius2 == null) {
        attrs.data_radius2 = (roomObj.unit === 'feet') ? 0.98 : 0.3;
    }

    /* Ceiling-hung items: seed the stored base z so the item starts 3 ft long under the current ceiling (height itself is derived, never stored). */
    if (isCeilingHungItem(data_deviceid) && attrs.data_zPosition == null) {
        const poleLen = (roomObj.unit === 'feet') ? 3 : 0.9144;
        attrs.data_zPosition = ceilingPoleDerivedHeight(poleLen); /* ceiling - length = base z (same complement math) */
    }

    /* ceilingGrid tile default dimensions.  */
    if (data_deviceid === 'ceilingGrid') {
        if (attrs.data_gridWidth == null) {
            attrs.data_gridWidth = (roomObj.unit === 'feet') ? 2 : 0.6;
        }
        if (attrs.data_gridLength == null) {
            attrs.data_gridLength = (roomObj.unit === 'feet') ? 4 : 1.2;
        }

        /* Every menu-inserted grid lands on a shared "Ceiling Grid" layer; created (unlocked) on first use with a one-time explainer. */
        let cgLayer = roomObj.layers?.find(l => l.name === 'Ceiling Grid');
        if (!cgLayer) {
            cgLayer = addLayer('Ceiling Grid');
            alertDialog('Ceiling Grid Layer',
                'This Ceiling Grid was added to a new layer named <b>Ceiling Grid</b>. All Ceiling Grids are placed on this layer automatically. Use the Layers tab to lock the layer once your grid is in place.');
        }
        attrs.data_layerId = cgLayer.layerid;
    }

    if (data_deviceid === 'wallCustomWindow' && attrs.data_customWindows == null) {
        attrs.data_customWindows = [];
    }

    /* boxRoomPart: seed per-room default-walls config (kept default-walls on). */
    if (data_deviceid === 'boxRoomPart') {
        if (attrs.data_roomSurfaces == null) {
            attrs.data_roomSurfaces = structuredClone(defaultRoomSurfaces);
        }
        if (attrs.data_workspace == null) {
            attrs.data_workspace = { removeDefaultWalls: false };
        }
    }

    /* wdText/vrcText: prompt for text in a modal before inserting (dialog completes the insert on Add). Paste/import bypass this (label preset); the !data_labelField guard lets pre-populated callers skip it. */
    if (isTextItem(data_deviceid) && !attrs.data_labelField) {
        openTextInsertDialog(data_deviceid, attrs);
        return;
    }

    /* certifiedDisplay: prompt to pick a model in a modal (index locks the size). Paste/import bypass this; the index guard lets pre-set callers skip it. */
    if (data_deviceid === 'certifiedDisplay' && attrs.data_certifiedDisplayIndex == null) {
        openCertifiedDisplayDialog(attrs);
        return;
    }

    /* displayCustom: open the DISCAS settings modal before inserting. Paste/import bypass this (they never route through insertItemFromMenu). Closing without Apply inserts with defaults. */
    if (data_deviceid === 'displayCustom') {
        openDiscasDialog(attrs);
        return;
    }


    if (allDeviceTypes[data_deviceid].rolesDialog) {

        showRoleOptions(data_deviceid, attrs);

    } else {
        let uuid = crypto.randomUUID();

        const item = Object.assign(attrs, { data_deviceid, id: uuid });

        /* New Room Part inherits the floor's Default Software Experience (stamped before insertShapeItem so the node mirror carries it). */
        if (isRoomPart(data_deviceid) && roomObj.software && !attrs.data_software) {
            attrs.data_software = roomObj.software;
        }

        insertShapeItem(data_deviceid, allDeviceTypes[data_deviceid].parentGroup, attrs, uuid, true);

        roomObj.items.push(item);

        roomObjItemsMap.set(item.id, item);

        if (data_deviceid === 'boxRoomPart') {
            enterRoomFloorPlanModeOnFirstRoomPart();
        }

        checkForMultipleCodecsOnDragEnd(data_deviceid);

        setTimeout(() => { canvasToJson() }, 100);

        /* add device to roomObj */

        canvasToJson();

        /* 300 ms defer clears insertShapeItem's 250 ms selection timer so #itemId is populated before the editor chooser opens. */
        if (data_deviceid === 'pathShape') {
            setTimeout(() => { openPathShapeDrawChooser(uuid); }, 300);
        }

        showDeviceInsertMessage(data_deviceid)

    }

}

/* show a message for certain devices */
function showDeviceInsertMessage(data_deviceid: string) {

    for (const deviceMessage of insertMessages) {

        if ('idRegex' in deviceMessage && deviceMessage.idRegex.test(data_deviceid)) {

            let headerText = '';
            let bodyText = '';
            if (typeof deviceMessage.header === 'string') {
                headerText = deviceMessage.header.replaceAll('%device_name%', allDeviceTypes[data_deviceid].name);
            }

            if (typeof deviceMessage.body === 'string') {
                bodyText = deviceMessage.body.replaceAll('%device_name%', allDeviceTypes[data_deviceid].name);
            }

            alertDialog(headerText, bodyText, deviceMessage.dontShowAgainKey);
            break;
        }
    }
}

/* post things at the bottom of the screen, an alternative to console,log for testing  */
function showTestLog(...args: unknown[]) {
    let text = args.join(' ');
    let testLog = document.getElementById('testLog')!;
    testLog.style.display = '';
    testLog.innerHTML = testLog.innerHTML + "<br>" + text;
    console.info('showTestLog()', JSON.stringify(args));
}

/* Checks to see if the last item dropped is also a codec.
takes a string of the droppedItem id/data_deviceid */
function checkForMultipleCodecsOnDragEnd(droppedItem: string) {

    /* Multi-Room Floor Plan: each Room Part is its own room, so 2+ video devices across the whole floor is expected, not a mistake. */
    if (isMultiRoomFloorPlanMode()) return;

    setTimeout(() => {

        /* verify the device is in the videoDevices group && not a camera  */
        if (allDeviceTypes[droppedItem].parentGroup && allDeviceTypes[droppedItem].parentGroup === 'videoDevices' && !allDeviceTypes[droppedItem].cameraOnly) {

            /* count up all the videoDevices (parentGroup) that are not cameras only. */
            let videoDeviceCount = 0;

            VRC.state.roomItems!.getItemsByParentGroup('videoDevices', roomObj, allDeviceTypes).forEach((item) => {

                if (item.data_deviceid) {
                    if (item.data_deviceid && !allDeviceTypes[item.data_deviceid].cameraOnly) {
                        videoDeviceCount++;
                    }
                }

            })

            if (videoDeviceCount === 2) {
                /* update this later with a pretty modal and a "Don't show this message again" toggle */

                document.querySelector<HTMLDialogElement>('#dialogMultipleVideoDevices')!.showModal();
            }

        }
    }, 1000);
}

/*
When dragging a new object onto the screen, the user must manual select the Role.  Requires item type have a .rolesDialog videoDevices.rolesDialog be set to true or have a value.
*/
function showRoleOptions(itemDataDeviceid: string, attrs: EquipmentInsertAttributes) {

    let itemInsert = attrs;
    itemInsert.data_deviceid = itemDataDeviceid;

    let dialogHeader = document.getElementById('headerRoleSelection')!;
    let roleSelectionDialog = document.querySelector<HTMLDialogElement>('#roleSelectionDialog')!;

    let itemType = allDeviceTypes[itemDataDeviceid];

    if (!itemType.rolesDialog) return;

    if (typeof itemType.rolesDialog === 'string') {
        dialogHeader.innerText = itemType.rolesDialog;
    } else {
        dialogHeader.innerText = 'Select from the following';
    }

    let roles = itemType.roles;

    const innerDiv = document.getElementById("roleSelection")!;
    innerDiv.innerHTML = '';

    roles?.forEach((role, index) => {
        let roleKey = Object.keys(role)[0];
        let roleValue = role[roleKey];
        const buttonDiv = document.createElement('div');
        const button = document.createElement('button');
        const buttonLabel = document.createElement('span');

        buttonLabel.innerText = String(roleValue);
        buttonLabel.classList.add('roleSelectButtonLabel')
        buttonLabel.style.margin = 'auto';


        button.classList.add('roleSelectButton');

        button.appendChild(buttonLabel);

        innerDiv.appendChild(buttonDiv);
        buttonDiv.appendChild(button);

        button.onclick = () => {
            itemInsert.data_role = { value: roleKey, index };
            insertItem(Object.assign(itemInsert, { id: itemInsert.id ?? '' }), '', true);

            roleSelectionDialog.close();
            setTimeout(() => { canvasToJson() }, 100);

        }
    });

    roleSelectionDialog.showModal();

}

function showDummyMenuItems(dummy_data_deviceId: string, attrs: EquipmentInsertAttributes) {


    let dialogHeader = document.getElementById('headerRoleSelection')!;
    let roleSelectionDialog = document.querySelector<HTMLDialogElement>('#roleSelectionDialog')!;



    dialogHeader.innerText = 'Select from the following ' + allDeviceTypes[dummy_data_deviceId].name;



    const itemOptions = VRC.items.variantOptions!(dummy_data_deviceId, allDeviceTypes);

    const innerDiv = document.getElementById("roleSelection")!;
    innerDiv.innerHTML = '';

    itemOptions.forEach(data_deviceid => {

        let itemName = allDeviceTypes[data_deviceid].name;
        const buttonDiv = document.createElement('div');
        const button = document.createElement('button');
        const buttonLabel = document.createElement('span');

        buttonLabel.innerText = itemName.replace(/\*\*$/, "");
        buttonLabel.classList.add('roleSelectButtonLabel')
        buttonLabel.style.margin = 'auto';


        button.classList.add('roleSelectButton');

        button.appendChild(buttonLabel);

        innerDiv.appendChild(buttonDiv);
        buttonDiv.appendChild(button);

        button.onclick = () => {

            insertItemFromMenu(data_deviceid, attrs);

            roleSelectionDialog.close();

        }
    });

    roleSelectionDialog.showModal();

}

/* Checks to see if the items about to pasted contain a video device.   */
function checkForMultipleCodecsOnPaste(pasteItems: Extract<ClipboardEntry, { deviceId: string }>[]) {

    let videoDeviceCanvasCount = 0;
    let videoDevicePasteCount = 0;
    pasteItems.forEach(pasteItem => {
        let data_deviceid = pasteItem.deviceId;

        if (allDeviceTypes[data_deviceid].parentGroup && allDeviceTypes[data_deviceid].parentGroup === 'videoDevices' && !allDeviceTypes[data_deviceid].cameraOnly) {
            videoDevicePasteCount++;
        }
    });

    VRC.state.roomItems!.getItemsByParentGroup('videoDevices', roomObj, allDeviceTypes).forEach((item) => {
        if (item.data_deviceid && !allDeviceTypes[item.data_deviceid].cameraOnly) {
            videoDeviceCanvasCount++;
        }
    })

    if (videoDeviceCanvasCount === 1 && videoDevicePasteCount > 0) {
        setTimeout(() => {
            document.querySelector<HTMLDialogElement>('#dialogMultipleVideoDevices')!.showModal();
        }, 1000);
    }

}

/* Prevent default value on canvas */
function allowDrop(event: DragEvent) {
    event.preventDefault();
}

function drop(event: DragEvent) {
    if (navigator.userAgent.match(/Firefox/i)) {
        dragEnd(event);
    }

}

/* Build the floating drag-preview node (cloned <img> following the finger). Shared by the eager desktop path and the long-press timer callback. */
function _createTouchDragPreview(tileEl: EventTarget | null) {
    if (!(tileEl instanceof HTMLElement)) return null;
    const image = tileEl.children[0]?.cloneNode(true);
    if (!(image instanceof HTMLImageElement)) return null;
    newInsertItem = image;
    newInsertItem.style.zIndex = '100';
    document.body.appendChild(newInsertItem);
    newInsertItem.style.position = 'absolute';
    return newInsertItem;
}

/* Clear any pending long-press timer + state (arming finished, scrolled, gesture ended). */
function _clearTouchDragArmTimer() {
    if (_touchDragTimer !== null) {
        clearTimeout(_touchDragTimer);
        _touchDragTimer = null;
    }
}

function touchStart(e: TouchEvent) {

    touchesLength = e.touches.length;

    /* only allow 1 touch to start event */

    if (touchesLength != 1) {
        return;
    }

    /* Desktop/non-touch keeps the eager behaviour so HTML5 drag stays instant; the long-press gate is a mobile-touch fix for the Equipment scroller. */
    if (typeof mobileDevice === 'undefined' || mobileDevice === 'false') {
        e.preventDefault();
        _createTouchDragPreview(e.target);
        _touchDragArmed = true;
        return;
    }

    /* Touch device: arm the long-press timer but don't preventDefault yet — a swipe within TOUCH_DRAG_HOLD_MS lets the browser scroll #equipmentScrollArea. */
    _clearTouchDragArmTimer();
    _touchDragArmed = false;
    const startTouch = e.touches[0];
    _touchDragStart = {
        x: startTouch.clientX,
        y: startTouch.clientY,
        target: e.target,
    };

    const tileEl = e.target;
    _touchDragTimer = setTimeout(function _armTouchDrag() {
        _touchDragTimer = null;
        _touchDragArmed = true;
        /* Seed dragClientX/Y from touchstart so a zero-movement release still has valid drop coords. */
        if (_touchDragStart) {
            dragClientX = _touchDragStart.x;
            dragClientY = _touchDragStart.y;
        }
        _createTouchDragPreview(tileEl);
        /* Position the preview at the finger so it doesn't pop in at page top-left before the next touchmove. */
        if (newInsertItem && _touchDragStart) {
            const w = newInsertItem.width || newInsertItem.offsetWidth || 0;
            const h = newInsertItem.height || newInsertItem.offsetHeight || 0;
            /* clientX/Y -> pageX/Y (add scrollX/Y) so the preview lands under the finger when scrolled. */
            newInsertItem.style.left = (_touchDragStart.x + window.scrollX - w / 2) + 'px';
            newInsertItem.style.top = (_touchDragStart.y + window.scrollY - h / 2) + 'px';
        }
        if (tileEl instanceof HTMLElement) {
            tileEl.classList.add('flexItems--dragArmed');
        }
    }, TOUCH_DRAG_HOLD_MS);
}

function touchMove(e: TouchEvent) {
    if (touchesLength != 1) {
        return;
    }

    /* Pending long-press: cancel arming if the finger moves like a scroll; don't preventDefault here so #equipmentScrollArea can pan. */
    if (!_touchDragArmed) {
        if (_touchDragTimer !== null && _touchDragStart) {
            const t = e.touches[0] || e.targetTouches[0];
            if (t) {
                const dx = t.clientX - _touchDragStart.x;
                const dy = t.clientY - _touchDragStart.y;
                if ((dx * dx + dy * dy) > (TOUCH_DRAG_MOVE_TOL_PX * TOUCH_DRAG_MOVE_TOL_PX)) {
                    _clearTouchDragArmTimer();
                    _touchDragStart = null;
                }
            }
        }
        return;
    }

    /* Armed: original drag-tracking path (unchanged behaviour). */
    e.preventDefault();
    /* grab the location of touch */
    let touchLocation = e.targetTouches[0];

    if (!newInsertItem) return;

    newInsertItem.style.left = (touchLocation.pageX - newInsertItem.width / 2) + 'px';
    newInsertItem.style.top = (touchLocation.pageY - newInsertItem.height / 2) + 'px';

    dragClientX = touchLocation.clientX;
    dragClientY = touchLocation.clientY;
    newInsertItem.style.position = 'absolute';

    let canvasDiv = document.getElementById('canvasDiv')!;

    let rect = canvasDiv.getBoundingClientRect();

    /* scroll down automatically if selected device is being dragged down towards canvas.  Good for mobile devices. */
    if (((rect.top) * 0.8) > touchLocation.clientY) {
        window.scroll({
            top: rect.top,
            behavior: "smooth",
        }
        );
    }


}

function touchEnd(e: TouchEvent) {

    /* Quick tap (timer never fired): clear state and bail — no insert, no orphan preview. */
    if (!_touchDragArmed) {
        _clearTouchDragArmTimer();
        _touchDragStart = null;
        return;
    }

    /* Armed: drop on canvas + clean up the floating preview + visual cue. */
    dragEnd(e);
    if (newInsertItem && newInsertItem.parentNode) {
        document.body.removeChild(newInsertItem);
    }
    if (_touchDragStart?.target instanceof HTMLElement) {
        _touchDragStart.target.classList.remove('flexItems--dragArmed');
    }
    _touchDragArmed = false;
    _touchDragStart = null;
}

/* touchcancel (OS interrupts the gesture): clear arming state + remove any in-flight preview, else we leak the timer/flag/<img>. */
function touchCancel(_event: TouchEvent) {
    _clearTouchDragArmTimer();
    if (_touchDragArmed && newInsertItem && newInsertItem.parentNode) {
        document.body.removeChild(newInsertItem);
    }
    if (_touchDragStart?.target instanceof HTMLElement) {
        _touchDragStart.target.classList.remove('flexItems--dragArmed');
    }
    _touchDragArmed = false;
    _touchDragStart = null;
}
