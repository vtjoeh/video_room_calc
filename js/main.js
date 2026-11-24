/* Initialize preferences, restore saved state and start Video Room Calculator. */

/* ?split=<1-100> or ?s=<1-100>: show the "Opening Workspace Designer View" pleaseWait dialog immediately (before IDB hydration / onLoad / drawRoom); getQueryString() dismisses it 2s after splitViewOpen(). */
function showEarlySplitDialog() {
    try {
        const params = new URLSearchParams(window.location.search);
        const splitRaw = parseFloat(params.get('split') || params.get('s'));
        if (Number.isFinite(splitRaw) && splitRaw >= 1) {
            const dlg = document.getElementById('dialogOpeningWorkspace');
            if (dlg && typeof dlg.showModal === 'function' && !dlg.open) {
                dlg.showModal();
            }
        }
    } catch (err) {
        console.warn('Early ?split= dialog show failed:', err && err.message);
    }
}

/* Boot: hydrate undo/redo from IDB, then onLoad(). Empty stack if IDB unavailable. */
function bootHydrateThenOnLoad() {
    const idbReady = (typeof window !== 'undefined' && window.idbStore && typeof window.idbStore.hydrateUndoRedoFromIdb === 'function')
        ? window.idbStore.hydrateUndoRedoFromIdb()
        : Promise.resolve({ undo: [], redo: [], priorHadData: false });

    VRC.state.customItemLibrary.hydrateLibraryIds(window.idbStore, updateExportCustomItemsButtonState);

    idbReady.then(function (state) {
        undoArray = Array.isArray(state.undo) ? state.undo : [];
        redoArray = Array.isArray(state.redo) ? state.redo : [];
        priorUndoArrayHasData = !!state.priorHadData;

        const hasLegacy = (arr) => arr.some(e => e && e.items
            && !Array.isArray(e.items)
            && typeof e.items === 'object');
        const migrateAll = () => {
            undoArray.forEach(e => window.VRC.migrations.migrateLegacyItemsShape(e));
            redoArray.forEach(e => window.VRC.migrations.migrateLegacyItemsShape(e));
        };
        const needsMigration = hasLegacy(undoArray) || hasLegacy(redoArray);

        /* Recompute priorUndoArrayHasData from item content (IDB priorHadData is over-broad on empty boot snapshots). */
        const refinePriorHadData = () => {
            priorUndoArrayHasData = undoArray.some(e => e && roomObjHasAnyItems(e));
        };

        /* Normalize overlaysVisible on hydrated undo/redo snapshots. */
        const normalizeAllOverlays = () => {
            undoArray.forEach(ensureOverlaysVisibleDefaulted);
            redoArray.forEach(ensureOverlaysVisibleDefaulted);
        };

        /* Defensive: older poisoned snapshots can carry duplicate item ids; strip them once at hydrate time. */
        const dedupeAllSnapshots = () => {
            undoArray.forEach(obj => VRC.state.roomItems.dedupe(obj));
            redoArray.forEach(obj => VRC.state.roomItems.dedupe(obj));
        };

        const finishBoot = () => {
            normalizeAllOverlays();
            dedupeAllSnapshots();
            refinePriorHadData();
            onLoad();
            if (typeof rehydrateBackgroundImageFromIdb === 'function') {
                setTimeout(function () { rehydrateBackgroundImageFromIdb(); }, 250);
            }
        };

        if (needsMigration) {
            if (typeof window.VRC?.migrations?.migrateLegacyItemsShape === 'function') {
                migrateAll();
                finishBoot();
            } else {
                loadScriptOnce(VRC.constants.SCRIPT_MIGRATE_LEGACY_ITEMS).then(() => {
                    migrateAll();
                    finishBoot();
                }).catch(() => {
                    finishBoot();
                });
            }
        } else {
            finishBoot();
        }
    }).catch(function (err) {
        console.warn('IDB hydrate failed; starting with empty undo/redo:', err && err.message);
        undoArray = [];
        redoArray = [];
        priorUndoArrayHasData = false;
        onLoad();
    });
}

function onLoad() {

    /* Populate template tiles synchronously so the New Room dialog has them before getQueryString() may call openNewRoomDialog(). */
    ensureTemplatesPopulated();

    redirectToCollabExpereince();
    updateSelectVideoDeviceOptions();
    getQueryString();

    saveToUndoArray();
    postHeartbeat();
    setTimeout(() => {
        addressBarUpdate = true;
    }, pageLoadTimeBeforeAddresBarUpdate);

    if (localStorage.getItem('snapGuidelinesCheckBox') === 'true') {
        document.getElementById('snapGuidelinesCheckBox').checked = true;
    }
    else if (localStorage.getItem('snapGuidelinesCheckBox') === null) {
        document.getElementById('snapGuidelinesCheckBox').checked = true;
    } else {
        document.getElementById('snapGuidelinesCheckBox').checked = false;
    }

    if (localStorage.getItem('useDefaultUnitCheckBox') === 'true') {
        document.getElementById('useDefaultUnitCheckBox').checked = true;
    } else {
        document.getElementById('useDefaultUnitCheckBox').checked = false;
    }

    if (localStorage.getItem('useNonWorkspaceItems') === 'true') {
        document.getElementById('useNonWorkspaceItemsCheckBox').checked = true;
    } else {
        document.getElementById('useNonWorkspaceItemsCheckBox').checked = false;
    }

    if (localStorage.getItem('showDisplayCoverage4x') === 'true') {

        document.getElementById('showDisplayCoverage4x').checked = true;
    } else {

        document.getElementById('showDisplayCoverage4x').checked = false;
    }

    if (localStorage.getItem('showTiltSlant') === 'true') {
        document.getElementById('showTiltSlantCheckBox').checked = true;
    } else {
        document.getElementById('showTiltSlantCheckBox').checked = false;
    }

    if (localStorage.getItem('convertDefaultWallsOff') === 'true') {
        document.getElementById('convertDefaultWallsOffCheckBox').checked = true;
    } else {
        document.getElementById('convertDefaultWallsOffCheckBox').checked = false;
    }

    if (localStorage.getItem('snapIncrementCheckBox') === 'true') {
        document.getElementById('snapIncrementCheckBox').checked = true;
        document.getElementById('snapToIncrement').disabled = false;
    } else {
        document.getElementById('snapIncrementCheckBox').checked = false;
        document.getElementById('snapToIncrement').disabled = true;
    }

    if (localStorage.getItem('snapRotationOffCheckBox') !== 'true') {
        document.getElementById('snapRotationOffCheckBox').checked = true;
        tr.rotationSnaps([0, 45, 90, 135, 180, 225, 270, 315, 360]);
    } else {
        document.getElementById('snapRotationOffCheckBox').checked = false;
        tr.rotationSnaps([]);

    }

    if (localStorage.getItem('autoZposition') === 'true') {
        document.getElementById('autoZposition').checked = true;

    } else if (localStorage.getItem('autoZposition') === null) {
        document.getElementById('autoZposition').checked = true;
    }
    else {
        document.getElementById('autoZposition').checked = false;

    }

    snapToWallEnabled = localStorage.getItem('snapToWallEnabled') !== 'false';
    let snapToWallCheckBox = document.getElementById('snapToWallCheckBox');
    if (snapToWallCheckBox) snapToWallCheckBox.checked = snapToWallEnabled;




    if (localStorage.getItem('snapToIncrement')) {
        document.getElementById('snapToIncrement').value = localStorage.getItem('snapToIncrement');
    }

    firstLoad = false;

    createEquipmentMenu();

    addEventUpdateItemsDropDown()

    makeButtonsVisible();

    updateRemoveDefaultWallsCheckBox();

    updateModeStatusBadge();
}

showEarlySplitDialog();
bootHydrateThenOnLoad();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then((registration) => {
    console.log('Service Worker registered:', registration);
    /* Force an immediate byte-compare check against sw.js (and its
     * importScripts, i.e. js/version.js) on every load, rather than
     * waiting on the browser's internal (~24h) background check. Cheap:
     * this is a network HEAD/GET-equivalent check, not a full re-cache --
     * the cache refreshes when APP_VERSION or BUILD_VERSION changes. */
    registration.update();
  }).catch((error) => {
    console.log('Service Worker registration failed:', error);
  });
}
