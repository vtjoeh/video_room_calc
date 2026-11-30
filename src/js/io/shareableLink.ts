/* Share link creation, URL loading and application state wiring. */

interface ShareableLinkSource {
    name: string;
    roomWidth: LooseMeasurement;
    roomLength: LooseMeasurement;
    roomSurfaces: ShareableRoomSurface;
    removeDefaultWalls: boolean | null;
    software?: string;
    items: PlacedItemRecord[];
    offsetX: number;
    offsetY: number;
}

interface ShareableLinkSortEntry {
    item: PlacedItemRecord;
    keyCount: number;
    keySig: string;
    full: string;
}

function requireShareableLinkElement<T extends HTMLElement>(id: string, type: new() => T): T {
    const element = document.getElementById(id);
    if (!(element instanceof type)) throw new Error(`Unexpected element #${id}`);
    return element;
}

/* Anchor text for the copied hyperlink. Inside a Room Part the link holds only that room, so
 * the floor it came from is half of what names it: "Level 2 - Huddle 4". The link's own stored
 * name is the Room Part's alone (see buildRoomModeLinkSource) — this is what a person reads in
 * the document they paste it into, where the floor is the context they need. */
function shareLinkDisplayName() {
    const floorName = String(roomObj.name || '').trim();
    const roomName = (isActiveRoomPart && activeRoomPartItem)
        ? String(activeRoomPartItem.data_labelField || '').trim()
        : '';

    const parts = [];
    if (floorName) parts.push(floorName);
    if (roomName && roomName.toLowerCase() !== floorName.toLowerCase()) parts.push(roomName);
    if (parts.length) return parts.join(' - ');

    let fallback = 'Video Room Calculator';
    const firstVideoDevice = VRC.state.roomItems!.firstItemOfParentGroup('videoDevices', roomObj, allDeviceTypes);
    if (firstVideoDevice) fallback = fallback + ' - ' + firstVideoDevice.name;
    return fallback;
}

function copyLinkToClipboard(splitViewPercent: number | null = null) {
    roomObj.items = reorderItemsForSharing(roomObj.items);
    createShareableLink();

    if (isActiveRoomPart) {
        alertDialog('Room Part Only', 'Only the viewed room part is captured in the Shareable Template Hyperlink.');
    }

    let textUrl = requireShareableLinkElement('shareLink', HTMLButtonElement).getAttribute('href') ?? '';
    if (splitViewPercent !== null && splitViewPercent >= 1 && splitViewPercent <= 100) {
        textUrl = textUrl + '&s=' + splitViewPercent;
    }

    const anchorUrl = '<a href="' + textUrl + '">' + shareLinkDisplayName() + '</a>';
    const blobHtml = new Blob([anchorUrl], { type: "text/html" });
    const blobText = new Blob([textUrl], { type: "text/plain" });

    const data = [new ClipboardItem({
        ["text/plain"]: blobText,
        ["text/html"]: blobHtml,
    })];

    navigator.clipboard.write(data).then(
        () => { showShareLinkCopiedBanner(); },
        () => { }
    );


    lastAction = 'clipboard link';
    postHeartbeat();
}

function showShareLinkCopiedBanner() {
    const banner = document.getElementById('shareLinkCopiedBanner');
    if (!banner) return;
    if (_shareLinkBannerHideTimer) {
        clearTimeout(_shareLinkBannerHideTimer);
        _shareLinkBannerHideTimer = null;
    }
    /* Double rAF before fade-in (matches .vrc-toast). */
    banner.classList.remove('shareLinkCopiedBanner-visible');
    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            banner.classList.add('shareLinkCopiedBanner-visible');
        });
    });
    _shareLinkBannerHideTimer = setTimeout(function () {
        banner.classList.remove('shareLinkCopiedBanner-visible');
        _shareLinkBannerHideTimer = null;
    }, 3000);
}

function getQueryString() {

    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);
    roomName = DOMPurify.sanitize(urlParams.get('roomName') ?? '');
    roomObj.name = roomName;

    if (urlParams.has('x')) {
        let x = urlParams.get('x');
        parseShortenedXYUrl(x ?? '');

        keepDefaultUnit();

        migrateLegacyCeilingKitMounts(roomObj);
        VRC.state.roomItems!.dedupe(roomObj);
        roomObj.items = reorderItemsForSharing(roomObj.items); /* pre-optimize URL order on load, same as the template-link click */
        drawRoom(true, true, false);

        roomLoadedFromXQuery = true;
    }

    else if (urlParams.has('ver')) {
        if (urlParams.has('ver')) versionQueryString = DOMPurify.sanitize(urlParams.get('ver') ?? '');

        lastAction = 'load from querystring';

        if (!(versionQueryString == version)) {
            versionQueryString = DOMPurify.sanitize(versionQueryString ?? '');
            lastAction = "redirect to " + versionQueryString;
        }
    } else {
        loadTemplate('A1v0b2600c2000B100100'); /* create a default */
        openNewRoomDialog();
    }

    /* Legacy Google URL redirect — block auto-redirect but still support older formats. */
    let googleWrongUrl = "https://collabexperience.com/?drpMetersFeet=feet&roomWidth=12&roomLength=20&tableWidth=4&tableLength=10&distDisplayToTable=5&frntWallToTv=0.5&tvDiag=65&drpTvNum=1&drpVideoDevice=roomBarPro&wideFOV=112&teleFOV=70&zoom=5&fieldOfViewDist=5&roomName=";

    if ((urlParams.has('roomWidth')) && window.location.href != googleWrongUrl) {
        responseRedirect('rc/v0.1.599/RoomCalculator.html'); /* redirect version v0.1.599 is just to update querystring values and then redirect back to the current version */
    }

    function responseRedirect(newPath: string) {
        let redirectLink = location.origin + '/' + newPath + '?' + queryString.replace(/^\?/, '');
        window.location.href = redirectLink;
    }

    if (urlParams.has('qr')) {
        qrCodeButtonsVisible = true;
        qrCodeAlwaysOn = true;
        makeButtonsVisible();
    }

    if (urlParams.has('test')) {
        let testValue = urlParams.get('test');
        if (testValue === '' || Number(testValue) === 1 || testValue == 'on') {
            console.info('test in querystring. Test fields shown.  Test fields are highly experimental and unstable.');
            setItemForLocalStorage('test', 'true');
        }
        else if (testValue == '0' || testValue === 'off') {
            console.info('"test" fields are turned off and the setting is removed from local storage');
            localStorage.removeItem('test');
        }
    }

    if (urlParams.has('audio')) {
        const audioValue = urlParams.get('audio');
        if (audioValue === '' || Number(audioValue) === 1 || audioValue == 'on') {
            setItemForLocalStorage('audio', 'true');
            alertDialog('Speaker Reach Test Mode',
                'Speaker Reach is a testing feature. It lets you change how far a speaker\'s coverage reaches, from the Speaker Reach button in the Details panel. Its calculations may not be correct.');
        } else if (audioValue == '0' || audioValue === 'off') {
            localStorage.removeItem('audio');
        }
    }

    /* ?debug=1: fps/item/node overlay; persisted in localStorage. */
    const QS_DEBUG = (window.VRC && VRC.constants && VRC.constants.QS_DEBUG) || 'debug';
    if (urlParams.has(QS_DEBUG)) {
        const debugValue = urlParams.get(QS_DEBUG);
        if (debugValue === '' || Number(debugValue) === 1 || debugValue == 'on') {
            setItemForLocalStorage('debug', 'true');
            debugOverlayEnable();
        } else if (debugValue == '0' || debugValue === 'off') {
            localStorage.removeItem('debug');
            debugOverlayDisable();
        }
    } else if (localStorage.getItem('debug') === 'true') {
        debugOverlayEnable();
    }

    /* simulate RoomOS for testing only */
    if (urlParams.has('RoomOS') || urlParams.has('roomos')) {
        mobileDevice = 'RoomOS';
    }

    if (urlParams.has('tesla') || urlParams.has('Tesla')) {
        mobileDevice = 'Tesla';
    }

    /* RoomOS does not support the Workspace Designer cross-launch */

    if ((mobileDevice === 'RoomOS')) {
        loadDrpDownOverrideScript();
        testiFrame = true;
        newWorkspaceTab = defaultWorkspaceTestSite;
        testNew = true;
    }
    else if ((mobileDevice === 'Tesla')) {
        loadDrpDownOverrideScript();
        requireShareableLinkElement('testA', HTMLElement).setAttribute('style', 'visibility: visible;');
        requireShareableLinkElement('testB', HTMLElement).style.display = '';
    } else {
        requireShareableLinkElement('testA', HTMLElement).setAttribute('style', 'visibility: visible;');
        requireShareableLinkElement('testB', HTMLElement).style.display = '';
    }


    if (urlParams.has('testProduction')) {
        testProduction = true;
    }

    if (urlParams.has('offset')) {
        testOffset = true;
    }

    if (urlParams.has('testNew')) {
        let testNewQueryString = urlParams.get('testNew');
        if (testNewQueryString == '0') {
            console.info('urlParams testNew=0, new feature test is off');
            testNew = false;
            localStorage.removeItem('testNew');
        }
        else {

            setItemForLocalStorage('testNew', 'true');
            testNew = true;
        }
    } else {
        if (localStorage.getItem('testNew') === 'true') {
            testNew = true;
        } else {
            testNew = false;
            localStorage.removeItem('testNew');
        }
    }




    if (urlParams.has('testiFrame')) {
        let testiFrameQueryString = urlParams.get('testiFrame');
        if (testiFrameQueryString == '0') {
            console.info('urlParams testiFramee=0, new feature test is off');
            testiFrame = false;
            localStorage.removeItem('testiFrame');
        }
        else {

            setItemForLocalStorage('testiFrame', 'true');
            testiFrame = true;
        }
    } else {
        if (localStorage.getItem('testiFrame') === 'true') {
            testiFrame = true;
        } else {
            testiFrame = false;
        }
    }

    if (testiFrame) {
        console.info('Testing iFrame is turned On. To turn off use ?testiFrame=0');

    }

    /* WD site: ?wd= > drpWdSite dropdown > localStorage.wd — all via applyWdSiteSelection(). */
    if (urlParams.has('wd')) {
        const wd = urlParams.get('wd');
        if (wd == '0') {
            console.info('urlParams wd=0, custom Workspace Designer tab is turned off');
            applyWdSiteSelection('default');
        } else if (wd === '1') {
            applyWdSiteSelection('default');
            testNew = false;
            setItemForLocalStorage('testNew', String(testNew));
            console.info('urlParams wd=1, Workspace Designer reset to default site.');
        } else {
            const base = decodeURIComponent(wd ?? '');                /* ?wd=https%3A%2F%2Flocalhost%3A3000 */
            const mode = detectWdSiteMode(base);
            if (mode === 'default') {
                applyWdSiteSelection('default');
            } else {
                applyWdSiteSelection('custom', base);
            }
            setItemForLocalStorage('testNew', String(testNew));
            console.info('urlParams wd=', workspaceDesignerTestUrl, 'custom Workspace Designer tab is set.');
        }
    } else {
        const stored = localStorage.getItem('wd');
        const mode = detectWdSiteMode(stored);
        if (mode === 'custom') {
            const display = String(stored).replace(/\/?#\/room\/custom$/, '');
            applyWdSiteSelection('custom', display);
        } else {
            applyWdSiteSelection('default');
        }
    }

    preloadWdCustomFromStorage();

    if (urlParams.has('test2')) {
        console.info('test2 in querystring. Test & test2 fields shown.  Try fields are works in progress, highly experimental and unstable.');
    }

    /* ?split=<0-100> or ?s=<0-100>: open the WD split-view at that width % (forceExact bypasses drag-snap zones). Deferred so drawRoom() finishes first; a pleaseWait dialog masks the iframe-load window. */
    const QS_SPLIT = (window.VRC && VRC.constants && VRC.constants.QS_SPLIT) || 'split';
    const splitParamValue = urlParams.get(QS_SPLIT) || urlParams.get('s');
    if (splitParamValue) {
        const splitPctRaw = parseFloat(splitParamValue);
        if (Number.isFinite(splitPctRaw) && splitPctRaw >= 1) {
            const splitPct = Math.min(100, splitPctRaw);
            setTimeout(() => {
                try {
                    let openingDialog = requireShareableLinkElement('dialogOpeningWorkspace', HTMLDialogElement);
                    if (openingDialog && typeof openingDialog.showModal === 'function'
                        && !openingDialog.open) {
                        openingDialog.showModal();
                    }
                    splitViewOpen(splitPct, true);
                    setTimeout(() => { closeAllDialogModals(); }, 2000);
                } catch (splitInitErr) {
                    console.warn('?split= init failed:', splitInitErr instanceof Error ? splitInitErr.message : splitInitErr);
                }
            }, 800);
        }
    }

    setTimeout(() => {
        canvasToJson();
    }, 1000)

}

function parseShortenedXYUrl(parameters: string) {

    const output = window.VRC.io.shareableUrl!.parseTokens(parameters);
    const roomStateDecodeContext: ShareableUrlStateContext = {
        sanitize: value => DOMPurify.sanitize(value),
        round: round,
        getDefaultLayers: getDefaultLayers,
        ensureGroups: ensureGroups,
        ensureCustomItems: ensureCustomItems,
        randomUUID: () => crypto.randomUUID(),
        certifiedDisplays: certifiedDisplays,
        allDeviceTypes: allDeviceTypes,
        populateRoleFromUrl: populateRoleFromUrl,
        populateColorFromUrl: populateColorFromUrl,
        parseShadingDecimalToBinary: parseShadingDecimalToBinary,
        populateMountFromUrl: populateMountFromUrl,
        parseUrlPoints: window.VRC.io.shareableUrlValues!.parsePoints,
        urlRgbToHex: window.VRC.io.shareableUrlValues!.urlRgbToHex,
        isTextItem: id => typeof id === 'string' && isTextItem(id),
        isDimensionLine: id => typeof id === 'string' && isDimensionLine(id),
        decodeCustomWindowsToken: raw => window.VRC.io.shareableUrlValues!.decodeCustomWindowsToken(
            raw,
            () => crypto.randomUUID()
        ),
        decodeRoomPartWallsDigits: window.VRC.io.shareableUrlValues!.decodeRoomPartWallsDigits,
        isRoomPart: id => typeof id === 'string' && isRoomPart(id),
        isWallChairs: id => typeof id === 'string' && isWallChairs(id),
        ensureCustomItemBaseIds: ensureCustomItemBaseIds,
    };

    const state = roomObj as ShareableUrlStateRoom;
    output.forEach((item) => {

        VRC.io.shareableUrlState!.applyRoomEntityToken(item as ShareableUrlStateToken, state, roomStateDecodeContext);

        VRC.io.shareableUrlState!.applyItemToken(item as ShareableUrlStateToken, state, keyIdObj, roomStateDecodeContext);


    })

    VRC.io.shareableUrlState!.finishRoomFromTokens(state, roomStateDecodeContext);

    return output;

}

/* Reorder roomObj.items to maximize `_` URL compression: group by type prefix (sid), order fewer-attribute items first (each becomes a superset of the prior), then cluster identical attribute-sets/values so labels and shared fragments drop out. Off-stage items (not URL-encoded) are preserved at the end. Mutated in place by copyLinkToClipboard so future shareable links stay compact. */
function reorderItemsForSharing(items: PlacedItemRecord[]) {
    const buckets = new Map<string, ShareableLinkSortEntry[]>();
    const sidOrder: string[] = [];
    const offStage: PlacedItemRecord[] = [];
    const encoderContext = createShareableUrlEncoderContext();
    items.forEach(item => {
        if (itemsOffStageId?.includes(item.id)) { offStage.push(item); return; }
        const { tokens } = VRC.io.shareableUrl!.encodeItem(item as ShareableUrlItem, null, encoderContext);
        if (!tokens) { offStage.push(item); return; }
        if (!buckets.has(tokens.sid)) { buckets.set(tokens.sid, []); sidOrder.push(tokens.sid); }
        buckets.get(tokens.sid)!.push({
            item: item,
            keyCount: tokens.keys.length,
            keySig: tokens.keys.slice().sort().join(','),
            full: tokens.sid + tokens.keys.map(k => tokens.map[k]).join('')
        });
    });
    const ordered: PlacedItemRecord[] = [];
    sidOrder.forEach(sid => {
        buckets.get(sid)!
            .sort((a, b) => a.keyCount - b.keyCount || a.keySig.localeCompare(b.keySig) || a.full.localeCompare(b.full))
            .forEach(e => ordered.push(e.item));
    });
    offStage.forEach(it => ordered.push(it));
    return ordered;
}

/* Rotated room-mode link: materialize the part's walls as real wall items (unit space, room-relative). */
function buildRoomPartWallItems(part: PlacedItemRecord, offsetX: number, offsetY: number, t: number) {
    const surfaces = (part.data_roomSurfaces as ShareableRoomSurface | undefined) || defaultRoomSurfaces;
    const typeToDevice: Record<string, string> = { regular: 'wallStd', glass: 'wallGlass', window: 'wallWindow' };
    const rot = Number(part.rotation) || 0;
    const anchor = { x: Number(part.x) - offsetX, y: Number(part.y) - offsetY, rotation: rot };

    /* Wall items are natively VERTICAL (width = thickness, height = run), so top/bottom
     * walls ride as -90°-rotated vertical walls — same convention as
     * VRC.io.workspaceDesignerExportChildren.pushRoomPartDefaultWalls, so window/glass walls keep their panes on render/export. */
    const localRects = {
        videowall: { x: -t, y: 0, width: t, height: Number(part.width) + 2 * t, wallRot: -90 },
        backwall: { x: -t, y: Number(part.height) + t, width: t, height: Number(part.width) + 2 * t, wallRot: -90 },
        leftwall: { x: -t, y: 0, width: t, height: Number(part.height), wallRot: 0 },
        rightwall: { x: Number(part.width), y: 0, width: t, height: Number(part.height), wallRot: 0 },
    };

    return (Object.keys(localRects) as Array<keyof typeof localRects>).map(wallName => {
        const surface = surfaces[wallName] || {};
        const geom = localRects[wallName];
        const worldUL = findNewTransformationCoordinate(anchor, -geom.x, -geom.y);
        const wall: PlacedItemRecord = {
            id: crypto.randomUUID(),
            data_deviceid: (surface.type && typeToDevice[surface.type]) || 'wallStd',
            x: worldUL.x,
            y: worldUL.y,
            width: geom.width,
            height: geom.height,
            rotation: rot + geom.wallRot,
        };
        if (surface.acousticTreatment) {
            wall.data_labelField = JSON.stringify({ acousticTreatment: true });
        }
        return wall;
    });
}

/* Zoomed into a Room Part, the shareable link is a standalone single-room design of what's on screen — same scoping as the WD export (intersecting items, truncated walls, per-room default walls). */
function buildRoomModeLinkSource(): ShareableLinkSource {
    const state = currentCanvasRoomState();
    if (!isActiveRoomPart) {
        return {
            name: roomObj.name,
            roomWidth: roomObj.room.roomWidth,
            roomLength: roomObj.room.roomLength,
            roomSurfaces: state.roomSurfaces,
            removeDefaultWalls: null, /* null = read the global roomObj.workspace flag */
            software: typeof roomObj.software === 'string' ? roomObj.software : undefined,
            items: roomObj.items,
            offsetX: 0,
            offsetY: 0,
        };
    }

    const items: PlacedItemRecord[] = [];
    roomObj.items.forEach(item => {
        if (item.data_deviceid && isRoomPart(item.data_deviceid)) return;
        if (itemsOffStageId?.includes(item.id)) return;
        const clone = structuredClone(item);
        if ('x' in clone) clone.x = Number(clone.x) - activeRoomX;
        if ('y' in clone) clone.y = Number(clone.y) - activeRoomY;
        items.push(clone);
    });

    truncateWallItemsToRect(items, Number(activeRoomWidth), Number(activeRoomLength), roomPartBoundsMarginUnits());

    if (activeRoomPartItem && activeRoomPartItem.data_deviceid === 'polyRoom'
        && Array.isArray(activeRoomAbsPoints) && activeRoomAbsPoints.length >= 3) {
        const polyLocal = activeRoomAbsPoints.map(p => ({ x: p.x - activeRoomX, y: p.y - activeRoomY }));
        truncateWallItemsToPolygon(items, polyLocal, roomPartBoundsMarginUnits());
    }

    const roomSurfaces = structuredClone(activeDefaultWallsSurfaces());
    let removeDefaultWalls = !!activeDefaultWallsWorkspace().removeDefaultWalls;

    if (activeRoomPartItem && activeRoomPartItem.data_deviceid === 'polyRoom') {
        removeDefaultWalls = true;
    }

    /* Odd-rotated room: walls ride as real wall items (roomShape-style default walls can't rotate). */
    if (activeRoomPartItem && isActiveRoomPartRotated()) {
        if (!removeDefaultWalls) {
            const t = 0.10 * (roomObj.unit === 'feet' ? 3.28084 : 1);
            buildRoomPartWallItems(activeRoomPartItem, activeRoomX, activeRoomY, t).forEach(w => items.push(w));
        }
        removeDefaultWalls = true;
    }

    return {
        /* Standalone room link carries the Room Part's name, falling back to the floor's. */
        name: String(activeRoomPartItem?.data_labelField || roomObj.name),
        roomWidth: activeRoomWidth,
        roomLength: activeRoomLength,
        roomSurfaces: roomSurfaces,
        removeDefaultWalls: removeDefaultWalls,
        software: activeSoftware(),
        items: items,
        offsetX: activeRoomX,
        offsetY: activeRoomY,
    };
}

function createShareableLink() {

    if (itemCount > 750) {
        fullShareLink = 'https://collabexperience.com/'
        fullShareLink = location.origin + location.pathname;
        requireShareableLinkElement('shareLink', HTMLButtonElement).style.display = 'none'
        return;
    }

    listItemsOffStage();
    const linkSrc = buildRoomModeLinkSource();
    linkSrc.items = window.VRC.state.customWindowWalls!.pruneForExport(linkSrc.items);
    let strUrlQuery2 = VRC.io.shareableUrl!.encodeRoomHeader({
        unit: roomObj.unit,
        roomWidth: linkSrc.roomWidth,
        roomLength: linkSrc.roomLength,
        software: linkSrc.software,
        roomHeight: activeRoomHeight(),
        name: linkSrc.name,
        shading: createShareableLinkItemShading(linkSrc.removeDefaultWalls),
        authorVersion: typeof roomObj.authorVersion === 'string' ? roomObj.authorVersion : undefined,
    });

    strUrlQuery2 += VRC.io.shareableUrl!.encodeRoomSurfaceBlocks(linkSrc.roomSurfaces);

    const roomEntityBlocks = VRC.io.shareableUrl!.encodeRoomEntityBlocks(
        roomObj.layers,
        roomObj.groups,
        roomObj.customItems,
        linkSrc.items as ShareableUrlItem[],
        linkSrc.offsetX,
        linkSrc.offsetY
    );
    strUrlQuery2 += roomEntityBlocks.str;
    _layerUrlEncodeMap = roomEntityBlocks.layerMap;
    _groupUrlEncodeMap = roomEntityBlocks.groupMap;
    _customItemUrlEncodeMap = roomEntityBlocks.customItemMap;

    let prevTokens: ShareableUrlItemTokens | null = null; /* tokens of the last actually-emitted item (drives `_` repeat diff) */
    const encoderContext = createShareableUrlEncoderContext();
    linkSrc.items.forEach((item) => {
        const res = VRC.io.shareableUrl!.encodeItem(item as ShareableUrlItem, prevTokens, encoderContext);
        strUrlQuery2 += res.str;
        if (res.str !== '') prevTokens = res.tokens; /* skip off-stage items so the diff base stays the last emitted item */
    });

    fullShareLink = location.origin + location.pathname + '?x=' + strUrlQuery2;
    fullShareLink = fullShareLink.replaceAll(' ', '+');
    fullShareLinkCollabExpBase = 'https://collabexperience.com/' + fullShareLink.match(/\?x=.*/);

    requireShareableLinkElement('shareLink', HTMLButtonElement).setAttribute('href', fullShareLink);

    const qrCodeLinkText = requireShareableLinkElement('qrCodeLinkText', HTMLInputElement);
    qrCodeLinkText.value = 'QR Code Character Length: ' + fullShareLink.length + ' / 2950 max';

    if (fullShareLink.length > 8189 && !firstLoad) {

        if (characterLimitWarningShow) {
            requireShareableLinkElement('characterLimitWarning', HTMLDialogElement).show();
            characterLimitWarningShow = false;
        }

        fullShareLink = 'https://collabexperience.com/'
        fullShareLink = location.origin + location.pathname;
        requireShareableLinkElement('shareLink', HTMLButtonElement).style.display = 'none'

    } else {
        requireShareableLinkElement('characterLimitWarning', HTMLDialogElement).close();
        requireShareableLinkElement('shareLink', HTMLButtonElement).style.display = ''
    }

    qrCodeLinkText.classList.toggle('qr-length-warning', fullShareLink.length > 2500 && fullShareLink.length <= 2950);
    qrCodeLinkText.classList.toggle('qr-length-error', fullShareLink.length > 2950);

    let regex = /^A[01](?:v[0-9\.]+)?b(2[56][09]|79)\dc(200|61)\dB[01]{4,10}(D0a1)?$/;
    let queryParams = new URLSearchParams(window.location.search);



    if (isActiveRoomPart) {
        /* Zoomed-in link is room-scoped; strip ?x= entirely so the address bar carries no room-part state. */
        queryParams.delete("x", strUrlQuery2);
        history.replaceState(null, '', location.origin + location.pathname);
    } else if (regex.test(strUrlQuery2) || fullShareLink.length > 8189) {
        queryParams.delete("x", strUrlQuery2);
        history.replaceState(null, '', location.origin + location.pathname);
    } else {
        queryParams.set("x", strUrlQuery2);
        history.replaceState(null, '', fullShareLink);
    }



    /* resend workspace postmessage with the updated URL */
    postMessageToWorkspace();

    /* only create QR Code if RoomOS and only every 2 seconds for performance */
    if (qrCodeAlwaysOn && requireShareableLinkElement('dialogSave', HTMLDialogElement).open) {
        const qrImage = requireShareableLinkElement('qrCode', HTMLElement).querySelector('img');
        clearTimeout(timerQRcodeOn);

        /* blur the QR code until it is recreated */
        if (qrImage) {
            qrImage.style.filter = 'blur(5px)';
        }

        timerQRcodeOn = setTimeout(() => {
            createQrCode();
        }, 500);

    }

}

function createShareableUrlEncoderContext(): ShareableUrlContext {
    return {
        itemsOffStageId: itemsOffStageId ?? [],
        idKeyObj: idKeyObj,
        round: round,
        isTextItem: id => typeof id === 'string' && isTextItem(id),
        DISCAS_DEFAULT_PERCENT_EL: DISCAS_DEFAULT_PERCENT_EL,
        DISCAS_DEFAULT_ASPECT: DISCAS_DEFAULT_ASPECT,
        deviceTypes: allDeviceTypes,
        isDimensionLine: id => typeof id === 'string' && isDimensionLine(id),
        isWallChairs: id => typeof id === 'string' && isWallChairs(id),
        isRoomPart: id => typeof id === 'string' && isRoomPart(id),
        defaultChairSpacingFeet: DEFAULT_CHAIR_SPACING_FEET,
        defaultChairSpacingMeters: DEFAULT_CHAIR_SPACING_METERS,
        groupUrlEncodeMap: _groupUrlEncodeMap,
        customItemUrlEncodeMap: _customItemUrlEncodeMap,
        layerUrlEncodeMap: _layerUrlEncodeMap,
        hexToUrlRgb: window.VRC.io.shareableUrlValues!.hexToUrlRgb,
        encodeCustomWindowsCompact: window.VRC.io.shareableUrlValues!.encodeCustomWindowsCompact,
        encodeRoomPartWallsDigits: window.VRC.io.shareableUrlValues!.encodeRoomPartWallsDigits,
        unit: roomObj.unit,
    };
}

function createShareableLinkItemShading(removeDefaultWallsOverride: boolean | null = null) {
    const state = currentCanvasRoomState();
    let shadeArray = [];
    if (state.overlaysVisible.cameraCoverage) {
        shadeArray[0] = 1;
    } else {
        shadeArray[0] = 0;
    }

    if (state.overlaysVisible.displayDistanceCoverage) {
        shadeArray[1] = 1;
    } else {
        shadeArray[1] = 0;
    }

    if (state.overlaysVisible.microphoneCoverage) {
        shadeArray[2] = 1;
    } else {
        shadeArray[2] = 0;
    }

    if (state.overlaysVisible.gridLines) {
        shadeArray[3] = 1;
    } else {
        shadeArray[3] = 0;
    }

    if (state.workspace.addCeiling) {
        shadeArray[4] = 1;
    } else {
        shadeArray[4] = 0;
    }


    if (removeDefaultWallsOverride != null ? removeDefaultWallsOverride : state.workspace.removeDefaultWalls) {
        shadeArray[5] = 1;
    } else {
        shadeArray[5] = 0;
    }

    if (state.overlaysVisible.overlayLabels) {
        shadeArray[6] = 1;
    } else {
        shadeArray[6] = 0;
    }

    if (state.overlaysVisible.speakerCoverage) {
        shadeArray[7] = 1;
    } else {
        shadeArray[7] = 0;
    }

    if (state.workspace.theme === 'christmas') {
        shadeArray[8] = 1;

    } else {
        shadeArray[8] = 0;
    }

    return 'B' + shadeArray.join('');

}

function parseShadingDecimalToBinary(newItem: ShareableUrlStateItem, decimalInput: string) {
    let binaryValue = Number(decimalInput).toString(2).split("").reverse();

    if (binaryValue[0] === '1') {
        newItem.data_fovHidden = true;
    }

    if (binaryValue[1] === '1') {
        newItem.data_audioHidden = true;
    }

    if (binaryValue[2] === '1') {
        newItem.data_dispDistHidden = true;
    }

}

function populateColorFromUrl(newItem: ShareableUrlStateItem, place: string | number = -1) {
    let index = Number(place) + 1; /* by default index = 0 is the default, */

    const device = newItem.data_deviceid ? allDeviceTypes[newItem.data_deviceid] : undefined;

    const option = device?.colors?.[index];
    if (option !== undefined) {
        const value = typeof option === 'string' ? option : Object.keys(option).at(-1);
        newItem.data_color = { value, index };
    }
}

function populateRoleFromUrl(newItem: ShareableUrlStateItem, place: string | number = -1) {
    let index = Number(place) + 1; /* by default index = 0 is the default, */

    const device = newItem.data_deviceid ? allDeviceTypes[newItem.data_deviceid] : undefined;

    const option = device?.roles?.[index];
    if (option !== undefined) {
        const value = typeof option === 'string' ? option : Object.keys(option).at(-1);
        newItem.data_role = { value, index };
    }
}

function populateMountFromUrl(newItem: ShareableUrlStateItem, place: string | number = -1) {
    let index = Number(place) + 1; /* by default index = 0 is the default, */

    const device = newItem.data_deviceid ? allDeviceTypes[newItem.data_deviceid] : undefined;

    const option = device?.mounts?.[index];
    if (option !== undefined) {
        const value = typeof option === 'string' ? option : Object.keys(option).at(-1);
        newItem.data_mount = { value, index };
    }

}

function createQrCode() {

    let typeNumber = 0;
    const errorCorrectionLevel = 'L';
    let qr = qrcode(typeNumber, errorCorrectionLevel);
    qr.addData(fullShareLink ?? '');
    qr.make();

    requireShareableLinkElement('qrCode', HTMLElement).innerHTML = qr.createImgTag(); /* This should be innerHTML, no raw qurey string or raw input data is passed*/

    /* Strip the QR library's fixed img width/height so it fits its parent div. */

    const qrImage = requireShareableLinkElement('qrCode', HTMLElement).querySelector('img');
    if (!qrImage) return;
    qrImage.removeAttribute("width");
    qrImage.removeAttribute("height");
    qrImage.style.width = '50%';

    qrImage.style.filter = '';

}
