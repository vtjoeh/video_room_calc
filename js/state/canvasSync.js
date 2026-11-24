/* Reconcile room data and Konva nodes for save, redraw and history. */

/* Backward-compat: rename legacy `layersVisible` + `gr*` keys to new schema on load. */
function migrateLegacyOverlayKeys(obj) {
    if (!obj || typeof obj !== 'object') return;
    const src = obj.layersVisible;
    if (!src || obj.overlaysVisible) return; /* already migrated */
    const dst = {};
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
function ensureOverlaysVisibleDefaulted(obj) {
    if (!obj || typeof obj !== 'object') return;
    migrateLegacyOverlayKeys(obj);
    const defaults = {
        cameraCoverage: true,
        displayDistanceCoverage: false,
        microphoneCoverage: false,
        gridLines: true,
        speakerCoverage: false,
        overlayLabels: false
    };
    if (!obj.overlaysVisible || typeof obj.overlaysVisible !== 'object') {
        obj.overlaysVisible = Object.assign({}, defaults);
        return;
    }
    for (const k in defaults) {
        if (!Object.prototype.hasOwnProperty.call(obj.overlaysVisible, k)) {
            obj.overlaysVisible[k] = defaults[k];
        }
    }
}

function createRoomId() {
    let roomId = crypto.randomUUID();
    return roomId;
}

function resetRoomObj() {

    roomObj.name = ''; /* Pre-creating objects now so the order shows up on top in JSON file. */
    roomObj.trNodes = []; /* These are the selected shape items used for undo / redo. Does not need to be saved in URL */
    roomObj.overlaysVisible.cameraCoverage = true;  /* true or false */
    roomObj.overlaysVisible.displayDistanceCoverage = false; /* true or false */
    roomObj.overlaysVisible.microphoneCoverage = false;  /* true or false */
    roomObj.overlaysVisible.gridLines = true; /* true or false */
    roomObj.overlaysVisible.speakerCoverage = false;  /* true or false */
    roomObj.overlaysVisible.overlayLabels = false;
    roomObj.layers = getDefaultLayers();

    roomObj.items = [];

    roomObj.workspace.theme = 'standard';

    roomObj.software = '';
    roomObj.authorVersion = '';
    roomObj.room = {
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

    roomObj.groups = [];
    roomObj.customItems = [];

    roomObj.multiRoomFloorPlanMode = false;

    roomObj.roomSurfaces =
    {
        leftwall: { type: 'regular', acousticTreatment: false },
        videowall: { type: 'regular', acousticTreatment: false },
        rightwall: { type: 'regular', acousticTreatment: false },
        backwall: { type: 'regular', acousticTreatment: false }
    }


    deleteBackgroundImage();

    disableRoomSettings(false);
    document.getElementById('btnBackToFloorPlan').style.display = 'none';

    activeRoomX = 0;
    activeRoomY = 0;
    isActiveRoomPart = false;
    activeRoomPartItem = null;

    document.getElementById("tvDiag").value = "65";

    document.getElementById('tableWidth').value = 4;

    document.getElementById('tableLength').value = 10;

    document.getElementById('frntWallToTv').value = 0.5;

    document.getElementById('distDisplayToTable').value = 5;

    document.getElementById('drpTvNum').value = '1';

    document.getElementById('drpVideoDevice').value = 'roomBarPro';

    document.getElementById('roomHeight').value = '';

    document.getElementById('drpSoftware').value = 'select';

    document.getElementById('authorVersion').value = '';

    wallBuilderOn(false);
    polyBuilderOn(false);

    canvasNodesMap.clear();
}

/* draws the roomObjToCanvas and caches the canvas */
function roomObjToCanvas(updateExisting = false) {

    if (!updateExisting) {
        roomObjItemsMap.clear();
        // canvasNodesMap.clear();
    }

    itemCount = 0;

    layerTransform.data_scale = scale;
    layerTransform.data_pxOffset = pxOffset;
    layerTransform.data_pyOffset = pyOffset;

    roomObj.items.forEach(item => {
        insertItem(item, item.id);
        if (!updateExisting) {
            roomObjItemsMap.set(item.id, item);
        }

        itemCount++;
    });

    console.info('total Items Inserted or Updated:', itemCount);

    /* Recompute group bounds only when missing (async image load pitfall). */
    if (roomObj.groups && roomObj.groups.length) {
        roomObj.groups.forEach(g => {
            insertGroupRect(g);
            if (!g.width || !g.height) {
                measureGroupBoundsWhenDrawn(g.groupid, (g.groupMembers || []).length);
            }
        });
    }

    /* Same gate for CustomItem rects. */
    if (roomObj.customItems && roomObj.customItems.length) {
        roomObj.customItems.forEach(c => {
            insertCustomItemRect(c);
            if (!c.width || !c.height) {
                updateCustomItemBounds(c.customitemid);
            }
        });
    }

}

/* Incremental undo/redo Konva patcher — must not call saveToUndoArray(). */
function applyRoomObjDelta(prev, next) {
    const undoApply = window.VRC && window.VRC.undoApply;
    if (!undoApply) {
        /* Defensive: module missing — surrender to the full-redraw path. */
        drawRoom(true, true, true);
        return;
    }

    const safeArr = (x) => (Array.isArray(x) ? x : []);

    /* Detach tr before destroying nodes that may be selected. */
    tr.nodes([]);

    const nextItemsById = new Map();
    safeArr(next && next.items).forEach(i => {
        if (i && i.id) nextItemsById.set(i.id, i);
    });
    const nextGroupsById = new Map();
    safeArr(next && next.groups).forEach(g => {
        if (g && g.groupid) nextGroupsById.set(g.groupid, g);
    });
    const nextCustomItemsById = new Map();
    safeArr(next && next.customItems).forEach(c => {
        if (c && c.customitemid) nextCustomItemsById.set(c.customitemid, c);
    });

    const itemDiff = undoApply.diffItems(prev, next);

    function destroyItemNodeAndCoverage(id) {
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
    const reinsertGroup = (gid) => {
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
    const reinsertCustomItem = (cid) => {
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
    const nextOv = (next && next.overlaysVisible) || {};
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

    trNodesFromUuids(safeArr(next && next.trNodes), false);

    /* The fallback branch gets this from drawRoom()'s tail; the fast path never redraws, so undoing or redoing
     * across the first or last Room Part would otherwise leave the labels, coverage buttons and menus in the
     * previous mode's dress. */
    applyMultiRoomModeUi();

    document.title = (next && next.name)
        ? ('VRC: ' + next.name)
        : 'Video Room Calculator by Joe Hughes';
}

function canvasToJson() {
    if (!addressBarUpdate) return;

    let overlapItemOutlines = layerTransform.find('#overlapItemOutline');

    overlapItemOutlines.forEach(node => {
        node.destroy();
    });

    document.getElementById('itemZposition').style.backgroundColor = '';

    ensureCustomItemBaseIds(roomObj);

    updateRoomObjFromTrNode();

    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (konvaBackgroundImageFloor && konvaBackgroundImageFloor.attrs.name) {
        /* Preserve bgImageId (IndexedDB ref, not inline bytes). */
        const preservedBgImageId = (roomObj.backgroundImage && roomObj.backgroundImage.bgImageId) || undefined;
        roomObj.backgroundImage = {};
        roomObj.backgroundImage.name = konvaBackgroundImageFloor.attrs.name;
        roomObj.backgroundImage.x = ((konvaBackgroundImageFloor.attrs.x - pxOffset) / scale) + activeRoomX;
        roomObj.backgroundImage.y = ((konvaBackgroundImageFloor.attrs.y - pyOffset) / scale) + activeRoomY;
        roomObj.backgroundImage.width = konvaBackgroundImageFloor.width() / scale;
        roomObj.backgroundImage.height = konvaBackgroundImageFloor.height() / scale;
        roomObj.backgroundImage.id = konvaBackgroundImageFloor.attrs.id;
        roomObj.backgroundImage.opacity = document.getElementById('transparencySlider').value;
        roomObj.backgroundImage.rotation = konvaBackgroundImageFloor.rotation();
        if (preservedBgImageId) roomObj.backgroundImage.bgImageId = preservedBgImageId;
    }

    trNodesUuidToRoomObj();

    /* Sync Group rect Konva positions back to roomObj.groups */
    if (groupGroupRects && roomObj.groups && roomObj.groups.length) {
        groupGroupRects.getChildren().forEach(node => {
            if (node.data_deviceid !== 'group') return;
            const g = getGroupById(node.data_groupId);
            if (!g) return;
            g.x = ((node.x() - pxOffset) / scale) + activeRoomX;
            g.y = ((node.y() - pyOffset) / scale) + activeRoomY;
            g.width = node.width() / scale;
            g.height = node.height() / scale;
            g.rotation = node.rotation();
        });
    }

    /* Sync CustomItem rect Konva positions back to roomObj.customItems */
    if (groupCustomItemRects && roomObj.customItems && roomObj.customItems.length) {
        groupCustomItemRects.getChildren().forEach(node => {
            if (node.data_deviceid !== 'customItem') return;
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

            document.title = roomObj.name ? `VRC: ${roomObj.name}` : 'Video Room Calculator by Joe Hughes';

        }, undoArrayTimeDelta)
    } else {
        isRotatingRoom = false;
        tr.nodes([]);
        roomObj.trNodes = [];
        drawRoom(true, true, true);
    }


}

function updateRoomObjFromTrNode() {

    tr.nodes().forEach(node => {
        /* Group/customItem rects live in roomObj.groups/customItems, not items. */
        if (node.data_deviceid === 'group' || node.data_deviceid === 'customItem') return;

        let x, y;
        let attrs = node.attrs;
        if (!('rotation' in attrs)) {
            node.rotation(0);
        }

        let rotation = attrs.rotation;
        let parentGroup = allDeviceTypes[node.data_deviceid]?.parentGroup;

        if (!parentGroup) {
            console.error('parentGroup not found for node:', attrs);
            return;
        }

        if (parentGroup === 'tables' || parentGroup === 'stageFloors' || parentGroup === 'boxes' || parentGroup === 'rooms') {
            x = attrs.x;
            y = attrs.y;
        } else {
            let center = getNodeCenter(node);
            x = center.x;
            y = center.y;
        }

        /* Round to URL encoder precision — avoids trNodes-only dedup false positives. */
        itemAttr = {
            x: round(((x - pxOffset) / scale) + activeRoomX),
            y: round(((y - pyOffset) / scale) + activeRoomY),
            rotation: round(rotation, -1),
            type: node.data_type,
            data_deviceid: node.data_deviceid,
            id: node.attrs.id,
            name: node.attrs.name,
        }

        if ('cornerRadius' in attrs) {
            if (attrs.cornerRadius.length > 1) {
                itemAttr.tblRectRadius = round(attrs.cornerRadius[2] / scale);
                if (attrs.cornerRadius[0] != attrs.cornerRadius[2]) {
                    itemAttr.tblRectRadiusRight = round(attrs.cornerRadius[0] / scale);
                }
            }
        }

        if ('points' in attrs) {
            let points = attrs.points;

            const newPoints = points.map(function (point, index) {
                if (index % 2 !== 0) {
                    point = (point / scale);
                } else {
                    point = (point / scale);;
                }
                return point;
            })

            itemAttr.points = newPoints;
        }

        if ('data_diagonalInches' in node) {
            itemAttr.data_diagonalInches = node.data_diagonalInches;
        }

        if (node.data_certifiedDisplayIndex != null) {
            itemAttr.data_certifiedDisplayIndex = node.data_certifiedDisplayIndex;
        }

        /* displayCustom DISCAS inputs. */
        if (node.data_percentElementHeight != null) itemAttr.data_percentElementHeight = node.data_percentElementHeight;
        if (node.data_aspectRatio != null) itemAttr.data_aspectRatio = node.data_aspectRatio;
        if (node.data_eyeLevel != null) itemAttr.data_eyeLevel = node.data_eyeLevel;

        /* Speaker Reach inputs. */
        SPEAKER_REACH_ATTRS.forEach(k => { if (node[k] != null) itemAttr[k] = node[k]; });

        if ('data_zPosition' in node) {
            itemAttr.data_zPosition = node.data_zPosition;
        }

        if ('data_vHeight' in node) {
            itemAttr.data_vHeight = node.data_vHeight;
        }

        if (parentGroup === 'tables' || parentGroup === 'stageFloors' || parentGroup === 'boxes' || parentGroup === 'rooms') {
            /* Match URL encoder rounding. wdText/vrcText are Konva.Labels with auto-computed size (attrs.width undefined), so read node.width()/height() for the rendered bounds. */
            if (isTextItem(node.data_deviceid)) {
                itemAttr.width = round((node.width() || 0) / scale);
                itemAttr.height = round((node.height() || 0) / scale);
            } else {
                itemAttr.width = round(attrs.width / scale);
                itemAttr.height = round(attrs.height / scale);
            }
        }

        if ('name' in attrs) {
            itemAttr.name = attrs.name;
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
            if (!isNaN(node.data_trapNarrowWidth)) {
                itemAttr.data_trapNarrowWidth = node.data_trapNarrowWidth;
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

        if (node.data_fill) {
            itemAttr.data_fill = node.data_fill;
        }
        if (node.data_opacity != null && Number(node.data_opacity) !== 1) {
            itemAttr.data_opacity = Number(node.data_opacity);
        }

        if (node.data_fontSize != null) {
            itemAttr.data_fontSize = Number(node.data_fontSize);
        }

        if (node.data_lineWidth != null) {
            itemAttr.data_lineWidth = Number(node.data_lineWidth);
        }

        if (node.data_pointerSize != null) {
            itemAttr.data_pointerSize = Number(node.data_pointerSize);
        }

        if (node.data_chairSpacing != null) {
            itemAttr.data_chairSpacing = Number(node.data_chairSpacing);
        }

        if (node.data_radius2 != null) {
            itemAttr.data_radius2 = Number(node.data_radius2);
        }

        if (node.data_lineType) {
            itemAttr.data_lineType = node.data_lineType;
        }

        if (node.data_customWindows != null) {
            itemAttr.data_customWindows = structuredClone(node.data_customWindows);
        }

        if (node.data_firstGridWidth != null) {
            itemAttr.data_firstGridWidth = Number(node.data_firstGridWidth);
        }
        if (node.data_firstGridLength != null) {
            itemAttr.data_firstGridLength = Number(node.data_firstGridLength);
        }
        if (node.data_gridWidth != null) {
            itemAttr.data_gridWidth = Number(node.data_gridWidth);
        }
        if (node.data_gridLength != null) {
            itemAttr.data_gridLength = Number(node.data_gridLength);
        }

        if (node.data_roomSurfaces != null) {
            itemAttr.data_roomSurfaces = structuredClone(node.data_roomSurfaces);
        }
        if (node.data_workspace != null) {
            itemAttr.data_workspace = structuredClone(node.data_workspace);
        }
        if (node.data_software) {
            itemAttr.data_software = node.data_software;
        }
        if (node.data_roomNotes) {
            itemAttr.data_roomNotes = node.data_roomNotes;
        }
        if (node.data_roomHeight != null) {
            itemAttr.data_roomHeight = Number(node.data_roomHeight);
        }

        let item = roomObjItemsMap.get(node.id());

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

            if (item.itemAttr && itemAttr.points.length > 0) {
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

            /* Explicit-delete-on-absent for fill/opacity after Reset. */
            if (itemAttr.data_fill) {
                item.data_fill = itemAttr.data_fill;
            } else {
                delete item.data_fill;
            }
            if (itemAttr.data_opacity != null) {
                item.data_opacity = itemAttr.data_opacity;
            } else {
                delete item.data_opacity;
            }

            if (itemAttr.data_fontSize != null) {
                item.data_fontSize = itemAttr.data_fontSize;
            } else {
                delete item.data_fontSize;
            }

            if (itemAttr.data_lineWidth != null) {
                item.data_lineWidth = itemAttr.data_lineWidth;
            } else {
                delete item.data_lineWidth;
            }

            if (itemAttr.data_pointerSize != null) {
                item.data_pointerSize = itemAttr.data_pointerSize;
            } else {
                delete item.data_pointerSize;
            }

            if (itemAttr.data_chairSpacing != null) {
                item.data_chairSpacing = itemAttr.data_chairSpacing;
            } else {
                delete item.data_chairSpacing;
            }

            if (itemAttr.data_radius2 != null) {
                item.data_radius2 = itemAttr.data_radius2;
            } else {
                delete item.data_radius2;
            }

            if (itemAttr.data_lineType) {
                item.data_lineType = itemAttr.data_lineType;
            } else {
                delete item.data_lineType;
            }

            if (itemAttr.data_customWindows != null) {
                item.data_customWindows = itemAttr.data_customWindows;
            } else {
                delete item.data_customWindows;
            }

            if (itemAttr.data_firstGridWidth != null) {
                item.data_firstGridWidth = itemAttr.data_firstGridWidth;
            } else {
                delete item.data_firstGridWidth;
            }
            if (itemAttr.data_firstGridLength != null) {
                item.data_firstGridLength = itemAttr.data_firstGridLength;
            } else {
                delete item.data_firstGridLength;
            }
            if (itemAttr.data_gridWidth != null) {
                item.data_gridWidth = itemAttr.data_gridWidth;
            } else {
                delete item.data_gridWidth;
            }
            if (itemAttr.data_gridLength != null) {
                item.data_gridLength = itemAttr.data_gridLength;
            } else {
                delete item.data_gridLength;
            }

            if (itemAttr.data_roomSurfaces != null) {
                item.data_roomSurfaces = itemAttr.data_roomSurfaces;
            } else {
                delete item.data_roomSurfaces;
            }
            if (itemAttr.data_workspace != null) {
                item.data_workspace = itemAttr.data_workspace;
            } else {
                delete item.data_workspace;
            }
            if (itemAttr.data_software != null) {
                item.data_software = itemAttr.data_software;
            } else {
                delete item.data_software;
            }
            if (itemAttr.data_roomNotes != null) {
                item.data_roomNotes = itemAttr.data_roomNotes;
            } else {
                delete item.data_roomNotes;
            }
            if (itemAttr.data_roomHeight != null) {
                item.data_roomHeight = itemAttr.data_roomHeight;
            } else {
                delete item.data_roomHeight;
            }

            if (itemAttr.data_certifiedDisplayIndex != null) {
                item.data_certifiedDisplayIndex = itemAttr.data_certifiedDisplayIndex;
            } else {
                delete item.data_certifiedDisplayIndex;
            }

            /* displayCustom DISCAS inputs — explicit-delete-on-absent so a reset propagates. */
            if (itemAttr.data_percentElementHeight != null) item.data_percentElementHeight = itemAttr.data_percentElementHeight;
            else delete item.data_percentElementHeight;
            if (itemAttr.data_aspectRatio != null) item.data_aspectRatio = itemAttr.data_aspectRatio;
            else delete item.data_aspectRatio;
            if (itemAttr.data_eyeLevel != null) item.data_eyeLevel = itemAttr.data_eyeLevel;
            else delete item.data_eyeLevel;

            /* Speaker Reach inputs — explicit-delete-on-absent so a reset propagates. */
            SPEAKER_REACH_ATTRS.forEach(k => {
                if (itemAttr[k] != null) item[k] = itemAttr[k];
                else delete item[k];
            });

        } else {
            /* New item — trust map, no findIndex scan. */
            roomObj.items.push(itemAttr);
            roomObjItemsMap.set(itemAttr.id, itemAttr);
            canvasNodesMap.set(itemAttr.id, itemAttr);
        }



    });


}

/* Save tr.nodes() UUIDs to roomObj.trNodes for undo/redo selection restore. */
function trNodesUuidToRoomObj() {
    let trNodes = tr.nodes();
    let trNodesIdArray = [];

    if (trNodes.length > 0) {
        trNodes.forEach((node) => {
            trNodesIdArray.push(node.id());
        })
    }

    roomObj.trNodes = trNodesIdArray;
}
