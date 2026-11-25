/* Performance overlay and session diagnostics. */

async function postHeartbeat(): Promise<void> {
    if (location.hostname === 'localhost') return;
    setTimeout(() => {
        const path = `${location.origin}/heartbeat`;
        let primaryDevice = 'none';
        const firstVideoDevice = VRC.state.roomItems?.firstItemOfParentGroup('videoDevices', roomObj, allDeviceTypes);
        if (firstVideoDevice) primaryDevice = firstVideoDevice.data_deviceid || 'none';

        const data = {
            sessionId: `${roomObj.version}_${sessionId}`,
            clientTimeStamp,
            videoDevice: primaryDevice,
            lastAction,
            mobileDevice,
            unit,
        };

        fetch(path, {
            method: 'POST',
            body: JSON.stringify(data),
            headers: { 'Content-type': 'application/json; charset=UTF-8' },
        })
            .then(response => response.json())
            .catch(() => console.info('heart beat failed'));
    }, 1000);
}

function debugOverlayEnable(): void {
    if (_debug.enabled) return;
    _debug.enabled = true;

    const element = document.createElement('div');
    element.id = 'vrcDebugOverlay';
    element.setAttribute('aria-hidden', 'true');
    element.style.cssText = [
        'position: fixed', 'top: 4px', 'right: 4px', 'z-index: 100000', 'padding: 6px 10px',
        'background: rgba(0,0,0,0.78)', 'color: #0f0', 'font: 11px/1.35 ui-monospace, Menlo, Monaco, Consolas, monospace',
        'border-radius: 4px', 'pointer-events: none', 'white-space: pre', 'min-width: 8.5em',
    ].join(';');
    element.textContent = 'debug';
    document.body.appendChild(element);
    _debug.overlayEl = element;
    _debug.lastFpsTime = performance.now();
    _debug.frames = 0;

    const tick = (now: number): void => {
        _debug.frames += 1;
        const elapsed = now - _debug.lastFpsTime;
        if (elapsed >= 1000) {
            _debug.fps = Math.round((_debug.frames * 1000) / elapsed);
            _debug.frames = 0;
            _debug.lastFpsTime = now;
        }
        _debug.rafId = requestAnimationFrame(tick);
    };
    _debug.rafId = requestAnimationFrame(tick);

    const refreshMs = VRC.constants.DEBUG_OVERLAY_REFRESH_MS || 1000;
    _debug.refreshIntervalId = setInterval(debugOverlayRefresh, refreshMs);
    debugOverlayRefresh();
    console.info('Debug overlay enabled. Use ?debug=0 to disable.');
}

function debugOverlayRefresh(): void {
    if (!_debug.enabled || !_debug.overlayEl) return;

    let itemCount = 0;
    itemCount = roomObj?.items.length || 0;

    let konvaNodes = 0;
    if (typeof stage !== 'undefined' && stage) konvaNodes = countKonvaDescendants(stage);
    _debug.overlayEl.textContent = `fps   : ${_debug.fps}\nitems : ${itemCount}\nnodes : ${konvaNodes}`;
}

function countKonvaDescendants(node: KonvaContainerLike): number {
    const children = node.getChildren();
    let total = 0;
    for (const child of children) total += 1 + countKonvaDescendants(child);
    return total;
}

function debugOverlayDisable(): void {
    if (!_debug.enabled) return;
    if (_debug.rafId !== null) cancelAnimationFrame(_debug.rafId);
    if (_debug.refreshIntervalId !== null) clearInterval(_debug.refreshIntervalId);
    _debug.overlayEl?.remove();
    _debug.enabled = false;
    _debug.overlayEl = null;
    _debug.rafId = null;
    _debug.refreshIntervalId = null;
}
