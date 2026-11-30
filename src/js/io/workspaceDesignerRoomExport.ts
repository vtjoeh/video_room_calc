/* Build a Workspace Designer room document from the active design. */

interface WorkspaceDesignerExportDraft extends MeterRoomDraft {
    room: { roomWidth: number; roomLength: number; roomHeight: number };
    items: WorkspaceDesignerPrimitiveItem[];
    activeRoomLength: number;
    activeRoomWidth: number;
    activeRoomX: number;
    activeRoomY: number;
}

interface WorkspaceDesignerExportRoomShape {
    manual: boolean;
    plant: boolean;
    width?: number;
    length?: number;
    height?: number;
    roomSurfaces?: Array<CanvasRoomSurfaceWall & { objectId: string }>;
}

interface WorkspaceDesignerExportDocument extends WorkspaceDesignerRoomPayload {
    [key: string]: unknown;
    title: string;
    roomShape?: WorkspaceDesignerExportRoomShape;
    source: { name: string; url?: string; version: string };
    customObjects: WorkspaceDesignerPrimitive[];
}

type WorkspacePathPoint = [number, number];
type WorkspacePathSegment = { cmd: string; pts: WorkspacePathPoint[] };
type WorkspaceSubpath = { start: WorkspacePathPoint; segs: WorkspacePathSegment[]; closed: boolean };

function workspaceItemPosition(item: PlacedItemRecord): GeometryPoint & { rotation: number } {
    return { x: Number(item.x), y: Number(item.y), rotation: Number(item.rotation) };
}

function getWorkspaceItemCenter(item: WorkspaceDesignerExportItem): GeometryPoint {
    return getItemCenter({ ...workspaceItemPosition(item), width: Number(item.width), height: Number(item.height) });
}

function transformWorkspaceItemPosition(item: Pick<PlacedItemRecord, 'x' | 'y' | 'rotation'>, x: number, y: number): GeometryPoint {
    return findNewTransformationCoordinate({
        x: Number(item.x), y: Number(item.y), rotation: Number(item.rotation),
    }, x, y);
}

/* Liang-Barsky segment/rect clip; returns {p1, p2} in original direction or null when fully outside. */
function clipSegmentToRect(p1: GeometryPoint, p2: GeometryPoint, xMin: number, yMin: number, xMax: number, yMax: number) {
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    let t0 = 0, t1 = 1;
    const p = [-dx, dx, -dy, dy];
    const q = [p1.x - xMin, xMax - p1.x, p1.y - yMin, yMax - p1.y];
    for (let i = 0; i < 4; i++) {
        if (p[i] === 0) {
            if (q[i] < 0) return null;
        } else {
            const t = q[i] / p[i];
            if (p[i] < 0) {
                if (t > t1) return null;
                if (t > t0) t0 = t;
            } else {
                if (t < t0) return null;
                if (t < t1) t1 = t;
            }
        }
    }
    return { p1: { x: p1.x + t0 * dx, y: p1.y + t0 * dy }, p2: { x: p1.x + t1 * dx, y: p1.y + t1 * dy } };
}

/* Wall centerline (midpoints of the two short sides) from the UL anchor; main rotation only (tilt/lean ignored). Negative deltas ADD the rotated local vector to the UL anchor (findNewTransformationCoordinate convention). */
function wallCenterlineGeom(item: PlacedItemRecord) {
    const w = { x: Number(item.x), y: Number(item.y), rotation: Number(item.rotation) || 0 };
    const height = Number(item.height);
    const width = Number(item.width);
    const alongY = height >= width; /* run axis = longer side */
    const thickness = alongY ? width : height;
    const runLength = alongY ? height : width;

    const p1 = alongY
        ? findNewTransformationCoordinate(w, -thickness / 2, 0)
        : findNewTransformationCoordinate(w, 0, -thickness / 2);
    const p2 = alongY
        ? findNewTransformationCoordinate(w, -thickness / 2, -runLength)
        : findNewTransformationCoordinate(w, -runLength, -thickness / 2);

    return { p1: p1, p2: p2, alongY: alongY, thickness: thickness, runLength: runLength, rotation: w.rotation };
}

/* Positive deltas SUBTRACT the rotated local vector: recover the UL anchor from a clipped centerline start point. */
function setWallFromCenterlineStart(item: PlacedItemRecord, geom: ReturnType<typeof wallCenterlineGeom>, startPt: GeometryPoint, newLength: number) {
    const clipFrame = { x: startPt.x, y: startPt.y, rotation: geom.rotation };
    const newUL = geom.alongY
        ? findNewTransformationCoordinate(clipFrame, geom.thickness / 2, 0)
        : findNewTransformationCoordinate(clipFrame, 0, geom.thickness / 2);

    item.x = newUL.x;
    item.y = newUL.y;
    if (geom.alongY) {
        item.height = newLength;
    } else {
        item.width = newLength;
    }
}

/* Truncate walls at the room boundary + margin via the wall's centerline (midpoints of the two short sides). Unit-agnostic: WD export passes meters, the room-mode link passes room units. See notes/MULTI_ROOM_FLOOR_PLAN.md step 8. */
function truncateWallItemsToRect(items: PlacedItemRecord[], rectWidth: number, rectLength: number, margin: number) {
    const xMin = -margin, yMin = -margin;
    const xMax = rectWidth + margin;
    const yMax = rectLength + margin;
    const wallIds = ['wallStd', 'wallGlass', 'wallWindow'];

    items.forEach(item => {
        if (!item.data_deviceid || !wallIds.includes(item.data_deviceid)) return;
        if (!(Number(item.width) > 0) || !(Number(item.height) > 0)) return;

        const geom = wallCenterlineGeom(item);

        const clipped = clipSegmentToRect(geom.p1, geom.p2, xMin, yMin, xMax, yMax);
        if (!clipped) return; /* centerline never enters the rect: leave untouched (intersection filter already ran) */

        const newLength = Math.hypot(clipped.p2.x - clipped.p1.x, clipped.p2.y - clipped.p1.y);
        if (newLength < 0.01 || Math.abs(newLength - geom.runLength) < 0.001) return;

        setWallFromCenterlineStart(item, geom, clipped.p1, newLength);
    });
}

/* Parameters t in (0,1) where segment p1-p2 crosses a polygon edge. Parallel/degenerate edges skipped: the interval midpoint test in the caller decides those regions. */
function segmentPolygonCrossingTs(p1: GeometryPoint, p2: GeometryPoint, poly: GeometryPoint[]) {
    const ts = [];
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const ex = b.x - a.x, ey = b.y - a.y;
        const denom = dx * ey - dy * ex;
        if (Math.abs(denom) < 1e-12) continue;
        const t = ((a.x - p1.x) * ey - (a.y - p1.y) * ex) / denom;
        const u = ((a.x - p1.x) * dy - (a.y - p1.y) * dx) / denom;
        if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
    }
    return ts;
}

/* polyRoom variant of truncateWallItemsToRect: cut walls along the room polyline + margin. A concave polygon can split one wall into several pieces — extras are appended with fresh ids. Unit-agnostic like the rect version. */
function truncateWallItemsToPolygon(items: PlacedItemRecord[], polygonPoints: GeometryPoint[], margin: number) {
    if (!Array.isArray(polygonPoints) || polygonPoints.length < 3) return;
    const poly = expandPolygonByMargin(polygonPoints, margin);
    const wallIds = ['wallStd', 'wallGlass', 'wallWindow'];
    const extraWalls: PlacedItemRecord[] = [];

    items.forEach(item => {
        if (!item.data_deviceid || !wallIds.includes(item.data_deviceid)) return;
        if (!(Number(item.width) > 0) || !(Number(item.height) > 0)) return;

        const geom = wallCenterlineGeom(item);
        const p1 = geom.p1, p2 = geom.p2;

        const ts = segmentPolygonCrossingTs(p1, p2, poly);
        ts.push(0, 1);
        ts.sort((a, b) => a - b);

        /* keep the sub-intervals whose midpoint is inside the expanded polygon; merge adjacent keeps */
        const spans = [];
        for (let i = 0; i < ts.length - 1; i++) {
            const t0 = ts[i], t1 = ts[i + 1];
            if (t1 - t0 < 1e-9) continue;
            const tMid = (t0 + t1) / 2;
            const mid = { x: p1.x + tMid * (p2.x - p1.x), y: p1.y + tMid * (p2.y - p1.y) };
            if (!isPointInPolygon(mid, poly)) continue;
            if (spans.length && Math.abs(spans[spans.length - 1].t1 - t0) < 1e-9) {
                spans[spans.length - 1].t1 = t1;
            } else {
                spans.push({ t0: t0, t1: t1 });
            }
        }

        const keptSpans = spans.filter(s => (s.t1 - s.t0) * geom.runLength >= 0.01);
        if (!keptSpans.length) return; /* centerline never inside: leave untouched (intersection filter already ran) */
        if (keptSpans.length === 1 && keptSpans[0].t0 < 1e-9 && keptSpans[0].t1 > 1 - 1e-9) return; /* fully inside */

        const template = structuredClone(item);
        keptSpans.forEach((span, idx) => {
            const target = idx === 0 ? item : structuredClone(template);
            const start = { x: p1.x + span.t0 * (p2.x - p1.x), y: p1.y + span.t0 * (p2.y - p1.y) };
            setWallFromCenterlineStart(target, geom, start, (span.t1 - span.t0) * geom.runLength);
            if (idx > 0) {
                target.id = crypto.randomUUID();
                extraWalls.push(target);
            }
        });
    });

    extraWalls.forEach(w => items.push(w));
}

function truncateWallsToActiveRoomRect(roomObj2: WorkspaceDesignerExportDraft) {
    truncateWallItemsToRect(roomObj2.items, roomObj2.room.roomWidth, roomObj2.room.roomLength, roomPartBoundsMarginM());
}

function exportRoomObjToWorkspace(): WorkspaceDesignerExportDocument {

    /* drawRoom() calls postMessageToWorkspace() at the end of the same turn, while createShareableLink() -> listItemsOffStage() is debounced (see canvasToJson). Without this, itemsOffStageId can lag behind a resize redraw; pathShapes use live getClientRect() in findFourCorners and are the first to misclassify. */
    listItemsOffStage();

    let swapXY = true;

    const roomSnapshot = structuredClone(roomObj);  /* clone roomObj to make changes to units */

    /* Zoomed into a room with its own height: the export's room height (roomShape + wall defaults) inherits the part's value; still in current unit here, convertToMeters scales it. */
    if (isActiveRoomPart && activeRoomPartItem && activeRoomPartItem.data_roomHeight) {
        roomSnapshot.room.roomHeight = Number(activeRoomPartItem.data_roomHeight);
    }

    const roomObj2 = convertToMeters(roomSnapshot) as WorkspaceDesignerExportDraft; /* converts feet to meters and drops itemsOffStageId items; in Room mode also drops roomPart items. */

    /* Items in hidden VRC layers are omitted from the Workspace Designer export entirely. */
    removeHiddenLayerItemsForExport(roomObj2);

    /* Attach the layer NAME as a "layer" attr for items on non-Default layers so importers can restore by name. Default ('0') is implicit/omitted. Names come from the global roomObj.layers (convertToMeters drops roomObj2.layers). */
    function setLayerOnWorkspaceItem(workspaceItem: WorkspaceDesignerPrimitive, item: WorkspaceDesignerExportItem) {
        const layerId = item && item.data_layerId;
        if (!layerId || layerId === '0') return; /* Default layer is implicit */
        if (!roomObj.layers) return;
        const layer = roomObj.layers.find(l => l.layerid === layerId);
        if (layer && layer.name) workspaceItem.layer = layer.name;
    }

    /* WD has one "groupId" per object and treats a CustomItem as a group. An item in both carries the outer Group, so the WD moves the whole Group as one; its CustomItem is listed in data.vrc.customItems[].customItemMembers instead. */
    function setGroupOnWorkspaceItem(workspaceItem: WorkspaceDesignerPrimitive, item: WorkspaceDesignerExportItem) {
        if (!item) return;
        const groupId = item.data_groupId || item.data_customItemId;
        if (groupId) workspaceItem.groupId = groupId;
    }

    let activeRoomLength = roomObj2.activeRoomLength;
    let activeRoomWidth = roomObj2.activeRoomWidth;
    let activeRoomX = roomObj2.activeRoomX;
    let activeRoomY = roomObj2.activeRoomY;

    /* Room mode: re-frame the export so the zoomed roomPart IS the WD room (notes/MULTI_ROOM_FLOOR_PLAN.md step 8). */
    let rotatedActiveRoomPartFrame: WorkspaceDesignerRoomPartExportItem | null = null;
    if (isActiveRoomPart) {
        const frameShiftX = (roomObj2.room.roomWidth - activeRoomWidth) / 2;
        const frameShiftY = (roomObj2.room.roomLength - activeRoomLength) / 2;
        roomObj2.items.forEach(item => {
            if ('x' in item) item.x = Number(item.x) - frameShiftX;
            if ('y' in item) item.y = Number(item.y) - frameShiftY;
        });
        // if (roomObj2.backgroundImage) {
        //     roomObj2.backgroundImage.x = roomObj2.backgroundImage.x - frameShiftX;
        //     roomObj2.backgroundImage.y = roomObj2.backgroundImage.y - frameShiftY;
        // }

        /* Odd-rotated room: roomShape can't rotate, so capture a frame-space part record to emit as real rotated walls below. */
        if (activeRoomPartItem && isActiveRoomPartRotated()) {
            const rpRatio = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
            rotatedActiveRoomPartFrame = {
                id: activeRoomPartItem.id,
                data_deviceid: 'boxRoomPart',
                x: Number(activeRoomPartItem.x) * rpRatio - activeRoomX - frameShiftX,
                y: Number(activeRoomPartItem.y) * rpRatio - activeRoomY - frameShiftY,
                width: Number(activeRoomPartItem.width) * rpRatio,
                height: Number(activeRoomPartItem.height) * rpRatio,
                rotation: Number(activeRoomPartItem.rotation) || 0,
                data_roomSurfaces: activeRoomPartItem.data_roomSurfaces as WorkspaceDesignerRoomPartExportItem['data_roomSurfaces'],
                data_workspace: activeRoomPartItem.data_workspace as WorkspaceDesignerRoomPartExportItem['data_workspace'],
                data_layerId: activeRoomPartItem.data_layerId,
            };
        }

        roomObj2.room.roomWidth = activeRoomWidth;
        roomObj2.room.roomLength = activeRoomLength;
        activeRoomX = 0;
        activeRoomY = 0;
        truncateWallsToActiveRoomRect(roomObj2);

        /* polyRoom: additionally cut walls along the polyline itself, not just the bbox rect. activeRoomAbsPoints are unit-space floor coords; items here are room-local meters, so shift by the bbox origin (roomObj2.activeRoomX + frameShiftX = meters bbox UL). */
        if (activeRoomPartItem && activeRoomPartItem.data_deviceid === 'polyRoom'
            && Array.isArray(activeRoomAbsPoints) && activeRoomAbsPoints.length >= 3) {
            const rpRatio = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
            const polyLocal = activeRoomAbsPoints.map(p => ({
                x: p.x * rpRatio - (roomObj2.activeRoomX + frameShiftX),
                y: p.y * rpRatio - (roomObj2.activeRoomY + frameShiftY),
            }));
            truncateWallItemsToPolygon(roomObj2.items, polyLocal, roomPartBoundsMarginM());
        }
    }

    /* polyRoom rooms have hand-drawn walls and rotated rooms emit real rotated walls, so neither gets roomShape default walls. */
    const exportRemoveDefaultWalls = ((isActiveRoomPart && activeRoomPartItem && activeRoomPartItem.data_deviceid === 'polyRoom') || rotatedActiveRoomPartFrame != null)
        ? true
        : !!activeDefaultWallsWorkspace().removeDefaultWalls;

    const roomState = currentCanvasRoomState();
    const roomShape: WorkspaceDesignerExportRoomShape = { manual: true, plant: false };
    if (swapXY) {
        roomShape.width = roomObj2.room.roomWidth;
        roomShape.length = roomObj2.room.roomLength;
    } else {
        roomShape.width = roomObj2.room.roomLength;
        roomShape.length = roomObj2.room.roomWidth;
    }

    /* Cloned so door cleanup never mutates the live (global or per-room) surfaces. */
    const exportRoomSurfaces = structuredClone(activeDefaultWallsSurfaces());

    (['leftwall', 'videowall', 'rightwall', 'backwall'] as const).forEach(roomSurfaceId => {
        if (exportRoomSurfaces[roomSurfaceId].door === 'none') {
            delete exportRoomSurfaces[roomSurfaceId].door;
        }
    })

    roomShape.roomSurfaces = [
        { ...{ objectId: 'leftwall' }, ...exportRoomSurfaces.leftwall },
        { ...{ objectId: 'videowall' }, ...exportRoomSurfaces.videowall },
        { ...{ objectId: 'rightwall' }, ...exportRoomSurfaces.rightwall },
        { ...{ objectId: 'backwall' }, ...exportRoomSurfaces.backwall },

    ]

    /* the default walls roomShape format above inserts a tree; add walls one at a time (designer.webex.com only) */
    let altDefaultWall = false;

    if (altDefaultWall && !exportRemoveDefaultWalls) {
        const backwall: WorkspaceDesignerPrimitiveItem = { id: 'backwall', data_deviceid: 'wallStd' };
        const leftwall: WorkspaceDesignerPrimitiveItem = { id: 'leftwall', data_deviceid: 'wallStd' };
        const rightwall: WorkspaceDesignerPrimitiveItem = { id: 'rightwall', data_deviceid: 'wallStd' };
        const videowall: WorkspaceDesignerPrimitiveItem = { id: 'videowall', data_deviceid: 'wallStd' };

        backwall.x = -0.1 - activeRoomX;
        backwall.y = roomObj2.room.roomLength + 0.1 - activeRoomY;
        backwall.data_zPosition = -0.10;
        backwall.data_vHeight = roomObj2.room.roomHeight + 0.10;
        backwall.rotation = -90;
        backwall.width = 0.10;
        backwall.height = roomObj2.room.roomWidth + 2 * 0.10;

        videowall.x = roomObj2.room.roomWidth + 0.10 - activeRoomX;
        videowall.y = -0.1 - activeRoomY;
        videowall.data_zPosition = -0.10;
        videowall.data_vHeight = roomObj2.room.roomHeight + 0.10;
        videowall.rotation = 90;
        videowall.width = 0.10;
        videowall.height = roomObj2.room.roomWidth + 2 * 0.10;

        leftwall.x = -0.1 - activeRoomX;
        leftwall.y = 0 - activeRoomY;
        leftwall.data_zPosition = 0;
        leftwall.data_vHeight = roomObj2.room.roomHeight;
        leftwall.rotation = 0;
        leftwall.width = 0.10;
        leftwall.height = roomObj2.room.roomLength;

        rightwall.x = roomObj2.room.roomWidth + 0.1 - activeRoomX;
        rightwall.y = roomObj2.room.roomLength - activeRoomY;
        rightwall.data_zPosition = 0;
        rightwall.data_vHeight = roomObj2.room.roomHeight;
        rightwall.rotation = 180;
        rightwall.width = 0.1;
        rightwall.height = roomObj2.room.roomLength;

        [backwall, leftwall, rightwall, videowall].forEach(wall => {
            const jsonLabel: Record<string, unknown> = {}

            if (exportRoomSurfaces[wall.id as keyof typeof exportRoomSurfaces].type === 'regular') {
                wall.data_deviceid = 'wallStd';
            }
            else if (exportRoomSurfaces[wall.id as keyof typeof exportRoomSurfaces].type === 'glass') {
                wall.data_deviceid = 'wallGlass';
            }
            else if (exportRoomSurfaces[wall.id as keyof typeof exportRoomSurfaces].type === 'window') {
                wall.data_deviceid = 'wallWindow';
            }

            if ('acousticTreatment' in exportRoomSurfaces[wall.id as keyof typeof exportRoomSurfaces]) {
                jsonLabel.acousticTreatment = exportRoomSurfaces[wall.id as keyof typeof exportRoomSurfaces].acousticTreatment;
            }

            if ('door' in exportRoomSurfaces[wall.id as keyof typeof exportRoomSurfaces]) {
                jsonLabel.door = exportRoomSurfaces[wall.id as keyof typeof exportRoomSurfaces].door;
            }

            wall.data_labelField = JSON.stringify(jsonLabel);

            roomObj2.items.push(wall);

        });


    }

    if ('roomHeight' in roomObj2.room) {
        if (roomObj2.room.roomHeight === 0) {
            roomShape.height = 2.5;
        } else {
            roomShape.height = roomObj2.room.roomHeight;
        }
    }


    const exportSoftware = activeSoftware(); /* zoomed into a room, its per-room software wins */
    const workspaceObj: WorkspaceDesignerExportDocument = {
        title: '',
        roomShape,
        ...(exportSoftware && { meetingPlatform: exportSoftware === 'zoomRooms' ? 'zoom' : exportSoftware }),
        roomId: roomObj.roomId,
        customObjects: [],
        source: { name: 'vrc', url: fullShareLinkCollabExpBase, version },
        data: { vrc: { workspace: { theme: roomState.workspace.theme || 'regular' } } }
    };

    const workspaceDesignerExportChildContext: WorkspaceDesignerExportChildContext = {
        deviceTypes: allDeviceTypes,
        roomLayers: roomObj.layers,
        customObjects: workspaceObj.customObjects,
        defaultRoomSurfaces: defaultRoomSurfaces,
        roomHeight: roomObj2.room.roomHeight,
        defaultWallHeight: defaultWallHeight,
        round: round,
        findNewTransformationCoordinate: transformWorkspaceItemPosition,
        computeSegments: window.VRC.state.customWindowWalls!.computeSegments,
        pushWall: workspaceObjWallPush,
        pushDisplay: workspaceObjDisplayPush,
    };

    if (roomObj.multiRoomFloorPlanMode) {
        workspaceObj.data.vrc.multiRoomFloorPlanMode = true;
    }

    // if ('backgroundImage' in roomObj2) {
    //     const bgDataUrl = currentBackgroundImageDataUrl();
    //     if (bgDataUrl) {
    //         workspaceObj.data.vrc.backgroundImageFile = bgDataUrl;
    //         workspaceObj.data.vrc.backgroundImage = roomObj2.backgroundImage;
    //     }
    // }

    window.VRC.io.workspaceDesignerRoomMetadata!.append(workspaceObj, roomObj, { round: round });

    if (altDefaultWall && !exportRemoveDefaultWalls) {
        delete workspaceObj.roomShape;
        let floor = {
            x: roomObj2.room.roomWidth + 0.1 - activeRoomX,
            y: 0 - activeRoomY,
            rotation: 90,
            data_deviceid: "floor",
            id: "primaryFloor",
            data_zPosition: -0.1,
            data_vHeight: 0.1,
            width: roomObj2.room.roomLength,
            height: roomObj2.room.roomWidth + 0.2,
        };


        workspaceObjWallPush(floor);
    }

    if (exportRemoveDefaultWalls) {
        delete workspaceObj.roomShape;

        let wallWidth = 0.10; /* Add in the floor width to include the outer wall */

        let floor = {
            x: roomObj2.room.roomWidth - activeRoomX,
            y: 0 - activeRoomY,
            rotation: 90,
            data_deviceid: "floor",
            id: "primaryFloor",
            data_zPosition: -0.1,
            data_vHeight: 0.1,
            width: roomObj2.room.roomLength,
            height: roomObj2.room.roomWidth
        };


        workspaceObjWallPush(floor);


        let outerFloor = {
            x: roomObj2.room.roomWidth + wallWidth - activeRoomX,
            y: 0 - wallWidth - activeRoomY,
            rotation: 90,
            data_deviceid: "wall",
            id: "secondary-outerFloor",
            data_zPosition: -0.105,
            data_vHeight: 0.1,
            data_labelField: `{"color":"#CCC", "opacity": 0.97}`,
            width: roomObj2.room.roomLength + wallWidth * 2,
            height: roomObj2.room.roomWidth + wallWidth * 2
        };

        workspaceObjWallPush(outerFloor);

    }

    if ((roomState.workspace.addCeiling === true && exportRemoveDefaultWalls)) {
        let wallWidth = 0;
        let ceiling = {
            "x": 0 - wallWidth - activeRoomX,
            "y": 0 - wallWidth - activeRoomY,
            "rotation": 0,
            "data_deviceid": "ceiling",
            "id": "ceiling",
            "data_zPosition": roomObj2.room.roomHeight || defaultWallHeight,
            "data_vHeight": 0.01,
            "width": roomObj2.room.roomWidth + (wallWidth * 2),
            "height": roomObj2.room.roomLength + (wallWidth * 2)
        };

        if (!swapXY) {
            ceiling.width = roomObj2.room.roomLength;
            ceiling.height = roomObj2.room.roomWidth;
        }

        workspaceObjWallPush(ceiling);
    }


    if (roomObj2.name == null || roomObj2.name == '') {
        workspaceObj.title = 'Custom Room';
    } else {
        workspaceObj.title = roomObj2.name;
    }


    /* PERF RULE: bucket roomObj2.items once by parentGroup so the
     * per-category iterations below are O(n) total instead of N filter
     * passes (N=7). See plan flatten-roomobj-items-array. */
    const wdBuckets = VRC.state.roomItems!.bucketItemsByParentGroup(roomObj2, allDeviceTypes);

    /* Parent Items: a single VRC item with workspaceKey[id].parentItem===true is emitted as multiple WD primitives (one per childItemParts) plus a data.vrc.parentItems[] record. Each child carries vrcParent / vrcParentDeviceId so the importer drops them before scoring. This pre-pass pulls flagged items from every bucket before the per-bucket push. See CLAUDE.md "Parent Items". */
    const exportedParentItems: Record<string, unknown>[] = [];
    for (const bucketName in wdBuckets) {
        const bucket = wdBuckets[bucketName];
        if (!Array.isArray(bucket)) continue;
        for (let i = bucket.length - 1; i >= 0; i--) {
            const item = bucket[i];
            const wsKey = workspaceKey[item.data_deviceid];
            if (wsKey && wsKey.parentItem === true && Array.isArray(wsKey.childItemParts)) {
                window.VRC.io.workspaceDesignerExportChildren!.pushParentItemChildren(item, { ...wsKey, childItemParts: wsKey.childItemParts }, workspaceDesignerExportChildContext);
                exportedParentItems.push(window.VRC.io.workspaceDesignerExportChildren!.buildParentItemExportRecord(item, workspaceDesignerExportChildContext));
                bucket.splice(i, 1);
            }
        }
    }
    if (exportedParentItems.length) {
        workspaceObj.data.vrc.parentItems = exportedParentItems;
    }


    (wdBuckets.chairs || []).forEach((item) => {

        if (item.data_deviceid === 'wheelchairTurnCycle') {
            let newItem = structuredClone(item);
            newItem.width = 1.5;
            newItem.height = 1.5;
            const xy = findUpperLeftXY({ ...workspaceItemPosition(newItem), width: 1.5, height: 1.5 });
            let fakeTable = { data_deviceid: 'tblEllip', id: 'secondary-wheelChairRound-' + item.id, rotation: item.rotation, data_zPosition: -0.07, data_vHeight: 0.1, width: 1.5, height: 1.5, x: xy.x, y: xy.y };

            workspaceObjTablePush(fakeTable);

        }


        if (item.data_deviceid.startsWith('doorDouble')) {
            let leftDoor = structuredClone(item);
            let rightDoor = structuredClone(item);
            let deltaX = 0.51;

            let deltaY = -1 * ((Number(allDeviceTypes[item.data_deviceid].depth) / 2 / 1000) - 0.05);

            leftDoor.id = 'primary1-doorDouble-L-' + item.id;
            leftDoor.data_deviceid = rightDoor.data_deviceid + 'Left';

            rightDoor.id = 'primary2-dooorDouble-R-' + item.id;
            rightDoor.data_deviceid = rightDoor.data_deviceid + 'Right';

            let leftDoorXY = findNewTransformationCoordinate(workspaceItemPosition(item), deltaX, deltaY);
            let rightDoorXY = findNewTransformationCoordinate(workspaceItemPosition(item), -deltaX, deltaY);

            leftDoor.x = leftDoorXY.x;
            leftDoor.y = leftDoorXY.y;

            rightDoor.x = rightDoorXY.x;
            rightDoor.y = rightDoorXY.y;

            workspaceObjItemPush(rightDoor);
            item = structuredClone(leftDoor); /* let Left door become the main item */
        }

        workspaceObjItemPush(item);


    });

    (wdBuckets.microphones || []).forEach((item) => {

        const mountMappings: Record<string, Record<string, string>> = {
            ceilingMicPro: {
                ceilingMount: 'suspended',
                ceilingBracket: 'normal',
                dropCeilingGrid: 'recessed'
            },
            loudspeakerPro: {
                normal: 'normal',
                recessed: 'recessed',
                suspended: 'suspended'
            }
        };
        if (mountMappings[item.data_deviceid]) {
            item = structuredClone(item);
            const mountValue = item.data_mount && item.data_mount.value;
            const wdMount = (mountValue && mountMappings[item.data_deviceid][mountValue])
                || (item.data_deviceid === 'ceilingMicPro' && !mountValue ? 'suspended' : null);
            if (wdMount) {
                item.data_mount = { value: wdMount };
                if (wdMount === 'suspended') {
                    item.data_ceilingHeight = roomObj2.room.roomHeight || defaultWallHeight;
                }
            }
        }


        if (item.data_deviceid === 'ceilingMic') {
            item.data_ceilingHeight = roomObj2.room.roomHeight;
        }

        /* frontSpeaker exports as a box (see workspaceKey.frontSpeaker); the id prefix is what its idRegex matches on import */
        if (item.data_deviceid === 'frontSpeaker' && !String(item.id).startsWith('frontSpeaker~')) {
            item.id = 'frontSpeaker~' + item.id;
        }

        workspaceObjItemPush(item);
    });

    (wdBuckets.tables || []).forEach((item) => {

        if (item.data_deviceid) {
            if (item.data_deviceid.startsWith('tbl') || item.data_deviceid.startsWith('couch') || item.data_deviceid.startsWith('credenza')) {
                workspaceObjTablePush(item);
            }
            else if (item.data_deviceid.startsWith('wallChairs')) {

                let chairs = expandChairs(item, 'meters');
                chairs.forEach(chair => {
                    if ('data_isItemOnStage' in item) {
                        chair.data_isItemOnStage = item.data_isItemOnStage;
                    }
                    workspaceObjItemPush(chair);
                });
            }
            else if (item.data_deviceid === 'sphere' || item.data_deviceid === 'cylinder' || item.data_deviceid === 'cone') {

                workspaceObjWallPush(item);
            }
            else if (item.data_deviceid === 'cylinderPole') {
                /* id prefix is what workspaceKey.cylinderPole's idRegex matches on import (frontSpeaker pattern) */
                if (!String(item.id).startsWith('cylinderPole~')) {
                    item.id = 'cylinderPole~' + item.id;
                }
                workspaceObjWallPush(item);
            }
            else if (item.data_deviceid === 'pathShape') {
                workspaceObjItemPush(item);
            }
            else if (item.data_deviceid === 'wallCustomWindow') {

                window.VRC.io.workspaceDesignerExportChildren!.pushCustomWindowWallChildren(item, workspaceDesignerExportChildContext);
            }
            else if (item.data_deviceid.startsWith('wall') || item.data_deviceid.startsWith('column') || item.data_deviceid.startsWith('floor') || item.data_deviceid.startsWith('box')) {
                /* Ceiling-hung ids get the round-trip prefix their workspaceKey idRegex matches on import (cylinderPole pattern). */
                if (isCeilingHungItem(item.data_deviceid) && !String(item.id).startsWith(item.data_deviceid + '~')) {
                    item.id = item.data_deviceid + '~' + item.id;
                }
                workspaceObjWallPush(item);
            } else if (item.data_deviceid === 'ceilingGrid') {

                window.VRC.io.workspaceDesignerExportChildren!.pushCeilingGridChildren(item, workspaceDesignerExportChildContext);
            }
        }
    });

    (wdBuckets.stageFloors || []).forEach((item) => {
        if (item.data_deviceid) {

            if (item.data_deviceid.startsWith('stageFloor')) {
                if (item.id.startsWith('stage') || item.id.startsWith('step')) {
                    // do nothing for stage or step objects
                } else {
                    item.id = 'stageFloor~' + item.id;
                }

                workspaceObjWallPush(item);
            }
            else if (item.data_deviceid.startsWith('carpet')) {
                workspaceObjWallPush(item);
            }
        }
    });



    (wdBuckets.boxes || []).forEach((item) => {

        if (item.data_deviceid === 'wdText') {
            workspaceObjTextPush(item);
        } else if (item.data_deviceid === 'vrcText') {
            /* vrcText is VRC-only: skip the customObjects push; emitted separately under data.vrc.vrcTexts. */
        } else if (item.data_deviceid === 'dimensionLine') {
            /* dimensionLine is VRC-only too: same skip + round-trip as vrcText (data.vrc.dimensionLines). */
        } else {
            if (isCeilingHungItem(item.data_deviceid) && !String(item.id).startsWith(item.data_deviceid + '~')) {
                item.id = item.data_deviceid + '~' + item.id;
            }
            workspaceObjWallPush(item);
        }
    });


    /* roomParts themselves are NOT pushed to WD — the old hidden 0.01-opacity box cast shadows in the Designer. Only their walls export (below). */

    /* Emit a walled boxRoomPart's default walls as 4 real WD walls on the outside of the part (secondary- ids are dropped on WD import). */

    /* Zoomed out: each walled boxRoomPart exports real walls; zoomed in, the active room exports them as native WD default walls instead. */
    if (!isActiveRoomPart) {
        (wdBuckets.rooms || []).forEach((item) => {
            if (item.data_deviceid === 'boxRoomPart') {
                window.VRC.io.workspaceDesignerExportChildren!.pushRoomPartDefaultWalls({ ...item, ...workspaceItemPosition(item), width: Number(item.width), height: Number(item.height) },
                    workspaceDesignerExportChildContext);
            }
        });
    }

    /* Zoomed into an odd-rotated room: its walls ride as real rotated wall objects (roomShape was suppressed above). */
    if (rotatedActiveRoomPartFrame) {
        window.VRC.io.workspaceDesignerExportChildren!.pushRoomPartDefaultWalls(rotatedActiveRoomPartFrame, workspaceDesignerExportChildContext);
    }

    (wdBuckets.videoDevices || []).forEach((item) => {
        /* Adjust the height and create a pole for a flipped camera */
        if (item.data_mount && item.data_mount.value.startsWith('flippedPole')) {

            /* only adjust height on ptz4KMount2 and ptzVision2. The original ptz4kMount and ptzVision stay the same. */
            if (item.data_deviceid === 'ptz4kMount2' || item.data_deviceid === 'ptzVision2') {
                item.data_zPosition = Number(item.data_zPosition) + Number(allDeviceTypes[item.data_deviceid].height) / 1000;
            }

            const pole: WorkspaceDesignerPrimitiveItem = { id: 'secondary-flippedPoleMount-' + item.id, data_deviceid: 'box' };
            let poleHeight = (roomObj2.room.roomHeight || defaultWallHeight) - (item.data_zPosition || 0);
            pole.width = 0.04;
            pole.height = 0.04;
            let poleXY = findNewTransformationCoordinate(workspaceItemPosition(item), pole.width / 2, pole.width / 2);
            pole.x = poleXY.x;
            pole.y = poleXY.y;
            pole.data_zPosition = (item.data_zPosition || 0);
            pole.data_vHeight = poleHeight;
            pole.width = 0.04;
            pole.height = 0.04;
            pole.rotation = item.rotation;
            pole.data_labelField = '{"color":"#999999"}';
            workspaceObjWallPush(pole);
        }

        if (item.data_mount && item.data_mount.value === 'flipped') {
            if (item.data_deviceid === 'ptz4kMount2' || item.data_deviceid === 'ptzVision2') {
                item.data_zPosition = Number(item.data_zPosition) + Number(allDeviceTypes[item.data_deviceid].height) / 1000;
            }
        }


        workspaceObjItemPush(item);
    });

    (wdBuckets.displays || []).forEach((item) => {

        let displayRatio = 0.995;

        if (item.data_deviceid.startsWith('displayDbl') || item.data_deviceid.startsWith('displayTrpl')) {

            if (!(/display.*_2$/.test(item.data_deviceid))) {

                item.data_diagonalInches = Number(item.data_diagonalInches) / 0.98; /* workspace designer changed screen size by 0.989 */
            };
            let leftDisplay = structuredClone(item);
            let rightDisplay = structuredClone(item);
            let centerDisplay = structuredClone(item);
            const data_diagonalInches = Number(item.data_diagonalInches);

            let deltaX = (data_diagonalInches / 12 / 3.804 * displayRatio) / 2; /* convert inches to meters, multiply by ratio and take half */
            if (item.data_deviceid.startsWith('displayTrpl')) {
                deltaX = deltaX * 1.98;
                centerDisplay.data_deviceid = 'displaySngl';
                centerDisplay.id = 'centerScreen~' + centerDisplay.id;
                centerDisplay.role = 'firstScreen';
                workspaceObjDisplayPush(centerDisplay);

            }
            let deltaY = 0;

            let leftDisplayXY = findNewTransformationCoordinate(workspaceItemPosition(item), -deltaX, deltaY);
            let rightDisplayXY = findNewTransformationCoordinate(workspaceItemPosition(item), deltaX, deltaY);

            leftDisplay.data_deviceid = 'displaySngl';
            leftDisplay.id = 'screen-L~' + leftDisplay.id;
            leftDisplay.x = leftDisplayXY.x;
            leftDisplay.y = leftDisplayXY.y;
            leftDisplay.role = 'secondScreen';
            workspaceObjDisplayPush(leftDisplay);

            rightDisplay.data_deviceid = 'displaySngl';
            rightDisplay.id = 'screen-R~' + rightDisplay.id;

            rightDisplay.x = rightDisplayXY.x;
            rightDisplay.y = rightDisplayXY.y;
            rightDisplay.role = 'firstScreen';

            workspaceObjDisplayPush(rightDisplay);

        } else {
            item.role = 'firstScreen';
            workspaceObjDisplayPush(item);
        }
    })


    function workspaceObjItemPush(newItem: WorkspaceDesignerPrimitiveItem) {
        const workspaceItems = VRC.io.workspaceDesignerExport!.encodeFurnitureItem(newItem, {
            workspaceKey: workspaceKey,
            diagonalInches: diagonalInches,
            displayHeight: displayHeight_2,
            roomWidth: roomObj2.room.roomWidth,
            roomLength: roomObj2.room.roomLength,
            swapXY: swapXY,
            findNewTransformationCoordinate: transformWorkspaceItemPosition,
            parseDataLabelFieldJson: parseDataLabelFieldJson,
            normalizeSvgPathWindingForWd: normalizeSvgPathWindingForWd,
            deviceTypes: allDeviceTypes,
            setLayerOnWorkspaceItem: setLayerOnWorkspaceItem,
            setGroupOnWorkspaceItem: setGroupOnWorkspaceItem,
            encodeDisplayItem: function (item) {
                return VRC.io.workspaceDesignerExport!.encodeDisplayItem(item, createWorkspaceDesignerDisplayContext());
            },
        });
        workspaceObj.customObjects.push(...workspaceItems);
    }

    function createWorkspaceDesignerDisplayContext() {
        return {
            displayHeight: displayHeight,
            diagonalInches: diagonalInches,
            displayHeight21_9: displayHeight21_9,
            diagonalInches21_9: diagonalInches21_9,
            workspaceKey: workspaceKey,
            roomWidth: roomObj2.room.roomWidth,
            roomLength: roomObj2.room.roomLength,
            swapXY: swapXY,
            parseDataLabelFieldJson: parseDataLabelFieldJson,
            findNewTransformationCoordinate: transformWorkspaceItemPosition,
            certifiedDisplays: certifiedDisplays,
            validateDisplaySizeAndModel: validateDisplaySizeAndModel,
            setLayerOnWorkspaceItem: setLayerOnWorkspaceItem,
            setGroupOnWorkspaceItem: setGroupOnWorkspaceItem,
        };
    }

    function workspaceObjDisplayPush(item: WorkspaceDesignerPrimitiveItem) {
        const workspaceItem = VRC.io.workspaceDesignerExport!.encodeDisplayItem(item, createWorkspaceDesignerDisplayContext());
        workspaceObj.customObjects.push(workspaceItem);
    }

    function workspaceObjTablePush(item: WorkspaceDesignerPrimitiveItem) {
        const workspaceItem = VRC.io.workspaceDesignerExport!.encodeTableItem(item, {
            workspaceKey: workspaceKey,
            getItemCenter: getWorkspaceItemCenter,
            roomWidth: roomObj2.room.roomWidth,
            roomLength: roomObj2.room.roomLength,
            swapXY: swapXY,
            parseDataLabelFieldJson: parseDataLabelFieldJson,
            findNewTransformationCoordinate: transformWorkspaceItemPosition,
            setLayerOnWorkspaceItem: setLayerOnWorkspaceItem,
            setGroupOnWorkspaceItem: setGroupOnWorkspaceItem,
        });
        workspaceObj.customObjects.push(workspaceItem);
    }

    /* Workspace Designer text object — emits the simple objectType:"text"
     * shape the user-supplied example uses:
     *   { id, objectType:"text", text, position:[x,y,z], size, color }
     *
     * Coordinate mapping: VRC's wdText carries the rendered text's
     * upper-left (Konva.Label x/y) in roomObj. WD position is treated as
     * the same text-origin point, just re-expressed in WD center-coords
     * (subtract roomWidth/2 and roomLength/2). VRC y → WD z (the swapXY
     * convention every other exporter uses). The WD spec for text has no
     * width/height/rotation fields today, so none are emitted — keeps
     * the shape byte-for-byte compatible with the user-supplied sample
     * and side-steps the auto-sized Konva.Label width/height being
     * meaningless for round-trip purposes. VRC canvas rotation still
     * works locally; we just don't try to round-trip it. */
    function workspaceObjTextPush(item: WorkspaceDesignerPrimitiveItem) {
        const workspaceItem = VRC.io.workspaceDesignerExport!.encodeTextItem(item, {
            roomWidth: roomObj2.room.roomWidth,
            roomLength: roomObj2.room.roomLength,
            setLayerOnWorkspaceItem: setLayerOnWorkspaceItem,
            setGroupOnWorkspaceItem: setGroupOnWorkspaceItem,
        });
        workspaceObj.customObjects.push(workspaceItem);
    }

    function workspaceObjWallPush(item: WorkspaceDesignerPrimitiveItem) {
        const workspaceItem = VRC.io.workspaceDesignerExport!.encodeWallItem(item, {
            getItemCenter: getWorkspaceItemCenter,
            workspaceKey: workspaceKey,
            roomWidth: roomObj2.room.roomWidth,
            roomLength: roomObj2.room.roomLength,
            roomHeight: roomObj2.room.roomHeight,
            defaultWallHeight: defaultWallHeight,
            isCeilingHungItem: isCeilingHungItem,
            deviceTypes: allDeviceTypes,
            parseDataLabelFieldJson: parseDataLabelFieldJson,
            setLayerOnWorkspaceItem: setLayerOnWorkspaceItem,
            setGroupOnWorkspaceItem: setGroupOnWorkspaceItem,
        });
        workspaceObj.customObjects.push(workspaceItem);
    }





    return workspaceObj;

}

/* for a display with a model attribute, if the size attribute doesn't match the end of the of the model number, return False */
function validateDisplaySizeAndModel(model: unknown, size: unknown) {
    if (typeof model !== 'string') {
        return false;
    }

    const regex = /-(\d+)$/;
    const match = model.match(regex);

    if (!match) {
        return false;
    }

    const modelNumber = parseInt(match[1], 10);

    const inchesNumber = Number(size);

    if (isNaN(inchesNumber)) {
        return false;
    }

    return modelNumber === inchesNumber;
}

function parseDataLabelFieldJson(item: WorkspaceDesignerPrimitiveItem): { xOffset?: number; yOffset?: number } | undefined;
function parseDataLabelFieldJson(item: WorkspaceDesignerPrimitiveItem, workspaceItem: WorkspaceDesignerPrimitive): WorkspaceDesignerPrimitive;
function parseDataLabelFieldJson(item: WorkspaceDesignerPrimitiveItem, workspaceItem?: WorkspaceDesignerPrimitive): Record<string, unknown> | undefined {

    let commentPart;

    let jsonPart = /{.*}/.exec(String(item.data_labelField));

    if (typeof item.data_labelField === 'string' && item.data_labelField) {
        commentPart = item.data_labelField.replace(/{.*?}/g, '');
    }

    if (jsonPart) {
        try {
            const newKeyValues: unknown = JSON.parse(jsonPart[0]);
            if (isUploadedJsonRecord(newKeyValues)) {
                const merged: Record<string, unknown> = { ...workspaceItem, ...newKeyValues };
                if (commentPart) merged.comment = commentPart.trim();
                return merged;
            }
        } catch {
            console.info('Error parsing JSON ', jsonPart);
        }
    }

    if (commentPart && workspaceItem) {
        workspaceItem.comment = commentPart.trim();
    }

    return workspaceItem;
}

/* parse out {"path:": "values"} from the data_labelField.  */
function parsePathShapeLabelFieldJson(item: PlacedItemRecord) {

    let newLabel = '';
    const lblObj = { label: '', path: '' };

    let jsonPart = /{.*}/.exec(String(item.data_labelField));

    if (typeof item.data_labelField === 'string' && item.data_labelField) {
        newLabel = item.data_labelField.replace(/{.*?}/g, ''); /* remove regex portion between {} */
    }

    if (jsonPart) {
        try {
            const jsonValue: unknown = JSON.parse(jsonPart[0]);
            if (!isUploadedJsonRecord(jsonValue)) throw new Error('Invalid path label JSON');
            if ('path' in jsonValue) {
                lblObj.path = String(jsonValue.path);
                delete jsonValue.path;
            }

            if (!isObjectEmpty(jsonValue)) {
                newLabel = (newLabel + " " + JSON.stringify(jsonValue)).trim();
            }


        } catch {
            newLabel = String(item.data_labelField);
            const pathInput = document.getElementById('labelPath');
            if (pathInput instanceof HTMLInputElement || pathInput instanceof HTMLTextAreaElement) {
                pathInput.placeholder = "Error parsing JSON. Edit here or *Item Label*.";
            }
            console.info('Error parsing JSON on parsePathShapeLabelFieldJson()', jsonPart);
        }

    }

    if (newLabel) {
        lblObj.label = newLabel;
    }

    return lblObj;

}

/* The WD triangulates a pathShape's SVG path treating any subpath wound OPPOSITE to the
 * first as a HOLE; a "hole" lying outside its solid collapses into degenerate geometry
 * (the "subpaths sometimes render broken in the WD" bug — it depended purely on which
 * rotational direction the user happened to draw each subpath). Normalize winding by
 * CONTAINMENT before export: a subpath enclosed by another (odd containment depth) is a
 * hole and gets the OPPOSITE winding; a free-standing subpath (even depth) is a solid
 * and gets the SAME winding as the reference. This both fixes accidental opposite-wound
 * disjoint solids AND preserves intentional holes (Path Editor "Add a Hole") no matter
 * which direction the user drew them. Winding is the shoelace sum over anchor points;
 * containment is anchors-inside-anchors (curve bulges approximated). Handles the
 * absolute M/L/C/Q/Z set the Path Editor emits; anything else (arcs, relative commands,
 * H/V/S/T) returns the original string untouched, as does any path where no subpath
 * needs reversal. */
function normalizeSvgPathWindingForWd(pathStr: string) {
    if (typeof pathStr !== 'string' || pathStr.indexOf('M') === -1) return pathStr;
    const src = pathStr.replace(/,/g, ' ');
    if (/[^MLCQZ0-9+\-.\s]/.test(src)) return pathStr;

    const tokens = src.match(/[MLCQZ]|[-+]?[0-9]*\.?[0-9]+/g);
    if (!tokens) return pathStr;

    const ptsPerCmd: Record<string, number> = { M: 1, L: 1, Q: 2, C: 3 };
    const subpaths: WorkspaceSubpath[] = [];
    let current: WorkspaceSubpath | null = null;
    let i = 0;
    while (i < tokens.length) {
        const cmd = tokens[i++];
        if (cmd === 'Z') {
            if (!current) return pathStr;
            current.closed = true;
            continue;
        }
        const nPts = ptsPerCmd[cmd];
        if (!nPts) return pathStr;
        const pts: WorkspacePathPoint[] = [];
        for (let p = 0; p < nPts; p++) {
            const x = parseFloat(tokens[i++]);
            const y = parseFloat(tokens[i++]);
            if (!isFinite(x) || !isFinite(y)) return pathStr;
            pts.push([x, y]);
        }
        if (cmd === 'M') {
            current = { start: pts[0], segs: [], closed: false };
            subpaths.push(current);
        } else {
            if (!current) return pathStr;
            current.segs.push({ cmd: cmd, pts: pts });
        }
    }

    /* a single-subpath solid renders in the WD whichever way it's wound (see the
     * fallback note below) — keep those byte-identical */
    if (subpaths.length < 2) return pathStr;

    const anchorsOf = (sp: WorkspaceSubpath) => [sp.start].concat(sp.segs.map(s => s.pts[s.pts.length - 1]));

    const signedArea = (anchors: WorkspacePathPoint[]) => {
        let a = 0;
        for (let k = 0; k < anchors.length; k++) {
            const p1 = anchors[k];
            const p2 = anchors[(k + 1) % anchors.length];
            a += p1[0] * p2[1] - p2[0] * p1[1];
        }
        return a / 2;
    };

    const pointInPoly = (pt: WorkspacePathPoint, poly: WorkspacePathPoint[]) => {
        let inside = false;
        for (let k = 0, j = poly.length - 1; k < poly.length; j = k++) {
            const a = poly[k], b = poly[j];
            if ((a[1] > pt[1]) !== (b[1] > pt[1]) &&
                pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
        }
        return inside;
    };

    const polys = subpaths.map(anchorsOf);
    const areas = polys.map(signedArea);
    /* containment depth: how many OTHER real subpaths fully enclose this one.
     * Even depth = solid, odd depth = hole (evenodd nesting). */
    const depths = polys.map((poly, idx) => {
        let d = 0;
        polys.forEach((other, oIdx) => {
            if (oIdx === idx || other.length < 3 || Math.abs(areas[oIdx]) < 1e-9) return;
            if (poly.length && poly.every(pt => pointInPoly(pt, other))) d++;
        });
        return d;
    });

    /* WD winding is ABSOLUTE: positive shoelace = solid, negative = hole — see CLAUDE.md "pathShape sub-path winding normalization". */
    const refSign = 1;

    let changed = false;
    subpaths.forEach((sp, idx) => {
        if (Math.abs(areas[idx]) < 1e-9) return;
        const targetSign = (depths[idx] % 2 === 0) ? refSign : -refSign;
        if (Math.sign(areas[idx]) === targetSign) return;
        /* Reverse the subpath: walk segments back-to-front; each reversed segment ends at
         * the original segment's START anchor, control points in flipped order. The Z close
         * edge is direction-agnostic (same two anchors), so `closed` carries over as-is. */
        const anchors = polys[idx];
        const newSegs: WorkspacePathSegment[] = [];
        for (let k = sp.segs.length - 1; k >= 0; k--) {
            const seg = sp.segs[k];
            const ctrls = seg.pts.slice(0, -1).reverse();
            newSegs.push({ cmd: seg.cmd, pts: ctrls.concat([anchors[k]]) });
        }
        sp.start = anchors[anchors.length - 1];
        sp.segs = newSegs;
        changed = true;
    });

    if (!changed) return pathStr;

    const num = (v: number) => String(Math.round(v * 1e6) / 1e6);
    return subpaths.map(sp => {
        let out = 'M ' + num(sp.start[0]) + ' ' + num(sp.start[1]);
        sp.segs.forEach(s => {
            out += ' ' + s.cmd + ' ' + s.pts.map(p => num(p[0]) + ' ' + num(p[1])).join(' ');
        });
        if (sp.closed) out += ' Z';
        return out;
    }).join(' ');
}

function combinePathShapeLabel(label: string, path: string) {
    let newLabel = '';

    let commentPart = label.replace(/{.*?}/g, '').trim();

    let jsonPart = /{.*}/.exec(label);

    label = label.trim();

    path = path.trim();

    if (jsonPart) {
        try {
            const jsonValue: unknown = JSON.parse(jsonPart[0]);
            if (!isUploadedJsonRecord(jsonValue)) throw new Error('Invalid path label JSON');

            if (path) {
                jsonValue.path = path;
            }

            if (label && !isObjectEmpty(jsonValue)) {
                newLabel = commentPart + JSON.stringify(jsonValue);
            }
            else if (label) {
                newLabel = label;

            }
            else if (!isObjectEmpty(jsonValue)) {
                newLabel = JSON.stringify(jsonValue);
            }

        } catch {
            if (path && path.trim() != '') {
                newLabel = (label + '{"path":"' + path + '"}').trim();
            } else {
                newLabel = label;
            }


            console.info('Error parsing JSON on combine:', jsonPart);
        }
    } else {
        if (path && path != '') {
            newLabel = (label + '{"path":"' + path + '"}').trim();
        } else {
            newLabel = label;
        }
    }

    return newLabel;

}
