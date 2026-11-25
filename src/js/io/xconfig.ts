/* RoomOS configuration text import and export. */

type XConfigSource = 'new' | 'old';
interface XConfigCamera {
    n: number;
    rx: number;
    ry: number;
    rz: number;
    x: number;
    y: number;
    z: number;
}
interface XConfigMicrophone {
    n: number;
    ry: number;
    x: number;
    y: number;
    z: number;
    id: string;
    source: XConfigSource;
}
interface XConfigParsed { cameras: XConfigCamera[]; microphones: XConfigMicrophone[] }
interface XConfigPlacement {
    kind: 'quadCam' | 'ptzVision2' | 'mic';
    deviceId: string;
    relX: number;
    relY: number;
    elevationM: number;
    rotationDeg: number;
    label: string;
}
interface XConfigRoom extends RoomObject {
    workspace: CanvasRoomWorkspaceState;
    items: PlacedItemRecord[];
    layers: VrcLayerRecord[];
    overlaysVisible: CanvasRoomOverlayState;
}
interface XConfigExportCamera extends XConfigCamera {}
interface XConfigExportMicrophone { n: number; id: string; ry: number; x: number; y: number; z: number }
interface XConfigParsedLabel { n: number; id: string; claimed?: number }

function requiredXConfigElement<T extends HTMLElement>(id: string, type: { new(): T }): T {
    const element = document.getElementById(id);
    if (!(element instanceof type)) throw new Error(`Required xConfiguration element #${id} is missing.`);
    return element;
}

function xConfigLabel(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function xConfigMeters(value: unknown, unitToM: number): number {
    return typeof value === 'number' && Number.isFinite(value) ? value * unitToM : 0;
}

/* Parse a Cisco xConfiguration .txt dump → { cameras, microphones } indexed by device number. Raw units (deci-degrees, mm) preserved; conversion happens in importXConfigFile(). See notes/XCONFIG.md. */
function parseXConfigText(text: string): XConfigParsed {
    const cameras: Record<number, XConfigCamera> = {};
    const microphones: Record<number, XConfigMicrophone> = {};
    const result = { cameras, microphones };
    if (typeof text !== 'string' || !text) return { cameras: [], microphones: [] };

    /* Split on any newline so CRLF and LF dumps both work. */
    const lines = text.split(/\r?\n/);

    /* Three accepted line formats (raw "*c xConfiguration…", export "xConfiguration…", bare "Cameras Camera 1…"). The optional prefix is a CAPTURING group so data groups number consistently across all regexes: g1=prefix, g2=device number, g3=field (or ID string), g4=int value (absent for ID/StreamName). */
    const cameraRe = /^((?:\*c )?xConfiguration)?\s*Cameras Camera (\d+) Placement (RX|RY|RZ|X|Y|Z):\s*(-?\d+)\s*$/;
    /* New format (RoomOS 11+): Audio Peripherals Microphone N — only RY/X/Y/Z are used. */
    const micPlacementRe = /^((?:\*c )?xConfiguration)?\s*Audio Peripherals Microphone (\d+) Placement (RY|X|Y|Z):\s*(-?\d+)\s*$/;
    /* Mic ID lines look like:  ... Microphone N ID: "50:00:e0:32:ec:cd"   (the value can be empty: "") */
    const micIdRe = /^((?:\*c )?xConfiguration)?\s*Audio Peripherals Microphone (\d+) ID:\s*"([^"]*)"\s*$/;
    /* Legacy format: Audio Input Ethernet N — same Placement fields, plus
     * a StreamName attribute that plays the same role as the new format's ID. */
    const ethPlacementRe = /^((?:\*c )?xConfiguration)?\s*Audio Input Ethernet (\d+) Placement (RY|X|Y|Z):\s*(-?\d+)\s*$/;
    const ethStreamNameRe = /^((?:\*c )?xConfiguration)?\s*Audio Input Ethernet (\d+) StreamName:\s*"([^"]*)"\s*$/;

    function ensureCam(n: number): XConfigCamera {
        if (!result.cameras[n]) result.cameras[n] = { n: n, rx: 0, ry: 0, rz: 0, x: 0, y: 0, z: 0 };
        return result.cameras[n];
    }
    /* Mics tracked by mic-number (Microphone N new / Ethernet N legacy). New format wins for a shared number (canonical on RoomOS 11+); each entry is tagged with `source` so the importer picks the right label format. */
    function ensureMic(n: number, source: XConfigSource): XConfigMicrophone | null {
        const existing = result.microphones[n];
        if (!existing) {
            result.microphones[n] = { n: n, ry: 0, x: 0, y: 0, z: 0, id: '', source: source };
        } else if (source === 'new' && existing.source === 'old') {
            /* Upgrade to new format — reset values so legacy placement doesn't bleed in. */
            result.microphones[n] = { n: n, ry: 0, x: 0, y: 0, z: 0, id: '', source: 'new' };
        } else if (source === 'old' && existing.source === 'new') {
            /* New-format entry already exists for this number — ignore the legacy line. */
            return null;
        }
        return result.microphones[n];
    }

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        let m = cameraRe.exec(line);
        if (m) {
            const cam = ensureCam(parseInt(m[2], 10));
            const field = m[3];
            const val = parseInt(m[4], 10);
            if (field === 'RX') cam.rx = val;
            else if (field === 'RY') cam.ry = val;
            else if (field === 'RZ') cam.rz = val;
            else if (field === 'X') cam.x = val;
            else if (field === 'Y') cam.y = val;
            else if (field === 'Z') cam.z = val;
            continue;
        }

        m = micPlacementRe.exec(line);
        if (m) {
            const mic = ensureMic(parseInt(m[2], 10), 'new');
            if (!mic) continue;
            const field = m[3];
            const val = parseInt(m[4], 10);
            if (field === 'RY') mic.ry = val;
            else if (field === 'X') mic.x = val;
            else if (field === 'Y') mic.y = val;
            else if (field === 'Z') mic.z = val;
            continue;
        }

        m = micIdRe.exec(line);
        if (m) {
            const mic = ensureMic(parseInt(m[2], 10), 'new');
            if (!mic) continue;
            mic.id = m[3];
            continue;
        }

        m = ethPlacementRe.exec(line);
        if (m) {
            const mic = ensureMic(parseInt(m[2], 10), 'old');
            if (!mic) continue;
            const field = m[3];
            const val = parseInt(m[4], 10);
            if (field === 'RY') mic.ry = val;
            else if (field === 'X') mic.x = val;
            else if (field === 'Y') mic.y = val;
            else if (field === 'Z') mic.z = val;
            continue;
        }

        m = ethStreamNameRe.exec(line);
        if (m) {
            const mic = ensureMic(parseInt(m[2], 10), 'old');
            if (!mic) continue;
            mic.id = m[3];
            continue;
        }
    }

    /* Index-keyed maps → arrays sorted by device number for predictable iteration (Camera 1 first, etc.). */
    const camArr = Object.values(result.cameras).sort((a, b) => a.n - b.n);
    const micArr = Object.values(result.microphones).sort((a, b) => a.n - b.n);
    return { cameras: camArr, microphones: micArr };
}

/* Import a Cisco xConfiguration .txt dump as a fresh VRC room. See notes/XCONFIG.md for the coordinate model, Quad-Camera offset (+7cm X, +5cm Z), device-type mapping, and "not placed" skip rule. */
function importXConfigFile(text: string, fileName: string): void {
    const parsed = parseXConfigText(text);

    /* Camera 1 detection. Conventionally the Quad Camera (shared coordinate origin), but a Room Vision PTZ may occupy the slot when no Quad Cam exists. Distinguish by proximity to origin: |X|<=10mm AND |Z|<=10mm → Quad (roomKitEqQuadCam), else PTZ (ptzVision2). 10mm absorbs measurement jitter. Missing Camera 1 is also valid (camera-only / mic-only imports). */
    const QUAD_TOLERANCE_MM = 10;

    /* Drop unplaced cameras (Placement Y=0 = no height configured, the empty-slot default Cisco treats as "not placed"). Catches fully-empty slots and Y=0 ghosts with stray X/Z. */
    const placedCameras = parsed.cameras.filter(c => c.y !== 0);

    let cam1 = placedCameras.find(c => c.n === 1) || null;
    const cam1IsQuad = cam1 && Math.abs(cam1.x) <= QUAD_TOLERANCE_MM && Math.abs(cam1.z) <= QUAD_TOLERANCE_MM;
    const otherCameras = placedCameras.filter(c => c.n !== 1);

    /* If Camera 1 isn't a Quad, demote it to a PTZ entry treated like Cameras 2..N (still labelled "Camera 1"). */
    if (cam1 && !cam1IsQuad) {
        otherCameras.unshift(cam1);
        cam1 = null;
    }

    /* Skip empty mic slots. New format ("Audio Peripherals Microphone N"): drop X=Y=Z=0. Legacy ("Audio Input Ethernet N") defaults Y=730mm, so skip when X and Z are both 0 (mic at origin = not placed); empty StreamName isn't a reliable signal. */
    const microphones = parsed.microphones.filter(m => {
        if (m.source === 'old') {
            return !(m.x === 0 && m.z === 0);
        }
        return !(m.x === 0 && m.y === 0 && m.z === 0);
    });

    /* Camera-only and mic-only imports are supported, but abort cleanly if the file has neither. */
    const hasAnyCamera = !!cam1 || otherCameras.length > 0;
    const hasAnyMic = microphones.length > 0;
    if (!hasAnyCamera && !hasAnyMic) {
        alert(`Unable to import '${fileName || 'file'}'. xConfiguration file has no cameras or microphones to place.`);
        return;
    }

    /* If only one device class is present, queue a notice (shown after load) that the room is incomplete per Cisco guidelines. */
    let missingDeviceMessage = null;
    if (hasAnyCamera && !hasAnyMic) {
        missingDeviceMessage = 'Calibrated microphone missing';
    } else if (!hasAnyCamera && hasAnyMic) {
        missingDeviceMessage = 'Cinematic meeting camera missing';
    }

    /* xConfig coordinate-model constants. No X offset: xConfig X is already measured from the Quad Cam lens center (an earlier 0.07 m correction was removed). */
    const Z_OFFSET_M = 0.05; /* xConfig Z origin is 5 cm forward of the Quad Camera lens center */
    const QUAD_Y_OFFSET_M = 0.05; /* xConfig Y for Quad Cam reports base + ~5cm; subtract to get the actual mount elevation */
    const PTZ_Y_OFFSET_M = 0.15; /* xConfig Y for Room Vision PTZ reports its mount point ~15cm above the lens; subtract to get the actual lens elevation */
    const ROOM_BUFFER_M = 0.15; /* min distance kept between any device edge and the room walls */

    /* Flat "to-place" list so the room-size pass sees every device. relX/relY are METERS from the xConfig origin (Quad Cam lens center, or implicit (0,0)); relX right, relY (= xConfig Z) away from the camera. */
    const placements: XConfigPlacement[] = [];

    /* Quad Camera at relative (0,0); elevation = xConfig Y minus the 5cm offset. Imported as roomKitEqQuadCam (full codec/camera combo, shares quadCam dims). Skipped when Camera 1 is missing or handled as a PTZ. */
    if (cam1) {
        placements.push({
            kind: 'quadCam',
            deviceId: 'roomKitEqQuadCam',
            relX: 0,
            relY: 0,
            elevationM: (cam1.y / 1000) - QUAD_Y_OFFSET_M,
            rotationDeg: -(cam1.ry / 10), /* xConfig RY is right-handed CCW; VRC rotation is CW from north → negate */
            label: 'Camera 1',
        });
    }

    otherCameras.forEach(cam => {
        placements.push({
            kind: 'ptzVision2',
            deviceId: 'ptzVision2',
            relX: cam.x / 1000,
            relY: (cam.z / 1000) - Z_OFFSET_M,
            elevationM: (cam.y / 1000) - PTZ_Y_OFFSET_M,
            rotationDeg: -(cam.ry / 10),
            label: `Camera ${cam.n}`,
        });
    });

    microphones.forEach(mic => {
        const elevationM = mic.y / 1000;
        /* >= 1.6 m → ceilingMicPro per spec; < 1.6 m → tableMicPro. */
        const deviceId = elevationM >= 1.6 ? 'ceilingMicPro' : 'tableMicPro';
        const idStr = (mic.id || '').trim();
        /* Always "Microphone N ID: <id>" so data_labelField is consistent across both mic types and both xConfig source variants, and matches the export MIC_LABEL_RE for round-trip. */
        const label = idStr
            ? `Microphone ${mic.n} ID: ${idStr}`
            : `Microphone ${mic.n}`;
        placements.push({
            kind: 'mic',
            deviceId: deviceId,
            relX: mic.x / 1000,
            relY: (mic.z / 1000) - Z_OFFSET_M,
            elevationM: elevationM,
            rotationDeg: -(mic.ry / 10),
            label: label,
        });
    });

    /* Room size = bounding box of all devices + ROOM_BUFFER_M cushion to each wall (no device is special now that origin is tracked by the XYZ columns).
     * 1. min/max EDGE per axis (relCoord ± halfDim). 2. bbox = (max−min) + 2×buffer. 3. clamp to MIN_ROOM_W_L_M (3m) / MIN_ROOM_HEIGHT_M (2m).
     * 4. center bbox in the clamped room (slack splits evenly); vrcOriginX/Y = VRC coords of xConfig (0,0). Rotation ignored for half-extents (a few cm worst case). */
    const DEFAULT_DEVICE_HEIGHT_M = 0.05; /* 50 mm fallback per spec */
    const MIN_ROOM_W_L_M = 3;             /* minimum width / length */
    const MIN_ROOM_HEIGHT_M = 2;          /* minimum ceiling height */

    let minXEdge = Infinity;
    let maxXEdge = -Infinity;
    let minYEdge = Infinity;
    let maxYEdge = -Infinity;
    let roomHeight = 0;

    placements.forEach(p => {
        const dev = allDeviceTypes[p.deviceId];
        if (!dev) return;
        const halfWidthM = (dev.width || 0) / 1000 / 2;
        const halfDepthM = (dev.depth || 0) / 1000 / 2;
        const deviceHeightM = (typeof dev.height === 'number' && dev.height > 0)
            ? dev.height / 1000
            : DEFAULT_DEVICE_HEIGHT_M;

        const lEdge = p.relX - halfWidthM;
        const rEdge = p.relX + halfWidthM;
        const tEdge = p.relY - halfDepthM;
        const bEdge = p.relY + halfDepthM;
        if (lEdge < minXEdge) minXEdge = lEdge;
        if (rEdge > maxXEdge) maxXEdge = rEdge;
        if (tEdge < minYEdge) minYEdge = tEdge;
        if (bEdge > maxYEdge) maxYEdge = bEdge;

        const heightNeeded = (p.elevationM || 0) + deviceHeightM;
        if (heightNeeded > roomHeight) roomHeight = heightNeeded;
    });

    /* If every placement was an unknown device (lookup miss) the bbox is empty; fall back to a zero bbox so vrcOrigin stays finite. */
    if (!isFinite(minXEdge)) { minXEdge = 0; maxXEdge = 0; }
    if (!isFinite(minYEdge)) { minYEdge = 0; maxYEdge = 0; }

    const bboxWidthM = (maxXEdge - minXEdge) + 2 * ROOM_BUFFER_M;
    const bboxLengthM = (maxYEdge - minYEdge) + 2 * ROOM_BUFFER_M;
    let roomWidth = Math.max(MIN_ROOM_W_L_M, bboxWidthM);
    let roomLength = Math.max(MIN_ROOM_W_L_M, bboxLengthM);
    if (roomHeight < MIN_ROOM_HEIGHT_M) roomHeight = MIN_ROOM_HEIGHT_M;

    /* Round up to 2dp for tidy UI numbers; the slack flows into vrcOrigin so items stay centered. */
    roomWidth = Math.ceil(roomWidth * 100) / 100;
    roomLength = Math.ceil(roomLength * 100) / 100;
    roomHeight = Math.ceil(roomHeight * 100) / 100;

    /* vrcOriginX/Y = VRC coords of xConfig (0,0); items placed at (origin + rel), tracking columns anchor here.
     * vrcOriginX = ROOM_BUFFER_M + slackX/2 − minXEdge (same for Y): slack splits evenly so the bbox centers. */
    const extraSlackX = roomWidth - bboxWidthM;
    const extraSlackY = roomLength - bboxLengthM;
    const vrcOriginX = ROOM_BUFFER_M + extraSlackX / 2 - minXEdge;
    const vrcOriginY = ROOM_BUFFER_M + extraSlackY / 2 - minYEdge;

    /* Same shape as importWorkspaceDesignerFile(): reset, build roomObj2 in meters, swap in via setTimeout so DOM/Konva is ready before drawRoom(). */

    resetRoomObj();
    convertMetersFeet(true, 'meters');

    const roomObj2 = structuredClone(roomObj) as XConfigRoom;
    roomObj2.unit = 'meters';
    roomObj2.name = (fileName || '').replace(/\.txt$/i, '') || 'xConfiguration Import';
    roomObj2.room = {
        roomWidth: roomWidth,
        roomLength: roomLength,
        roomHeight: roomHeight,
        tableWidth: 4,
        tableLength: 10,
        distDisplayToTable: 5,
        frntWallToTv: 0.5,
        tvDiag: 65,
        drpTvNum: 1,
    };
    /* xConfig imports: default walls removed (no room geometry in the file), standard theme, all coverage overlays off (grid stays on) so device positions read cleanly. */
    roomObj2.workspace.addCeiling = false;
    roomObj2.workspace.removeDefaultWalls = true;
    roomObj2.workspace.theme = 'standard';

    roomObj2.overlaysVisible = {
        cameraCoverage: false,
        displayDistanceCoverage: false,
        microphoneCoverage: false,
        gridLines: true,
        speakerCoverage: false,
        overlayLabels: false,
    };

    /* Convert each placement to a roomObj item. Non-table groups store the rotation-aware CENTER in x/y (per canvasToJson/insertShapeItem); we don't import tables/walls here. */
    placements.forEach(p => {
        const dev = allDeviceTypes[p.deviceId];
        if (!dev) {
            console.warn('xConfig import: unknown device type', p.deviceId);
            return;
        }

        const centerX = vrcOriginX + p.relX;
        const centerY = vrcOriginY + p.relY;

        const item: PlacedItemRecord = {
            id: crypto.randomUUID(),
            data_deviceid: p.deviceId,
            name: dev.name,
            x: Math.round(centerX * 1000) / 1000,
            y: Math.round(centerY * 1000) / 1000,
            rotation: Math.round(p.rotationDeg * 10) / 10,
            data_labelField: p.label,
        };
        if (p.elevationM && p.elevationM !== 0) {
            item.data_zPosition = Math.round(p.elevationM * 100) / 100;
        }
        /* Default tableMicPro and ptzVision2 to "Carbon Black" (almost always the dark variant in real deployments). {value,index} matches the dropdown handler and the workspace exporter. */
        if (p.deviceId === 'tableMicPro' || p.deviceId === 'ptzVision2') {
            item.data_color = { value: 'dark', index: 1 };
        }

        if (!Array.isArray(roomObj2.items)) roomObj2.items = [];
        roomObj2.items.push(item);
    });

    /* xConfig XYZ tracking columns. The xConfig origin (X=0, Z=0) lands at VRC (vrcOriginX, vrcOriginY). Drop two thin
     * columnRect planes marking the X=0 (blue, along depth) and Z=0 (red, across width) axes; the exporter reads their
     * coords by id prefix instead of Camera 1, so cameras can move without shifting peripherals. They sit wherever
     * xConfig (0,0) falls (not necessarily centered), on a pre-locked "xConfig XYZ" layer to stay round-trippable. */
    const X_CONFIG_LAYER_NAME = 'xConfig XYZ';
    const X_CONFIG_COL_WIDTH_M = 0.01;
    const xConfigLayerId = crypto.randomUUID();
    /* _urlNum mirrors nextLayerUrlNumber() but reads roomObj2.layers (roomObj isn't swapped in yet). Custom layers start at 20 — see CLAUDE.md. */
    const usedUrlNums = new Set(
        roomObj2.layers
            .filter(l => l.layerid !== '0' && l.layerid !== '1' && typeof l._urlNum === 'number')
            .map(l => l._urlNum)
    );
    let xConfigUrlNum = 20;
    while (usedUrlNums.has(xConfigUrlNum)) xConfigUrlNum++;
    roomObj2.layers.push({
        name: X_CONFIG_LAYER_NAME,
        visible: true,
        locked: true,
        layerid: xConfigLayerId,
        _urlNum: xConfigUrlNum,
    });

    if (!Array.isArray(roomObj2.items)) roomObj2.items = [];

    /* Blue column: xConfig X=0 axis. Vertical sliver at VRC x=vrcOriginX, rotation 0, spanning room depth. Exporter reads column.x for the X origin. */
    roomObj2.items.push({
        id: `xConfig-x-0-${crypto.randomUUID()}`,
        data_deviceid: 'columnRect',
        name: 'Column',
        x: Math.round(vrcOriginX * 1000) / 1000,
        y: 0,
        rotation: 0,
        width: X_CONFIG_COL_WIDTH_M,
        height: roomLength,
        data_zPosition: 0,
        data_labelField: '{"color":"blue", "opacity":0.03}',
        data_layerId: xConfigLayerId,
    });

    /* Red column: xConfig Z=0 axis. Anchored at (0, vrcOriginY), rotation -90° so it sweeps right into a horizontal sliver at VRC y=vrcOriginY spanning room width. Exporter reads column.y for the Z origin. */
    roomObj2.items.push({
        id: `xConfig-z-0-${crypto.randomUUID()}`,
        data_deviceid: 'columnRect',
        name: 'Column',
        x: 0,
        y: Math.round(vrcOriginY * 1000) / 1000,
        rotation: -90,
        width: X_CONFIG_COL_WIDTH_M,
        height: roomWidth,
        data_zPosition: 0,
        data_labelField: '{"color":"red", "opacity":0.03}',
        data_layerId: xConfigLayerId,
    });

    /* xConfig Arrows layer: one arrow pathShape per camera/mic, at the device center, sharing its rotation so the tip points where the
     * device "looks". Cameras red, mics blue. Two symmetric ~0.42×0.82 m variants: default tip-at-+Y (cameras + ceilingMicPro, matching
     * the device front at rotation 0) and a mirrored tip-at-−Y for tableMicPro (whose RY references the cable side). Layer locked by
     * default as a read-only orientation guide. */
    const X_CONFIG_ARROW_LAYER_NAME = 'xConfig Arrows';
    const X_CONFIG_ARROW_PATH_DEFAULT = 'M 0 0.41 L -0.21 0.21 L -0.06 0.21 L -0.06 -0.41 L 0.06 -0.41 L 0.06 0.21 L 0.21 0.21 z';
    const X_CONFIG_ARROW_PATH_TABLE_MIC = 'M0-0.41 L0.21-0.21 L0.06-0.21 L0.06 0.41 L-0.06 0.41 L-0.06-0.21 L-0.21-0.21 z';
    /* Thin 1cm card so the arrow is a near-flat plane in the WD 3D preview, not a full-height extrusion. */
    const X_CONFIG_ARROW_VHEIGHT_M = 0.01;
    /* ceilingMicPro arrows sit 5cm below the mic so the mic body stays topmost-clickable; cameras match elevation exactly (tall enough to avoid z-fighting). Meters; subtracted from elevationM below. */
    const MIC_ARROW_Z_OFFSET_M = 0.05;
    const xConfigArrowsLayerId = crypto.randomUUID();
    /* Reserve the next 20+ slot after the XYZ layer's. */
    usedUrlNums.add(xConfigUrlNum);
    let xConfigArrowsUrlNum = 20;
    while (usedUrlNums.has(xConfigArrowsUrlNum)) xConfigArrowsUrlNum++;
    roomObj2.layers.push({
        name: X_CONFIG_ARROW_LAYER_NAME,
        visible: true,
        locked: true,
        layerid: xConfigArrowsLayerId,
        _urlNum: xConfigArrowsUrlNum,
    });

    placements.forEach(p => {
        /* Cameras red (#FA5F55), mics royal blue (#4169E1). No opacity key — full opacity so arrows stay visible on any background. */
        const isMic = p.kind === 'mic';
        const arrowColor = isMic ? '#4169E1' : '#FA5F55';
        /* Only tableMicPro uses the mirrored (tip-at-−Y) path; cameras + ceilingMicPro share the default. */
        const arrowPath = (p.deviceId === 'tableMicPro')
            ? X_CONFIG_ARROW_PATH_TABLE_MIC
            : X_CONFIG_ARROW_PATH_DEFAULT;
        /* Elevation: cameras + tableMicPro match the device; ceilingMicPro sits 5cm below. Clamped to 0 and rounded to cm. */
        const baseElevM = p.elevationM || 0;
        const arrowElevM = (p.deviceId === 'ceilingMicPro')
            ? Math.max(0, baseElevM - MIC_ARROW_Z_OFFSET_M)
            : baseElevM;
        roomObj2.items.push({
            id: crypto.randomUUID(),
            data_deviceid: 'pathShape',
            name: 'Custom Path Shape',
            x: Math.round((vrcOriginX + p.relX) * 1000) / 1000,
            y: Math.round((vrcOriginY + p.relY) * 1000) / 1000,
            rotation: Math.round(p.rotationDeg * 10) / 10,
            data_zPosition: Math.round(arrowElevM * 100) / 100,
            data_vHeight: X_CONFIG_ARROW_VHEIGHT_M,
            data_labelField: `{"path":"${arrowPath}", "color":"${arrowColor}"}`,
            data_layerId: xConfigArrowsLayerId,
        });
    });

    zoomInOut('reset');
    requiredXConfigElement('dialogLoadingTemplate', HTMLDialogElement).showModal();
    requiredXConfigElement('defaultOpenTab', HTMLButtonElement).click();
    requiredXConfigElement('subTabRoomSetup', HTMLButtonElement).click();
    setTimeout(() => { closeAllDialogModals(); }, 3000);

    setTimeout(() => {
        const importedRoom = structuredClone(roomObj2);
        roomObj = importedRoom;
        importedRoom.trNodes = [];
        isBackgroundImageFloorFileLoad = false;

        const removeDefaultWalls = importedRoom.workspace.removeDefaultWalls === true;
        requiredXConfigElement('removeDefaultWallsCheckBox', HTMLInputElement).checked = removeDefaultWalls;
        requiredXConfigElement('removeDefaultWallsCheckBox2', HTMLInputElement).checked = removeDefaultWalls;
        requiredXConfigElement('removeDefaultWallsCheckBox3', HTMLInputElement).checked = removeDefaultWalls;
        requiredXConfigElement('addCeilingCheckBox', HTMLInputElement).checked = importedRoom.workspace.addCeiling === true;

        const roomItems = VRC.state.roomItems;
        if (!roomItems) throw new Error('Room item helpers are not initialized.');
        roomItems.dedupe(importedRoom);
        drawRoom(true, false, false);

        setTimeout(() => {
            zoomInOut('reset');
            drawRoom();
            canvasToJson();
            setTimeout(() => {
                createShareableLink();
                zoomInOut('reset');
            }, 500);
        }, 500);
    }, 1500);

    /* Post-import success dialog: import counts (singular/plural aware), a coordinate-system/round-trip heads-up, and a pointer to the
     * auto-created "xConfig XYZ" layer. Any missing-device warning is prepended to the same body (avoids stacked modals). The 3200ms
     * delay sits 200ms past the closeAllDialogModals() timeout so it lands after the loading modal dismisses. */
    const importedCameraCount = (cam1 ? 1 : 0) + otherCameras.length;
    const importedMicCount = microphones.length;
    const camLabel = importedCameraCount === 1 ? 'camera' : 'cameras';
    const micLabel = importedMicCount === 1 ? 'microphone' : 'microphones';
    const isMacUserAgent = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
    const exportShortcut = isMacUserAgent ? 'Cmd+Shift+E' : 'Ctrl+Shift+E';

    let importDialogBody = '';
    if (missingDeviceMessage) {
        importDialogBody += `<p style="color: var(--mds-color-theme-text-warning-normal); margin-top: 0;"><b>${missingDeviceMessage}.</b></p>`;
    }
    importDialogBody += `
        <p>xConfiguration import complete. <b>${importedMicCount} ${micLabel}</b> and <b>${importedCameraCount} ${camLabel}</b> imported.</p>
        <ul>
            <li>Room size and camera & microphone types are not stored in the xConfiguration file and are guessed on import. You may need to change a camera or microphone type to match the actual hardware.</li>
            <li>The Video Room Calculator uses a different X, Y, Z coordinate system and origin than xConfiguration. All values shown in the VRC are in VRC coordinates.</li>
            <li>To export the room back to xConfiguration format, press <kbd>${exportShortcut}</kbd>, this transforms the X, Y, Z values back to the xConfiguration coordinate system.</li>
            <li>The xConfiguration X = 0 and Z = 0 reference planes have been added to the <b>xConfig XYZ</b> layer (locked and visible by default).</li>
        </ul>
    `;

    setTimeout(() => {
        closeAllDialogModals();
        alertDialog('xConfiguration Import', importDialogBody);
    }, 3200);

    requiredXConfigElement('fileUpload', HTMLInputElement).value = '';
}

/* Export the room as a Cisco xConfiguration .txt file (inverse of importXConfigFile, bound to Ctrl/Cmd+Shift+E). Only cameras + mics are emitted; labels must match "Camera <#>" / "Microphone <#> ID: <id>". Missing Quad Cam anchors origin at (roomWidth/2, 0.10m). See notes/XCONFIG.md. */
function exportXConfigFile(): void {
    /* Sync canvasToJson() so x/y reflect the latest drag state and are normalised to the rotation-aware center for the relative math below. */
    canvasToJson();

    /* PERF: bucket once for the three parentGroups read here (videoDevices / microphones / tables). */
    const roomItems = VRC.state.roomItems;
    if (!roomItems) throw new Error('Room item helpers are not initialized.');
    const xConfigBuckets = roomItems.bucketItemsByParentGroup(roomObj, allDeviceTypes);
    const videoDevices = xConfigBuckets.videoDevices || [];
    const microphones = xConfigBuckets.microphones || [];

    /* Either quadCam or roomKitEqQuadCam counts as Camera 1 (importer makes the latter, old saves may have the former; same dims). */
    const QUAD_DEVICE_IDS = new Set(['quadCam', 'roomKitEqQuadCam']);
    const isQuadDevice = (it: PlacedItemRecord): boolean => typeof it.data_deviceid === 'string' && QUAD_DEVICE_IDS.has(it.data_deviceid);

    /* The Quad Cam (if present) anchors the xConfig frame; else fall back to the room X-center / 0.10m offset (mirrors the importer for a no-Quad-Cam round-trip). */
    const quadCamItem = videoDevices.find(isQuadDevice) || null;
    const allQuadCams = videoDevices.filter(isQuadDevice);
    if (allQuadCams.length > 1) {
        console.warn('xConfig export: multiple Quad Cameras found; using the first as Camera 1.');
    }

    /* Convert current units to METERS (xConfig output is always mm, so start from meters). */
    const unitToM = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
    const toM = (v: unknown): number => xConfigMeters(v, unitToM);

    /* Importer offsets in reverse. No X offset (xConfig X is the raw offset from the Quad Cam lens center; mirrors the importer). */
    const Z_OFFSET_M = 0.05; /* xConfig Z = (relY + 0.05) * 1000 mm  (peripherals only) */
    const QUAD_Y_OFFSET_M = 0.05; /* Quad Cam: xConfig Y = (elevationM + 0.05) * 1000 mm */
    const PTZ_Y_OFFSET_M = 0.15; /* Room Vision PTZ: xConfig Y = (elevationM + 0.15) * 1000 mm */
    const QUAD_VRC_Y_M = 0.10;  /* legacy implicit origin Y when no Quad Cam and no XYZ tracking columns exist (last-resort fallback only) */

    /* Reference-frame origin in VRC meters (relX = device.x − originXM, etc.). Priority: (1) the "xConfig XYZ" tracking columns from
     * importXConfigFile() — lets Camera 1 move without shifting peripherals; (2) Camera 1 (Quad Cam) position — legacy non-imported
     * rooms; (3) implicit (roomWidth/2, 0.10m) — last resort with no Camera 1 and no columns. Column id match is case-insensitive
     * so old lowercase `xconfig-x-…` saves round-trip. */
    const tables = xConfigBuckets.tables || [];
    const isXConfigCol = (it: PlacedItemRecord, axis: 'x' | 'z'): boolean => (
        it
        && it.data_deviceid === 'columnRect'
        && typeof it.id === 'string'
        && new RegExp('^xConfig-' + axis + '-', 'i').test(it.id)
    );
    const xConfigXCol = tables.find(it => isXConfigCol(it, 'x'));
    const xConfigZCol = tables.find(it => isXConfigCol(it, 'z'));
    const usingXConfigColumns = !!(xConfigXCol && xConfigZCol);

    let originXM: number;
    let originYM: number;
    if (usingXConfigColumns) {
        originXM = toM(xConfigXCol.x);
        originYM = toM(xConfigZCol.y);
    } else if (quadCamItem) {
        originXM = toM(quadCamItem.x);
        originYM = toM(quadCamItem.y);
    } else {
        const roomWidthM = toM(roomObj.room && roomObj.room.roomWidth);
        originXM = roomWidthM / 2;
        originYM = QUAD_VRC_Y_M;
    }

    /* Strict label-format checkers — non-matching items are skipped. Quad Cam accepts "Camera <#>" (any #) since Cisco emits it as Camera 1. */
    const CAMERA_LABEL_RE = /^Camera\s+(\d+)\s*$/i;
    const MIC_LABEL_RE = /^Microphone\s+(\d+)\s+ID:\s*(\S.*?)\s*$/i;

    /* Assign the next free number from `startAt`, filling gaps when label numbers collide. */
    function nextFreeNumber(used: Set<number>, startAt: number): number {
        let n = startAt;
        while (used.has(n)) n++;
        used.add(n);
        return n;
    }

    /* Counters for the post-export summary dialog. */
    let skippedCameras = 0;
    let skippedMics = 0;

    /* --- Build camera entries ------------------------------------------- */
    const cameraEntries: XConfigExportCamera[] = [];
    const usedCamNumbers = new Set<number>();

    /* Quad Camera takes the Camera 1 slot, but only emitted if its label matches "Camera <#>" (its position still anchors the origin in
     * legacy mode even when malformed). Without columns Camera 1 IS the origin (x=z=0); with columns it's just another camera. It never
     * adds Z_OFFSET_M (it's the lens itself), preserving the "Quad Cam at columns ⇒ z=0" round-trip. */
    if (quadCamItem) {
        const quadLabel = xConfigLabel(quadCamItem.data_labelField).trim();
        if (CAMERA_LABEL_RE.test(quadLabel)) {
            const quadDeviceId = quadCamItem.data_deviceid || 'quadCam';
            const quadDevType = allDeviceTypes[quadDeviceId] || allDeviceTypes.quadCam;
            const quadElevationM = (typeof quadCamItem.data_zPosition === 'number')
                ? toM(quadCamItem.data_zPosition)
                : (quadDevType?.defaultVert || 1500) / 1000;
            const quadRotationDeg = typeof quadCamItem.rotation === 'number' ? quadCamItem.rotation : 0;
            const quadRelX = usingXConfigColumns ? (toM(quadCamItem.x) - originXM) : 0;
            const quadRelY = usingXConfigColumns ? (toM(quadCamItem.y) - originYM) : 0;
            cameraEntries.push({
                n: 1,
                rx: 0,                                       /* not tracked in VRC */
                ry: Math.round(-quadRotationDeg * 10),       /* VRC deg → xConfig deci-deg, sign flipped */
                rz: 0,                                       /* not tracked in VRC */
                x: Math.round(quadRelX * 1000),
                y: Math.round((quadElevationM + QUAD_Y_OFFSET_M) * 1000),
                z: Math.round(quadRelY * 1000),
            });
            usedCamNumbers.add(1);
        } else {
            skippedCameras++;
        }
    }

    const ptzCams = videoDevices.filter(it => it && it.data_deviceid === 'ptzVision2');

    /* Two passes: honour explicit valid-label numbers first, then fill gaps. Malformed labels are dropped + counted as skipped. */
    const ptzNumberFromLabel = ptzCams.map(it => {
        const label = xConfigLabel(it.data_labelField).trim();
        const m = CAMERA_LABEL_RE.exec(label);
        if (!m) return 'invalid';                 /* sentinel for the second pass */
        const n = parseInt(m[1], 10);
        /* Camera 1 is reserved for the Quad Cam; a PTZ claiming it is bumped to the next free number. */
        if (n >= 2 && !usedCamNumbers.has(n)) {
            usedCamNumbers.add(n);
            return n;
        }
        return null;                              /* valid label but number taken / reserved */
    });

    ptzCams.forEach((cam, idx) => {
        const claimed = ptzNumberFromLabel[idx];
        if (claimed === 'invalid') {
            skippedCameras++;
            return;
        }
        const n = typeof claimed === 'number' ? claimed : nextFreeNumber(usedCamNumbers, 2);

        const camCenterXM = toM(cam.x);
        const camCenterYM = toM(cam.y);
        const camElevationM = (typeof cam.data_zPosition === 'number')
            ? toM(cam.data_zPosition)
            : ((allDeviceTypes.ptzVision2 && allDeviceTypes.ptzVision2.defaultVert) || 1900) / 1000;
        const camRotationDeg = typeof cam.rotation === 'number' ? cam.rotation : 0;

        const relX = camCenterXM - originXM;
        const relY = camCenterYM - originYM;

        cameraEntries.push({
            n: n,
            rx: 0,
            ry: Math.round(-camRotationDeg * 10),
            rz: 0,
            x: Math.round(relX * 1000),
            y: Math.round((camElevationM + PTZ_Y_OFFSET_M) * 1000),
            z: Math.round((relY + Z_OFFSET_M) * 1000),
        });
    });
    cameraEntries.sort((a, b) => a.n - b.n);

    /* --- Build microphone entries --------------------------------------- */
    const micEntries: XConfigExportMicrophone[] = [];
    const usedMicNumbers = new Set<number>();
    const proMics = microphones.filter(it => it && (it.data_deviceid === 'ceilingMicPro' || it.data_deviceid === 'tableMicPro'));

    /* Same two-pass strategy as cameras. Mics MUST have a non-empty ID in the label (legacy "Microphone N <stream>" no longer matches — no literal "ID:"). */
    const micParsedLabels: Array<XConfigParsedLabel | null> = proMics.map(it => {
        const label = xConfigLabel(it.data_labelField).trim();
        const m = MIC_LABEL_RE.exec(label);
        if (!m) return null;                      /* malformed / no "ID:" prefix */
        return { n: parseInt(m[1], 10), id: m[2] } satisfies XConfigParsedLabel;
    });
    /* First pass: claim explicit numbers that aren't yet taken. */
    micParsedLabels.forEach(parsed => {
        if (parsed && !usedMicNumbers.has(parsed.n) && parsed.n >= 1) {
            usedMicNumbers.add(parsed.n);
            parsed.claimed = parsed.n;
        }
    });

    proMics.forEach((mic, idx) => {
        const parsed = micParsedLabels[idx];
        if (!parsed) {
            skippedMics++;
            return;
        }
        const n = (parsed.claimed != null) ? parsed.claimed : nextFreeNumber(usedMicNumbers, 1);

        const micCenterXM = toM(mic.x);
        const micCenterYM = toM(mic.y);
        const micDeviceId = mic.data_deviceid || '';
        const micElevationM = (typeof mic.data_zPosition === 'number')
            ? toM(mic.data_zPosition)
            : ((allDeviceTypes[micDeviceId] && allDeviceTypes[micDeviceId].defaultVert) || 0) / 1000;
        const micRotationDeg = typeof mic.rotation === 'number' ? mic.rotation : 0;

        const relX = micCenterXM - originXM;
        const relY = micCenterYM - originYM;

        micEntries.push({
            n: n,
            id: parsed.id,
            ry: Math.round(-micRotationDeg * 10),
            x: Math.round(relX * 1000),
            y: Math.round(micElevationM * 1000),
            z: Math.round((relY + Z_OFFSET_M) * 1000),
        });
    });
    micEntries.sort((a, b) => a.n - b.n);

    /* If nothing valid survived the label check, abort with a dialog instead of an empty file. */
    if (cameraEntries.length === 0 && micEntries.length === 0) {
        const labelHint = labelFormatExplainer();
        alertDialog(
            'xConfiguration Export',
            `No cameras or microphones could be exported. ${labelHint}`
        );
        return;
    }

    /* --- Format the file text ------------------------------------------- */
    const lines: string[] = [];
    cameraEntries.forEach(cam => {
        const prefix = `xConfiguration Cameras Camera ${cam.n} Placement`;
        lines.push(`${prefix} RX: ${cam.rx}`);
        lines.push(`${prefix} RY: ${cam.ry}`);
        lines.push(`${prefix} RZ: ${cam.rz}`);
        lines.push(`${prefix} X: ${cam.x}`);
        lines.push(`${prefix} Y: ${cam.y}`);
        lines.push(`${prefix} Z: ${cam.z}`);
        lines.push(''); /* blank line between blocks */
    });
    micEntries.forEach(mic => {
        const base = `xConfiguration Audio Peripherals Microphone ${mic.n}`;
        lines.push(`${base} ID: "${mic.id}"`);
        lines.push(`${base} Placement RY: ${mic.ry}`);
        lines.push(`${base} Placement X: ${mic.x}`);
        lines.push(`${base} Placement Y: ${mic.y}`);
        lines.push(`${base} Placement Z: ${mic.z}`);
        lines.push('');
    });

    /* Trim a single trailing blank line to keep the file tidy. */
    while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
    const content = lines.join('\n') + '\n';

    /* --- Trigger download ----------------------------------------------- */
    const tzoffset = (new Date()).getTimezoneOffset() * 60000;
    const localISOTime = (new Date(Date.now() - tzoffset)).toISOString().slice(0, -1).replace(/:/g, '');
    let downloadName = (roomObj.name && roomObj.name.trim()) || 'xConfiguration';
    downloadName = downloadName.replace(/[/\\?%*:|"<>]/g, '-');
    downloadName = `${downloadName}_${localISOTime}.xconfig.txt`;

    downloadWithFallback(content, downloadName, 'text/plain');

    /* --- Surface a summary dialog --------------------------------------- */
    const camCount = cameraEntries.length;
    const micCount = micEntries.length;
    const exportedSummary = describeCounts(camCount, micCount);
    let summaryHtml = `An xConfiguration file was successfully exported with ${exportedSummary}.`;

    if (skippedCameras > 0 || skippedMics > 0) {
        const skippedSummary = describeCounts(skippedCameras, skippedMics);
        const totalSkipped = skippedCameras + skippedMics;
        const wasOrWere = totalSkipped === 1 ? 'was' : 'were';
        summaryHtml += `<br><br>${capitalize(skippedSummary)} ${wasOrWere} not exported because the name label did not match the required format. ${labelFormatExplainer()}`;
    }

    /* Cisco rooms ship cameras AND mics together; warn if the export has one class but not the other. */
    if (camCount > 0 && micCount === 0) {
        summaryHtml += '<br><br>⚠️ Microphone missing — a Cisco room should include at least one microphone alongside the camera(s).';
    } else if (micCount > 0 && camCount === 0) {
        summaryHtml += '<br><br>⚠️ Camera missing — a Cisco room should include at least one camera alongside the microphone(s).';
    }

    alertDialog('xConfiguration Export', summaryHtml);

    /* ---- helpers (declared after use; hoisted) ------------------------- */

    function describeCounts(c: number, m: number): string {
        const camStr = `${c} ${c === 1 ? 'camera' : 'cameras'}`;
        const micStr = `${m} ${m === 1 ? 'microphone' : 'microphones'}`;
        if (c > 0 && m > 0) return `${camStr} and ${micStr}`;
        if (c > 0) return camStr;
        if (m > 0) return micStr;
        return '0 cameras and 0 microphones';
    }

    function capitalize(s: string): string {
        return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    }

    function labelFormatExplainer() {
        return 'Cameras must be labelled <code>Camera &lt;#&gt;</code> (e.g. <code>Camera 7</code>) and microphones must be labelled <code>Microphone &lt;#&gt; ID: &lt;id&gt;</code> (e.g. <code>Microphone 2 ID: 50:00:e0:32:ec:cd</code>).';
    }
}
