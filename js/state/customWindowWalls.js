(function () {
    window.VRC = window.VRC || {};
    window.VRC.state = window.VRC.state || {};

    /* wallCustomWindow: derive the ordered list of segments along the wall's run (current unit,
     * same unit as `windows` records). Solid wall fills every gap between window/frame spans.
     * Shared by the canvas sceneFunc and the WD export child builder, so both always agree. */
    function computeSegments(runUnit, windows) {
        const list = Array.isArray(windows)
            ? windows.slice().sort((a, b) => (Number(a.distFromLeft) || 0) - (Number(b.distFromLeft) || 0))
            : [];
        const segments = [];
        let cursor = 0;
        list.forEach(w => {
            const start = Math.max(0, Math.min(runUnit, Number(w.distFromLeft) || 0));
            const end = Math.max(start, Math.min(runUnit, start + (Number(w.width) || 0)));
            if (start > cursor) segments.push({ start: cursor, end: start, kind: 'solid' });
            if (end > start) segments.push({ start: start, end: end, kind: w.type || 'window', record: w });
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
    function pruneForExport(items) {
        if (!Array.isArray(items)) return items;
        let changed = false;
        const out = items.map(item => {
            if (item.data_deviceid !== 'wallCustomWindow' || !Array.isArray(item.data_customWindows) || item.data_customWindows.length === 0) {
                return item;
            }
            const runUnit = Number(item.height) || 0;
            const pruned = item.data_customWindows.filter(w => (Number(w.distFromLeft) || 0) < runUnit);
            if (pruned.length === item.data_customWindows.length) return item;
            changed = true;
            return { ...item, data_customWindows: pruned };
        });
        return changed ? out : items;
    }

    window.VRC.state.customWindowWalls = {
        computeSegments: computeSegments,
        pruneForExport: pruneForExport,
    };
})();
