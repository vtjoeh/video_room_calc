/* Undo and redo snapshots and history navigation. */

function requiredButton(id: string): HTMLButtonElement {
    const element = document.getElementById(id);
    if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected button element #${id}`);
    return element;
}

/* True iff obj.items has any entries (flat array or legacy buckets). */
function roomObjHasAnyItems(value: unknown): boolean {
    if (!isRecord(value) || !value.items) return false;
    const items = value.items;
    if (Array.isArray(items)) return items.length > 0;
    if (!isRecord(items)) return false;
    for (const key in items) {
        if (!Object.prototype.hasOwnProperty.call(items, key)) continue;
        const arr = items[key];
        if (Array.isArray(arr) && arr.length > 0) return true;
    }
    return false;
}

function reloadLastNonEmptyDesign() {
    if (!undoArray.some(e => e && roomObjHasAnyItems(e))) return;
    btnUndoClicked();
    while (undoArray.length > 1 && !roomObjHasAnyItems(roomObj)) {
        btnUndoClicked();
    }
}

/* Undo/redo restore: incremental patch when safe, else full drawRoom(). */
function restoreSnapshotToCanvas(prev: RoomObject, next: RoomObject): void {
    const undoApply = window.VRC && window.VRC.undoApply;
    const fallback = !undoApply || undoApply.requiresFullRedraw(prev, next);

    /* saveToUndoArray() strips backgroundImageFile from every snapshot, so installing one drops the floor
     * plan's bytes from roomObj while the <img> keeps the picture on screen. Recovery used to depend on the
     * IDB library still holding the blob, which it does not once that entry is evicted or deleted, and the
     * next save then wrote a room with no floor plan in it. Carry the live bytes across whenever the snapshot
     * is of the same picture, which is the same bgImageId test requiresFullRedraw() uses. */
    const prevBgId = (prev && prev.backgroundImage && prev.backgroundImage.bgImageId) || undefined;
    const nextBgId = (next && next.backgroundImage && next.backgroundImage.bgImageId) || undefined;
    if (next && next.backgroundImage && !next.backgroundImageFile
        && prev && prev.backgroundImageFile && prevBgId === nextBgId) {
        next.backgroundImageFile = prev.backgroundImageFile;
    }

    roomObj = next;
    migrateLegacyCeilingKitMounts(roomObj);
    /* Backfill missing overlaysVisible before any reader touches it. */
    ensureOverlaysVisibleDefaulted(roomObj);
    /* Defensive: strip duplicate item ids from a poisoned snapshot BEFORE materialising Konva nodes, else they survive as phantoms in canvasNodesMap / roomObjItemsMap. */
    VRC.state.roomItems?.dedupe(roomObj);
    unit = roomObj.unit;

    if (fallback) {
        /* Full redraw can lose items while zoomed — reset zoom first. */
        zoomInOut('reset');
        drawRoom(true, true, true);
    } else {
        applyRoomObjDelta(prev, next);
        /* Floor-plan mode is item-derived; the fast path skips drawRoom so refresh the mode UI here. */
        applyMultiRoomModeUi();
    }
}

function btnUndoClicked(): void {

    if (!(polyBuilderMode === 'none' || polyBuilderMode === '')) {
        closeAllDialogModals();
        polyBuilderOn(false);
        updateItem();
        return;
    };


    showUndoRedoRoomOs();

    clearTimeout(undoArrayTimer);

    /* Zoomed into a Room Part with no in-room edits (undo top is still the entry captured
     * at zoom-in): the zoom-in itself is the undo step — return to the full floor plan
     * WITHOUT popping a real edit. Memory-only; nothing is written to IDB for this. */
    if (isActiveRoomPart && activeRoomPartItem
        && (undoArray.length ? undoArray[undoArray.length - 1] : null) === roomPartZoomUndoBaselineEntry) {
        showEntireFloor(true);
        enableBtnUndoRedo();
        return;
    }

    if (undoArray.length > 0) {
        const movedEntry = undoArray.pop();
        if (movedEntry === undefined) return;
        redoArray.push(movedEntry);
        const prev = roomObj;
        const snapshot = undoArray[undoArray.length - 1];
        if (!isRoomSnapshot(snapshot)) return;
        const next = structuredClone(snapshot);
        restoreSnapshotToCanvas(prev, next);

        /* Zoomed into a Room Part: once undo resurfaces the entry that was on top at zoom-in (every in-room edit reversed), return to the full floor plan so the user sees it. dontSaveUndo=true keeps the redo stack intact. */
        if (isActiveRoomPart && activeRoomPartItem
            && roomPartZoomUndoBaselineEntry
            && undoArray[undoArray.length - 1] === roomPartZoomUndoBaselineEntry) {
            showEntireFloor(true);
        }

        enableBtnUndoRedo();
        setTimeout(() => {
            createShareableLink();
        }, 750);

        /* Mirror in-memory pop onto IDB. */
        if (typeof window !== 'undefined' && window.idbStore) {
            window.idbStore.undoPopLast();
            window.idbStore.redoAdd(structuredClone(movedEntry));
        }

        if (typeof rehydrateBackgroundImageFromIdb === 'function') {
            rehydrateBackgroundImageFromIdb();
        }
    }
}

function btnRedoClicked(): void {

    if (!(polyBuilderMode === 'none' || polyBuilderMode === '')) {
        closeAllDialogModals();
        polyBuilderOn(false);
        updateItem();
        return;
    };

    showUndoRedoRoomOs()

    if (redoArray.length > 0) {
        const movedEntry = redoArray.pop();
        if (movedEntry === undefined) return;
        undoArray.push(movedEntry);
        const prev = roomObj;
        const snapshot = undoArray[undoArray.length - 1];
        if (!isRoomSnapshot(snapshot)) return;
        const next = structuredClone(snapshot);
        restoreSnapshotToCanvas(prev, next);
        setTimeout(() => {
            createShareableLink();

        }, 500);

        /* Mirror onto IDB. */
        if (typeof window !== 'undefined' && window.idbStore) {
            window.idbStore.redoPopLast();
            window.idbStore.undoAdd(structuredClone(movedEntry));
        }

        if (typeof rehydrateBackgroundImageFromIdb === 'function') {
            rehydrateBackgroundImageFromIdb();
        }
    }
    enableBtnUndoRedo();
}

function enableBtnUndoRedo() {
    /* Zoomed into a Room Part with no in-room edits: undo = "back to floor plan", so the button stays clickable even with nothing real to pop. */
    const zoomUndoAvailable = isActiveRoomPart && activeRoomPartItem
        && (undoArray.length ? undoArray[undoArray.length - 1] : null) === roomPartZoomUndoBaselineEntry;
    if (undoArray.length > 1 || zoomUndoAvailable) {
        requiredButton('btnUndo').disabled = false;
    } else {
        requiredButton('btnUndo').disabled = true;
    }
    if (redoArray.length > 0) {
        requiredButton('btnRedo').disabled = false;
    } else {
        requiredButton('btnRedo').disabled = true;
    }
}

function saveToUndoArray(): void {

    let strUndoArrayLastItem: string;
    let roomObj2 = structuredClone(roomObj);
    delete roomObj2.backgroundImageFile;

    let strRoomObj = JSON.stringify(roomObj2);

    if (undoArray.length === 0) {
        strUndoArrayLastItem = '';
    } else {
        strUndoArrayLastItem = JSON.stringify(undoArray[undoArray.length - 1]);
    }

    strRoomObj = strRoomObj.trim();
    strUndoArrayLastItem = strUndoArrayLastItem.trim();

    let pushedNewEntry = false;
    let trNodesOnlyChange = false;
    const previousSnapshot = undoArray[undoArray.length - 1];

    /* Dedup: exact match noop; selection-only preserves redo; else push+clear redo. */
    if (strRoomObj === strUndoArrayLastItem) {
        /* exact dedup */
    } else if (
        undoArray.length > 0 &&
        window.VRC &&
        window.VRC.undoApply &&
        isRoomSnapshot(previousSnapshot)
        && window.VRC.undoApply.isOnlyTrNodesChanged(roomObj2, previousSnapshot)
    ) {
        trNodesOnlyChange = true;
    } else {
        undoArray.push(structuredClone(roomObj2));
        pushedNewEntry = true;
        createShareableLink();
    }

    /* Selection-only change preserves redo stack. */
    const hadRedo = !trNodesOnlyChange && redoArray.length > 0;
    if (!trNodesOnlyChange) redoArray = [];

    enableBtnUndoRedo();

    if (undoArray.length > maxUndoArrayLength) {
        undoArray.shift();
    }

    /* Fire-and-forget IDB persist; cap enforced in idbStore. */
    if (pushedNewEntry && typeof window !== 'undefined' && window.idbStore) {
        window.idbStore.undoAdd(structuredClone(roomObj2));
        if (hadRedo) window.idbStore.redoClearAll();
    } else if (hadRedo && typeof window !== 'undefined' && window.idbStore) {
        window.idbStore.redoClearAll();
    }

    postMessageToWorkspace();

}
