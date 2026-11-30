/* DXF document generation and download. */

/* DXF export: walks roomObj.items → AutoCAD .dxf (AIA / National CAD Standard layers). Always meters; CAD Y grows up (flip) and rotation is CCW (flip sign). Hidden VRC layers go on Z-VRC-LAYER-* mirror layers (OFF). See notes/DXF_EXPORT.md. */
async function exportDxfFile() {
    /* Lazy-load DXF writer + block library on first export. */
    try {
        await loadScriptOnce(VRC.constants.SCRIPT_DXF_WRITER);
        await loadScriptOnce(VRC.constants.SCRIPT_DXF_BLOCK_LIB);
    } catch (err) {
        console.error('DXF export aborted: failed to load DXF scripts', err);
        alertDialog('DXF Export', 'Could not load the DXF export module. Check your network connection and try again.');
        return;
    }

    /* Sync the latest item attrs back into roomObj before walking. */
    canvasToJson();

    const dxf = new DxfWriter({ units: 'meters' });

    /* Convert any VRC value (in user units) to meters. */
    const unitToM = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
    const toM = (v: unknown) => (typeof v === 'number' ? v * unitToM : 0);

    const roomWidthM = toM(roomObj.room && roomObj.room.roomWidth);
    const roomLengthM = toM(roomObj.room && roomObj.room.roomLength);
    if (!(roomWidthM > 0) || !(roomLengthM > 0)) {
        alertDialog('DXF Export', 'Cannot export DXF — the room has no width or length.');
        return;
    }

    const lib = new DxfBlockLibrary(dxf, { allDeviceTypes, unitToM });
    const mirrorMap = lib.registerVrcMirrorLayers(roomObj.layers || []);
    const hiddenLayerIds = new Set(
        (roomObj.layers || []).filter(l => l.visible === false).map(l => String(l.layerid))
    );

    /* Coordinate-frame helpers. */
    const flipY = (vrcYM: number) => roomLengthM - vrcYM;
    const flipRot = (deg: LooseMeasurement) => -Number(deg || 0);
    function rotatePoint(x: number, y: number, deg: number): DxfPoint {
        const rad = deg * Math.PI / 180;
        const c = Math.cos(rad), s = Math.sin(rad);
        return [x * c - y * s, x * s + y * c];
    }
    function rotatedRectCorners(w: number, h: number, rotDeg: number) {
        const halfW = w / 2, halfH = h / 2;
        return [[-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH]]
            .map(([px, py]) => rotatePoint(px, py, rotDeg));
    }

    /** Resolve the CAD layer name for an item, honoring hidden VRC layers. */
    function layerNameForItem(item: PlacedItemRecord, group: string) {
        const lid = (item && item.data_layerId) ? String(item.data_layerId) : '0';
        if (hiddenLayerIds.has(lid)) {
            return mirrorMap[lid] || lib.useLayer(DxfBlockLibrary.LAYER.EQPM);
        }
        return lib.useLayer(lib.layerForItem(item, group));
    }

    /* DXF-only device-name overrides — shorter/differently-cased forms so the auto-label fits next to the symbol. Only used when the user hasn't set their own data_labelField. */
    const DXF_DISPLAY_NAME_OVERRIDES: Record<string, string> = {
        ptzVision2: 'Room Vision PTZ & bracket'
    };

    /** TEXT label for an item, stripping `{...}` metadata tokens like on-canvas addLabel() (those carry xConfig/WD hints that shouldn't print). */
    function labelTextFor(item: PlacedItemRecord) {
        const id = item.data_deviceid ?? '';
        const rawLabel = typeof item.data_labelField === 'string' ? item.data_labelField : '';
        const userLabel = rawLabel.replace(/{.*?}/g, '').trim();
        if (DxfBlockLibrary.ALWAYS_LABELLED_DEVICE_IDS.has(id)) {
            if (userLabel) return userLabel;
            if (DXF_DISPLAY_NAME_OVERRIDES[id]) return DXF_DISPLAY_NAME_OVERRIDES[id];
            const cat = allDeviceTypes[id];
            return (cat && cat.name) || id;
        }
        return userLabel;
    }

    let exportedCount = 0;

    /* Room Part names print larger than device labels: they are the space names Cisco Spaces' Digital Map reads, and 8 cm text disappears at floor scale. */
    const ROOM_NAME_TEXT_HEIGHT_M = 0.25;

    function maybeLabel(item: PlacedItemRecord, group: string, cxCad: number, cyCad: number, rotCad: number, textHeightM?: number) {
        const text = labelTextFor(item);
        if (!text) return;
        const labelLayer = lib.useLayer(lib.labelLayerForItem(item, group));
        dxf.text(cxCad, cyCad, text, {
            height: textHeightM || 0.08,
            rotation: rotCad,
            layer: labelLayer,
            halign: 1,
            valign: 2
        });
    }

    /* Perimeter walls. roomWidth/roomLength are INNER dims; the DXF offsets an OUTER perimeter WALL_THICKNESS_M outward. Default keeps
     * both perimeters (10cm-thick section); removeDefaultWalls emits only the outer one (WD convention, user supplies their own walls). */
    const WALL_THICKNESS_M = 0.10;
    const wallLayer = lib.useLayer(DxfBlockLibrary.LAYER.WALL_EXTR);
    const removeDefaultWalls = !!currentCanvasRoomState().workspace.removeDefaultWalls;

    /* Outer perimeter — always emitted; offset outward so interior stays (0,0)→(roomWidthM, roomLengthM). */
    dxf.lwpolyline([
        [-WALL_THICKNESS_M, -WALL_THICKNESS_M],
        [roomWidthM + WALL_THICKNESS_M, -WALL_THICKNESS_M],
        [roomWidthM + WALL_THICKNESS_M, roomLengthM + WALL_THICKNESS_M],
        [-WALL_THICKNESS_M, roomLengthM + WALL_THICKNESS_M]
    ], { closed: true, layer: wallLayer });

    /* Inner perimeter — only when default walls are kept. */
    if (!removeDefaultWalls) {
        dxf.lwpolyline([
            [0, 0], [roomWidthM, 0], [roomWidthM, roomLengthM], [0, roomLengthM]
        ], { closed: true, layer: wallLayer });
    }

    /* --- Walk every item category ---------------------------------- */
    const buckets = VRC.state.roomItems!.bucketItemsByParentGroup(roomObj, allDeviceTypes);
    const groups = ['videoDevices', 'microphones', 'chairs', 'tables', 'displays', 'stageFloors', 'boxes', 'rooms'];

    for (const group of groups) {
        const arr = buckets[group];
        if (!Array.isArray(arr)) continue;
        for (const item of arr) {
            try { emitItem(item, group); }
            catch (err) { console.warn('DXF export skipped item due to error:', item, err); }
        }
    }

    /* --- Per-item dispatch ----------------------------------------- */
    function emitItem(item: PlacedItemRecord, group: string) {
        if (!item || !item.data_deviceid) return;
        if (item.data_deviceid && DxfBlockLibrary.SKIP_DEVICE_IDS.has(item.data_deviceid)) return;

        /* Row-of-chairs: explode into individual chair INSERTs (matches the WD export). Each chair gets its own block on the chairs layer but inherits the row's VRC layer so hide/lock covers the whole row. */
        if (isWallChairs(item.data_deviceid)) {
            emitWallChairsRow(item);
            return;
        }

        const layerName = layerNameForItem(item, group);

        if (group === 'tables' || group === 'stageFloors' || group === 'boxes' || group === 'rooms') {
            emitFootprintItem(item, group, layerName);
            if (item.data_deviceid === 'boxRoomPart') emitRoomPartDefaultWalls(item);
            return;
        }
        if (group === 'displays') {
            emitDisplay(item, layerName);
            return;
        }

        /* Centered-INSERT items: video devices, cameras, mics, chairs, doors, etc. */
        const blockName = lib.blockForItem(item, group);
        if (!blockName) return;

        const cxCad = toM(item.x);
        const cyCad = flipY(toM(item.y));
        const rotCad = flipRot(item.rotation);
        dxf.insert(blockName, cxCad, cyCad, { rotation: rotCad, layer: layerName });
        maybeLabel(item, group, cxCad, cyCad, rotCad);
        exportedCount++;
    }

    /** Expand a wallChairs row into N chair INSERTs (mirrors the WD export's expandChairs(item, 'meters')) so spacing math stays in meters. The row label goes only on the first chair. */
    function emitWallChairsRow(item: PlacedItemRecord) {
        /* Meters-unit shadow of the row (geometry fields only) so expandChairs() works in consistent units. */
        const itemM: PlacedItemRecord & { data_deviceid: string; x: number; y: number } = {
            x: toM(item.x),
            y: toM(item.y),
            width: toM(item.width),
            height: toM(item.height),
            rotation: item.rotation,
            data_deviceid: item.data_deviceid ?? '',
            id: item.id
        };
        if ('data_zPosition' in item) itemM.data_zPosition = item.data_zPosition;
        if ('data_tilt' in item) itemM.data_tilt = item.data_tilt;
        if ('data_slant' in item) itemM.data_slant = item.data_slant;
        /* Per-row spacing: convert feet→meters so expandChairs(itemM, 'meters') sees a meters value (absent ⇒ getChairSpacing() default). */
        if ('data_chairSpacing' in item && item.data_chairSpacing != null) {
            const csNum = Number(item.data_chairSpacing);
            if (isFinite(csNum) && csNum > 0) {
                itemM.data_chairSpacing = toM(csNum);
            }
        }

        const chairList = expandChairs(itemM, 'meters');
        if (!Array.isArray(chairList) || chairList.length === 0) return;

        for (let i = 0; i < chairList.length; i++) {
            const chair = chairList[i];
            /* Chairs inherit the row's VRC layer so hide/lock applies to the whole row. */
            if (item.data_layerId) chair.data_layerId = item.data_layerId;
            const layerName = layerNameForItem(chair, 'chairs');
            const blockName = lib.blockForItem(chair, 'chairs');
            if (!blockName) continue;
            /* expandChairs returns meters already, so skip toM() and only flip Y for CAD. */
            const cxCad = chair.x;
            const cyCad = flipY(chair.y);
            const rotCad = flipRot(chair.rotation);
            dxf.insert(blockName, cxCad, cyCad, { rotation: rotCad, layer: layerName });
            /* Only the primary chair carries the label so the row reads as one labeled block, not N copies. */
            if (i === 0) maybeLabel(item, 'chairs', cxCad, cyCad, rotCad);
            exportedCount++;
        }
    }

    /* --- Footprint items (tables / walls / columns / stages / boxes / rooms) --- */
    function emitFootprintItem(item: PlacedItemRecord, group: string, layerName: string) {
        const id = item.data_deviceid ?? '';
        const widthM = toM(item.width);
        const heightM = toM(item.height != null ? item.height : item.length);
        const tlxM = toM(item.x);
        const tlyM = toM(item.y);
        const rotDeg = Number(item.rotation) || 0;

        if (id === 'pathShape') {
            emitPathShape(item, layerName, tlxM, tlyM, rotDeg);
            return;
        }
        if (id === 'polyRoom') {
            /* points are node-local: rotate about the node origin, translate by the item's x/y, then flip into the CAD frame. The room name goes at the outline's bbox center, unrotated, so the space label reads level. */
            const pts: unknown[] = Array.isArray(item.points) ? item.points : [];
            const polyPts: DxfPoint[] = [];
            for (let i = 0; i + 1 < pts.length; i += 2) {
                const [rx, ry] = rotatePoint(toM(pts[i]), toM(pts[i + 1]), rotDeg);
                polyPts.push([tlxM + rx, flipY(tlyM + ry)]);
            }
            if (polyPts.length >= 2) {
                dxf.lwpolyline(polyPts, { closed: true, layer: layerName });
                const xs = polyPts.map(p => p[0]);
                const ys = polyPts.map(p => p[1]);
                maybeLabel(item, group, (Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, 0, ROOM_NAME_TEXT_HEIGHT_M);
                exportedCount++;
            }
            return;
        }

        /* Rotation-aware center in CAD coords. Pivot is the un-rotated upper-left (x,y); apply the same transform to (w/2, h/2). */
        const cosR = Math.cos(rotDeg * Math.PI / 180);
        const sinR = Math.sin(rotDeg * Math.PI / 180);
        const halfWLocal = widthM / 2;
        const halfHLocal = heightM / 2;
        const cxVrc = tlxM + (halfWLocal * cosR - halfHLocal * sinR);
        const cyVrc = tlyM + (halfWLocal * sinR + halfHLocal * cosR);
        const cxCad = cxVrc;
        const cyCad = flipY(cyVrc);
        const rotCad = flipRot(rotDeg);

        /* A text item IS its text: one TEXT entity sized from the bbox, not a dashed rectangle around a label. Space names written this way are exactly what Cisco Spaces reads. */
        if (isTextItem(id)) {
            const text = labelTextFor(item);
            if (text) {
                const labelLayer = lib.useLayer(lib.labelLayerForItem(item, group));
                dxf.text(cxCad, cyCad, text, {
                    height: Math.min(Math.max(heightM * 0.5, 0.08), 1.5),
                    rotation: rotCad,
                    layer: labelLayer,
                    halign: 1,
                    valign: 2
                });
                exportedCount++;
            }
            return;
        }

        if (id === 'tblEllip') {
            emitEllipse(cxCad, cyCad, widthM / 2, heightM / 2, rotCad, layerName);
            maybeLabel(item, group, cxCad, cyCad, rotCad);
            exportedCount++;
            return;
        }
        if (id === 'tblPodium') {
            /* 80% inset ellipse (matches Konva sceneFunc). */
            emitEllipse(cxCad, cyCad, widthM * 0.4, heightM * 0.4, rotCad, layerName);
            maybeLabel(item, group, cxCad, cyCad, rotCad);
            exportedCount++;
            return;
        }
        if (id === 'cylinder' || id === 'cylinderPole') {
            dxf.circle(cxCad, cyCad, Math.max(widthM, heightM) / 2, { layer: layerName });
            maybeLabel(item, group, cxCad, cyCad, rotCad);
            exportedCount++;
            return;
        }
        if (id === 'sphere') {
            dxf.circle(cxCad, cyCad, widthM / 2, { layer: layerName });
            maybeLabel(item, group, cxCad, cyCad, rotCad);
            exportedCount++;
            return;
        }
        if (id === 'tblTrap') {
            const narrow = (typeof item.data_trapNarrowWidth === 'number')
                ? toM(item.data_trapNarrowWidth)
                : widthM * 0.6;
            const halfW = widthM / 2, halfH = heightM / 2, halfN = narrow / 2;
            /* CAD +Y = top of viewer at rot=0, mirroring the Konva top where the trapezoid's wide edge sits. */
            const local = [
                [-halfN, -halfH], [halfN, -halfH],   /* narrow at -Y (CAD bottom) */
                [halfW, halfH], [-halfW, halfH]      /* wide at +Y (CAD top)      */
            ];
            const points = local.map(([px, py]): DxfPoint => {
                const [rx, ry] = rotatePoint(px, py, rotCad);
                return [cxCad + rx, cyCad + ry];
            });
            dxf.lwpolyline(points, { closed: true, layer: layerName });
            maybeLabel(item, group, cxCad, cyCad, rotCad);
            exportedCount++;
            return;
        }
        if (id === 'tblShapeU') {
            /* U-shape: outer rect with a notch cut from the +Y side. */
            const halfW = widthM / 2, halfH = heightM / 2;
            const armW = Math.min(0.85, widthM * 0.35);
            const local = [
                [-halfW, -halfH], [halfW, -halfH],
                [halfW, halfH], [halfW - armW, halfH],
                [halfW - armW, -halfH + armW], [-halfW + armW, -halfH + armW],
                [-halfW + armW, halfH], [-halfW, halfH]
            ];
            const points = local.map(([px, py]): DxfPoint => {
                const [rx, ry] = rotatePoint(px, py, rotCad);
                return [cxCad + rx, cyCad + ry];
            });
            dxf.lwpolyline(points, { closed: true, layer: layerName });
            maybeLabel(item, group, cxCad, cyCad, rotCad);
            exportedCount++;
            return;
        }
        if (id === 'tblBullet') {
            /* Rectangle (data_role.index===1) or rect + half-circle on the -Y end (radius = width/2; Konva puts the rounded end at bbox bottom → -Y in CAD). */
            const halfW = widthM / 2;
            let halfH = heightM / 2;
            const isRect = isUploadedJsonRecord(item.data_role) && item.data_role.index === 1;
            let local: DxfPoint[];
            if (isRect) {
                local = [[-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH]];
                const pts = local.map(([px, py]): DxfPoint => {
                    const [rx, ry] = rotatePoint(px, py, rotCad);
                    return [cxCad + rx, cyCad + ry];
                });
                dxf.lwpolyline(pts, { closed: true, layer: layerName });
            } else {
                /* Rect spans y=(-halfH+halfW)…+halfH; a semicircle (radius=halfW, bulge=-1 for the CW arc) caps the -Y end. Clamp halfH≥halfW (like the Konva sceneFunc) so the outline can't self-intersect. */
                halfH = Math.max(halfH, halfW);
                const arcChord = -halfH + halfW;
                const local2 = [
                    [-halfW, halfH, 0],
                    [halfW, halfH, 0],
                    [halfW, arcChord, -1],
                    [-halfW, arcChord, 0]
                ];
                const pts = local2.map((p): DxfPoint => {
                    const [rx, ry] = rotatePoint(p[0], p[1], rotCad);
                    return [cxCad + rx, cyCad + ry, p[2]];
                });
                dxf.lwpolyline(pts, { closed: true, layer: layerName });
            }
            maybeLabel(item, group, cxCad, cyCad, rotCad);
            exportedCount++;
            return;
        }
        if (id === 'credenza') {
            /* Outer rect + an interior horizontal split line. */
            const halfW = widthM / 2, halfH = heightM / 2;
            const corners = [[-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH]];
            const pts = corners.map(([px, py]): DxfPoint => {
                const [rx, ry] = rotatePoint(px, py, rotCad);
                return [cxCad + rx, cyCad + ry];
            });
            dxf.lwpolyline(pts, { closed: true, layer: layerName });
            const splitY = -halfH + 0.0915;
            const a = rotatePoint(-halfW, splitY, rotCad);
            const b = rotatePoint(halfW, splitY, rotCad);
            dxf.line(cxCad + a[0], cyCad + a[1], cxCad + b[0], cyCad + b[1], { layer: layerName });
            maybeLabel(item, group, cxCad, cyCad, rotCad);
            exportedCount++;
            return;
        }

        /* Default: rotated rect, optionally rounded (tblRect via data_cornerRadius; tblSchoolDesk soft default; stage/carpet/box dashed outline). */
        let cornerR = 0;
        if (id === 'tblRect' && typeof item.data_cornerRadius === 'number') {
            cornerR = toM(item.data_cornerRadius);
        } else if (id === 'tblSchoolDesk') {
            cornerR = Math.min(widthM, heightM) * 0.05;
        }

        if (cornerR > 0) {
            const local = DxfWriter.roundedRectPoints(widthM, heightM, cornerR);
            const pts = local.map((p): DxfPoint => {
                const [rx, ry] = rotatePoint(p[0], p[1], rotCad);
                return p.length >= 3 ? [cxCad + rx, cyCad + ry, p[2]] : [cxCad + rx, cyCad + ry];
            });
            dxf.lwpolyline(pts, { closed: true, layer: layerName });
        } else {
            const corners = rotatedRectCorners(widthM, heightM, rotCad);
            const pts = corners.map(([px, py]): DxfPoint => [cxCad + px, cyCad + py]);
            dxf.lwpolyline(pts, { closed: true, layer: layerName });
        }
        maybeLabel(item, group, cxCad, cyCad, rotCad,
            id === 'boxRoomPart' ? ROOM_NAME_TEXT_HEIGHT_M : undefined);
        exportedCount++;
    }

    /* A walled boxRoomPart exports its default walls as 4 wall rects on the OUTSIDE of the part, each on the layer its data_roomSurfaces type names. Mirror of the WD export's VRC.io.workspaceDesignerExportChildren.pushRoomPartDefaultWalls; polyRoom parts have hand-drawn walls, so only boxRoomPart gets these. */
    function emitRoomPartDefaultWalls(part: PlacedItemRecord) {
        if (isUploadedJsonRecord(part.data_workspace) && part.data_workspace.removeDefaultWalls) return;
        if (!(Number(part.width) > 0) || !(Number(part.height) > 0)) return;
        const t = WALL_THICKNESS_M;
        const w = toM(part.width);
        const h = toM(part.height);
        const tlxM = toM(part.x);
        const tlyM = toM(part.y);
        const rotDeg = Number(part.rotation || 0);
        const surfaces = isUploadedJsonRecord(part.data_roomSurfaces) ? part.data_roomSurfaces : {};
        const typeToDevice: Record<string, string> = { regular: 'wallStd', glass: 'wallGlass', window: 'wallWindow' };
        const localRects: Record<string, [number, number, number, number]> = {
            videowall: [-t, -t, w + t, 0],
            backwall: [-t, h, w + t, h + t],
            leftwall: [-t, 0, 0, h],
            rightwall: [w, 0, w + t, h]
        };
        Object.keys(localRects).forEach(wallName => {
            const surface = surfaces[wallName];
            const type = isUploadedJsonRecord(surface) && typeof surface.type === 'string' ? surface.type : '';
            const wallShadow: PlacedItemRecord = { id: wallName, data_deviceid: typeToDevice[type] || 'wallStd' };
            if (part.data_layerId) wallShadow.data_layerId = part.data_layerId;
            const wallLayerName = layerNameForItem(wallShadow, 'tables');
            const [x1, y1, x2, y2] = localRects[wallName];
            const pts = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(([px, py]): DxfPoint => {
                const [rx, ry] = rotatePoint(px, py, rotDeg);
                return [tlxM + rx, flipY(tlyM + ry)];
            });
            dxf.lwpolyline(pts, { closed: true, layer: wallLayerName });
            exportedCount++;
        });
    }

    /* Emit a (possibly rotated) ELLIPSE entity. halfW/halfH are un-rotated semi-axes; the larger is the major axis. */
    function emitEllipse(cxCad: number, cyCad: number, halfW: number, halfH: number, rotCad: number, layerName: string) {
        const isMajorH = halfH > halfW;
        const major = isMajorH ? halfH : halfW;
        const minor = isMajorH ? halfW : halfH;
        const baseAngle = (isMajorH ? 90 : 0) + rotCad;
        const ax = major * Math.cos(baseAngle * Math.PI / 180);
        const ay = major * Math.sin(baseAngle * Math.PI / 180);
        dxf.ellipse(cxCad, cyCad, ax, ay, minor / Math.max(major, 1e-6), { layer: layerName });
    }

    function emitDisplay(item: PlacedItemRecord, layerName: string) {
        const id = item.data_deviceid ?? '';
        const widthM = toM(item.width);
        let depthM = toM(item.length);
        if (!(depthM > 0)) {
            const cat = allDeviceTypes[id];
            depthM = (cat && cat.depth) ? cat.depth / 1000 : 0.05;
        }
        const cxCad = toM(item.x);
        const cyCad = flipY(toM(item.y));
        const rotCad = flipRot(item.rotation);
        const local = [
            [-widthM / 2, -depthM / 2],
            [widthM / 2, -depthM / 2],
            [widthM / 2, depthM / 2],
            [-widthM / 2, depthM / 2]
        ];
        const pts = local.map(([px, py]): DxfPoint => {
            const [rx, ry] = rotatePoint(px, py, rotCad);
            return [cxCad + rx, cyCad + ry];
        });
        dxf.lwpolyline(pts, { closed: true, layer: layerName });
        /* Short line on the -Y (room-facing) edge marks the screen face (the asset shows the screen as the wider edge → -Y in CAD). */
        const a = rotatePoint(-widthM / 2 + 0.02, -depthM / 2 + 0.005, rotCad);
        const b = rotatePoint(widthM / 2 - 0.02, -depthM / 2 + 0.005, rotCad);
        dxf.line(cxCad + a[0], cyCad + a[1], cxCad + b[0], cyCad + b[1], { layer: layerName });
        maybeLabel(item, 'displays', cxCad, cyCad, rotCad);
        exportedCount++;
    }

    /* SVG path tessellation. Path JSON in item.data_labelField: { "path":"...", "scale":[sx,sy]? }. Curves sampled to polylines via DxfWriter.tessellateSvgPath. */
    function emitPathShape(item: PlacedItemRecord, layerName: string, tlxM: number, tlyM: number, rotDeg: number) {
        let json: unknown;
        try { json = JSON.parse(typeof item.data_labelField === 'string' ? item.data_labelField : '{}'); }
        catch (_) { return; }
        if (!isUploadedJsonRecord(json) || typeof json.path !== 'string' || !json.path) return;
        const path = json.path;
        /* Path coords are METERS whatever the room unit (the canvas scales them by pixels-per-meter), so no unit conversion here — applying unitToM shrank every shape 3.28x in feet rooms. A stored scale is the WD-style [x, y, z] triple; the canvas reads elements 0 and 2, so this does too. */
        const scaleArr = Array.isArray(json.scale) ? json.scale : null;
        const sx = (scaleArr && scaleArr.length >= 3) ? (Number(scaleArr[0]) || 1) : 1;
        const sy = (scaleArr && scaleArr.length >= 3) ? (Number(scaleArr[2]) || 1) : 1;
        const rotCad = flipRot(rotDeg);
        const subpaths = DxfWriter.tessellateSvgPath(path, 24);
        for (const pts of subpaths) {
            if (pts.length < 2) continue;
            const transformed = pts.map(([px, py]): DxfPoint => {
                /* SVG Y is also down — rotate in VRC space, then flip final Y for the room frame. */
                const [rx, ry] = rotatePoint(px * sx, py * sy, rotDeg);
                return [tlxM + rx, flipY(tlyM + ry)];
            });
            dxf.lwpolyline(transformed, { closed: false, layer: layerName });
        }
    }

    /* --- Build & download ------------------------------------------ */
    const content = dxf.toString();

    let tzoffset = (new Date()).getTimezoneOffset() * 60000;
    let localISOTime = (new Date(Date.now() - tzoffset)).toISOString().slice(0, -1);
    localISOTime = localISOTime.replaceAll(/:/g, '');

    let baseName = ((roomObj.name || 'VideoRoomCalc') + '').replace(/[/\\?%*:|"<>]/g, '-').trim();
    if (!baseName) baseName = 'VideoRoomCalc';
    const downloadName = `${baseName}_${localISOTime}.dxf`;

    const blob = new Blob([content], { type: 'application/dxf' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = downloadName;
    link.click();
    URL.revokeObjectURL(link.href);

    /* Summary dialog. Counts items emitted + how many CAD layers were used. */
    const layerCount = lib.registeredLayers.size;
    const itemPlural = exportedCount === 1 ? 'item' : 'items';
    const layerPlural = layerCount === 1 ? 'layer' : 'layers';
    alertDialog(
        'DXF Export',
        `A DXF file was successfully exported with ${exportedCount} ${itemPlural} on ${layerCount} CAD ${layerPlural}.<br><br>` +
        `Objects and video devices represented with simplified geometry.<br><br>` +
        'These are CAD layers, not the VRC Layers on the Layers tab. The file uses meters and the ' +
        'AIA / National CAD Standard layer scheme (<code>A-FURN-CHRS</code>, <code>E-AV-CMRA</code>, ' +
        '<code>A-WALL-EXTR</code>, etc.). Every VRC Layer is also mirrored as its own ' +
        '<code>Z-VRC-LAYER-&lt;name&gt;</code> CAD layer, so hidden and locked layers carry across.'
    );
}
