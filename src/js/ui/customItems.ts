/* Custom Item editing, library persistence and insertion. */

interface CustomItemImportRecord extends Record<string, unknown> {
    customItemBaseId: string;
    width: number;
    height: number;
}

type CustomItemValidation = { valid: true; record: CustomItemImportRecord } | { valid: false; error: string };
type CustomItemImportResult = { name: string; customItemBaseId?: string };
type CustomItemImportFailure = { name: string; reason: string };

/* ---- CustomItem helper functions (parallel to Groups; Group wins selection on overlap) ---- */
function getCustomItemById(customItemId: string | null | undefined) {
    if (!customItemId || !roomObj.customItems) return null;
    return currentCanvasRoomState().customItems.find(c => c.customitemid === customItemId) || null;
}

function ensureCustomItems(obj?: RoomObject) {
    const target = obj || roomObj;
    VRC.state.customItemLibrary.ensureCustomItems(target);
}

/* Backfill customItemBaseId on any customItem lacking one. Idempotent. */
function ensureCustomItemBaseIds(obj?: RoomObject) {
    const target = obj || roomObj;
    return VRC.state.customItemLibrary.ensureCustomItemBaseIds(target, () => crypto.randomUUID());
}

/* Remove the sidebar tile and surface the empty-state banner when the grid becomes empty. */
function unmarkCustomItemInLibrary(customItemBaseId: string) {
    if (!customItemBaseId) return;
    VRC.state.customItemLibrary.unmarkInLibrary(customItemBaseId, updateExportCustomItemsButtonState);

    const sidebarTile = document.getElementById('customItem-' + customItemBaseId + '-div');
    if (sidebarTile && sidebarTile.parentNode) {
        sidebarTile.parentNode.removeChild(sidebarTile);
    }
    const container = document.getElementById('customItemsMenuContainer');
    const empty = document.getElementById('customItemsEmptyState');
    if (container && empty && container.children.length === 0) {
        empty.style.display = 'block';
    }
}

/* Build + persist customItem to IDB Library. Resolves to baseId or null. */
function createCustomItemMenuImage(record: ThumbnailRecord) {
    return VRC.render.customItemThumbnail!.create(record, {
        Konva: Konva,
        document: document,
        Image: Image,
        deviceTypes: allDeviceTypes,
        nodeShapeGroups: allNodeShapeGroups.map(group => group.name()),
        randomUUID: () => crypto.randomUUID(),
        itemImageUrl: window.VRC.items.imageUrl,
    });
}

function persistCustomItemToLibrary(customItem: BundleEntityRecord) {
    if (!customItem || !customItem.customItemBaseId) return Promise.resolve(null);
    const store = window.idbStore;
    if (!store || typeof store.customItemPut !== 'function') {
        return Promise.resolve(null);
    }

    /* Unnamed customItems are CANVAS-ONLY (skip persist silently). */
    const cleanName = (customItem.name == null) ? '' : String(customItem.name).trim();
    if (!cleanName) return Promise.resolve(null);

    const record = VRC.state.customItemLibrary.buildExportRecord(customItem, roomObj, allDeviceTypes);
    if (!record) return Promise.resolve(null);

    return createCustomItemMenuImage(record).then(function (dataUrl) {
        record.menuImage = dataUrl || '';
        return store.customItemPut(record);
    }).then(function (savedBaseId) {
        if (savedBaseId) {
            VRC.state.customItemLibrary.markInLibrary(savedBaseId, updateExportCustomItemsButtonState);
            return savedBaseId;
        }
        return null;
    }).catch(function (e) {
        console.warn('[customItemLibrary] persistCustomItemToLibrary failed:', e && e.message);
        return null;
    });
}

function loadCustomItemLibraryRecordsForQuickAdd() {
    if (_customItemQuickAddRecordsLoading) return _customItemQuickAddRecordsLoading;
    if (!window.idbStore || typeof window.idbStore.customItemGetAll !== 'function') {
        _customItemQuickAddRecordsCache = [];
        return Promise.resolve([]);
    }
    _customItemQuickAddRecordsLoading = window.idbStore.customItemGetAll()
        .then(function (records) {
            _customItemQuickAddRecordsCache = Array.isArray(records) ? records : [];
            _customItemQuickAddRecordsLoading = null;
            return _customItemQuickAddRecordsCache;
        })
        .catch(function (e) {
            console.warn('[customItemLibrary] Quick Add fetch failed:', e && e.message);
            _customItemQuickAddRecordsCache = [];
            _customItemQuickAddRecordsLoading = null;
            return [];
        });
    return _customItemQuickAddRecordsLoading;
}

/* Debounced auto-save. Only fires for templates already in the library. */
function maybeAutoSaveCustomItemEdit(customItem: BundleEntityRecord) {
    if (!customItem || !customItem.customItemBaseId) return;
    if (!VRC.state.customItemLibrary.isInLibrary(customItem.customItemBaseId)) return;

    const baseId = customItem.customItemBaseId;
    const customitemid = customItem.customitemid;

    const existing = _customItemAutoSaveTimers.get(baseId);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(function () {
        _customItemAutoSaveTimers.delete(baseId);
        /* Re-resolve by id — may have been ungrouped/deleted mid-debounce. */
        const current = (typeof getCustomItemById === 'function')
            ? getCustomItemById(customitemid)
            : null;
        if (!current) return;
        if (!VRC.state.customItemLibrary.isInLibrary(current.customItemBaseId)) return;
        persistCustomItemToLibrary(current).then(function (saved) {
            if (saved) console.info('[customItemLibrary] auto-saved edit to', saved);
        });
    }, _CUSTOM_ITEM_AUTO_SAVE_DEBOUNCE_MS);

    _customItemAutoSaveTimers.set(baseId, timer);
}

/* Explicit "Add to Library" opt-in; upserts by baseId. */
function addCustomItemToLibrary(customItem: BundleEntityRecord) {
    if (!customItem) return;
    persistCustomItemToLibrary(customItem).then(function (savedBaseId) {
        if (savedBaseId) showToast('Custom Item saved to library');
    });
}

/* Explicit "Remove from Library" — deletes IDB record only; canvas untouched. */
function removeCustomItemFromLibrary(customItem: BundleEntityRecord) {
    if (!customItem || !customItem.customItemBaseId) return;
    if (!window.idbStore || typeof window.idbStore.customItemDelete !== 'function') return;
    const baseId = customItem.customItemBaseId;
    window.idbStore.customItemDelete(baseId).then(function (ok) {
        if (ok) {
            unmarkCustomItemInLibrary(baseId);
            showToast('Custom Item removed from library');
        }
    });
}

/* "Delete Custom Item" confirmation modal from the Quick Add tile trash button.
 * Deletes IDB record + syncs caches; canvas instances are left in place. */
function openDeleteCustomItemFromLibraryDialog(baseId: string, name: string) {
    if (!baseId) return;
    const dialog = document.querySelector<HTMLDialogElement>('#dialogCustomItemDelete');
    if (!dialog) return;

    const displayName = (name && String(name).trim().length) ? String(name).trim() : '(unnamed)';
    const safeName = (typeof DOMPurify !== 'undefined') ? DOMPurify.sanitize(displayName) : displayName;
    let html = `<div>Delete <b>"${safeName}"</b> from your local Custom Item Library?</div>`;
    html += `<div style="margin-top: 8px; color: var(--mds-color-theme-text-secondary-normal);">This only removes the saved template. Existing instances of this Custom Item already on the room canvas are unaffected.</div>`;

    const main = document.getElementById('dialogCustomItemDeleteMain');
    if (main) main.innerHTML = html;

    const btn = document.querySelector<HTMLButtonElement>('#dialogCustomItemDeleteConfirmBtn');
    if (btn) {
        btn.onclick = function () {
            dialog.close();
            if (!window.idbStore || typeof window.idbStore.customItemDelete !== 'function') {
                showToast('Library unavailable — delete failed');
                return;
            }
            window.idbStore.customItemDelete(baseId).then(function (ok) {
                if (!ok) {
                    showToast('Delete failed for "' + displayName + '"');
                    return;
                }
                unmarkCustomItemInLibrary(baseId);
                _customItemQuickAddRecordsCache = (_customItemQuickAddRecordsCache || [])
                    .filter(r => r && r.customItemBaseId !== baseId);
                showToast('Deleted "' + displayName + '" from library');
                const input = document.querySelector('.quick-dialog input');
                if (input) onQuickAddChange({ target: input });
            });
        };
    }
    dialog.showModal();
}

function openEditCustomItemDialog(baseId: string) {
    if (!baseId) return;
    const dialog = document.querySelector<HTMLDialogElement>('#dialogCustomItemEdit');
    const nameInput = document.querySelector<HTMLInputElement>('#customItemEditNameInput');
    if (!dialog || !nameInput) {
        /* Older HTML: fall back to delete dialog. */
        const cached = (_customItemQuickAddRecordsCache || [])
            .find(r => r && r.customItemBaseId === baseId);
        const fallbackName = VRC.state.customItemLibrary.getRecordName(cached);
        openDeleteCustomItemFromLibraryDialog(baseId, fallbackName);
        return;
    }

    /* Prefer Quick Add cache; fall through to IDB read defensively. */
    const cached = (_customItemQuickAddRecordsCache || [])
        .find(r => r && r.customItemBaseId === baseId);

    const fillFromRecord = (rec: Record<string, unknown> | null) => {
        _customItemEditDialogBaseId = baseId;
        nameInput.value = VRC.state.customItemLibrary.getRecordName(rec);
        const authorInput = document.querySelector<HTMLInputElement>('#customItemEditAuthorInput');
        const descInput = document.querySelector<HTMLTextAreaElement>('#customItemEditDescriptionInput');
        if (authorInput) authorInput.value = rec ? String(rec.author || '') : '';
        if (descInput) descInput.value = rec ? String(rec.description || '') : '';

        /* Rewire action buttons each open so captured baseId tracks the clicked tile. */
        const exportBtn = document.querySelector<HTMLButtonElement>('#customItemEditExportBtn');
        const removeBtn = document.querySelector<HTMLButtonElement>('#customItemEditRemoveBtn');
        const deleteBtn = document.getElementById('customItemEditDeleteBtn');
        const copyAsParentBtn = document.querySelector<HTMLButtonElement>('#customItemEditCopyAsParentBtn');
        const displayNameRaw = VRC.state.customItemLibrary.getRecordName(rec).trim();
        const displayName = displayNameRaw || '(unnamed)';

        if (exportBtn) {
            exportBtn.onclick = function () {
                exportCustomItemRecordFromLibrary(baseId);
            };
        }
        /* Delete and Remove-From-Library both route through the same confirmation. */
        const destructive = function () {
            dialog.close();
            openDeleteCustomItemFromLibraryDialog(baseId, displayName);
        };
        if (removeBtn) removeBtn.onclick = destructive;
        if (deleteBtn) deleteBtn.onclick = destructive;

        /* Helper-only "Copy as parentItem template" button — gated on test mode (localStorage.test==='true'). */
        if (copyAsParentBtn) {
            const testMode = (typeof localStorage !== 'undefined' &&
                localStorage.getItem('test') === 'true');
            copyAsParentBtn.style.display = testMode ? '' : 'none';
            copyAsParentBtn.onclick = function () {
                copyCustomItemAsParentTemplate(baseId);
            };
        }

        dialog.showModal();
        setTimeout(() => { nameInput.focus(); nameInput.select(); }, 0);
    };

    if (cached) {
        fillFromRecord(cached);
        return;
    }
    if (window.idbStore && typeof window.idbStore.customItemGet === 'function') {
        window.idbStore.customItemGet(baseId).then(fillFromRecord);
    } else {
        fillFromRecord(null);
    }
}

/* Test-mode helper: convert a CustomItem library record into a workspaceKey.<id> parentItem snippet on the clipboard. See notes/COMMENT_NOTES.md. */
function copyCustomItemAsParentTemplate(baseId: string) {
    if (!baseId) return;

    const cached = (_customItemQuickAddRecordsCache || [])
        .find(r => r && r.customItemBaseId === baseId);

    /* Whitelist of fields childItemParts understands; drops runtime-only attrs. Mirrors the field set read by VRC.io.workspaceDesignerExportChildren.pushParentItemChildren(). */
    const ALLOWED_FIELDS = ['data_deviceid', 'x', 'y', 'width', 'height', 'rotation',
        'data_zPosition', 'data_vHeight', 'data_tilt', 'data_slant',
        'data_fill', 'data_opacity', 'data_radius2', 'data_labelField',
        'data_diagonalInches', 'data_role', 'data_color', 'data_mount'];

    const buildSnippet = (rec: Record<string, unknown> | null) => {
        if (!rec || !Array.isArray(rec.customItemParts) || !rec.customItemParts.length) {
            try { alertDialog('Copy as parentItem template', 'No parts found in this Custom Item.'); }
            catch (e) { console.warn('No parts found in this Custom Item.'); }
            return;
        }
        const rawParts: unknown[] = rec.customItemParts;
        const parts = rawParts.filter(isUploadedJsonRecord).map(part => {
            const out: Record<string, unknown> = {};
            ALLOWED_FIELDS.forEach(field => {
                if (part[field] !== undefined) out[field] = part[field];
            });
            return out;
        });

        /* Normalize data_zPosition so the lowest part rests at 0 (missing data_zPosition counts as 0). See notes/COMMENT_NOTES.md. */
        const round4 = (v: unknown) => Math.round((Number(v) || 0) * 10000) / 10000;
        let minZ = Infinity;
        parts.forEach(p => {
            const z = (typeof p.data_zPosition === 'number') ? p.data_zPosition : 0;
            if (z < minZ) minZ = z;
        });
        if (!isFinite(minZ)) minZ = 0;
        parts.forEach(p => {
            if (typeof p.x === 'number') p.x = round4(p.x);
            if (typeof p.y === 'number') p.y = round4(p.y);
            if (typeof p.data_zPosition === 'number') p.data_zPosition = round4(p.data_zPosition - minZ);
        });

        /* Slugify the customItem name into a camelCase JS-identifier device id. */
        const safeName = (VRC.state.customItemLibrary.getRecordName(rec) || 'newDevice')
            .replace(/[^A-Za-z0-9]+/g, '');
        const deviceId = (safeName.charAt(0).toLowerCase() + safeName.slice(1)) || 'newDevice';

        const partsJson = JSON.stringify(parts, null, 4)
            .replace(/\n/g, '\n    '); /* indent the array body one level deeper */
        const snippet =
            '/* Generated from Custom Item "' + (VRC.state.customItemLibrary.getRecordName(rec) || '') + '" — paste into js/items/workspaceKey.js. */\n' +
            'workspaceKey.' + deviceId + ' = {\n' +
            '    parentItem: true,\n' +
            '    childItemParts: ' + partsJson + ',\n' +
            '};\n';

        if (typeof navigator !== 'undefined' && navigator.clipboard
            && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(snippet).then(
                () => { try { showToast('Copied parentItem template (' + parts.length + ' parts) to clipboard'); } catch (e) { } },
                (err) => {
                    console.warn('[VRC] clipboard write failed', err);
                    try { alertDialog('Copy as parentItem template', 'Could not access clipboard. See console for the snippet.'); } catch (e) { }
                    console.info(snippet);
                }
            );
        } else {
            console.warn('[VRC] navigator.clipboard unavailable; snippet logged below');
            console.info(snippet);
            try { alertDialog('Copy as parentItem template', 'Clipboard API unavailable. The snippet was logged to the console.'); } catch (e) { }
        }
    };

    if (cached) {
        buildSnippet(cached);
        return;
    }
    if (window.idbStore && typeof window.idbStore.customItemGet === 'function') {
        window.idbStore.customItemGet(baseId).then(buildSnippet);
    } else {
        buildSnippet(null);
    }
}

/* Save handler — descriptive metadata only; geometry/parts/menuImage preserved verbatim. */
function confirmEditCustomItemFromDialog() {
    const baseId = _customItemEditDialogBaseId;
    if (!baseId) return;

    const nameInput = document.querySelector<HTMLInputElement>('#customItemEditNameInput');
    if (!nameInput) return;

    const cleanField = (val?: string) => {
        const trimmed = (val || '').trim();
        if (!trimmed) return '';
        return (typeof DOMPurify !== 'undefined' && DOMPurify && typeof DOMPurify.sanitize === 'function')
            ? (DOMPurify.sanitize(trimmed) || '').trim()
            : trimmed;
    };

    const newName = cleanField(nameInput.value);
    if (!newName) {
        alertDialog('Custom Item Name Required',
            'Please enter a name for the Custom Item.');
        return;
    }
    const newAuthor = cleanField(document.querySelector<HTMLInputElement>('#customItemEditAuthorInput')?.value);
    const newDesc = cleanField(document.querySelector<HTMLTextAreaElement>('#customItemEditDescriptionInput')?.value);

    const store = window.idbStore;
    if (!store || typeof store.customItemGet !== 'function' ||
        typeof store.customItemPut !== 'function') {
        showToast('Library unavailable — save failed');
        return;
    }

    store.customItemGet(baseId).then(function (rec) {
        if (!rec) {
            showToast('Custom Item no longer in library');
            const dlg = document.querySelector<HTMLDialogElement>('#dialogCustomItemEdit');
            if (dlg) dlg.close();
            return null;
        }
        /* Merge metadata edits; geometry/parts/menuImage preserved verbatim. Drops legacy data_labelField so customItemPut migrates the row. */
        rec.customItemName = newName;
        if ('data_labelField' in rec) delete rec.data_labelField;
        rec.author = newAuthor;
        rec.description = newDesc;
        if (!rec.version) rec.version = '1';
        return store.customItemPut(rec).then(function (savedBaseId) {
            if (!savedBaseId) {
                showToast('Save failed');
                return null;
            }
            /* Cascade to live canvas instances so Details panel + rect label reflect the new name (strict-family model). */
            if (Array.isArray(roomObj.customItems)) {
                roomObj.customItems.forEach(ci => {
                    if (!ci || ci.customItemBaseId !== baseId) return;
                    ci.name = newName;
                    ci.author = newAuthor;
                    ci.description = newDesc;
                    if (!ci.version) ci.version = String(rec.version || '1');
                    /* Mirror name onto the rect's data_labelField for canvas label + Details panel. */
                    if (typeof groupCustomItemRects !== 'undefined' && groupCustomItemRects) {
                        const rectNode = groupCustomItemRects
                            .find(n => n.data_customItemId === ci.customitemid)[0];
                        if (rectNode) rectNode.data_labelField = newName;
                    }
                });
            }

            /* Refresh the Quick Add cache so tile label / search match the new name on next keystroke. */
            if (Array.isArray(_customItemQuickAddRecordsCache)) {
                const idx = _customItemQuickAddRecordsCache.findIndex(
                    r => r && r.customItemBaseId === baseId);
                if (idx >= 0) {
                    const merged = Object.assign(
                        {}, _customItemQuickAddRecordsCache[idx], {
                        customItemName: newName,
                        author: newAuthor,
                        description: newDesc,
                        version: rec.version || '1',
                    });
                    /* Drop legacy key from the cache entry so reads land on the new key. */
                    if ('data_labelField' in merged) delete merged.data_labelField;
                    _customItemQuickAddRecordsCache[idx] = merged;
                }
            }

            showToast('Custom Item updated');
            const dlg = document.querySelector<HTMLDialogElement>('#dialogCustomItemEdit');
            if (dlg) dlg.close();
            const input = document.querySelector('.quick-dialog input');
            if (input) onQuickAddChange({ target: input });

            /* Persist roomObj so the rename survives undo / page refresh. */
            if (typeof canvasToJson === 'function') canvasToJson();
            return savedBaseId;
        });
    }).catch(function (e) {
        console.warn('[customItemLibrary] save edit failed:', e && e.message);
        showToast('Save failed');
    });
}

/* Export-from-Library: verbatim IDB record → .vrcCustomItems.json (no menuImage rebuild). */
function exportCustomItemRecordFromLibrary(baseId: string) {
    if (!baseId) return;
    if (!window.idbStore || typeof window.idbStore.customItemGet !== 'function') {
        showToast('Library unavailable — export failed');
        return;
    }
    window.idbStore.customItemGet(baseId).then(function (rec) {
        if (!rec) {
            showToast('Custom Item no longer in library');
            return;
        }
        const name = VRC.state.customItemLibrary.getRecordName(rec).trim();
        if (!name) {
            /* Defensive — canvas-only invariant should prevent this. */
            alertDialog('Custom Item Name Required',
                'This Custom Item has no name. Save a name before exporting.');
            return;
        }
        /* Export uses canonical customItemName; legacy data_labelField dropped from copy only. */
        rec.customItemName = name;
        if ('data_labelField' in rec) delete rec.data_labelField;
        const fileObj = { vrcCustomItems: [rec] };
        const json = JSON.stringify(fileObj, null, 2);
        const safeName = name.replace(/[/\\?%*:|"<>]/g, '-').trim().slice(0, 60) || 'custom_item';
        downloadWithFallback(json, safeName + '.vrcCustomItems.json', 'application/json');
        showToast('Custom Item exported');
    }).catch(function (e) {
        console.warn('[customItemLibrary] export from library failed:', e && e.message);
        showToast('Export failed');
    });
}

/* Export Custom Item to .vrcCustomItems.json + IDB upsert; name required. */
function exportCustomItem(customItem: BundleEntityRecord) {
    if (!customItem) return;

    const name = String(customItem.name || '').trim();
    if (!name) {
        alertDialog(
            'Custom Item Name Required',
            'Please add a Custom Item Name in the Details panel before exporting.'
        );
        return;
    }

    const record = VRC.state.customItemLibrary.buildExportRecord(customItem, roomObj, allDeviceTypes);
    if (!record) {
        alertDialog(
            'Export Failed',
            'Unable to build an export record for this Custom Item. It may have no members.'
        );
        return;
    }

    createCustomItemMenuImage(record).then(function (dataUrl) {
        record.menuImage = dataUrl || '';

        /* Best-effort library upsert by baseId; never blocks the download. */
        if (window.idbStore && typeof window.idbStore.customItemPut === 'function') {
            window.idbStore.customItemPut(record).then(function (savedBaseId) {
                if (savedBaseId) VRC.state.customItemLibrary.markInLibrary(savedBaseId, updateExportCustomItemsButtonState);
            });
        }

        const fileObj = { vrcCustomItems: [record] };
        const json = JSON.stringify(fileObj, null, 2);
        const safeName = name.replace(/[/\\?%*:|"<>]/g, '-').trim().slice(0, 60) || 'custom_item';
        downloadWithFallback(json, safeName + '.vrcCustomItems.json', 'application/json');

        showToast('Custom Item exported');
    });
}

/* Settings tab: export all IDB library records as one .vrcCustomItems.json. */
function exportAllCustomItemsFromLibrary() {
    if (!window.idbStore || typeof window.idbStore.customItemGetAll !== 'function') {
        alertDialog(
            'Export Failed',
            'Local storage (IndexedDB) is unavailable in this browser session.'
        );
        return;
    }
    window.idbStore.customItemGetAll().then(function (records) {
        if (!Array.isArray(records) || !records.length) {
            alertDialog(
                'No Custom Items',
                'There are no Custom Items in your local library to export.'
            );
            return;
        }
        const fileObj = { vrcCustomItems: records };
        const json = JSON.stringify(fileObj, null, 2);
        const stamp = new Date().toISOString().slice(0, 10);
        const fileName = 'customItemLibrary-' + stamp + '.vrcCustomItems.json';
        downloadWithFallback(json, fileName, 'application/json');

        const n = records.length;
        alertDialog(
            'Custom Items Exported',
            n + ' Custom Item' + (n === 1 ? '' : 's') + ' exported to ' +
            '<code>' + (typeof DOMPurify !== 'undefined' ? DOMPurify.sanitize(fileName) : fileName) + '</code>.'
        );
    }).catch(function (e) {
        console.warn('[customItemLibrary] exportAllCustomItemsFromLibrary failed:', e && e.message);
        alertDialog(
            'Export Failed',
            'Reading the local Custom Item Library failed. See the browser console for details.'
        );
    });
}

/* Enable Export Custom Items button when the library membership cache is non-empty. */
function updateExportCustomItemsButtonState() {
    const btn = document.querySelector<HTMLButtonElement>('#btnExportAllCustomItems');
    if (!btn) return;
    const count = VRC.state.customItemLibrary.getLibraryIds().size;
    btn.disabled = count === 0;
    btn.title = count === 0
        ? 'No Custom Items in the local library yet.'
        : 'Download all ' + count + ' Custom Item' + (count === 1 ? '' : 's') +
        ' as a single .vrcCustomItems.json file.';
}

/* Validate .vrcCustomItems record schema; returns { valid, error? }. */
function validateCustomItemRecord(rec: unknown): CustomItemValidation {
    if (!isUploadedJsonRecord(rec)) return { valid: false, error: 'Not an object' };
    if (typeof rec.customItemBaseId !== 'string' || !rec.customItemBaseId.trim()) {
        return { valid: false, error: 'Missing customItemBaseId' };
    }
    if (typeof rec.width !== 'number' || !isFinite(rec.width) || rec.width <= 0) {
        return { valid: false, error: 'Invalid width' };
    }
    if (typeof rec.height !== 'number' || !isFinite(rec.height) || rec.height <= 0) {
        return { valid: false, error: 'Invalid height' };
    }
    /* author/description/version are OPTIONAL but must be strings if present. */
    if (rec.author !== undefined && typeof rec.author !== 'string') {
        return { valid: false, error: 'Invalid author' };
    }
    if (rec.description !== undefined && typeof rec.description !== 'string') {
        return { valid: false, error: 'Invalid description' };
    }
    if (rec.version !== undefined && typeof rec.version !== 'string') {
        return { valid: false, error: 'Invalid version' };
    }
    if (!Array.isArray(rec.customItemParts) || !rec.customItemParts.length) {
        return { valid: false, error: 'No customItemParts' };
    }
    for (let i = 0; i < rec.customItemParts.length; i++) {
        const p: unknown = rec.customItemParts[i];
        if (!isUploadedJsonRecord(p)) {
            return { valid: false, error: 'Part ' + i + ': not an object' };
        }
        if (typeof p.data_deviceid !== 'string' || !p.data_deviceid.trim()) {
            return { valid: false, error: 'Part ' + i + ': missing data_deviceid' };
        }
        if (typeof p.x !== 'number' || typeof p.y !== 'number' ||
            !isFinite(p.x) || !isFinite(p.y)) {
            return { valid: false, error: 'Part ' + i + ': invalid x/y' };
        }
        if (typeof p.width !== 'number' || typeof p.height !== 'number' ||
            !isFinite(p.width) || !isFinite(p.height)) {
            return { valid: false, error: 'Part ' + i + ': invalid width/height' };
        }
        /* Unknown device kinds are a hard error (no topImage / parentGroup). */
        if (typeof allDeviceTypes === 'undefined' || !allDeviceTypes[p.data_deviceid]) {
            return { valid: false, error: 'Part ' + i + ': unknown device "' + p.data_deviceid + '"' };
        }
    }
    const record = rec as CustomItemImportRecord;
    return { valid: true, record };
}

/* Drop a validated customItem record at the center of the active room. */
function insertCustomItemAtRoomCenter(record: Record<string, unknown>) {
    /* activeRoomWidth/Length when inside a polyRoom part; activeRoomX/Y are 0 otherwise. */
    const roomW = Number(activeRoomWidth) || (roomObj.room && Number(roomObj.room.roomWidth)) || 5;
    const roomL = Number(activeRoomLength) || (roomObj.room && Number(roomObj.room.roomLength)) || 5;
    const roomCenterX = (Number(activeRoomX) || 0) + roomW / 2;
    const roomCenterY = (Number(activeRoomY) || 0) + roomL / 2;
    return insertCustomItemAtPosition(record, roomCenterX, roomCenterY);
}

/* Insert customItem at world center (meters→unit); uses Add Items to: layer. */
function insertCustomItemAtPosition(record: Record<string, unknown>, worldX: number, worldY: number) {
    ensureCustomItems();

    /* Export records store meters; roomObj is in roomObj.unit. */
    const unitFromMeters = (roomObj && roomObj.unit === 'feet') ? 3.28084 : 1;

    const ciW = Number(record.width) * unitFromMeters;
    const ciH = Number(record.height) * unitFromMeters;
    /* Center → upper-left (parts are normalized to UL-origin in record). */
    const ciX = Number(worldX) - ciW / 2;
    const ciY = Number(worldY) - ciH / 2;

    const layerSel = document.querySelector<HTMLSelectElement>('#drpAddItemLayer');
    const targetLayerId = (layerSel && layerSel.value) || '0';

    if (!Array.isArray(record.customItemParts)) return null;
    const parts: unknown[] = record.customItemParts;
    const customitemid = crypto.randomUUID();
    const newMembers: string[] = [];
    const pendingInserts: { deviceId: string; parentGroup: string; attrs: PlacedItemRecord; uuid: string }[] = [];

    /* Restore allow-list matches export field set. */
    const RESTORE_VERBATIM = VRC.state.customItemLibrary.partVerbatimFields;
    const RESTORE_UNIT_SCALED = VRC.state.customItemLibrary.partUnitScaledFields;

    parts.forEach(part => {
        if (!isUploadedJsonRecord(part) || typeof part.data_deviceid !== 'string') return;
        const dt = allDeviceTypes[part.data_deviceid];
        if (!dt) return; /* validator already rejected, defensive guard */

        const uuid = crypto.randomUUID();
        const newItem: PlacedItemRecord = {
            id: uuid,
            data_deviceid: part.data_deviceid,
            name: dt.name || part.data_deviceid,
            /* CustomItem rotation = 0 on insert → simple translate. */
            x: ciX + Number(part.x) * unitFromMeters,
            y: ciY + Number(part.y) * unitFromMeters,
            width: Number(part.width) * unitFromMeters,
            height: Number(part.height) * unitFromMeters,
            rotation: Number(part.rotation) || 0,
            data_layerId: targetLayerId,
            data_customItemId: customitemid,
        };

        RESTORE_VERBATIM.forEach(f => {
            if (part[f] !== undefined && part[f] !== null) {
                /* Deep-clone objects so canvas item doesn't share refs with IDB. */
                if (typeof part[f] === 'object') {
                    try { newItem[f] = JSON.parse(JSON.stringify(part[f])); }
                    catch (_e) { newItem[f] = part[f]; }
                } else {
                    newItem[f] = part[f];
                }
            }
        });

        RESTORE_UNIT_SCALED.forEach(f => {
            const value = part[f];
            if (typeof value === 'number') newItem[f] = value * unitFromMeters;
        });

        if (typeof part.cornerRadius === 'number') {
            newItem.cornerRadius = part.cornerRadius * unitFromMeters;
        } else if (Array.isArray(part.cornerRadius)) {
            newItem.cornerRadius = part.cornerRadius.map((v: unknown) => (typeof v === 'number' ? v * unitFromMeters : v));
        }
        if (Array.isArray(part.points)) {
            newItem.points = part.points.map((v: unknown) => (typeof v === 'number' ? v * unitFromMeters : v));
        }

        const parentGroup = dt.parentGroup;
        if (!parentGroup) return;
        roomObj.items.push(newItem);
        /* Must register in roomObjItemsMap before trNodesFromUuids → canvasToJson. */
        roomObjItemsMap.set(newItem.id, newItem);
        newMembers.push(uuid);
        pendingInserts.push({ deviceId: part.data_deviceid, parentGroup, attrs: newItem, uuid });
    });

    if (!newMembers.length) {
        console.warn('[customItemLibrary] insertCustomItemAtRoomCenter: no members materialized');
        return null;
    }

    /* Lowest member zPosition (same as createCustomItem). */
    let minZ = Infinity;
    newMembers.forEach(uuid => {
        const it = VRC.state.customItemLibrary.findRoomItemByUuid(uuid, roomObj);
        if (it) {
            const z = Number(it.data_zPosition) || 0;
            if (z < minZ) minZ = z;
        }
    });
    if (!isFinite(minZ)) minZ = 0;

    const newCustomItem: BundleEntityRecord = {
        customitemid: customitemid,
        customItemBaseId: typeof record.customItemBaseId === 'string' ? record.customItemBaseId : undefined,
        name: VRC.state.customItemLibrary.getRecordName(record),
        author: String(record.author || ''),
        description: String(record.description || ''),
        version: String(record.version || '1'),
        data_layerId: targetLayerId,
        x: ciX,
        y: ciY,
        width: ciW,
        height: ciH,
        rotation: 0,
        data_zPosition: minZ,
        customItemMembers: newMembers,
    };

    currentCanvasRoomState().customItems.push(newCustomItem);

    /* Insert without full drawRoom rebuild (pasteItems pattern). */
    pendingInserts.forEach(({ deviceId, parentGroup, attrs, uuid }) => {
        insertShapeItem(deviceId, parentGroup, attrs, uuid, false);
    });
    insertCustomItemRect(newCustomItem);

    trNodesFromUuids([customitemid, ...newMembers], true);

    return customitemid;
}

/* HTML-escape user strings for import summary dialog (innerHTML). */
function _escapeHtmlForCustomItemDialog(s: unknown) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/* Import summary: saved / alreadyHad / skippedNoName / failures buckets. */
function showCustomItemsImportSummaryDialog(saved: CustomItemImportResult[], alreadyHad: CustomItemImportResult[], skippedNoName: CustomItemImportResult[], failures: CustomItemImportFailure[], insertedOnCanvas: boolean) {
    const esc = _escapeHtmlForCustomItemDialog;
    const totalAccepted = saved.length + alreadyHad.length + skippedNoName.length;
    const failureCount = failures.length;

    let header;
    if (totalAccepted > 0 && failureCount === 0) {
        header = 'Imported ' + totalAccepted + ' Custom Item' + (totalAccepted === 1 ? '' : 's');
    } else if (totalAccepted === 0 && failureCount > 0) {
        header = 'Custom Item Import Failed';
    } else if (totalAccepted > 0 && failureCount > 0) {
        header = 'Imported ' + totalAccepted + ' Custom Item' + (totalAccepted === 1 ? '' : 's') +
            ' (' + failureCount + ' failed)';
    } else {
        header = 'No Custom Items in File';
    }

    let body = '';
    if (saved.length) {
        body += '<p><strong>Saved to Library:</strong></p><ul>';
        saved.forEach(s => {
            body += '<li>' + esc(s.name || '(unnamed)') + '</li>';
        });
        body += '</ul>';
    }
    if (alreadyHad.length) {
        body += '<p><strong>Already existed:</strong></p><ul>';
        alreadyHad.forEach(s => {
            body += '<li>' + esc(s.name || '(unnamed)') + '</li>';
        });
        body += '</ul>';
    }
    if (skippedNoName.length) {
        body += '<p><strong>Not saved to Library (no name):</strong></p><ul>';
        skippedNoName.forEach(s => {
            body += '<li>(unnamed)</li>';
        });
        body += '</ul>';
    }
    if (insertedOnCanvas) {
        body += '<p><em>Inserted at the center of the room canvas.</em></p>';
    }
    if (failureCount > 0) {
        body += '<p style="color: var(--mds-color-theme-text-error-normal);"><strong>Errors:</strong></p><ul style="color: var(--mds-color-theme-text-error-normal);">';
        failures.forEach(f => {
            body += '<li><strong>' + esc(f.name || '(unnamed)') + '</strong>: ' + esc(f.reason) + '</li>';
        });
        body += '</ul>';
    }

    alertDialog(header, body);
}

/* .vrcCustomItems file import entry point. */
function importCustomItemsFile(jsonFile: Record<string, unknown>) {
    if (!jsonFile || !Array.isArray(jsonFile.vrcCustomItems)) return;
    const incoming: unknown[] = jsonFile.vrcCustomItems;

    const valid: CustomItemImportRecord[] = [];
    const failures: CustomItemImportFailure[] = [];
    incoming.forEach((rec, idx) => {
        const v = validateCustomItemRecord(rec);
        if (v.valid) {
            valid.push(v.record);
        } else {
            failures.push({
                name: VRC.state.customItemLibrary.getRecordName(rec) || ('Entry ' + (idx + 1)),
                reason: v.error,
            });
        }
    });

    if (!valid.length) {
        showCustomItemsImportSummaryDialog([], [], [], failures, false);
        return;
    }

    /* Library save is best-effort; canvas-insert still works without it. */
    const store = window.idbStore;
    const idbAvailable = !!(store && typeof store.customItemPut === 'function');

    /* Unnamed/duplicate baseId bucketing for library import. */
    const willSaveBaseIds = new Set();
    const toSave: { rec: CustomItemImportRecord; name: string }[] = [];
    const alreadyHad: CustomItemImportResult[] = [];
    const skippedNoName: CustomItemImportResult[] = [];

    valid.forEach(rec => {
        const cleanName = VRC.state.customItemLibrary.getRecordName(rec).trim();
        const baseId = rec.customItemBaseId;
        const alreadyExists = VRC.state.customItemLibrary.isInLibrary(baseId) || willSaveBaseIds.has(baseId);

        if (alreadyExists) {
            alreadyHad.push({ name: cleanName });
            return;
        }
        if (!cleanName) {
            skippedNoName.push({ name: '' });
            return;
        }
        willSaveBaseIds.add(baseId);
        toSave.push({ rec: rec, name: cleanName });
    });

    if (!idbAvailable || !toSave.length) {
        const saved: CustomItemImportResult[] = []; /* nothing persisted */
        if (!idbAvailable) {
            /* IDB down: still list toSave in dialog (canvas-only this session). */
            toSave.forEach(t => saved.push({ customItemBaseId: t.rec.customItemBaseId, name: t.name }));
        }
        let insertedOnCanvas = false;
        if (valid.length === 1) {
            const inserted = insertCustomItemAtRoomCenter(valid[0]);
            insertedOnCanvas = !!inserted;
        }
        showCustomItemsImportSummaryDialog(saved, alreadyHad, skippedNoName, failures, insertedOnCanvas);
        return;
    }

    const persistPromises = toSave.map(entry => {
        return store.customItemPut(entry.rec)
            .then(savedBaseId => ({ entry: entry, savedBaseId: savedBaseId }))
            .catch(_e => ({ entry: entry, savedBaseId: null }));
    });

    Promise.all(persistPromises).then(results => {
        const saved: CustomItemImportResult[] = [];
        results.forEach(r => {
            if (r.savedBaseId) {
                VRC.state.customItemLibrary.markInLibrary(r.savedBaseId, updateExportCustomItemsButtonState);
                saved.push({
                    customItemBaseId: r.savedBaseId,
                    name: r.entry.name,
                });
            } else {
                failures.push({
                    name: r.entry.name || '(unnamed)',
                    reason: 'IDB save failed',
                });
            }
        });

        let insertedOnCanvas = false;
        if (valid.length === 1) {
            const inserted = insertCustomItemAtRoomCenter(valid[0]);
            insertedOnCanvas = !!inserted;
        }

        showCustomItemsImportSummaryDialog(saved, alreadyHad, skippedNoName, failures, insertedOnCanvas);

        if (saved.length === 1 && insertedOnCanvas) {
            showToast('Imported 1 Custom Item — saved to library');
        } else if (saved.length > 1) {
            showToast('Imported ' + saved.length + ' Custom Items — saved to library');
        }
    });
}

/* Return all Konva nodes (across all item groups) whose data_customItemId matches customItemId */
function getCustomItemMemberNodes(customItemId: string) {
    const members: KonvaDrawNode[] = [];
    allNodeShapeGroups.forEach(kg => {
        kg.getChildren().forEach(node => {
            if (node.data_customItemId === customItemId) members.push(node);
        });
    });
    return members;
}

/* Recalculate CustomItem rect bounds from members (getMemberBoundingRect). */
function updateCustomItemBounds(customItemId: string) {
    if (!groupCustomItemRects) return;
    const members = getCustomItemMemberNodes(customItemId);
    if (!members.length) return;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    members.forEach(node => {
        const r = getMemberBoundingRect(node);
        if (r.x < minX) minX = r.x;
        if (r.y < minY) minY = r.y;
        if (r.x + r.width > maxX) maxX = r.x + r.width;
        if (r.y + r.height > maxY) maxY = r.y + r.height;
    });

    const newX = minX;
    const newY = minY;
    const newW = maxX - minX;
    const newH = maxY - minY;

    const customItemRectNode = groupCustomItemRects.find(n => n.data_customItemId === customItemId)[0];
    if (customItemRectNode) {
        customItemRectNode.x(newX);
        customItemRectNode.y(newY);
        customItemRectNode.width(newW);
        customItemRectNode.height(newH);
    }

    const c = getCustomItemById(customItemId);
    if (c) {
        c.x = ((newX - pxOffset) / scale) + activeRoomX;
        c.y = ((newY - pyOffset) / scale) + activeRoomY;
        c.width = newW / scale;
        c.height = newH / scale;
        const zPositions = members
            .map(n => parseFloat(String(n.data_zPosition)) || 0)
            .filter(z => !isNaN(z));
        if (zPositions.length) c.data_zPosition = Math.min(...zPositions);

        /* Not called per drag frame today — drag-only library sync is a known gap. */
        maybeAutoSaveCustomItemEdit(c);
    }
}

/* Single CustomItem bundle selected (Group precedence). Mirrors getActiveGroupSelection(). */
function getActiveCustomItemSelection(nodes?: KonvaDrawNode[]) {
    nodes = nodes || tr.nodes();
    if (!nodes || !nodes.length) return null;
    if (nodes.some(n => n.data_deviceid === 'group')) return null;
    const customItemRects = nodes.filter(n => n.data_deviceid === 'customItem');
    if (customItemRects.length !== 1) return null;
    const rectNode = customItemRects[0];
    const customItemId = rectNode.data_customItemId;
    if (!customItemId) return null;
    const allBelong = nodes.every(n => n === rectNode || n.data_customItemId === customItemId);
    if (!allBelong) return null;
    const customItem = getCustomItemById(customItemId);
    if (!customItem) return null;
    return { rectNode: rectNode, customItem: customItem, customItemId: customItemId };
}

/* Live-refresh CustomItem Details panel during drag/rotate. */
function refreshCustomItemDetailsFromCanvas() {
    const sel = getActiveCustomItemSelection();
    if (!sel) return;
    const r = sel.rectNode;
    const itemX = document.querySelector<HTMLInputElement>('#itemX');
    const itemY = document.querySelector<HTMLInputElement>('#itemY');
    const itemRot = document.querySelector<HTMLInputElement>('#itemRotation');
    const itemW = document.querySelector<HTMLInputElement>('#itemWidth');
    const itemL = document.querySelector<HTMLInputElement>('#itemLength');
    if (itemX) itemX.value = String(round(((r.x() - pxOffset) / scale) + activeRoomX));
    if (itemY) itemY.value = String(round(((r.y() - pyOffset) / scale) + activeRoomY));
    if (itemRot) itemRot.value = String(round(r.rotation(), -1));
    if (itemW) itemW.value = String(round(r.width() / scale));
    if (itemL) itemL.value = String(round(r.height() / scale));
}

/* Populate Details panel for a selected CustomItem. */
function populateCustomItemDetails(rectNode: KonvaDrawNode) {
    const customItem = getCustomItemById(rectNode.data_customItemId);
    if (!customItem) return;

    const hideIds = [
        'itemNameDiv', 'certifiedDisplayDiv', 'discasSettingsDiv', 'speakerReachDiv', 'editWindowsDiv', 'itemDiscasAspectDiv', 'labelPathId', 'itemTopElevationDiv', 'itemDiagonalTvDiv',
        'itemVheightDiv', 'trapNarrowWidthDiv', 'chairSpacingDiv', 'numChairsDiv',
        'tblRectRadiusRow', 'tblRectRadiusDiv', 'tblRectRadiusRightDiv',
        'itemTiltSlantDiv', 'itemTiltDiv', 'itemSlantDiv',
        'itemOffsetDiv', 'roleDiv', 'mountDiv', 'colorDiv', 'fillDiv', 'itemLineTypeDiv',
        'itemFontSizeDiv', 'itemLineWidthPointerSizeRow',
        'itemGridWidthDiv', 'itemGridLengthDiv', 'itemFirstGridWidthDiv', 'itemFirstGridLengthDiv',
    ];
    hideIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    const showIds = [
        'labelFieldDiv', 'itemLayerDiv', 'itemWidthLengthDiv',
        'itemWidthDiv', 'itemLengthDiv', 'itemRotationDiv',
        'itemZpositionDiv',
    ];
    showIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = '';
    });

    document.getElementById('itemLabeldiv')!.textContent = 'Custom Item Name:';
    document.querySelector<HTMLInputElement>('#labelField')!.value = customItem.name || '';

    document.querySelector<HTMLInputElement>('#itemX')!.value = String(round(((rectNode.x() - pxOffset) / scale) + activeRoomX));
    document.querySelector<HTMLInputElement>('#itemY')!.value = String(round(((rectNode.y() - pyOffset) / scale) + activeRoomY));
    document.querySelector<HTMLInputElement>('#itemZposition')!.value = String((customItem.data_zPosition != null) ? customItem.data_zPosition : 0);

    document.querySelector<HTMLInputElement>('#itemWidth')!.value = String(round(rectNode.width() / scale));
    document.querySelector<HTMLInputElement>('#itemLength')!.value = String(round(rectNode.height() / scale));
    document.querySelector<HTMLInputElement>('#itemWidth')!.disabled = true;
    document.querySelector<HTMLInputElement>('#itemLength')!.disabled = true;

    document.querySelector<HTMLInputElement>('#itemRotation')!.value = String(round(rectNode.rotation(), -1));

    document.getElementById('itemId')!.innerText = customItem.customitemid ?? '';
    document.getElementById('itemType')!.innerText = 'Custom Item';
    document.getElementById('itemGroup')!.innerText = '';

    populateLayerDropdown('drpItemLayer', customItem.data_layerId || '0');
}

/* Apply CustomItem Details-panel edits (translate/rotate members). Mirrors updateGroupItem(). */
function updateCustomItemItem(customItem: BundleEntityRecord) {
    if (!customItem || !groupCustomItemRects) return;
    const rectNode = groupCustomItemRects.find(n => n.data_customItemId === customItem.customitemid)[0];
    if (!rectNode) return;

    const newName = (DOMPurify.sanitize(document.querySelector<HTMLInputElement>('#labelField')!.value) || '').trim() || customItem.name;
    const newX = Number(document.querySelector<HTMLInputElement>('#itemX')!.value) || 0;
    const newY = Number(document.querySelector<HTMLInputElement>('#itemY')!.value) || 0;
    const newZ = Number(document.querySelector<HTMLInputElement>('#itemZposition')!.value) || 0;
    const newRot = normalizeDegree(Number(document.querySelector<HTMLInputElement>('#itemRotation')!.value) || 0);
    const newLayerId = document.querySelector<HTMLSelectElement>('#drpItemLayer')?.value || '0';

    const currentX_user = ((rectNode.x() - pxOffset) / scale) + activeRoomX;
    const currentY_user = ((rectNode.y() - pyOffset) / scale) + activeRoomY;
    const currentZ = Number(customItem.data_zPosition) || 0;
    const currentRot = rectNode.rotation();

    const deltaX_px = (newX - currentX_user) * scale;
    const deltaY_px = (newY - currentY_user) * scale;
    const deltaZ = newZ - currentZ;
    const deltaR = newRot - currentRot;

    const members = getCustomItemMemberNodes(customItem.customitemid ?? '');

    if (deltaX_px !== 0 || deltaY_px !== 0) {
        members.forEach(m => { m.x(m.x() + deltaX_px); m.y(m.y() + deltaY_px); });
        rectNode.x(rectNode.x() + deltaX_px);
        rectNode.y(rectNode.y() + deltaY_px);
        /* v1: skip shifting a Group rect when membership is only partial. */
    }

    if (deltaR !== 0) {
        const centre = getRotatedRectCenter(rectNode);
        members.forEach(m => rotateNodeAroundPoint(m, centre.x, centre.y, deltaR));
        rotateNodeAroundPoint(rectNode, centre.x, centre.y, deltaR);
    }

    if (deltaZ !== 0) {
        members.forEach(m => applyBundleDeltaZToMember(m, deltaZ));
    }
    customItem.data_zPosition = newZ;
    rectNode.data_zPosition = newZ;

    customItem.name = newName;
    rectNode.data_labelField = newName;

    /* Layer cascade — same share-a-layer invariant Groups enforce. */
    if (newLayerId !== (customItem.data_layerId || '0')) {
        customItem.data_layerId = newLayerId;
        rectNode.data_layerId = newLayerId;
        applyLayerStateToNode(rectNode, newLayerId);
        members.forEach(m => {
            m.data_layerId = newLayerId;
            applyLayerStateToNode(m, newLayerId);
        });
        renderLayersList();
    }

    members.forEach(m => updateShading(m));

    canvasToJson();

    /* Debounced library auto-save after roomObj is reconciled. */
    maybeAutoSaveCustomItemEdit(customItem);

    const btn = document.querySelector<HTMLInputElement>('#btnUpdateItemId');
    if (btn) {
        btn.disabled = true;
        setTimeout(() => { btn.disabled = false; }, 700);
    }
}

/* "Create Custom Item" dialog — name required for user-created bundles. */
function openCreateCustomItemDialog() {
    const dlg = document.querySelector<HTMLDialogElement>('#dialogCustomItemAdd');
    const input = document.querySelector<HTMLInputElement>('#customItemAddNameInput');
    if (!dlg || !input) {
        /* Defensive: older RoomCalculator.html without dialog markup. */
        alertDialog('Cannot Create Custom Item',
            'The "Create Custom Item" dialog is unavailable in this build. Please refresh the page.');
        return;
    }

    /* Same selection rules as createCustomItem() / canCustomItem. */
    const candidates = (typeof tr !== 'undefined' && tr && tr.nodes) ? tr.nodes() : [];
    const itemNodes = candidates.filter(n =>
        n.data_deviceid && n.data_deviceid !== 'group' && n.data_deviceid !== 'customItem' && n.isVisible()
    );
    const isSinglePathShape =
        itemNodes.length === 1 && itemNodes[0].data_deviceid === 'pathShape';
    if (itemNodes.length < 2 && !isSinglePathShape) {
        alertDialog('Cannot Create Custom Item',
            'Select at least two items, or a single Custom Path Shape, to create a Custom Item.');
        return;
    }

    input.value = '';
    /* Author/Description are optional; older HTML may lack the inputs. */
    const authorInput = document.querySelector<HTMLInputElement>('#customItemAddAuthorInput');
    const descInput = document.querySelector<HTMLTextAreaElement>('#customItemAddDescriptionInput');
    if (authorInput) authorInput.value = '';
    if (descInput) descInput.value = '';
    dlg.showModal();
    /* setTimeout(0) lets <dialog>.showModal finish opening before focus. */
    setTimeout(() => { input.focus(); input.select(); }, 0);
}

/* dialogCustomItemAdd "Create" handler — empty name → alertDialog. */
function confirmCreateCustomItemFromDialog() {
    const input = document.querySelector<HTMLInputElement>('#customItemAddNameInput');
    if (!input) return;
    const raw = (input.value || '').trim();
    if (!raw) {
        alertDialog('Custom Item Name Required',
            'Please enter a name for the new Custom Item.');
        return;
    }
    const cleaned = (typeof DOMPurify !== 'undefined' && DOMPurify && typeof DOMPurify.sanitize === 'function')
        ? (DOMPurify.sanitize(raw) || '').trim()
        : raw;
    /* DOMPurify can strip to '' (all-script input) — treat as blank. */
    if (!cleaned) {
        alertDialog('Custom Item Name Required',
            'Please enter a name for the new Custom Item.');
        return;
    }

    /* Optional author/description — same DOMPurify path as name; empty after strip is OK. */
    const authorInput = document.querySelector<HTMLInputElement>('#customItemAddAuthorInput');
    const descInput = document.querySelector<HTMLTextAreaElement>('#customItemAddDescriptionInput');
    const cleanField = (val?: string) => {
        const trimmed = (val || '').trim();
        if (!trimmed) return '';
        return (typeof DOMPurify !== 'undefined' && DOMPurify && typeof DOMPurify.sanitize === 'function')
            ? (DOMPurify.sanitize(trimmed) || '').trim()
            : trimmed;
    };
    const cleanedAuthor = cleanField(authorInput ? authorInput.value : '');
    const cleanedDesc = cleanField(descInput ? descInput.value : '');

    const dlg = document.querySelector<HTMLDialogElement>('#dialogCustomItemAdd');
    if (dlg) dlg.close();
    createCustomItem(undefined, cleaned, cleanedAuthor, cleanedDesc);
}

/* Shared customItem tile builder for sidebar drag and Quick Add modal. */
function buildCustomItemTile(record: Record<string, unknown>, opts: { onClick?: 'insertCenter' | 'drag' } = {}) {
    opts = opts || {};
    const name = VRC.state.customItemLibrary.getRecordName(record) || '';
    const baseId = typeof record.customItemBaseId === 'string' ? record.customItemBaseId : '';

    const btnItem = document.createElement('button');
    btnItem.type = 'button';

    if (typeof record.menuImage === 'string' && record.menuImage) {
        const i = document.createElement('img');
        i.src = record.menuImage;
        i.draggable = false;
        i.id = `customItem-${baseId}-img`;
        /* Match regular device-tile image sizing. */
        i.className = 'flexSubItemImage';
        btnItem.appendChild(i);
    }

    const label = document.createElement('label');
    label.innerText = name.slice(0, 30);
    btnItem.title = `${name} — Custom Item`;
    label.className = 'flexSubItemLabel';
    btnItem.appendChild(label);

    btnItem.classList.add('flexItems');
    btnItem.classList.add('equipmentItemOnMenu');
    btnItem.classList.add('customItemTile');
    btnItem.id = `customItem-${baseId}-div`;

    /* Must be <span role="button"> — nested <button> breaks DOM/layout. */
    const moreBtn = document.createElement('span');
    moreBtn.className = 'customItemTileDeleteBtn';
    moreBtn.setAttribute('role', 'button');
    moreBtn.setAttribute('tabindex', '0');
    moreBtn.setAttribute('aria-label', 'More actions for ' + (name || 'Custom Item'));
    moreBtn.title = 'More actions (rename, export, remove)';
    moreBtn.innerHTML = '<i class="icon icon-more-bold"></i>';
    moreBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        ev.preventDefault();
        openEditCustomItemDialog(baseId);
    });
    moreBtn.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
            ev.stopPropagation();
            ev.preventDefault();
            openEditCustomItemDialog(baseId);
        }
    });
    btnItem.appendChild(moreBtn);

    if (opts.onClick === 'insertCenter') {
        /* Quick Add modal mode — click-to-insert, no drag. */
        btnItem.draggable = false;
        btnItem.onclick = function () {
            const { roomWidth, roomLength } = roomObj.room;
            let dropX, dropY;
            const b = roomObj.unit === 'feet' ? 0.6 : 0.2;
            if (quickAddMouse.x > -b && quickAddMouse.x < (Number(roomWidth) + b) &&
                quickAddMouse.y > -b && quickAddMouse.y < (Number(roomLength) + b)) {
                dropX = quickAddMouse.x;
                dropY = quickAddMouse.y;
            } else {
                dropX = Number(roomWidth) / 2;
                dropY = Number(roomLength) / 2;
            }
            const newCustomitemid = insertCustomItemAtPosition(record, dropX, dropY);
            if (newCustomitemid) showToast('Custom Item added: ' + name);
            toggleQuickAdd(false);
        };
    } else {
        /* Sidebar mode — draggable; click is a no-op (matches drag-only device tiles). */
        btnItem.draggable = true;
        btnItem.addEventListener('dragstart', dragStart);
        btnItem.addEventListener('drag', drag);
        /* Custom dragEnd — insertItemFromMenu doesn't know library baseIds. */
        btnItem.addEventListener('dragend', function (event) {
            dragEndCustomItemTile(event, record, name);
        });

        /* Touch drag; gated on _touchDragArmed to ignore quick taps. */
        btnItem.addEventListener('touchstart', touchStart);
        btnItem.addEventListener('touchmove', touchMove);
        btnItem.addEventListener('touchend', function (event) {
            if (!_touchDragArmed) {
                _clearTouchDragArmTimer();
                _touchDragStart = null;
                return;
            }
            dragEndCustomItemTile(event, record, name);
            if (newInsertItem?.parentNode) {
                document.body.removeChild(newInsertItem);
            }
            if (_touchDragStart?.target instanceof HTMLElement) {
                _touchDragStart.target.classList.remove('flexItems--dragArmed');
            }
            _touchDragArmed = false;
            _touchDragStart = null;
        });
        btnItem.addEventListener('touchcancel', touchCancel);
    }

    return btnItem;
}

/* Drop handler; coordinate math mirrors dragEnd(). */
function dragEndCustomItemTile(event: DragEvent | TouchEvent, record: Record<string, unknown>, displayName: string) {
    if (!(event.target instanceof HTMLElement) || !event.target.id) return;

    const canvas = document.getElementById('canvasDiv');
    if (!canvas) return;
    const canvasBound = canvas.getBoundingClientRect();

    const dx = scrollContainer.scrollLeft;
    const dy = scrollContainer.scrollTop;

    let cx, cy;
    if ('clientX' in event && !isSafari) {
        cx = event.clientX;
        cy = event.clientY;
    } else if ('changedTouches' in event && event.changedTouches.length) {
        cx = event.changedTouches[0].clientX;
        cy = event.changedTouches[0].clientY;
    } else {
        cx = dragClientX;
        cy = dragClientY;
    }

    const canvasPixelX = (Number(cx) - canvasBound.x + dx) / zoomScaleX;
    const canvasPixelY = (Number(cy) - canvasBound.y + dy) / zoomScaleY;
    const unitX = (canvasPixelX - pxOffset) / scale + activeRoomX;
    const unitY = (canvasPixelY - pxOffset) / scale + activeRoomY;

    /* Same buffer as dragEnd: abort if the drop is outside the canvas area. */
    if (canvasPixelX < 10 || canvasPixelY < 10) return;

    const newCustomitemid = insertCustomItemAtPosition(record, unitX, unitY);
    if (newCustomitemid && displayName) {
        showToast('Custom Item added: ' + displayName);
    }

    dragClientX = 0;
    dragClientY = 0;
}

/* Refresh Custom Items pill from IDB on each open. */
function populateCustomItemsMenuContainer() {
    const container = document.getElementById('customItemsMenuContainer');
    const empty = document.getElementById('customItemsEmptyState');
    VRC.render.customItemMenu!.populate(container, empty, window.idbStore, {
        getRecordName: VRC.state.customItemLibrary.getRecordName,
        createTile: function (record) {
            return buildCustomItemTile(record, { onClick: 'drag' });
        },
        afterRender: function () {
            /* Re-apply search if the user typed before async IDB returned. */
            const searchInput = document.querySelector<HTMLInputElement>('#equipmentSearch');
            if (searchInput && searchInput.value && searchInput.value.trim().length >= 2) {
                onEquipmentSearchChange({ target: searchInput });
            }
        },
    });
}
