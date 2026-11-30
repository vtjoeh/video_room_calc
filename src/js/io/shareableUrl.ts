interface ShareableUrlToken {
    sid: string;
    value?: string;
    text?: string;
    [key: string]: string | undefined;
}

interface ShareableUrlItem extends PlacedItemRecord {
    x?: number; y?: number; width?: number; length?: number; height?: number; rotation?: number;
    data_deviceid?: string; data_zPosition?: number | string; data_diagonalInches?: number;
    data_certifiedDisplayIndex?: number; data_percentElementHeight?: number; data_aspectRatio?: number;
    data_eyeLevel?: number | string; data_speakerCalc?: string; data_speakerRadius?: number | string;
    data_speakerDeg?: number | string; data_speakerConeAngle?: number; data_speakerEarLevel?: number | string;
    data_speakerSensitivity?: number; data_speakerPower?: number; data_speakerTargetSpl?: number;
    tblRectRadius?: number; tblRectRadiusRight?: number; data_vHeight?: number | string;
    data_trapNarrowWidth?: number; data_role?: { index: number }; data_color?: { index: number };
    data_fovHidden?: boolean; data_audioHidden?: boolean; data_dispDistHidden?: boolean;
    data_tilt?: number; data_slant?: number; data_mount?: { index: number }; points?: number[];
    data_layerId?: string; data_groupId?: string; data_customItemId?: string; data_software?: string;
    data_roomHeight?: number; data_labelField?: string; data_lineWidth?: number; data_pointerSize?: number;
    data_customWindows?: unknown[]; data_chairSpacing?: number; data_radius2?: number;
    data_firstGridWidth?: number; data_firstGridLength?: number; data_gridWidth?: number;
    data_gridLength?: number; data_lineType?: string; data_fill?: string; data_opacity?: number;
    data_fontSize?: number;
}

interface ShareableUrlItemTokens {
    sid: string;
    map: Record<string, string>;
    keys: string[];
}

interface ShareableUrlContext {
    itemsOffStageId: string[];
    idKeyObj: Record<string, string | undefined>;
    round(value: number): number;
    isTextItem(deviceId?: string): boolean;
    isDimensionLine(deviceId?: string): boolean;
    deviceTypes: Record<string, CatalogDefinition & { speakerRadius?: unknown; default_fontSize?: number; default_lineWidth?: number; default_pointerSize?: number }>;
    DISCAS_DEFAULT_PERCENT_EL: number;
    DISCAS_DEFAULT_ASPECT: number;
    customItemUrlEncodeMap: Record<string, number>;
    groupUrlEncodeMap: Record<string, number>;
    layerUrlEncodeMap: Record<string, number>;
    unit: RoomUnit;
    defaultChairSpacingFeet: number;
    defaultChairSpacingMeters: number;
    isWallChairs(deviceId?: string): boolean;
    isRoomPart(deviceId?: string): boolean;
    encodeCustomWindowsCompact(windows: unknown[]): string;
    encodeRoomPartWallsDigits(item: ShareableUrlItem): string;
    hexToUrlRgb(value: string): string;
}

interface ShareableUrlEntity extends RoomEntityRecord {
    _urlNum?: number;
    groupid?: string;
    customitemid?: string;
    x?: LooseMeasurement; y?: LooseMeasurement; width?: LooseMeasurement; height?: LooseMeasurement; rotation?: LooseMeasurement;
    data_zPosition?: LooseMeasurement; data_layerId?: string; name?: string; visible?: boolean; locked?: boolean;
}

interface ShareableUrlLayer extends VrcLayerRecord {}

interface ShareableRoomSurface {
    leftwall?: ShareableRoomSurfaceWall;
    rightwall?: ShareableRoomSurfaceWall;
    videowall?: ShareableRoomSurfaceWall;
    backwall?: ShareableRoomSurfaceWall;
}

interface ShareableRoomHeader {
    unit: RoomUnit;
    roomWidth: LooseMeasurement;
    roomLength: LooseMeasurement;
    roomHeight?: LooseMeasurement;
    software?: string;
    name?: string;
    shading: string;
    authorVersion?: string;
}

interface ShareableRoomSurfaceWall {
    type?: string;
    acousticTreatment?: boolean;
    door?: string;
}

interface VrcShareableUrlApi {
    parseTokens(parameters: string, onRepeat?: () => void): ShareableUrlToken[];
    encodeItem(item: ShareableUrlItem, prevTokens: ShareableUrlItemTokens | null | undefined, context: ShareableUrlContext): { str: string; tokens: ShareableUrlItemTokens | null };
    encodeRoomEntityBlocks(
        layers: ShareableUrlLayer[] | undefined,
        groups: ShareableUrlEntity[] | undefined,
        customItems: ShareableUrlEntity[] | undefined,
        items: ShareableUrlItem[],
        offsetX: number,
        offsetY: number
    ): { str: string; layerMap: Record<string, number>; groupMap: Record<string, number>; customItemMap: Record<string, number> };
    encodeRoomSurfaceBlocks(roomSurfaces: ShareableRoomSurface | undefined): string;
    encodeRoomHeader(room: ShareableRoomHeader): string;
}

(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function parseTokens(parameters: string, onRepeat?: () => void): ShareableUrlToken[] {
        const output: ShareableUrlToken[] = [];

        function isUpperCaseLetter(character: string): boolean {
            return /[A-Z_]/.test(character);
        }

        function isLowerCaseLetter(character: string): boolean {
            return /[a-z]/.test(character);
        }

        function isNumberLike(character: string): boolean {   /* includes numbers and version numbers.  For example: 2, 0.05, -2, 0.1.1.2 or a series of numbers separarted by a space*/
            return /[\-.0-9+ ]/.test(character);
        }

        let i = 0;

        let objCount = 0;

        const charType = {
            Start: "Start",
            CapLetter: "CapLetter",
            CapNum: "CapNum",
            LowLetter: "LowLetter",
            LowNum: "LowNum",
            OpenTilde: "OpenTilde",
            BetweenTilde: "BetweenTilde",
            EndTilde: "EndTilde",
            OpenLowLetterTilde: "OpenLowLetterTilde",
            BetweenLowLetterTilde: "BetweenLowLetterTilde",
            EndLowLetterTilde: "EndLowLetterTilde"
        }

        let lastCharType: string = charType.Start;

        let strBldrLowerCase = '';

        let lowerCaseLetters = '';

        while (i < parameters.length) {
            let char = parameters[i];
            if (char === '_' && (lastCharType != charType.BetweenTilde) && (lastCharType != charType.BetweenLowLetterTilde)) {  /* represents a repeat of the last Capital Letter used. Must also exclude BetweenLowLetterTilde (the cw~<JSON>~ blob's state) — a literal underscore inside the blob (e.g. "data_fill", "data_opacity") would otherwise be misread as the shorthand and clone/split the item mid-blob, corrupting the parse into multiple bogus items (confirmed live: 1 wallCustomWindow -> 2 duplicates + a phantom stageFloor). */
                deleteBlankDotKeys(output[objCount]);
                if (onRepeat) onRepeat();
                output.push(structuredClone(output[objCount]));
                objCount += 1;
                lastCharType = charType.CapLetter;
            }
            else if (lastCharType === charType.Start) {
                if (isUpperCaseLetter(char)) {
                    output.push({ "sid": char });
                    lastCharType = charType.CapLetter;
                } else {
                    console.error('Error parsing Short XY Parameter.  lastChar === chartType.Start but next character is not UpperCase.  Current character: ', char);
                }
            }
            else if (isUpperCaseLetter(char) && lastCharType === charType.CapLetter) {
                output[objCount].sid = (output[objCount].sid || '') + char;
                lastCharType = charType.CapLetter;
            }
            else if (isNumberLike(char) && lastCharType === charType.CapLetter) {
                output[objCount].value = char;
                lastCharType = charType.CapNum;
            }
            else if (isNumberLike(char) && lastCharType === charType.CapNum) {
                output[objCount].value = (output[objCount].value || '') + char;
                lastCharType = charType.CapNum;
            }
            else if (isLowerCaseLetter(char) && lastCharType != charType.LowLetter && lastCharType != charType.BetweenTilde && lastCharType != charType.OpenTilde && lastCharType != charType.OpenLowLetterTilde && lastCharType != charType.BetweenLowLetterTilde) {

                strBldrLowerCase = char;
                lastCharType = charType.LowLetter;
            }
            else if (isLowerCaseLetter(char) && lastCharType === charType.LowLetter) {

                strBldrLowerCase += char;
                lastCharType = charType.LowLetter;
            }
            else if (isNumberLike(char) && lastCharType === charType.LowLetter) {
                lowerCaseLetters = strBldrLowerCase;
                strBldrLowerCase = '';
                output[objCount][lowerCaseLetters] = char;
                lastCharType = charType.LowNum;
            }
            else if (isNumberLike(char) && lastCharType === charType.LowNum) {
                output[objCount][lowerCaseLetters] = (output[objCount][lowerCaseLetters] || '') + char;
                lastCharType = charType.LowNum;
            }
            else if (char === '~' && lastCharType === charType.LowLetter) {
                lastCharType = charType.OpenLowLetterTilde;

            }
            else if (char === '~' && lastCharType != charType.BetweenTilde && lastCharType != charType.BetweenLowLetterTilde && lastCharType != charType.OpenTilde && lastCharType != charType.OpenLowLetterTilde) {
                lastCharType = charType.OpenTilde;

            }
            else if (lastCharType === charType.OpenLowLetterTilde && char != '~') {
                lowerCaseLetters = strBldrLowerCase;
                strBldrLowerCase = '';
                output[objCount][lowerCaseLetters] = char;
                lastCharType = charType.BetweenLowLetterTilde;

            }
            else if (lastCharType === charType.OpenTilde && char != '~') {
                output[objCount].text = char;
                lastCharType = charType.BetweenTilde;

            }
            else if (lastCharType === charType.BetweenLowLetterTilde && char != '~') {
                output[objCount][lowerCaseLetters] = (output[objCount][lowerCaseLetters] || '') + char;
                lastCharType = charType.BetweenLowLetterTilde;

            }
            else if (lastCharType === charType.BetweenTilde && char != '~') {
                output[objCount].text = (output[objCount].text || '') + char;
                lastCharType = charType.BetweenTilde;

            }
            else if ((lastCharType === charType.OpenLowLetterTilde || lastCharType === charType.OpenTilde) && char === '~') {
                output[objCount].text = "";
                lastCharType = charType.EndTilde;

            }
            else if ((lastCharType === charType.BetweenTilde || lastCharType === charType.BetweenLowLetterTilde) && char === '~') {
                lastCharType = charType.EndTilde;

            }
            else if (isUpperCaseLetter(char) && lastCharType != charType.CapLetter && lastCharType != charType.BetweenTilde && lastCharType != charType.BetweenLowLetterTilde) {

                if (Object.keys(output[objCount]).length === 1) {
                    output[objCount].value = strBldrLowerCase;
                    strBldrLowerCase = '';
                }
                output.push({ "sid": char });
                objCount += 1;
                lastCharType = charType.CapLetter;
            }
            if ((parameters.length - 1) === i && Object.keys(output[objCount]).length === 1) {
                output[objCount].value = strBldrLowerCase;
            }

            i += 1;


        }

        deleteBlankDotKeys(output[objCount]);

        /* deleteBlankDotKeys: t==='.' sentinel (was assignment bug). */
        function deleteBlankDotKeys(outputObj: ShareableUrlToken | undefined): void {

            if (!outputObj) return;

            if (outputObj.t === '.') {
                delete outputObj.t;
                delete outputObj.text;
            }

            for (const [key, value] of Object.entries(outputObj)) {
                if (value === '.') {
                    delete outputObj[key];

                }
            }
        }

        return output;
    }

function encodeItem(item: ShareableUrlItem, prevTokens: ShareableUrlItemTokens | null | undefined, context: ShareableUrlContext): { str: string; tokens: ShareableUrlItemTokens | null } {
    if (context.itemsOffStageId.includes(item.id)) {
        return { str: '', tokens: null };
    }

    /* Ordered attribute fragments: `value` (x) is the bare-number first fragment, others carry a letter prefix. The `_` repeat diff re-emits only fragments that differ from the previous same-type item. */
    const frags: Array<{ key: string; str: string }> = [];
    function add(key: string, str: string): void { frags.push({ key: key, str: str }); }

    const deviceId = item.data_deviceid ?? '';
    const sid = context.idKeyObj[deviceId] ?? '';

    if ('x' in item) {
        add('value', String(Math.round(Number(item.x) * 100)));
    }

    if ('y' in item) {
        add('a', 'a' + Math.round(context.round(Number(item.y)) * 100));
    }

    if ('data_zPosition' in item) {
        if (item.data_zPosition != "") {
            add('b', 'b' + Math.round(context.round(Number(item.data_zPosition)) * 100));
        }
    }

    /* wdText/vrcText auto-size from their inner Konva.Text + data_fontSize, so omit stored width/height from the URL (backfilled by canvasToJson on save). */
    if ('width' in item && item.width && item.data_deviceid != 'pathShape' && item.data_deviceid != 'polyRoom' && !context.isTextItem(item.data_deviceid)) {
        add('c', 'c' + Math.round(context.round(Number(item.width)) * 100));
    }

    if ('length' in item && item.length && item.data_deviceid != 'pathShape' && item.data_deviceid != 'polyRoom' && !context.isTextItem(item.data_deviceid)) {
        add('d', 'd' + Math.round(context.round(Number(item.length)) * 100));
    }

    if ('height' in item && item.data_deviceid != 'tblSchoolDesk' && item.height && !context.isTextItem(item.data_deviceid)) { /* tblSchoolDesk has a set length of 0.59m and does not need to be saved in the URL */
        add('e', 'e' + Math.round(context.round(Number(item.height)) * 100));
    }

    if ('rotation' in item) {
        let rotation = Math.round(Number(item.rotation));
        if (rotation != 0) {
            add('f', 'f' + Math.round(context.round(Number(item.rotation)) * 10));
        }
    }

    /* certifiedDisplay size is derivable from its catalogue index, so skip the redundant `g` and store the index under the 2-char `cd` code (parsed like the `ll` layer code). */
    if (item.data_diagonalInches != null && item.data_deviceid !== 'certifiedDisplay') {
        add('g', 'g' + item.data_diagonalInches);
    }

    if (item.data_deviceid === 'certifiedDisplay' && item.data_certifiedDisplayIndex != null) {
        add('cd', 'cd' + item.data_certifiedDisplayIndex);
    }

    /* displayCustom DISCAS inputs — 2-char codes (parsed like `ll`/`cd`), only non-defaults emitted.
     * pe = %EH x10, ar = aspect x100, el = eye level x100 (current unit). */
    if (item.data_deviceid === 'displayCustom') {
        if (item.data_percentElementHeight != null && Math.abs(Number(item.data_percentElementHeight) - context.DISCAS_DEFAULT_PERCENT_EL) > 0.001) {
            add('pe', 'pe' + Math.round(Number(item.data_percentElementHeight) * 10));
        }
        if (item.data_aspectRatio != null && Math.abs(item.data_aspectRatio - context.DISCAS_DEFAULT_ASPECT) > 0.001) {
            add('ar', 'ar' + Math.round(Number(item.data_aspectRatio) * 100));
        }
        if (item.data_eyeLevel != null && item.data_eyeLevel !== '') {
            add('el', 'el' + Math.round(Number(item.data_eyeLevel) * 100));
        }
    }

    /* Speaker Reach inputs — 2-char codes (parsed like `ll`/`cd`), only stored (non-default) values emitted.
     * sm = calc method (1=cone, 2=spl), sr = radius x100 (current unit), sg = deg x10,
     * sn = cone angle x10, sh = ear level x100 (current unit), sq = sensitivity x10,
     * sw = power x10, st = target SPL x10. */
    {
        const spkrDev = context.deviceTypes[item.data_deviceid ?? ''];
        if (spkrDev && ('speakerRadius' in spkrDev)) {
            if (item.data_speakerCalc === 'cone') add('sm', 'sm1');
            else if (item.data_speakerCalc === 'spl') add('sm', 'sm2');
            if (item.data_speakerRadius != null && item.data_speakerRadius !== '') {
                add('sr', 'sr' + Math.round(Number(item.data_speakerRadius) * 100));
            }
            if (item.data_speakerDeg != null && item.data_speakerDeg !== '') {
                add('sg', 'sg' + Math.round(Number(item.data_speakerDeg) * 10));
            }
            if (item.data_speakerConeAngle != null) {
                add('sn', 'sn' + Math.round(item.data_speakerConeAngle * 10));
            }
            if (item.data_speakerEarLevel != null && item.data_speakerEarLevel !== '') {
                add('sh', 'sh' + Math.round(Number(item.data_speakerEarLevel) * 100));
            }
            if (item.data_speakerSensitivity != null) {
                add('sq', 'sq' + Math.round(item.data_speakerSensitivity * 10));
            }
            if (item.data_speakerPower != null) {
                add('sw', 'sw' + Math.round(item.data_speakerPower * 10));
            }
            if (item.data_speakerTargetSpl != null) {
                add('st', 'st' + Math.round(item.data_speakerTargetSpl * 10));
            }
        }
    }

    if ('tblRectRadius' in item && item.data_deviceid != 'tblSchoolDesk' && item.data_deviceid != 'tblDesk') { /* tblSchoolDesk tblRectRadius and tblRectRadiusRight are set and don't need to be in the URL */
        add('h', 'h' + Math.round(context.round(Number(item.tblRectRadius)) * 100));
    }

    if ('tblRectRadiusRight' in item && item.data_deviceid != 'tblSchoolDesk' && item.data_deviceid != 'tblDesk') {
        add('i', 'i' + Math.round(context.round(Number(item.tblRectRadiusRight)) * 100));
    }

    if ('data_vHeight' in item) {
        if (item.data_vHeight) {
            add('j', 'j' + Math.round(context.round(Number(item.data_vHeight)) * 100));
        }
    }

    if ('data_trapNarrowWidth' in item) {
        if (item.data_trapNarrowWidth && !isNaN(item.data_trapNarrowWidth)) {
            add('k', 'k' + Math.round(context.round(Number(item.data_trapNarrowWidth)) * 100));
        }
    }

    /* don't store non-default data_role index */
    if ('data_role' in item && item.data_role) {
        let place = item.data_role.index - 1;
        if (place > -1) {
            add('l', 'l' + place);
        }
    }

    if ('data_color' in item && item.data_color) {
        let place = item.data_color.index - 1;
        if (place > -1) {
            add('m', 'm' + place);
        }
    }

    let hiddenShading = 0;
    if (item.data_fovHidden) hiddenShading += 1;
    if (item.data_audioHidden) hiddenShading += 2;
    if (item.data_dispDistHidden) hiddenShading += 4;
    if (hiddenShading != 0) {
        add('n', 'n' + hiddenShading);
    }

    if ('data_tilt' in item) {
        let tilt = Math.round(Number(item.data_tilt));
        if (tilt != 0) {
            add('o', 'o' + Math.round(context.round(Number(item.data_tilt)) * 10));
        }
    }

    if ('data_slant' in item) {
        let slant = Math.round(Number(item.data_slant));
        if (slant != 0) {
            add('p', 'p' + Math.round(context.round(Number(item.data_slant)) * 10));
        }
    }

    if ('data_mount' in item && item.data_mount) {
        let place = item.data_mount.index - 1;
        if (place > -1) {
            add('q', 'q' + place);
        }
    }

    if (item.points && item.points.length > 0) {

        const points = item.points.map((point: number) => {
            return Math.round(context.round(point) * 100)
        });

        add('r', 'r' + points.join(' '));
    }

    /* Group/CustomItem members inherit bundle layer — skip per-item ll. */
    const itemHasGroupRef = item.data_groupId !== undefined && context.groupUrlEncodeMap[item.data_groupId] != null;
    const itemHasCustomItemRef = item.data_customItemId !== undefined && context.customItemUrlEncodeMap[item.data_customItemId] != null;
    const groupId = item.data_groupId;
    const customItemId = item.data_customItemId;

    /* encode layer reference: ll1 for Ceiling, ll20+ for custom layers; skip Default (ll0 not needed) */
    if (!itemHasGroupRef && !itemHasCustomItemRef && 'data_layerId' in item && item.data_layerId && item.data_layerId !== '0') {
        if (item.data_layerId === '1') {
            add('ll', 'll1');
        } else if (context.layerUrlEncodeMap[item.data_layerId] != null) {
            add('ll', 'll' + context.layerUrlEncodeMap[item.data_layerId]);
        }
    }

    if (itemHasGroupRef) {
        add('s', 's' + context.groupUrlEncodeMap[groupId ?? '']);
    }

    if (itemHasCustomItemRef) {
        add('t', 't' + context.customItemUrlEncodeMap[customItemId ?? '']);
    }

    /* u=RGB triple (9 digits); v=opacity×100 (omit at 1.0). */
    if (item.data_fill) {
        add('u', 'u' + context.hexToUrlRgb(item.data_fill));
    }
    if (item.data_opacity != null && Number(item.data_opacity) !== 1) {
        const opacityNum = Number(item.data_opacity);
        if (!isNaN(opacityNum) && opacityNum >= 0 && opacityNum < 1) {
            add('v', 'v' + Math.round(opacityNum * 100));
        }
    }

    /* w = wdText/vrcText/dimensionLine font size; omitted when equal to the device-def default. */
    if ((context.isTextItem(item.data_deviceid) || context.isDimensionLine(item.data_deviceid)) && item.data_fontSize != null) {
        const __fsNum = Number(item.data_fontSize);
        const __deviceDef = context.deviceTypes[deviceId];
        const __fsDefault = (__deviceDef && __deviceDef.default_fontSize) || (context.isDimensionLine(item.data_deviceid) ? 10 : 20);
        if (!isNaN(__fsNum) && __fsNum > 0 && __fsNum !== __fsDefault) {
            add('w', 'w' + Math.round(__fsNum));
        }
    }

    /* y = dimensionLine line width, z = pointer size (unit-agnostic WD pt-like units, 1 ≈ 0.01 m); both omitted when equal to the device-def default (2 / 10). */
    if (context.isDimensionLine(item.data_deviceid)) {
        const __deviceDef = context.deviceTypes['dimensionLine'] || {};
        if (item.data_lineWidth != null) {
            const __lwNum = Number(item.data_lineWidth);
            const __lwDefault = __deviceDef.default_lineWidth || 2;
            if (!isNaN(__lwNum) && __lwNum > 0 && __lwNum !== __lwDefault) {
                add('y', 'y' + Math.round(__lwNum));
            }
        }
        if (item.data_pointerSize != null) {
            const __psNum = Number(item.data_pointerSize);
            const __psDefault = __deviceDef.default_pointerSize || 10;
            if (!isNaN(__psNum) && __psNum > 0 && __psNum !== __psDefault) {
                add('z', 'z' + Math.round(__psNum));
            }
        }
    }

    /* x = wallChairs chair-on-center spacing (×100); emitted only when it differs from the unit-mode default (computed inline from DEFAULT_CHAIR_SPACING_*). */
    if (context.isWallChairs(item.data_deviceid) && item.data_chairSpacing != null) {
        const __csNum = Number(item.data_chairSpacing);
        if (isFinite(__csNum) && __csNum > 0) {
            const __csDefault100 = (context.unit === 'feet')
                ? Math.round(context.defaultChairSpacingFeet * 100)
                : Math.round(context.defaultChairSpacingMeters * 100);
            const __cs100 = Math.round(context.round(__csNum) * 100);
            if (__cs100 !== __csDefault100) {
                add('x', 'x' + __cs100);
            }
        }
    }

    if (item.data_deviceid === 'cone' && item.data_radius2 != null) {
        const __r2Num = Number(item.data_radius2);
        if (isFinite(__r2Num) && __r2Num >= 0) {
            add('y', 'y' + Math.round(context.round(__r2Num) * 100));
        }
    }

    /* ceilingGrid tile dimensions — 2-char codes gw / gl (×100) plus first-tile fw / fl, gated on deviceid. */
    if (item.data_deviceid === 'ceilingGrid') {
        if (item.data_firstGridWidth != null) {
            const __fgwNum = Number(item.data_firstGridWidth);
            if (isFinite(__fgwNum) && __fgwNum > 0) {
                add('fw', 'fw' + Math.round(context.round(__fgwNum) * 100));
            }
        }
        if (item.data_firstGridLength != null) {
            const __fglNum = Number(item.data_firstGridLength);
            if (isFinite(__fglNum) && __fglNum > 0) {
                add('fl', 'fl' + Math.round(context.round(__fglNum) * 100));
            }
        }
        if (item.data_gridWidth != null) {
            const __gwNum = Number(item.data_gridWidth);
            if (isFinite(__gwNum) && __gwNum >= 0) {
                add('gw', 'gw' + Math.round(context.round(__gwNum) * 100));
            }
        }
        if (item.data_gridLength != null) {
            const __glNum = Number(item.data_gridLength);
            if (isFinite(__glNum) && __glNum >= 0) {
                add('gl', 'gl' + Math.round(context.round(__glNum) * 100));
            }
        }
    }

    /* lt = VRC Line Type (1 = solid); dotted is the default and stays implicit. */
    if (item.data_lineType === 'solid') {
        add('lt', 'lt1');
    }

    /* cw = whole data_customWindows array as one tilde-wrapped compact token. */
    if (item.data_deviceid === 'wallCustomWindow' && Array.isArray(item.data_customWindows) && item.data_customWindows.length > 0) {
        add('cw', 'cw~' + context.encodeCustomWindowsCompact(item.data_customWindows) + '~');
    }

    /* rs = boxRoomPart per-room default walls; persists wall types through URL round trips. */
    if (item.data_deviceid === 'boxRoomPart') {
        const rsDigits = context.encodeRoomPartWallsDigits(item);
        if (rsDigits) add('rs', 'rs' + rsDigits);

        /* sw = per-room software (same digit mapping as the room-level e code). */
        const swIndex = ['webex', 'mtr', 'zoomRooms', 'google'].indexOf(item.data_software ?? '');
        if (swIndex > -1) add('sw', 'sw' + swIndex);
    }

    /* rh = per-room height ×100 (mirror of the room-level f code), BOTH part types; absent = inherit the floor height. */
    if (context.isRoomPart(deviceId) && item.data_roomHeight !== undefined && item.data_roomHeight > 0) {
        add('rh', 'rh' + Math.round(item.data_roomHeight * 100));
    }

    if ('data_labelField' in item) {
        if (item.data_labelField && item.data_labelField.trim() !== '{}') {
            add('text', '~' + encodeURIComponent(item.data_labelField.replace(/^[\s_]+|[\s_]+$/g, '')).replaceAll('%20', '+') + '~');
        }
    }

    const map: Record<string, string> = {};
    frags.forEach(f => { map[f.key] = f.str; });
    const keys = frags.map(f => f.key);
    const tokens = { sid: sid, map: map, keys: keys };
    const fullStr = sid + frags.map(f => f.str).join('');

    /* `_` repeat diff vs the previous same-type item: `_` can add/override but not remove attributes, so it's used only when no attribute is dropped — except a lone dropped `f` (rotation), which emits `f0`. */
    if (prevTokens && prevTokens.sid === sid) {
        const dropped = prevTokens.keys.filter(k => !(k in map));
        if (dropped.length === 0 || (dropped.length === 1 && dropped[0] === 'f')) {
            let diff = '_';
            frags.forEach(f => {
                if (prevTokens.map[f.key] !== f.str) diff += f.str;
            });
            if (dropped.length === 1) diff += 'f0';
            return { str: diff, tokens: tokens };
        }
    }

    return { str: fullStr, tokens: tokens };
}

function encodeRoomEntityBlocks(
    layers: ShareableUrlLayer[] | undefined,
    groups: ShareableUrlEntity[] | undefined,
    customItems: ShareableUrlEntity[] | undefined,
    items: ShareableUrlItem[],
    offsetX: number,
    offsetY: number
): { str: string; layerMap: Record<string, number>; groupMap: Record<string, number>; customItemMap: Record<string, number> } {
    let str = '';
    const layerUrlEncodeMap: Record<string, number> = {};
    const groupUrlEncodeMap: Record<string, number> = {};
    const customItemUrlEncodeMap: Record<string, number> = {};

    /* Reserved layers are omitted when they retain the parser's defaults. */
    if (layers) {
        layers.forEach(layer => {
            if (layer.layerid === '0' || layer.layerid === '1') {
                if (!layer.visible || layer.locked) {
                    let layerStr = 'L' + layer.layerid;
                    if (!layer.visible) layerStr += 'v0';
                    if (layer.locked) layerStr += 'k1';
                    str += layerStr;
                }
            }
        });
    }

    /* Custom layers use consecutive URL numbers beginning at 20. */
    let urlLayerNum = 20;
    if (layers && layers.length > 2) {
        layers.forEach(layer => {
            if (layer.layerid !== '0' && layer.layerid !== '1') {
                layerUrlEncodeMap[layer.layerid] = urlLayerNum;
                let layerStr = 'L' + urlLayerNum;
                if (!layer.visible) layerStr += 'v0';
                if (layer.locked) layerStr += 'k1';
                layerStr += '~' + encodeURIComponent(String(layer.name)).replaceAll('%20', '+') + '~';
                str += layerStr;
                urlLayerNum++;
            }
        });
    }

    const groupsWithMembers = new Set();
    items.forEach(item => {
        if (item.data_groupId) groupsWithMembers.add(item.data_groupId);
    });
    let urlGroupNum = 1;
    if (groups && groups.length) {
        groups.forEach(group => {
            if (!groupsWithMembers.has(group.groupid)) return;
            if (!group.groupid) return;
            groupUrlEncodeMap[group.groupid] = urlGroupNum;
            let groupStr = 'H' + urlGroupNum;
            groupStr += 'x' + Math.round((Number(group.x || 0) - offsetX) * 100);
            if (group.y) groupStr += 'y' + Math.round((Number(group.y) - offsetY) * 100);
            if (group.data_zPosition) groupStr += 'z' + Math.round(Number(group.data_zPosition) * 100);
            groupStr += 'w' + Math.round(Number(group.width || 0) * 100);
            if (group.height) groupStr += 'h' + Math.round(Number(group.height) * 100);
            if (group.data_layerId && group.data_layerId !== '0') {
                if (group.data_layerId === '1') {
                    groupStr += 'll1';
                } else if (layerUrlEncodeMap[group.data_layerId] != null) {
                    groupStr += 'll' + layerUrlEncodeMap[group.data_layerId];
                }
            }
            if (group.rotation) groupStr += 'f' + Math.round(Number(group.rotation) * 10);
            const safeName = group.name && group.name.trim() ? group.name : '';
            groupStr += '~' + encodeURIComponent(safeName).replaceAll('%20', '+') + '~';
            str += groupStr;
            urlGroupNum++;
        });
    }

    const customItemsWithMembers = new Set();
    items.forEach(item => {
        if (item.data_customItemId) customItemsWithMembers.add(item.data_customItemId);
    });
    let urlCustomItemNum = 1;
    if (customItems && customItems.length) {
        customItems.forEach(customItem => {
            if (!customItemsWithMembers.has(customItem.customitemid)) return;
            if (!customItem.customitemid) return;
            customItemUrlEncodeMap[customItem.customitemid] = urlCustomItemNum;
            let customItemStr = 'J' + urlCustomItemNum;
            customItemStr += 'x' + Math.round((Number(customItem.x || 0) - offsetX) * 100);
            if (customItem.y) customItemStr += 'y' + Math.round((Number(customItem.y) - offsetY) * 100);
            if (customItem.data_zPosition) customItemStr += 'z' + Math.round(Number(customItem.data_zPosition) * 100);
            customItemStr += 'w' + Math.round(Number(customItem.width || 0) * 100);
            if (customItem.height) customItemStr += 'h' + Math.round(Number(customItem.height) * 100);
            if (customItem.data_layerId && customItem.data_layerId !== '0') {
                if (customItem.data_layerId === '1') {
                    customItemStr += 'll1';
                } else if (layerUrlEncodeMap[customItem.data_layerId] != null) {
                    customItemStr += 'll' + layerUrlEncodeMap[customItem.data_layerId];
                }
            }
            if (customItem.rotation) customItemStr += 'f' + Math.round(Number(customItem.rotation) * 10);
            const safeName = customItem.name && customItem.name.trim() ? customItem.name : '';
            customItemStr += '~' + encodeURIComponent(safeName).replaceAll('%20', '+') + '~';
            str += customItemStr;
            urlCustomItemNum++;
        });
    }

    return {
        str: str,
        layerMap: layerUrlEncodeMap,
        groupMap: groupUrlEncodeMap,
        customItemMap: customItemUrlEncodeMap,
    };
}

function encodeRoomSurfaceBlocks(roomSurfaces: ShareableRoomSurface | undefined): string {
    if (!roomSurfaces) return '';
    let str = '';
    const wallPrefixes = { leftwall: 'D', rightwall: 'E', videowall: 'F', backwall: 'G' } as const;
    (Object.keys(wallPrefixes) as Array<keyof ShareableRoomSurface>).forEach(wall => {
        let wallStr = '';
        const surface = roomSurfaces[wall];
        if (surface) {
            if ('type' in surface) {
                if (surface.type === 'regular') {
                    wallStr += '0';
                } else if (surface.type === 'glass') {
                    wallStr += '1';
                } else if (surface.type === 'window') {
                    wallStr += '2';
                } else {
                    wallStr += '0';
                }
            }

            if ('acousticTreatment' in surface) {
                if (surface.acousticTreatment === true) {
                    wallStr += 'a1';
                }
            }

            if ('door' in surface && surface.door != 'none') {
                wallStr += 'b';
                if (surface.door === 'left') {
                    wallStr += '0';
                } else if (surface.door === 'center') {
                    wallStr += '1';
                } else if (surface.door === 'right') {
                    wallStr += '2';
                } else {
                    wallStr += '1';
                }
            }

            if (wallStr !== '0') {
                str += wallPrefixes[wall] + wallStr;
            }
        }
    });
    return str;
}

function encodeRoomHeader(room: ShareableRoomHeader): string {
    let str = `A${room.unit == 'feet' ? '1' : '0'}`;
    str += `b${Math.round(Number(room.roomWidth) * 100)}c${Math.round(Number(room.roomLength) * 100)}`;

    if (room.software === 'webex') {
        str += 'e0';
    } else if (room.software === 'mtr') {
        str += 'e1';
    } else if (room.software === 'zoomRooms') {
        str += 'e2';
    } else if (room.software === 'google') {
        str += 'e3';
    }

    if (!(room.roomHeight == 0 || room.roomHeight == '' || room.roomHeight == null)) {
        str += 'f' + Math.round(Number(room.roomHeight) * 100);
    }

    const roomName = room.name || '';
    str += `${roomName == '' ? '' : '~' + encodeURIComponent(roomName.replace(/^[\s_]+|[\s_]+$/g, '')).replaceAll('%20', '+') + '~'}`;
    str += room.shading;
    str += `${room.authorVersion == '' ? '' : 'C~' + encodeURIComponent(String(room.authorVersion)).replaceAll('%20', '+') + '~'}`;
    return str;
}

    window.VRC.io.shareableUrl = {
        parseTokens: parseTokens,
        encodeItem: encodeItem,
        encodeRoomEntityBlocks: encodeRoomEntityBlocks,
        encodeRoomSurfaceBlocks: encodeRoomSurfaceBlocks,
        encodeRoomHeader: encodeRoomHeader,
    };
})();
