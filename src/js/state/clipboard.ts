/* Copy, cut, paste and duplicate placed items and bundles. */

interface ClipboardPlacedItemAttributes extends Record<string, unknown> {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    points?: number[];
    data_layerId?: string;
    data_groupId?: string;
    data_customItemId?: string;
    data_customWindows?: unknown[];
}

interface ClipboardGroupAttributes extends Record<string, unknown> {
    name?: string;
    data_layerId?: string;
    data_zPosition?: number | string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    rotation?: number;
}

interface ClipboardCustomItemAttributes extends ClipboardGroupAttributes {
    name?: string;
    author?: string;
    description?: string;
    version?: string;
    customItemBaseId?: string | null;
}

type ClipboardEntry =
    | { isGroupRect: true; isCustomItemRect?: false; oldGroupId: string; groupAttrs: ClipboardGroupAttributes }
    | { isGroupRect?: false; isCustomItemRect: true; oldCustomItemId: string; customItemAttrs: ClipboardCustomItemAttributes }
    | { isGroupRect?: false; isCustomItemRect?: false; deviceId: string; parent: string; newAttr: ClipboardPlacedItemAttributes; uuid: string };

interface CanvasClipboard {
    unit: RoomUnit;
    items: ClipboardEntry[];
    upperLeft: GeometryPoint;
    sessionId?: string;
}

interface ClipboardItemNode extends KonvaDrawNode {
    data_deviceid?: string;
    data_groupId?: string;
    data_customItemId?: string;
    data_diagonalInches?: unknown;
    data_vHeight?: unknown;
    data_labelField?: unknown;
    data_fovHidden?: unknown;
    data_audioHidden?: unknown;
    data_role?: unknown;
    data_color?: unknown;
    data_mount?: unknown;
    data_tilt?: unknown;
    data_slant?: unknown;
    data_trapNarrowWidth?: unknown;
}

function copyNumber(value: unknown): number {
    return Number(value);
}

function isCanvasClipboard(value: unknown): value is CanvasClipboard {
    if (!value || typeof value !== 'object') return false;
    const clipboard = value as Record<string, unknown>;
    if (!Array.isArray(clipboard.items) || (clipboard.unit !== 'feet' && clipboard.unit !== 'meters')) return false;
    const upperLeft = clipboard.upperLeft;
    if (!upperLeft || typeof upperLeft !== 'object'
        || typeof (upperLeft as Record<string, unknown>).x !== 'number'
        || typeof (upperLeft as Record<string, unknown>).y !== 'number') return false;
    return clipboard.items.every(isClipboardEntry);
}

function isClipboardEntry(value: unknown): value is ClipboardEntry {
    if (!value || typeof value !== 'object') return false;
    const entry = value as Record<string, unknown>;
    if (entry.isGroupRect === true) return typeof entry.oldGroupId === 'string' && isClipboardGroupAttributes(entry.groupAttrs);
    if (entry.isCustomItemRect === true) return typeof entry.oldCustomItemId === 'string' && isClipboardCustomItemAttributes(entry.customItemAttrs);
    return typeof entry.deviceId === 'string' && typeof entry.parent === 'string'
        && typeof entry.uuid === 'string' && isClipboardItemAttributes(entry.newAttr);
}

function isClipboardRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isClipboardItemAttributes(value: unknown): value is ClipboardPlacedItemAttributes {
    if (!isClipboardRecord(value)) return false;
    return typeof value.x === 'number' && typeof value.y === 'number'
        && typeof value.width === 'number' && typeof value.height === 'number'
        && typeof value.rotation === 'number'
        && (value.points === undefined || (Array.isArray(value.points) && value.points.every(point => typeof point === 'number')))
        && (value.data_layerId === undefined || typeof value.data_layerId === 'string')
        && (value.data_groupId === undefined || typeof value.data_groupId === 'string')
        && (value.data_customItemId === undefined || typeof value.data_customItemId === 'string')
        && (value.data_customWindows === undefined || Array.isArray(value.data_customWindows));
}

function isClipboardGroupAttributes(value: unknown): value is ClipboardGroupAttributes {
    if (!isClipboardRecord(value)) return false;
    return typeof value.x === 'number' && typeof value.y === 'number'
        && typeof value.width === 'number' && typeof value.height === 'number'
        && typeof value.rotation === 'number'
        && (value.name === undefined || typeof value.name === 'string')
        && (value.data_layerId === undefined || typeof value.data_layerId === 'string')
        && (value.data_zPosition === undefined || typeof value.data_zPosition === 'number' || typeof value.data_zPosition === 'string');
}

function isClipboardCustomItemAttributes(value: unknown): value is ClipboardCustomItemAttributes {
    return isClipboardGroupAttributes(value)
        && (value.author === undefined || typeof value.author === 'string')
        && (value.description === undefined || typeof value.description === 'string')
        && (value.version === undefined || typeof value.version === 'string')
        && (value.customItemBaseId === undefined || value.customItemBaseId === null || typeof value.customItemBaseId === 'string');
}

function isGroupClipboardEntry(entry: ClipboardEntry): entry is Extract<ClipboardEntry, { isGroupRect: true }> {
    return entry.isGroupRect === true;
}

function isCustomItemClipboardEntry(entry: ClipboardEntry): entry is Extract<ClipboardEntry, { isCustomItemRect: true }> {
    return entry.isCustomItemRect === true;
}

function isPlacedItemClipboardEntry(entry: ClipboardEntry): entry is Extract<ClipboardEntry, { deviceId: string }> {
    return !entry.isGroupRect && !entry.isCustomItemRect;
}

function copyToCanvasClipBoard(nodes: KonvaDrawNode[] = tr.nodes()): void {
    const itemsObj: CanvasClipboard = { unit: roomObj.unit, items: [], upperLeft: { x: 0, y: 0 } };

    const clipBoardArray: ClipboardEntry[] = [];

    /* Complete bundle only: rect + all members round-trip; else paste ungrouped. */
    const selectedRectGroupIds = new Set<string>();
    const selectedMemberIdsByGroup: Record<string, Set<string>> = {};
    const selectedRectCustomItemIds = new Set<string>();
    const selectedMemberIdsByCustomItem: Record<string, Set<string>> = {};
    nodes.forEach(canvasNode => {
        const n = canvasNode as ClipboardItemNode;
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
    const completeGroupIds = new Set<string>();
    selectedRectGroupIds.forEach(gid => {
        const group = getGroupById(gid);
        if (!group) return;
        const present = selectedMemberIdsByGroup[gid] || new Set();
        const allHere = (group.groupMembers || []).every(id => present.has(id));
        if (allHere) completeGroupIds.add(gid);
    });
    const completeCustomItemIds = new Set<string>();
    selectedRectCustomItemIds.forEach(cid => {
        const customItem = getCustomItemById(cid);
        if (!customItem) return;
        const present = selectedMemberIdsByCustomItem[cid] || new Set();
        const allHere = (customItem.customItemMembers || []).every(id => present.has(id));
        if (allHere) completeCustomItemIds.add(cid);
    });

    nodes.forEach((canvasNode) => {
        const node = canvasNode as ClipboardItemNode;
        /* Group rect: special clipboard entry (geometry lives in roomObj.groups). */
        if (node.data_deviceid === 'group') {
            const oldGroupId = node.data_groupId;
            if (!oldGroupId) return;
            if (!completeGroupIds.has(oldGroupId)) return;
            const group = getGroupById(oldGroupId);
            if (!group) return;
            clipBoardArray.push({
                isGroupRect: true,
                oldGroupId: oldGroupId,
                groupAttrs: {
                    name: group.name,
                    data_layerId: group.data_layerId || '0',
                    data_zPosition: parseFloat(String(group.data_zPosition)) || 0,
                    x: Number(group.x || 0),
                    y: Number(group.y || 0),
                    width: Number(group.width || 0),
                    height: Number(group.height || 0),
                    rotation: Number(group.rotation || 0),
                },
            });
            return;
        }

        /* CustomItem rect: preserve customItemBaseId (strict-family). */
        if (node.data_deviceid === 'customItem') {
            const oldCustomItemId = node.data_customItemId;
            if (!oldCustomItemId) return;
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
                    data_zPosition: parseFloat(String(customItem.data_zPosition)) || 0,
                    x: Number(customItem.x || 0),
                    y: Number(customItem.y || 0),
                    width: Number(customItem.width || 0),
                    height: Number(customItem.height || 0),
                    rotation: Number(customItem.rotation || 0),
                },
            });
            return;
        }

        const attrs = node.attrs;
        const deviceId = node.data_deviceid;
        if (!deviceId) return;

        if (!('rotation' in attrs)) {
            node.rotation(0);
        }

        const rotation = Number(attrs.rotation || 0);
        let center: GeometryPoint = { x: node.x(), y: node.y() };

        /* Read the class off the device definition rather than the node's current parent, which is only
         * ever standing in for it. */
        const anchorGroup = allDeviceTypes[deviceId]?.parentGroup;

        if (isTopLeftAnchoredGroup(anchorGroup ?? '')) {
            center.x = node.x();
            center.y = node.y();
        } else {
            center = getNodeCenter(node);
        }

        const newAttr: ClipboardPlacedItemAttributes = {
            x: (center.x - pxOffset) / scale,
            y: (center.y - pyOffset) / scale,
            width: copyNumber(attrs.width) / scale,
            height: copyNumber(attrs.height) / scale,
            rotation,
        };

        if (Array.isArray(attrs.points)) {
            const newPoints = attrs.points.map(point => copyNumber(point) / scale);
            newAttr.points = newPoints;
        }

        if ('data_diagonalInches' in node) {
            newAttr.data_diagonalInches = node.data_diagonalInches;
        }

        itemNodeData.readDisplayAndSpeakerSettings(node, newAttr);

        if ('data_zPosition' in node) {
            newAttr.data_zPosition = node.data_zPosition;
        }

        if ('data_vHeight' in node) {
            newAttr.data_vHeight = node.data_vHeight;
        }

        const cornerRadius = node.attrs.cornerRadius;
        if (Array.isArray(cornerRadius)) {
            if (cornerRadius.length > 1) {
                newAttr.tblRectRadius = copyNumber(cornerRadius[2]) / scale;
            }

            if (cornerRadius[0] != cornerRadius[2]) {
                newAttr.tblRectRadiusRight = copyNumber(cornerRadius[0]) / scale;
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

        if ('data_trapNarrowWidth' in node && !Number.isNaN(copyNumber(node.data_trapNarrowWidth))) {
            newAttr.data_trapNarrowWidth = node.data_trapNarrowWidth;
        }

        if ('data_layerId' in node && typeof node.data_layerId === 'string' && node.data_layerId) {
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

        itemNodeData.readSettings(node, newAttr);
        if (Array.isArray(newAttr.data_customWindows)) {
            newAttr.data_customWindows = newAttr.data_customWindows.map(window => ({
                ...(isClipboardRecord(window) ? window : {}), id: crypto.randomUUID(),
            }));
        }

        const parent = node.getParent();
        if (parent) clipBoardArray.push({ deviceId, parent: parent.name(), newAttr, uuid: crypto.randomUUID() });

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
    const rawClipboard = localStorage.getItem('copyItemsObj');
    const parsedClipboard: unknown = rawClipboard ? JSON.parse(rawClipboard) : null;
    if (isCanvasClipboard(parsedClipboard)) {
        canvasClipBoard = parsedClipboard;
    }
}

/* paste item in canvasClipBoard to canvas.  if duplicate = true, offset from current object. If duplicate = false, paste at the mouse arrow location */
function pasteItems(duplicate = true) {
    tr.nodes([]);
    const storedClipboard: unknown = structuredClone(canvasClipBoard);
    if (!isCanvasClipboard(storedClipboard)) return;
    const itemsObj = storedClipboard;
    let xOffset = 0, yOffset = 0;
    if (itemsObj.unit) {

        if (roomObj.unit != itemsObj.unit) {
            let ratio = 3.28084;
            if (roomObj.unit === 'feet') {
                ratio = ratio;
            } else {
                ratio = 1 / ratio;
            }

            itemsObj.items.forEach(item => {
                /* Group/CustomItem rects use groupAttrs/customItemAttrs for unit conversion. */
                if (isGroupClipboardEntry(item)) {
                    item.groupAttrs = convertItemUnitBasedOnRatio(item.groupAttrs, ratio);
                } else if (isCustomItemClipboardEntry(item)) {
                    item.customItemAttrs = convertItemUnitBasedOnRatio(item.customItemAttrs, ratio);
                } else {
                    item.newAttr = convertItemUnitBasedOnRatio(item.newAttr, ratio);
                }
            });

        }

        checkForMultipleCodecsOnPaste(itemsObj.items.filter(isPlacedItemClipboardEntry));
    }

    /* oldGroupId/oldCustomItemId → fresh ids for remapping members. */
    const oldToNewGroupId: Record<string, string> = {};
    const oldToNewCustomItemId: Record<string, string> = {};
    itemsObj.items.forEach(it => {
        if (isGroupClipboardEntry(it)) {
            oldToNewGroupId[it.oldGroupId] = crypto.randomUUID();
        }
        if (isCustomItemClipboardEntry(it)) {
            oldToNewCustomItemId[it.oldCustomItemId] = crypto.randomUUID();
        }
    });

    const uuids: string[] = [];

    if (duplicate) {


        if (itemsObj.items.length === 1 && isPlacedItemClipboardEntry(itemsObj.items[0]) && itemsObj.items[0].deviceId.startsWith('chair')) {
            const itemAttr = itemsObj.items[0].newAttr;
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


    } else if (mouseUnit.x < (unit === 'feet' ? -1.5 : -0.45) || mouseUnit.y < (unit === 'feet' ? -1.5 : -0.45) || mouseUnit.x > (Number(roomObj.room.roomWidth) * 1.04) || mouseUnit.y > (Number(roomObj.room.roomLength) * 1.04)) {
        /* if the mouse is off the canvas, don't paste */
        return;
    } else {
        /* adjust paste offset based on tr captured location compared to the current mouse location. */
        xOffset = mouseUnit.x - itemsObj.upperLeft.x;
        yOffset = mouseUnit.y - itemsObj.upperLeft.y;
    }


    /* Collect member uuids per new group/customItem for groupMembers arrays. */
    const newMembersByGroupId: Record<string, string[]> = {};
    const newMembersByCustomItemId: Record<string, string[]> = {};

    itemsObj.items.forEach(item => {

        if (!isPlacedItemClipboardEntry(item)) return;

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
        if (!isGroupClipboardEntry(item)) return;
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
            data_zPosition: parseFloat(String(item.groupAttrs.data_zPosition)) || 0,
            groupMembers: newMembersByGroupId[newGroupId] || [],
        };

        (roomObj.groups ??= []).push(newGroup);
        insertGroupRect(newGroup);
        uuids.push(newGroupId);
    });

    /* Third pass: materialize pasted CustomItems. */
    itemsObj.items.forEach(item => {
        if (!isCustomItemClipboardEntry(item)) return;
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
            data_zPosition: parseFloat(String(item.customItemAttrs.data_zPosition)) || 0,
            customItemMembers: newMembersByCustomItemId[newCustomItemId] || [],
        };

        (roomObj.customItems ??= []).push(newCustomItem);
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
function trNodesFromUuids(uuids: string[], save = true): void {
    const trNodes: KonvaDrawNode[] = [];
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
