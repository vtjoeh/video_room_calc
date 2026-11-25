interface ShareableUrlStateToken {
    sid: string;
    [key: string]: string;
}

interface ShareableUrlStateItem {
    id?: string;
    data_deviceid?: string;
    data_layerId?: string;
    name?: string;
    x?: number;
    y?: number;
    width?: number;
    length?: number;
    height?: number;
    rotation?: number;
    points?: number[];
    [key: string]: unknown;
}

interface ShareableUrlStateRoom extends RoomObject {
    overlaysVisible: Record<string, boolean>;
    workspace: { addCeiling: boolean; removeDefaultWalls: boolean; theme: string; [key: string]: unknown };
    roomSurfaces: ShareableRoomSurface;
    software?: string;
    authorVersion?: string;
    groups: BundleEntityRecord[];
    customItems: BundleEntityRecord[];
}

interface ShareableUrlStateContext {
    certifiedDisplays: Array<{ index: number; size: number }>;
    allDeviceTypes: Record<string, CatalogDefinition & { data_deviceid?: string; speakerRadius?: unknown; lineTypeOption?: unknown }>;
    randomUUID(): string;
    populateRoleFromUrl(item: ShareableUrlStateItem, value?: string): void;
    populateColorFromUrl(item: ShareableUrlStateItem, value?: string): void;
    parseShadingDecimalToBinary(item: ShareableUrlStateItem, value: string): void;
    parseUrlPoints(value: string): number[];
    getDefaultLayers(): VrcLayerRecord[];
    ensureGroups(room: ShareableUrlStateRoom): void;
    ensureCustomItems(room: ShareableUrlStateRoom): void;
    ensureCustomItemBaseIds(room: ShareableUrlStateRoom): void;
    urlRgbToHex(value: string): string;
    decodeCustomWindowsToken(value: string): unknown[];
    decodeRoomPartWallsDigits(value: string, item: ShareableUrlStateItem): void;
    sanitize(value: string): string;
    isTextItem(deviceId?: string): boolean;
    isDimensionLine(deviceId?: string): boolean;
    isRoomPart(deviceId?: string): boolean;
    isWallChairs(deviceId?: string): boolean;
    round(value: number): number;
    populateMountFromUrl(item: ShareableUrlStateItem, value?: string): void;
}

interface VrcShareableUrlStateApi {
    applyRoomEntityToken(item: ShareableUrlStateToken, room: ShareableUrlStateRoom, context: ShareableUrlStateContext): void;
    applyItemToken(item: ShareableUrlStateToken, room: ShareableUrlStateRoom, keyIdObj: Record<string, CatalogKeySummary>, context: ShareableUrlStateContext): void;
    finishRoomFromTokens(room: ShareableUrlStateRoom, context: ShareableUrlStateContext): void;
}

(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function applyItemToken(item: ShareableUrlStateToken, room: ShareableUrlStateRoom, keyIdObj: Record<string, CatalogKeySummary>, context: ShareableUrlStateContext): void {
        if (item.sid in keyIdObj) {

            const newItem: ShareableUrlStateItem = {};

            newItem.data_deviceid = keyIdObj[item.sid].data_deviceid;

            newItem.name = keyIdObj[item.sid].name;

            newItem.width = Number(keyIdObj[item.sid].width) / 1000;
            newItem.height = Number(keyIdObj[item.sid].height) / 1000;

            room.items.push(newItem as PlacedItemRecord);

            if (room.unit === 'feet') {
                newItem.width = Number(newItem.width) * 3.28084;
                newItem.height = Number(newItem.height) * 3.28084;
            }

            if ('value' in item) {
                newItem.x = Number(item.value) / 100;

            }

            if ('a' in item) {
                newItem.y = Number(item.a) / 100;
            }

            if ('b' in item) {
                newItem.data_zPosition = Number(item.b) / 100;
            }

            if ('c' in item) {
                newItem.width = Number(item.c) / 100;
            }

            if ('d' in item) {
                newItem.length = Number(item.d) / 100;
            }

            if ('e' in item) {
                newItem.height = Number(item.e) / 100;
            }

            if ('f' in item) {
                newItem.rotation = Number(item.f) / 10;
            } else {
                newItem.rotation = 0;
            }

            if ('g' in item) {
                newItem.data_diagonalInches = item.g;
            }

            /* cd = certifiedDisplay catalogue index; backfill locked diagonal size from context.certifiedDisplays[index] (`g` is skipped on encode). */
            if ('cd' in item) {
                const cdIndex = parseInt(item.cd, 10);
                newItem.data_certifiedDisplayIndex = cdIndex;
                const cdEntry = context.certifiedDisplays.find(d => d.index === cdIndex);
                if (cdEntry) {
                    newItem.data_diagonalInches = cdEntry.size;
                }
            }

            /* displayCustom DISCAS inputs (see the encoder for the code table). */
            if (newItem.data_deviceid === 'displayCustom') {
                if ('pe' in item) {
                    const peNum = Number(item.pe) / 10;
                    if (isFinite(peNum) && peNum > 0) newItem.data_percentElementHeight = peNum;
                }
                if ('ar' in item) {
                    const arNum = Number(item.ar) / 100;
                    if (isFinite(arNum) && arNum > 0) newItem.data_aspectRatio = arNum;
                }
                if ('el' in item) {
                    const elNum = Number(item.el) / 100;
                    if (isFinite(elNum) && elNum > 0) newItem.data_eyeLevel = elNum;
                }
            }

            /* Speaker Reach inputs (see the encoder for the code table). */
            {
                const spkrDev = context.allDeviceTypes[newItem.data_deviceid || ''];
                if (spkrDev && ('speakerRadius' in spkrDev)) {
                    if ('sm' in item) {
                        const smNum = Number(item.sm);
                        if (smNum === 1) newItem.data_speakerCalc = 'cone';
                        else if (smNum === 2) newItem.data_speakerCalc = 'spl';
                    }
                    if ('sr' in item) {
                        const n = Number(item.sr) / 100;
                        if (isFinite(n) && n > 0) newItem.data_speakerRadius = n;
                    }
                    if ('sg' in item) {
                        const n = Number(item.sg) / 10;
                        if (isFinite(n) && n > 0) newItem.data_speakerDeg = n;
                    }
                    if ('sn' in item) {
                        const n = Number(item.sn) / 10;
                        if (isFinite(n) && n > 0) newItem.data_speakerConeAngle = n;
                    }
                    if ('sh' in item) {
                        const n = Number(item.sh) / 100;
                        if (isFinite(n) && n > 0) newItem.data_speakerEarLevel = n;
                    }
                    if ('sq' in item) {
                        const n = Number(item.sq) / 10;
                        if (isFinite(n) && n > 0) newItem.data_speakerSensitivity = n;
                    }
                    if ('sw' in item) {
                        const n = Number(item.sw) / 10;
                        if (isFinite(n) && n > 0) newItem.data_speakerPower = n;
                    }
                    if ('st' in item) {
                        const n = Number(item.st) / 10;
                        if (isFinite(n) && n > 0) newItem.data_speakerTargetSpl = n;
                    }
                }
            }

            if ('h' in item) {
                newItem.tblRectRadius = Number(item.h) / 100;
            }

            if ('i' in item) {
                newItem.tblRectRadiusRight = Number(item.i) / 100;
            }

            if ('j' in item) {
                newItem.data_vHeight = Number(item.j) / 100;
            } else {
                newItem.data_vHeight = "";
            }

            if ('k' in item) {
                newItem.data_trapNarrowWidth = Number(item.k) / 100;
            }

            if ('l' in item) {
                context.populateRoleFromUrl(newItem, item.l);
            } else {
                context.populateRoleFromUrl(newItem);
            }

            if ('m' in item) {
                context.populateColorFromUrl(newItem, item.m);
            } else {
                context.populateColorFromUrl(newItem);
            }

            if ('n' in item) {
                context.parseShadingDecimalToBinary(newItem, item.n);
            }

            if ('o' in item) {
                newItem.data_tilt = Number(item.o) / 10;
            }

            if ('p' in item) {
                newItem.data_slant = Number(item.p) / 10;
            }

            if ('q' in item) {
                context.populateMountFromUrl(newItem, item.q);
            } else {
                context.populateMountFromUrl(newItem);
            }

            if ('r' in item) {
                newItem.points = context.parseUrlPoints(item.r)
            }

            if ('ll' in item) {
                const urlNum = parseInt(item.ll, 10);
                if (urlNum === 1) {
                    newItem.data_layerId = '1';
                } else {
                    const matchedLayer = room.layers ? room.layers.find(l => l._urlNum === urlNum) : null;
                    if (matchedLayer) {
                        newItem.data_layerId = matchedLayer.layerid;
                    } else {
                        const fallbackLayer = { name: 'Layer ' + urlNum, visible: true, locked: false, layerid: context.randomUUID(), _urlNum: urlNum };
                        if (!room.layers) room.layers = context.getDefaultLayers();
                        room.layers.push(fallbackLayer);
                        newItem.data_layerId = fallbackLayer.layerid;
                    }
                }
            }

            if ('s' in item) {
                const grpUrlNum = parseInt(item.s, 10);
                if (!isNaN(grpUrlNum) && grpUrlNum > 0) {
                    context.ensureGroups(room);
                    let matchedGroup = room.groups.find(g => g._urlNum === grpUrlNum);
                    if (!matchedGroup) {
                        matchedGroup = {
                            groupid: context.randomUUID(),
                            data_layerId: '0',
                            x: 0, y: 0, width: 0, height: 0,
                            rotation: 0,
                            data_zPosition: 0,
                            groupMembers: [],
                            _urlNum: grpUrlNum,
                        };
                        room.groups.push(matchedGroup);
                    }
                    newItem.data_groupId = matchedGroup.groupid;
                    if (!('ll' in item)) {
                        newItem.data_layerId = matchedGroup.data_layerId;
                    }
                }
            }

            if ('t' in item) {
                const cUrlNum = parseInt(item.t, 10);
                if (!isNaN(cUrlNum) && cUrlNum > 0) {
                    context.ensureCustomItems(room);
                    let matchedCustomItem = room.customItems.find(c => c._urlNum === cUrlNum);
                    if (!matchedCustomItem) {
                        matchedCustomItem = {
                            customitemid: context.randomUUID(),
                            data_layerId: '0',
                            x: 0, y: 0, width: 0, height: 0,
                            rotation: 0,
                            data_zPosition: 0,
                            customItemMembers: [],
                            _urlNum: cUrlNum,
                        };
                        room.customItems.push(matchedCustomItem);
                    }
                    newItem.data_customItemId = matchedCustomItem.customitemid;
                    if (!('ll' in item) && !('s' in item)) {
                        newItem.data_layerId = matchedCustomItem.data_layerId;
                    }
                }
            }

            if ('u' in item) {
                newItem.data_fill = context.urlRgbToHex(String(item.u));
            }
            if ('v' in item) {
                const opNum = parseInt(item.v, 10);
                if (!isNaN(opNum) && opNum >= 0 && opNum < 100) {
                    newItem.data_opacity = opNum / 100;
                }
            }

            /* w = wdText/vrcText/dimensionLine font size (mirror of encoder); absent ⇒ device default at render. */
            if ('w' in item && (context.isTextItem(newItem.data_deviceid) || context.isDimensionLine(newItem.data_deviceid))) {
                const fsNum = parseInt(item.w, 10);
                if (!isNaN(fsNum) && fsNum > 0) {
                    newItem.data_fontSize = fsNum;
                }
            }

            /* y = dimensionLine line width, z = pointer size (canvas px); absent ⇒ device default at render. */
            if ('y' in item && context.isDimensionLine(newItem.data_deviceid)) {
                const lwNum = parseInt(item.y, 10);
                if (!isNaN(lwNum) && lwNum > 0) {
                    newItem.data_lineWidth = lwNum;
                }
            }
            if ('z' in item && context.isDimensionLine(newItem.data_deviceid)) {
                const psNum = parseInt(item.z, 10);
                if (!isNaN(psNum) && psNum > 0) {
                    newItem.data_pointerSize = psNum;
                }
            }

            if ('y' in item && newItem.data_deviceid === 'cone') {
                const r2Num = Number(item.y) / 100;
                if (isFinite(r2Num) && r2Num >= 0) {
                    newItem.data_radius2 = r2Num;
                }
            }

            /* gw / gl = ceilingGrid tile dimensions (÷100 to current unit); 2-char keys gated on deviceid (mirror of cone 'y' decode). */
            if ('gw' in item && newItem.data_deviceid === 'ceilingGrid') {
                const gwNum = Number(item.gw) / 100;
                if (isFinite(gwNum) && gwNum >= 0) {
                    newItem.data_gridWidth = gwNum;
                }
            }
            if ('gl' in item && newItem.data_deviceid === 'ceilingGrid') {
                const glNum = Number(item.gl) / 100;
                if (isFinite(glNum) && glNum >= 0) {
                    newItem.data_gridLength = glNum;
                }
            }
            if ('fw' in item && newItem.data_deviceid === 'ceilingGrid') {
                const fgwNum = Number(item.fw) / 100;
                if (isFinite(fgwNum) && fgwNum > 0) {
                    newItem.data_firstGridWidth = fgwNum;
                }
            }
            if ('fl' in item && newItem.data_deviceid === 'ceilingGrid') {
                const fglNum = Number(item.fl) / 100;
                if (isFinite(fglNum) && fglNum > 0) {
                    newItem.data_firstGridLength = fglNum;
                }
            }

            /* lt = VRC Line Type (1 = solid), gated on device support. */
            if ('lt' in item && context.allDeviceTypes[newItem.data_deviceid || '']
                && context.allDeviceTypes[newItem.data_deviceid || ''].lineTypeOption
                && Number(item.lt) === 1) {
                newItem.data_lineType = 'solid';
            }

            /* cw = wallCustomWindow's data_customWindows array — compact token format, with
             * legacy-JSON-blob fallback for pre-existing links (see decodeCustomWindowsToken). */
            if ('cw' in item && newItem.data_deviceid === 'wallCustomWindow') {
                newItem.data_customWindows = context.decodeCustomWindowsToken(item.cw);
            }

            /* rs = boxRoomPart per-room default walls (mirror of encodeRoomPartWallsDigits). */
            if ('rs' in item && newItem.data_deviceid === 'boxRoomPart') {
                context.decodeRoomPartWallsDigits(item.rs, newItem);
            }

            /* sw = boxRoomPart per-room software (0=webex 1=mtr 2=zoomRooms 3=google). */
            if ('sw' in item && newItem.data_deviceid === 'boxRoomPart') {
                const swDecoded = ['webex', 'mtr', 'zoomRooms', 'google'][parseInt(item.sw, 10)];
                if (swDecoded) newItem.data_software = swDecoded;
            }

            /* rh = per-room height ÷100 (both part types); absent = inherit the floor height. */
            if ('rh' in item && context.isRoomPart(newItem.data_deviceid)) {
                const rhNum = Number(item.rh) / 100;
                if (isFinite(rhNum) && rhNum > 0) newItem.data_roomHeight = rhNum;
            }

            /* x = wallChairs chair-on-center spacing (÷100 to unit); applies to every wallChairs variant — see context.isWallChairs(). */
            if ('x' in item && context.isWallChairs(newItem.data_deviceid)) {
                const csNum = Number(item.x) / 100;
                if (isFinite(csNum) && csNum > 0) {
                    newItem.data_chairSpacing = csNum;
                }
            }

            if ('text' in item) {
                /* Mirror of the layer/group label decode: encoder turns spaces into '+', so restore them and decodeURIComponent the rest (e.g. '%0A' newlines). */
                newItem.data_labelField = context.sanitize(
                    decodeURIComponent(String(item.text).replaceAll('+', ' '))
                );
            }

            /* Backward-compat: pre-fix WM was shared by credenza + wdText (duplicate-key bug); convert label-only zero-size credenzas back to wdText. */
            if (newItem.data_deviceid === 'credenza' && !newItem.width && !newItem.length && newItem.data_labelField) {
                newItem.data_deviceid = 'wdText';
                newItem.name = (context.allDeviceTypes.wdText && context.allDeviceTypes.wdText.name) || 'Workspace Designer Text';
            }

            newItem.id = context.randomUUID();


        }
    }

    function finishRoomFromTokens(room: ShareableUrlStateRoom, context: ShareableUrlStateContext): void {
        if (room.groups && room.groups.length) {
            room.groups.forEach(g => { g.groupMembers = []; });

            room.items.forEach(it => {
                if (!it.data_groupId) return;
                const g = room.groups.find(grp => grp.groupid === it.data_groupId);
                if (g) g.groupMembers?.push(it.id);
            });

            room.groups = room.groups.filter(g => g.groupMembers && g.groupMembers.length);
        }

        if (room.customItems && room.customItems.length) {
            room.customItems.forEach(c => { c.customItemMembers = []; });

            room.items.forEach(it => {
                if (!it.data_customItemId) return;
                const c = room.customItems.find(cit => cit.customitemid === it.data_customItemId);
                if (c) c.customItemMembers?.push(it.id);
            });

            room.customItems = room.customItems.filter(c => c.customItemMembers && c.customItemMembers.length);

            context.ensureCustomItemBaseIds(room);
        }
    }

    function applyRoomEntityToken(item: ShareableUrlStateToken, room: ShareableUrlStateRoom, context: ShareableUrlStateContext): void {
        if (item.sid === "A") {
            if ('text' in item) {
                room.name = context.sanitize(item.text);
            }

            if ('value' in item) {
                if ((item.value === '1')) {
                    room.unit = 'feet';
                }
                else if (item.value === '0') {
                    room.unit = 'meters'
                }
            }

            if ('b' in item) {
                room.room.roomWidth = Number(item.b) / 100;
            }

            if ('c' in item) {
                room.room.roomLength = Number(item.c) / 100;
            }

            if ('f' in item) {
                room.room.roomHeight = context.round(Number(item.f) / 100);
            }

            if ('e' in item) {
                if (item.e == "0") {
                    room.software = 'webex';
                } else if (item.e == '1') {
                    room.software = 'mtr';
                }
                else if (item.e == '2'){
                    room.software = 'zoomRooms';
                }
                else if (item.e == '3'){
                    room.software = 'google';
                }
            }

        }
        else if (item.sid === "B") {
            if ('value' in item) {
                let value = item.value;
                let shadeArray = value.split('');


                if (shadeArray[0] == '1') {
                    room.overlaysVisible.cameraCoverage = true;
                } else {
                    room.overlaysVisible.cameraCoverage = false;
                }

                if (shadeArray[1] == '1') {
                    room.overlaysVisible.displayDistanceCoverage = true;
                } else {
                    room.overlaysVisible.displayDistanceCoverage = false;
                }

                if (shadeArray[2] == '1') {
                    room.overlaysVisible.microphoneCoverage = true;
                } else {
                    room.overlaysVisible.microphoneCoverage = false;
                }

                if (shadeArray[3] == '1') {
                    room.overlaysVisible.gridLines = true;
                } else {
                    room.overlaysVisible.gridLines = false;
                }

                if (shadeArray[4] == '1') {
                    room.workspace.addCeiling = true;
                } else {
                    room.workspace.addCeiling = false;
                }

                if (shadeArray[5] == '1') {
                    room.workspace.removeDefaultWalls = true;
                } else {
                    room.workspace.removeDefaultWalls = false;
                }

                if (shadeArray[6] == '1') {
                    room.overlaysVisible.overlayLabels = true;
                } else {
                    room.overlaysVisible.overlayLabels = false;
                }

                if (shadeArray[7] == '1') {
                    room.overlaysVisible.speakerCoverage = true;
                } else {
                    room.overlaysVisible.speakerCoverage = false;
                }

                if (shadeArray[8] === '1') {
                    /* room.workspace.theme = 'christmas'; */
                    room.workspace.theme = 'regular';
                } else {
                    room.workspace.theme = 'regular';
                }


            }

        } else if (item.sid === "C") { /* authorVersion */
            if ('text' in item) {
                room.authorVersion = context.sanitize(item.text);
            }
        }
        else if (item.sid === "L" && 'value' in item) {
            const urlNum = parseInt(item.value, 10);
            if (!isNaN(urlNum)) {
                const visible = !('v' in item && item.v === '0');
                const locked = ('k' in item && item.k === '1');
                if (!room.layers) room.layers = context.getDefaultLayers();

                if (urlNum === 0 || urlNum === 1) {
                    const reservedId = String(urlNum);
                    const reserved = room.layers.find(l => l.layerid === reservedId);
                    if (reserved) {
                        reserved.visible = visible;
                        reserved.locked = locked;
                    }
                } else if (urlNum >= 20) {
                    const layerName = context.sanitize('text' in item ? decodeURIComponent(item.text.replaceAll('+', ' ')) : 'Layer ' + urlNum);
                    let existing = room.layers.find(l => l._urlNum === urlNum);
                    if (existing) {
                        existing.name = layerName;
                        existing.visible = visible;
                        existing.locked = locked;
                    } else {
                        room.layers.push({ name: layerName, visible: visible, locked: locked, layerid: context.randomUUID(), _urlNum: urlNum });
                    }
                }
            }
        }
        else if (item.sid === "H" && 'value' in item) {
            /* H{n}: group geometry; members from item s{n}. */
            const grpUrlNum = parseInt(item.value, 10);
            if (!isNaN(grpUrlNum) && grpUrlNum > 0) {
                context.ensureGroups(room);

                const grpName = context.sanitize(
                    'text' in item
                        ? decodeURIComponent(item.text.replaceAll('+', ' '))
                        : ''
                );

                let grpLayerId = '0';
                if ('ll' in item) {
                    const layerUrlNum = parseInt(item.ll, 10);
                    if (layerUrlNum === 1) {
                        grpLayerId = '1';
                    } else if (layerUrlNum >= 20) {
                        if (!room.layers) room.layers = context.getDefaultLayers();
                        let matchedLayer = room.layers.find(l => l._urlNum === layerUrlNum);
                        if (!matchedLayer) {
                            matchedLayer = { name: 'Layer ' + layerUrlNum, visible: true, locked: false, layerid: context.randomUUID(), _urlNum: layerUrlNum };
                            room.layers.push(matchedLayer);
                        }
                        grpLayerId = matchedLayer.layerid;
                    }
                }

                const grpRotation = ('f' in item) ? (parseInt(item.f, 10) / 10) : 0;
                const grpX = ('x' in item) ? (parseInt(item.x, 10) / 100) : 0;
                const grpY = ('y' in item) ? (parseInt(item.y, 10) / 100) : 0;
                const grpZ = ('z' in item) ? (parseInt(item.z, 10) / 100) : 0;
                const grpW = ('w' in item) ? (parseInt(item.w, 10) / 100) : 0;
                const grpH = ('h' in item) ? (parseInt(item.h, 10) / 100) : 0;

                let existingGroup = room.groups.find(g => g._urlNum === grpUrlNum);
                if (existingGroup) {
                    existingGroup.name = grpName;
                    existingGroup.data_layerId = grpLayerId;
                    existingGroup.rotation = grpRotation;
                    existingGroup.x = grpX;
                    existingGroup.y = grpY;
                    existingGroup.data_zPosition = grpZ;
                    existingGroup.width = grpW;
                    existingGroup.height = grpH;
                } else {
                    room.groups.push({
                        groupid: context.randomUUID(),
                        name: grpName,
                        data_layerId: grpLayerId,
                        x: grpX,
                        y: grpY,
                        width: grpW,
                        height: grpH,
                        rotation: grpRotation,
                        data_zPosition: grpZ,
                        groupMembers: [],
                        _urlNum: grpUrlNum,
                    });
                }
            }
        }
        else if (item.sid === "J" && 'value' in item) {
            const cUrlNum = parseInt(item.value, 10);
            if (!isNaN(cUrlNum) && cUrlNum > 0) {
                context.ensureCustomItems(room);

                const cName = context.sanitize(
                    'text' in item
                        ? decodeURIComponent(item.text.replaceAll('+', ' '))
                        : ''
                );

                let cLayerId = '0';
                if ('ll' in item) {
                    const layerUrlNum = parseInt(item.ll, 10);
                    if (layerUrlNum === 1) {
                        cLayerId = '1';
                    } else if (layerUrlNum >= 20) {
                        if (!room.layers) room.layers = context.getDefaultLayers();
                        let matchedLayer = room.layers.find(l => l._urlNum === layerUrlNum);
                        if (!matchedLayer) {
                            matchedLayer = { name: 'Layer ' + layerUrlNum, visible: true, locked: false, layerid: context.randomUUID(), _urlNum: layerUrlNum };
                            room.layers.push(matchedLayer);
                        }
                        cLayerId = matchedLayer.layerid;
                    }
                }

                const cRotation = ('f' in item) ? (parseInt(item.f, 10) / 10) : 0;
                const cX = ('x' in item) ? (parseInt(item.x, 10) / 100) : 0;
                const cY = ('y' in item) ? (parseInt(item.y, 10) / 100) : 0;
                const cZ = ('z' in item) ? (parseInt(item.z, 10) / 100) : 0;
                const cW = ('w' in item) ? (parseInt(item.w, 10) / 100) : 0;
                const cH = ('h' in item) ? (parseInt(item.h, 10) / 100) : 0;

                let existingCustomItem = room.customItems.find(c => c._urlNum === cUrlNum);
                if (existingCustomItem) {
                    existingCustomItem.name = cName;
                    existingCustomItem.data_layerId = cLayerId;
                    existingCustomItem.rotation = cRotation;
                    existingCustomItem.x = cX;
                    existingCustomItem.y = cY;
                    existingCustomItem.data_zPosition = cZ;
                    existingCustomItem.width = cW;
                    existingCustomItem.height = cH;
                } else {
                    room.customItems.push({
                        customitemid: context.randomUUID(),
                        name: cName,
                        data_layerId: cLayerId,
                        x: cX,
                        y: cY,
                        width: cW,
                        height: cH,
                        rotation: cRotation,
                        data_zPosition: cZ,
                        customItemMembers: [],
                        _urlNum: cUrlNum,
                    });
                }
            }
        }
        else if (item.sid === "D" || item.sid === "E" || item.sid === "F" || item.sid === "G") {
            const roomSurface: ShareableRoomSurfaceWall = {};
            let wall: keyof ShareableRoomSurface | undefined;

            if ('value' in item) {
                if (item.value === '0') {
                    roomSurface.type = 'regular';
                }
                else if (item.value === '1') {
                    roomSurface.type = 'glass';
                }
                else if (item.value === '2') {
                    roomSurface.type = 'window';
                }
            }

            if ('a' in item) {
                if (item.a === '0') {
                    roomSurface.acousticTreatment = false;
                }
                else if (item.a === '1') {
                    roomSurface.acousticTreatment = true;
                }
            }

            if ('b' in item) {
                if (item.b === '0') {
                    roomSurface.door = 'left';
                }
                else if (item.b === '1') {
                    roomSurface.door = 'center';
                }
                else if (item.b === '2') {
                    roomSurface.door = 'right';
                }
            }

            if (item.sid === "D") {
                wall = 'leftwall';
            } else if (item.sid === 'E') {
                wall = 'rightwall';
            } else if (item.sid === 'F') {
                wall = 'videowall';
            } else if (item.sid === 'G') {
                wall = 'backwall';
            }

            if (wall) room.roomSurfaces[wall] = roomSurface;
        }

    }

    window.VRC.io.shareableUrlState = {
        applyRoomEntityToken: applyRoomEntityToken,
        applyItemToken: applyItemToken,
        finishRoomFromTokens: finishRoomFromTokens,
    };
})();
