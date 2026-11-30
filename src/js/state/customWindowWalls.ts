(function () {
    type UnknownRecord = Record<string, unknown>;

    function isRecord(value: unknown): value is UnknownRecord {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    function recordValue(value: unknown, key: string): unknown {
        return isRecord(value) ? value[key] : undefined;
    }

    window.VRC = window.VRC || {};
    window.VRC.state = window.VRC.state || {};

    /* wallCustomWindow: derive the ordered list of segments along the wall's run (current unit,
     * same unit as `windows` records). Solid wall fills every gap between window/frame spans.
     * Shared by the canvas sceneFunc and the WD export child builder, so both always agree. */
    function computeSegments(runUnit: number, windows: unknown): CustomWindowWallSegment[] {
        const list = Array.isArray(windows)
            ? windows.slice().sort((a: unknown, b: unknown) =>
                (Number(recordValue(a, 'distFromLeft')) || 0) - (Number(recordValue(b, 'distFromLeft')) || 0))
            : [];
        const segments: CustomWindowWallSegment[] = [];
        let cursor = 0;
        list.forEach((opening: unknown) => {
            const start = Math.max(0, Math.min(runUnit, Number(recordValue(opening, 'distFromLeft')) || 0));
            const end = Math.max(start, Math.min(runUnit, start + (Number(recordValue(opening, 'width')) || 0)));
            if (start > cursor) segments.push({ start: cursor, end: start, kind: 'solid' });
            if (end > start) segments.push({ start, end, kind: recordValue(opening, 'type') || 'window', record: opening });
            cursor = Math.max(cursor, end);
        });
        if (cursor < runUnit) segments.push({ start: cursor, end: runUnit, kind: 'solid' });
        return segments;
    }

    /* wallCustomWindow: drop data_customWindows records that start at or beyond the wall's current
     * run length (item.height). This is the same "invisible" test computeSegments already applies
     * per-record, made explicit so export paths (shareable link, .vrc.json download) don't carry stale
     * window/frame records left behind after the wall was shortened. Non-destructive: returns the same
     * array reference when nothing needed pruning, otherwise a new array with shallow-cloned wallCustomWindow
     * items so callers holding a live roomObj.items reference (e.g. createShareableLink's non-room-part
     * path) are never mutated in place. */
    function pruneForExport(items: PlacedItemRecord[]): PlacedItemRecord[];
    function pruneForExport(items: unknown): unknown;
    function pruneForExport(items: unknown): unknown {
        if (!Array.isArray(items)) return items;
        let changed = false;
        const out = items.map((value: unknown) => {
            if (!isRecord(value) || value.data_deviceid !== 'wallCustomWindow' || !Array.isArray(value.data_customWindows) || value.data_customWindows.length === 0) {
                return value;
            }
            const runUnit = Number(value.height) || 0;
            const pruned = value.data_customWindows.filter((opening: unknown) =>
                (Number(recordValue(opening, 'distFromLeft')) || 0) < runUnit);
            if (pruned.length === value.data_customWindows.length) return value;
            changed = true;
            return { ...value, data_customWindows: pruned };
        });
        return changed ? out : items;
    }

    window.VRC.state.customWindowWalls = {
        computeSegments: computeSegments,
        pruneForExport: pruneForExport,
    };
})();
