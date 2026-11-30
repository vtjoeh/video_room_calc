/* Workspace Designer document workflows, messaging and live previews. */

type WorkspaceDesignerPreviewTheme = 'dark' | 'light';

interface WorkspaceDesignerPreview {
    plan?: WorkspaceDesignerRoomPayload & { title: string; theme?: unknown; [key: string]: unknown };
    settings: {
        unit?: 'meter' | 'foot';
        theme?: WorkspaceDesignerPreviewTheme;
    };
}

function requiredWorkspaceControl<T extends HTMLElement>(id: string, type: new() => T): T {
    const element = document.getElementById(id);
    if (!(element instanceof type)) throw new Error(`Unexpected element #${id}`);
    return element;
}

function normalizeColorToHex(input: unknown): string | null {
    if (input == null) return null;
    const key = String(input).trim();
    if (!key) return null;
    const cachedColor = _namedColorToHexCache.get(key);
    if (cachedColor !== undefined) return cachedColor;

    let h = key.replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(h)) {
        h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (/^[0-9a-fA-F]{6}$/.test(h)) {
        const hex = '#' + h.toUpperCase();
        _namedColorToHexCache.set(key, hex);
        return hex;
    }

    let result = null;
    try {
        const probe = document.createElement('div');
        probe.style.color = '';
        probe.style.color = key;
        if (probe.style.color !== '') {
            document.body.appendChild(probe);
            const rgb = getComputedStyle(probe).color;
            document.body.removeChild(probe);
            const m = rgb && rgb.match(/^rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
            if (m) {
                const r = Math.min(255, parseInt(m[1], 10));
                const g = Math.min(255, parseInt(m[2], 10));
                const b = Math.min(255, parseInt(m[3], 10));
                result = '#' + r.toString(16).padStart(2, '0').toUpperCase()
                    + g.toString(16).padStart(2, '0').toUpperCase()
                    + b.toString(16).padStart(2, '0').toUpperCase();
            }
        }
    } catch (e) {
        result = null;
    }
    _namedColorToHexCache.set(key, result);
    return result;
}

/* WD site dropdown: default / beta / custom URL modes. */
function ensureRoomCustomPath(url: string) {
    if (!url) return url;
    const trimmed = String(url).trim().replace(/\/+$/, '');
    if (!trimmed) return '';
    if (/#\//.test(trimmed)) return trimmed;
    return trimmed + '/#/room/custom';
}

/* designer.cisco.com was the retired "(beta)" choice; a stored one falls back to the default site rather than resolving to a dropdown option that no longer exists. */
function detectWdSiteMode(url: string | null | undefined) {
    if (!url) return 'default';
    if (/^https?:\/\/designer\.webex\.com\b/i.test(url)) return 'default';
    if (/^https?:\/\/designer\.cisco\.com\b/i.test(url)) return 'default';
    return 'custom';
}

function applyWdSiteSelection(mode: string, customUrl?: string | null) {
    const drp = document.querySelector<HTMLSelectElement>('#drpWdSite');
    const customDiv = document.getElementById('wdSiteCustomDiv');
    const customInput = document.querySelector<HTMLInputElement>('#wdSiteCustom');

    if (mode === 'custom') {
        const urlIn = (customUrl == null ? '' : String(customUrl)).trim();
        const finalUrl = urlIn ? ensureRoomCustomPath(urlIn) : '';
        if (finalUrl) {
            workspaceDesignerTestUrl = finalUrl;
            setItemForLocalStorage('wd', workspaceDesignerTestUrl);
            setItemForLocalStorage('wdCustom', urlIn);
            testiFrame = true;
        } else {
            /* Empty custom URL clears wd + wdCustom. */
            workspaceDesignerTestUrl = null;
            localStorage.removeItem('wd');
            localStorage.removeItem('wdCustom');
        }
        if (drp) drp.value = 'custom';
        if (customDiv) customDiv.style.display = '';
        if (customInput) customInput.value = urlIn;
    } else {
        /* default — don't reset testiFrame (RoomOS may have set it). */
        newWorkspaceTab = defaultWorkspaceTab;
        workspaceDesignerTestUrl = null;
        localStorage.removeItem('wd');
        if (drp) drp.value = 'default';
        if (customDiv) customDiv.style.display = 'none';
    }
}

function wdSiteChange() {
    const drp = document.querySelector<HTMLSelectElement>('#drpWdSite');
    if (!drp) return;
    if (drp.value === 'custom') {
        const customInput = document.querySelector<HTMLInputElement>('#wdSiteCustom');
        let urlIn = customInput ? customInput.value : '';
        if (!urlIn) {
            const remembered = localStorage.getItem('wdCustom');
            if (remembered) urlIn = remembered;
        }
        applyWdSiteSelection('custom', urlIn);
        if (urlIn) refreshSplitViewIframe();
    } else {
        applyWdSiteSelection(drp.value);
        refreshSplitViewIframe();
    }
}

function preloadWdCustomFromStorage() {
    const customInput = document.querySelector<HTMLInputElement>('#wdSiteCustom');
    if (!customInput || customInput.value) return;
    const remembered = localStorage.getItem('wdCustom');
    if (remembered) customInput.value = remembered;
}

function wdSiteCustomChange() {
    const customInput = document.querySelector<HTMLInputElement>('#wdSiteCustom');
    if (!customInput) return;
    applyWdSiteSelection('custom', customInput.value);
}

function wdSiteCustomBlur() {
    const customInput = document.querySelector<HTMLInputElement>('#wdSiteCustom');
    if (customInput) {
        applyWdSiteSelection('custom', customInput.value);
    }
    refreshSplitViewIframe();
}

function refreshSplitViewIframe() {
    if (!splitViewState?.iframeLoaded) return;
    loadSplitViewIframe();
}

function loadSplitViewIframe() {
    const iframe = document.querySelector<HTMLIFrameElement>('#splitViewIframe');
    if (!iframe) return;

    const url = new URL(workspaceDesignerTestUrl || newWorkspaceTab, location.href);
    const [route, ...query] = url.hash.split('?');
    const params = new URLSearchParams(query.join('?'));
    params.set('preview', '1');
    params.set('removeEditButton', '1');
    params.set('theme', getSplitViewTheme());
    url.hash = route + '?' + params.toString();

    iframe.src = url.href;
    splitViewState.iframeLoaded = true;
    setTimeout(function () { postMessageToWorkspace(); }, 1500);
    setTimeout(function () { postMessageToWorkspace(); }, 3500);
    setTimeout(function () { postMessageToWorkspace(); }, 6000);
}

function testiFrameToggle(allowClose = false) {

    if (!testiFrame) return;

    if (requiredWorkspaceControl('floatingWorkspace', HTMLElement).style.display === 'none') {

        requiredWorkspaceControl('floatingWorkspace', HTMLElement).style.display = '';

        if (testiFrameInitialized === false) {
            testiFrameInitialized = true;
            openWorkspaceWindow(false);
            floatingWorkspaceResize('slideOver');

        }


    } else if (allowClose) {
        requiredWorkspaceControl('floatingWorkspace', HTMLElement).style.display = 'none';
    }
}

function importWorkspaceDesignerFile(workspaceObj: unknown) {
    const importPreviousUnit = (roomObj && roomObj.unit === 'feet') ? 'feet' : 'meters';
    resetRoomObj();
    convertMetersFeet(true, 'meters');

    const result = workspaceDesignerImport!.convertDocument(
        workspaceObj, currentCanvasRoomState(), createWorkspaceDesignerImportContext());
    result.warnings.forEach(message => alert(message));

    ['removeDefaultWallsCheckBox', 'removeDefaultWallsCheckBox2', 'removeDefaultWallsCheckBox3']
        .forEach(id => { requiredWorkspaceControl(id, HTMLInputElement).checked = result.ui.removeDefaultWalls; });
    requiredWorkspaceControl('addCeilingCheckBox', HTMLInputElement).checked = result.ui.addCeiling;

    if (result.showDualRoomVisionNotice) {
        setTimeout(function () {
            alertDialog(
                'Dual Room Vision PTZ Cameras Not Supported',
                'Workspace Designer custom API does not yet support front-wall dual Room Vision PTZ cameras. The role of the affected Room Vision PTZ cameras has been changed from Main Camera to Cross-View to mimic the experience.'
            );
        }, 3200);
    }

    setTimeout(() => {
        roomObj = structuredClone(result.roomObj);
        roomObj.trNodes = [];

        if (importPreviousUnit === 'feet') {
            convertMetersFeet('noDraw', 'feet');
        }

        isBackgroundImageFloorFileLoad = true;
        if ('backgroundImageFile' in roomObj && isValidBackgroundImageDataUrl(roomObj.backgroundImageFile)) {
            console.info('importing workspaceObj.data.vrc.backgroundImage');
            backgroundImageFloor.src = roomObj.backgroundImageFile;
            insertKonvaBackgroundImageFloor();
            turnOnBackgroundImageButtons();
            if (typeof persistImportedBackgroundImageToIdb === 'function') {
                persistImportedBackgroundImageToIdb();
            }
            setTimeout(() => { isBackgroundImageFloorFileLoad = false; }, 1000);
        } else {
            isBackgroundImageFloorFileLoad = false;
        }

        VRC.state.roomItems!.dedupe(roomObj);
        roomObj.items = reorderItemsForSharing(roomObj.items);
        drawRoom(true, false, false);

        setTimeout(() => {
            zoomInOut('reset');
            drawRoom();
            canvasToJson();
            setTimeout(() => {
                createShareableLink();
                zoomInOut('reset');
            }, 500);
        }, 500);
    }, 1500);
}

function createWorkspaceDesignerImportContext(): WorkspaceDesignerImportContext {
    return {
        catalogs: {
            deviceTypes: allDeviceTypes,
            workspaceKey,
            certifiedDisplays,
        },
        geometry: {
            isCeilingHungItem,
            round,
            normalizeDegree,
            findUpperLeftXY,
            findNewTransformationCoordinate,
        },
        display: {
            height21_9: displayHeight21_9_2,
            height: displayHeight_2,
            diagonalInches,
        },
        color: { normalizeToHex: normalizeColorToHex },
        room: {
            roomHeight: roomObj.room.roomHeight,
            convertDefaultWallsOff: requiredWorkspaceControl('convertDefaultWallsOffCheckBox', HTMLInputElement).checked === true,
        },
        layers: {
            getDefaultLayers,
            ensureDefaultLayers,
        },
        helpers: {
            areObjectsEqual,
            deletePossibleRoomKitEqxDisplays,
            ensureGroups,
            ensureCustomItems,
            ensureCustomItemBaseIds,
            isValidBackgroundImageDataUrl,
            sanitizeSvgDataUrl,
        },
    };
}

/* find any roomKitEqx in the roomObj, then look for duplicate displays and delete them */
function deletePossibleRoomKitEqxDisplays(roomObj: RoomObject) {

    /* PERF: bucket once for the 2 parentGroups read below. displays/videoDevices are filtered views; matches are removed from the canonical roomObj.items by id. */
    const dpBuckets = VRC.state.roomItems!.bucketItemsByParentGroup(roomObj, allDeviceTypes);
    let displays = dpBuckets.displays || [];
    let videoDevices = dpBuckets.videoDevices || [];
    const idsToRemove = new Set();
    videoDevices.forEach(videoDevice => {
        if (videoDevice.data_deviceid?.startsWith('roomKitEqx')) {

            let smallDisplays, largeDisplays;
            let smallEqx = structuredClone(videoDevice);
            let largeEqx = structuredClone(videoDevice);


            smallEqx.data_diagonalInches = 10;
            largeEqx.data_diagonalInches = 140;

            smallDisplays = getLocationOfRoomKitEqxDisplay(smallEqx);
            largeDisplays = getLocationOfRoomKitEqxDisplay(largeEqx);
            if (!smallDisplays || !largeDisplays) return;
            const small = smallDisplays;
            const large = largeDisplays;

            displays.forEach(display => {
                let inLeftArea = isDisplayInArea(display, small.left, large.left);
                let inRightArea = isDisplayInArea(display, small.right, large.right);
                if (inLeftArea || inRightArea) {
                    if (65 <= Number(Number(display.data_diagonalInches)) && Number(Number(display.data_diagonalInches)) <= 85) {
                        videoDevice.data_diagonalInches = display.data_diagonalInches;
                        idsToRemove.add(display.id);
                    }
                }
            });
        }
    });
    if (idsToRemove.size > 0) {
        roomObj.items = roomObj.items.filter(it => !idsToRemove.has(it.id));
    }
}

function isDisplayInArea(display: PlacedItemRecord, smallDisp: PlacedItemRecord, largeDisp: PlacedItemRecord) {
    let inBounds;
    const smallDispZ = Number(smallDisp.data_zPosition || 0);
    const largeDispZ = Number(largeDisp.data_zPosition || 0);
    const displayZ = Number(display.data_zPosition || 0);
    let minX = Math.min(Number(smallDisp.x), Number(largeDisp.x)) - 0.5;
    let maxX = Math.max(Number(smallDisp.x), Number(largeDisp.x)) + 0.5;
    let minY = Math.min(Number(smallDisp.y), Number(largeDisp.y)) - 0.5;
    let maxY = Math.max(Number(smallDisp.y), Number(largeDisp.y)) + 0.5;
    let minZ = Math.min(smallDispZ, largeDispZ) - 0.5;
    let maxZ = Math.max(smallDispZ, largeDispZ) + 0.5;
    minZ = minZ - 0.5;
    maxZ = maxZ + 0.5;

    const displayX = Number(display.x);
    const displayY = Number(display.y);
    if ((minX < displayX && displayX < maxX) && (minY < displayY && displayY < maxY) && (minZ < displayZ && displayZ < maxZ)) {
        inBounds = true;
    } else {
        inBounds = false;
    }

    return inBounds;
}

function getLocationOfRoomKitEqxDisplay(item: PlacedItemRecord) {
    if (item.data_deviceid?.startsWith('roomKitEqx')) {

        let newData_zPosition, deltaY;
        let leftDisplay = structuredClone(item);
        let rightDisplay = structuredClone(item);
        let displayRatio = 1.02;


        /* if the data_zPosition (height) is blank or null, set to 0 */
        if (!item.data_zPosition) {
            item.data_zPosition = 0;
        }

        let deltaX = (Number(item.data_diagonalInches) / 12 / 3.804 * displayRatio) / 2; /* convert inches to meters, multiply by ratio and take half */

        let newDisplayHeight = Number(item.data_diagonalInches) / diagonalInches * displayHeight_2 / 1000;

        if (item.data_deviceid === 'roomKitEqxFS') {
            newData_zPosition = 1.76 + Number(item.data_zPosition) - newDisplayHeight;
            deltaY = -0.40;
        }
        else if (item.data_deviceid === 'roomKitEqxWS') {
            newData_zPosition = 1.76 + Number(item.data_zPosition) - newDisplayHeight;
            deltaY = -0.12;
        }
        else {
            newData_zPosition = 1.081 + Number(item.data_zPosition) - newDisplayHeight;
            deltaY = -0.12;
        }

        /* adjust delta Y for display changes.  One display will be closer, the other farther */
        deltaY = deltaY * (Number(item.data_diagonalInches) / 75);

        const position = { x: Number(item.x), y: Number(item.y), rotation: Number(item.rotation) };
        let leftDisplayXY = findNewTransformationCoordinate(position, -deltaX, deltaY);
        let rightDisplayXY = findNewTransformationCoordinate(position, deltaX, deltaY);

        leftDisplay.data_deviceid = 'displaySngl';
        leftDisplay.id = 'display-KitEQX-L~' + item.data_deviceid + '-' + leftDisplay.id;
        leftDisplay.x = leftDisplayXY.x;
        leftDisplay.y = leftDisplayXY.y;
        leftDisplay.data_zPosition = newData_zPosition;
        leftDisplay.role = 'secondScreen';


        rightDisplay.data_deviceid = 'displaySngl';
        rightDisplay.id = 'display-KitEQX-R~' + item.data_deviceid + '-' + rightDisplay.id;

        rightDisplay.x = rightDisplayXY.x;
        rightDisplay.y = rightDisplayXY.y;
        rightDisplay.data_zPosition = newData_zPosition;
        rightDisplay.role = 'firstScreen';

        return { left: leftDisplay, right: rightDisplay };
    }


}

function downloadFileWorkspace() {

    let workspaceObj = exportRoomObjToWorkspace();

    downloadJsonWorkpaceFile(workspaceObj);
}

function openWorkspaceWindow2() {
    if (mobileDevice === 'RoomOS' && testiFrame === true) {
        testiFrameToggle();
        floatingWorkspaceResize('slideOver');
    }
    else {
        openWorkspaceWindow();
    }

}

/* Opens the Workspace Designer  */
function openWorkspaceWindow(fromButton = true) {

    let currentSite = location.origin + location.pathname;
    console.info('Current WD site:', currentSite);


    lastAction = "btnClick Workspace Designer";

    postHeartbeat();

    if (workspaceDesignerTestUrl) {
        newWorkspaceTab = workspaceDesignerTestUrl;
    }

    if (fromButton) {
        workspaceWindow = window.open(newWorkspaceTab, sessionId);
    }


    if (testiFrame) {

        iFrameWorkspaceWindow = requiredWorkspaceControl('iFrameFloatingWorkspace', HTMLIFrameElement);
        // iFrameWorkspaceWindow.src = newWorkspaceTab + '?preview=1&embed=1';

        iFrameWorkspaceWindow.src = newWorkspaceTab + '?theme=' + floatingWorkspaceTheme;
    }


    /* send initial post message 3 times in case page is opening slow */
    setTimeout(() => {
        postMessageToWorkspace();
    }, 1000);

    setTimeout(() => {
        postMessageToWorkspace();
    }, 3000);

    setTimeout(() => {
        postMessageToWorkspace();
    }, 5000);

}

function openModalWorkspace() {
    requiredWorkspaceControl('modalWorkspace', HTMLDialogElement).showModal();
    updateRemoveDefaultWallsCheckBox();
}

function closeModalWorkspace() {
    requiredWorkspaceControl('modalWorkspace', HTMLDialogElement).close();
}

/* Is anything actually listening for a plan? postMessageToWorkspacNow() builds the whole
 * export before it checks, which is fine for the once-per-redraw call but not for a caller
 * that fires while somebody is editing. */
function isWorkspaceViewOpen() {
    if (workspaceWindow && !workspaceWindow.closed) return true;
    if (testiFrame && testiFrameInitialized) return true;
    return !!(typeof splitViewState !== 'undefined' && splitViewState && splitViewState.iframeLoaded);
}

function postMessageToWorkspace() {

    let time = Math.round(itemCount / 50) + 100;

    clearTimeout(postMessageToWorkspaceTimer)

    postMessageToWorkspaceTimer = setTimeout(postMessageToWorkspacNow, time)
}

function getSplitViewTheme(): WorkspaceDesignerPreviewTheme {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function postToSplitView(message: WorkspaceDesignerPreview) {
    if (!splitViewState.iframeLoaded) return;
    const iframe = document.querySelector<HTMLIFrameElement>('#splitViewIframe');
    if (!iframe?.contentWindow) return;

    try {
        iframe.contentWindow.postMessage({ roomdesigner: message }, '*');
    } catch (error) {
        console.warn('splitView postMessage failed:', error);
    }
}

function syncSplitViewTheme() {
    postToSplitView({ settings: { theme: getSplitViewTheme() } });
}

function postMessageToWorkspacNow() {

    const unit = roomObj.unit === 'feet' ? 'foot' : 'meter';
    postMessageToWorkspaceCount++;

    const plan = exportRoomObjToWorkspace();
    plan.theme = currentCanvasRoomState().workspace.theme || 'standard';
    const message: { roomdesigner: WorkspaceDesignerPreview } = { roomdesigner: { plan, settings: { unit } } };


    // message.roomdesigner.settings.roomView = 'farEnd'; // overview | farEnd | tableEnd | above | cameraCoverage | micCoverage | displayCoverage | accessibility | cables
    // message.roomdesigner.settings.occupancy = 'medium';  // empty | medium | full



    if (workspaceWindow) {
        workspaceWindow.postMessage(message, '*');
    }

    if (testiFrame && testiFrameInitialized) {
        iFrameWorkspaceWindow?.contentWindow?.postMessage({ roomdesigner: {
            ...message.roomdesigner,
            settings: { ...message.roomdesigner.settings, theme: floatingWorkspaceTheme }
        } }, '*');
    }

    if (splitViewState.iframeLoaded) {
        postToSplitView({
            ...message.roomdesigner,
            settings: { ...message.roomdesigner.settings, theme: getSplitViewTheme() }
        });
    }

}

function returnStringOfDefaultRoleColor(keyValue: Array<string | Record<string, unknown>>) {
    let defaultRole;

    if (typeof (keyValue[0]) === 'string') {
        defaultRole = keyValue[0];

    } else {
        for (const key of Object.keys(keyValue[0] || {})) {
            defaultRole = key;
        }
    }

    return defaultRole;
}

function addDefaultsToWorkspaceObj() {
    compareAdd(videoDevices);
    compareAdd(microphones);
    compareAdd(displays);
    compareAdd(chairs);

    function compareAdd(items: CatalogDefinition[]) {
        let workspaceKeyArray = Object.keys(workspaceKey)
        workspaceKeyArray.forEach(key => {
            items.forEach((item) => {
                if (item.id === key) {
                    if ('roles' in item && item.roles) {
                        workspaceKey[key].role = returnStringOfDefaultRoleColor(item.roles);
                    }

                    if ('colors' in item && item.colors) {
                        workspaceKey[key].color = returnStringOfDefaultRoleColor(item.colors);
                    }

                    if ('mount' in item && item.mounts) {
                        workspaceKey[key].mount = returnStringOfDefaultRoleColor(item.mounts);
                    }
                }
            })
        })
    }

}

function registerWorkspaceMessages() {
    window.addEventListener(
        "message",
        (event) => {
            const data: unknown = event.data;
            if (splitViewState?.iframeLoaded && isUploadedJsonRecord(data)
                && isUploadedJsonRecord(data.roomdesigner) && data.roomdesigner.status === 'ready') {
                const iframe = document.querySelector<HTMLIFrameElement>('#splitViewIframe');
                if (event.source === iframe?.contentWindow) {
                    syncSplitViewTheme();
                }
            }
            if (event.origin.match(/https:\/\/.*(\.cisco|\.webex|)\.com$/) || event.origin.startsWith('https://collabexperience.com') || event.origin.startsWith('http://127.0.0.1')) {
                console.info('message received postMessage() back: ', event.data);
            }
        },
        false,
    );
}
