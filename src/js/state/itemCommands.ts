/* Insert, edit, delete, select and rotate placed items. */

function requireItemCommandElement<T extends HTMLElement>(id: string, type: new() => T): T {
    const element = document.getElementById(id);
    if (!(element instanceof type)) throw new Error(`Unexpected element #${id}`);
    return element;
}

function addItemToRoomObj(attrs: PlacedItemRecord) {
    if ('x' in attrs && 'y' in attrs && 'id' in attrs && 'data_deviceid' in attrs) {
        roomObj.items.push(attrs);
    } else {
        console.error('Attrs missing x, y, id or data_deviceid');
    }
}

function createTableChairs(table: Pick<PlacedItemRecord, 'x' | 'y' | 'width' | 'height' | 'data_layerId'> & { id?: string }, tableUuid?: string) {
    let baseUuid;
    let chairWidth = 2.35; /* width in feet */
    chairWidth = (roomObj.unit === 'meters') ? chairWidth / 3.28084 : chairWidth;

    let numberOfChairsLength = Math.floor(Number(table.height) / chairWidth);

    let numberOfChairsWidth = Math.floor(Number(table.width) / chairWidth);

    let startingPointY = Number(table.y) + chairWidth / 2 + (Number(table.height) - (numberOfChairsLength * chairWidth)) / 2;

    let startingPointX = Number(table.x) + chairWidth / 2 + (Number(table.width) - (numberOfChairsWidth * chairWidth)) / 2;

    if (table.id !== undefined) {
        baseUuid = table.id;
    }
    else if (tableUuid) {
        baseUuid = tableUuid;
    }
    else {
        baseUuid = crypto.randomUUID();
    }

    const chairLayerId = (table && table.data_layerId) ? table.data_layerId : getDefaultLayerForNewItems();

    for (let i = 0; i < numberOfChairsLength; i++) {
        let chairAttr: PlacedItemRecord = { id: '' };
        chairAttr.x = Number(table.x) - chairWidth / 2.5;
        chairAttr.y = startingPointY + chairWidth * i;
        chairAttr.rotation = -90;
        chairAttr.data_deviceid = 'chair';
        chairAttr.data_layerId = chairLayerId;
        const chairUuid = 'autoChair-L-' + i + '-' + baseUuid;
        chairAttr.id = chairUuid;
        addItemToRoomObj(chairAttr);
        insertItem(chairAttr, chairUuid);
    }

    for (let i = 0; i < numberOfChairsLength; i++) {
        let chairAttr: PlacedItemRecord = { id: '' };
        chairAttr.x = Number(table.x) + Number(table.width) + chairWidth / 2.5;
        chairAttr.y = startingPointY + chairWidth * i;
        chairAttr.rotation = 90;
        chairAttr.data_deviceid = 'chair';
        chairAttr.data_layerId = chairLayerId;
        const chairUuid = 'autoChair-R-' + i + '-' + baseUuid;
        chairAttr.id = chairUuid;
        insertItem(chairAttr, chairUuid);
        addItemToRoomObj(chairAttr);
    }

    for (let i = 0; i < numberOfChairsWidth; i++) {
        let chairAttr: PlacedItemRecord = { id: '' };
        chairAttr.x = startingPointX + chairWidth * i;

        chairAttr.y = Number(table.y) + Number(table.height) + chairWidth / 2.5;

        chairAttr.rotation = 180;
        chairAttr.data_deviceid = 'chair';
        chairAttr.data_layerId = chairLayerId;
        const chairUuid = 'autoChair-H-' + i + '-' + baseUuid;
        chairAttr.id = chairUuid;
        insertItem(chairAttr, chairUuid);
        addItemToRoomObj(chairAttr);
    }

}

function deleteTrNodes(save = true) {

    const copyTrNodes = tr.nodes().slice();

    tr.nodes([]);

    /* Handle Group rect deletions first: delete the rect + all member nodes */
    const groupRectNodes = copyTrNodes.filter(n => n.data_deviceid === 'group');
    if (groupRectNodes.length) {
        groupRectNodes.forEach(rectNode => {
            ungroupItems(rectNode.data_groupId, false /* keepItems=false → hard delete */);
        });
        /* Remove these from copyTrNodes so we don't try to delete them again below */
        const groupIds = new Set(groupRectNodes.map(n => n.data_groupId));
        copyTrNodes.splice(0, copyTrNodes.length, ...copyTrNodes.filter(
            n => n.data_deviceid !== 'group' && !groupIds.has(n.data_groupId)
        ));
    }

    copyTrNodes.forEach(node => {


        /* Group rect: deleting a Group bundle dissolves the group entirely (keepItems=false also wipes members). */
        if (node.data_deviceid === 'group' && node.data_groupId) {
            ungroupItems(node.data_groupId, false);
            return;
        }

        /* CustomItem rect: same as above. */
        if (node.data_deviceid === 'customItem' && node.data_customItemId) {
            ungroupCustomItem(node.data_customItemId, false);
            return;
        }

        /* If this item belongs to a group, remove it from the group membership */
        if (node.data_groupId) {
            const g = getGroupById(node.data_groupId);
            if (g) {
                g.groupMembers = (g.groupMembers || []).filter(id => id !== node.id());
                if ((g.groupMembers || []).length < 2) {
                    ungroupItems(g.groupid, true /* keepItems=true for remaining members */);
                }
            }
            node.data_groupId = null;
        }

        /* Same membership cleanup for customItems. */
        if (node.data_customItemId) {
            const c = getCustomItemById(node.data_customItemId);
            if (c) {
                c.customItemMembers = (c.customItemMembers || []).filter(id => id !== node.id());
                if ((c.customItemMembers || []).length < 2) {
                    ungroupCustomItem(c.customitemid, true);
                }
            }
            node.data_customItemId = null;
        }

        let id = node.id();

        /* Scope coverage/label lookups to their owning Konva.Group, not the whole stage: stage.find() is O(stage descendants) and dominated bulk-delete time (~17 s for 4721 items). */
        let audioShading = microphoneCoverage.findOne('#audio~' + id);
        let speakerShading = speakerCoverage.findOne('#speaker~' + id);
        let videoShading = cameraCoverage.findOne('#fov~' + id);
        let displayShading = displayDistanceCoverage.findOne('#dispDist~' + id);
        let labelText = overlayLabels.findOne('#label~' + id);

        node.destroy();
        if (audioShading) {
            audioShading.destroy();
        }

        if (speakerShading) {
            speakerShading.destroy();
        }

        if (videoShading) {
            videoShading.destroy();
        }

        if (displayShading) {
            displayShading.destroy();
        }
        if (labelText) {

            labelText.destroy();
        }


        /* remove from the roomObj */
        const idx = roomObj.items.findIndex(i => i.id === id);
        if (idx > -1) {
            roomObj.items.splice(idx, 1);
            roomObjItemsMap.delete(id);
            canvasNodesMap.delete(id);
        }

        itemCount--;

    });

    tr.nodes([]);

    /* Deleting a boxRoomPart must also clear its default-walls preview from
     * the overview canvas (the preview group isn't tied to the node). */
    const deletedRoomPart = copyTrNodes.some(n => n.data_deviceid && isRoomPart(n.data_deviceid));
    if (deletedRoomPart && typeof drawRoomPartDefaultWallsPreviews === 'function') {
        drawRoomPartDefaultWallsPreviews();
    }

    /* Deleting the LAST Room Part exits Multi-Room Floor Plan Mode entirely, mirroring the Settings-tab
     * "Turn off" toggle. Called unconditionally after any Room Part delete and NOT gated on the sticky flag:
     * a design that arrived by shareable link is in the mode purely because it HAS Room Parts (the flag does
     * not ride the URL), so gating on the flag left that design wearing the Floor labels with no part left to
     * justify them. applyMultiRoomModeUi() clears the flag itself when there is nothing left. */
    if (deletedRoomPart) {
        applyMultiRoomModeUi();
    }

    enableCopyDelBtn();

    if (save) {

        canvasToJson();
    }
}

function updateMultipleItems() {



    let width = requireItemCommandElement('itemWidth2', HTMLInputElement).value;
    let height = requireItemCommandElement('itemLength2', HTMLInputElement).value;
    let x = requireItemCommandElement('itemX2', HTMLInputElement).value;
    let y = requireItemCommandElement('itemY2', HTMLInputElement).value;
    let labelField = requireItemCommandElement('labelField2', HTMLInputElement).value;

    const rotation = requireItemCommandElement('itemRotation2', HTMLInputElement).value;

    let data_vHeight = requireItemCommandElement('itemVheight2', HTMLInputElement).value;

    let data_labelField = DOMPurify.sanitize(requireItemCommandElement('labelField2', HTMLInputElement).value);

    let data_zPosition = requireItemCommandElement('itemZposition2', HTMLInputElement).value;

    requireItemCommandElement('btnMultiUpdateItemId', HTMLInputElement).disabled = true;


    setTimeout(() => {
        requireItemCommandElement('btnMultiUpdateItemId', HTMLInputElement).disabled = false;

    }, 700);

    tr.nodes().forEach(node => {

        let item = roomObjItemsMap.get(node.id());

        if (item?.data_deviceid) {
            const device = allDeviceTypes[item.data_deviceid];

            {

                let xyUpdated = false;

                if (isNumeric(x) || isNumeric(y)) {
                    xyUpdated = true;
                }



                if (data_labelField && item.data_deviceid !== 'pathShape') {

                    updateLabel(node, { data_labelField: data_labelField });
                }




                if (xyUpdated) {

                    let rotation;
                    if ('rotation' in item && item.rotation) {
                        rotation = item.rotation;
                    } else {
                        rotation = 0;
                    }


                    if (('width' in device)) {

                        let x2, y2;

                        if (isNumeric(x)) {
                            x2 = Number(x);

                        } else {
                            x2 = Number(item.x) - activeRoomX;
                        }


                        if (isNumeric(y)) {
                            y2 = Number(y);

                        } else {
                            y2 = Number(item.y) - activeRoomY;
                        }

                        let pixelX = scale * x2 + pxOffset;
                        let pixelY = scale * y2 + pyOffset;
                        let width = Number(device.width) / 1000 * scale;
                        let height = Number(device.depth) / 1000 * scale;

                        if (roomObj.unit === 'feet') {
                            width = width * 3.28084;
                            height = height * 3.28084;
                        }


                        let cornerXY = findUpperLeftXY({ x: pixelX, y: pixelY, rotation: Number(rotation), width: width, height: height });

                        node.x(cornerXY.x);
                        node.y(cornerXY.y);

                    } else {

                        let x2, y2;
                        const positioned = positionedItem(item);
                        const center = positioned ? getItemCenter(positioned) : { x: NaN, y: NaN };


                        let deltaX = Number(item.x) - center.x;
                        let deltaY = Number(item.y) - center.y;

                        if (isNumeric(x)) {
                            x2 = Number(x) + deltaX;
                        } else {
                            x2 = Number(item.x) - activeRoomX;
                        }

                        if (isNumeric(y)) {
                            y2 = Number(y) + deltaY;
                        } else {
                            y2 = Number(item.y) - activeRoomY;
                        }

                        let pixelX = scale * x2 + pxOffset;
                        let pixelY = scale * y2 + pyOffset;

                        node.x(pixelX);
                        node.y(pixelY);

                    }
                }

                if (isNumeric(rotation)) {
                    rotateAroundCenter2(node, normalizeDegree(rotation));

                }

                if (isNumeric(data_vHeight)) {
                    if (!('width' in device) && device.resizeable?.includes('vheight')) {

                        item.data_vHeight = Number(data_vHeight);
                        node.data_vHeight = item.data_vHeight;
                    }

                }

                if (isNumeric(data_zPosition)) {
                    item.data_zPosition = Number(data_zPosition);
                    node.data_zPosition = item.data_zPosition;
                }

                if (isNumeric(width) && device.resizeable?.includes('width')) {
                    node.width(Number(width) * scale);
                }

                if (isNumeric(height) && device.resizeable?.includes('depth')) {
                    node.height(Number(height) * scale);
                }

                if (labelField !== '' && item.data_deviceid !== 'pathShape') {
                    node.data_labelField = labelField;
                    item.data_labelField = labelField;
                }



                updateShading(node);


            }
        }



    });


    tr.nodes().forEach(node => {
        updateShading(node);
    });

    canvasToJson();

    if (data_labelField === '{}') {
        requireItemCommandElement('labelField2', HTMLInputElement).value = '';
    }

}

/* Item is updated after clicking Update item on web page from Details tab */
function updateItem() {
    const __detailsItemId = requireItemCommandElement('itemId', HTMLElement).innerText;

    /* Zoomed into a roomPart the Details panel can still hold that part with stale FLOOR-frame values; rebuilding from them re-materializes the part offset inside the zoomed view. */
    if (isActiveRoomPart) {
        const __detailsItem = roomObjItemsMap.get(__detailsItemId);
        if (__detailsItem?.data_deviceid && isRoomPart(__detailsItem.data_deviceid)) {
            return;
        }
    }

    /* Group fast-path — regular flow uses roomObjItemsMap which has no group entry. */
    const __activeGroup = getGroupById(__detailsItemId);
    if (__activeGroup) {
        updateGroupItem(__activeGroup);
        return;
    }

    /* CustomItem fast-path. */
    const __activeCustomItem = getCustomItemById(__detailsItemId);
    if (__activeCustomItem) {
        updateCustomItemItem(__activeCustomItem);
        return;
    }

    let parentGroup: string | undefined = requireItemCommandElement('itemGroup', HTMLElement).innerText;
    if (!parentGroup) {
        console.info('parentGroup for itemUpdate not found');
        return; /* if itemGroup/parent group not found on the webpage, exit out */
    }
    let width = Number(requireItemCommandElement('itemWidth', HTMLInputElement).value);
    let height = Number(requireItemCommandElement('itemLength', HTMLInputElement).value);

    /* cone: Width/Length inputs are relabelled Radius/Radius2. Radius = radius1 (item.width = 2*radius1); Radius2 stored raw on data_radius2; height forced to width below. */
    let data_radius2: number | string = '';
    if (requireItemCommandElement('itemName', HTMLSelectElement).value === 'cone') {
        width = width * 2;
        height = width;
        const __r2In = document.querySelector<HTMLInputElement>('#itemRadius2');
        if (__r2In) data_radius2 = Number(__r2In.value);
    }

    /* ceilingGrid tile dimensions (current unit); written to item.data_gridWidth/Length below. */
    let data_gridWidth: number | string = '';
    let data_gridLength: number | string = '';
    let data_firstGridWidth: number | string = '';
    let data_firstGridLength: number | string = '';
    if (requireItemCommandElement('itemName', HTMLSelectElement).value === 'ceilingGrid') {
        const __gwIn = document.querySelector<HTMLInputElement>('#itemGridWidth');
        const __glIn = document.querySelector<HTMLInputElement>('#itemGridLength');
        const __fgwIn = document.querySelector<HTMLInputElement>('#itemFirstGridWidth');
        const __fglIn = document.querySelector<HTMLInputElement>('#itemFirstGridLength');
        if (__gwIn) data_gridWidth = Number(__gwIn.value);
        if (__glIn) data_gridLength = Number(__glIn.value);
        if (__fgwIn) data_firstGridWidth = Number(__fgwIn.value);
        if (__fglIn) data_firstGridLength = Number(__fglIn.value);
    }

    /* wallCustomWindow: Window Editor writes its result into the hidden #customWindowsData
     * field (current unit already) before calling updateItem(); written to item.data_customWindows below. */
    let data_customWindows: unknown[] | null = null;
    if (requireItemCommandElement('itemName', HTMLSelectElement).value === 'wallCustomWindow') {
        const __cwIn = document.querySelector<HTMLInputElement>('#customWindowsData');
        if (__cwIn) {
            try {
                const parsed: unknown = JSON.parse(__cwIn.value || '[]');
                if (Array.isArray(parsed)) data_customWindows = parsed;
            } catch (e) {
                console.error('Failed to parse customWindowsData:', e);
            }
        }
    }
    let data_diagonalInches = requireItemCommandElement('itemDiagonalTv', HTMLInputElement).value;
    let x = Number(requireItemCommandElement('itemX', HTMLInputElement).value);
    let y = Number(requireItemCommandElement('itemY', HTMLInputElement).value);


    let rotation = Number(requireItemCommandElement('itemRotation', HTMLInputElement).value);
    rotation = normalizeDegree(rotation);

    let data_zPosition = Number(requireItemCommandElement('itemZposition', HTMLInputElement).value);

    let data_tilt = Number(requireItemCommandElement('itemTilt', HTMLInputElement).value);
    data_tilt = normalizeDegree(data_tilt);

    let data_slant = Number(requireItemCommandElement('itemSlant', HTMLInputElement).value);
    data_slant = normalizeDegree(data_slant);

    let data_vHeight = Number(requireItemCommandElement('itemVheight', HTMLInputElement).value);

    let id = requireItemCommandElement('itemId', HTMLElement).innerText;

    let data_deviceid = requireItemCommandElement('itemName', HTMLSelectElement).value;


    let tblRectRadius = requireItemCommandElement('tblRectRadius', HTMLInputElement).value;

    let tblRectRadiusRight = requireItemCommandElement('tblRectRadiusRight', HTMLInputElement).value;

    let data_labelField = DOMPurify.sanitize(requireItemCommandElement('labelField', HTMLInputElement).value);

    let data_trapNarrowWidth: string | number = requireItemCommandElement('trapNarrowWidth', HTMLInputElement).value;

    /* wallChairs chair-center spacing; empty input ⇒ delete override, fall back to default at render. */
    let data_chairSpacing = document.querySelector<HTMLInputElement>('#itemChairSpacing')
        ? requireItemCommandElement('itemChairSpacing', HTMLInputElement).value
        : '';

    /* Make the button disabled for a short time.  Pushing the button too fast too many times creates an issue where Canvas data is lost */
    requireItemCommandElement('btnUpdateItemId', HTMLInputElement).disabled = true;

    setTimeout(() => {
        requireItemCommandElement('btnUpdateItemId', HTMLInputElement).disabled = false;

    }, 700);

    /* take the item.id from the web page and find it in the RoomObj json. The Canvas shape
        really gets deleted and rebuilt versus updated */


    let item = roomObjItemsMap.get(id);

    if (item) {
        parentGroup = allDeviceTypes[data_deviceid].parentGroup;

        item.data_deviceid = data_deviceid;

        if ('x' in item) {
            item.x = x + activeRoomX;
        }

        if ('y' in item) {
            item.y = y + activeRoomY;
        }

        if ('width' in item) {
            item.width = width;
        }


        if ('height' in item) {
            item.height = height;
        }

        if (data_deviceid === 'sphere' || data_deviceid === 'cylinder' || data_deviceid === 'cylinderPole' || data_deviceid === 'cone') {
            item.height = width;
        }

        if (data_deviceid === 'cone') {
            if (typeof data_radius2 === 'number' && isFinite(data_radius2) && data_radius2 > 0) {
                item.data_radius2 = data_radius2;
            }
        }

        if (data_deviceid === 'ceilingGrid') {
            if (typeof data_gridWidth === 'number' && isFinite(data_gridWidth) && data_gridWidth > 0) {
                item.data_gridWidth = data_gridWidth;
            }
            if (typeof data_gridLength === 'number' && isFinite(data_gridLength) && data_gridLength > 0) {
                item.data_gridLength = data_gridLength;
            }
            if (typeof data_firstGridWidth === 'number' && isFinite(data_firstGridWidth) && data_firstGridWidth > 0) {
                item.data_firstGridWidth = data_firstGridWidth;
            } else {
                delete item.data_firstGridWidth;
            }
            if (typeof data_firstGridLength === 'number' && isFinite(data_firstGridLength) && data_firstGridLength > 0) {
                item.data_firstGridLength = data_firstGridLength;
            } else {
                delete item.data_firstGridLength;
            }
        }

        if (data_deviceid === 'wallCustomWindow' && data_customWindows != null) {
            item.data_customWindows = data_customWindows;
        }

        if (allDeviceTypes[data_deviceid] && allDeviceTypes[data_deviceid].lineTypeOption) {
            const lineTypeSel = document.querySelector<HTMLSelectElement>('#drpLineType');
            if (lineTypeSel && lineTypeSel.value === 'solid') {
                item.data_lineType = 'solid';
            } else {
                delete item.data_lineType;
            }
        }

        if (data_deviceid === 'sphere') {
            item.data_vHeight = width;
            data_vHeight = width;

        }

        if (parentGroup === 'displays') {
            item.data_diagonalInches = data_diagonalInches;
        };

        if ('data_diagonalInches' in item) {

            item.data_diagonalInches = data_diagonalInches;

            if (data_diagonalInches === '' || Number(data_diagonalInches) < 5) {

                if ('diagonalInches' in allDeviceTypes[item.data_deviceid]) {
                    item.data_diagonalInches = allDeviceTypes[item.data_deviceid].diagonalInches;
                } else {
                    item.data_diagonalInches = 75
                }

            }

            if (item.data_deviceid.startsWith('roomKitEqx') && ((Number(data_diagonalInches) > 85) || Number(data_diagonalInches) < 65)) {
                item.data_diagonalInches = 75;
            }
        }

        /* certifiedDisplay: resolve index from dropdown, else item, else first entry; size locks to the model, data_role preserved — see CLAUDE.md "Certified Display item". */
        if (data_deviceid === 'certifiedDisplay') {
            const __cdSel = document.querySelector<HTMLSelectElement>('#certifiedDisplaySelect');
            const __cdDiv = document.querySelector<HTMLElement>('#certifiedDisplayDiv');
            let __cdIndex = (__cdSel && __cdSel.value !== '' && __cdDiv && __cdDiv.style.display !== 'none')
                ? Number(__cdSel.value)
                : (item.data_certifiedDisplayIndex != null ? Number(item.data_certifiedDisplayIndex) : null);
            if (__cdIndex == null || !certifiedDisplays.some(d => d.index === __cdIndex)) {
                __cdIndex = certifiedDisplays.length ? certifiedDisplays[0].index : 0;
            }
            applyCertifiedDisplayIndexToAttrs(item, __cdIndex);
        }

        /* displayCustom: Image Aspect Ratio dropdown mirrors discasAspectSelect in the DISCAS
         * dialog — same field (data_aspectRatio), same default-omission threshold. */
        if (data_deviceid === 'displayCustom') {
            const __dcAspSel = document.querySelector<HTMLSelectElement>('#itemDiscasAspectSelect');
            const __dcAspect = __dcAspSel ? (Number(__dcAspSel.value) || DISCAS_DEFAULT_ASPECT) : (Number(item.data_aspectRatio) || DISCAS_DEFAULT_ASPECT);
            if (Math.abs(__dcAspect - DISCAS_DEFAULT_ASPECT) > 0.001) item.data_aspectRatio = __dcAspect;
            else delete item.data_aspectRatio;
        }

        if (requireItemCommandElement('drpRole', HTMLSelectElement).options.length > 0) {

            item.data_role = {
                value: requireItemCommandElement('drpRole', HTMLSelectElement).value,
                index: requireItemCommandElement('drpRole', HTMLSelectElement).selectedIndex,
            };
        }

        if (requireItemCommandElement('drpColor', HTMLSelectElement).options.length > 0) {

            item.data_color = {
                value: requireItemCommandElement('drpColor', HTMLSelectElement).value,
                index: requireItemCommandElement('drpColor', HTMLSelectElement).selectedIndex,
            };
        }

        if (requireItemCommandElement('drpMount', HTMLSelectElement).options.length > 0) {

            item.data_mount = {
                value: requireItemCommandElement('drpMount', HTMLSelectElement).value,
                index: requireItemCommandElement('drpMount', HTMLSelectElement).selectedIndex,
            };
        }

        if (item.data_deviceid === 'tblRect') {
            if (tblRectRadius != '') {
                item.tblRectRadius = tblRectRadius;
            }
            else if ('tblRectRadius' in item) {
                delete item.tblRectRadius;
            }

            if (tblRectRadiusRight != '') {
                item.tblRectRadiusRight = tblRectRadiusRight;
                if (tblRectRadius === '') {
                    item.tblRectRadius = 0;
                }
            }
            else if ('tblRectRadiusRight' in item) {
                delete item.tblRectRadiusRight;
            }
        }

        if (item.data_deviceid === 'tblDesk') {
            delete item.tblRectRadius;
            delete item.tblRectRadiusRight;
        }

        if (item.data_deviceid === 'pathShape') {
            data_labelField = combinePathShapeLabel(data_labelField, requireItemCommandElement('labelPath', HTMLInputElement).value);
        }

        if (data_labelField) {
            item.data_labelField = data_labelField;
        } else if ('data_labelField' in item) { /* if field is now blank remove the attribute.  HTML text box can be blank */
            delete item.data_labelField;
        }

        if (item.data_deviceid === 'tblTrap') {

            if (data_trapNarrowWidth) {
                item.data_trapNarrowWidth = data_trapNarrowWidth;
                if (Number(data_trapNarrowWidth) === 0) {
                    data_trapNarrowWidth = 0.01;
                    item.data_trapNarrowWidth = data_trapNarrowWidth;
                }
            } else {
                data_trapNarrowWidth = 0.01;
                item.data_trapNarrowWidth = data_trapNarrowWidth;
            }
        }

        if (isWallChairs(item.data_deviceid)) {
            const csNum = Number(data_chairSpacing);
            if (data_chairSpacing !== '' && isFinite(csNum) && csNum > 0) {
                /* Clamp to the MIN/MAX_CHAIR_SPACING bounds and reflect the clamped value back into the input. */
                const clamped = clampChairSpacing(csNum, roomObj.unit);
                item.data_chairSpacing = clamped;
                if (clamped !== csNum) {
                    const itemChairSpacingInput = document.querySelector<HTMLInputElement>('#itemChairSpacing');
                    if (itemChairSpacingInput) itemChairSpacingInput.value = String(clamped);
                }
            } else if ('data_chairSpacing' in item) {
                /* Empty / invalid input ⇒ fall back to default. */
                delete item.data_chairSpacing;
            }

            /* Number of Chairs ⇒ row length: invert height = numChairs * spacing and write to item.height. Runs after spacing is finalised above; blank/invalid is a no-op. */
            const numChairsInput = document.querySelector<HTMLInputElement>('#itemNumChairs');
            const numChairs = numChairsInput ? Math.floor(Number(numChairsInput.value)) : NaN;
            if (isFinite(numChairs) && numChairs >= 1) {
                const spacing = getChairSpacing(item, roomObj.unit);
                item.height = round(numChairs * spacing);
            }
        }

        if (typeof data_zPosition === 'number') {
            item.data_zPosition = data_zPosition;
        }
        else if ('data_zPosition' in item) { /* if field is now blank remove the attribute.  HTML text box can be blank */
            delete item.data_zPosition;
        }

        if (isCeilingHungItem(data_deviceid)) {
            /* Ceiling-hung height is always DERIVED (ceiling height - z); the disabled Height input just displays it. */
            delete item.data_vHeight;
        }
        else if (data_deviceid === 'ceilingGrid') {
            /* Z alone is the plane height. Legacy items that stored a vHeight get it folded into z so the WD-export plane (z + vHeight) stays put. */
            if ('data_vHeight' in item) {
                item.data_zPosition = round((Number(item.data_zPosition) || 0) + (Number(item.data_vHeight) || 0));
                delete item.data_vHeight;
            }
        }
        else if (data_vHeight) {
            item.data_vHeight = data_vHeight;
        }
        else if ('data_vHeight' in item) {  /* if field is now blank remove the attribute.  HTML text box can be blank */
            delete item.data_vHeight;
        }



        if (typeof data_tilt === 'number') {
            item.data_tilt = Math.round(data_tilt * 10) / 10;
        }
        else if ('data_tilt' in item) {  /* if field is now blank remove the attribute.  HTML text box can be blank */
            delete item.data_tilt;
        }

        if (typeof data_slant === 'number') {
            item.data_slant = Math.round(data_slant * 10) / 10;
        }
        else if ('data_slant' in item) {  /* if field is now blank remove the attribute.  HTML text box can be blank */
            delete item.data_slant;
        }

        /* layer assignment from Details dropdown */
        const layerDropdown = document.querySelector<HTMLSelectElement>('#drpItemLayer');
        if (layerDropdown) {
            const selectedLayerId = layerDropdown.value;
            if (selectedLayerId && selectedLayerId !== '0') {
                item.data_layerId = selectedLayerId;
            } else {
                delete item.data_layerId;
            }
        }

        /* Configurable fill / opacity from the Details panel when the device-def opts in. Default opacity (1) is omitted to keep the JSON compact. `#FFFFFF` is the "no override" sentinel (matches updateFormatDetails + resetFillToDefault), so an explicit pure-white override needs e.g. `#FEFEFE`. */
        const __deviceDef = allDeviceTypes[item.data_deviceid];
        if (__deviceDef && __deviceDef.configurableColor) {
            const fillVal = requireItemCommandElement('itemFill', HTMLInputElement).value;
            if (fillVal && fillVal.toUpperCase() !== '#FFFFFF') {
                item.data_fill = fillVal.toUpperCase();
            } else {
                delete item.data_fill;
            }
        }
        if (__deviceDef && __deviceDef.wdOpacity) {
            const opVal = requireItemCommandElement('itemOpacity', HTMLInputElement).value;
            if (opVal === '' || Number(opVal) === 1) {
                delete item.data_opacity;
            } else {
                const opNum = Number(opVal);
                if (!isNaN(opNum) && opNum >= 0 && opNum < 1) {
                    item.data_opacity = opNum;
                } else {
                    delete item.data_opacity;
                }
            }
        }

        /* wdText/vrcText: read Font Size from Details; bad/empty falls back to the device default. */
        if (isTextItem(item.data_deviceid)) {
            const __fsInput = document.querySelector<HTMLInputElement>('#itemFontSize');
            if (__fsInput) {
                const __fsNum = Number(__fsInput.value);
                const __fsDefault = (__deviceDef && __deviceDef.default_fontSize) || 20;
                item.data_fontSize = (!isNaN(__fsNum) && __fsNum > 0) ? __fsNum : __fsDefault;
            }

            /* Translate the typed two-char "\n" into a real newline for Konva.Text; JSON.stringify re-escapes it in the WD export, and updateFormatDetails() reverses it for editing. */
            if (item.data_labelField && typeof item.data_labelField === 'string') {
                item.data_labelField = item.data_labelField.replace(/\\n/g, '\n');
            }
        }

        /* Dimension Line: read Font Size + Line Width + Pointer Size from Details (bad/empty ⇒ device defaults); the destroy-and-rebuild below repaints via insertTable → updateDimensionLineWidget. */
        if (isDimensionLine(item.data_deviceid)) {
            const __fsInput = document.querySelector<HTMLInputElement>('#itemFontSize');
            if (__fsInput) {
                const __fsNum = Number(__fsInput.value);
                const __fsDefault = (__deviceDef && __deviceDef.default_fontSize) || 10;
                item.data_fontSize = (!isNaN(__fsNum) && __fsNum > 0) ? __fsNum : __fsDefault;
            }
            const __lwInput = document.querySelector<HTMLInputElement>('#itemLineWidth');
            if (__lwInput) {
                const __lwNum = Number(__lwInput.value);
                const __lwDefault = (__deviceDef && __deviceDef.default_lineWidth) || 2;
                item.data_lineWidth = (!isNaN(__lwNum) && __lwNum > 0) ? __lwNum : __lwDefault;
            }
            const __psInput = document.querySelector<HTMLInputElement>('#itemPointerSize');
            if (__psInput) {
                const __psNum = Number(__psInput.value);
                const __psDefault = (__deviceDef && __deviceDef.default_pointerSize) || 10;
                item.data_pointerSize = (!isNaN(__psNum) && __psNum > 0) ? __psNum : __psDefault;
            }
            /* itemLength is the line's MEASUREMENT, stored as item.width (the Group width), not item.height. Re-route the form value to item.width and drop item.height (auto-recomputed by updateDimensionLineWidget). */
            if (height && height > 0) {
                item.width = height;
            }
            delete item.height;
        }

        if (testOffset) {
            workspaceKey[item.data_deviceid].xOffset = requireItemCommandElement('itemXoffset', HTMLInputElement).value;
            workspaceKey[item.data_deviceid].yOffset = requireItemCommandElement('itemYoffset', HTMLInputElement).value;
        }

        item.rotation = rotation;

        /*
        right now I destroy the node and rebuild.  It was just easier to quickly code with FOV/guidance shadings.  Should work on updating values including shading instead for efficiency.
        */

        let node = stage.find('#' + id)[0];

        let audioShading = stage.find('#audio~' + node.id())[0];
        let speakerShading = stage.find('#speaker~' + node.id())[0];
        let videoShading = stage.find('#fov~' + node.id())[0];
        let displayShading = stage.find('#dispDist~' + node.id())[0];
        let labelText = stage.find('#label~' + node.id());

        node.destroy();

        if (audioShading) {
            audioShading.destroy();
        }

        if (speakerShading) {
            speakerShading.destroy();
        }

        if (videoShading) {
            videoShading.destroy();
        }

        if (displayShading) {
            displayShading.destroy();
        }

        if (labelText) {
            labelText.forEach(label => {
                label.destroy();
            })

        }


        /* if the displaySngl is swapped with displayTrpl or displayDbl, then those objects get an incorrect .data_role, so remove */
        if (item.data_deviceid.startsWith('displayTrpl') || item.data_deviceid.startsWith('displayDbl')) {
            delete item.data_role;
        }

        insertShapeItem(item.data_deviceid, parentGroup, item, id, false);



        /* give the canvas some time to be updated before updating */
        setTimeout(() => {
            // updateFormatDetails(id);  /* value is contained in enableCopyDelBtn */
            tr.nodes([stage.find('#' + id)[0]]);
            enableCopyDelBtn();
            canvasToJson();
        }, 100);



    };

}

function changeZheightOfItem(dragItem: PlacedItemRecord, dragNode: KonvaDrawNode) {

    let overlapItemOutlines = layerTransform.find('#overlapItemOutline');
    let compareToGroups = [];

    overlapItemOutlines.forEach(node => {
        node.destroy();
    });



    const fromVideoGroup = dragNode.getParent()?.name() === 'videoDevices';
    const dragDeviceId = dragItem.data_deviceid;
    if (!dragDeviceId || (!fromVideoGroup && !dragDeviceId.startsWith('webcam'))
        || (fromVideoGroup && 'data_diagonalInches' in dragItem)) {

        return;
    }

    if (dragDeviceId.startsWith('ptz')) {
        compareToGroups = [groupVideoDevices, groupDisplays];
    } else {
        compareToGroups = [groupDisplays];
    }



    let dragNodeFourCorners = findFourCornersOfNode(dragNode);

    outerLoop: for (let i = 0; i < compareToGroups.length; i++) {
        let children = compareToGroups[i].getChildren();
        for (let j = 0; j < children.length; j++) {
            let node = children[j];
            if (!(node.data_deviceid === 'boxRoomPart' || node.data_deviceid === 'polyRoom' || node.id() === dragNode.id()) && node.isVisible() && node.data_deviceid) {

                let fourCorners = findFourCornersOfNode(node);

                if (doPolygonsIntersect2(fourCorners, dragNodeFourCorners)) {

                    const newPoints: number[] = [];
                    fourCorners.forEach(corner => {
                        newPoints.push(corner.x);
                        newPoints.push(corner.y);
                    });

                    if (newPoints.length > 0) {

                        let overlapItemOutline = new Konva.Line({
                            points: newPoints, // A flat array of x, y coordinates
                            stroke: 'orange',
                            strokeWidth: 3,
                            closed: true,
                            id: 'overlapItemOutline',
                            opacity: 0.9,
                            listening: false,
                        });

                        node.getParent()?.add(overlapItemOutline);


                        let height = Number(node.data_zPosition) || 0;

                        height += Number(node.data_vHeight) || 0;



                        if (allDeviceTypes[node.data_deviceid]?.parentGroup === 'tables' && !node.data_vHeight) {
                            height = height + 0.71 * ((roomObj.unit === 'feet') ? 3.8084 : 1);

                        }
                        else if (!node.data_vHeight) {

                            let deviceVertHeight = Number(allDeviceTypes[node.data_deviceid].height || 0) / 1000; /* device height in meters */

                            if (roomObj.unit === 'feet') {
                                deviceVertHeight = deviceVertHeight * 3.28084;
                            }

                            height = height + deviceVertHeight;
                        }


                        if ('data_diagonalInches' in node) {

                            if (node.getParent()?.name() === 'displays') {
                                height = (fillInTopElevationDisplay(node, false) || 0);

                            }

                        }


                        if (dragNode.data_deviceid?.startsWith('webcam')) {
                            height = height + 0.08 / ((roomObj.unit === 'feet') ? 1 : 3.28084);
                        }


                        height = round(height);

                        requireItemCommandElement('itemZposition', HTMLInputElement).value = String(height);
                        requireItemCommandElement('itemTopElevation', HTMLInputElement).value = '';
                        dragItem.data_zPosition = round(height);
                        requireItemCommandElement('itemZposition', HTMLInputElement).style.backgroundColor = 'var(--mds-color-theme-background-alert-warning-normal)';

                        overlapItemOutline.data_dragNode = dragNode;

                        overlapItemOutline.data_dragItem = dragItem;

                        overlapItemOutline.data_dragItem_zPosition = height;

                        break outerLoop;
                    }
                }

            }
        }

        requireItemCommandElement('itemZposition', HTMLInputElement).style.backgroundColor = '';
    }

}

/* shapes that have x: or y: less than 0 for all four corners will be deleted */
function deleteNegativeShapes() {

    let transformGroups = layerTransform.getChildren();

    transformGroups.forEach((group) => {
        let groupName = group.name();
        if (!(groupName === 'theTransformer' || groupName === 'microphoneCoverage' || groupName === 'cameraCoverage' || groupName === 'displayDistanceCoverage' || groupName === 'speakerCoverage')) {

            deleteNegShapeGroups(group);
        }
    })


    function deleteNegShapeGroups(parentGroup: KonvaDrawNode, xBound = 1, yBound = 1) {
        let theObjects = parentGroup.getChildren();

        theObjects.forEach(node => {

            /* Zoomed into a Room Part: sibling parts legitimately sit up/left of the zoom
             * origin (all-negative stage coords). Destroying them breaks click-to-switch
             * and makes the parts vanish until the next full floor redraw. */
            if (isActiveRoomPart && node.data_deviceid && isRoomPart(node.data_deviceid)) return;

            let attrs = node.attrs;
            let height = 0;
            let width = 0;

            if ('height' in attrs) {
                height = Number(attrs.height);
            }

            if ('width' in attrs) {
                width = Number(attrs.width);
            }

            let corners = [];

            /* Now get the 4 corner points */
            corners[0] = { x: 0, y: 0 }; // top left
            corners[1] = { x: width, y: 0 }; // top right
            corners[2] = { x: width, y: height }; // bottom right
            corners[3] = { x: 0, y: height }; // bottom left

            /* Rotate corners with the transform relative to the stage (pass `stage` as `top` to exclude the stage's own zoom/scroll transform). Absolute coords would go massively negative when scrolled-while-zoomed and wrongly delete items; stage-local keeps the (1,1) bound check meaningful. */
            for (let i = 0; i < 4; i++) {
                corners[i] = node.getAbsoluteTransform(stage).point(corners[i]);
            }

            if ((corners[0].x < xBound && corners[1].x < xBound && corners[2].x < xBound && corners[3].x < xBound)
                || (corners[0].y < yBound && corners[1].y < yBound && corners[2].y < yBound && corners[3].y < yBound)) {

                let audioShading = stage.find('#audio~' + node.id())[0];
                let speakerShading = stage.find('#speaker~' + node.id())[0];
                let videoShading = stage.find('#fov~' + node.id())[0];

                node.destroy();
                if (audioShading) {
                    audioShading.destroy();
                }

                if (speakerShading) {
                    speakerShading.destroy();
                }

                if (videoShading) {
                    videoShading.destroy();
                }

            }

        });
    }
}

/* insertItem(item, uuid, selectTrNode): wrapper for insertShapeItem.
 * Creates a UUID if not provided (overrides item.id). selectTrNode
 * causes the inserted device to be selected/outlined on insert. */
function insertItem(item: PlacedItemRecord, uuid?: string, selectTrNode?: boolean) {
    const deviceId = item.data_deviceid;
    if (!deviceId) throw new Error('Missing placed item device ID');
    let parentGroup = allDeviceTypes[deviceId].parentGroup;
    let newUuid = uuid || '';
    let newSelectTrNode = selectTrNode || false;

    insertShapeItem(deviceId, parentGroup, item, newUuid, newSelectTrNode);

}

/* Refreshes Duplicate/Delete + Details panel for the current tr.nodes(). Pass { suppressTabSwitch: true } for non-Items-tab actions (e.g. Layers Hide/Lock) so the user isn't yanked to the Items tab. */
function enableCopyDelBtn(opts?: { suppressTabSwitch?: boolean } | boolean) {

    syncPolyRoomEditPoints();

    const suppressTabSwitch = typeof opts === 'object' && !!opts?.suppressTabSwitch;

    const divItemDetailsVisible = requireItemCommandElement('itemDetailsVisible', HTMLElement);
    const txtItemsDetailNote = requireItemCommandElement('txtItemsDetailNote', HTMLElement);
    const multiItemsVisible = requireItemCommandElement('multiItemDetailsVisible', HTMLElement);

    divItemDetailsVisible.style.display = 'none';
    txtItemsDetailNote.style.display = 'none';
    multiItemsVisible.style.display = 'none';

    if (tr.nodes().length > 0) {
        requireItemCommandElement('btnDuplicate', HTMLButtonElement).disabled = false;
        requireItemCommandElement('btnDelete', HTMLButtonElement).disabled = false;

    }
    else {
        requireItemCommandElement('btnDuplicate', HTMLButtonElement).disabled = true;
        requireItemCommandElement('btnDelete', HTMLButtonElement).disabled = true;
        multiUpdateMode = false;

    }

    /* A single-Group selection (rect + only its members) is shown as one conceptual item in the single-item panel; otherwise expandSelectionForGroups() would force the multi-item panel. */
    const __activeGroupSel = getActiveGroupSelection();
    if (__activeGroupSel) {
        divItemDetailsVisible.style.display = '';
        txtItemsDetailNote.style.display = 'none';
        multiItemsVisible.style.display = 'none';

        multiUpdateMode = false;
        updateFormatDetails(__activeGroupSel.rectNode.id());

        updateTrNodesShadingTimer();
        return;
    }

    /* CustomItem: same as Group, but only when no Group rect is selected (Group wins). */
    const __activeCustomItemSel = getActiveCustomItemSelection();
    if (__activeCustomItemSel) {
        divItemDetailsVisible.style.display = '';
        txtItemsDetailNote.style.display = 'none';
        multiItemsVisible.style.display = 'none';

        multiUpdateMode = false;
        updateFormatDetails(__activeCustomItemSel.rectNode.id());

        updateTrNodesShadingTimer();
        return;
    }

    if (tr.nodes().length === 1) {
        divItemDetailsVisible.style.display = '';
        txtItemsDetailNote.style.display = 'none';
        multiItemsVisible.style.display = 'none';

        multiUpdateMode = false
        updateFormatDetails(tr.nodes()[0].id());



    } else if (tr.nodes().length > 1) {

        multiUpdateMode = true;

        divItemDetailsVisible.style.display = 'none';
        txtItemsDetailNote.style.display = 'none';
        multiItemsVisible.style.display = '';

        requireItemCommandElement('multiItemDetailsVisible', HTMLElement).style.display = '';


        if (!suppressTabSwitch) {
            requireItemCommandElement('tabItem', HTMLButtonElement).click();
        }

        setDefaultBlankElements();

        /* populate layer dropdown for multi-select:
         * - all selected items on the same layer → show that layer
         * - mixed layers → show the leading blank "none" option */
        const firstLayerId = tr.nodes()[0].data_layerId || '0';
        const allSameLayer = tr.nodes().every(n => (n.data_layerId || '0') === firstLayerId);
        populateLayerDropdown('drpItemLayer2', allSameLayer ? firstLayerId : 'none', true);


    }
    else {

        divItemDetailsVisible.style.display = 'none';
        txtItemsDetailNote.style.display = '';
        divItemDetailsVisible.style.display = 'none';

        multiUpdateMode = false;
    }


    updateTrNodesShadingTimer();
}

/* Refresh Duplicate/Delete + panel for the current selection without switching to the Items tab (use from Layers-tab handlers). */
function refreshCopyDelBtnState() {
    enableCopyDelBtn({ suppressTabSwitch: true });
}

/* Which parent groups hold items the Transformer offers resize anchors for. One test, so the four
 * selection paths that ask the question can never drift apart. */
function isResizableParentGroup(node: KonvaDrawNode | null | undefined) {
    if (!node || typeof node.getParent !== 'function') return false;
    const parent = node.getParent();
    return parent === groupTables || parent === groupStageFloors || parent === groupBoxes
        || parent === groupRooms;
}

/* change the anchors / handles depending on the selected node. Tables are resizable. Walls are resizable in 2 directions */
function resizeTableOrWall() {

    let nodes = tr.nodes();
    if (nodes.length === 1) {

        changeWallAnchors();
        const deviceId = nodes[0].data_deviceid || '';

        if (deviceId.startsWith('wallChairs') || deviceId.startsWith('couch')) {
            tr.enabledAnchors(['bottom-center']);
            changeWallAnchors('wallChairs');
            tr.resizeEnabled(true);
        }
        else if (deviceId === 'dimensionLine') {
            /* Two yellow end-anchors at the rect's left/right edges: width-only resize (rotation still allowed via the Transformer handle). Anchor styling reuses the wallChairs yellow-bar style. */
            tr.enabledAnchors(['middle-left', 'middle-right']);
            changeWallAnchors('dimensionLine');
            tr.resizeEnabled(true);
        }
        else if (deviceId.startsWith('sphere') || deviceId.startsWith('cylinder') || deviceId.startsWith('columnRect')) {

            tr.enabledAnchors(['bottom-right']);
            changeWallAnchors('wallChairs');
            tr.resizeEnabled(true);
        }
        else if (deviceId === 'cone') {
            tr.resizeEnabled(false);
        }
        else if (deviceId === 'ceilingGrid') {
            tr.enabledAnchors(['top-left', 'top-center', 'top-right', 'middle-right', 'middle-left', 'bottom-left', 'bottom-center', 'bottom-right']);
            tr.resizeEnabled(true);
        }
        else if (deviceId.startsWith('wall') || deviceId.startsWith('backgroundImageFloor')) {
            tr.enabledAnchors(['top-center', 'bottom-center']);
            changeWallAnchors(true);
            tr.resizeEnabled(true);
        } else if (deviceId.startsWith('tblSchoolDesk') || deviceId.startsWith('tblPodium')) {
            tr.enabledAnchors(['middle-right', 'middle-left']);
            tr.resizeEnabled(true);
        } else if (deviceId.startsWith('tblCurved')) {
            tr.resizeEnabled(false);
        }
        else if (deviceId.startsWith('tbl') || deviceId.startsWith('box') || deviceId.startsWith('stageFloor') || deviceId.startsWith('carpet') || deviceId.startsWith('credenza')) {
            tr.enabledAnchors(['top-left', 'top-center', 'top-right', 'middle-right', 'middle-left', 'bottom-left', 'bottom-center', 'bottom-right']);
            tr.resizeEnabled(true);
        } else {
            tr.resizeEnabled(false);
        }

        lastSelectedNodePosition = nodes[0].clone();

    }

}

function changeWallAnchors(isWall: boolean | 'dimensionLine' | 'wallChairs' | 'couch' = false) {
    tr.anchorStyleFunc((anchor) => {
        const anchorName = anchor.name();

        /* Dimension Line uses middle-left/right anchors (tall yellow side bars, rotated 90° from top/bottom-center); sits before that branch to keep styling partitioned by anchor name. */
        if (isWall === 'dimensionLine' && (anchorName.startsWith('middle-left') || anchorName.startsWith('middle-right'))) {
            let defaultScale = 12;
            let minimumSize = 0.6;
            let ratioFactor = (scale / defaultScale * zoomValue / 100 / 6);
            if (roomObj.unit === 'meters') ratioFactor = ratioFactor / 3.28084;
            ratioFactor = ratioFactor + minimumSize;

            const barWidth = 5 * ratioFactor;
            const barHeight = 20 * ratioFactor;
            anchor.height(barHeight); /* tall — vertical yellow bar */
            anchor.width(barWidth);
            anchor.offsetY(barHeight / 2); /* vertically center on the anchor point */

            /* Anchor origin sits at the box edge: middle-RIGHT extends outward at offsetX(0); middle-LEFT needs -barWidth so its right edge aligns with the box edge and mirrors outward (not into the arrow). */
            anchor.offsetX(anchorName.startsWith('middle-left') ? barWidth : 0);
            anchor.fill('#FDDA0D');
            anchor.stroke('#44444488');

            updateRotaterAnchor(anchor);
            return;
        }

        if (anchorName.startsWith('top-center') || anchorName.startsWith('bottom-center')) {



            let defaultScale = 12; /* the larger this number, the smaller ratio */
            let minimumSize = 0.6;


            let ratioFactor = (scale / defaultScale * zoomValue / 100 / 6);

            if (roomObj.unit === 'meters') ratioFactor = ratioFactor / 3.28084;


            ratioFactor = ratioFactor + minimumSize;

            if (isWall === 'wallChairs' || isWall === 'couch') {
                anchor.height(5 * ratioFactor);
                anchor.width(20 * ratioFactor);

                if (anchorName.startsWith('bottom-center')) {
                    anchor.offsetY(0 * ratioFactor);
                    anchor.offsetX(10 * ratioFactor);
                    anchor.fill('#FDDA0D');
                    anchor.stroke('#44444488');
                }

            }
            else if (isWall) {


                anchor.height(5 * ratioFactor);
                anchor.width(20 * ratioFactor);

                if (anchorName.startsWith('bottom-center')) {


                    anchor.offsetY(0 * ratioFactor);
                    anchor.offsetX(10 * ratioFactor);

                    anchor.fill('#FFFFFF88');



                }
                else if (anchorName.startsWith('top-center')) {

                    anchor.fill('#FFFFFF88');
                    anchor.offsetY(5 * ratioFactor);
                    anchor.offsetX(10 * ratioFactor);
                }

            } else {

                if (anchorName.startsWith('bottom-center')) {
                    anchor.height(10);
                    anchor.offsetY(5);
                    anchor.width(10);
                    anchor.offsetX(5);
                }
                else if (anchorName.startsWith('top-center')) {
                    anchor.height(10);
                    anchor.offsetY(5);
                    anchor.width(10);
                    anchor.offsetX(5);
                }


                anchor.fill('white');
                anchor.stroke("rgb(0, 161, 255)");
            }


        }

        updateRotaterAnchor(anchor);
    })
}

function selectAllTrNodes() {
    tr.nodes(selectAllNodes());
}

function selectAllNodes() {
    let shapes = groupVideoDevices.getChildren();

    shapes = shapes.concat(groupStageFloors.getChildren());

    shapes = shapes.concat(groupDisplays.getChildren());

    shapes = shapes.concat(groupMicrophones.getChildren());

    shapes = shapes.concat(groupBoxes.getChildren());

    shapes = shapes.concat(groupRooms.getChildren());

    shapes = shapes.concat(groupSpeakers.getChildren());

    shapes = shapes.concat(groupTables.getChildren());

    shapes = shapes.concat(groupTouchPanels.getChildren());

    shapes = shapes.concat(groupChairs.getChildren());

    /* Include Group rects so drag-select can capture them */
    if (groupGroupRects) {
        shapes = shapes.concat(groupGroupRects.getChildren());
    }

    /* Include CustomItem rects so drag-select can capture them */
    if (groupCustomItemRects) {
        shapes = shapes.concat(groupCustomItemRects.getChildren());
    }

    return shapes;
}

function rotateRoom(rotationAmount: number) {


    if (isActiveRoomPart) {
        alertDialog('Rotate Room Not Available.', 'First go back to the floorplan overview, then rotate entire floorplan.')
        return;
    }

    if (!addressBarUpdate) {
        alertDialog('Room initializing. Please wait', 'Trying rotating the room again in 3 seconds.');
        return;
    }

    if (blockKeyActions) return;

    if (isRotatingRoom) return;

    requireItemCommandElement('dialogRotateRoom', HTMLDialogElement).showModal();

    if (rotationAmount < 0) {
        requireItemCommandElement('iconDialogRotateRoom', HTMLElement).style.transform = 'scaleX(1)';

    } else {
        requireItemCommandElement('iconDialogRotateRoom', HTMLElement).style.transform = 'scaleX(-1)';
    }

    isRotatingRoom = true;
    blockKeyActions = true;

    hideAllCoverageGroups(true);


    /* use setTimeOut so that the .showModal() abobe renders before the page is shown */
    setTimeout(function startRotateRoom() {

        if (zoomValue !== 100) {
            zoomInOut('reset');
        }


        let allNodes = selectAllNodes();

        let allNodesLength = allNodes.length;
        let timeForEachStage = (allNodesLength / 20);


        setTimeout(() => {
            isRotatingRoom = false;
            canvasToJson();
        }, 1 * timeForEachStage + 100);

        setTimeout(() => {

            closeAllDialogModals();
            blockKeyActions = false;
            hideAllCoverageGroups(false);

        }, 1 * timeForEachStage + 600);

        let roomWidth = Number(roomObj.room.roomWidth);
        let roomLength = Number(roomObj.room.roomLength);
        const roomState = roomObj as CanvasSyncRoomState;
        const roomSurfaces = { ...roomState.roomSurfaces };

        /* make the room the larger of roomWidth or roomLenght on both sides */

        let stageWidth = stage.width();
        let stageHeight = stage.height();


        let roomWidthLength;
        if (roomWidth > roomLength) {
            roomWidthLength = roomWidth;
            stage.height(stageWidth);
        } else {
            roomWidthLength = roomLength
            stage.width(stageHeight);
        }


        roomObj.room.roomLength = roomWidthLength;
        roomObj.room.roomWidth = roomWidthLength;


        let rotationCenter = {
            x: (Number(roomWidth) / 2) * scale + pxOffset,
            y: Number(roomLength) * scale / 2 + pyOffset,
        };

        // flip for counter clockwise
        if (rotationAmount === 90) {
            rotationCenter.x = rotationCenter.y;
        }
        else {
            rotationCenter.y = rotationCenter.x;
        }


        selectAllTrNodes();
        rotateTrNodeItems(rotationAmount, rotationCenter);
        rotateBackgroundImage(rotationAmount, rotationCenter);

        roomObj.room.roomLength = roomWidth;
        roomObj.room.roomWidth = roomLength;

        if (rotationAmount === 90) {

            roomState.roomSurfaces.leftwall = roomSurfaces.backwall;
            roomState.roomSurfaces.backwall = roomSurfaces.rightwall;
            roomState.roomSurfaces.rightwall = roomSurfaces.videowall;
            roomState.roomSurfaces.videowall = roomSurfaces.leftwall;

        }
        else {
            roomState.roomSurfaces.leftwall = roomSurfaces.videowall;
            roomState.roomSurfaces.backwall = roomSurfaces.leftwall;
            roomState.roomSurfaces.rightwall = roomSurfaces.backwall;
            roomState.roomSurfaces.videowall = roomSurfaces.rightwall;
        }



        canvasToJson();


    }, 1);


}

function rotateTrNodeItems(rotationAmount = 90, rotationCenter?: GeometryPoint) {


    clearTimeout(rotateResetTrNodeTimer);


    if (tr.nodes().length === 0) {

        return;
    }

    if (tr.nodes().length > 50) {
        hideAllCoverageGroups(true);
    }


    /* Get rotation center from transformer if not provided */
    if (!rotationCenter) {
        rotationCenter = getNodeCenter(tr); /* get the center of the tr Transformer node to perform the transform */
    }

    /* Copy nodes array and DETACH from transformer (speed optimization) */
    const nodesCopy = tr.nodes().slice();
    tr.nodes([]);

    for (let i = 0; i < nodesCopy.length; i++) {
        const node = nodesCopy[i];

        let nodeCenter = getNodeCenter(node);

        let newNodeXY = rotatePointAroundOrigin(
            nodeCenter.x,
            nodeCenter.y,
            rotationCenter.x,
            rotationCenter.y,
            rotationAmount
        );

        let totalRotation = normalizeDegree(node.rotation() + rotationAmount);

        let nodeCornerXY = findUpperLeftXY({
            x: newNodeXY.x,
            y: newNodeXY.y,
            rotation: totalRotation,
            width: node.width(),
            height: node.height(),

        });

        node.x(nodeCornerXY.x);
        node.y(nodeCornerXY.y);

        node.offsetX(nodeCenter.x - node.x());
        node.offsetY(nodeCenter.y - node.y());



        node.rotation(totalRotation);

        node.offsetX(0);
        node.offsetY(0);



    }


    /* Reattach nodes to transformer */
    tr.nodes(nodesCopy);
    rotateResetTrNodeTimer = setTimeout(() => {




        hideAllCoverageGroups(false);

    }, 10);



}

function rotateAroundCenter2(node: KonvaDrawNode, rotation: number) {
    const topLeft = { x: -node.width() / 2, y: -node.height() / 2 };
    const current = rotatePoint(topLeft, Konva.getAngle(node.rotation()));
    const rotated = rotatePoint(topLeft, Konva.getAngle(rotation));
    const dx = rotated.x - current.x;
    const dy = rotated.y - current.y;
    node.rotation(rotation);
    node.x(node.x() + dx);
    node.y(node.y() + dy);
}

function rotateNodeAroundCenter(node: KonvaDrawNode, rotationAmount: number) {
    let nodeCenter = getNodeCenter(node);

    let nodeCornerXY = findUpperLeftXY({ x: nodeCenter.x, y: nodeCenter.y, rotation: rotationAmount, width: node.width(), height: node.height() })
    node.x(nodeCornerXY.x);
    node.y(nodeCornerXY.y);

    node.offsetX(nodeCenter.x - node.x());
    node.offsetY(nodeCenter.y - node.y());

    node.rotation(rotationAmount);

    node.offsetX(0); /* reset the offsetX and offsetY back to zero */
    node.offsetY(0);

}
