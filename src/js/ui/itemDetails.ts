/* Item Details fields, type changes and formatting controls. */

let _pendingTextInsertDeviceid: string | null = null;
let _pendingInsertAttrs: Record<string, unknown> | null = null;

/* Insertion-time text-input modal for wdText / vrcText so the user types text BEFORE the item lands; cancelling aborts the insert. */
function openTextInsertDialog(data_deviceid: string, attrs: EquipmentInsertAttributes) {
    const dlg = document.querySelector<HTMLDialogElement>('#dialogTextInsert');
    const input = document.querySelector<HTMLInputElement>('#textInsertInput');
    if (!dlg || !input) {
        /* Defensive: older HTML without dialog markup — fall back to synchronous insert with the 'Text' placeholder. */
        attrs.data_labelField = attrs.data_labelField || 'Text';
        const fallbackUuid = crypto.randomUUID();
        const item = Object.assign(attrs, { id: fallbackUuid, data_deviceid });
        insertShapeItem(data_deviceid, allDeviceTypes[data_deviceid].parentGroup, attrs, fallbackUuid, true);
        roomObj.items.push(item);
        roomObjItemsMap.set(item.id, item);
        setTimeout(() => { canvasToJson() }, 100);
        canvasToJson();
        return;
    }

    _pendingTextInsertDeviceid = data_deviceid;
    _pendingInsertAttrs = attrs;

    const header = document.getElementById('dialogTextInsertHeader');
    const vrcNote = document.getElementById('textInsertVrcNote');
    if (header) {
        header.innerText = (data_deviceid === 'vrcText')
            ? 'Add VRC Text'
            : 'Add Workspace Designer Text';
    }
    if (vrcNote) {
        vrcNote.style.display = (data_deviceid === 'vrcText') ? '' : 'none';
    }

    input.value = '';
    dlg.showModal();
    /* setTimeout(0) lets <dialog>.showModal finish opening before focus. */
    setTimeout(() => { input.focus(); }, 0);
}

/* dialogTextInsert "Add" handler: sanitize text, store as data_labelField, complete the insert. Empty input falls back to 'Text'; literal "\n" becomes a real newline. */
function confirmTextInsertFromDialog() {
    const input = document.querySelector<HTMLInputElement>('#textInsertInput');
    if (!input) return;
    if (!_pendingTextInsertDeviceid || !_pendingInsertAttrs) {
        /* No pending insert (state cleared or opened elsewhere) — close defensively. */
        closeAllDialogModals();
        return;
    }
    const raw = (input.value || '').trim();
    const sanitized = (typeof DOMPurify !== 'undefined' && DOMPurify && typeof DOMPurify.sanitize === 'function')
        ? (DOMPurify.sanitize(raw) || '')
        : raw;
    /* Same "\\n" → real-newline conversion as updateItem(); JSON/WD export re-escape via JSON.stringify. */
    const cleaned = sanitized.replace(/\\n/g, '\n');

    const data_deviceid = _pendingTextInsertDeviceid;
    const attrs = _pendingInsertAttrs;
    _pendingTextInsertDeviceid = null;
    _pendingInsertAttrs = null;

    attrs.data_labelField = cleaned || 'Text';
    attrs.data_deviceid = data_deviceid;

    const dlg = document.querySelector<HTMLDialogElement>('#dialogTextInsert');
    if (dlg) dlg.close();

    const uuid = crypto.randomUUID();
    const item = Object.assign(attrs, { id: uuid, data_deviceid });
    insertShapeItem(data_deviceid, allDeviceTypes[data_deviceid].parentGroup, attrs, uuid, true);
    roomObj.items.push(item);
    roomObjItemsMap.set(item.id, item);
    setTimeout(() => { canvasToJson() }, 100);
    canvasToJson();
}

/* Reset fill/opacity overrides via updateItem() pipeline. */
function resetFillToDefault() {
    if (!tr || tr.nodes().length !== 1) return;
    const node = tr.nodes()[0];
    if (!node || !node.data_deviceid) return;
    const def = allDeviceTypes[node.data_deviceid];
    if (!def || (!def.configurableColor && !def.wdOpacity)) return;

    const fillEl = document.querySelector<HTMLInputElement>('#itemFill');
    const opEl = document.querySelector<HTMLInputElement>('#itemOpacity');
    if (fillEl) fillEl.value = '#FFFFFF';
    if (opEl) opEl.value = '';
    updateFillSwatch('itemFill', 'itemOpacity', 'itemFillSwatch');

    if (!multiUpdateMode) {
        updateItem();
    }
}

/* Paint an inline fill swatch from its hidden inputs. See notes/COLOR_PICKER.md */
function updateFillSwatch(fillId: string, opacityId: string, swatchId: string) {
    const swatch = document.getElementById(swatchId);
    if (!swatch) return;
    const colorEl = swatch.querySelector<HTMLElement>('.fillSwatchColor');
    if (!colorEl) return;
    const fillEl = document.getElementById(fillId);
    const opEl = document.getElementById(opacityId);
    const hex = (fillEl instanceof HTMLInputElement && fillEl.value) ? fillEl.value : '#FFFFFF';
    let opacity = (opEl instanceof HTMLInputElement && opEl.value !== '') ? Number(opEl.value) : 1;
    if (isNaN(opacity)) opacity = 1;
    colorEl.style.backgroundColor = hex;
    colorEl.style.opacity = String(opacity);
}

/* Lazy-load + open the custom color/opacity popover. See notes/COLOR_PICKER.md */
async function openFillPicker(which: 'item' | 'wall') {
    const isWall = which === 'wall';
    const swatchId = isWall ? 'itemFillSwatch2' : 'itemFillSwatch';
    const swatch = document.getElementById(swatchId);
    const showColor = !swatch || swatch.dataset.showColor !== '0';
    const showOpacity = !swatch || swatch.dataset.showOpacity !== '0';

    await loadScriptOnce(VRC.constants.SCRIPT_COLOR_PICKER);

    window.VRC_openColorPicker!({
        fillId: isWall ? 'itemFill2' : 'itemFill',
        opacityId: isWall ? 'itemOpacity2' : 'itemOpacity',
        swatchId,
        showColor: isWall ? true : showColor,
        showOpacity: isWall ? true : showOpacity,
        onApply: isWall ? undefined : function () {
            if (!multiUpdateMode) updateItem();
        },
    });
}

function setDefaultBlankElements() {
    const elementsWithClass = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(".defaultBlank");

    elementsWithClass.forEach(element => {
        element.value = "";
    });


}

/* Populate the drpColor drop menu if there are Colors for the item.  Colors are for the Workspace Designer */
function populateDrpColor(deviceId: string) {

    document.querySelector<HTMLSelectElement>('#drpColor')!.options.length = 0; /* clear out all previous options */

    document.getElementById('colorDiv')!.style.display = 'none';

    if (/^(?:boardPro|brdPro)\d/.test(deviceId || '')) return;

    let device = allDeviceTypes[deviceId];

    if ('colors' in device && device.colors) {
        document.getElementById('colorDiv')!.style.display = '';

        device.colors.forEach(color => {
            let drpOption = new Option();

            /* determine if the object is a string or an object.  */
            if (typeof (color) === 'string') {
                drpOption.text = color;
                drpOption.value = color;
            } else {
                for (const [key, value] of Object.entries(color)) {
                    drpOption.text = String(value);
                    drpOption.value = key;
                }
            }
            document.querySelector<HTMLSelectElement>('#drpColor')!.add(drpOption, undefined);
        })
    }

}

/* Populate the drpRole drop menu if there are Roles for the item.  Roles are for the Workspace Designer */
function populateDrpRole(deviceId: string) {

    document.querySelector<HTMLSelectElement>('#drpRole')!.options.length = 0; /* clear out all previous options */

    document.getElementById('roleDiv')!.style.display = 'none';

    let device = allDeviceTypes[deviceId];

    if ('roles' in device) {
        document.getElementById('roleDiv')!.style.display = '';

        device.roles?.forEach(role => {
            let drpOption = new Option();
            /* determine if the object is a string or an object.  */
            if (typeof (role) === 'string') {
                drpOption.text = role;
                drpOption.value = role;
            } else {
                for (const [key, value] of Object.entries(role)) {
                    drpOption.text = String(value);
                    drpOption.value = key;
                }
            }
            document.querySelector<HTMLSelectElement>('#drpRole')!.add(drpOption, undefined);
        })

    }
}

/* Populate the drpMount drop menu if there are Mounts for the item.  Mounts are for the Workspace Designer */
function populateDrpMount(deviceId: string) {

    document.querySelector<HTMLSelectElement>('#drpMount')!.options.length = 0; /* clear out all previous options */

    document.getElementById('mountDiv')!.style.display = 'none';

    let device = allDeviceTypes[deviceId];

    if ('mounts' in device) {
        document.getElementById('mountDiv')!.style.display = '';

        device.mounts?.forEach(mount => {
            let drpOption = new Option();
            /* determine if the object is a string or an object.  */
            if (typeof (mount) === 'string') {
                drpOption.text = mount;
                drpOption.value = mount;
            } else {
                for (const [key, value] of Object.entries(mount)) {
                    drpOption.text = String(value);
                    drpOption.value = key;
                }
            }
            document.querySelector<HTMLSelectElement>('#drpMount')!.add(drpOption, undefined);
        })
    }
}

/* used to updateFormatDetailsTab based on the id shown on the webpage */
function updateFormatDetailsUpdate() {
    if (!document.getElementById('itemId')!.innerText.startsWith('Unknown')) {
        updateFormatDetails(document.getElementById('itemId')!.innerText);
    }
}

/* Estimates the top elevation of a display and populates the itemTopElevation text box */
function fillInTopElevationDisplay(shape: PlacedItemRecord | KonvaDrawNode, updateTextBox = true) {
    let zHeightOfDisplay, topElevation, zPosition;
    let defaultDisplayHeight;


    if (shape.data_deviceid === 'display21_9') {
        defaultDisplayHeight = displayHeight21_9 / 1000;
    } else if (shape.data_deviceid === 'display21_9_2') {
        defaultDisplayHeight = displayHeight21_9_2 / 1000;
    }
    else if (/display.*_2$/.test(shape.data_deviceid ?? '')) {
        defaultDisplayHeight = displayHeight_2 / 1000; /* convert to meters */
    } else {
        defaultDisplayHeight = displayHeight / 1000; /* convert to meters */
    }



    if (roomObj.unit === 'feet') {
        defaultDisplayHeight = defaultDisplayHeight * 3.28084;
    }



    zPosition = shape.data_zPosition || 0;

    if (shape.data_deviceid === 'display21_9') {
        zHeightOfDisplay = defaultDisplayHeight * (Number(shape.data_diagonalInches) / diagonalInches21_9);
    } else {
        zHeightOfDisplay = defaultDisplayHeight * (Number(shape.data_diagonalInches) / diagonalInches);
    }

    topElevation = Number(zPosition) + Number(zHeightOfDisplay);

    if (updateTextBox) document.querySelector<HTMLInputElement>('#itemTopElevation')!.value = String(round(topElevation));

    return round(topElevation);
}

/* When in an active room, disable the main menu for the room (which has now become the floor plan) */
function disableRoomSettings(disable = true) {

    ['drpMetersFeet', 'roomWidth', 'roomHeight', 'roomLength', 'drpSoftware', 'authorVersion', 'removeDefaultWallsCheckBox', 'removeDefaultWallsCheckBox3', 'updateButtonId', 'roomName'].forEach(elementId => {
        const element = document.querySelector<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>('#' + elementId);
        if (element) {
            element.disabled = disable;
        }
    })
}

function updateFormatDetails(eventOrShapeId: string | { target: KonvaDrawNode }, updateAutoZvalue = false) {

    if (multiUpdateMode) return;

    let shape: KonvaDrawNode | undefined;

    const itemTopElevationDiv = document.getElementById('itemTopElevationDiv')!;

    multiUpdateMode = false;

    itemTopElevationDiv.style.display = 'none'; /* make this div invisible, only show for video devices or TV displays */

    if (typeof eventOrShapeId === 'string') {
        shape = stage.find('#' + eventOrShapeId)[0];


    } else {
        shape = eventOrShapeId.target;

    }

    if (!shape) return /* escape out of function in case the specific shape or detail does not exist, usually this happens with a new template load */

    if (!shape.data_deviceid) return; /* if the shape does not have a data_deviceid, it was selected incorrectly, escape out */

    if (shape.data_deviceid === 'backgroundImageFloor') return; /* background image is not editable in the format details pane */

    /* Group rerouting (Group > CustomItem > single): clicking a group member swaps `shape` to the Group rect (CustomItem member not also in a Group swaps to the CustomItem rect) so bundle fields show instead of the member's. */
    if (shape.data_groupId && shape.data_deviceid !== 'group' && typeof groupGroupRects !== 'undefined' && groupGroupRects) {
        const bundleId = shape.data_groupId;
        const rectNode = groupGroupRects.find(n => n.data_groupId === bundleId)[0];
        if (rectNode) shape = rectNode;
    } else if (shape.data_customItemId && shape.data_deviceid !== 'customItem' && typeof groupCustomItemRects !== 'undefined' && groupCustomItemRects) {
        const bundleId = shape.data_customItemId;
        const rectNode = groupCustomItemRects.find(n => n.data_customItemId === bundleId)[0];
        if (rectNode) shape = rectNode;
    }

    if (shape.data_deviceid === 'group') {
        /* Re-show itemNameDiv so a later non-group click finds it in its default visible state. */
        const itemNameDiv = document.getElementById('itemNameDiv');
        if (itemNameDiv) itemNameDiv.style.display = '';
        populateGroupDetails(shape);
        return;
    }

    if (shape.data_deviceid === 'customItem') {
        const itemNameDiv = document.getElementById('itemNameDiv');
        if (itemNameDiv) itemNameDiv.style.display = '';
        populateCustomItemDetails(shape);
        return;
    }

    /* Restore visibility of divs the group branch may have hidden, so a
     * normal-item details panel renders correctly after viewing a group. */
    const itemNameDivEl = document.getElementById('itemNameDiv');
    if (itemNameDivEl) itemNameDivEl.style.display = '';

    const { data_deviceid: deviceId } = shape;
    if (!deviceId) return;
    const id = shape.id();


    const parentGroup = shape.getParent()?.name() ?? '';


    document.querySelector<HTMLInputElement>('#itemVheight')!.disabled = false;

    if (['polyRoom', 'boxRoomPart'].includes(deviceId)) {
        document.getElementById('itemLabeldiv')!.textContent = 'Room Name:'
    } else if (isTextItem(deviceId)) {
        document.getElementById('itemLabeldiv')!.textContent = 'Text:'
    } else {
        document.getElementById('itemLabeldiv')!.textContent = 'Item Label:'
    }

    if (isTopLeftAnchoredGroup(parentGroup)) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = false;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = false;
    } else {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;
    }

    /* make execptions for certain tables where only width or length can be changed */
    if (deviceId.startsWith('wall')) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = false;
    }

    if (deviceId.startsWith('tblCurved')) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;
    }

    if (deviceId.startsWith('polyRoom')) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;
    }

    if (deviceId.startsWith('tblSchoolDesk')) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = false;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;
    }

    if (deviceId.startsWith('tblPodium')) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = false;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;
    }

    if (deviceId.startsWith('wallChairs') || deviceId.startsWith('couch')) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = false;
        document.querySelector<HTMLInputElement>('#itemVheight')!.disabled = true;
    }

    if (deviceId.startsWith('sphere')) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = false;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemVheight')!.disabled = true;
    }


    if (deviceId.startsWith('cylinder')) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = false;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemVheight')!.disabled = false;
    }

    /* Ceiling-hung items: the user edits Z (base elevation); Height is derived (ceiling - z) and read-only. */
    if (isCeilingHungItem(deviceId)) {
        document.querySelector<HTMLInputElement>('#itemVheight')!.disabled = true;
    }

    /* wdText/vrcText: width/length/vheight auto-sized by Konva.Label, so disable all (hidden below by the both-disabled collapse rule). */
    if (isTextItem(deviceId)) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemVheight')!.disabled = true;
    }

    /* Dimension Line: measurement IS its length (editable itemLength); itemWidth/itemVheight have no meaning. */
    if (isDimensionLine(deviceId)) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = true;
        document.querySelector<HTMLInputElement>('#itemLength')!.disabled = false;
        document.querySelector<HTMLInputElement>('#itemVheight')!.disabled = true;
    }


    /* if both itemWidth and itemLength are disabled, don't show the row */
    if (deviceId === 'pathShape') {

        document.getElementById('labelPathId')!.style.display = '';
        document.getElementById('itemWidthDiv')!.style.display = 'none';
        document.getElementById('itemLengthDiv')!.style.display = 'none';
        document.getElementById('labelFieldDiv')!.style.display = '';
    } else if (isDimensionLine(deviceId)) {
        /* Dimension Line: show only Length; the rendered label is the live measurement readout (not user-editable), so hide the label field. */
        document.getElementById('itemWidthDiv')!.style.display = 'none';
        document.getElementById('itemLengthDiv')!.style.display = '';
        document.getElementById('labelPathId')!.style.display = 'none';
        document.getElementById('labelFieldDiv')!.style.display = 'none';
    } else {
        document.getElementById('itemWidthDiv')!.style.display = '';
        document.getElementById('itemLengthDiv')!.style.display = '';
        document.getElementById('labelPathId')!.style.display = 'none';
        document.getElementById('labelFieldDiv')!.style.display = '';
    }

    /* Cone: relabel "Width" -> "Radius" and toggle Length/Radius2. The radius value-write happens AFTER the canonical itemWidth assignment below (else it's clobbered). */
    const __widthLabelSpan = document.getElementById('itemWidthLabelText');
    const __radius2Div = document.getElementById('itemRadius2Div');
    if (deviceId === 'cone') {
        if (__widthLabelSpan) __widthLabelSpan.textContent = 'Radius';
        document.getElementById('itemLengthDiv')!.style.display = 'none';
        if (__radius2Div) __radius2Div.style.display = '';
    } else {
        if (__widthLabelSpan) __widthLabelSpan.textContent = 'Width';
        if (__radius2Div) __radius2Div.style.display = 'none';
    }

    /* ceilingGrid: show Grid Width/Length tile-size inputs (Width/Length stay visible). */
    const __gridWidthDiv = document.getElementById('itemGridWidthDiv');
    const __gridLengthDiv = document.getElementById('itemGridLengthDiv');
    const __firstGridWidthDiv = document.getElementById('itemFirstGridWidthDiv');
    const __firstGridLengthDiv = document.getElementById('itemFirstGridLengthDiv');
    if (deviceId === 'ceilingGrid') {
        if (__gridWidthDiv) {
            __gridWidthDiv.style.display = '';
            document.querySelector<HTMLInputElement>('#itemGridWidth')!.value = String(round((Number(shape.data_gridWidth) || 0)));
        }
        if (__gridLengthDiv) {
            __gridLengthDiv.style.display = '';
            document.querySelector<HTMLInputElement>('#itemGridLength')!.value = String(round((Number(shape.data_gridLength) || 0)));
        }
        if (__firstGridWidthDiv) {
            __firstGridWidthDiv.style.display = '';
            const __fgw = Number(shape.data_firstGridWidth) || 0;
            document.querySelector<HTMLInputElement>('#itemFirstGridWidth')!.value = String((__fgw > 0) ? round(__fgw) : '');
        }
        if (__firstGridLengthDiv) {
            __firstGridLengthDiv.style.display = '';
            const __fgl = Number(shape.data_firstGridLength) || 0;
            document.querySelector<HTMLInputElement>('#itemFirstGridLength')!.value = String((__fgl > 0) ? round(__fgl) : '');
        }
    } else {
        if (__gridWidthDiv) __gridWidthDiv.style.display = 'none';
        if (__gridLengthDiv) __gridLengthDiv.style.display = 'none';
        if (__firstGridWidthDiv) __firstGridWidthDiv.style.display = 'none';
        if (__firstGridLengthDiv) __firstGridLengthDiv.style.display = 'none';
    }

    if (document.querySelector<HTMLInputElement>('#itemWidth')!.disabled === true && document.querySelector<HTMLInputElement>('#itemLength')!.disabled === true && !(deviceId === 'polyRoom')) {
        document.getElementById('itemWidthLengthDiv')!.style.display = 'none';
    } else {
        document.getElementById('itemWidthLengthDiv')!.style.display = '';
    }


    let item = roomObjItemsMap.get(id);

    if (!item) return;

    if (!item.data_deviceid) {
        console.info('No data_deviceid found in item: ', item);
        return;
    }
    const itemDeviceId = item.data_deviceid;
    let x: number, y: number;

    if (isTopLeftAnchoredGroup(parentGroup)) {
        x = shape.x();
        y = shape.y();

    } else {
        let xy = getNodeCenter(shape);
        x = xy.x;
        y = xy.y;
    }

    if (testOffset) {
        document.getElementById('itemOffsetDiv')!.style.display = '';
    }

    if ('data_diagonalInches' in item && !itemDeviceId.match(/brdPro|boardPro|webexDesk|certifiedDisplay/)) {
        document.getElementById('itemDiagonalTvDiv')!.style.display = '';
        document.querySelector<HTMLInputElement>('#itemDiagonalTv')!.value = String(shape.data_diagonalInches);
        itemTopElevationDiv.style.display = '';
        if (parentGroup === 'displays') {
            fillInTopElevationDisplay(shape);
        }

    } else {
        document.getElementById('itemDiagonalTvDiv')!.style.display = 'none';

    }

    /* certifiedDisplay: show the model picker (size locked to model so itemDiagonalTvDiv stays hidden); re-show top-elevation. */
    const certifiedDisplayDiv = document.getElementById('certifiedDisplayDiv');
    if (certifiedDisplayDiv) {
        if (deviceId === 'certifiedDisplay') {
            certifiedDisplayDiv.style.display = '';
            const index = shape.data_certifiedDisplayIndex;
            populateCertifiedDisplaySelect(document.querySelector<HTMLSelectElement>('#certifiedDisplaySelect'),
                typeof index === 'number' || typeof index === 'string' ? index : undefined);
            itemTopElevationDiv.style.display = '';
            if (parentGroup === 'displays') {
                fillInTopElevationDisplay(shape);
            }
        } else {
            certifiedDisplayDiv.style.display = 'none';
        }
    }

    /* displayCustom: surface the DISCAS Settings button. */
    const discasSettingsDiv = document.getElementById('discasSettingsDiv');
    if (discasSettingsDiv) {
        discasSettingsDiv.style.display = (deviceId === 'displayCustom') ? '' : 'none';
    }

    /* Speaker-capable item: surface the Speaker Reach button, same gate as the coverage toolbar button. */
    const speakerReachDiv = document.getElementById('speakerReachDiv');
    if (speakerReachDiv) {
        const spkrDev = allDeviceTypes[deviceId];
        speakerReachDiv.style.display =
            (spkrDev && ('speakerRadius' in spkrDev) && isAudioTestMode()) ? '' : 'none';
    }

    /* wallCustomWindow: surface the Edit Windows button; keep the hidden JSON mirror in sync
     * so an Update-Item click without opening the editor doesn't wipe the array. The mirror
     * tracks EVERY selected item, not just custom window walls: syncing it only for
     * wallCustomWindow left the previous wall's list sitting in the field, and converting a
     * plain wall via the Item-Type dropdown then adopted those windows. */
    const editWindowsDiv = document.getElementById('editWindowsDiv');
    if (editWindowsDiv) {
        editWindowsDiv.style.display = (deviceId === 'wallCustomWindow') ? '' : 'none';
    }
    const cwIn = document.querySelector<HTMLInputElement>('#customWindowsData');
    if (cwIn) cwIn.value = JSON.stringify(shape.data_customWindows || []);

    /* displayCustom: Image Aspect Ratio dropdown, mirrors discasAspectSelect in the DISCAS dialog. */
    const itemDiscasAspectDiv = document.getElementById('itemDiscasAspectDiv');
    if (itemDiscasAspectDiv) {
        if (deviceId === 'displayCustom') {
            itemDiscasAspectDiv.style.display = '';
            document.querySelector<HTMLSelectElement>('#itemDiscasAspectSelect')!.value = String(Number(shape.data_aspectRatio) || DISCAS_DEFAULT_ASPECT);
        } else {
            itemDiscasAspectDiv.style.display = 'none';
        }
    }



    if ('wideHorizontalFOV' in allDeviceTypes[itemDeviceId]) {

        itemTopElevationDiv.style.display = '';

        let deviceVertHeight = Number(allDeviceTypes[itemDeviceId].height) / 1000; /* device height in meters */

        if (roomObj.unit === 'feet') {
            deviceVertHeight = deviceVertHeight * 3.28084;
        }

        const zPosition = shape.data_zPosition || 0;
        const topElevation = typeof zPosition === 'string'
            ? Number(zPosition + deviceVertHeight)
            : zPosition + deviceVertHeight;
        document.querySelector<HTMLInputElement>('#itemTopElevation')!.value = String(round(topElevation));


    }



    if (deviceId === 'tblRect') {
        document.getElementById('tblRectRadiusRow')!.style.display = '';
        document.getElementById('tblRectRadiusDiv')!.style.display = '';
        document.getElementById('tblRectRadiusRightDiv')!.style.display = '';
    } else {
        document.getElementById('tblRectRadiusRow')!.style.display = 'none';
        document.getElementById('tblRectRadiusDiv')!.style.display = 'none';
        document.getElementById('tblRectRadiusRightDiv')!.style.display = 'none';
    }

    if (deviceId === 'tblTrap') {
        document.getElementById('trapNarrowWidthDiv')!.style.display = '';
    } else {
        document.getElementById('trapNarrowWidthDiv')!.style.display = 'none';
    }

    /* Distance between Center of Chairs — wallChairs-family only. */
    const __isWallChairsRow = isWallChairs(deviceId);
    const chairSpacingDiv = document.getElementById('chairSpacingDiv');
    if (chairSpacingDiv) {
        chairSpacingDiv.style.display = __isWallChairsRow ? '' : 'none';
    }

    /* Number of Chairs (wallChairs-family only) — UX translation of item.height (the row's length stays source of truth). */
    const numChairsDiv = document.getElementById('numChairsDiv');
    if (numChairsDiv) {
        numChairsDiv.style.display = __isWallChairsRow ? '' : 'none';
    }
    if (__isWallChairsRow) {
        document.getElementById('itemWidthLengthDiv')!.style.display = 'none';
    }

    /* ceilingGrid excluded: Z alone is the grid plane height (a stored data_vHeight would silently raise the plane by z + vHeight on WD export). */
    if ((deviceId.startsWith('wall') || deviceId.startsWith('column') || isTopLeftAnchoredGroup(parentGroup)) && deviceId !== 'ceilingGrid') {
        document.getElementById('itemVheightDiv')!.style.display = '';
    } else {
        document.getElementById('itemVheightDiv')!.style.display = 'none';
    }

    if ((deviceId.startsWith('wall') || deviceId.startsWith('column') || deviceId === 'cylinder' || deviceId === 'cone') && !deviceId.startsWith('wallChairs')) {
        const itemVheight = document.querySelector<HTMLInputElement>('#itemVheight')!;
        let defaultHeight = defaultWallHeight;


        if (unit === 'feet') {
            defaultHeight = round(defaultHeight * 3.28084);
        } else {
            defaultHeight = round(defaultHeight);
        }

        if (document.querySelector<HTMLInputElement>('#roomHeight')!.value) {
            defaultHeight = Number(document.querySelector<HTMLInputElement>('#roomHeight')!.value);
        }

        itemVheight.placeholder = String(round(defaultHeight));

    } else {
        const itemVheight = document.querySelector<HTMLInputElement>('#itemVheight')!;
        itemVheight.placeholder = '';

    }

    document.querySelector<HTMLInputElement>('#itemX')!.value = String(round((x - pxOffset) / scale));

    document.querySelector<HTMLInputElement>('#itemY')!.value = String(round((y - pyOffset) / scale));

    document.getElementById('itemId')!.innerText = item.id;

    document.getElementById('itemType')!.innerText = itemDeviceId;

    document.getElementById('itemGroup')!.innerText = parentGroup;

    populateDrpRole(itemDeviceId);

    populateDrpColor(itemDeviceId);

    populateDrpMount(itemDeviceId);

    if (isRecord(item.data_role)) {
        document.querySelector<HTMLSelectElement>('#drpRole')!.value = String(item.data_role.value);
    }


    if (isRecord(item.data_color)) {
        document.querySelector<HTMLSelectElement>('#drpColor')!.value = String(item.data_color.value);
    }

    if (isRecord(item.data_model)) {
        const model = document.querySelector<HTMLSelectElement>('#drpModel');
        if (model) model.value = String(item.data_model.value);
    }


    if (isRecord(item.data_mount)) {
        document.querySelector<HTMLSelectElement>('#drpMount')!.value = String(item.data_mount.value);
    }

    if ('name' in item || allDeviceTypes[itemDeviceId].name) {
        const itemNameSelect = document.querySelector<HTMLSelectElement>('#itemName')!;
        itemNameSelect.options.length = 0;

        if (allDeviceTypes[itemDeviceId].name) {
            item.name = allDeviceTypes[itemDeviceId].name.replace(/\*\*$/, "").replace(/^_/, "");
        }

        const newOption = new Option(String(item.name), itemDeviceId);
        itemNameSelect.add(newOption);
        itemNameSelect.value = itemDeviceId;

        updateDevicesDropDown(itemNameSelect, itemDeviceId);


    } else {

        document.querySelector<HTMLSelectElement>('#itemName')!.value = '';
    }

    if ('width' in item) {
        document.querySelector<HTMLInputElement>('#itemWidth')!.value = String(round(shape.width() / scale));
    } else {
        document.querySelector<HTMLInputElement>('#itemWidth')!.value = '0';
    }

    if ('height' in item) {
        document.querySelector<HTMLInputElement>('#itemLength')!.value = String(round(shape.height() / scale));
    } else {
        document.querySelector<HTMLInputElement>('#itemLength')!.value = '0';
    }

    /* Dimension Line: itemLength surfaces the measurement, stored as shape.width(); shape.height() is the auto tag height. Override the generic populate above. */
    if (isDimensionLine(deviceId)) {
        document.querySelector<HTMLInputElement>('#itemLength')!.value = String(round(shape.width() / scale));
    }

    /* Cone value-write: runs after the canonical itemWidth assignment. item.width is the diameter; Radius input shows width/2, updateItem() doubles back. */
    if (deviceId === 'cone') {
        const __wInput = document.querySelector<HTMLInputElement>('#itemWidth');
        if (__wInput) __wInput.value = String(round(Number(__wInput.value || 0) / 2));
        const __radius2Input = document.querySelector<HTMLInputElement>('#itemRadius2');
        if (__radius2Input) {
            const __r2 = (shape.data_radius2 != null) ? Number(shape.data_radius2) : 0;
            __radius2Input.value = String(round(__r2));
        }
    }

    if ('rotation' in shape.attrs) {
        item.rotation = round(shape.rotation(), -1);
        document.querySelector<HTMLInputElement>('#itemRotation')!.value = String(item.rotation);
    }

    if ('data_zPosition' in shape) {
        document.querySelector<HTMLInputElement>('#itemZposition')!.value = String(shape.data_zPosition ?? '');
    } else {
        document.querySelector<HTMLInputElement>('#itemZposition')!.value = "";
    }

    /* Room Parts (boxRoomPart/polyRoom) never support tilt/lean — hide controls like videoDevices. */
    const isRoomPartShape = ['polyRoom', 'boxRoomPart'].includes(deviceId);

    if (document.querySelector<HTMLInputElement>('#showTiltSlantCheckBox')!.checked === true && parentGroup != 'videoDevices' && !isRoomPartShape) {
        document.getElementById('itemTiltSlantDiv')!.style.display = '';
        document.getElementById('itemTiltDiv')!.style.display = '';
        document.getElementById('itemSlantDiv')!.style.display = '';
    }
    else {
        document.getElementById('itemTiltDiv')!.style.display = 'none';
        document.getElementById('itemTiltDiv')!.style.display = 'none';
        document.getElementById('itemTiltSlantDiv')!.style.display = 'none';
    }

    if (!isRoomPartShape && (item.data_tilt || item.data_slant)) {
        document.getElementById('itemTiltDiv')!.style.display = '';
        document.getElementById('itemSlantDiv')!.style.display = '';
        document.getElementById('itemTiltSlantDiv')!.style.display = '';
    }

    if (item.data_tilt) {
        document.querySelector<HTMLInputElement>('#itemTilt')!.value = String(Math.round(Number(item.data_tilt) * 10) / 10);
    } else {
        document.querySelector<HTMLInputElement>('#itemTilt')!.value = "";
    }


    if (item.data_slant) {
        document.querySelector<HTMLInputElement>('#itemSlant')!.value = String(Math.round(Number(item.data_slant) * 10) / 10);
    } else {
        document.querySelector<HTMLInputElement>('#itemSlant')!.value = "";
    }


    if (typeof item.data_labelField === 'string' && item.data_labelField && item.data_labelField.trim() !== '{}') {

        if (deviceId === 'pathShape') {

            let pathLabel = parsePathShapeLabelFieldJson(item);

            document.querySelector<HTMLInputElement>('#labelField')!.value = pathLabel.label.trim();
            document.querySelector<HTMLInputElement>('#labelPath')!.value = pathLabel.path.trim();

        } else if (isTextItem(deviceId)) {
            /* Mirror of updateItem's "\n" ↔ real-newline conversion: show literal "\n" in the single-line input. */
            document.querySelector<HTMLInputElement>('#labelField')!.value =
                item.data_labelField.replace(/\n/g, '\\n');
        } else {
            document.querySelector<HTMLInputElement>('#labelField')!.value = item.data_labelField;
        }


    } else {
        document.querySelector<HTMLInputElement>('#labelField')!.value = "";
    }

    if ('data_trapNarrowWidth' in item && (item.data_trapNarrowWidth === 0 || item.data_trapNarrowWidth)) {
        document.querySelector<HTMLInputElement>('#trapNarrowWidth')!.value = String(item.data_trapNarrowWidth);
    } else {
        document.querySelector<HTMLInputElement>('#trapNarrowWidth')!.value = String((roomObj.unit === 'feet') ? 2.5 : 0.75);
    }

    /* Distance between Center of Chairs (wallChairs). Empty input shows the default as a placeholder without committing it. */
    const itemChairSpacing = document.querySelector<HTMLInputElement>('#itemChairSpacing');
    if (itemChairSpacing) {
        const defaultSpacing = (roomObj.unit === 'feet')
            ? DEFAULT_CHAIR_SPACING_FEET
            : round(DEFAULT_CHAIR_SPACING_METERS);
        if ('data_chairSpacing' in item && item.data_chairSpacing != null) {
            itemChairSpacing.value = String(item.data_chairSpacing);
        } else {
            itemChairSpacing.value = '';
        }
        itemChairSpacing.placeholder = String(defaultSpacing);
    }

    /* Number of Chairs (wallChairs only) — derived from the node's LIVE height (not stale item.height) so the count tracks the live drag. Math.floor + epsilon mirrors layoutWallChairsChildren()'s slot-count formula. */
    const itemNumChairs = document.querySelector<HTMLInputElement>('#itemNumChairs');
    if (itemNumChairs && isWallChairs(itemDeviceId)) {
        const spacing = getChairSpacing(shape, roomObj.unit);
        const liveHeightUnits = (shape.height() || 0) / scale;
        const count = Math.max(1, Math.floor(liveHeightUnits / spacing + WALL_CHAIRS_COUNT_EPSILON));
        itemNumChairs.value = String(count);
    }

    if (isCeilingHungItem(itemDeviceId)) {
        /* Derived height, read-only: ceiling height minus the stored base elevation. */
        document.querySelector<HTMLInputElement>('#itemVheight')!.value = String(ceilingPoleDerivedHeight(item.data_zPosition));
    } else if ('data_vHeight' in item && item.data_vHeight) {
        document.querySelector<HTMLInputElement>('#itemVheight')!.value = String(item.data_vHeight);
    } else {
        document.querySelector<HTMLInputElement>('#itemVheight')!.value = "";
    }


    if ('cornerRadius' in shape.attrs) {


        if (Array.isArray(shape.attrs.cornerRadius) && shape.attrs.cornerRadius.length > 0) {

            document.querySelector<HTMLInputElement>('#tblRectRadius')!.value = String(round(Number(shape.attrs.cornerRadius[2]) / scale));

            if (shape.attrs.cornerRadius[2] === shape.attrs.cornerRadius[0]) {
                document.querySelector<HTMLInputElement>('#tblRectRadiusRight')!.value = '';
            } else {
                document.querySelector<HTMLInputElement>('#tblRectRadiusRight')!.value = String(round(Number(shape.attrs.cornerRadius[0]) / scale));
            }
        } else {
            document.querySelector<HTMLInputElement>('#tblRectRadius')!.value = '';
            document.querySelector<HTMLInputElement>('#tblRectRadiusRight')!.value = '';
        }
    }
    if (updateAutoZvalue && document.querySelector<HTMLInputElement>('#autoZposition')!.checked === true) {
        changeZheightOfItem(item, shape);
    }

    /* populate layer dropdown for single item */
    populateLayerDropdown('drpItemLayer', item.data_layerId || '0');

    /* wdText/vrcText: surface Font Size + Tilt/Lean, hide inapplicable fields (Konva.Text auto-sizes from text+fontSize). Tilt/Lean export as rotation[0]/rotation[2] for wdText and round-trip verbatim for vrcText. */
    const fontSizeDiv = document.getElementById('itemFontSizeDiv');
    if (fontSizeDiv) {
        /* Z hidden only for dimensionLine; LineWidth/PointerSize row visible only for dimensionLine. The else branch re-asserts defaults (visible-Z, hidden-row). */
        const zDiv = document.getElementById('itemZpositionDiv');
        const lwpsRow = document.getElementById('itemLineWidthPointerSizeRow');
        if (isTextItem(deviceId)) {
            fontSizeDiv.style.display = '';
            const fsInput = document.querySelector<HTMLInputElement>('#itemFontSize');
            const __deviceDef = allDeviceTypes[deviceId];
            const defaultFs = (__deviceDef && __deviceDef.default_fontSize) || 20;
            if (fsInput) {
                fsInput.value = String((shape.data_fontSize != null) ? shape.data_fontSize : defaultFs);
            }

            document.getElementById('itemWidthLengthDiv')!.style.display = 'none';
            document.getElementById('itemDiagonalTvDiv')!.style.display = 'none';
            document.getElementById('itemVheightDiv')!.style.display = 'none';
            document.getElementById('tblRectRadiusRow')!.style.display = 'none';
            document.getElementById('trapNarrowWidthDiv')!.style.display = 'none';
            const __csDivText = document.getElementById('chairSpacingDiv');
            if (__csDivText) __csDivText.style.display = 'none';
            const __ncDivText = document.getElementById('numChairsDiv');
            if (__ncDivText) __ncDivText.style.display = 'none';
            itemTopElevationDiv.style.display = 'none';
            /* Tilt/Lean visibility follows the earlier showTiltSlantCheckBox block; data_tilt/data_slant export for wdText and round-trip for vrcText, and force-show when already non-default. */
            if (zDiv) zDiv.style.display = '';
            if (lwpsRow) lwpsRow.style.display = 'none';
        } else if (isDimensionLine(deviceId)) {
            /* Dimension Line: show Font/Line Width/Pointer Size, hide WD-export fields (VRC-only annotation, arrow always black). Width/Length row stays for editing the measurement via itemLength. */
            fontSizeDiv.style.display = '';
            const ddef = allDeviceTypes['dimensionLine'] || {};
            const fsInput = document.querySelector<HTMLInputElement>('#itemFontSize');
            if (fsInput) {
                const defaultFs = ddef.default_fontSize || 10;
                fsInput.value = String((shape.data_fontSize != null) ? shape.data_fontSize : defaultFs);
            }
            const lwInput = document.querySelector<HTMLInputElement>('#itemLineWidth');
            if (lwInput) {
                const defaultLw = ddef.default_lineWidth || 2;
                lwInput.value = String((shape.data_lineWidth != null) ? shape.data_lineWidth : defaultLw);
            }
            const psInput = document.querySelector<HTMLInputElement>('#itemPointerSize');
            if (psInput) {
                const defaultPs = ddef.default_pointerSize || 10;
                psInput.value = String((shape.data_pointerSize != null) ? shape.data_pointerSize : defaultPs);
            }
            const lwDiv = document.getElementById('itemLineWidthDiv');
            if (lwDiv) lwDiv.style.display = '';
            const psDiv = document.getElementById('itemPointerSizeDiv');
            if (psDiv) psDiv.style.display = '';
            if (lwpsRow) lwpsRow.style.display = '';

            /* Width/Length row stays visible (itemLength enabled, so the collapse rule doesn't fire). */
            document.getElementById('itemWidthLengthDiv')!.style.display = '';
            document.getElementById('itemDiagonalTvDiv')!.style.display = 'none';
            document.getElementById('itemVheightDiv')!.style.display = 'none';
            document.getElementById('tblRectRadiusRow')!.style.display = 'none';
            document.getElementById('trapNarrowWidthDiv')!.style.display = 'none';
            const __csDivDim = document.getElementById('chairSpacingDiv');
            if (__csDivDim) __csDivDim.style.display = 'none';
            const __ncDivDim = document.getElementById('numChairsDiv');
            if (__ncDivDim) __ncDivDim.style.display = 'none';
            itemTopElevationDiv.style.display = 'none';
            document.getElementById('itemTiltSlantDiv')!.style.display = 'none';
            document.getElementById('itemTiltDiv')!.style.display = 'none';
            document.getElementById('itemSlantDiv')!.style.display = 'none';
            /* Dimension Lines are flat 2D — Z has no meaning; hide it (X/Y row collapses to X+Y). */
            if (zDiv) zDiv.style.display = 'none';
        } else {
            fontSizeDiv.style.display = 'none';
            const lwDiv = document.getElementById('itemLineWidthDiv');
            if (lwDiv) lwDiv.style.display = 'none';
            const psDiv = document.getElementById('itemPointerSizeDiv');
            if (psDiv) psDiv.style.display = 'none';
            if (lwpsRow) lwpsRow.style.display = 'none';
            /* Room Parts and Custom Window Walls sit at floor level — per-window elevation lives in the Window Editor, not item-level Z. */
            if (zDiv) zDiv.style.display = (isRoomPartShape || deviceId === 'wallCustomWindow') ? 'none' : '';
        }
    }

    const lineTypeDiv = document.getElementById('itemLineTypeDiv');
    if (lineTypeDiv) {
        const lineTypeDef = allDeviceTypes[deviceId];
        if (lineTypeDef && lineTypeDef.lineTypeOption) {
            lineTypeDiv.style.display = '';
            document.querySelector<HTMLSelectElement>('#drpLineType')!.value = (shape.data_lineType === 'solid') ? 'solid' : 'dotted';
        } else {
            lineTypeDiv.style.display = 'none';
        }
    }

    /* Configurable fill/opacity: populate hidden inputs + swatch. See notes/COLOR_PICKER.md */
    const fillDiv = document.getElementById('fillDiv');
    if (fillDiv) {
        const deviceDef = allDeviceTypes[deviceId];
        if (deviceDef && (deviceDef.configurableColor || deviceDef.wdOpacity)) {
            fillDiv.style.display = '';
            const fillInput = document.querySelector<HTMLInputElement>('#itemFill');
            const opacityInput = document.querySelector<HTMLInputElement>('#itemOpacity');
            const swatch = document.querySelector<HTMLButtonElement>('#itemFillSwatch');
            if (fillInput) {
                fillInput.value = String(shape.data_fill || '#FFFFFF');
            }
            if (opacityInput) {
                opacityInput.value = String((shape.data_opacity == null) ? '' : shape.data_opacity);
            }
            if (swatch) {
                swatch.dataset.showColor = deviceDef.configurableColor ? '1' : '0';
                swatch.dataset.showOpacity = deviceDef.wdOpacity ? '1' : '0';
            }
            updateFillSwatch('itemFill', 'itemOpacity', 'itemFillSwatch');
        } else {
            fillDiv.style.display = 'none';
        }
    }

}

function updateDevicesDropDown(selectElement: HTMLSelectElement, deviceId: string) {
    const choices = VRC.items.replacementOptions!(deviceId, allDeviceTypes);
    selectElement.disabled = choices.length < 2;
    if (choices.length === 0) return;

    selectElement.options.length = 0;
    for (const id of choices) {
        const name = allDeviceTypes[id].name.replace(/\*\*$/, '').replace(/^_/, '');
        selectElement.add(new Option(name, id));
    }
    selectElement.value = deviceId;
}
