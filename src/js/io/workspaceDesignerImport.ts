interface WorkspaceDesignerImportContext {
    catalogs: {
        deviceTypes: Record<string, CatalogDefinition>;
        workspaceKey: Record<string, WorkspaceDesignerKeyDefinition>;
        certifiedDisplays: CertifiedDisplayDefinition[];
    };
    geometry: {
        isCeilingHungItem(deviceId: string): boolean;
        round(value: number): number;
        normalizeDegree(value: number): number;
        findUpperLeftXY(item: GeometryPoint & { width: number; height: number; rotation: number }): GeometryPoint;
        findNewTransformationCoordinate(item: GeometryPoint & { rotation: number }, offsetX: number, offsetY: number): GeometryPoint;
    };
    display: { height21_9: number; height: number; diagonalInches: number };
    color: { normalizeToHex(value: unknown): string | null };
    room: { roomHeight: LooseMeasurement; convertDefaultWallsOff: boolean };
    layers: {
        getDefaultLayers(): VrcLayerRecord[];
        ensureDefaultLayers(layers: VrcLayerRecord[]): void;
    };
    helpers: {
        areObjectsEqual(left: unknown, right: unknown): boolean;
        deletePossibleRoomKitEqxDisplays(room: RoomObject): void;
        ensureGroups(room: RoomObject): void;
        ensureCustomItems(room: RoomObject): void;
        ensureCustomItemBaseIds(room: RoomObject): void;
        isValidBackgroundImageDataUrl(value: unknown): value is string;
        sanitizeSvgDataUrl(value: string): string;
    };
}

interface WorkspaceDesignerIncomingObject extends Record<string, unknown> {
    id: string;
}

interface WorkspaceDesignerIncomingRoom {
    customObjects: WorkspaceDesignerIncomingObject[];
    title: unknown;
    roomId: unknown;
    meetingPlatform: unknown;
    roomShape?: Record<string, unknown>;
    vrcData?: Record<string, unknown>;
}

interface WorkspaceDesignerImportedRoom {
    roomObj: CanvasSyncRoomState;
    unknownObjects: WorkspaceDesignerIncomingObject[];
    warnings: string[];
    ui: { removeDefaultWalls: boolean; addCeiling: boolean };
    showDualRoomVisionNotice: boolean;
}

type WorkspaceDesignerItemImportResult = { item: WorkspaceDesignerImportedItem; removeDefaultWalls?: undefined }
    | { removeDefaultWalls: false; item?: undefined };

interface WorkspaceDesignerImportedItem extends PlacedItemRecord {
    data_deviceid: string;
    data_labelField?: string;
    data_groupId?: string;
    data_customItemId?: string;
    data_mount?: { index: number; value: string };
}

window.VRC = window.VRC || {};
window.VRC.io = window.VRC.io || {};

window.VRC.io.workspaceDesignerImport = (function () {
    function readRecord(value: unknown): Record<string, unknown> | undefined {
        return typeof value === 'object' && value !== null && !Array.isArray(value)
            ? value as Record<string, unknown> : undefined;
    }

    function readRecords(value: unknown): Record<string, unknown>[] {
        if (!Array.isArray(value)) return [];
        return value.map(readRecord).filter(record => record !== undefined);
    }

    function isIncomingObject(record: Record<string, unknown>): record is WorkspaceDesignerIncomingObject {
        return typeof record.id === 'string';
    }

    function isRoomSurfaceId(value: unknown): value is keyof CanvasSyncRoomState['roomSurfaces'] {
        return value === 'leftwall' || value === 'rightwall' || value === 'videowall' || value === 'backwall';
    }

    function readSurface(record: Record<string, unknown>): CanvasRoomSurfaceWall {
        const surface: CanvasRoomSurfaceWall = {};
        if (typeof record.type === 'string') surface.type = record.type;
        if (typeof record.acousticTreatment === 'boolean') surface.acousticTreatment = record.acousticTreatment;
        if (typeof record.door === 'string') surface.door = record.door;
        return surface;
    }

    function readRoom(value: unknown): WorkspaceDesignerIncomingRoom {
        const record = readRecord(value);
        if (!record || !Array.isArray(record.customObjects)) {
            throw new Error('Workspace Designer document is missing its custom objects list.');
        }
        return {
            customObjects: readRecords(record.customObjects).filter(isIncomingObject),
            title: record.title,
            roomId: record.roomId,
            meetingPlatform: record.meetingPlatform,
            roomShape: readRecord(record.roomShape),
            vrcData: readRecord(readRecord(record.data)?.vrc),
        };
    }

    function readVector(value: unknown): unknown[] {
        return Array.isArray(value) ? value : [];
    }

    function readTransform(item: WorkspaceDesignerIncomingObject, field: 'position' | 'rotation'): [number, number, number] {
        let value: unknown;
        if (field === 'position' && item.objectType === 'line') {
            value = readVector(item.points)[0];
        } else if (field in item) {
            value = item[field];
        } else {
            return [0, 0, 0];
        }

        const vector = readVector(value);
        const [x, y, z] = vector;
        if (vector.length === 3 && typeof x === 'number' && typeof y === 'number' && typeof z === 'number'
            && vector.every(Number.isFinite)) {
            return [x, y, z];
        }
        throw new Error(`Workspace Designer object "${item.id}" has an invalid ${field}. Expected three finite numbers.`);
    }

    function validateDocument(value: unknown): void {
        for (const item of readRoom(value).customObjects) {
            readTransform(item, 'position');
            readTransform(item, 'rotation');
        }
    }

    function assignRoomBackground(room: RoomObject, value: unknown): void {
        const record = readRecord(value);
        if (!record) return;
        room.backgroundImage = {
            ...record,
            x: readMeasurement(record.x),
            y: readMeasurement(record.y),
            width: readMeasurement(record.width),
            height: readMeasurement(record.height),
        };
    }

    function readMeasurement(value: unknown): LooseMeasurement {
        return typeof value === 'number' || typeof value === 'string' || value == null ? value : undefined;
    }

    function resolveImportedGroupIds(roomObj2: RoomObject, vrcData?: Record<string, unknown>) {
        if (!Array.isArray(roomObj2.items)) return;
        const vrcGroups = readRecords(vrcData?.groups);
        const vrcCustomItems = readRecords(vrcData?.customItems);
        const groupIds = new Set(vrcGroups.filter(g => g && g.groupid).map(g => g.groupid));
        const customItemIds = new Set(vrcCustomItems.filter(c => c && c.customitemid).map(c => c.customitemid));
        const byId = new Map<string, PlacedItemRecord>();
        roomObj2.items.forEach(it => {
            byId.set(it.id, it);
            if (!it.data_groupId || groupIds.has(it.data_groupId) || !customItemIds.has(it.data_groupId)) return;
            if (!it.data_customItemId) it.data_customItemId = it.data_groupId;
            delete it.data_groupId;
        });
        vrcCustomItems.forEach(c => {
            if (!c || !c.customitemid || !Array.isArray(c.customItemMembers)) return;
            c.customItemMembers.forEach(id => {
                const it = typeof id === 'string' ? byId.get(id) : undefined;
                if (it && !it.data_customItemId && typeof c.customitemid === 'string') it.data_customItemId = c.customitemid;
            });
        });
    }

    function groupsFromWorkspaceDesigner(roomObj2: RoomObject, ensureGroups: WorkspaceDesignerImportContext['helpers']['ensureGroups']) {
        if (!Array.isArray(roomObj2.items)) return;
        ensureGroups(roomObj2);
        const known = new Set((roomObj2.groups ?? []).map(g => g.groupid));
        const found = new Map<string, PlacedItemRecord[]>();
        roomObj2.items.forEach(it => {
            if (typeof it.data_groupId !== 'string' || !it.data_groupId || known.has(it.data_groupId)) return;
            if (!found.has(it.data_groupId)) found.set(it.data_groupId, []);
            found.get(it.data_groupId)!.push(it);
        });
        found.forEach((members, groupid) => {
            if (members.length < 2) {
                members.forEach(m => { delete m.data_groupId; });
                return;
            }
            const layerId = members[0].data_layerId || '0';
            members.forEach(m => {
                if (layerId === '0') delete m.data_layerId;
                else m.data_layerId = layerId;
            });
            (roomObj2.groups ??= []).push({
                groupid: groupid,
                name: '',
                data_layerId: layerId,
                x: 0, y: 0, width: 0, height: 0, rotation: 0, data_zPosition: 0,
                groupMembers: members.map(m => m.id),
            });
        });
    }

    function wdMeetingPlatformToSoftware(platform: unknown) {
        const p = String(platform || '').trim().toLowerCase();
        if (p === 'zoom' || p === 'bolt') return 'zoomRooms';
        if (p === 'webex' || p === 'mtr' || p === 'google') return p;
        return '';
    }

    function resolveImportLayerName(layerName: unknown, roomObj2: RoomObject, layerHelpers: WorkspaceDesignerImportContext['layers']) {
        if (!layerName || typeof layerName !== 'string') return '0';
        const trimmed = layerName.trim();
        if (!trimmed) return '0';
        const lower = trimmed.toLowerCase();

        if (lower === 'default') return '0';
        if (lower === 'ceiling') return '1';

        if (!roomObj2.layers) roomObj2.layers = layerHelpers.getDefaultLayers();
        layerHelpers.ensureDefaultLayers(roomObj2.layers);

        const existing = roomObj2.layers.find(l => l.name && l.name.toLowerCase() === lower);
        if (existing) return existing.layerid;

        const newLayer = { name: trimmed, visible: true, locked: false, layerid: crypto.randomUUID() };
        roomObj2.layers.push(newLayer);
        return newLayer.layerid;
    }

    /* Convert a single WD item into the identified VRC data_deviceid and add to roomObj2 (original workspaceObj available for checks). */
    function convertItem(wdItemIn: WorkspaceDesignerIncomingObject, data_deviceid: string, roomObj2: CanvasSyncRoomState, workspaceObj: WorkspaceDesignerIncomingRoom, context: WorkspaceDesignerImportContext): WorkspaceDesignerItemImportResult | undefined {
        let regexSecondary = /^secondary(_|-).*/i;

        if (regexSecondary.test(wdItemIn.id)) {
            console.info('Workspace Designer import, ignore secondary item:', data_deviceid, wdItemIn.id)
            return;
        }

        if (data_deviceid === 'ceilingMount' || data_deviceid === 'ceiling') {
            console.info('Workspace Designer import ignore ignore:', data_deviceid);
            return;
        }

        if (!(context.catalogs.deviceTypes[data_deviceid])) {
            console.info('Workspace Designer import issues with:', data_deviceid);
            return;
        }

        const position = readTransform(wdItemIn, 'position');
        const rotation = readTransform(wdItemIn, 'rotation');
        const wdItem: Record<string, unknown> = structuredClone(wdItemIn); /* make a structured clone of the wdItem, delete each object key as processed */
        let wdKey = context.catalogs.workspaceKey[data_deviceid];
        let deviceType = context.catalogs.deviceTypes[data_deviceid];
        let family = deviceType.family || 'default'; /* default, resizeItem (tables), wallBox */
        const item: WorkspaceDesignerImportedItem = { data_deviceid, id: wdItemIn.id.replace(/ /g, "_").replace(/#/g, "__") }; /* Konva.js and VRC don't like spaces in the ID, replace with _ */

        /* Strip the VRC-emitted `stageFloor~` prefix so the item keeps its original UUID (the exporter re-adds it), keeping round-trips stable. Legacy WD ids are untouched. */
        if (data_deviceid === 'stageFloor' && item.id.startsWith('stageFloor~')) {
            item.id = item.id.slice('stageFloor~'.length);
        }

        /* Same round-trip rule for the frontSpeaker box export (see context.catalogs.workspaceKey.frontSpeaker). */
        if (data_deviceid === 'frontSpeaker' && item.id.startsWith('frontSpeaker~')) {
            item.id = item.id.slice('frontSpeaker~'.length);
        }

        /* Same round-trip rule for every ceiling-hung export (see context.catalogs.workspaceKey.cylinderPole etc.). */
        if (context.geometry.isCeilingHungItem(data_deviceid) && item.id.startsWith(data_deviceid + '~')) {
            item.id = item.id.slice((data_deviceid + '~').length);
        }

        item.name = context.catalogs.deviceTypes[data_deviceid].name;
        item.data_deviceid = data_deviceid;

        /* Restore VRC layer from the optional WD "layer" attr (case-insensitive; new names create a layer). Default ('0') is implicit so data_layerId isn't set. Strip the key so it doesn't leak into data_labelField. */
        if ('layer' in wdItem) {
            const importedLayerId = resolveImportLayerName(wdItem.layer, roomObj2, context.layers);
            if (importedLayerId !== '0') item.data_layerId = importedLayerId;
            delete wdItem.layer;
        }

        /* "groupId" is the WD's own attribute, "group" the older VRC one. Either may name a Group or a CustomItem, so
         * resolveImportedGroupIds() sorts them out once data.vrc is read. Strip both so they don't leak into data_labelField. */
        const wdGroupRef = (typeof wdItem.groupId === 'string' && wdItem.groupId)
            || (typeof wdItem.group === 'string' && wdItem.group) || '';
        if (wdGroupRef) item.data_groupId = wdGroupRef;
        delete wdItem.groupId;
        delete wdItem.group;

        /* Older VRC exports also carried a separate "customItem" attr. */
        if ('customItem' in wdItem) {
            if (wdItem.customItem && typeof wdItem.customItem === 'string') {
                item.data_customItemId = wdItem.customItem;
            }
            delete wdItem.customItem;
        }

        /* wdText: capture wdItem.text into data_labelField up front so the unused-keys merger below doesn't double-stringify it as JSON. */
        if (data_deviceid === 'wdText' && typeof wdItem.text === 'string') {
            item.data_labelField = wdItem.text;
            delete wdItem.text;
        }

        /* a line has no position, only points. On import allow line to have a position */

        /* convert walls with no measurements but only scale to a columnRect. Why? Walls have set length of 0.10, Boxes do not.  */
        if (!('width' in wdItem) && data_deviceid.startsWith('wall')) {
            console.info('Workspace Designer import ERROR, wall with no width, be changed to a column', wdItem)
            data_deviceid = 'columnRect';
            deviceType = context.catalogs.deviceTypes[data_deviceid];
            item.name = context.catalogs.deviceTypes[data_deviceid].name;
            item.data_deviceid = data_deviceid;
        }

        /* if it is a shareCable item, remove the share settings */
        if (data_deviceid.startsWith('shareCable')) {
            delete wdItem.shareSettings;
        }

        /* add scale to items that need scale */
        if (data_deviceid === 'couch') {
            if (!wdItem.scale) {
                wdItem.scale = [1, 1, 1];
            }
        }

        /* desk */
        if (data_deviceid === 'tblSchoolDesk' && !wdItem.length) {
            wdItem.length = 0.59;
        }

        if (data_deviceid === 'tblBar') {
            if (!wdItem.length) wdItem.length = 0.5;
            if (!wdItem.width) wdItem.width = 2.5;
            if (!wdItem.height) wdItem.height = 1;
        }

        if (data_deviceid === 'wallGlass' && !('opacity' in wdItem)) {
            wdItem.opacity = null;
        }

        /* if it is pseudo mount, then use the below */
        if (data_deviceid.startsWith('ptz')) {

            if ('scale' in wdItem) {
                let scale = readVector(wdItem.scale);
                if (scale[0] === 1 && scale[1] === 1 && scale[2] === 1) {
                    item.data_mount = { index: 0, value: 'stdMount' };
                    delete wdItem.mount;

                }
                else if (scale[0] === 1 && scale[1] === -1 && scale[2] === 1) {
                    item.data_mount = { index: 1, value: 'flipped' };
                    position[1] -= Number(deviceType.height) / 1000;
                    workspaceObj.customObjects.forEach(wkspaceItem => {
                        let secondaryPoleId = "secondary-flippedPoleMount-" + item.id;
                        if (wkspaceItem.id.startsWith("secondary-flippedPoleMount-") && wkspaceItem.id.includes(item.id)) {
                            item.data_mount = { index: 2, value: 'flippedPole' };
                        }
                    });

                    delete wdItem.mount;
                }
            }
        }

        /* process rotation key/value pair */
        {
            let data_slant = 0;
            let data_tilt = 0;

            if (family === 'wallBox') {
                data_slant = (rotation[0] * -(180 / Math.PI));
                item.rotation = (rotation[1] * -(180 / Math.PI)) + 90;
                data_tilt = (rotation[2] * (180 / Math.PI));

            }
            else {
                data_tilt = (rotation[0] * (180 / Math.PI));
                item.rotation = (rotation[1] * -(180 / Math.PI));
                data_slant = (rotation[2] * (180 / Math.PI));

            }

            if (data_slant != 0) {
                item.data_slant = data_slant;
            }

            if (data_tilt != 0) {
                item.data_tilt = data_tilt;
            }

            if (data_deviceid === 'tblSchoolDesk') {
                item.rotation = context.geometry.normalizeDegree(item.rotation + 180);
            }

            if (data_deviceid === 'couch') {
                item.rotation = context.geometry.normalizeDegree(item.rotation + 90);
            }

            delete wdItem.rotation;
        }

        /* get VRC width & height */
        if ('length' in wdItem || 'width' in wdItem) {


            if (data_deviceid === 'unknownObj') {

                /* do nothing with length if unknownObj */
            }
            else if (item.data_deviceid === 'sphere' || item.data_deviceid === 'cylinder' || item.data_deviceid === 'cylinderPole') {
                item.height = Number(wdItem.radius) * 2;
                item.width = Number(wdItem.radius) * 2;

            }
            else if (item.data_deviceid === 'cone') {
                item.height = Number(wdItem.radius) * 2;
                item.width = Number(wdItem.radius) * 2;
                item.data_radius2 = Number(wdItem.radius2) || 0;
            }
            else if (family === 'wallBox') {

                item.height = readMeasurement(wdItem.width) || 0.10;
                item.width = readMeasurement(wdItem.length) || 0.10;

                if (data_deviceid === 'wallGlass' || data_deviceid === 'wallGlassHeader') {
                    item.width = 0.10;
                }

            }
            else {
                item.height = readMeasurement(wdItem.length) || 0.10;
                item.width = readMeasurement(wdItem.width) || 0.10;
            }


            /* set data_vHeight */
            if (item.data_deviceid === 'sphere') {
                item.data_vHeight = context.geometry.round(Number(wdItem.radius) * 2);
            }
            else if (item.data_deviceid === 'cylinder' || item.data_deviceid === 'cone') {
                item.data_vHeight = wdItem.length;
            }
            else if (item.data_deviceid === 'cylinderPole') {
                /* height derived (ceiling - z) ,  never stored; length still feeds the z math below */
            }
            else if (family === 'wallBox') {
                item.data_vHeight = wdItem.height || context.room.roomHeight;
            }
            else {
                if (wdItem.height) {
                    item.data_vHeight = wdItem.height;
                }
            }

            if (data_deviceid === 'tblTrap' && 'taper' in wdItem) {
                item.width = Number(wdItem.taper) + Number(wdItem.width);
                item.data_trapNarrowWidth = wdItem.width;
                delete wdItem.taper;
            }


            delete wdItem.height;

            if (!(data_deviceid === 'unknownObj' || data_deviceid === 'cylinder' || data_deviceid === 'cylinderPole' || data_deviceid === 'cone')) {
                delete wdItem.length;
            }

            delete wdItem.width;
        }
        else if ('scale' in wdItem && !(data_deviceid.startsWith('unknownObj') || data_deviceid === 'pathShape')) {
            const scale = readVector(wdItem.scale);
            item.height = readMeasurement(scale[0]) ?? undefined;
            item.width = readMeasurement(scale[2]) ?? undefined;
            item.data_vHeight = scale[1];
            delete wdItem.scale;
        }

        if (item.data_deviceid === 'pathShape' && 'thickness' in wdItem) {
            item.data_vHeight = wdItem.thickness;
            delete wdItem.thickness;
        }

        /* process position key/value pair */
        {
            let x, y, z;

            if (family === 'default' || data_deviceid === 'wdText') { /* default is not tables or walls; wdText carries text-origin position, no center math */
                x = position[0] + Number(roomObj2.room.roomWidth) / 2;
                y = position[2] + Number(roomObj2.room.roomLength) / 2;
            } else {
                let centerX = position[0] + Number(roomObj2.room.roomWidth) / 2;
                let centerY = position[2] + Number(roomObj2.room.roomLength) / 2;
                const shape = {
                    x: centerX, y: centerY, rotation: Number(item.rotation),
                    height: Number(item.height), width: Number(item.width)
                };
                let upperLeftXY = context.geometry.findUpperLeftXY(shape);
                x = upperLeftXY.x;
                y = upperLeftXY.y;
            }

            if (data_deviceid === 'sphere') {
                z = position[1] - Number(wdItem.radius);
            }
            else if (data_deviceid === 'cylinder' || data_deviceid === 'cylinderPole' || data_deviceid === 'cone') {
                z = position[1] - Number(wdItem.length) / 2;
                delete wdItem.length;
            }
            else if (family === 'wallBox') {
                z = position[1] - (Number(item.data_vHeight) / 2);

                /* make a best guess at the ceiling height based on walls that have z <= 0 elevation height */
                if (roomObj2.workspace.addCeiling === false) {
                    let candidateHeight = Number(item.data_vHeight) + ((z < 0) ? z : 0);
                    if (candidateHeight > Number(roomObj2.room.roomHeight)) {
                        roomObj2.room.roomHeight = candidateHeight;
                    }
                }

            } else {
                z = position[1];
            }

            if ('yOffset' in wdKey || 'xOffset' in wdKey) {
                let yOffset = 0;
                let xOffset = 0;


                if ('yOffset' in wdKey) yOffset = Number(wdKey.yOffset);
                if ('xOffset' in wdKey) xOffset = Number(wdKey.xOffset);


                let newXY = context.geometry.findNewTransformationCoordinate({ x: x, y: y, rotation: Number(item.rotation) || 0 }, -xOffset, -yOffset);

                x = newXY.x;
                y = newXY.y;

            }


            if ('vertOffset' in wdKey) {
                z = z - Number(wdKey.vertOffset);
            }


            /* calculate Z elevation of displays. Display 29. height of display */

            if (item.data_deviceid === 'display21_9') {
                let display219Height = context.display.height21_9 / 1000;
                let displayScale = Number(wdItem.size || 105) / 105;
                z = z - (display219Height * displayScale) / 2;
            }
            else if (wdItem.objectType === 'screen') {
                let stdDisplayHeight = context.display.height / 1000;
                let displayScale = Number(wdItem.size || 55) / context.display.diagonalInches;
                z = z - (stdDisplayHeight * displayScale) / 2;
            }


            item.x = Math.round(x * 100) / 100;
            item.y = Math.round(y * 100) / 100;

            if (z != 0) {
                item.data_zPosition = Math.round(z * 100) / 100;
            }

            delete wdItem.position;
        }

        /* size is display */
        if ('size' in wdItem && !(data_deviceid === 'unknownObj' || data_deviceid === 'tblUnknownObj')) {
            if (data_deviceid === 'wdText') {
                const __wdtSize = Number(wdItem.size);
                item.data_fontSize = (!isNaN(__wdtSize) && __wdtSize > 0) ? __wdtSize : 20;
            } else {
                item.data_diagonalInches = wdItem.size;
            }
            delete wdItem.size;
        }

        /* certifiedDisplay: resolve the catalogue index from the WD model and lock the diagonal to its size; clear model/aspect (data_certifiedDisplayIndex is the source of truth). */
        if (data_deviceid === 'certifiedDisplay') {
            const cdEntry = wdItem.model ? context.catalogs.certifiedDisplays.find(d => d.model === wdItem.model) : null;
            if (cdEntry) {
                item.data_certifiedDisplayIndex = cdEntry.index;
                item.data_diagonalInches = cdEntry.size;
            }
            delete wdItem.model;
            delete wdItem.aspect;
        }

        /* if scale: [1,1,1], remove from label */
        if ('scale' in wdItem) {
            const scale = readVector(wdItem.scale);
            if (scale[0] === 1 && scale[1] === 1 && scale[2] === 1) {
                delete wdItem.scale;
            }
        }

        /* tblRect radius & radiusRight*/
        if ('radius' in wdItem && (data_deviceid === 'tblRect')) {

            item.tblRectRadius = wdItem.radius;
            delete wdItem.radius;
        }
        // TODO: come back to this once the WD json API is set
        // if ('radius' in wdItem && (data_deviceid === 'tblBullet') && wdItem.radius === 0) {

        //     item.data_role = {}
        //     item.data_role.value = "rectSide";
        //     item.data_role.index = 1;
        //     delete wdItem.radius;
        // }

        if ('radiusRight' in wdItem && data_deviceid === 'tblRect') {
            item.tblRectRadiusRight = wdItem.radiusRight;
            delete wdItem.radiusRight;
        }

        /* A chair may have color:#fff, which is the default therefore remove */
        if ('color' in wdItem && wdItem.color === '#fff' && (data_deviceid.startsWith('chair') || data_deviceid.startsWith('tbl'))) {
            delete wdItem.color;
        }

        /* default role of the laptop is role:laptop, therefore remove */
        if (data_deviceid === 'laptop' && wdItem.role && wdItem.role === 'laptop') {
            delete wdItem.role;
        }

        if (data_deviceid === 'display21_9' && wdItem.role === 'ultrawide') {
            delete wdItem.role;
        }

        /* ignore:false is the default, therefore delete */
        if ('ignore' in wdItem && wdItem.ignore === false) {
            delete wdItem.ignore;
        }

        if ('color' in wdItem) {

            if (deviceType.colors) {
                deviceType.colors.forEach((colorKey, index) => {
                    let colorObj = Object.keys(colorKey);
                    if (colorObj.length > 0) {
                        if (wdItem.color && wdItem.color === colorObj[0]) {
                            item.data_color = { index, value: colorObj[0] };
                            delete wdItem.color;
                        }
                    }
                });

            }
        }

        /* Configurable fill/opacity import (configurableColor / wdOpacity devices), gated on device-def flags so the colors:-array path above stays canonical. color may be hex or a CSS named color (normalizeColorToHex handles both); opacity arrives as a string, parsed + clamped to [0,1) (1.0 default omitted). */
        if (deviceType && deviceType.configurableColor && 'color' in wdItem && wdItem.color) {
            const hex = context.color.normalizeToHex(wdItem.color);
            if (hex) {
                item.data_fill = hex;
                delete wdItem.color;
            }
        }
        if (deviceType && deviceType.wdOpacity && 'opacity' in wdItem && wdItem.opacity != null) {
            const opNum = parseFloat(String(wdItem.opacity));
            /* pathShape/cone use the 0.999 "no override" sentinel (export clamps default 1→0.999 to dodge a WD bug that drops color at opacity 1). Snap ≥0.999 back to default so round-trips preserve the implicit "1". */
            const isDefaultSentinel = (
                (item.data_deviceid === 'pathShape' || item.data_deviceid === 'cone')
                && !isNaN(opNum) && opNum >= 0.999
            );
            if (!isNaN(opNum) && opNum >= 0 && opNum < 1 && !isDefaultSentinel) {
                item.data_opacity = opNum;
            }
            delete wdItem.opacity;
        }



        if ('role' in wdItem) {

            /* remove the plus symbol */
            if (wdItem.role === 'crossview+presentertrack') {
                wdItem.role = 'crossviewPresenterTrack';
            }


            if (deviceType.roles) {
                deviceType.roles.forEach((roleKey, index) => {
                    let roleObj = Object.keys(roleKey);
                    if (roleObj.length > 0) {
                        if (wdItem.role && wdItem.role === roleObj[0]) {
                            item.data_role = { index, value: roleObj[0] };
                            delete wdItem.role;
                        }
                    }
                });
            }
        }

        if ('mount' in wdItem) {
            if (data_deviceid === 'ceilingMicPro' && typeof wdItem.mount === 'string') {
                const mounts: Record<string, string> = {
                    suspended: 'ceilingMount',
                    normal: 'ceilingBracket',
                    recessed: 'dropCeilingGrid'
                };
                const vrcMount = mounts[wdItem.mount];
                if (vrcMount) wdItem.mount = vrcMount;
            }
            if (deviceType.mounts) {
                deviceType.mounts.forEach((mountKey, index) => {
                    let mountObj = Object.keys(mountKey);
                    if (mountObj.length > 0) {
                        if (wdItem.mount && wdItem.mount === mountObj[0]) {
                            item.data_mount = { index, value: mountObj[0] };
                            delete wdItem.mount;
                        }
                    }
                });
            }
        }

        if (data_deviceid === 'ceilingMicPro' || data_deviceid === 'loudspeakerPro') {
            delete wdItem.ceilingHeight;
        }

        /* For wdText the `comment` field falls through to the unused-keys merger so it lands INSIDE the JSON blob (the free-text prefix slot is reserved for the rendered glyph, wdItem.text, captured earlier). See CLAUDE.md / notes/WORKSPACE_DESIGNER.md. */
        let comment = '';
        if (typeof wdItem.comment === 'string' && wdItem.comment && data_deviceid !== 'wdText') {
            comment = wdItem.comment.trim();
            delete wdItem.comment;
        };

        if (data_deviceid.startsWith('roomKitEqx')) {
            delete wdItem.color;
            delete wdItem.mount;
        }

        if (data_deviceid.startsWith('ceilingMic')) {
            delete wdItem.sphere;
        }

        if (!(item.id === 'glasswall' || item.id === 'videowall' || item.id === 'leftwall' || item.id === 'rightwall' || item.id === 'backwall')) {
            delete wdItem.id;
        }



        if (!(data_deviceid === 'unknownObj' || data_deviceid === 'tblUnknownObj')) {
            delete wdItem.objectType;
            delete wdItem.range;
            delete wdItem.distanceBtwChairs;
            delete wdItem.distanceToWall;

        }

        if (wdItem.model === '') {
            delete wdItem.model;
        }

        if (data_deviceid === 'cylinder' || data_deviceid === 'cylinderPole' || data_deviceid === 'sphere') {
            delete wdItem.radius;
        }

        if (data_deviceid === 'cone') {
            delete wdItem.radius;
            delete wdItem.radius2;
        }

        /* Ceiling-hung height is derived (ceiling height - z) and never stored. */
        if (context.geometry.isCeilingHungItem(data_deviceid)) {
            delete item.data_vHeight;
        }

        if ('vrcLineType' in wdItem) {
            if (deviceType.lineTypeOption && wdItem.vrcLineType === 'solid') {
                item.data_lineType = 'solid';
            }
            delete wdItem.vrcLineType;
        }


        /* Merge comments + unused JSON attrs. wdText divergence: data_labelField is "<text> {<json>}" ,  prepend the captured glyph (don't overwrite); the JSON blob carries comment + unknown attrs for round-trip. */
        if (Object.keys(wdItem).length > 0) {
            if (data_deviceid === 'wdText') {
                const textPrefix = (item.data_labelField || '').trim();
                item.data_labelField = textPrefix
                    ? textPrefix + ' ' + JSON.stringify(wdItem)
                    : JSON.stringify(wdItem);
            } else if (comment.length > 0) {
                item.data_labelField = comment + ' ' + JSON.stringify(wdItem);
            } else {
                item.data_labelField = JSON.stringify(wdItem);
            }
        }
        else if (comment != '') {
            item.data_labelField = comment;
        }


        /*
          Because the id videoWall, glassWall or leftWall can be used to guess the ceiling height, only ignore them after height has been processed
        */


        if ((item.id === 'glasswall' || item.id === 'videowall' || item.id === 'leftwall' || item.id === 'rightwall' || item.id === 'backwall') && (!context.room.convertDefaultWallsOff)) {
            return { removeDefaultWalls: false };
        }

        return { item: item };
    }


    function appendConvertedItem(wdItem: WorkspaceDesignerIncomingObject, deviceId: string, roomObj2: CanvasSyncRoomState, workspaceObj: WorkspaceDesignerIncomingRoom, context: WorkspaceDesignerImportContext) {
        const result = convertItem(wdItem, deviceId, roomObj2, workspaceObj, context);
        if (!result) return;
        if (result.removeDefaultWalls === false) {
            roomObj2.workspace.removeDefaultWalls = false;
            return;
        }
        if (!Array.isArray(roomObj2.items)) roomObj2.items = [];
        if (result.item) roomObj2.items.push(result.item);
    }

    function convertDocument(value: unknown, sourceRoom: CanvasSyncRoomState, context: WorkspaceDesignerImportContext): WorkspaceDesignerImportedRoom {
        const workspaceObj = readRoom(value);
        const vrcData = workspaceObj.vrcData;

        const unknownObjects: WorkspaceDesignerIncomingObject[] = [];
        const warnings: string[] = [];
        let showDualRoomVisionNotice = false;
        let roomObj2 = structuredClone(sourceRoom);
        roomObj2.room = { roomWidth: undefined, roomLength: undefined };
        roomObj2.unit = 'meters';

        roomObj2.name = typeof workspaceObj.title === 'string' ? workspaceObj.title : '';
        roomObj2.workspace.addCeiling = false;
        roomObj2.workspace.removeDefaultWalls = true;
        roomObj2.room.roomHeight = 2;

        roomObj2.roomId = typeof workspaceObj.roomId === 'string' && workspaceObj.roomId || sourceRoom.roomId;

        const importedSoftware = wdMeetingPlatformToSoftware(workspaceObj.meetingPlatform);
        if (importedSoftware) roomObj2.software = importedSoftware;




        /* create a structured clone of the array of customObjects. Once an item is parsed, delete it from the array */
        const wdItems: Array<WorkspaceDesignerIncomingObject | null | undefined> = structuredClone(workspaceObj.customObjects);

        /* determine if this is the NEW default walls */
        let defaultWallCount = 0;
        const roomSurfaces: Partial<CanvasSyncRoomState['roomSurfaces']> = {};

        for (let i = wdItems.length - 1; i >= 0; i--) {

            let wdItem = wdItems[i];

            if (wdItem && isRoomSurfaceId(wdItem.id)) {
                defaultWallCount++;
                const surface = readSurface(wdItem);
                surface.type = typeof wdItem.model === 'string' ? wdItem.model : 'regular';
                roomSurfaces[wdItem.id] = surface;
            }

        }


        if (defaultWallCount === 4) {

            roomObj2.roomSurfaces = { ...roomObj2.roomSurfaces, ...roomSurfaces };
        }

        for (const wallObj of readRecords(workspaceObj.roomShape?.roomSurfaces)) {
            if (!isRoomSurfaceId(wallObj.objectId)) continue;
            roomObj2.roomSurfaces[wallObj.objectId] = readSurface(wallObj);
        }

        /* find the floor */
        let isFloor = false;
        if (workspaceObj.roomShape) {
            roomObj2.room.roomWidth = readMeasurement(workspaceObj.roomShape.width);
            roomObj2.room.roomLength = readMeasurement(workspaceObj.roomShape.length);
            roomObj2.room.roomHeight = readMeasurement(workspaceObj.roomShape.height) || roomObj2.room.roomHeight;
            if (workspaceObj.roomShape.manual) {
                roomObj2.workspace.removeDefaultWalls = false;
            }
            isFloor = true;
        }
        else {

            for (let i = 0; i < wdItems.length; i++) {
                let wdItem = wdItems[i];
                if (wdItem && (wdItem.objectType === 'floor' || wdItem.id === 'primaryFloor')) {
                    isFloor = true;
                    if ('length' in wdItem) {
                        roomObj2.room.roomWidth = readMeasurement(wdItem.width);
                        roomObj2.room.roomLength = readMeasurement(wdItem.length);
                    } else {
                        roomObj2.room.roomWidth = readMeasurement(readVector(wdItem.scale)[0]);
                        roomObj2.room.roomLength = readMeasurement(readVector(wdItem.scale)[2])
                    }
                    wdItem.objectType = 'floor';


                }


            }
        }

        /* with the new default walls (defaultWallCount === 4), they sit on the floor, so subtract 0.2 */
        if (defaultWallCount === 4) {
            roomObj2.room.roomWidth = Number(roomObj2.room.roomWidth) - 0.2;
        }

        if (!isFloor) {
            let message = 'Import Workspace Designer: Size of room undetermined. Room Width or floor object not found on import of Workspace Designer!';
            console.info(message);
            warnings.push(message);
        }



        if (context.room.convertDefaultWallsOff === true) {
            roomObj2.workspace.removeDefaultWalls = true;
        };


        /* determine if there is a ceiling.  */
        for (let i = 0; i < wdItems.length; i++) {
            let wdItem = wdItems[i];
            /* ceiling */
            if (wdItem && wdItem.objectType && wdItem.objectType === 'ceiling') {
                console.info('Import Workspace Designer: adding ceiling');
                roomObj2.workspace.addCeiling = true;
                if ('position' in wdItem) {
                    roomObj2.room.roomHeight = readTransform(wdItem, 'position')[1];
                    if ('scale' in wdItem) {
                        roomObj2.room.roomHeight = Number(roomObj2.room.roomHeight) - Number(readVector(wdItem.scale)[1]) / 2;
                    }
                }

            }

        }


        /* Legacy dual Room Vision PTZ (front wall) WD pattern: a "mainDeviceVision*" placeholder + two role="mainCamera" cameras. VRC has no mainCamera role, so mimic with crossView. Gated on the auto-conversion toggle (same as the tree→plant rewrite below). */
        if (context.room.convertDefaultWallsOff === false) {
            let mainDevicePlaceholderIdxs = [];
            let roomVisionMainCamIdxs = [];
            for (let i = 0; i < wdItems.length; i++) {
                let w = wdItems[i];
                if (!w) continue;
                if (typeof w.id === 'string' && w.id.startsWith('mainDeviceVision')) {
                    mainDevicePlaceholderIdxs.push(i);
                }
                if (w.objectType === 'camera' && w.model === 'vision' && w.role === 'mainCamera') {
                    roomVisionMainCamIdxs.push(i);
                }
            }
            if (mainDevicePlaceholderIdxs.length > 0 && roomVisionMainCamIdxs.length > 0) {
                mainDevicePlaceholderIdxs.forEach(function (i) { wdItems[i] = null; });
                roomVisionMainCamIdxs.forEach(function (i) { const camera = wdItems[i]; if (camera) camera.role = 'crossview'; });
                /* Defer past importJson()'s 3000ms closeAllDialogModals() timer (same 3200ms pattern as the xConfig post-import dialog) so it isn't force-closed. */
                showDualRoomVisionNotice = true;
            }
        }


        for (let i = 0; i < wdItems.length; i++) {
            let wdItem = wdItems[i];
            let candidateKey: Record<string, unknown> = {};
            let highHitCount = 0;

            let candidateKeyName = 'none';
            let candidateWdItem: WorkspaceDesignerIncomingObject | undefined;

            if (wdItem) {

                /* Children of a VRC parentItem (composite parts of e.g. genericSecurityCamera). The parent is rebuilt below from data.vrc.parentItems[]; these child WD objects are derived geometry and never become sourceRoom items. `vrcParent` is the discriminator ,  see CLAUDE.md "Parent Items". */
                if (wdItem.vrcParent) {
                    delete wdItems[i];
                    continue;
                }


                if (typeof wdItem.id === 'string' && wdItem.id.startsWith('gridLines~')) {
                    delete wdItems[i];
                    continue;
                }

                if (typeof wdItem.id === 'string' && wdItem.id.startsWith('customWindow~')) {
                    delete wdItems[i];
                    continue;
                }

                /* A person presenter imported as a custom URL gets replaced with the proper API */
                if (wdItem.id === 'presenter' && wdItem.objectType === 'custom' && wdItem.role === 'presenter' && wdItem.customUrl) {
                    wdItem.id = 'presenterCustomModified';
                    wdItem.objectType = 'person';
                    wdItem.model = 'woman-standing';
                    delete wdItem.role;
                    delete wdItem.customUrl;

                }

                if (wdItem.objectType === 'person' && wdItem.model === 'woman-sitting-wheelchair') {
                    wdItem.objectType = 'wheelchair';
                    delete wdItem.model;
                }

                if (wdItem.objectType === 'tree' && context.room.convertDefaultWallsOff === false) {
                    wdItem.objectType = 'plant';

                    /* save for next year */
                    /*     roomObj2.workspace.theme = 'christmas'; */
                }

                /* export and import of the simulated display is not fully supported, therefore convert it from a wall into a column to keep the object */
                if (wdItem.id.startsWith('display21_9') && wdItem.objectType === 'wall') {
                    wdItem.color = '#808080'; /* color for column */
                    wdItem.width = 0.08;
                    if ('comment' in wdItem) {
                        if (!String(wdItem.comment).startsWith('Display21_9')) {
                            wdItem.comment = 'Display21_9:' + wdItem.comment;
                        }
                    } else {
                        wdItem.comment = 'Display21_9';
                    }

                    if ('role' in wdItem) {
                        delete wdItem.role;
                    }
                }

                /* iterate throught the workspaceKey and find the best match on import. objecType > idRegex > model > mount > scale[x,x,x]> size > scale[1,1,1] */
                for (let key in context.catalogs.workspaceKey) {
                    let hits = 0;
                    let keyItem = context.catalogs.workspaceKey[key];
                    let modifiedWdItem = structuredClone(wdItem);

                    if ((keyItem.objectType === wdItem.objectType)) {
                        hits = hits + 200;

                        if (typeof keyItem.idRegex === 'string' || keyItem.idRegex instanceof RegExp) {
                            let regex = new RegExp(keyItem.idRegex);
                            if (regex.test(wdItem.id)) {
                                hits = hits + 100;
                            }
                        }


                        if ('model' in keyItem && 'model' in wdItem) {

                            if (keyItem.model === wdItem.model) {
                                hits = hits + 40;
                                delete modifiedWdItem.model;
                            } else {

                                if (keyItem.objectType === 'videoDevice' || keyItem.objectType === 'camera') continue;

                            }
                        }

                        if ('aspect' in keyItem && 'aspect' in wdItem) {
                            if (keyItem.aspect === wdItem.aspect) {
                                hits = hits + 30;
                                delete modifiedWdItem.aspect;
                            }
                        }

                        if ('mount' in keyItem && 'mount' in wdItem) {
                            if (keyItem.mount === wdItem.mount) {
                                hits = hits + 20;
                                delete modifiedWdItem.mount;
                            }
                        }

                        if ('shareSettings' in keyItem && 'shareSettings' in wdItem) {
                            if (context.helpers.areObjectsEqual(keyItem.shareSettings, wdItem.shareSettings)) {
                                hits = hits + 10;
                                delete modifiedWdItem.shareSettings;
                            }
                        }

                        if ('size' in keyItem && 'size' in wdItem) {
                            if (keyItem.size === wdItem.size) {
                                hits = hits + 6;
                                delete modifiedWdItem.size;
                            }
                        }

                        if ('scale' in keyItem && 'scale' in wdItem) {

                            const firstAxis = keyItem.scale?.[0];
                            if (firstAxis === readVector(wdItem.scale)[0]) {

                                if (firstAxis === 1) {
                                    hits = hits + 2;
                                }
                                else {
                                    hits = hits + 10;
                                }
                                delete modifiedWdItem.scale;
                            }
                        }

                        if ('color' in keyItem && 'color' in wdItem) {
                            if (keyItem.color === wdItem.color) {
                                hits = hits + 4;
                                delete modifiedWdItem.color;
                            }
                        }

                        if ('role' in keyItem && 'role' in wdItem) {
                            if (keyItem.role === wdItem.role) {
                                hits = hits + 1;
                                delete modifiedWdItem.role;
                            }
                        }

                    }

                    if (hits > highHitCount) {
                        highHitCount = hits;
                        candidateKey = structuredClone(wdItem);
                        candidateKeyName = key;
                        candidateWdItem = modifiedWdItem;
                    }



                }

                /* xConfig coordinate-reference columns (ids "xConfig-x-0-"/"xConfig-z-0-") always import as columnRect, overriding the scoring loop, so the X/Z planes round-trip and the xConfig frame can be rebuilt on the next export. */
                if (wdItem.id
                    && (wdItem.id.startsWith('xConfig-x-0-') || wdItem.id.startsWith('xConfig-z-0-'))) {
                    candidateKeyName = 'columnRect';
                    candidateKey = { id: wdItem.id };
                    candidateWdItem = structuredClone(wdItem);
                }

                /* Wall vs. Column discriminator by WD `length` (both export as objectType:'wall'). The old color-based discriminator failed for
                 * custom column fills. VRC wallStd has a fixed width 0.10 (exported as length), columns use their user width (default 0.305),
                 * so length in [0.07, 0.13] ⇒ wallStd, else columnRect. Guards: only when scoring picked wallStd/columnRect; skip xConfig
                 * columns (handled above) and display21_9 walls (own workaround above). */
                if ((candidateKeyName === 'wallStd' || candidateKeyName === 'columnRect')
                    && wdItem.objectType === 'wall'
                    && typeof wdItem.length === 'number'
                    && wdItem.id
                    && !wdItem.id.startsWith('xConfig-x-0-')
                    && !wdItem.id.startsWith('xConfig-z-0-')
                    && !wdItem.id.startsWith('display21_9')) {
                    const wdLen = Number(wdItem.length);
                    if (wdLen >= 0.07 && wdLen <= 0.13) {
                        candidateKeyName = 'wallStd';
                        candidateKey = { id: wdItem.id };
                        candidateWdItem = structuredClone(wdItem);
                        candidateWdItem.length = 0.10; /* canonical wallStd thickness */
                    } else {
                        candidateKeyName = 'columnRect';
                        candidateKey = { id: wdItem.id };
                        candidateWdItem = structuredClone(wdItem);
                    }
                    /* Mirror the scoring loop's color-delete so a default-color match doesn't leak through as an explicit data_fill (which
                     * would pollute URL encoding and flip the Details picker off its #FFFFFF "no-override" sentinel). User-picked colors fall
                     * through because the workspaceKey.color !== wdItem.color check fails. */
                    const __chosenKey = context.catalogs.workspaceKey[candidateKeyName];
                    if (__chosenKey && 'color' in __chosenKey
                        && candidateWdItem && candidateWdItem.color === __chosenKey.color) {
                        delete candidateWdItem.color;
                    }
                }

                /* A WD cylinder with `radius2` is a VRC cone ,  reroute after the scoring loop's 'cylinder' match. */
                if (candidateKeyName === 'cylinder'
                    && wdItem.objectType === 'cylinder'
                    && 'radius2' in wdItem) {
                    candidateKeyName = 'cone';
                    candidateKey = { id: wdItem.id };
                    candidateWdItem = structuredClone(wdItem);
                }

                /* A WD screen whose `model` matches the certified-display catalogue is a VRC certifiedDisplay ,  reroute the generic 'screen' match (index + locked size stamped in wdItemToRoomObjItem()). */
                if (wdItem.objectType === 'screen'
                    && wdItem.model
                    && context.catalogs.certifiedDisplays.some(d => d.model === wdItem.model)) {
                    candidateKeyName = 'certifiedDisplay';
                    candidateKey = context.catalogs.workspaceKey.certifiedDisplay;
                    candidateWdItem = structuredClone(wdItem);
                }

                if (!candidateWdItem || Object.keys(candidateKey).length === 0) {
                    console.info('Import Workspace Designer: Match not found for:', JSON.stringify(wdItem));

                    unknownObjects.push(wdItem);

                } else {
                    console.info('Import Workspace Designer - Insert into RoomObj', JSON.stringify(wdItem));
                    console.info('Import Workspace Designer use key: ', candidateKeyName, candidateKey);

                    appendConvertedItem(candidateWdItem, candidateKeyName, roomObj2, workspaceObj, context);

                    delete wdItems[i];
                }
            }
        }

        context.helpers.deletePossibleRoomKitEqxDisplays(roomObj2);


        if (unknownObjects.length > 0) {
            console.info('Import Workspace Designer: Unknown object total: ', unknownObjects.length);
            console.info('Import Workspace Designer: Unknown objects ', unknownObjects);

            unknownObjects.forEach(wdItem => {
                if (wdItem.id) {
                    if ('length' in wdItem && 'width' in wdItem) {
                        appendConvertedItem(wdItem, 'tblUnknownObj', roomObj2, workspaceObj, context)
                    } else {
                        appendConvertedItem(wdItem, 'unknownObj', roomObj2, workspaceObj, context)
                    }

                }
            });

        }

        const theme = readRecord(vrcData?.workspace)?.theme;
        if (typeof theme === 'string' && theme) {
            roomObj2.workspace.theme = theme;


            console.info('sourceRoom.workspace.theme: ', roomObj2.workspace.theme);
        }

        if (vrcData?.multiRoomFloorPlanMode) {
            roomObj2.multiRoomFloorPlanMode = true;
        }

        if (vrcData && 'backgroundImageFile' in vrcData) {
            if (context.helpers.isValidBackgroundImageDataUrl(vrcData.backgroundImageFile)) {
                /* Same SVG strip as the .vrc.json path; an SVG that sanitizes to nothing is dropped entirely. */
                roomObj2.backgroundImageFile = context.helpers.sanitizeSvgDataUrl(vrcData.backgroundImageFile);
                if (!roomObj2.backgroundImageFile) delete roomObj2.backgroundImageFile;
                assignRoomBackground(roomObj2, vrcData.backgroundImage);
            } else {
                console.warn('[VRC] WD import has invalid backgroundImageFile ,  skipping:', String(vrcData.backgroundImageFile).slice(0, 80));
                if (vrcData.backgroundImage) {
                    assignRoomBackground(roomObj2, vrcData.backgroundImage);
                }
            }
        }

        /* Restore VRC-only vrcText items from data.vrc.vrcTexts (verbatim meters, VRC top-left frame) by cloning into roomObj2.items;
         * layerName → layerid via resolveImportLayerName(). MUST run BEFORE the groups / customItems restores, which rebuild member
         * arrays by scanning items for data_groupId / data_customItemId. */
        if (Array.isArray(vrcData?.vrcTexts)) {
            if (!Array.isArray(roomObj2.items)) roomObj2.items = [];
            readRecords(vrcData?.vrcTexts).forEach(vt => {
                if (!isIncomingObject(vt) || vt.data_deviceid !== 'vrcText') return;
                const item: PlacedItemRecord = { ...structuredClone(vt), id: vt.id, data_deviceid: 'vrcText' };
                /* layerName ⇒ layerid (empty/missing ⇒ Default '0'). */
                item.data_layerId = vt.layerName
                    ? resolveImportLayerName(vt.layerName, roomObj2, context.layers)
                    : '0';
                delete item.layerName;
                roomObj2.items.push(item);
            });
        }

        /* Restore VRC-only dimensionLine items from data.vrc.dimensionLines ,  mirror of the vrcTexts block (clone, resolve layerName; run before groups/customItems restores). */
        if (Array.isArray(vrcData?.dimensionLines)) {
            if (!Array.isArray(roomObj2.items)) roomObj2.items = [];
            readRecords(vrcData?.dimensionLines).forEach(dl => {
                if (!isIncomingObject(dl) || dl.data_deviceid !== 'dimensionLine') return;
                const item: PlacedItemRecord = { ...structuredClone(dl), id: dl.id, data_deviceid: 'dimensionLine' };
                item.data_layerId = dl.layerName
                    ? resolveImportLayerName(dl.layerName, roomObj2, context.layers)
                    : '0';
                delete item.layerName;
                roomObj2.items.push(item);
            });
        }

        /* Restore ceilingGrid items from data.vrc.ceilingGrids ,  mirror of the vrcTexts/dimensionLines blocks (matching gridLines~* boxes were already dropped in the scoring loop; run before groups/customItems restores). */
        if (Array.isArray(vrcData?.ceilingGrids)) {
            if (!Array.isArray(roomObj2.items)) roomObj2.items = [];
            readRecords(vrcData?.ceilingGrids).forEach(cg => {
                if (!isIncomingObject(cg) || cg.data_deviceid !== 'ceilingGrid') return;
                const item: PlacedItemRecord = { ...structuredClone(cg), id: cg.id, data_deviceid: 'ceilingGrid' };
                item.data_layerId = cg.layerName
                    ? resolveImportLayerName(cg.layerName, roomObj2, context.layers)
                    : '0';
                delete item.layerName;
                roomObj2.items.push(item);
            });
        }

        /* Restore wallCustomWindow items from data.vrc.customWindowWalls ,  mirror of the ceilingGrids
         * block above (matching customWindow~* segments were already dropped in the scoring loop). */
        if (Array.isArray(vrcData?.customWindowWalls)) {
            if (!Array.isArray(roomObj2.items)) roomObj2.items = [];
            readRecords(vrcData?.customWindowWalls).forEach(cw => {
                if (!isIncomingObject(cw) || cw.data_deviceid !== 'wallCustomWindow') return;
                const item: PlacedItemRecord = { ...structuredClone(cw), id: cw.id, data_deviceid: 'wallCustomWindow' };
                item.data_layerId = cw.layerName
                    ? resolveImportLayerName(cw.layerName, roomObj2, context.layers)
                    : '0';
                delete item.layerName;
                roomObj2.items.push(item);
            });
        }

        /* Restore VRC Parent Items from data.vrc.parentItems (verbatim meters); child WD primitives were already dropped via the vrcParent
         * early-continue. MUST run BEFORE the groups/customItems restores (member-array rebuild). See CLAUDE.md "Parent Items". */
        if (Array.isArray(vrcData?.parentItems)) {
            if (!Array.isArray(roomObj2.items)) roomObj2.items = [];
            readRecords(vrcData?.parentItems).forEach(p => {
                if (typeof p.itemId !== 'string' || !p.itemId || typeof p.data_deviceid !== 'string' || !p.data_deviceid) return;
                if (!context.catalogs.deviceTypes[p.data_deviceid]) {
                    console.info('Import WD: parentItem device not registered:', p.data_deviceid);
                    return;
                }
                const item: PlacedItemRecord = { ...structuredClone(p), id: p.itemId, data_deviceid: p.data_deviceid };
                delete item.itemId;
                item.data_layerId = p.layerName
                    ? resolveImportLayerName(p.layerName, roomObj2, context.layers)
                    : '0';
                delete item.layerName;
                if (p.group) item.data_groupId = p.group;
                if (p.customItem) item.data_customItemId = p.customItem;
                delete item.group;
                delete item.customItem;
                roomObj2.items.push(item);
            });
        }

        resolveImportedGroupIds(roomObj2, vrcData);

        /* Restore VRC Groups from data.vrc.groups (paired with the per-item "groupId" attr from wdItemToRoomObjItem). Geometry is meters in VRC
         * top-left coords, copied straight across; groupMembers is rebuilt below by scanning items for data_groupId (empty groups dropped). */
        if (Array.isArray(vrcData?.groups)) {
            context.helpers.ensureGroups(roomObj2);
            readRecords(vrcData?.groups).forEach(g => {
                if (typeof g.groupid !== 'string' || !g.groupid) return;
                /* Group layer resolves to the same layerid its members got (groups always share their members' layer). */
                const groupLayerId = g.layerName
                    ? resolveImportLayerName(g.layerName, roomObj2, context.layers)
                    : '0';
                (roomObj2.groups ??= []).push({
                    groupid: g.groupid,
                    name: typeof g.name === 'string' ? g.name : '',
                    data_layerId: groupLayerId,
                    x: Number(g.x) || 0,
                    y: Number(g.y) || 0,
                    width: Number(g.width) || 0,
                    height: Number(g.height) || 0,
                    rotation: Number(g.rotation) || 0,
                    data_zPosition: Number(g.data_zPosition) || 0,
                    groupMembers: [], /* rebuilt below */
                });
            });

            /* Rebuild groupMembers now that every item has data_groupId (mirrors the URL parser's post-parse pass); drop groups whose members never resolved. */
            if (roomObj2.groups.length && Array.isArray(roomObj2.items)) {
                roomObj2.groups.forEach(grp => { grp.groupMembers = []; });
                roomObj2.items.forEach(it => {
                    if (!it.data_groupId) return;
                    const grp = roomObj2.groups.find(gr => gr.groupid === it.data_groupId);
                    if (grp) (grp.groupMembers ??= []).push(it.id);
                });
                roomObj2.groups = roomObj2.groups.filter(gr => gr.groupMembers && gr.groupMembers.length);
            }
        }

        /* Restore VRC CustomItems from data.vrc.customItems ,  mirror of the Groups block above (meters, layerName→layerid, customItemMembers rebuilt by scanning data_customItemId, empties dropped). */
        if (Array.isArray(vrcData?.customItems)) {
            context.helpers.ensureCustomItems(roomObj2);
            readRecords(vrcData?.customItems).forEach(c => {
                if (typeof c.customitemid !== 'string' || !c.customitemid) return;
                const customItemLayerId = c.layerName
                    ? resolveImportLayerName(c.layerName, roomObj2, context.layers)
                    : '0';
                roomObj2.customItems.push({
                    customitemid: c.customitemid,
                    /* Preserve family/template id if present; else the boot backfill assigns one. */
                    customItemBaseId: typeof c.customItemBaseId === 'string' && c.customItemBaseId || undefined,
                    name: typeof c.name === 'string' ? c.name : '',
                    /* Metadata; older WD files lack these ,  collapse to ''/'1' for consistent types. */
                    author: c.author ? String(c.author) : '',
                    description: c.description ? String(c.description) : '',
                    version: c.version ? String(c.version) : '1',
                    data_layerId: customItemLayerId,
                    x: Number(c.x) || 0,
                    y: Number(c.y) || 0,
                    width: Number(c.width) || 0,
                    height: Number(c.height) || 0,
                    rotation: Number(c.rotation) || 0,
                    data_zPosition: Number(c.data_zPosition) || 0,
                    customItemMembers: [], /* rebuilt below */
                });
            });

            if (roomObj2.customItems.length && Array.isArray(roomObj2.items)) {
                roomObj2.customItems.forEach(cit => { cit.customItemMembers = []; });
                roomObj2.items.forEach(it => {
                    if (!it.data_customItemId) return;
                    const cit = roomObj2.customItems.find(c => c.customitemid === it.data_customItemId);
                    if (cit) (cit.customItemMembers ??= []).push(it.id);
                });
                roomObj2.customItems = roomObj2.customItems.filter(c => c.customItemMembers && c.customItemMembers.length);
            }
            /* Backfill customItemBaseId for pre-baseId WD files before the staged room is committed, so imported customItems are immediately addressable by family id (canvasToJson() repeats this defensively). */
            context.helpers.ensureCustomItemBaseIds(roomObj2);
        }

        groupsFromWorkspaceDesigner(roomObj2, context.helpers.ensureGroups);

        return {
            roomObj: roomObj2,
            unknownObjects,
            warnings,
            ui: {
                removeDefaultWalls: !!roomObj2.workspace.removeDefaultWalls,
                addCeiling: !!roomObj2.workspace.addCeiling,
            },
            showDualRoomVisionNotice,
        };
    }
    return {
        validateDocument,
        resolveImportedGroupIds,
        groupsFromWorkspaceDesigner,
        wdMeetingPlatformToSoftware,
        resolveImportLayerName,
        convertItem,
        convertDocument,
    };
})();
