/* Room dimensions, units and default wall controls. */

function addOnBlurUnitInputListener() {


    let inputs = document.querySelectorAll(".unitInput");

    for (var i = 0; i < inputs.length; i++) {

        inputs[i].addEventListener("input", (event) => {
            event.target.value = event.target.value.replace(/[^0-9.inmcft"'-\s\u2018\u2019\u201C\u201D]/i, '');  /* allow the characters in the Regex */
        })

        inputs[i].addEventListener("blur", (event) => {

            /* allow for blank inputs for class allowBlank by not applying convertToUnit */
            if (!(event.target.classList.contains('allowBlank') && event.target.value === '')) {
                event.target.value = convertToUnit(event.target.value);
            }

            if (event.target.classList.contains('updateDrawRoom')) {
                if (event.target.id === 'roomWidth') {
                    roomObj.room.roomWidth = event.target.value;
                }

                if (event.target.id === 'roomLength') {
                    roomObj.room.roomLength = event.target.value;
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

    let fillInputDebounce = null;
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

function updateWidthOfDisplay(inches) {
    if (!isNaN(inches)) {
        let itemWidth = document.getElementById('itemWidth');
        let data_deviceid = document.getElementById('itemType').innerText;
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
            const _dcItem = roomObjItemsMap.get(document.getElementById('itemId').innerText) || {};
            const _a = Number(_dcItem.data_aspectRatio) || DISCAS_DEFAULT_ASPECT;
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

    let inputs = document.querySelectorAll(".numberInput");

    for (var i = 0; i < inputs.length; i++) {
        inputs[i].addEventListener("input", (event) => {
            event.target.value = event.target.value.replace(/[^0-9.]/i, '');
            if (event.target.classList.contains('updateWidthOfDisplay')) {
                updateWidthOfDisplay(Number(event.target.value));
            }
        })

        inputs[i].addEventListener("blur", () => {

            if (!multiUpdateMode) {
                updateItem();
            }
        })
    }

    let degreeInputs = document.querySelectorAll(".degreeInput");

    for (var i = 0; i < degreeInputs.length; i++) {
        degreeInputs[i].addEventListener("input", (event) => {
            event.target.value = event.target.value.replace(/[^0-9.-]/i, '');
        })

        degreeInputs[i].addEventListener("blur", () => {

            if (!multiUpdateMode) {
                updateItem();
            }
        })
    }

    let txtInputs = document.querySelectorAll(".textInput");

    for (var i = 0; i < txtInputs.length; i++) {
        txtInputs[i].addEventListener("input", (event) => {
            event.target.value = event.target.value.replace(/[<]/i, '\uFF1C');  /* don't allow scripting tags be typed, replace with similar unicode. */
            event.target.value = event.target.value.replace(/[>]/i, '\uFF1E');  /* don't allow scripting tags be typed, replace with similar unicode. */
            event.target.value = event.target.value.replace(/[~]/i, '\u301C'); /* tilde ~ is a control character in the URL and is replaced with a similar unicode character */
            if (event.target.id === 'roomName') {
                const cleanedName = event.target.value.replace(/^[\s_]+|[\s_]+$/g, ''); /* trim spaces or _ before sending adding to the roomObj */
                if (isRoomSubMode()) {
                    setActiveRoomPartLabel(cleanedName);
                } else {
                    roomObj.name = cleanedName;
                }
            }
            if (event.target.id === 'roomNotes') {
                setActiveRoomPartNotes(event.target.value);
            }
        })

        txtInputs[i].addEventListener("blur", (event) => {

            if (event.target.value == ' ' && event.target.id === 'labelField2') {
                event.target.value = '{}'; /* set this value so it will delete in the multiItemUpdate*/
            }
            event.target.value = event.target.value.replace(/^[\s_]+|[\s_]+$/g, '');  /* trim spaces or _ */

            event.target.value = event.target.value.replace(/[<]/gi, '\uFF1C');  /* don't allow scripting tags be typed, replace with similar unicode. */
            event.target.value = event.target.value.replace(/[>]/gi, '\uFF1E');  /* don't allow scripting tags be typed, replace with similar unicode. */
            event.target.value = event.target.value.replace(/[~]/gi, '\u301C'); /* tilde ~ is a control character in the URL and is replaced with a similar unicode character */

            if (event.target.id === 'roomName') {
                const cleanedName = event.target.value.replace(/^[\s_]+|[\s_]+$/g, ''); /* trim spaces or _ before sending adding to the roomObj */
                if (isRoomSubMode()) {
                    setActiveRoomPartLabel(cleanedName);
                } else {
                    roomObj.name = cleanedName;
                }
            }

            if (event.target.id === 'roomNotes') {
                setActiveRoomPartNotes(event.target.value);
            }

            if (!multiUpdateMode) {
                updateItem();
            }

        })
    }

}

function updateLabelUnits() {
    let lblUnits = document.querySelectorAll('.unitFeetMeters');

    lblUnits.forEach((lblUnit) => {
        let abbUnit = unit;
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
        convertMetersFeet(true, 'meters')
    } else {
        convertMetersFeet(true, 'feet')
    }

    document.getElementById('roomWidth2').value = roomObj.room.roomWidth;
    document.getElementById('roomLength2').value = roomObj.room.roomLength;

}

function updateFeetMetersToggleBtn() {
    refreshRoomPartToleranceMenu(); /* tolerances are stored in meters; an open popover has to restate them in the new unit */

    let unitPartsFeet = document.querySelectorAll('.btnPartFoot');
    let unitPartsMeters = document.querySelectorAll('.btnPartMeters');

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

function convertItemUnitBasedOnRatio(item, ratio) {

    /* Row of chairs: the count is derived, so capture it before anything moves. See the height rebuild below. */
    const chairRowCount = (isWallChairs(item.data_deviceid) && Number(item.height) > 0)
        ? Math.max(1, Math.floor(Number(item.height) / getChairSpacing(item, roomObj.unit === 'feet' ? 'meters' : 'feet') + WALL_CHAIRS_COUNT_EPSILON))
        : 0;

    if ('x' in item) {
        item.x = item.x * ratio;
    }

    if ('y' in item) {
        item.y = item.y * ratio;
    }

    if ('width' in item) {
        item.width = item.width * ratio;
    }

    if ('height' in item) {
        item.height = item.height * ratio;
    }

    if ('radius' in item) {
        item.radius = item.radius * ratio;
    }

    if ('data_zPosition' in item) {
        item.data_zPosition = round(item.data_zPosition * ratio);
    }

    if ('data_vHeight' in item) {
        item.data_vHeight = round(item.data_vHeight * ratio);
    }

    if ('data_roomHeight' in item && !isNaN(item.data_roomHeight)) {
        item.data_roomHeight = round(item.data_roomHeight * ratio);
    }

    if ('data_eyeLevel' in item && !isNaN(item.data_eyeLevel)) {
        item.data_eyeLevel = round(item.data_eyeLevel * ratio);
    }

    if ('data_speakerRadius' in item && !isNaN(item.data_speakerRadius)) {
        item.data_speakerRadius = round(item.data_speakerRadius * ratio);
    }

    if ('data_speakerEarLevel' in item && !isNaN(item.data_speakerEarLevel)) {
        item.data_speakerEarLevel = round(item.data_speakerEarLevel * ratio);
    }

    if ('data_trapNarrowWidth' in item && !isNaN(item.data_trapNarrowWidth)) {
        item.data_trapNarrowWidth = round(item.data_trapNarrowWidth * ratio);
    }

    if ('data_chairSpacing' in item && !isNaN(item.data_chairSpacing)) {
        item.data_chairSpacing = round(item.data_chairSpacing * ratio);
    }

    /* Spacing rounds to 2dp above but height converted at full precision, so the derived count could fall a whole chair short (6 rendered as 5, and switching back never restored it). Rebuilding height from the captured count keeps the row flush and the count fixed. */
    if (chairRowCount) {
        item.height = round(chairRowCount * getChairSpacing(item, roomObj.unit));
    }

    if ('data_radius2' in item && !isNaN(item.data_radius2)) {
        item.data_radius2 = round(item.data_radius2 * ratio);
    }

    if ('data_firstGridWidth' in item && !isNaN(item.data_firstGridWidth)) {
        item.data_firstGridWidth = round(item.data_firstGridWidth * ratio);
    }
    if ('data_firstGridLength' in item && !isNaN(item.data_firstGridLength)) {
        item.data_firstGridLength = round(item.data_firstGridLength * ratio);
    }
    if ('data_gridWidth' in item && !isNaN(item.data_gridWidth)) {
        item.data_gridWidth = round(item.data_gridWidth * ratio);
    }

    if ('data_gridLength' in item && !isNaN(item.data_gridLength)) {
        item.data_gridLength = round(item.data_gridLength * ratio);
    }

    if (Array.isArray(item.data_customWindows)) {
        item.data_customWindows.forEach(w => {
            ['distFromLeft', 'width', 'height', 'baseZ'].forEach(f => {
                if (f in w && !isNaN(w[f])) w[f] = round(w[f] * ratio);
            });
        });
    }

    if ('tblRectRadiusRight' in item) {
        item.tblRectRadiusRight = round(item.tblRectRadiusRight * ratio);
    }

    if ('tblRectRadius' in item) {
        item.tblRectRadius = round(item.tblRectRadius * ratio);
    }

    if ('points' in item && item.points) {
        item.points.forEach((point, index) => {
            item.points[index] = round(point * ratio);
        });
    }

    return item;

}

function updateButtonRoomDimensions() {
    zoomInOut('reset');
    update();

    document.getElementById("updateButtonId").disabled = true;
    setTimeout(() => {
        document.getElementById("updateButtonId").disabled = false;
    }, 750)
}

/* Room sub-mode: Room tab is read-only, but override the loaded floor values to show THIS room part's name/size. No-op outside Room sub-mode on a rectangular room part. */
function populateRoomTabFromActiveRoomPart() {
    /* Room notes + software are per-room for BOTH part types (boxRoomPart and polyRoom). */
    if (isRoomSubMode() && activeRoomPartItem) {
        const notesEl = document.getElementById('roomNotes');
        if (notesEl) notesEl.value = activeRoomPartItem.data_roomNotes || '';

        const swEl = document.getElementById('drpSoftware');
        if (swEl) {
            swEl.disabled = false;
            /* No per-room value yet: show the inherited floor default. */
            swEl.value = activeRoomPartItem.data_software || roomObj.software || 'select';
        }

        const heightEl = document.getElementById('roomHeight');
        if (heightEl) {
            heightEl.disabled = false;
            if (activeRoomPartItem.data_roomHeight) {
                /* Explicit per-room override: show it as a real value. */
                heightEl.value = round(activeRoomPartItem.data_roomHeight);
                heightEl.placeholder = '';
            } else {
                /* Inherited from the floor: show the floor height as a grey placeholder, not a real value. */
                heightEl.value = '';
                heightEl.placeholder = roomObj.room.roomHeight ? String(round(roomObj.room.roomHeight)) : '';
            }
        }

        /* Room name is editable PER ROOM for both part types; the size inputs stay disabled. */
        const nameEl = document.getElementById('roomName');
        if (nameEl) {
            nameEl.value = activeRoomPartItem.data_labelField || '';
            nameEl.disabled = false;
        }
    }

    if (!isZoomedIntoBoxRoomPart()) {
        return;
    }

    const item = activeRoomPartItem;

    const widthEl = document.getElementById('roomWidth');
    if (widthEl && item.width) widthEl.value = round(item.width);

    const lengthEl = document.getElementById('roomLength');
    if (lengthEl && item.height) lengthEl.value = round(item.height);
}

/* Zoomed-in Room tab name edits write the Room Part's label (either part type), not the floor name. */
function setActiveRoomPartLabel(text) {
    if (!isRoomSubMode() || !activeRoomPartItem) return;
    activeRoomPartItem.data_labelField = text;
    const node = stage.findOne('#' + activeRoomPartItem.id);
    if (node) node.data_labelField = text;
}

/* Zoomed-in "Room notes" edits write the Room Part's data_roomNotes (either part type). */
function setActiveRoomPartNotes(text) {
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

    const nameEl = document.getElementById('roomName');
    if (nameEl && !nameEl.disabled) {
        setActiveRoomPartLabel(nameEl.value.replace(/^[\s_]+|[\s_]+$/g, ''));
    }

    const notesEl = document.getElementById('roomNotes');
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
    let drpVideoDevice = document.getElementById('drpVideoDevice');
    let drpVideoDeviceValue = drpVideoDevice.value;

    if (drpVideoDeviceValue === 'autoselect') {
        let roomLength = Number(document.getElementById('roomLength').value);

        unit = document.getElementById('drpMetersFeet').value;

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

            document.getElementById('wideFOV').value = device.wideHorizontalFOV;
            document.getElementById('teleFOV').value = device.teleHorizontalFOV;
            document.getElementById('onePersonZoom').value = device.onePersonZoom;
            document.getElementById('twoPersonZoom').value = device.twoPersonZoom;
        }
    })

    if (firstRun) {
        drawRoom(true, true);
    }

}

function defaultUnitChange(e) {
    if (e.srcElement.checked) {
        setItemForLocalStorage('useDefaultUnitCheckBox', 'true');
    } else {
        setItemForLocalStorage('useDefaultUnitCheckBox', 'false');
    }
    saveToUndoArray();
}

function showDisplayCoverage4x(e) {
    if (e.srcElement.checked) {
        setItemForLocalStorage('showDisplayCoverage4x', 'true');
    } else {
        setItemForLocalStorage('showDisplayCoverage4x', 'false');
    }

    let displayCoverage4xs = displayDistanceCoverage.find('.displayCoverage4x');

    displayCoverage4xs.forEach(displayCoverage => {
        if (e.srcElement.checked) {
            displayCoverage.show();
        } else {
            displayCoverage.hide();
        }
    });

}

function showTiltSlant(e) {
    if (e.srcElement.checked) {
        setItemForLocalStorage('showTiltSlant', 'true');
    } else {
        setItemForLocalStorage('showTiltSlant', 'false');
    }

    updateFormatDetailsUpdate();
}

function convertDefaultWallsOff(e) {
    if (e.srcElement.checked) {
        setItemForLocalStorage('convertDefaultWallsOff', 'true');
    } else {
        setItemForLocalStorage('convertDefaultWallsOff', 'false');
    }
}

function updateRemoveDefaultWallsCheckBox() {
    const ws = activeDefaultWallsWorkspace();
    document.getElementById('removeDefaultWallsCheckBox').checked = ws.removeDefaultWalls;
    document.getElementById('removeDefaultWallsCheckBox2').checked = ws.removeDefaultWalls;
    document.getElementById('removeDefaultWallsCheckBox3').checked = ws.removeDefaultWalls;

    document.getElementById('addCeilingCheckBox').checked = roomObj.workspace.addCeiling;

    /* save until next year

    if (roomObj.workspace.theme === 'christmas') {
        document.getElementById('changeThemeCheckBox').checked = true;
    } else {
        document.getElementById('changeThemeCheckBox').checked = false;
    }

    */

    if (ws.removeDefaultWalls === false) {
        document.getElementById('addCeilingCheckBox').checked = true;

        document.getElementById('addCeilingDiv').style.display = 'none';
        document.getElementById('addCeilingAutoDiv').style.display = '';
        document.getElementById('defaultWallSettings').style.display = "";

    } else {
        document.getElementById('addCeilingCheckBox').disabled = false;
        document.getElementById('defaultWallSettings').style.display = "none";
        document.getElementById('addCeilingDiv').style.display = '';
        document.getElementById('addCeilingAutoDiv').style.display = 'none';
    }

}

function removeDefaultWallsChange(e) {
    const ws = activeDefaultWallsWorkspace();
    if (e.srcElement.checked) {
        ws.removeDefaultWalls = true;
    } else {
        ws.removeDefaultWalls = false;
    }

    updateRemoveDefaultWallsCheckBox();

    zoomInOut('reset');
    drawRoom(false, true, false);


}

function btnWallSelected(wallSelected) {

    currentDefaultWall = wallSelected;

    updateDefaultWallsMenu(wallSelected);

}

function updateBtnWallUpateMenu(wallSelected) {
    ['leftwall', 'rightwall', 'videowall', 'backwall'].forEach(wall => {
        document.getElementById(wall).setAttribute('aria-pressed', String(wall === wallSelected));
    });
}

function updateDefaultWallsMenuAndCanvas() {

    let wall = currentDefaultWall;
    let wallType = document.getElementById('drpWallType').value;
    let accousticTreatment = document.getElementById('acousticTreatment').checked;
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
function updateDefaultWallsMenu(event) {

    let wall;
    let rotateSelectionDiv = 0;
    let doorSelectionDiv = document.getElementById('doorSelectionDiv');
    let doorNoneDiv = document.getElementById('doorNone');
    if (typeof event === 'string') {
        wall = event;
    }
    else {
        wall = event.target.value;
    }

    currentDefaultWall = wall;
    let surfaces = activeDefaultWallsSurfaces();
    document.getElementById('drpWallType').value = surfaces[wall].type;
    document.getElementById('acousticTreatment').checked = surfaces[wall].acousticTreatment;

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
        document.getElementById('pickDoorSelection').style.display = 'none';
        document.getElementById('noDoorSelectionDiv').style.display = 'none';
    } else if (surfaces[wall].type === 'window') {
        document.getElementById('pickDoorSelection').style.display = 'none';
        document.getElementById('noDoorSelectionDiv').style.display = '';
    } else {
        document.getElementById('pickDoorSelection').style.display = '';
        document.getElementById('noDoorSelectionDiv').style.display = 'none';
    }



    updateBtnWallUpateMenu(wall);


    showSelectedWallDoorMenu(surfaces[wall].door || 'none');


}

function doorSelected(door) {
    let surfaces = activeDefaultWallsSurfaces();
    if (door === 'none') {
        delete surfaces[currentDefaultWall].door;
    } else {
        surfaces[currentDefaultWall].door = door;
    }

    updateDefaultWallsMenuAndCanvas();

}

function showSelectedWallDoorMenu(doorLocation) {


    ['leftDoor', 'rightDoor', 'centerDoor'].forEach(door => {

        let location = door.replace('Door', '');
        if (location === doorLocation) {
            document.getElementById(door).classList.add('doorSelected');

        } else {
            document.getElementById(door).classList.remove('doorSelected');
        }

    })

    if (doorLocation === 'none') {
        document.getElementById('doorNone').classList.add('noDoorSelected');
    }
    else {
        document.getElementById('doorNone').classList.remove('noDoorSelected');
    }


}

function updateDefaultWallTypeOnCanvas(defaultWallName) {
    let defaultWall = stage.findOne('.' + defaultWallName);


    if (!defaultWall) {
        console.info('Default wall name not found', defaultWallName);
        return;
    }


    let type = activeDefaultWallsSurfaces()[defaultWall.name()].type;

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
    let roomWidth = activeRoomWidth;
    let roomLength = activeRoomLength;

    let imageOffset;
    let leftRightOffset = 1.47 * scale;

    let doorWidth = allDeviceTypes['doorLeft'].width / 1000 * scale;
    let doorDepth = allDeviceTypes['doorLeft'].depth / 1000 * scale;
    let wallWidth = 0.11 * scale;

    if (roomObj.unit === 'meters') {
        imageOffset = imageOffset / 3.28084;
        leftRightOffset = leftRightOffset / 3.28084;
    } else {
        doorWidth = doorWidth * 3.28084;
        doorDepth = doorDepth * 3.28084;
        wallWidth = wallWidth * 3.28084;
    }

    imageOffset = doorDepth;

    let groupOuterWall = stage.findOne('#groupOuterWall');

    let existingDoors = stage.find('.defaultDoorFamily');
    /* destroy existing doors */
    for (let i = existingDoors.length - 1; i >= 0; i--) {
        existingDoors[i].x(-200);
        existingDoors[i].y(-200);
        existingDoors[i].hide();
        existingDoors[i].destroy();
    }

    ['leftwall', 'rightwall', 'videowall', 'backwall'].forEach(wallType => {
        let doorRightImg = 'doorRight-top.png';
        let doorLeftImg = 'doorLeft-top.png';
        let x, y;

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

                groupOuterWall.add(doorShape);
            });


        }





    });



}

// addCeilingChange
function addCeilingChange(e) {
    if (e.srcElement.checked) {
        roomObj.workspace.addCeiling = true;
    } else {
        roomObj.workspace.addCeiling = false;
    }
    saveToUndoArray();
}

function changeTheme(e) {
    if (e.srcElement.checked) {
        roomObj.workspace.theme = 'christmas';
    } else {
        roomObj.workspace.theme = 'standard';
    }
    saveToUndoArray();
}

function updateRoomDetails() {
    let roomHeight = document.getElementById('roomHeight').value;
    let authorVersion = DOMPurify.sanitize(document.getElementById('authorVersion').value).trim();
    let drpSoftware = document.getElementById('drpSoftware').value;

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
    } else if (roomHeight != 0 || roomHeight != '') {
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
