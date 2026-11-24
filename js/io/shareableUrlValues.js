(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function parsePoints(itemPoints) {
        const points = itemPoints.split(' ');

        const newPoints = points.map(point => {
            return point / 100;
        });

        return newPoints;
    }

    /* rs code = per-room walls: sentinel '1' + [type, acoustic] x (left, video, right, back) + removeDefaultWalls; '' when equal to the seeded defaults. */
    function encodeRoomPartWallsDigits(item) {
        const typeDigit = { regular: '0', glass: '1', window: '2' };
        const order = ['leftwall', 'videowall', 'rightwall', 'backwall'];
        let digits = '1';
        order.forEach(wallName => {
            const s = (item.data_roomSurfaces && item.data_roomSurfaces[wallName]) || {};
            digits += (typeDigit[s.type] || '0') + (s.acousticTreatment ? '1' : '0');
        });
        digits += (item.data_workspace && item.data_workspace.removeDefaultWalls) ? '1' : '0';
        return digits === '1010000000' ? '' : digits;
    }

    function decodeRoomPartWallsDigits(value, newItem) {
        const digits = String(value);
        if (!/^1([0-2][01]){4}[01]$/.test(digits)) return;
        const digitType = { '0': 'regular', '1': 'glass', '2': 'window' };
        const order = ['leftwall', 'videowall', 'rightwall', 'backwall'];
        const surfaces = {};
        order.forEach((wallName, i) => {
            surfaces[wallName] = {
                type: digitType[digits[1 + i * 2]],
                acousticTreatment: digits[2 + i * 2] === '1',
            };
        });
        newItem.data_roomSurfaces = surfaces;
        newItem.data_workspace = { removeDefaultWalls: digits[9] === '1' };
    }

    /* u-letter RGB triple (hexToUrlRgb cached; urlRgbToHex uncached). */
    let _hexToUrlRgbCache = new Map();
    function hexToUrlRgb(hex) {
        if (!hex || typeof hex !== 'string') return '255255255';
        const cached = _hexToUrlRgbCache.get(hex);
        if (cached) return cached;
        let h = hex.trim().replace(/^#/, '');
        if (h.length === 3) {
            h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        }
        if (!/^[0-9a-fA-F]{6}$/.test(h)) return '255255255';
        const r = parseInt(h.substring(0, 2), 16);
        const g = parseInt(h.substring(2, 4), 16);
        const b = parseInt(h.substring(4, 6), 16);
        const result = String(r).padStart(3, '0') + String(g).padStart(3, '0') + String(b).padStart(3, '0');
        _hexToUrlRgbCache.set(hex, result);
        return result;
    }
    function urlRgbToHex(rgb9) {
        if (!rgb9 || rgb9.length !== 9 || !/^\d{9}$/.test(rgb9)) return '#FFFFFF';
        const r = Math.min(255, Math.max(0, parseInt(rgb9.substring(0, 3), 10)));
        const g = Math.min(255, Math.max(0, parseInt(rgb9.substring(3, 6), 10)));
        const b = Math.min(255, Math.max(0, parseInt(rgb9.substring(6, 9), 10)));
        return '#' + r.toString(16).padStart(2, '0').toUpperCase()
            + g.toString(16).padStart(2, '0').toUpperCase()
            + b.toString(16).padStart(2, '0').toUpperCase();
    }

    /* Compact cw~...~ token codec for wallCustomWindow records. Full format spec in notes/URL_ENCODING.md "Custom Window Wall (cw) compact encoding". */
    const CUSTOM_WINDOW_DEFAULT_FILL = '#2FA6C0';
    const CUSTOM_WINDOW_DEFAULT_OPACITY = 0.15;

    function encodeCustomWindowsCompact(windows) {
        if (!Array.isArray(windows)) return '';
        return windows.map(w => {
            const isDoor = (w.type === 'doorFrame');
            const typeChar = isDoor ? 'D' : (w.type === 'windowFrame' ? 'F' : 'W');
            let s = typeChar + Math.round((Number(w.distFromLeft) || 0) * 100);
            s += 'c' + Math.round((Number(w.width) || 0) * 100);
            s += 'e' + Math.round((Number(w.height) || 0) * 100);
            if (!isDoor) {
                s += 'b' + Math.round((Number(w.baseZ) || 0) * 100);
            }
            if (w.type === 'window') {
                const fillHex = (w.data_fill || CUSTOM_WINDOW_DEFAULT_FILL).toUpperCase();
                if (fillHex !== CUSTOM_WINDOW_DEFAULT_FILL.toUpperCase()) {
                    s += 'u' + hexToUrlRgb(fillHex);
                }
                const op = (w.data_opacity != null) ? Number(w.data_opacity) : CUSTOM_WINDOW_DEFAULT_OPACITY;
                if (Math.abs(op - CUSTOM_WINDOW_DEFAULT_OPACITY) > 0.001) {
                    s += 'v' + Math.round(op * 100);
                }
            }
            return s;
        }).join('');
    }

    /* Decodes a cw token, auto-detecting the compact format above vs. the legacy JSON-blob format
     * (`[{"id":...,...}]`, produced by builds before this compact scheme existed) so links saved
     * before this change keep loading correctly. This format is not yet in production, but
     * existing test links must not break. Detection: the legacy format always decodes to a string
     * starting with `[`; the compact format always starts with an uppercase W/F/D (and decoding it
     * through decodeURIComponent is a harmless no-op, since it's pure alphanumeric). */
    function decodeCustomWindowsToken(raw, randomUUID) {
        let decoded;
        try {
            decoded = decodeURIComponent(String(raw).replaceAll('+', ' '));
        } catch (e) {
            return [];
        }
        if (decoded.startsWith('[')) {
            try {
                const parsed = JSON.parse(decoded);
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                console.error('Failed to parse legacy wallCustomWindow cw token:', e);
                return [];
            }
        }
        return decodeCustomWindowsCompact(decoded, randomUUID);
    }

    function decodeCustomWindowsCompact(str, randomUUID) {
        const records = [];
        let i = 0;
        while (i < str.length) {
            const typeChar = str[i];
            let type;
            if (typeChar === 'D') type = 'doorFrame';
            else if (typeChar === 'F') type = 'windowFrame';
            else if (typeChar === 'W') type = 'window';
            else break; /* Stop on an unrecognized type rather than misparse the remainder. */
            i++;

            let numStr = '';
            while (i < str.length && /[0-9]/.test(str[i])) { numStr += str[i]; i++; }
            const rec = {
                id: randomUUID(),
                type: type,
                distFromLeft: (Number(numStr) || 0) / 100,
                width: 0, height: 0, baseZ: 0,
            };

            while (i < str.length && /[a-z]/.test(str[i])) {
                const letter = str[i]; i++;
                let vs = '';
                while (i < str.length && /[0-9]/.test(str[i])) { vs += str[i]; i++; }
                const val = Number(vs) || 0;
                if (letter === 'c') rec.width = val / 100;
                else if (letter === 'e') rec.height = val / 100;
                else if (letter === 'b') rec.baseZ = val / 100;
                else if (letter === 'u') rec.data_fill = urlRgbToHex(vs.padStart(9, '0'));
                else if (letter === 'v') rec.data_opacity = val / 100;
            }

            if (type === 'doorFrame') {
                rec.baseZ = 0;
            }
            if (type === 'window') {
                if (rec.data_fill == null) rec.data_fill = CUSTOM_WINDOW_DEFAULT_FILL;
                if (rec.data_opacity == null) rec.data_opacity = CUSTOM_WINDOW_DEFAULT_OPACITY;
            }
            records.push(rec);
        }
        return records;
    }

    window.VRC.io.shareableUrlValues = {
        parsePoints: parsePoints,
        encodeRoomPartWallsDigits: encodeRoomPartWallsDigits,
        decodeRoomPartWallsDigits: decodeRoomPartWallsDigits,
        hexToUrlRgb: hexToUrlRgb,
        urlRgbToHex: urlRgbToHex,
        encodeCustomWindowsCompact: encodeCustomWindowsCompact,
        decodeCustomWindowsToken: decodeCustomWindowsToken,
    };
})();
