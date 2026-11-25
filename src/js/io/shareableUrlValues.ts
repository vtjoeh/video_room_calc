type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | undefined {
    return typeof value === 'object' && value !== null ? value as UnknownRecord : undefined;
}

function property(value: unknown, key: string): unknown {
    if (value === null || value === undefined) return undefined;
    return Object(value)[key] as unknown;
}

function parsePoints(itemPoints: string): number[] {
    return itemPoints.split(' ').map(point => Number(point) / 100);
}

function encodeRoomPartWallsDigits(item: UnknownRecord): string {
    const typeDigit: Record<string, string> = { regular: '0', glass: '1', window: '2' };
    const order = ['leftwall', 'videowall', 'rightwall', 'backwall'];
    let digits = '1';
    for (const wallName of order) {
        const surfaces = asRecord(item.data_roomSurfaces);
        const surface = asRecord(surfaces?.[wallName]);
        digits += (typeDigit[String(surface?.type)] || '0') + (surface?.acousticTreatment ? '1' : '0');
    }
    const workspace = asRecord(item.data_workspace);
    digits += workspace?.removeDefaultWalls ? '1' : '0';
    return digits === '1010000000' ? '' : digits;
}

function decodeRoomPartWallsDigits(value: unknown, newItem: UnknownRecord): void {
    const digits = String(value);
    if (!/^1([0-2][01]){4}[01]$/.test(digits)) return;
    const digitType: Record<string, string> = { '0': 'regular', '1': 'glass', '2': 'window' };
    const order = ['leftwall', 'videowall', 'rightwall', 'backwall'];
    const surfaces: UnknownRecord = {};
    order.forEach((wallName, i) => {
        surfaces[wallName] = {
            type: digitType[digits[1 + i * 2]],
            acousticTreatment: digits[2 + i * 2] === '1',
        };
    });
    newItem.data_roomSurfaces = surfaces;
    newItem.data_workspace = { removeDefaultWalls: digits[9] === '1' };
}

let hexToUrlRgbCache = new Map<string, string>();
function hexToUrlRgb(hex: unknown): string {
    if (!hex || typeof hex !== 'string') return '255255255';
    const cached = hexToUrlRgbCache.get(hex);
    if (cached) return cached;
    let h = hex.trim().replace(/^#/, '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return '255255255';
    const r = parseInt(h.substring(0, 2), 16);
    const g = parseInt(h.substring(2, 4), 16);
    const b = parseInt(h.substring(4, 6), 16);
    const result = String(r).padStart(3, '0') + String(g).padStart(3, '0') + String(b).padStart(3, '0');
    hexToUrlRgbCache.set(hex, result);
    return result;
}

function urlRgbToHex(rgb9: unknown): string {
    if (typeof rgb9 !== 'string' || rgb9.length !== 9 || !/^\d{9}$/.test(rgb9)) return '#FFFFFF';
    const r = Math.min(255, Math.max(0, parseInt(rgb9.substring(0, 3), 10)));
    const g = Math.min(255, Math.max(0, parseInt(rgb9.substring(3, 6), 10)));
    const b = Math.min(255, Math.max(0, parseInt(rgb9.substring(6, 9), 10)));
    return '#' + r.toString(16).padStart(2, '0').toUpperCase()
        + g.toString(16).padStart(2, '0').toUpperCase()
        + b.toString(16).padStart(2, '0').toUpperCase();
}

const CUSTOM_WINDOW_DEFAULT_FILL = '#2FA6C0';
const CUSTOM_WINDOW_DEFAULT_OPACITY = 0.15;

function encodeCustomWindowsCompact(windows: unknown): string {
    if (!Array.isArray(windows)) return '';
    return windows.map((window: unknown) => {
        const type = property(window, 'type');
        const isDoor = type === 'doorFrame';
        const typeChar = isDoor ? 'D' : (type === 'windowFrame' ? 'F' : 'W');
        let output = typeChar + Math.round((Number(property(window, 'distFromLeft')) || 0) * 100);
        output += 'c' + Math.round((Number(property(window, 'width')) || 0) * 100);
        output += 'e' + Math.round((Number(property(window, 'height')) || 0) * 100);
        if (!isDoor) output += 'b' + Math.round((Number(property(window, 'baseZ')) || 0) * 100);
        if (type === 'window') {
            const rawFill = property(window, 'data_fill');
            const fill = rawFill || CUSTOM_WINDOW_DEFAULT_FILL;
            if (typeof fill !== 'string') throw new TypeError('Custom window fill must be a string.');
            const fillHex = fill.toUpperCase();
            if (fillHex !== CUSTOM_WINDOW_DEFAULT_FILL.toUpperCase()) output += 'u' + hexToUrlRgb(fillHex);
            const rawOpacity = property(window, 'data_opacity');
            const opacity = rawOpacity != null ? Number(rawOpacity) : CUSTOM_WINDOW_DEFAULT_OPACITY;
            if (Math.abs(opacity - CUSTOM_WINDOW_DEFAULT_OPACITY) > 0.001) {
                output += 'v' + Math.round(opacity * 100);
            }
        }
        return output;
    }).join('');
}

function decodeCustomWindowsToken(raw: unknown, randomUUID: () => string): unknown[] {
    let decoded: string;
    try {
        decoded = decodeURIComponent(String(raw).replaceAll('+', ' '));
    } catch {
        return [];
    }
    if (decoded.startsWith('[')) {
        try {
            const parsed: unknown = JSON.parse(decoded);
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            console.error('Failed to parse legacy wallCustomWindow cw token:', error);
            return [];
        }
    }
    return decodeCustomWindowsCompact(decoded, randomUUID);
}

function decodeCustomWindowsCompact(str: string, randomUUID: () => string): CustomWindowUrlRecord[] {
    const records: CustomWindowUrlRecord[] = [];
    let i = 0;
    while (i < str.length) {
        const typeChar = str[i];
        let type: CustomWindowUrlRecord['type'];
        if (typeChar === 'D') type = 'doorFrame';
        else if (typeChar === 'F') type = 'windowFrame';
        else if (typeChar === 'W') type = 'window';
        else break;
        i++;

        let numStr = '';
        while (i < str.length && /[0-9]/.test(str[i])) { numStr += str[i]; i++; }
        const record: CustomWindowUrlRecord = {
            id: randomUUID(),
            type,
            distFromLeft: (Number(numStr) || 0) / 100,
            width: 0,
            height: 0,
            baseZ: 0,
        };

        while (i < str.length && /[a-z]/.test(str[i])) {
            const letter = str[i++];
            let valueString = '';
            while (i < str.length && /[0-9]/.test(str[i])) { valueString += str[i]; i++; }
            const value = Number(valueString) || 0;
            if (letter === 'c') record.width = value / 100;
            else if (letter === 'e') record.height = value / 100;
            else if (letter === 'b') record.baseZ = value / 100;
            else if (letter === 'u') record.data_fill = urlRgbToHex(valueString.padStart(9, '0'));
            else if (letter === 'v') record.data_opacity = value / 100;
        }

        if (type === 'doorFrame') record.baseZ = 0;
        if (type === 'window') {
            if (record.data_fill == null) record.data_fill = CUSTOM_WINDOW_DEFAULT_FILL;
            if (record.data_opacity == null) record.data_opacity = CUSTOM_WINDOW_DEFAULT_OPACITY;
        }
        records.push(record);
    }
    return records;
}

window.VRC = window.VRC || {};
window.VRC.io = window.VRC.io || {};
window.VRC.io.shareableUrlValues = {
    parsePoints,
    encodeRoomPartWallsDigits,
    decodeRoomPartWallsDigits,
    hexToUrlRgb,
    urlRgbToHex,
    encodeCustomWindowsCompact,
    decodeCustomWindowsToken,
};
