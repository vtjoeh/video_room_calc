/* Reconcile room data and Konva nodes for save, redraw and history. */

interface CanvasSyncOverlayRecord extends Record<string, unknown> {
    cameraCoverage?: boolean;
    displayDistanceCoverage?: boolean;
    microphoneCoverage?: boolean;
    gridLines?: boolean;
    speakerCoverage?: boolean;
    overlayLabels?: boolean;
}

interface CanvasSyncNodeAttributes extends Record<string, unknown> {
    id: string;
    name?: string;
    x: number;
    y: number;
    rotation?: number;
    width?: number;
    height?: number;
    cornerRadius?: number[];
    points?: number[];
}

interface CanvasSyncNode extends KonvaDrawNode {
    attrs: CanvasSyncNodeAttributes;
    data_type?: string;
    data_deviceid?: string;
    data_diagonalInches?: number;
    data_zPosition?: number;
    data_vHeight?: number | string;
    data_labelField?: string;
    data_fovHidden?: boolean;
    data_audioHidden?: boolean;
    data_dispDistHidden?: boolean;
    data_trapNarrowWidth?: number;
    data_role?: unknown;
    data_color?: unknown;
    data_mount?: unknown;
    data_tilt?: number;
    data_slant?: number;
    data_layerId?: string;
    data_groupId?: string;
    data_customItemId?: string;
}

interface CanvasSyncItem extends PlacedItemRecord, Record<string, unknown> {
    id: string;
    name?: string;
    type?: string;
    data_deviceid?: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
    length?: number;
    rotation: number;
    points?: number[];
    cornerRadius?: number[];
    tblRectRadius?: number;
    tblRectRadiusRight?: number;
    data_zPosition?: number;
    data_vHeight?: number | string;
    data_trapNarrowWidth?: number;
    data_layerId?: string;
    data_groupId?: string;
    data_customItemId?: string;
}

function isCanvasSyncRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function currentCanvasRoomState(): CanvasSyncRoomState {
    return roomObj as CanvasSyncRoomState;
}

function requiredValueElement(id: string): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
    const element = document.getElementById(id);
    if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)) {
        throw new Error(`Expected a value control with id ${id}`);
    }
    return element;
}

/* Backward-compat: rename legacy `layersVisible` + `gr*` keys to new schema on load. */
function migrateLegacyOverlayKeys(value: unknown): void {
    if (!isCanvasSyncRecord(value)) return;
    const obj = value;
    const src = obj.layersVisible;
    if (!isCanvasSyncRecord(src) || obj.overlaysVisible) return; /* already migrated */
    const dst: Record<string, unknown> = {};
    if ('grShadingCamera' in src) dst.cameraCoverage = src.grShadingCamera;
    if ('grShadingMicrophone' in src) dst.microphoneCoverage = src.grShadingMicrophone;
    if ('grShadingSpeaker' in src) dst.speakerCoverage = src.grShadingSpeaker;
    if ('grDisplayDistance' in src) dst.displayDistanceCoverage = src.grDisplayDistance;
    if ('grLabels' in src) dst.overlayLabels = src.grLabels;
    if ('gridLines' in src) dst.gridLines = src.gridLines;
    obj.overlaysVisible = dst;
    delete obj.layersVisible;
}

/* Ensure obj.overlaysVisible exists with every required key; migrates legacy layersVisible and fills defaults. */
function ensureOverlaysVisibleDefaulted(value: unknown): void {
    if (!isCanvasSyncRecord(value)) return;
    const obj = value;
    migrateLegacyOverlayKeys(obj);
    const defaults: Record<string, boolean> = {
        cameraCoverage: true,
        displayDistanceCoverage: false,
        microphoneCoverage: false,
        gridLines: true,
        speakerCoverage: false,
        overlayLabels: false
    };
    if (!isCanvasSyncRecord(obj.overlaysVisible)) {
        obj.overlaysVisible = Object.assign({}, defaults);
        return;
    }
    for (const k in defaults) {
        if (!Object.prototype.hasOwnProperty.call(obj.overlaysVisible, k)) {
            obj.overlaysVisible[k] = defaults[k];
        }
    }
}

function createRoomId(): string {
    return crypto.randomUUID();
}

function resetRoomObj() {
    const state = currentCanvasRoomState();

    state.name = ''; /* Pre-creating objects now so the order shows up on top in JSON file. */
    state.trNodes = []; /* These are the selected shape items used for undo / redo. Does not need to be saved in URL */
    state.overlaysVisible.cameraCoverage = true;  /* true or false */
    state.overlaysVisible.displayDistanceCoverage = false; /* true or false */
    state.overlaysVisible.microphoneCoverage = false;  /* true or false */
    state.overlaysVisible.gridLines = true; /* true or false */
    state.overlaysVisible.speakerCoverage = false;  /* true or false */
    state.overlaysVisible.overlayLabels = false;
    state.layers = getDefaultLayers();

    state.items = [];

    state.workspace.theme = 'standard';

    state.software = '';
    state.authorVersion = '';
    state.room = {
        "roomWidth": 26,
        "roomLength": 20,
        "roomHeight": "",
        "tableWidth": 4,
        "tableLength": 10,
        "distDisplayToTable": 5,
        "frntWallToTv": 0.5,
        "tvDiag": 65,
        "drpTvNum": 1,
    };

    state.groups = [];
    state.customItems = [];

    state.multiRoomFloorPlanMode = false;

    state.roomSurfaces =
    {
        leftwall: { type: 'regular', acousticTreatment: false },
        videowall: { type: 'regular', acousticTreatment: false },
        rightwall: { type: 'regular', acousticTreatment: false },
        backwall: { type: 'regular', acousticTreatment: false }
    }


    deleteBackgroundImage();

    disableRoomSettings(false);
    const backToFloorPlan = document.getElementById('btnBackToFloorPlan');
    if (backToFloorPlan) backToFloorPlan.style.display = 'none';

    activeRoomX = 0;
    activeRoomY = 0;
    isActiveRoomPart = false;
    activeRoomPartItem = null;

    requiredValueElement('tvDiag').value = '65';

    requiredValueElement('tableWidth').value = '4';

    requiredValueElement('tableLength').value = '10';

    requiredValueElement('frntWallToTv').value = '0.5';

    requiredValueElement('distDisplayToTable').value = '5';

    requiredValueElement('drpTvNum').value = '1';

    requiredValueElement('drpVideoDevice').value = 'roomBarPro';

    requiredValueElement('roomHeight').value = '';

    requiredValueElement('drpSoftware').value = 'select';

    requiredValueElement('authorVersion').value = '';

    wallBuilderOn(false);
    polyBuilderOn(false);

    canvasNodesMap.clear();
}

/* draws the roomObjToCanvas and caches the canvas */
function roomObjToCanvas(updateExisting = false): void {
    const state = currentCanvasRoomState();

    if (!updateExisting) {
        roomObjItemsMap.clear();
        // canvasNodesMap.clear();
    }

    itemCount = 0;

    layerTransform.data_scale = scale;
    layerTransform.data_pxOffset = pxOffset;
    layerTransform.data_pyOffset = pyOffset;

    syncCanvasItemPositions(state.items);
    state.items.forEach(item => {
        insertItem(item, item.id);
        if (!updateExisting) {
            roomObjItemsMap.set(item.id, item);
        }

        itemCount++;
    });

    console.info('total Items Inserted or Updated:', itemCount);

    /* Recompute group bounds only when missing (async image load pitfall). */
    if (state.groups && state.groups.length) {
        state.groups.forEach(g => {
            insertGroupRect(g);
            if (!g.width || !g.height) {
                if (g.groupid) measureGroupBoundsWhenDrawn(g.groupid, (g.groupMembers || []).length);
            }
        });
    }

    /* Same gate for CustomItem rects. */
    if (state.customItems && state.customItems.length) {
        state.customItems.forEach(c => {
            insertCustomItemRect(c);
            if ((!c.width || !c.height) && c.customitemid) {
                updateCustomItemBounds(c.customitemid);
            }
        });
    }

}

/* Incremental undo/redo Konva patcher — must not call saveToUndoArray(). */
function applyRoomObjDelta(prev: RoomObject, next: RoomObject): void {
    const undoApply = window.VRC && window.VRC.undoApply;
    if (!undoApply) {
        /* Defensive: module missing — surrender to the full-redraw path. */
        drawRoom(true, true, true);
        return;
    }

    const safeArr = <T>(value: unknown): T[] => Array.isArray(value) ? value as T[] : [];

    /* Detach tr before destroying nodes that may be selected. */
    tr.nodes([]);

    const nextItemsById = new Map<string, PlacedItemRecord>();
    safeArr<PlacedItemRecord>(next.items).forEach(i => {
        if (i && i.id) nextItemsById.set(i.id, i);
    });
    const nextGroupsById = new Map<string, BundleEntityRecord>();
    safeArr<BundleEntityRecord>(next.groups).forEach(g => {
        if (g && g.groupid) nextGroupsById.set(g.groupid, g);
    });
    const nextCustomItemsById = new Map<string, BundleEntityRecord>();
    safeArr<BundleEntityRecord>(next.customItems).forEach(c => {
        if (c && c.customitemid) nextCustomItemsById.set(c.customitemid, c);
    });

    syncCanvasItemPositions(safeArr<PlacedItemRecord>(next.items));
    const itemDiff = undoApply.diffItems(prev, next);

    function destroyItemNodeAndCoverage(id: string): void {
        const node = stage.find('#' + id)[0];
        if (!node) return;
        const audio = stage.find('#audio~' + id)[0]; if (audio) audio.destroy();
        const speaker = stage.find('#speaker~' + id)[0]; if (speaker) speaker.destroy();
        const fov = stage.find('#fov~' + id)[0]; if (fov) fov.destroy();
        const dispDist = stage.find('#dispDist~' + id)[0]; if (dispDist) dispDist.destroy();
        stage.find('#label~' + id).forEach(l => l.destroy());
        node.destroy();
        canvasNodesMap.delete(id);
    }

    itemDiff.removedIds.forEach(id => {
        destroyItemNodeAndCoverage(id);
        roomObjItemsMap.delete(id);
    });

    itemDiff.changedIds.forEach(id => {
        destroyItemNodeAndCoverage(id);
        const item = nextItemsById.get(id);
        if (item) {
            insertItem(item, item.id);
            roomObjItemsMap.set(item.id, item);
        }
    });

    itemDiff.addedIds.forEach(id => {
        const item = nextItemsById.get(id);
        if (item) {
            insertItem(item, item.id);
            roomObjItemsMap.set(item.id, item);
        }
    });

    /* Groups — insertGroupRect self-destroys stale rects. */
    const groupDiff = undoApply.diffGroups(prev, next);
    groupDiff.removedIds.forEach(gid => {
        if (typeof groupGroupRects !== 'undefined' && groupGroupRects) {
            const rect = groupGroupRects.find(n => n.data_groupId === gid)[0];
            if (rect) rect.destroy();
        }
    });
    const reinsertGroup = (gid: string): void => {
        const g = nextGroupsById.get(gid);
        if (g) insertGroupRect(g);
    };
    groupDiff.changedIds.forEach(reinsertGroup);
    groupDiff.addedIds.forEach(reinsertGroup);

    const ciDiff = undoApply.diffCustomItems(prev, next);
    ciDiff.removedIds.forEach(cid => {
        if (typeof groupCustomItemRects !== 'undefined' && groupCustomItemRects) {
            const rect = groupCustomItemRects.find(n => n.data_customItemId === cid)[0];
            if (rect) rect.destroy();
        }
    });
    const reinsertCustomItem = (cid: string): void => {
        const c = nextCustomItemsById.get(cid);
        if (c) insertCustomItemRect(c);
    };
    ciDiff.changedIds.forEach(reinsertCustomItem);
    ciDiff.addedIds.forEach(reinsertCustomItem);

    /* Layers — any list change reruns applyAllLayerStates. */
    if (undoApply.diffLayers(prev, next)) {
        if (typeof applyAllLayerStates === 'function') applyAllLayerStates();
        if (typeof renderLayersList === 'function') renderLayersList();
    }

    /* Overlays — explicit boolean skips saveToUndoArray in toggles. */
    const overlayChanges = undoApply.diffOverlays(prev, next);
    const nextOv = isCanvasSyncRecord(next.overlaysVisible) ? next.overlaysVisible : {};
    overlayChanges.forEach(key => {
        const v = !!nextOv[key];
        switch (key) {
            case 'cameraCoverage': cameraCoverageVisible(v); break;
            case 'microphoneCoverage': microphoneCoverageVisible(v); break;
            case 'speakerCoverage': speakerCoverageVisible(v); break;
            case 'displayDistanceCoverage': displayDistanceCoverageVisible(v); break;
            case 'overlayLabels': overlayLabelsVisible(v); break;
            case 'gridLines': gridLinesVisible(v); break;
        }
    });

    /* Background image geometry/opacity rides the fast path (same bgImageId guaranteed — a swap forces the fallback); re-insert from the restored roomObj so the node tracks the snapshot. */
    if (JSON.stringify(prev && prev.backgroundImage) !== JSON.stringify(next && next.backgroundImage)) {
        insertKonvaBackgroundImageFloor();
    }

    /* Rebuild roomObjItemsMap from the now-authoritative roomObj.items: after `roomObj = next`, unchanged items' map entries still point at the previous snapshot's orphan objects. */
    roomObjItemsMap.clear();
    roomObj.items.forEach(it => { if (it && it.id) roomObjItemsMap.set(it.id, it); });

    const selectionIds = Array.isArray(next.trNodes) ? next.trNodes.filter((id): id is string => typeof id === 'string') : [];
    trNodesFromUuids(selectionIds, false);

    /* The fallback branch gets this from drawRoom()'s tail; the fast path never redraws, so undoing or redoing
     * across the first or last Room Part would otherwise leave the labels, coverage buttons and menus in the
     * previous mode's dress. */
    applyMultiRoomModeUi();

    document.title = (next && next.name)
        ? ('VRC: ' + next.name)
        : 'Video Room Calculator by Joe Hughes';
}

function canvasToJson(): void {
    const state = currentCanvasRoomState();
    if (!addressBarUpdate) return;

    let overlapItemOutlines = layerTransform.find('#overlapItemOutline');

    overlapItemOutlines.forEach(node => {
        node.destroy();
    });

    const itemZposition = document.getElementById('itemZposition');
    if (itemZposition) itemZposition.style.backgroundColor = '';

    ensureCustomItemBaseIds(roomObj);

    updateRoomObjFromTrNode();

    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (konvaBackgroundImageFloor && typeof konvaBackgroundImageFloor.attrs.name === 'string') {
        /* Preserve bgImageId (IndexedDB ref, not inline bytes). */
        const preservedBgImageId = (state.backgroundImage && state.backgroundImage.bgImageId) || undefined;
        state.backgroundImage = {};
        state.backgroundImage.name = konvaBackgroundImageFloor.attrs.name;
        state.backgroundImage.x = ((Number(konvaBackgroundImageFloor.attrs.x) - pxOffset) / scale) + activeRoomX;
        state.backgroundImage.y = ((Number(konvaBackgroundImageFloor.attrs.y) - pyOffset) / scale) + activeRoomY;
        state.backgroundImage.width = konvaBackgroundImageFloor.width() / scale;
        state.backgroundImage.height = konvaBackgroundImageFloor.height() / scale;
        if (typeof konvaBackgroundImageFloor.attrs.id === 'string') state.backgroundImage.id = konvaBackgroundImageFloor.attrs.id;
        state.backgroundImage.opacity = requiredValueElement('transparencySlider').value;
        state.backgroundImage.rotation = konvaBackgroundImageFloor.rotation();
        if (preservedBgImageId) state.backgroundImage.bgImageId = preservedBgImageId;
    }

    trNodesUuidToRoomObj();

    /* Sync Group rect Konva positions back to state.groups */
    if (groupGroupRects && state.groups && state.groups.length) {
        groupGroupRects.getChildren().forEach(baseNode => {
            const node = baseNode as CanvasSyncNode;
            if (node.data_deviceid !== 'group') return;
            if (!node.data_groupId) return;
            const g = getGroupById(node.data_groupId);
            if (!g) return;
            g.x = ((node.x() - pxOffset) / scale) + activeRoomX;
            g.y = ((node.y() - pyOffset) / scale) + activeRoomY;
            g.width = node.width() / scale;
            g.height = node.height() / scale;
            g.rotation = node.rotation();
        });
    }

    /* Sync CustomItem rect Konva positions back to state.customItems */
    if (groupCustomItemRects && state.customItems && state.customItems.length) {
        groupCustomItemRects.getChildren().forEach(baseNode => {
            const node = baseNode as CanvasSyncNode;
            if (node.data_deviceid !== 'customItem') return;
            if (!node.data_customItemId) return;
            const c = getCustomItemById(node.data_customItemId);
            if (!c) return;
            c.x = ((node.x() - pxOffset) / scale) + activeRoomX;
            c.y = ((node.y() - pyOffset) / scale) + activeRoomY;
            c.width = node.width() / scale;
            c.height = node.height() / scale;
            c.rotation = node.rotation();
        });
    }

    clearTimeout(undoArrayTimer);

    if (!isRotatingRoom) {
        undoArrayTimer = setTimeout(function timerSaveToUndoArrayCreateShareableLink() {
            saveToUndoArray();
            createShareableLink();
            refreshRoomPartGhostState();

            document.title = state.name ? `VRC: ${state.name}` : 'Video Room Calculator by Joe Hughes';

        }, undoArrayTimeDelta)
    } else {
        isRotatingRoom = false;
        tr.nodes([]);
        state.trNodes = [];
        drawRoom(true, true, true);
    }


}

function updateRoomObjFromTrNode(): void {
    const state = currentCanvasRoomState();
    const previousItemCount = state.items.length;

    tr.nodes().forEach(baseNode => {
        const node = baseNode as CanvasSyncNode;
        /* Group/customItem rects live in state.groups/customItems, not items. */
        if (node.data_deviceid === 'group' || node.data_deviceid === 'customItem') return;

        let x: number;
        let y: number;
        let attrs = node.attrs;
        if (!('rotation' in attrs)) {
            node.rotation(0);
        }

        const rotation = Number(attrs.rotation ?? node.rotation());
        const deviceId = node.data_deviceid;
        if (!deviceId) return;
        const parentGroup = allDeviceTypes[deviceId]?.parentGroup;

        if (!parentGroup) {
            console.error('parentGroup not found for node:', attrs);
            return;
        }

        if (isTopLeftAnchoredGroup(parentGroup)) {
            x = attrs.x;
            y = attrs.y;
        } else {
            let center = getNodeCenter(node);
            x = center.x;
            y = center.y;
        }

        /* Round to URL encoder precision — avoids trNodes-only dedup false positives. */
        const itemAttr: CanvasSyncItem = {
            x: round(((x - pxOffset) / scale) + activeRoomX),
            y: round(((y - pyOffset) / scale) + activeRoomY),
            rotation: round(rotation, -1),
            type: node.data_type,
            data_deviceid: node.data_deviceid,
            id: node.id(),
            name: node.attrs.name,
        }

        if (Array.isArray(attrs.cornerRadius)) {
            if (attrs.cornerRadius.length > 1) {
                itemAttr.tblRectRadius = round(attrs.cornerRadius[2] / scale);
                if (attrs.cornerRadius[0] != attrs.cornerRadius[2]) {
                    itemAttr.tblRectRadiusRight = round(attrs.cornerRadius[0] / scale);
                }
            }
        }

        if (Array.isArray(attrs.points)) {
            itemAttr.points = attrs.points.map(point => point / scale);
        }

        if ('data_diagonalInches' in node) {
            itemAttr.data_diagonalInches = node.data_diagonalInches;
        }

        itemNodeData.readDisplayAndSpeakerSettings(node, itemAttr);

        if ('data_zPosition' in node) {
            itemAttr.data_zPosition = node.data_zPosition;
        }

        if ('data_vHeight' in node) {
            itemAttr.data_vHeight = node.data_vHeight;
        }

        if (isTopLeftAnchoredGroup(parentGroup)) {
            /* Match URL encoder rounding. wdText/vrcText are Konva.Labels with auto-computed size (attrs.width undefined), so read node.width()/height() for the rendered bounds. */
            if (isTextItem(node.data_deviceid || '')) {
                itemAttr.width = round((node.width() || 0) / scale);
                itemAttr.height = round((node.height() || 0) / scale);
            } else {
                itemAttr.width = round(Number(attrs.width) / scale);
                itemAttr.height = round(Number(attrs.height) / scale);
            }
        }

        if ('data_labelField' in node) {
            if (node.data_labelField != '') {
                itemAttr.data_labelField = node.data_labelField;
            }
        }

        if (node.data_fovHidden) {
            itemAttr.data_fovHidden = node.data_fovHidden;
        }

        if (node.data_audioHidden) {
            itemAttr.data_audioHidden = node.data_audioHidden;
        }

        if (node.data_dispDistHidden) {
            itemAttr.data_dispDistHidden = node.data_dispDistHidden;
        }

        if ('data_trapNarrowWidth' in node) {
            const trapNarrowWidth = Number(node.data_trapNarrowWidth);
            if (!isNaN(trapNarrowWidth)) {
                itemAttr.data_trapNarrowWidth = trapNarrowWidth;
            } else {
                itemAttr.data_trapNarrowWidth = 0;
            }
        }

        if ('data_role' in node) {
            itemAttr.data_role = node.data_role;
        }

        if ('data_color' in node) {
            itemAttr.data_color = node.data_color;
        }

        if ('data_mount' in node) {
            itemAttr.data_mount = node.data_mount;
        }

        if ('data_tilt' in node) {
            itemAttr.data_tilt = node.data_tilt;
        }

        if ('data_slant' in node) {
            itemAttr.data_slant = node.data_slant;
        }

        if ('data_layerId' in node && node.data_layerId && node.data_layerId !== '0') {
            itemAttr.data_layerId = node.data_layerId;
        }

        if (node.data_groupId) {
            itemAttr.data_groupId = node.data_groupId;
        }

        if (node.data_customItemId) {
            itemAttr.data_customItemId = node.data_customItemId;
        }

        itemNodeData.readSettings(node, itemAttr);

        const item = roomObjItemsMap.get(node.id()) as CanvasSyncItem | undefined;

        if (item) {
            item.x = itemAttr.x;
            item.y = itemAttr.y;
            item.rotation = itemAttr.rotation;
            /* Only patch width/height when itemAttr carries them. */
            if ('width' in itemAttr) {
                item.width = itemAttr.width;
            }
            if ('height' in itemAttr) {
                item.height = itemAttr.height;
            }

            if (item.itemAttr && itemAttr.points && itemAttr.points.length > 0) {
                item.points = itemAttr.points;
            }

            if ('cornerRadius' in attrs) {
                item.points = itemAttr.cornerRadius;
            }

            if (itemAttr.data_layerId) {
                item.data_layerId = itemAttr.data_layerId;
            } else {
                delete item.data_layerId;
            }

            if (itemAttr.data_groupId) {
                item.data_groupId = itemAttr.data_groupId;
            } else {
                delete item.data_groupId;
            }

            if (itemAttr.data_customItemId) {
                item.data_customItemId = itemAttr.data_customItemId;
            } else {
                delete item.data_customItemId;
            }

            itemNodeData.updateSettings(item, itemAttr);
        } else {
            /* New item — trust map, no findIndex scan. */
            state.items.push(itemAttr);
            roomObjItemsMap.set(itemAttr.id, itemAttr);
            canvasNodesMap.set(itemAttr.id, itemAttr);
        }
    });

    if (state.items.length !== previousItemCount) syncCanvasItemPositions(state.items);
}

/* Save tr.nodes() UUIDs to roomObj.trNodes for undo/redo selection restore. */
function trNodesUuidToRoomObj(): void {
    const state = currentCanvasRoomState();
    const trNodes = tr.nodes();
    const trNodesIdArray: string[] = [];

    if (trNodes.length > 0) {
        trNodes.forEach((node) => {
            trNodesIdArray.push(node.id());
        })
    }

    state.trNodes = trNodesIdArray;
}
