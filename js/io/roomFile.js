/* Read and write saved room files and route local file uploads. */

// import a file by dragging and dropping it into the tab
function setupDragAndDropImport() {
    const onFileDrop = (e) => {
        e.preventDefault();
        const item = e.dataTransfer?.items?.[0];
        if (item && item.kind === 'file') {
            const file = item.getAsFile();
            if (file.type && file.type.startsWith('image/')) { /* image drop → background image */
                processBackgroundImageFile(file, file.name);
                document.getElementById("defaultOpenTab").click();
                document.getElementById("subTabRoomFloorPlan").click();
                alertDialog('', 'Image dropped as background image.');
                return;
            }
            const fileName = file.name;
            const reader = new FileReader();
            reader.readAsText(file, 'UTF-8');
            reader.onload = function (evt) {
                /* Delegate to routeUploadedFileText() so drag-drop and the file picker behave identically (it detects VRC JSON / WD JSON / Cisco xConfig .txt by content). */
                try {
                    routeUploadedFileText(evt.target.result, fileName);
                } catch (error) {
                    console.error(error);
                    alert(`Error loading file '${fileName}':\n\n${error.message}`);
                }
            }
        }
    }

    document.body.addEventListener('dragover', e => e.preventDefault())
    document.body.addEventListener('drop', onFileDrop)
}

function importJson(jsonFile) {
    let jsonFileType = false;
    console.info('uploading file....');
    roomObj.roomId = createRoomId();

    /* VRC Custom Item Library file — checked FIRST (top-level `vrcCustomItems` is the narrowest discriminator). Its handler doesn't reset the room, swap roomObj, or open the loading modal; it just adds template(s) and (single-record) drops one instance. Routing here avoids the loading-modal flicker. */
    if (Array.isArray(jsonFile.vrcCustomItems)) {
        importCustomItemsFile(jsonFile);
        document.getElementById('fileUpload').value = null;
        return;
    }

    if ('room' in jsonFile) {
        if ((jsonFile.room.roomWidth && jsonFile.room.roomLength && 'roomHeight' in jsonFile.room)) {
            jsonFileType = 'vrc';
        } else {
            console.info('Import Workspace Designer: JSON file missing roomWidth, roomLength or roomHeight')
        }
    }
    else if ('customObjects' in jsonFile) {
        jsonFileType = 'workspaceDesigner';
    }
    else {
        jsonFileType = false;
        console.info('Import Workspace Designer: Room paramter missing from JSON file')
    }

    zoomInOut('reset');

    document.getElementById('dialogLoadingTemplate').showModal();

    document.getElementById("defaultOpenTab").click();
    document.getElementById("subTabRoomSetup").click();

    setTimeout(() => {
        closeAllDialogModals();
    }, 3000);

    if (jsonFileType === 'vrc') {

        resetRoomObj();

        convertMetersFeet(true, jsonFile.unit);

        isBackgroundImageFloorFileLoad = true;


        setTimeout(() => {
            roomObj = structuredClone(jsonFile);
            migrateLegacyOverlayKeys(roomObj);
            roomObj.trNodes = [];
            /* Third-party .vrc.json may omit `version`; backfill so createShareableLink never interpolates "undefined" into the URL grammar (which corrupts roomWidth on re-parse). */
            if (!roomObj.version) roomObj.version = version;

            roomObj.multiRoomFloorPlanMode = !!roomObj.multiRoomFloorPlanMode;

            /* An imported room can carry a hostile SVG data URL; strip it before it reaches roomObj / IDB / re-export. '' falls through to the invalid-image branch below. */
            if ('backgroundImageFile' in jsonFile) {
                roomObj.backgroundImageFile = sanitizeSvgDataUrl(roomObj.backgroundImageFile);
            }

            if ('backgroundImageFile' in jsonFile && isValidBackgroundImageDataUrl(roomObj.backgroundImageFile)) {
                backgroundImageFloor.src = roomObj.backgroundImageFile;
                insertKonvaBackgroundImageFloor();
                turnOnBackgroundImageButtons();
                /* Persist to the IDB "Recent Floor Plans" library so reloads / "Reload last design" can rehydrate without the data URL riding in undo snapshots (no-op if already present). */
                if (typeof persistImportedBackgroundImageToIdb === 'function') {
                    persistImportedBackgroundImageToIdb();
                }
                setTimeout(() => {
                    isBackgroundImageFloorFileLoad = false;

                }, 1000);
            } else if ('backgroundImageFile' in jsonFile && !isValidBackgroundImageDataUrl(roomObj.backgroundImageFile)) {
                /* Invalid image value (e.g. blob: URL from an old buggy export, or an SVG that sanitized to nothing). Strip it, then try IDB rehydration as a fallback. */
                console.warn('[VRC] Imported file has invalid backgroundImageFile — stripping:', String(jsonFile.backgroundImageFile).slice(0, 80));
                delete roomObj.backgroundImageFile;
                if (roomObj.backgroundImage && roomObj.backgroundImage.bgImageId
                    && typeof rehydrateBackgroundImageFromIdb === 'function') {
                    rehydrateBackgroundImageFromIdb().finally(function () {
                        isBackgroundImageFloorFileLoad = false;
                    });
                } else {
                    isBackgroundImageFloorFileLoad = false;
                }
            } else if (jsonFile.backgroundImage && jsonFile.backgroundImage.bgImageId
                && typeof rehydrateBackgroundImageFromIdb === 'function') {
                /* No embedded data URL but the file references an IDB-library image — try to rehydrate (helper drops the ref if it was evicted / on another machine). */
                rehydrateBackgroundImageFromIdb().finally(function () {
                    isBackgroundImageFloorFileLoad = false;
                });
            } else {
                isBackgroundImageFloorFileLoad = false;
            }

            if (!('roomSurfaces' in roomObj)) {
                roomObj.roomSurfaces = structuredClone(defaultRoomSurfaces);
            }

            if (!('layers' in roomObj) || !Array.isArray(roomObj.layers) || roomObj.layers.length === 0) {
                roomObj.layers = getDefaultLayers();
            } else {
                ensureDefaultLayers(roomObj.layers);
            }

            /* Ensure groups array is present (older VRC files won't have it) */
            ensureGroups();

            /* Backfill customItemBaseId for customItems lacking one (pre-library VRC files); mirrors the WD import path. */
            ensureCustomItems();
            ensureCustomItemBaseIds();

            /* Legacy-shape migration: old .vrc.json had `items: { videoDevices: [...], ... }`; current shape is a flat array. Detect inline, then migrate sync (helper loaded) or lazy-load then finish in .then(). */
            const needsLegacyMigration = roomObj.items
                && !Array.isArray(roomObj.items)
                && typeof roomObj.items === 'object';

            const finishVrcImport = () => {
                document.getElementById('removeDefaultWallsCheckBox').checked = roomObj.workspace.removeDefaultWalls || false;
                document.getElementById('removeDefaultWallsCheckBox2').checked = roomObj.workspace.removeDefaultWalls || false;
                document.getElementById('removeDefaultWallsCheckBox3').checked = roomObj.workspace.removeDefaultWalls || false;
                document.getElementById('addCeilingCheckBox').checked = roomObj.workspace.addCeiling || false;
                migrateLegacyCeilingKitMounts(roomObj);
                VRC.state.roomItems.dedupe(roomObj);
                roomObj.items = reorderItemsForSharing(roomObj.items); /* pre-optimize URL order on load, same as the template-link click */
                drawRoom(true, false, false);
            };

            if (needsLegacyMigration) {
                if (typeof window.VRC?.migrations?.migrateLegacyItemsShape === 'function') {
                    window.VRC.migrations.migrateLegacyItemsShape(roomObj);
                    finishVrcImport();
                } else {
                    loadScriptOnce(VRC.constants.SCRIPT_MIGRATE_LEGACY_ITEMS).then(() => {
                        window.VRC.migrations.migrateLegacyItemsShape(roomObj);
                        finishVrcImport();
                    });
                }
            } else {
                finishVrcImport();
            }
        }, 1500);

    }
    else if (jsonFileType === 'workspaceDesigner') {
        importWorkspaceDesignerFile(jsonFile);
    }
    else {
        console.info('Import: JSON file upload, improper format');
        alert('Unable to import. Improper JSON format.');
    }

    document.getElementById('fileUpload').value = null;
}

/* Route raw uploaded file text to the right importer (JSON, xConfig, or alert). JSON.parse first (xConfig isn't valid JSON). Shared by the picker and drag-and-drop. */
function routeUploadedFileText(text, fileName) {
    closeAllDialogModals();

    let jsonFile = null;
    try {
        jsonFile = JSON.parse(text);
    } catch (_e) {
        jsonFile = null;
    }

    if (jsonFile && typeof jsonFile === 'object') {
        importJson(jsonFile);
        return;
    }

    /* Three xConfig flavours (raw RoomOS "*c xConfiguration…", exported "xConfiguration…", bare key dump); regex covers all three — see notes/XCONFIG.md. */
    if (typeof text === 'string' && /^((?:\*c )?xConfiguration\b)|(Audio\sPeripherals\sMicrophone\s1\sPlacement)|(Cameras\sCamera\s1\sPlacement\sRX)/m.test(text)) {
        importXConfigFile(text, fileName);
        return;
    }

    console.info('Import: unrecognized file format', fileName);
    alert(`Unable to import '${fileName || 'file'}'. The file is not a valid VRC/Workspace Designer JSON file or a Cisco xConfiguration .txt file.`);
}

async function openFileWithPicker() {
    if ('showOpenFilePicker' in window) {
        try {
            const [handle] = await window.showOpenFilePicker({
                types: [
                    { description: 'JSON files', accept: { 'application/json': ['.json'] } },
                    { description: 'Text files', accept: { 'text/plain': ['.txt'] } }
                ],
                multiple: false
            });
            const file = await handle.getFile();
            const text = await file.text();
            routeUploadedFileText(text, file.name);
            return true;
        } catch (err) {
            if (err.name !== 'AbortError') console.error('File open failed:', err);
        }
    }
    return false;
}

async function saveFileWithPicker(content, suggestedName, mimeType = 'text/plain') {
    if (!('showSaveFilePicker' in window)) return false; // unsupported, use download fallback
    try {
        const handle = await window.showSaveFilePicker({
            suggestedName: suggestedName,
            types: [{ description: mimeType, accept: { [mimeType]: ['.json', '.png', '.txt'] } }]
        });
        const writable = await handle.createWritable();
        await writable.write(content);
        await writable.close();
        return true;
    } catch (err) {
        if (err.name === 'AbortError') return true; // user cancelled, do not fall back
        console.error('File save failed:', err);
        return false; // real error, use download fallback
    }
}

async function downloadWithFallback(content, fileName, mimeType = 'text/plain') {
    const saved = await saveFileWithPicker(content, fileName, mimeType);
    if (!saved) {
        const link = document.createElement("a");
        const file = new Blob([content], { type: mimeType });
        link.href = URL.createObjectURL(file);
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(link.href);
    }
}

function downloadJsonWorkpaceFile(workspaceObj) {
    const content = JSON.stringify(workspaceObj, null, 5);
    const downloadRoomName = workspaceObj.title.replace(/[/\\?%*:|"<>]/g, '-').trim() + '.json';
    downloadWithFallback(content, downloadRoomName, 'text/plain');
}

/* download native VRC file format */
/* Build the serialized .vrc.json payload + the suggested file name for
 * the current roomObj. Shared by the local Save (downloadRoomObj) and
 * the Webex cloud-storage PoC (js/pocLoginCloud.js) so both paths emit
 * byte-identical files. Exposed via window.VRC.roomFile. */
function buildRoomObjJsonPayload() {
    /* create a time stamp */
    let tzoffset = (new Date()).getTimezoneOffset() * 60000;
    let localISOTime = (new Date(Date.now() - tzoffset)).toISOString().slice(0, -1);
    localISOTime = localISOTime.replaceAll(/:/g, '');
    let downloadRoomName = 'VideoRoomCalc_' + localISOTime;

    /* use the roomObj clone, but remove unneeded objects and arrange the order so the name is at the top of the file */
    let roomObj2 = structuredClone(roomObj);
    delete roomObj2.room;
    delete roomObj2.trNodes;
    roomObj2.items = window.VRC.state.customWindowWalls.pruneForExport(roomObj2.items);
    let roomItems = {};
    roomItems.room = {};
    roomItems.name = roomObj.name;
    roomItems.date = new Date();
    roomItems.room.roomWidth = roomObj.room.roomWidth;
    roomItems.room.roomLength = roomObj.room.roomLength;
    roomItems.room.roomHeight = roomObj.room.roomHeight;

    /* because undo might mess up roomObj.backgroundImageFile, just add the current background image to roomObj2 or get rid of all references to the backgroundImage */
    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();
    if (konvaBackgroundImageFloor && 'backgroundImage' in roomObj2) {
        /* Never persist a blob: URL, which is what the <img> carries after an IDB rehydration: they are
         * session-scoped and break on reload/import. currentBackgroundImageDataUrl() is what keeps a visible
         * floor plan saveable when neither the <img> nor roomObj still holds the original bytes. */
        const dataUrl = currentBackgroundImageDataUrl();
        if (dataUrl) {
            roomObj2.backgroundImageFile = dataUrl;
            roomObj.backgroundImageFile = dataUrl;
        } else {
            delete roomObj2.backgroundImageFile;
        }
    } else {
        delete roomObj2.backgroundImageFile;
        delete roomObj2.backgroundImage;
    }

    let newRoomObj = { ...roomItems, ...roomObj2 };
    const content = JSON.stringify(newRoomObj, null, 5);

    if (roomObj2.name && roomObj2.name.length > 1) {
        downloadRoomName = roomObj2.name.replace(/[/\\?%*:|"<>]/g, '-');
    }
    const fileName = downloadRoomName.trim() + '.vrc.json';

    return { content, fileName, roomName: roomObj.name || '', roomId: roomObj.roomId || '' };
}

async function downloadRoomObj() {
    const { content, fileName } = buildRoomObjJsonPayload();
    downloadWithFallback(content, fileName, 'text/plain');
}

function registerRoomFileUpload() {
    fileJsonUpload.addEventListener('change', async function (e) {
        closeAllDialogModals();

        const opened = await openFileWithPicker();
        if (opened) return;

        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const fileName = file.name;
            let reader = new FileReader();
            reader.readAsText(file);
            reader.onload = function () {
                routeUploadedFileText(reader.result, fileName);
            };
        }
    });
}
