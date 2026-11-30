/* Storage totals and clear controls. */

/* ---- Storage and Local Data dialog (Room -> Settings). Per-bucket counts + Clear Undo/Redo and Clear All actions. See notes/COMMENT_NOTES.md. ---- */

/* Format a byte count as a human-friendly string (KB/MB/GB). */
function _formatStorageBytes(bytes: unknown): string {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '—';
    const KB = 1024;
    const MB = KB * 1024;
    const GB = MB * 1024;
    if (bytes >= GB) return (bytes / GB).toFixed(2) + ' GB';
    if (bytes >= MB) return (bytes / MB).toFixed(1) + ' MB';
    if (bytes >= KB) return (bytes / KB).toFixed(0) + ' KB';
    return String(bytes) + ' B';
}

/* Format "N / cap" for the per-bucket rows; shows just the count if cap is null/undefined. */
function _formatStorageCount(count: unknown, cap: unknown): string {
    if (typeof count !== 'number' || !isFinite(count)) return '—';
    if (typeof cap === 'number' && isFinite(cap) && cap > 0) {
        return String(count) + ' / ' + String(cap);
    }
    return String(count);
}

/* True when any WD iframe (split-view or Cisco-internal floating) is loaded in memory; reflects memory state, not panel visibility. */
function _isWorkspaceDesignerIframeOpen(): boolean {
    if (typeof splitViewState !== 'undefined' && splitViewState && splitViewState.iframeLoaded) {
        return true;
    }
    const floatIframe = document.getElementById('iFrameFloatingWorkspace');
    if (floatIframe instanceof HTMLIFrameElement) {
        const src = floatIframe.getAttribute('src') || floatIframe.src || '';
        if (src && src !== 'about:blank') return true;
    }
    return false;
}

/* Close any open WD iframe(s) and release the loaded page so the browser reclaims memory. No-op when nothing is loaded. */
function storageErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function _closeWorkspaceDesignerIframe(): void {
    if (typeof splitViewState !== 'undefined' && splitViewState
        && splitViewState.isActive && typeof splitViewClose === 'function') {
        try { splitViewClose(); } catch (error: unknown) {
            console.warn('[storageDialog] splitViewClose failed:', storageErrorMessage(error));
        }
    }
    const splitIframe = document.getElementById('splitViewIframe');
    if (splitIframe instanceof HTMLIFrameElement) {
        try { splitIframe.src = 'about:blank'; } catch (e) { /* ignore */ }
    }
    if (typeof splitViewState !== 'undefined' && splitViewState) {
        splitViewState.iframeLoaded = false;
    }
    const floatIframe = document.getElementById('iFrameFloatingWorkspace');
    if (floatIframe instanceof HTMLIFrameElement) {
        const src = floatIframe.getAttribute('src') || floatIframe.src || '';
        if (src && src !== 'about:blank') {
            try { floatIframe.src = 'about:blank'; } catch (e) { /* ignore */ }
        }
    }
    if (typeof testiFrameInitialized !== 'undefined') {
        testiFrameInitialized = false;
    }
}

/* Refresh the per-bucket count cells and total/IDB lines; called on dialog open and after Clear Undo/Redo. */
function _refreshStorageDialogCounts(): void {
    const totalLineEl = document.getElementById('storageDialogTotalLine');
    const idbLineEl = document.getElementById('storageDialogIdbLine');
    const undoCellEl = document.getElementById('storageCountUndo');
    const redoCellEl = document.getElementById('storageCountRedo');
    const customCellEl = document.getElementById('storageCountCustomItems');
    const bgCellEl = document.getElementById('storageCountBgImages');
    const wdCellEl = document.getElementById('storageWorkspaceDesignerStatus');

    /* The WD row is independent of IDB (in-memory iframe state); populate it first so it updates even when IDB is unavailable. */
    if (wdCellEl) {
        wdCellEl.textContent = _isWorkspaceDesignerIframeOpen() ? 'Open' : 'Closed';
    }

    const idbAvailable = !!(window.idbStore && typeof window.idbStore.isAvailable === 'function' && window.idbStore.isAvailable());

    if (idbLineEl) {
        idbLineEl.textContent = idbAvailable
            ? 'IndexedDB: available'
            : 'IndexedDB: unavailable (undo/redo and library features disabled)';
    }

    /* Per-bucket caps from idbStore._constants when exposed, else fallbacks matching src/js/idbStorage.ts. */
    let caps = { undo: 100, redo: 100, customItems: 1000, bgImages: 10 };
    if (window.idbStore && window.idbStore._constants) {
        const c = window.idbStore._constants;
        caps.undo = c.MAX_UNDO_ENTRIES || caps.undo;
        caps.redo = c.MAX_REDO_ENTRIES || caps.redo;
        caps.customItems = c.MAX_CUSTOM_ITEMS || caps.customItems;
        caps.bgImages = c.MAX_BG_IMAGES || caps.bgImages;
    }

    /* When IDB is unavailable every count is "—"; skip the IDB calls so we don't show a misleading "0 / 100". */
    if (!idbAvailable) {
        if (undoCellEl) undoCellEl.textContent = '—';
        if (redoCellEl) redoCellEl.textContent = '—';
        if (customCellEl) customCellEl.textContent = '—';
        if (bgCellEl) bgCellEl.textContent = '—';
        if (totalLineEl) totalLineEl.textContent = 'Storage usage unavailable in this browser.';
        return;
    }

    /* Pull all four counts in parallel; each helper resolves to 0 on failure so the table never blocks. */
    const idb = window.idbStore;
    if (!idb) return;
    Promise.all([
        (typeof idb.undoCount === 'function') ? idb.undoCount() : Promise.resolve(null),
        (typeof idb.redoCount === 'function') ? idb.redoCount() : Promise.resolve(null),
        (typeof idb.customItemCount === 'function') ? idb.customItemCount() : Promise.resolve(null),
        (typeof idb.bgImagesCount === 'function') ? idb.bgImagesCount() : Promise.resolve(null)
    ]).then(function (counts) {
        if (undoCellEl) undoCellEl.textContent = _formatStorageCount(counts[0], caps.undo);
        if (redoCellEl) redoCellEl.textContent = _formatStorageCount(counts[1], caps.redo);
        if (customCellEl) customCellEl.textContent = _formatStorageCount(counts[2], caps.customItems);
        if (bgCellEl) bgCellEl.textContent = _formatStorageCount(counts[3], caps.bgImages);
    }).catch(function (error: unknown) {
        console.warn('[storageDialog] count refresh failed:', storageErrorMessage(error));
    });

    /* navigator.storage.estimate() is feature-detected; the total is per-origin (includes other apps at the same origin). */
    if (totalLineEl) {
        if (navigator && navigator.storage && typeof navigator.storage.estimate === 'function') {
            totalLineEl.textContent = 'Calculating storage usage...';
            navigator.storage.estimate().then(function (est) {
                const usage = (est && typeof est.usage === 'number') ? est.usage : null;
                const quota = (est && typeof est.quota === 'number') ? est.quota : null;
                if (usage != null && quota != null) {
                    totalLineEl.textContent = 'Browser storage used: ' + _formatStorageBytes(usage)
                        + ' (of ' + _formatStorageBytes(quota) + ' available)';
                } else if (usage != null) {
                    totalLineEl.textContent = 'Browser storage used: ' + _formatStorageBytes(usage);
                } else {
                    totalLineEl.textContent = 'Browser storage usage not reported by this browser.';
                }
            }).catch(function () {
                totalLineEl.textContent = 'Browser storage usage not reported by this browser.';
            });
        } else {
            totalLineEl.textContent = 'Browser storage usage not reported by this browser.';
        }
    }
}

/* Open the Storage and Local Data dialog; refreshes counts, resets the inline-confirm row, disables actions when IDB is unavailable. */
function openStorageDialog(): void {
    const dialog = document.getElementById('dialogStorage');
    if (!dialog) return;

    /* Always start with the inline confirm row hidden (a previous open may have left it visible). */
    const inlineConfirm = document.getElementById('storageInlineConfirmUndo');
    if (inlineConfirm) inlineConfirm.style.display = 'none';

    /* Toggle action-button disabled state on IDB availability; grey out and tooltip the reason when IDB is down. */
    const idbAvailable = !!(window.idbStore && typeof window.idbStore.isAvailable === 'function' && window.idbStore.isAvailable());
    const btnUndoRedo = document.getElementById('btnClearUndoRedoStorage');
    const btnAll = document.getElementById('btnClearAllStorage');
    if (btnUndoRedo instanceof HTMLButtonElement) {
        btnUndoRedo.disabled = !idbAvailable;
        btnUndoRedo.title = idbAvailable ? '' : 'IndexedDB unavailable in this browser';
    }
    if (btnAll) {
        /* Clear All also wipes localStorage (independent of IDB), so keep it enabled even when IDB is down. */
        btnAll.title = idbAvailable ? '' : 'IndexedDB unavailable — only preferences will be cleared';
    }

    _refreshStorageDialogCounts();
    if (dialog instanceof HTMLDialogElement) dialog.showModal();
}

/* "Clear Undo/Redo History" button handler; shows the inline confirm row. The actual clear runs from confirmClearUndoRedoInline(). */
function onClearUndoRedoClicked(): void {
    const idbAvailable = !!(window.idbStore && typeof window.idbStore.isAvailable === 'function' && window.idbStore.isAvailable());
    if (!idbAvailable) {
        showToast('IndexedDB unavailable — nothing to clear');
        return;
    }
    const inlineConfirm = document.getElementById('storageInlineConfirmUndo');
    if (inlineConfirm) inlineConfirm.style.display = '';
}

function cancelClearUndoRedoInline(): void {
    const inlineConfirm = document.getElementById('storageInlineConfirmUndo');
    if (inlineConfirm) inlineConfirm.style.display = 'none';
}

/* Clear undo/redo: wipes both IDB stores, resets in-memory arrays, re-syncs toolbar buttons, and closes the WD iframe. No page reload. */
function confirmClearUndoRedoInline(): void {
    const inlineConfirm = document.getElementById('storageInlineConfirmUndo');
    if (inlineConfirm) inlineConfirm.style.display = 'none';

    if (!window.idbStore || typeof window.idbStore.clearAllUndoRedo !== 'function') {
        showToast('IndexedDB unavailable — clear failed');
        return;
    }

    /* Capture WD state BEFORE closing so the toast message is accurate; close fires regardless. */
    const wdWasOpen = _isWorkspaceDesignerIframeOpen();
    _closeWorkspaceDesignerIframe();

    const clearAllUndoRedo = window.idbStore.clearAllUndoRedo;
    if (!clearAllUndoRedo) {
        showToast('IndexedDB unavailable — clear failed');
        return;
    }
    clearAllUndoRedo.call(window.idbStore).then(function () {
        /* Reset in-memory mirrors; next real edit re-baselines, enableBtnUndoRedo() greys the toolbar buttons. */
        undoArray = [];
        redoArray = [];
        if (typeof enableBtnUndoRedo === 'function') enableBtnUndoRedo();

        _refreshStorageDialogCounts();
        showToast(wdWasOpen
            ? 'Cleared undo/redo history and closed Workspace Designer'
            : 'Cleared undo and redo history');
    }).catch(function (error: unknown) {
        console.warn('[storageDialog] clear undo/redo failed:', storageErrorMessage(error));
        showToast('Clear failed — see console');
    });
}

/* "Clear All" button handler; opens a separate confirmation dialog since the action is irreversible and reloads the page. */
function onClearAllClicked(): void {
    const dialogConfirm = document.getElementById('dialogStorageClearAllConfirm');
    const main = document.getElementById('dialogStorageClearAllMain');
    if (!(dialogConfirm instanceof HTMLDialogElement) || !main) return;

    /* Fetch fresh counts so the warning text shows exactly what will be lost; resolves to 0 on failure. */
    const idb = window.idbStore;
    const customCountP = (idb && typeof idb.customItemCount === 'function') ? idb.customItemCount() : Promise.resolve(0);
    const bgCountP = (idb && typeof idb.bgImagesCount === 'function') ? idb.bgImagesCount() : Promise.resolve(0);

    Promise.all([customCountP, bgCountP]).then(function (counts) {
        const customCount = counts[0] || 0;
        const bgCount = counts[1] || 0;
        /* Build the warning as DOM nodes (not innerHTML) to keep the XSS-safe pattern. */
        main.textContent = '';

        const intro = document.createElement('div');
        intro.style.marginBottom = '8px';
        intro.textContent = 'This will permanently delete:';
        main.appendChild(intro);

        const ul = document.createElement('ul');
        ul.style.margin = '0 0 12px 18px';
        ul.style.padding = '0';
        const items = [
            'All undo and redo history',
            'Your Custom Item Library (' + customCount + ' template' + (customCount === 1 ? '' : 's') + ')',
            'Your Background Image Library (' + bgCount + ' image' + (bgCount === 1 ? '' : 's') + ')',
            'Room settings such as snap preferences, default unit, and Workspace Designer site',
            'Browser cookies and session data for this site'
        ];
        items.forEach(function (label) {
            const li = document.createElement('li');
            li.textContent = label;
            ul.appendChild(li);
        });
        main.appendChild(ul);

        const note = document.createElement('div');
        note.style.marginBottom = '8px';
        note.textContent = 'The page will reload to a fresh default room — your current room layout will be lost. Save it first if you need to keep it.';
        main.appendChild(note);

        const reloadNote = document.createElement('div');
        reloadNote.style.fontWeight = '600';
        reloadNote.textContent = 'The page will reload.';
        main.appendChild(reloadNote);

        dialogConfirm.showModal();
    }).catch(function (error: unknown) {
        console.warn('[storageDialog] count fetch for Clear All failed:', storageErrorMessage(error));
        /* Fall back to a generic warning if the count fetch failed. */
        main.textContent = 'This will permanently delete local room data, including history, libraries, and room settings. The page will reload to a fresh default room. Your current room layout will be lost.';
        dialogConfirm.showModal();
    });
}

function confirmClearAllStorage(): void {
    /* Disable the button so the user can't double-click during the async IDB clear. */
    const btn = document.getElementById('btnConfirmClearAllStorage');
    const confirmButton = btn instanceof HTMLButtonElement ? btn : null;
    if (confirmButton) confirmButton.disabled = true;

    const idbClearP = (window.idbStore && typeof window.idbStore.clearAllStores === 'function')
        ? window.idbStore.clearAllStores()
        : Promise.resolve();

    idbClearP.then(function () {
        try {
            for (const key of Object.keys(localStorage)) {
                if (key !== THEME_STORAGE_KEY) localStorage.removeItem(key);
            }
        } catch (error: unknown) {
            console.warn('[storageDialog] clearing local room settings failed:', storageErrorMessage(error));
        }
        try {
            if (typeof sessionStorage !== 'undefined') sessionStorage.clear();
        } catch (error: unknown) {
            console.warn('[storageDialog] sessionStorage.clear failed:', storageErrorMessage(error));
        }
        /* HttpOnly cookies can't be touched from JS; anything this page (or scripts on it) set is expired here. Both path variants because JS-set cookies default to the current path. */
        try {
            document.cookie.split(';').forEach(function (c) {
                const name = c.split('=')[0].trim();
                if (!name) return;
                const expire = '=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
                document.cookie = name + expire + '; path=/';
                document.cookie = name + expire;
            });
        } catch (error: unknown) {
            console.warn('[storageDialog] cookie clear failed:', storageErrorMessage(error));
        }
        /* Close any open WD iframe before reloading (symmetric with Clear Undo/Redo; navigation tears it down anyway). */
        try { _closeWorkspaceDesignerIframe(); } catch (_error: unknown) { /* ignore */ }
        /* Reload to the base URL (drop ?x= and other params) so the user lands on a fresh default room. */
        try {
            window.location.assign(window.location.origin + window.location.pathname);
        } catch (error: unknown) {
            console.warn('[storageDialog] reset URL failed:', storageErrorMessage(error));
            if (confirmButton) confirmButton.disabled = false;
        }
    }).catch(function (error: unknown) {
        console.warn('[storageDialog] clearAllStores failed:', storageErrorMessage(error));
        showToast('Clear All failed — see console');
        if (confirmButton) confirmButton.disabled = false;
        closeAllDialogModals();
    });
}
