/* Copy, cut, paste and duplicate placed items and bundles. */

function copyToCanvasClipBoard(nodes) {
    let itemsObj = { unit: roomObj.unit }

    if (!nodes) nodes = tr.nodes();

    let uuids = [];

    let clipBoardArray = [];

    /* Complete bundle only: rect + all members round-trip; else paste ungrouped. */
    const selectedRectGroupIds = new Set();
    const selectedMemberIdsByGroup = {};
    const selectedRectCustomItemIds = new Set();
    const selectedMemberIdsByCustomItem = {};
    nodes.forEach(n => {
        if (n.data_deviceid === 'group' && n.data_groupId) {
            selectedRectGroupIds.add(n.data_groupId);
        } else if (n.data_deviceid === 'customItem' && n.data_customItemId) {
            selectedRectCustomItemIds.add(n.data_customItemId);
            /* Legacy: customItem rect may also carry data_groupId. */
            if (n.data_groupId) {
                (selectedMemberIdsByGroup[n.data_groupId] = selectedMemberIdsByGroup[n.data_groupId] || new Set()).add(n.id());
            }
        } else {
            if (n.data_groupId) {
                (selectedMemberIdsByGroup[n.data_groupId] = selectedMemberIdsByGroup[n.data_groupId] || new Set()).add(n.id());
            }
            if (n.data_customItemId) {
                (selectedMemberIdsByCustomItem[n.data_customItemId] = selectedMemberIdsByCustomItem[n.data_customItemId] || new Set()).add(n.id());
            }
        }
    });
    const completeGroupIds = new Set();
    selectedRectGroupIds.forEach(gid => {
        const group = getGroupById(gid);
        if (!group) return;
        const present = selectedMemberIdsByGroup[gid] || new Set();
        const allHere = (group.groupMembers || []).every(id => present.has(id));
        if (allHere) completeGroupIds.add(gid);
    });
    const completeCustomItemIds = new Set();
    selectedRectCustomItemIds.forEach(cid => {
        const customItem = getCustomItemById(cid);
        if (!customItem) return;
        const present = selectedMemberIdsByCustomItem[cid] || new Set();
        const allHere = (customItem.customItemMembers || []).every(id => present.has(id));
        if (allHere) completeCustomItemIds.add(cid);
    });

    nodes.forEach(node => {
        /* Group rect: special clipboard entry (geometry lives in roomObj.groups). */
        if (node.data_deviceid === 'group') {
            const oldGroupId = node.data_groupId;
            if (!completeGroupIds.has(oldGroupId)) return;
            const group = getGroupById(oldGroupId);
            if (!group) return;
            clipBoardArray.push({
                isGroupRect: true,
                oldGroupId: oldGroupId,
                groupAttrs: {
                    name: group.name,
                    data_layerId: group.data_layerId || '0',
                    data_zPosition: parseFloat(group.data_zPosition) || 0,
                    x: group.x || 0,
                    y: group.y || 0,
                    width: group.width || 0,
                    height: group.height || 0,
                    rotation: group.rotation || 0,
                },
            });
            return;
        }

        /* CustomItem rect: preserve customItemBaseId (strict-family). */
        if (node.data_deviceid === 'customItem') {
            const oldCustomItemId = node.data_customItemId;
            if (!completeCustomItemIds.has(oldCustomItemId)) return;
            const customItem = getCustomItemById(oldCustomItemId);
            if (!customItem) return;
            clipBoardArray.push({
                isCustomItemRect: true,
                oldCustomItemId: oldCustomItemId,
                customItemAttrs: {
                    name: customItem.name,
                    author: customItem.author || '',
                    description: customItem.description || '',
                    version: customItem.version || '1',
                    customItemBaseId: customItem.customItemBaseId || null,
                    data_layerId: customItem.data_layerId || '0',
                    data_zPosition: parseFloat(customItem.data_zPosition) || 0,
                    x: customItem.x || 0,
                    y: customItem.y || 0,
                    width: customItem.width || 0,
                    height: customItem.height || 0,
                    rotation: customItem.rotation || 0,
                },
            });
            return;
        }

        let x2Offset, y2Offset, x2, y2; /* new x and new y */
        let attrs = node.attrs;

        let uuid = crypto.randomUUID();

        uuids.push(uuid);

        if (!('rotation' in attrs)) {
            node.rotation(0);
        }

        let rotation = attrs.rotation;
        let center = {};

        /* Read the class off the device definition rather than the node's current parent, which is only
         * ever standing in for it. */
        const anchorGroup = allDeviceTypes[node.data_deviceid]?.parentGroup;

        if (anchorGroup === 'tables' || anchorGroup === 'stageFloors' || anchorGroup === 'boxes' || anchorGroup === 'rooms') {
            center.x = node.x();
            center.y = node.y();
        } else {
            center = getNodeCenter(node);
        }

        x2Offset = 0;
        y2Offset = 0;

        x2 = ((center.x - pxOffset) / scale) + x2Offset / scale;
        y2 = ((center.y - pyOffset) / scale) + y2Offset / scale;


        let width = attrs.width / scale;
        let height = attrs.height / scale;
        let deviceId = node.data_deviceid;
        let newAttr = { x: x2, y: y2, width: width, height: height, rotation: rotation };

        if ('points' in attrs) {
            let newPoints = [];
            attrs.points.forEach((point, index) => {
                newPoints[index] = point / scale;
            });

            newAttr.points = newPoints;
        }

        if ('data_diagonalInches' in node) {
            newAttr.data_diagonalInches = node.data_diagonalInches;
        }

        if (node.data_certifiedDisplayIndex != null) {
            newAttr.data_certifiedDisplayIndex = node.data_certifiedDisplayIndex;
        }

        /* displayCustom DISCAS inputs. */
        if (node.data_percentElementHeight != null) newAttr.data_percentElementHeight = node.data_percentElementHeight;
        if (node.data_aspectRatio != null) newAttr.data_aspectRatio = node.data_aspectRatio;
        if (node.data_eyeLevel != null) newAttr.data_eyeLevel = node.data_eyeLevel;

        /* Speaker Reach inputs. */
        SPEAKER_REACH_ATTRS.forEach(k => { if (node[k] != null) newAttr[k] = node[k]; });

        if ('data_zPosition' in node) {
            newAttr.data_zPosition = node.data_zPosition;
        }

        if ('data_vHeight' in node) {
            newAttr.data_vHeight = node.data_vHeight;
        }

        if ('cornerRadius' in node.attrs) {
            if (node.attrs.cornerRadius.length > 1) {
                newAttr.tblRectRadius = node.attrs.cornerRadius[2] / scale;
            }

            if (node.attrs.cornerRadius[0] != node.attrs.cornerRadius[2]) {
                newAttr.tblRectRadiusRight = node.attrs.cornerRadius[0] / scale;
            }
        }

        if ('data_labelField' in node) {
            newAttr.data_labelField = node.data_labelField;
        }

        if ('data_fovHidden' in node) {
            newAttr.data_fovHidden = node.data_fovHidden;
        }

        if ('item.data_audioHidden' in node) {
            newAttr.data_audioHidden = node.data_audioHidden
        }

        if ('data_role' in node) {
            newAttr.data_role = node.data_role;
        }

        if ('data_color' in node) {
            newAttr.data_color = node.data_color;
        }

        if ('data_mount' in node) {
            newAttr.data_mount = node.data_mount;
        }

        if ('data_tilt' in node) {
            newAttr.data_tilt = node.data_tilt;
        }

        if ('data_slant' in node) {
            newAttr.data_slant = node.data_slant;
        }

        if ('data_trapNarrowWidth' in node && !isNaN(node.data_trapNarrowWidth)) {
            newAttr.data_trapNarrowWidth = node.data_trapNarrowWidth;
        }

        if ('data_layerId' in node && node.data_layerId) {
            newAttr.data_layerId = node.data_layerId;
        }

        /* Complete-group members only; pasteItems remaps groupid. */
        if (node.data_groupId && completeGroupIds.has(node.data_groupId)) {
            newAttr.data_groupId = node.data_groupId;
        }

        /* CustomItem membership — same rule as Group above. */
        if (node.data_customItemId && completeCustomItemIds.has(node.data_customItemId)) {
            newAttr.data_customItemId = node.data_customItemId;
        }

        /* Configurable fill/opacity — no UUID remapping needed. */
        if (node.data_fill) {
            newAttr.data_fill = node.data_fill;
        }
        if (node.data_opacity != null && Number(node.data_opacity) !== 1) {
            newAttr.data_opacity = Number(node.data_opacity);
        }

        /* wdText font size — preserve through copy/paste. */
        if (node.data_fontSize != null) {
            newAttr.data_fontSize = Number(node.data_fontSize);
        }

        /* Dimension Line line width + pointer size — preserve through copy/paste. */
        if (node.data_lineWidth != null) {
            newAttr.data_lineWidth = Number(node.data_lineWidth);
        }
        if (node.data_pointerSize != null) {
            newAttr.data_pointerSize = Number(node.data_pointerSize);
        }

        /* wallChairs chair-on-center spacing — preserve through copy/paste. */
        if (node.data_chairSpacing != null) {
            newAttr.data_chairSpacing = Number(node.data_chairSpacing);
        }

        if (node.data_radius2 != null) {
            newAttr.data_radius2 = Number(node.data_radius2);
        }

        if (node.data_lineType) {
            newAttr.data_lineType = node.data_lineType;
        }

        if (node.data_customWindows != null) {
            newAttr.data_customWindows = structuredClone(node.data_customWindows).map(w => ({ ...w, id: crypto.randomUUID() }));
        }

        if (node.data_firstGridWidth != null) {
            newAttr.data_firstGridWidth = Number(node.data_firstGridWidth);
        }
        if (node.data_firstGridLength != null) {
            newAttr.data_firstGridLength = Number(node.data_firstGridLength);
        }
        if (node.data_gridWidth != null) {
            newAttr.data_gridWidth = Number(node.data_gridWidth);
        }
        if (node.data_gridLength != null) {
            newAttr.data_gridLength = Number(node.data_gridLength);
        }

        if (node.data_roomSurfaces != null) {
            newAttr.data_roomSurfaces = structuredClone(node.data_roomSurfaces);
        }
        if (node.data_workspace != null) {
            newAttr.data_workspace = structuredClone(node.data_workspace);
        }
        if (node.data_software) {
            newAttr.data_software = node.data_software;
        }
        if (node.data_roomNotes) {
            newAttr.data_roomNotes = node.data_roomNotes;
        }
        if (node.data_roomHeight != null) {
            newAttr.data_roomHeight = Number(node.data_roomHeight);
        }

        clipBoardArray.push({ deviceId: deviceId, parent: node.getParent().name(), newAttr: newAttr, uuid: crypto.randomUUID() });

    });

    itemsObj.items = clipBoardArray;
    canvasClipBoard.items = clipBoardArray;


    /* get transform (tr) upper left hand corner in pixels and adjust for zoom, pan and scale.  */
    let canvasPixelX = (tr.x() + dx) / zoomScaleX;
    let canvasPixelY = (tr.y() + dy) / zoomScaleY;

    let unitX = (canvasPixelX - pxOffset) / scale;
    let unitY = (canvasPixelY - pxOffset) / scale;

    canvasClipBoard.upperLeft = { x: unitX, y: unitY };

    canvasClipBoard.sessionId = sessionId;
    canvasClipBoard.unit = roomObj.unit;
    setItemForLocalStorage('copyItemsObj', JSON.stringify(canvasClipBoard));


}

/* when the ctrl+C / cmd+C shortcut is used */
function copyItems() {
    copyToCanvasClipBoard();
}

/* when the ctrl+X / cmd+X shortcut is used */
function cutItems() {
    copyToCanvasClipBoard();
    deleteTrNodes();
}

/* when copying items between tabs/windows, allows for a newly opened tab/window to have a copy of the Canvas Clipboard */
function loadLastCopyItem() {
    let newCanvasClipBoard = JSON.parse(localStorage.getItem('copyItemsObj'));
    if (newCanvasClipBoard) {
        canvasClipBoard = newCanvasClipBoard;
    }
}

/* paste item in canvasClipBoard to canvas.  if duplicate = true, offset from current object. If duplicate = false, paste at the mouse arrow location */
function pasteItems(duplicate = true) {
    tr.nodes([]);
    let itemsObj = structuredClone(canvasClipBoard);
    let xOffset = 0, yOffset = 0;
    if (itemsObj.unit) {

        if (roomObj.unit != itemsObj.unit) {
            let newItems = [];
            let ratio = 3.28084;
            if (roomObj.unit === 'feet') {
                ratio = ratio;
            } else {
                ratio = 1 / ratio;
            }

            itemsObj.items.forEach((item, index) => {
                /* Group/CustomItem rects use groupAttrs/customItemAttrs for unit conversion. */
                if (item.isGroupRect) {
                    item.groupAttrs = convertItemUnitBasedOnRatio(item.groupAttrs, ratio);
                } else if (item.isCustomItemRect) {
                    item.customItemAttrs = convertItemUnitBasedOnRatio(item.customItemAttrs, ratio);
                } else {
                    item.newAttr = convertItemUnitBasedOnRatio(item.newAttr, ratio);
                }
            });

        }

        checkForMultipleCodecsOnPaste(itemsObj.items.filter(it => !it.isGroupRect && !it.isCustomItemRect));

    } else {
        return;
    }

    /* oldGroupId/oldCustomItemId → fresh ids for remapping members. */
    const oldToNewGroupId = {};
    const oldToNewCustomItemId = {};
    itemsObj.items.forEach(it => {
        if (it.isGroupRect && it.oldGroupId) {
            oldToNewGroupId[it.oldGroupId] = crypto.randomUUID();
        }
        if (it.isCustomItemRect && it.oldCustomItemId) {
            oldToNewCustomItemId[it.oldCustomItemId] = crypto.randomUUID();
        }
    });

    let uuids = [];

    if (duplicate) {


        if (itemsObj.items.length === 1 && !itemsObj.items[0].isGroupRect && !itemsObj.items[0].isCustomItemRect && itemsObj.items[0].deviceId.startsWith('chair')) {
            let itemAttr = itemsObj.items[0].newAttr;
            let offset = (roomObj.unit === 'feet') ? 2.35 : 2.35 / 3.28084;
            let rotation = itemAttr.rotation;
            if (rotation === 180) {
                offset = offset * -1;
            }
            if (rotation < 0) {
                offset = offset * -1;
            };

            let newLocation = findNewTransformationCoordinate({ x: itemAttr.x, y: itemAttr.y, rotation: rotation }, offset, 0);
            xOffset = itemAttr.x - newLocation.x;
            yOffset = itemAttr.y - newLocation.y;


        } else {
            xOffset = (stage.width() * 0.04) / scale;
            yOffset = (stage.height() * 0.04) / scale;
        }


    } else if (mouseUnit.x < (unit === 'feet' ? -1.5 : -0.45) || mouseUnit.y < (unit === 'feet' ? -1.5 : -0.45) || mouseUnit.x > (roomObj.room.roomWidth * 1.04) || mouseUnit.y > (roomObj.room.roomLength * 1.04)) {
        /* if the mouse is off the canvas, don't paste */
        return;
    } else {
        /* adjust paste offset based on tr captured location compared to the current mouse location. */
        xOffset = mouseUnit.x - itemsObj.upperLeft.x;
        yOffset = mouseUnit.y - itemsObj.upperLeft.y;
    }


    /* Collect member uuids per new group/customItem for groupMembers arrays. */
    const newMembersByGroupId = {};
    const newMembersByCustomItemId = {};

    itemsObj.items.forEach(item => {

        if (item.isGroupRect) return;
        if (item.isCustomItemRect) return;

        /* if pasted item references a layer that no longer exists, assign to Default */
        if (item.newAttr.data_layerId && item.newAttr.data_layerId !== '0' && item.newAttr.data_layerId !== '1') {
            if (!getLayerById(item.newAttr.data_layerId)) {
                item.newAttr.data_layerId = '0';
            }
        }

        /* Remap or drop group/customItem ids for incomplete bundles. */
        if (item.newAttr.data_groupId) {
            const newGid = oldToNewGroupId[item.newAttr.data_groupId];
            if (newGid) {
                item.newAttr.data_groupId = newGid;
            } else {
                delete item.newAttr.data_groupId;
            }
        }

        /* Same remap for customItem. */
        if (item.newAttr.data_customItemId) {
            const newCid = oldToNewCustomItemId[item.newAttr.data_customItemId];
            if (newCid) {
                item.newAttr.data_customItemId = newCid;
            } else {
                delete item.newAttr.data_customItemId;
            }
        }

        let uuid = crypto.randomUUID();
        uuids.push(uuid);
        item.newAttr.x = item.newAttr.x + xOffset;
        item.newAttr.y = item.newAttr.y + yOffset;
        itemCount++;
        insertShapeItem(item.deviceId, item.parent, item.newAttr, uuid);

        if (item.newAttr.data_groupId) {
            (newMembersByGroupId[item.newAttr.data_groupId] = newMembersByGroupId[item.newAttr.data_groupId] || []).push(uuid);
        }
        if (item.newAttr.data_customItemId) {
            (newMembersByCustomItemId[item.newAttr.data_customItemId] = newMembersByCustomItemId[item.newAttr.data_customItemId] || []).push(uuid);
        }

    })


    /* Second pass: materialize pasted Groups. */
    itemsObj.items.forEach(item => {
        if (!item.isGroupRect) return;
        const newGroupId = oldToNewGroupId[item.oldGroupId];
        if (!newGroupId) return;
        ensureGroups(roomObj);

        let layerId = item.groupAttrs.data_layerId || '0';
        if (layerId !== '0' && layerId !== '1' && !getLayerById(layerId)) {
            layerId = '0';
        }

        const newGroup = {
            groupid: newGroupId,
            //       name: item.groupAttrs.name || ('Group ' + (roomObj.groups.length + 1)),
            name: item.groupAttrs.name || (''),
            data_layerId: layerId,
            x: (item.groupAttrs.x || 0) + xOffset,
            y: (item.groupAttrs.y || 0) + yOffset,
            width: item.groupAttrs.width || 0,
            height: item.groupAttrs.height || 0,
            rotation: item.groupAttrs.rotation || 0,
            data_zPosition: parseFloat(item.groupAttrs.data_zPosition) || 0,
            groupMembers: newMembersByGroupId[newGroupId] || [],
        };

        roomObj.groups.push(newGroup);
        insertGroupRect(newGroup);
        uuids.push(newGroupId);
    });

    /* Third pass: materialize pasted CustomItems. */
    itemsObj.items.forEach(item => {
        if (!item.isCustomItemRect) return;
        const newCustomItemId = oldToNewCustomItemId[item.oldCustomItemId];
        if (!newCustomItemId) return;
        ensureCustomItems(roomObj);

        let layerId = item.customItemAttrs.data_layerId || '0';
        if (layerId !== '0' && layerId !== '1' && !getLayerById(layerId)) {
            layerId = '0';
        }

        const newCustomItem = {
            customitemid: newCustomItemId,
            customItemBaseId: item.customItemAttrs.customItemBaseId || crypto.randomUUID(),
            name: item.customItemAttrs.name || '',
            author: item.customItemAttrs.author || '',
            description: item.customItemAttrs.description || '',
            version: item.customItemAttrs.version || '1',
            data_layerId: layerId,
            x: (item.customItemAttrs.x || 0) + xOffset,
            y: (item.customItemAttrs.y || 0) + yOffset,
            width: item.customItemAttrs.width || 0,
            height: item.customItemAttrs.height || 0,
            rotation: item.customItemAttrs.rotation || 0,
            data_zPosition: parseFloat(item.customItemAttrs.data_zPosition) || 0,
            customItemMembers: newMembersByCustomItemId[newCustomItemId] || [],
        };

        roomObj.customItems.push(newCustomItem);
        insertCustomItemRect(newCustomItem);
        uuids.push(newCustomItemId);
    });


    trNodesFromUuids(uuids, true);  /* select the newly pasted items */

    // stage.draw();

}

function duplicateItems() {
    copyToCanvasClipBoard();
    pasteItems(true);
}

/* enter an array of UUIDs and select as part of trnodes */
function trNodesFromUuids(uuids, save = true) {
    let trNodes = [];
    setTimeout(() => {
        /* select newly copy items for tr nodes. Timeout is so canvas/Konva has time to update. */
        uuids.forEach((uuid) => {
            let node = stage.find('#' + uuid)[0];
            //      if (node && !(isActiveRoomPart && (node.data_deviceid === 'boxRoomPart' || node.data_deviced === 'polyRoom'))){
            if (node) {
                trNodes.push(node);
            }

        });

        tr.nodes(trNodes);
        enableCopyDelBtn();
        if (save) {
            canvasToJson();
        }

        if (uuids.length === 1) {
            updateFormatDetails(uuids[0]);
        }

        if (uuids.length === 1) {
            snapCenterToIncrement(tr.nodes()[0]);
        }

    }, 200);
}
