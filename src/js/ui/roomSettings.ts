/* Room dimensions, units and default wall controls. */

type DefaultWallName = keyof CanvasSyncRoomState['roomSurfaces'];
const defaultWallNames: DefaultWallName[] = ['leftwall', 'rightwall', 'videowall', 'backwall'];

function addOnBlurUnitInputListener() {


    let inputs = document.querySelectorAll<HTMLInputElement>(".unitInput");

    for (var i = 0; i < inputs.length; i++) {

        inputs[i].addEventListener("input", (event) => {
            const input = event.currentTarget;
            if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
            input.value = input.value.replace(/[^0-9.inmcft"'-\s\u2018\u2019\u201C\u201D]/i, '');  /* allow the characters in the Regex */
        })

        inputs[i].addEventListener("blur", (event) => {
            const input = event.currentTarget;
            if (!(input instanceof HTMLInputElement)) return;

            /* allow for blank inputs for class allowBlank by not applying convertToUnit */
            if (!(input.classList.contains('allowBlank') && input.value === '')) {
                input.value = String(convertToUnit(input.value));
            }

            if (input.classList.contains('updateDrawRoom')) {
                if (input.id === 'roomWidth') {
                    roomObj.room.roomWidth = input.value;
                }

                if (input.id === 'roomLength') {
                    roomObj.room.roomLength = input.value;
                }

            }

            if (!multiUpdateMode) {
                updateItem();
            }

        })
    }
}

/* #itemFill: debounce input (500ms) so picker scrub doesn't spam updateItem(). */
function addOnFillInputListeners() {
    const fillEl = document.getElementById('itemFill');
    const opEl = document.getElementById('itemOpacity');

    let fillInputDebounce: number | null = null;
    const FILL_INPUT_DEBOUNCE_MS = 500;

    function flushFillUpdate() {
        if (fillInputDebounce) {
            clearTimeout(fillInputDebounce);
            fillInputDebounce = null;
        }
        if (!multiUpdateMode) {
            updateItem();
        }
    }

    if (fillEl) {
        fillEl.addEventListener('input', () => {
            if (fillInputDebounce) clearTimeout(fillInputDebounce);
            fillInputDebounce = setTimeout(flushFillUpdate, FILL_INPUT_DEBOUNCE_MS);
        });
        fillEl.addEventListener('change', flushFillUpdate);
        fillEl.addEventListener('blur', flushFillUpdate);
    }

    if (opEl) {
        opEl.addEventListener('blur', () => {
            if (!multiUpdateMode) {
                updateItem();
            }
        });
    }
}

function updateWidthOfDisplay(inches: number) {
    if (!isNaN(inches)) {
        let itemWidth = document.querySelector<HTMLInputElement>('#itemWidth')!;
        let data_deviceid = document.getElementById('itemType')!.innerText;
        let displayNumber, width;
        let unitRatio = 1;

        if (data_deviceid.startsWith('displayDbl')) {
            displayNumber = 2;
        }
        else if (data_deviceid.startsWith('displayTrpl')) {
            displayNumber = 3;
        }
        else {
            /* includes data_deviceid type displaySngl */
            displayNumber = 1;
        }

        if (unit === 'feet') {
            unitRatio = 3.28084;
        }

        const newDisplayRegex = /display.*_2$/;



        if (data_deviceid === 'display21_9') {
            width = (displayWidth21_9 / diagonalInches21_9) * inches / 1000 * displayNumber * unitRatio;
        }
        else if (data_deviceid === 'display21_9_2') {
            width = (displayWidth21_9_2 / diagonalInches21_9) * inches / 1000 * displayNumber * unitRatio;
        } else if (data_deviceid === 'displayCustom') {
            /* Aspect-aware: exact image width from diagonal + data_aspectRatio (25.4mm/in x A/sqrt(1+A^2)). */
            const _dcItem = roomObjItemsMap.get(document.getElementById('itemId')!.innerText);
            const _a = Number(_dcItem?.data_aspectRatio) || DISCAS_DEFAULT_ASPECT;
            width = (25.4 * _a / Math.sqrt(1 + _a * _a)) * inches / 1000 * unitRatio;
        } else if (newDisplayRegex.test(data_deviceid)) {
            width = (displayWidth_2 / diagonalInches) * inches / 1000 * displayNumber * unitRatio;
        } else {
            width = (displayWidth / diagonalInches) * inches / 1000 * displayNumber * unitRatio;
        }




        itemWidth.value = width.toFixed(2);



    }
}

function addEventUpdateItemsDropDown() {
    let drp = document.querySelectorAll(".selectRole");

    drp.forEach((drpItem) => {

        drpItem.addEventListener("change", (event) => {

            updateItem();

        });
    })

}

function addOnNumberInputListener() {

    let inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(".numberInput");

    for (var i = 0; i < inputs.length; i++) {
        inputs[i].addEventListener("input", (event) => {
            const input = event.currentTarget;
            if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
            input.value = input.value.replace(/[^0-9.]/i, '');
            if (input.classList.contains('updateWidthOfDisplay')) {
                updateWidthOfDisplay(Number(input.value));
            }
        })

        inputs[i].addEventListener("blur", () => {

            if (!multiUpdateMode) {
                updateItem();
            }
        })
    }

    let degreeInputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(".degreeInput");

    for (var i = 0; i < degreeInputs.length; i++) {
        degreeInputs[i].addEventListener("input", (event) => {
            const input = event.currentTarget;
            if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
            input.value = input.value.replace(/[^0-9.-]/i, '');
        })

        degreeInputs[i].addEventListener("blur", () => {

            if (!multiUpdateMode) {
                updateItem();
            }
        })
    }

    let txtInputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(".textInput");

    for (var i = 0; i < txtInputs.length; i++) {
        txtInputs[i].addEventListener("input", (event) => {
            const input = event.currentTarget;
            if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
            input.value = input.value.replace(/[<]/i, '\uFF1C');  /* don't allow scripting tags be typed, replace with similar unicode. */
            input.value = input.value.replace(/[>]/i, '\uFF1E');  /* don't allow scripting tags be typed, replace with similar unicode. */
            input.value = input.value.replace(/[~]/i, '\u301C'); /* tilde ~ is a control character in the URL and is replaced with a similar unicode character */
            if (input.id === 'roomName') {
                const cleanedName = input.value.replace(/^[\s_]+|[\s_]+$/g, ''); /* trim spaces or _ before sending adding to the roomObj */
                if (isRoomSubMode()) {
                    setActiveRoomPartLabel(cleanedName);
                } else {
                    roomObj.name = cleanedName;
                }
            }
            if (input.id === 'roomNotes') {
                setActiveRoomPartNotes(input.value);
            }
        })

        txtInputs[i].addEventListener("blur", (event) => {
            const input = event.currentTarget;
            if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;

            if (input.value == ' ' && input.id === 'labelField2') {
                input.value = '{}'; /* set this value so it will delete in the multiItemUpdate*/
            }
            input.value = input.value.replace(/^[\s_]+|[\s_]+$/g, '');  /* trim spaces or _ */

            input.value = input.value.replace(/[<]/gi, '\uFF1C');  /* don't allow scripting tags be typed, replace with similar unicode. */
            input.value = input.value.replace(/[>]/gi, '\uFF1E');  /* don't allow scripting tags be typed, replace with similar unicode. */
            input.value = input.value.replace(/[~]/gi, '\u301C'); /* tilde ~ is a control character in the URL and is replaced with a similar unicode character */

            if (input.id === 'roomName') {
                const cleanedName = input.value.replace(/^[\s_]+|[\s_]+$/g, ''); /* trim spaces or _ before sending adding to the roomObj */
                if (isRoomSubMode()) {
                    setActiveRoomPartLabel(cleanedName);
                } else {
                    roomObj.name = cleanedName;
                }
            }

            if (input.id === 'roomNotes') {
                setActiveRoomPartNotes(input.value);
            }

            if (!multiUpdateMode) {
                updateItem();
            }

        })
    }

}

function updateLabelUnits() {
    let lblUnits = document.querySelectorAll<HTMLElement>('.unitFeetMeters');

    lblUnits.forEach((lblUnit) => {
        let abbUnit: string = unit;
        if (unit == 'feet') {
            abbUnit = 'ft'
        }
        else if (unit == 'meters') {
            abbUnit = 'm'
        }
        lblUnit.innerText = abbUnit;
    });
}

function toggleFeetMeters() {
    if (roomObj.unit === 'feet') {
        VRC.util.convertMetersFeet(true, 'meters')
    } else {
        VRC.util.convertMetersFeet(true, 'feet')
    }

    document.querySelector<HTMLInputElement>('#roomWidth2')!.value = String(roomObj.room.roomWidth);
    document.querySelector<HTMLInputElement>('#roomLength2')!.value = String(roomObj.room.roomLength);

}

function updateFeetMetersToggleBtn() {
    refreshRoomPartToleranceMenu(); /* tolerances are stored in meters; an open popover has to restate them in the new unit */

    let unitPartsFeet = document.querySelectorAll<HTMLElement>('.btnPartFoot');
    let unitPartsMeters = document.querySelectorAll<HTMLElement>('.btnPartMeters');

    unitPartsFeet.forEach(unitPartFeet => {
        if (roomObj.unit === 'feet') {
            unitPartFeet.style.fontWeight = 'bold';
            unitPartFeet.style.color = 'var(--mds-color-theme-text-primary-normal)';

        } else {
            unitPartFeet.style.fontWeight = 'normal';
            unitPartFeet.style.color = 'var(--mds-color-theme-text-secondary-normal)';
        }
    });

    unitPartsMeters.forEach(unitPartMeter => {
        if (roomObj.unit === 'meters') {
            unitPartMeter.style.fontWeight = 'bold';
            unitPartMeter.style.color = 'var(--mds-color-theme-text-primary-normal)';
        } else {
            unitPartMeter.style.fontWeight = 'normal';
            unitPartMeter.style.color = 'var(--mds-color-theme-text-secondary-normal)';
        }
    });
}

function convertItemUnitBasedOnRatio<T extends Record<string, unknown>>(source: T, ratio: number): T {
    const item: Record<string, unknown> = source;

    /* Row of chairs: the count is derived, so capture it before anything moves. See the height rebuild below. */
    const chairRowCount = ((typeof item.data_deviceid === 'string' && isWallChairs(item.data_deviceid)) && Number(item.height) > 0)
        ? Math.max(1, Math.floor(Number(item.height) / getChairSpacing(item, roomObj.unit === 'feet' ? 'meters' : 'feet') + WALL_CHAIRS_COUNT_EPSILON))
        : 0;

    if ('x' in item) {
        item.x = Number(item.x) * ratio;
    }

    if ('y' in item) {
        item.y = Number(item.y) * ratio;
    }

    if ('width' in item) {
        item.width = Number(item.width) * ratio;
    }

    if ('height' in item) {
        item.height = Number(item.height) * ratio;
    }

    if ('radius' in item) {
        item.radius = Number(item.radius) * ratio;
    }

    if ('data_zPosition' in item) {
        item.data_zPosition = round(Number(item.data_zPosition) * ratio);
    }

    if ('data_vHeight' in item) {
        item.data_vHeight = round(Number(item.data_vHeight) * ratio);
    }

    if ('data_roomHeight' in item && !isNaN(Number(item.data_roomHeight))) {
        item.data_roomHeight = round(Number(item.data_roomHeight) * ratio);
    }

    if ('data_eyeLevel' in item && !isNaN(Number(item.data_eyeLevel))) {
        item.data_eyeLevel = round(Number(item.data_eyeLevel) * ratio);
    }

    if ('data_speakerRadius' in item && !isNaN(Number(item.data_speakerRadius))) {
        item.data_speakerRadius = round(Number(item.data_speakerRadius) * ratio);
    }

    if ('data_speakerEarLevel' in item && !isNaN(Number(item.data_speakerEarLevel))) {
        item.data_speakerEarLevel = round(Number(item.data_speakerEarLevel) * ratio);
    }

    if ('data_trapNarrowWidth' in item && !isNaN(Number(item.data_trapNarrowWidth))) {
        item.data_trapNarrowWidth = round(Number(item.data_trapNarrowWidth) * ratio);
    }

    if ('data_chairSpacing' in item && !isNaN(Number(item.data_chairSpacing))) {
        item.data_chairSpacing = round(Number(item.data_chairSpacing) * ratio);
    }

    /* Spacing rounds to 2dp above but height converted at full precision, so the derived count could fall a whole chair short (6 rendered as 5, and switching back never restored it). Rebuilding height from the captured count keeps the row flush and the count fixed. */
    if (chairRowCount) {
        item.height = round(chairRowCount * getChairSpacing(item, roomObj.unit));
    }

    window.VRC.util.itemMeasurements.scale(item, ratio, { coerce: true, round });

    if ('tblRectRadiusRight' in item) {
        item.tblRectRadiusRight = round(Number(item.tblRectRadiusRight) * ratio);
    }

    if ('tblRectRadius' in item) {
        item.tblRectRadius = round(Number(item.tblRectRadius) * ratio);
    }

    if (Array.isArray(item.points)) {
        const points: unknown[] = item.points;
        points.forEach((point, index) => {
            points[index] = round(Number(point) * ratio);
        });
    }

    return source;

}

function updateButtonRoomDimensions() {
    zoomInOut('reset');
    update();

    document.querySelector<HTMLButtonElement>('#updateButtonId')!.disabled = true;
    setTimeout(() => {
        document.querySelector<HTMLButtonElement>('#updateButtonId')!.disabled = false;
    }, 750)
}

/* Room sub-mode: Room tab is read-only, but override the loaded floor values to show THIS room part's name/size. No-op outside Room sub-mode on a rectangular room part. */
function populateRoomTabFromActiveRoomPart() {
    /* Room notes + software are per-room for BOTH part types (boxRoomPart and polyRoom). */
    if (isRoomSubMode() && activeRoomPartItem) {
        const notesEl = document.querySelector<HTMLTextAreaElement>('#roomNotes');
        if (notesEl) notesEl.value = String(activeRoomPartItem.data_roomNotes || '');

        const swEl = document.querySelector<HTMLSelectElement>('#drpSoftware');
        if (swEl) {
            swEl.disabled = false;
            /* No per-room value yet: show the inherited floor default. */
            swEl.value = String(activeRoomPartItem.data_software || roomObj.software || 'select');
        }

        const heightEl = document.querySelector<HTMLInputElement>('#roomHeight');
        if (heightEl) {
            heightEl.disabled = false;
            if (activeRoomPartItem.data_roomHeight) {
                /* Explicit per-room override: show it as a real value. */
                heightEl.value = String(round(Number(activeRoomPartItem.data_roomHeight)));
                heightEl.placeholder = '';
            } else {
                /* Inherited from the floor: show the floor height as a grey placeholder, not a real value. */
                heightEl.value = '';
                heightEl.placeholder = roomObj.room.roomHeight ? String(round(Number(roomObj.room.roomHeight))) : '';
            }
        }

        /* Room name is editable PER ROOM for both part types; the size inputs stay disabled. */
        const nameEl = document.querySelector<HTMLInputElement>('#roomName');
        if (nameEl) {
            nameEl.value = String(activeRoomPartItem.data_labelField || '');
            nameEl.disabled = false;
        }
    }

    if (!activeRoomPartItem || !isZoomedIntoBoxRoomPart()) {
        return;
    }

    const item = activeRoomPartItem;

    const widthEl = document.querySelector<HTMLInputElement>('#roomWidth');
    if (widthEl && item.width) widthEl.value = String(round(Number(item.width)));

    const lengthEl = document.querySelector<HTMLInputElement>('#roomLength');
    if (lengthEl && item.height) lengthEl.value = String(round(Number(item.height)));
}

/* Zoomed-in Room tab name edits write the Room Part's label (either part type), not the floor name. */
function setActiveRoomPartLabel(text: string) {
    if (!isRoomSubMode() || !activeRoomPartItem) return;
    activeRoomPartItem.data_labelField = text;
    const node = stage.findOne('#' + activeRoomPartItem.id);
    if (node) node.data_labelField = text;
}

/* Zoomed-in "Room notes" edits write the Room Part's data_roomNotes (either part type). */
function setActiveRoomPartNotes(text: string) {
    if (!isRoomSubMode() || !activeRoomPartItem) return;
    const cleaned = DOMPurify.sanitize(text).trim();
    if (cleaned) {
        activeRoomPartItem.data_roomNotes = cleaned;
    } else {
        delete activeRoomPartItem.data_roomNotes;
    }
    const node = stage.findOne('#' + activeRoomPartItem.id);
    if (node) node.data_roomNotes = cleaned || null;
}

/* Zoomed-in "Update Room" button: saves the per-room fields (name, notes, software) — the floor Update button is hidden here. */
function updateActiveRoomPartFields() {
    if (!isRoomSubMode() || !activeRoomPartItem) return;

    const nameEl = document.querySelector<HTMLInputElement>('#roomName');
    if (nameEl && !nameEl.disabled) {
        setActiveRoomPartLabel(nameEl.value.replace(/^[\s_]+|[\s_]+$/g, ''));
    }

    const notesEl = document.querySelector<HTMLTextAreaElement>('#roomNotes');
    if (notesEl) setActiveRoomPartNotes(notesEl.value);

    updateRoomDetails(); /* per-room software write + canvasToJson (undo snapshot / share link) */
}

/* Wrapper click guard for the Unit/Width/Length/Height fields, which are locked to the floor while zoomed into a room. */
function roomPartLockedSettingClick() {
    if (!isRoomSubMode()) return;
    alertDialog('Room Floor Plan Mode',
        'Go back to the full floor plan to make changes to this setting.');
}

function drpVideoDeviceChange(firstRun = false) {
    let drpVideoDevice = document.querySelector<HTMLSelectElement>('#drpVideoDevice')!;
    let drpVideoDeviceValue = drpVideoDevice.value;

    if (drpVideoDeviceValue === 'autoselect') {
        let roomLength = Number(document.querySelector<HTMLInputElement>('#roomLength')!.value);

        const selectedUnit = document.querySelector<HTMLSelectElement>('#drpMetersFeet')!.value;
        if (selectedUnit === 'feet' || selectedUnit === 'meters') unit = selectedUnit;

        if (unit === 'feet') {
            roomLength = roomLength / 3.35;
        }

        if (roomLength <= 3.05) {
            drpVideoDevice.value = 'roomBar';
        }
        else if (roomLength <= 6.05) {
            drpVideoDevice.value = 'roomBarPro';
        } else if (roomLength <= 9.05) {
            drpVideoDevice.value = 'roomKitEqQuadCam';
        } else {
            drpVideoDevice.value = 'roomKitEqQuadPtz4k';
        }
    }

    videoDevices.forEach((device) => {
        if (device.id === drpVideoDevice.value) {

            document.querySelector<HTMLInputElement>('#wideFOV')!.value = String(device.wideHorizontalFOV);
            document.querySelector<HTMLInputElement>('#teleFOV')!.value = String(device.teleHorizontalFOV);
            document.querySelector<HTMLInputElement>('#onePersonZoom')!.value = String(device.onePersonZoom);
            document.querySelector<HTMLInputElement>('#twoPersonZoom')!.value = String(device.twoPersonZoom);
        }
    })

    if (firstRun) {
        drawRoom(true, true);
    }

}

function defaultUnitChange(e: Event) {
    if (e.target instanceof HTMLInputElement && e.target.checked) {
        setItemForLocalStorage('useDefaultUnitCheckBox', 'true');
    } else {
        setItemForLocalStorage('useDefaultUnitCheckBox', 'false');
    }
    saveToUndoArray();
}

function showDisplayCoverage4x(e: Event) {
    if (e.target instanceof HTMLInputElement && e.target.checked) {
        setItemForLocalStorage('showDisplayCoverage4x', 'true');
    } else {
        setItemForLocalStorage('showDisplayCoverage4x', 'false');
    }

    let displayCoverage4xs = displayDistanceCoverage.find('.displayCoverage4x');

    displayCoverage4xs.forEach(displayCoverage => {
        if (e.target instanceof HTMLInputElement && e.target.checked) {
            displayCoverage.show();
        } else {
            displayCoverage.hide();
        }
    });

}

function showTiltSlant(e: Event) {
    if (e.target instanceof HTMLInputElement && e.target.checked) {
        setItemForLocalStorage('showTiltSlant', 'true');
    } else {
        setItemForLocalStorage('showTiltSlant', 'false');
    }

    updateFormatDetailsUpdate();
}

function convertDefaultWallsOff(e: Event) {
    if (e.target instanceof HTMLInputElement && e.target.checked) {
        setItemForLocalStorage('convertDefaultWallsOff', 'true');
    } else {
        setItemForLocalStorage('convertDefaultWallsOff', 'false');
    }
}

function updateRemoveDefaultWallsCheckBox() {
    const ws = activeDefaultWallsWorkspace();
    document.querySelector<HTMLInputElement>('#removeDefaultWallsCheckBox')!.checked = Boolean(ws.removeDefaultWalls);
    document.querySelector<HTMLInputElement>('#removeDefaultWallsCheckBox2')!.checked = Boolean(ws.removeDefaultWalls);
    document.querySelector<HTMLInputElement>('#removeDefaultWallsCheckBox3')!.checked = Boolean(ws.removeDefaultWalls);

    document.querySelector<HTMLInputElement>('#addCeilingCheckBox')!.checked = Boolean(currentCanvasRoomState().workspace.addCeiling);

    /* save until next year

    if (roomObj.workspace.theme === 'christmas') {
        document.querySelector<HTMLInputElement>('#changeThemeCheckBox')!.checked = true;
    } else {
        document.querySelector<HTMLInputElement>('#changeThemeCheckBox')!.checked = false;
    }

    */

    if (ws.removeDefaultWalls === false) {
        document.querySelector<HTMLInputElement>('#addCeilingCheckBox')!.checked = true;

        document.getElementById('addCeilingDiv')!.style.display = 'none';
        document.getElementById('addCeilingAutoDiv')!.style.display = '';
        document.getElementById('defaultWallSettings')!.style.display = "";

    } else {
        document.querySelector<HTMLInputElement>('#addCeilingCheckBox')!.disabled = false;
        document.getElementById('defaultWallSettings')!.style.display = "none";
        document.getElementById('addCeilingDiv')!.style.display = '';
        document.getElementById('addCeilingAutoDiv')!.style.display = 'none';
    }

}

function removeDefaultWallsChange(e: Event) {
    const ws = activeDefaultWallsWorkspace();
    if (e.target instanceof HTMLInputElement && e.target.checked) {
        ws.removeDefaultWalls = true;
    } else {
        ws.removeDefaultWalls = false;
    }

    updateRemoveDefaultWallsCheckBox();

    zoomInOut('reset');
    drawRoom(false, true, false);


}

function btnWallSelected(wallSelected: DefaultWallName) {

    currentDefaultWall = wallSelected;

    updateDefaultWallsMenu(wallSelected);

}

function updateBtnWallUpateMenu(wallSelected: DefaultWallName) {
    defaultWallNames.forEach(wall => {
        document.getElementById(wall)!.setAttribute('aria-pressed', String(wall === wallSelected));
    });
}

function updateDefaultWallsMenuAndCanvas() {

    let wall = currentDefaultWall;
    let wallType = document.querySelector<HTMLSelectElement>('#drpWallType')!.value;
    let accousticTreatment = document.querySelector<HTMLInputElement>('#acousticTreatment')!.checked;
    let surfaces = activeDefaultWallsSurfaces();

    surfaces[wall].type = wallType;
    surfaces[wall].acousticTreatment = accousticTreatment;

    if (wallType === 'window') {
        delete surfaces[wall].door;
    } else {
        //      roomObj.roomSurfaces[wall].door = defaultWallDoor || 'none';

    }

    canvasToJson();

    updateDefaultWallTypeOnCanvas(wall);
    insertDefaultDoorsOnCanvas();
    drawRoomPartDefaultWallsPreviews(); /* odd-rotated zoomed-in rooms render walls via the preview, not the native rects */
    updateDefaultWallsMenu(wall);


}

/* roomSurfaces = leftwall, rightwall, videowall or backwall */
function updateDefaultWallsMenu(event: Event | DefaultWallName) {

    let wall;
    let rotateSelectionDiv = 0;
    let doorSelectionDiv = document.getElementById('doorSelectionDiv')!;
    let doorNoneDiv = document.getElementById('doorNone')!;
    const selection = typeof event === 'string' ? event
        : event.target instanceof HTMLSelectElement ? event.target.value : undefined;
    wall = defaultWallNames.find(name => name === selection);
    if (!wall) return;

    currentDefaultWall = wall;
    let surfaces = activeDefaultWallsSurfaces();
    document.querySelector<HTMLSelectElement>('#drpWallType')!.value = String(surfaces[wall].type);
    document.querySelector<HTMLInputElement>('#acousticTreatment')!.checked = Boolean(surfaces[wall].acousticTreatment);

    if (wall === 'backwall') {
        rotateSelectionDiv = 0;
    }
    else if (wall === 'rightwall') {
        rotateSelectionDiv = 90;
    } else if (wall === 'videowall') {
        rotateSelectionDiv = 180;
    } else if (wall === 'leftwall') {
        rotateSelectionDiv = 270;
    }

    doorSelectionDiv.style.transform = `rotate(-${rotateSelectionDiv}deg)`;
    doorNoneDiv.style.transform = `rotate(${rotateSelectionDiv}deg)`;

    if (isZoomedIntoBoxRoomPart()) {
        /* Per-room walls have no door option — hidden entirely. */
        document.getElementById('pickDoorSelection')!.style.display = 'none';
        document.getElementById('noDoorSelectionDiv')!.style.display = 'none';
    } else if (surfaces[wall].type === 'window') {
        document.getElementById('pickDoorSelection')!.style.display = 'none';
        document.getElementById('noDoorSelectionDiv')!.style.display = '';
    } else {
        document.getElementById('pickDoorSelection')!.style.display = '';
        document.getElementById('noDoorSelectionDiv')!.style.display = 'none';
    }



    updateBtnWallUpateMenu(wall);


    showSelectedWallDoorMenu(surfaces[wall].door || 'none');


}

function doorSelected(door: string) {
    let surfaces = activeDefaultWallsSurfaces();
    if (door === 'none') {
        delete surfaces[currentDefaultWall].door;
    } else {
        surfaces[currentDefaultWall].door = door;
    }

    updateDefaultWallsMenuAndCanvas();

}

function showSelectedWallDoorMenu(doorLocation: string) {


    ['leftDoor', 'rightDoor', 'centerDoor'].forEach(door => {

        let location = door.replace('Door', '');
        if (location === doorLocation) {
            document.getElementById(door)!.classList.add('doorSelected');

        } else {
            document.getElementById(door)!.classList.remove('doorSelected');
        }

    })

    if (doorLocation === 'none') {
        document.getElementById('doorNone')!.classList.add('noDoorSelected');
    }
    else {
        document.getElementById('doorNone')!.classList.remove('noDoorSelected');
    }


}

function updateDefaultWallTypeOnCanvas(defaultWallName: DefaultWallName) {
    let defaultWall = stage.findOne('.' + defaultWallName);


    if (!defaultWall) {
        console.info('Default wall name not found', defaultWallName);
        return;
    }


    let type = activeDefaultWallsSurfaces()[defaultWallName].type;

    if (type === 'regular') {
        defaultWall.fillPatternImage(null);
        defaultWall.fill('#cccccc');
    }
    else if (type === 'glass') {
        defaultWall.fillPatternImage(null);
        defaultWall.fill('lightblue');
    } else if (type === 'window') {
        applyWindowPatternToRect(defaultWall);
    }


}

function insertDefaultDoorsOnCanvas() {
    /* first delete all existing doors, then create */

    /* Room sub-mode uses the active room's bounding box (see drawOutsideWall). */
    let roomWidth = Number(activeRoomWidth);
    let roomLength = Number(activeRoomLength);

    let leftRightOffset = 1.47 * scale;

    let doorWidth = Number(allDeviceTypes['doorLeft'].width) / 1000 * scale;
    let doorDepth = Number(allDeviceTypes['doorLeft'].depth) / 1000 * scale;
    let wallWidth = 0.11 * scale;

    if (roomObj.unit === 'meters') {
        leftRightOffset = leftRightOffset / 3.28084;
    } else {
        doorWidth = doorWidth * 3.28084;
        doorDepth = doorDepth * 3.28084;
        wallWidth = wallWidth * 3.28084;
    }

    const imageOffset = doorDepth;

    let groupOuterWall = stage.findOne('#groupOuterWall');

    let existingDoors = stage.find('.defaultDoorFamily');
    /* destroy existing doors */
    for (let i = existingDoors.length - 1; i >= 0; i--) {
        existingDoors[i].x(-200);
        existingDoors[i].y(-200);
        existingDoors[i].hide();
        existingDoors[i].destroy();
    }

    defaultWallNames.forEach(wallType => {
        let doorRightImg = 'doorRight-top.png';
        let doorLeftImg = 'doorLeft-top.png';
        let x: number | undefined, y: number | undefined;

        let img = doorRightImg;

        let wallSurface = activeDefaultWallsSurfaces()[wallType];
        if (wallSurface.door && wallSurface.door != 'none') {
            let rotation = 0;
            let door = wallSurface.door;


            if (wallType === 'leftwall') {
                rotation = 90;
                x = pxOffset + imageOffset - wallWidth;

                if (door === 'left') {
                    y = pyOffset + (roomLength * scale) - leftRightOffset - doorWidth;
                }
                else if (door === 'right') {
                    img = doorLeftImg;
                    y = pyOffset + leftRightOffset;
                }
                else {
                    img = doorLeftImg;
                    y = pyOffset + - doorWidth / 2 + (roomLength * scale) / 2;
                }

            }
            else if (wallType === 'rightwall') {
                rotation = 270;
                x = pxOffset + (roomWidth * scale) - imageOffset + wallWidth;

                if (door === 'left') {
                    y = pyOffset + leftRightOffset + doorWidth;
                }
                else if (door === 'right') {
                    img = doorLeftImg;
                    y = pyOffset + (roomLength * scale) - leftRightOffset;
                }
                else {
                    img = doorLeftImg;
                    y = pyOffset + doorWidth / 2 + (roomLength * scale) / 2;
                }
            }
            else if (wallType === 'videowall') {
                rotation = 180;
                y = pyOffset + doorDepth - wallWidth;

                if (door === 'left') {
                    x = pxOffset + leftRightOffset - wallWidth + doorWidth;
                }
                else if (door === 'right') {
                    img = doorLeftImg;
                    x = pxOffset + (roomWidth * scale) - leftRightOffset + wallWidth;
                }
                else {
                    img = doorLeftImg;
                    x = pxOffset + doorWidth / 2 + (roomWidth * scale) / 2;
                }

            }
            else if (wallType === 'backwall') {
                rotation = 0;
                y = pyOffset + (roomLength * scale) - doorDepth + wallWidth;

                if (door === 'left') {
                    x = pxOffset + (roomWidth * scale) - leftRightOffset - doorWidth + wallWidth;
                }
                else if (door === 'right') {
                    img = doorLeftImg;
                    x = pxOffset + leftRightOffset - wallWidth;
                }
                else {
                    img = doorLeftImg;
                    x = pxOffset + - doorWidth / 2 + (roomWidth * scale) / 2;
                }

            }


            getCachedImage(VRC.items.imageUrl(img), (imageObj) => {
                const doorShape = new Konva.Image({
                    x: x,
                    y: y,
                    image: imageObj,
                    width: doorWidth,
                    height: doorDepth,
                    id: 'defaultDoor-' + wallType + '-' + door,
                    rotation: rotation,
                    name: 'defaultDoorFamily',
                    opacity: 0.5,
                    listening: false,
                });

                if (typeof groupOuterWall?.add === 'function') groupOuterWall.add(doorShape);
            });


        }





    });



}

// addCeilingChange
function addCeilingChange(e: Event) {
    if (e.target instanceof HTMLInputElement && e.target.checked) {
        currentCanvasRoomState().workspace.addCeiling = true;
    } else {
        currentCanvasRoomState().workspace.addCeiling = false;
    }
    saveToUndoArray();
}

function changeTheme(e: Event) {
    if (e.target instanceof HTMLInputElement && e.target.checked) {
        currentCanvasRoomState().workspace.theme = 'christmas';
    } else {
        currentCanvasRoomState().workspace.theme = 'standard';
    }
    saveToUndoArray();
}

function updateRoomDetails() {
    let roomHeight = document.querySelector<HTMLInputElement>('#roomHeight')!.value;
    let authorVersion = DOMPurify.sanitize(document.querySelector<HTMLInputElement>('#authorVersion')!.value).trim();
    let drpSoftware = document.querySelector<HTMLSelectElement>('#drpSoftware')!.value;

    if (isActiveRoomPart && activeRoomPartItem) {
        /* Height is per-room while zoomed in; blank (or matching the floor default) inherits roomObj.room.roomHeight. */
        const partNodeH = stage.findOne('#' + activeRoomPartItem.id);
        const rh = Number(roomHeight);
        if (roomHeight !== '' && isFinite(rh) && rh > 0 && rh !== Number(roomObj.room.roomHeight)) {
            activeRoomPartItem.data_roomHeight = rh;
            if (partNodeH) partNodeH.data_roomHeight = rh;
        } else {
            delete activeRoomPartItem.data_roomHeight;
            if (partNodeH) partNodeH.data_roomHeight = null;
        }
    } else if (roomHeight !== '') {
        roomObj.room.roomHeight = Number(roomHeight);
        defaultWallHeight = roomObj.room.roomHeight;
    }

    roomObj.authorVersion = authorVersion;


    if (isActiveRoomPart && activeRoomPartItem) {
        /* Software is per-room while zoomed in (both part types); the design-level default roomObj.software is untouched. */
        const roomSw = (drpSoftware != 'select') ? drpSoftware : '';
        const partNode = stage.findOne('#' + activeRoomPartItem.id);
        if (roomSw) {
            activeRoomPartItem.data_software = roomSw;
            if (partNode) partNode.data_software = roomSw;
        } else {
            delete activeRoomPartItem.data_software;
            if (partNode) partNode.data_software = null;
        }
    } else if (drpSoftware != 'select') {
        roomObj.software = drpSoftware;
    } else {
        roomObj.software = '';
    }

    canvasToJson();
}
