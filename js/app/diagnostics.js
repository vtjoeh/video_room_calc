/* Performance overlay and session diagnostics. */

async function postHeartbeat() {
    if (location.hostname === 'localhost') return
    setTimeout(() => {

        let path = location.origin + "/heartbeat";
        let primaryDevice = 'none';
        const firstVideoDevice = VRC.state.roomItems.firstItemOfParentGroup('videoDevices', roomObj, allDeviceTypes);
        if (firstVideoDevice) {
            primaryDevice = firstVideoDevice.data_deviceid;
        }
        let data = {
            sessionId: roomObj.version + '_' + sessionId,
            clientTimeStamp: clientTimeStamp,
            videoDevice: primaryDevice,
            lastAction: lastAction,
            mobileDevice: mobileDevice,
            unit: unit
        }

        fetch(path, {
            method: "POST",
            body: JSON.stringify(data),
            headers: {
                "Content-type": "application/json; charset=UTF-8"
            }
        })
            .then((response) => response.json())
            .catch(() => console.info('heart beat failed'))

    }, 1000);
}

function debugOverlayEnable() {
    if (_debug.enabled) {
        return;
    }
    _debug.enabled = true;

    const el = document.createElement('div');
    el.id = 'vrcDebugOverlay';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = [
        'position: fixed',
        'top: 4px',
        'right: 4px',
        'z-index: 100000',
        'padding: 6px 10px',
        'background: rgba(0,0,0,0.78)',
        'color: #0f0',
        'font: 11px/1.35 ui-monospace, Menlo, Monaco, Consolas, monospace',
        'border-radius: 4px',
        'pointer-events: none',
        'white-space: pre',
        'min-width: 8.5em',
    ].join(';');
    el.textContent = 'debug';
    document.body.appendChild(el);
    _debug.overlayEl = el;

    _debug.lastFpsTime = performance.now();
    _debug.frames = 0;

    const tick = (now) => {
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

    const refreshMs = (window.VRC
        && VRC.constants
        && VRC.constants.DEBUG_OVERLAY_REFRESH_MS) || 1000;
    _debug.refreshIntervalId = setInterval(debugOverlayRefresh, refreshMs);
    debugOverlayRefresh();

    console.info('Debug overlay enabled. Use ?debug=0 to disable.');
}

function debugOverlayRefresh() {
    if (!_debug.enabled || !_debug.overlayEl) {
        return;
    }

    let itemCount = 0;
    try {
        const items = (typeof roomObj === 'object' && roomObj && roomObj.items) || {};
        for (const key in items) {
            if (Object.prototype.hasOwnProperty.call(items, key)
                && Array.isArray(items[key])) {
                itemCount += items[key].length;
            }
        }
    } catch (_) {
        /* roomObj may not be ready during very early boot */
    }

    /* Count every Konva descendant by walking the children tree (no '*' wildcard in Konva's selector API) — the real render cost, not just user items. */
    let konvaNodes = 0;
    try {
        if (typeof stage !== 'undefined' && stage && typeof stage.getChildren === 'function') {
            konvaNodes = countKonvaDescendants(stage);
        }
    } catch (_) {
        /* stage may not be initialized yet */
    }

    _debug.overlayEl.textContent =
        'fps   : ' + _debug.fps + '\n' +
        'items : ' + itemCount + '\n' +
        'nodes : ' + konvaNodes;
}

function countKonvaDescendants(node) {
    if (!node || typeof node.getChildren !== 'function') {
        return 0;
    }
    let total = 0;
    const children = node.getChildren();
    for (let i = 0; i < children.length; i += 1) {
        total += 1;
        total += countKonvaDescendants(children[i]);
    }
    return total;
}

function debugOverlayDisable() {
    if (!_debug.enabled) {
        return;
    }
    if (_debug.rafId) {
        cancelAnimationFrame(_debug.rafId);
    }
    if (_debug.refreshIntervalId) {
        clearInterval(_debug.refreshIntervalId);
    }
    if (_debug.overlayEl && _debug.overlayEl.parentNode) {
        _debug.overlayEl.parentNode.removeChild(_debug.overlayEl);
    }
    _debug.enabled = false;
    _debug.overlayEl = null;
    _debug.rafId = null;
    _debug.refreshIntervalId = null;
}
