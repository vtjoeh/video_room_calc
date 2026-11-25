/* Initialize preferences, restore saved state and start Video Room Calculator. */

function requiredInput(id: string): HTMLInputElement {
    const element = document.getElementById(id);
    if (!(element instanceof HTMLInputElement)) throw new Error(`Expected input element #${id}`);
    return element;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isRoomSnapshot(value: unknown): value is RoomObject {
    return isRecord(value)
        && typeof value.name === 'string'
        && (value.unit === 'feet' || value.unit === 'meters')
        && isRecord(value.room)
        && (Array.isArray(value.items) || isRecord(value.items));
}


/* ?split=<1-100> or ?s=<1-100>: show the "Opening Workspace Designer View" pleaseWait dialog immediately (before IDB hydration / onLoad / drawRoom); getQueryString() dismisses it 2s after splitViewOpen(). */
function showEarlySplitDialog() {
    try {
        const params = new URLSearchParams(window.location.search);
        const splitRaw = parseFloat(params.get('split') || params.get('s') || '');
        if (Number.isFinite(splitRaw) && splitRaw >= 1) {
            const dlg = document.getElementById('dialogOpeningWorkspace');
            if (dlg instanceof HTMLDialogElement && !dlg.open) {
                dlg.showModal();
            }
        }
    } catch (err: unknown) {
        console.warn('Early ?split= dialog show failed:', err instanceof Error ? err.message : String(err));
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

        const hasLegacy = (arr: unknown[]) => arr.some(entry => isRecord(entry) && isRecord(entry.items));
        const migrateAll = () => {
            undoArray.forEach(e => window.VRC.migrations?.migrateLegacyItemsShape?.(e));
            redoArray.forEach(e => window.VRC.migrations?.migrateLegacyItemsShape?.(e));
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
            undoArray.forEach(snapshot => {
                if (isRoomSnapshot(snapshot)) VRC.state.roomItems?.dedupe(snapshot);
            });
            redoArray.forEach(snapshot => {
                if (isRoomSnapshot(snapshot)) VRC.state.roomItems?.dedupe(snapshot);
            });
        };

        const finishBoot = () => {
            normalizeAllOverlays();
            dedupeAllSnapshots();
            refinePriorHadData();
            onLoad();
            if (typeof rehydrateBackgroundImageFromIdb === 'function') {
            if (typeof rehydrateBackgroundImageFromIdb === 'function') {
                setTimeout(function () { rehydrateBackgroundImageFromIdb(); }, 250);
            }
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
    }).catch(function (err: unknown) {
        console.warn('IDB hydrate failed; starting with empty undo/redo:', err instanceof Error ? err.message : String(err));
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
        requiredInput('snapGuidelinesCheckBox').checked = true;
    }
    else if (localStorage.getItem('snapGuidelinesCheckBox') === null) {
        requiredInput('snapGuidelinesCheckBox').checked = true;
    } else {
        requiredInput('snapGuidelinesCheckBox').checked = false;
    }

    if (localStorage.getItem('useDefaultUnitCheckBox') === 'true') {
        requiredInput('useDefaultUnitCheckBox').checked = true;
    } else {
        requiredInput('useDefaultUnitCheckBox').checked = false;
    }

    if (localStorage.getItem('useNonWorkspaceItems') === 'true') {
        requiredInput('useNonWorkspaceItemsCheckBox').checked = true;
    } else {
        requiredInput('useNonWorkspaceItemsCheckBox').checked = false;
    }

    if (localStorage.getItem('showDisplayCoverage4x') === 'true') {

        requiredInput('showDisplayCoverage4x').checked = true;
    } else {

        requiredInput('showDisplayCoverage4x').checked = false;
    }

    if (localStorage.getItem('showTiltSlant') === 'true') {
        requiredInput('showTiltSlantCheckBox').checked = true;
    } else {
        requiredInput('showTiltSlantCheckBox').checked = false;
    }

    if (localStorage.getItem('convertDefaultWallsOff') === 'true') {
        requiredInput('convertDefaultWallsOffCheckBox').checked = true;
    } else {
        requiredInput('convertDefaultWallsOffCheckBox').checked = false;
    }

    if (localStorage.getItem('snapIncrementCheckBox') === 'true') {
        requiredInput('snapIncrementCheckBox').checked = true;
        requiredInput('snapToIncrement').disabled = false;
    } else {
        requiredInput('snapIncrementCheckBox').checked = false;
        requiredInput('snapToIncrement').disabled = true;
    }

    if (localStorage.getItem('snapRotationOffCheckBox') !== 'true') {
        requiredInput('snapRotationOffCheckBox').checked = true;
        tr.rotationSnaps([0, 45, 90, 135, 180, 225, 270, 315, 360]);
    } else {
        requiredInput('snapRotationOffCheckBox').checked = false;
        tr.rotationSnaps([]);

    }

    if (localStorage.getItem('autoZposition') === 'true') {
        requiredInput('autoZposition').checked = true;

    } else if (localStorage.getItem('autoZposition') === null) {
        requiredInput('autoZposition').checked = true;
    }
    else {
        requiredInput('autoZposition').checked = false;

    }

    snapToWallEnabled = localStorage.getItem('snapToWallEnabled') !== 'false';
    let snapToWallCheckBox = requiredInput('snapToWallCheckBox');
    if (snapToWallCheckBox) snapToWallCheckBox.checked = snapToWallEnabled;




    const savedSnapIncrement = localStorage.getItem('snapToIncrement');
    if (savedSnapIncrement) {
        requiredInput('snapToIncrement').value = savedSnapIncrement;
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
