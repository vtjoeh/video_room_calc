/* Browser detection and lazy script loading. */

function determineMobileDevice() {

    if (navigator.userAgent.match(/iPhone/i)
        || navigator.userAgent.match(/iPad/i)
        || navigator.userAgent.match(/iPod/i)) {
        mobileDevice = 'iOS';
        Konva.pixelRatio = 1; /* improve performance with Konva on mobile devices */
    }
    else if (navigator.userAgent.match(/Mac/i) && navigator.maxTouchPoints > 1) {
        mobileDevice = 'iOS';
    }
    else if (navigator.userAgent.match(/Android/i)) {
        mobileDevice = 'Android';
    }
    else if (navigator.userAgent.match(/RoomOS/i)) {
        mobileDevice = 'RoomOS';
    }
    else {
        mobileDevice = 'false';
    }

    if (isTeslaBrowser()) {
        mobileDevice = 'Tesla';
    }

}

/* Try and catch wrapper for setting local storage */
function setItemForLocalStorage(key, value) {

    try {
        localStorage.setItem(key, value);
    } catch (e) {
        console.error('Unable to set local storage.  Either local storage is turned off or the item is too big. Reseting local storage.');
    }
}

function loadScriptOnce(src) {
    if (_loadedScripts.has(src)) {
        return _loadedScripts.get(src);
    }

    const promise = new Promise((resolve, reject) => {
        const scriptTag = document.createElement('script');
        scriptTag.type = 'text/javascript';
        scriptTag.src = src;
        scriptTag.async = false;
        scriptTag.onload = () => resolve(src);
        scriptTag.onerror = () => {
            /* allow a retry on next call */
            _loadedScripts.delete(src);
            const err = new Error('Failed to load script: ' + src);
            console.error(err);
            reject(err);
        };
        document.body.appendChild(scriptTag);
    });

    _loadedScripts.set(src, promise);
    return promise;
}

async function loadQRCodeScript() {

    /* attribution: kazuhikoarase QR Code Generator: https://github.com/kazuhikoarase/qrcode-generator */

    qrCodeAlwaysOn = true;
    canvasToJson();

    await loadScriptOnce(VRC.constants.SCRIPT_QRCODE);

    createQrCode();
    createShareableLink();
}

async function loadDrpDownOverrideScript() {
    await loadScriptOnce(VRC.constants.SCRIPT_DRPDOWN_OVERRIDE);
}

/*
    Tesla browser has issues with select dropDown drop down menus. If on a Telsa, make similar to RoomOS.

    This only determines if it MIGHT be a Tesla browsers and could get false positive or negatives.
*/
function isTeslaBrowser() {
    const userAgent = navigator.userAgent || '';
    let hasTeslaKeyword = false;
    let batteryAPI; //
    const isTouchDevice = 'ontouchstart' in window;

    /* matches userAgent for Tesla Model Y 2023 */
    if (userAgent.match(/Mozilla\/[0-9\.]*\s+\(X11;\s+Linux\s+x86_64\)\s+AppleWebKit\/[0-9\.]*\s+\(KHTML,\s+like\s+Gecko\)\s+Chrome\/[0-9\.]*\s+Safari\/[0-9\.]*/i)) {
        hasTeslaKeyword = true;
    }

    if (userAgent.match(/.*tesla.*/i)) {
        hasTeslaKeyword = true;
    }

    if ('getBattery' in navigator) {
        batteryAPI = true;
    } else {
        batteryAPI = false;
    }


    return hasTeslaKeyword && isTouchDevice && batteryAPI;
}
