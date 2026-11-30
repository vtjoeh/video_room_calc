/* DOM lookup, browser detection and lazy script loading. */

function requireElement(id: string): HTMLElement;
function requireElement<T extends HTMLElement>(id: string, type: new() => T): T;
function requireElement(id: string, type: new() => HTMLElement = HTMLElement): HTMLElement {
    const element = document.getElementById(id);
    if (!(element instanceof type)) throw new Error(`Unexpected element #${id}`);
    return element;
}

function determineMobileDevice(): void {
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        mobileDevice = 'iOS';
        Konva.pixelRatio = 1;
    } else if (/Mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1) {
        mobileDevice = 'iOS';
    } else if (/Android/i.test(navigator.userAgent)) {
        mobileDevice = 'Android';
    } else if (/RoomOS/i.test(navigator.userAgent)) {
        mobileDevice = 'RoomOS';
    } else {
        mobileDevice = 'false';
    }

    if (isTeslaBrowser()) mobileDevice = 'Tesla';
}

function setItemForLocalStorage(key: string, value: string): void {
    try {
        localStorage.setItem(key, value);
    } catch {
        console.error('Unable to set local storage.  Either local storage is turned off or the item is too big. Reseting local storage.');
    }
}

function loadScriptOnce(src: string): Promise<string> {
    const loaded = _loadedScripts.get(src);
    if (loaded) return loaded;

    const promise = new Promise<string>((resolve, reject) => {
        const scriptTag = document.createElement('script');
        scriptTag.type = 'text/javascript';
        scriptTag.src = src;
        scriptTag.async = false;
        scriptTag.onload = () => resolve(src);
        scriptTag.onerror = () => {
            _loadedScripts.delete(src);
            const error = new Error(`Failed to load script: ${src}`);
            console.error(error);
            reject(error);
        };
        document.body.appendChild(scriptTag);
    });

    _loadedScripts.set(src, promise);
    return promise;
}

async function loadQRCodeScript(): Promise<void> {
    qrCodeAlwaysOn = true;
    canvasToJson();
    await loadScriptOnce(VRC.constants.SCRIPT_QRCODE);
    createQrCode();
    createShareableLink();
}

async function loadDrpDownOverrideScript(): Promise<void> {
    await loadScriptOnce(VRC.constants.SCRIPT_DRPDOWN_OVERRIDE);
}

function isTeslaBrowser(): boolean {
    const userAgent = navigator.userAgent || '';
    const hasTeslaKeyword = /Mozilla\/[0-9\.]*\s+\(X11;\s+Linux\s+x86_64\)\s+AppleWebKit\/[0-9\.]*\s+\(KHTML,\s+like\s+Gecko\)\s+Chrome\/[0-9\.]*\s+Safari\/[0-9\.]*/i.test(userAgent)
        || /tesla/i.test(userAgent);
    const isTouchDevice = 'ontouchstart' in window;
    const hasBatteryApi = 'getBattery' in navigator;
    return hasTeslaKeyword && isTouchDevice && hasBatteryApi;
}
