/* Import, validate, store and restore floor plan artwork. */

/* SVG ingest hardening. Every VRC render path puts SVG through an <img> or a CSS background, i.e. the browser's secure static mode, so scripts cannot execute here today. The bytes are still persisted verbatim into .vrc.json, the IDB floor-plan library, and the WD export, which would make VRC a carrier for whatever opens those next, so active content is stripped at ingest. `use` is re-allowed on top of DOMPurify's SVG profile because CAD floor-plan exports rely on it for symbol reuse. Returns '' when the input is unusable, which every caller treats as "reject the image". */
function sanitizeSvgMarkup(svgText) {
    if (typeof svgText !== 'string' || !svgText) return '';
    if (typeof DOMPurify === 'undefined') {
        console.warn('[VRC] DOMPurify unavailable; rejecting SVG rather than trusting it.');
        return '';
    }
    /* Hook rather than ALLOWED_URI_REGEXP: that option is tested against EVERY attribute value, not just URI ones, so tightening it silently eats viewBox / width / r. */
    DOMPurify.addHook('uponSanitizeAttribute', svgSelfContainedUriHook);
    let clean;
    try {
        clean = DOMPurify.sanitize(svgText, {
            USE_PROFILES: { svg: true, svgFilters: true },
            ADD_TAGS: ['use'],
        });
    } finally {
        DOMPurify.removeHook('uponSanitizeAttribute');
    }
    if (DOMPurify.removed && DOMPurify.removed.length) {
        console.info('[VRC] Stripped', DOMPurify.removed.length, 'active SVG node(s)/attribute(s) from the uploaded floor plan.');
    }
    return /<svg[\s>]/i.test(clean) ? clean : '';
}

/* A floor plan must be self-contained: only same-document fragment refs and embedded data: images survive. Strips tracking-pixel / IP-leak references that would fire if the SVG were ever rendered outside secure static mode. */
function svgSelfContainedUriHook(node, data) {
    if (data.attrName !== 'href' && data.attrName !== 'xlink:href' && data.attrName !== 'src') return;
    const val = String(data.attrValue || '');
    if (val.startsWith('#') || /^data:image\//i.test(val)) return;
    data.keepAttr = false;
}

function isSvgUpload(file) {
    if (!file) return false;
    if (String(file.type || '').toLowerCase().indexOf('image/svg') === 0) return true;
    return /\.svg$/i.test(String(file.name || ''));
}

/* Promise<File|null>; null when unreadable or the SVG sanitizes to nothing. */
function sanitizeSvgFile(file, displayName) {
    return new Promise(function (resolve) {
        const reader = new FileReader();
        reader.onload = function (ev) {
            const clean = sanitizeSvgMarkup(String(ev.target.result || ''));
            if (!clean) { resolve(null); return; }
            resolve(new File([clean], file.name || displayName || 'floor-plan.svg', { type: 'image/svg+xml' }));
        };
        reader.onerror = function () { resolve(null); };
        reader.readAsText(file);
    });
}

/* Synchronous counterpart for the import paths, which carry the image as a data URL rather than a File. Non-SVG data URLs pass through untouched. */
function sanitizeSvgDataUrl(dataUrl) {
    if (typeof dataUrl !== 'string' || !/^data:image\/svg\+xml[;,]/i.test(dataUrl)) return dataUrl;
    try {
        const commaIdx = dataUrl.indexOf(',');
        if (commaIdx < 0) return '';
        const meta = dataUrl.substring(5, commaIdx);
        const payload = dataUrl.substring(commaIdx + 1);
        const raw = /;base64$/i.test(meta)
            ? new TextDecoder().decode(Uint8Array.from(atob(payload), (c) => c.charCodeAt(0)))
            : decodeURIComponent(payload);
        const clean = sanitizeSvgMarkup(raw);
        if (!clean) return '';
        const bytes = new TextEncoder().encode(clean);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        }
        return 'data:image/svg+xml;base64,' + btoa(bin);
    } catch (e) {
        console.warn('[VRC] SVG data URL sanitize failed; dropping image:', e && e.message);
        return '';
    }
}

/* Shared loader for the Room Floor Plan background image (File/Blob + optional displayName); used by the file picker and clipboard paste. options: skipBgImagesAdd, existingBgImageId, scaledWidthMeters, scaledHeightMeters. */
function processBackgroundImageFile(file, displayName, options) {
    if (!file) return;
    options = options || {};

    /* Re-enter with sanitized bytes so the IDB blob, roomObj data URL, and every export downstream are all clean. */
    if (!options.svgSanitized && isSvgUpload(file)) {
        sanitizeSvgFile(file, displayName).then(function (cleanFile) {
            if (!cleanFile) {
                alertDialog('Floor Plan Image', 'This SVG could not be read as a safe image and was not loaded. Try exporting it as a PNG or JPEG instead.');
                return;
            }
            processBackgroundImageFile(cleanFile, displayName, Object.assign({}, options, { svgSanitized: true }));
        });
        return;
    }

    const reader = new FileReader();

    turnOnBackgroundImageButtons();

    reader.onload = function (ev) {

        backgroundImageFloor.onload = function () {

            if (isBackgroundImageFloorFileLoad) {

                return;
            }

            let konvaBackgroundImageFloor = createKonvaBackgroundImageFloor();

            layerBackgroundImageFloor.add(konvaBackgroundImageFloor);

            let roomPixelWidth = (scale * roomObj.room.roomWidth); // scale - pixels / roomwidth
            let roomPixelLength = (scale * roomObj.room.roomLength);

            let ratioRoomToImageWidth = backgroundImageFloor.width / roomPixelWidth;
            let ratioRoomToImageLength = backgroundImageFloor.height / roomPixelLength;


            let scaleImage = 1;

            if (ratioRoomToImageWidth > ratioRoomToImageLength) {
                console.debug('roomScale width is larger, use roomScaleLength');
                scaleImage = ratioRoomToImageWidth;
            } else {
                console.debug('roomScaleLength is larger, use roomScaleWidth')

                scaleImage = ratioRoomToImageLength;

            }

            console.debug('scaleImage', scaleImage);

            konvaBackgroundImageFloor.width(backgroundImageFloor.width / scaleImage);

            konvaBackgroundImageFloor.height(backgroundImageFloor.height / scaleImage);

            /* Saved-scale override (Recent Floor Plans "Use last saved scale"), applied after auto-fit. */
            if (options.scaledWidthMeters > 0 && options.scaledHeightMeters > 0) {
                konvaBackgroundImageFloor.width(options.scaledWidthMeters * scale);
                konvaBackgroundImageFloor.height(options.scaledHeightMeters * scale);
            }

            const nameForKonva = (typeof displayName === 'string' && displayName)
                ? displayName.replace(/C:\\fakepath\\/gm, '')
                : (file.name || 'pasted-image');
            konvaBackgroundImageFloor.name(nameForKonva);

            changeTransparency(50);

            /* Persist to IDB "Recent Floor Plans" (FIFO); the returned id stamps roomObj.backgroundImage. */
            if (options.skipBgImagesAdd) {
                if (options.existingBgImageId) {
                    if (!roomObj.backgroundImage) roomObj.backgroundImage = {};
                    roomObj.backgroundImage.bgImageId = options.existingBgImageId;
                }
                if (typeof refreshRecentFloorPlansDropdown === 'function') {
                    refreshRecentFloorPlansDropdown();
                }
            } else if (typeof window !== 'undefined' && window.idbStore && file && file instanceof Blob) {
                window.idbStore.bgImagesAdd({
                    name: nameForKonva,
                    mimeType: file.type || 'image/png',
                    blob: file
                }).then(function (newId) {
                    if (newId) {
                        if (!roomObj.backgroundImage) roomObj.backgroundImage = {};
                        roomObj.backgroundImage.bgImageId = newId;
                    }
                    if (typeof refreshRecentFloorPlansDropdown === 'function') {
                        refreshRecentFloorPlansDropdown();
                    }
                });
            }

            setTimeout(() => {
                canvasToJson();
            }, 2000);


        };
        backgroundImageFloor.src = ev.target.result;

        roomObj.backgroundImageFile = backgroundImageFloor.src;

    };
    reader.readAsDataURL(file);

    drawScaledLineMode = true;
}

/* Refresh button enabled/disabled state from library size. */
function refreshRecentFloorPlansDropdown() {
    const btn = document.getElementById('btnRecentFloorPlans');
    if (!btn) return;
    btn.value = 'Recent Floor Plans';
    if (!window.idbStore || !window.idbStore.isAvailable()) {
        btn.disabled = true;
        return;
    }
    window.idbStore.bgImagesGetAll().then(function (images) {
        const n = (images && images.length) || 0;
        btn.disabled = (n === 0);
    });
}

/* "Recent Floor Plans" button click handler. */
function openRecentFloorPlansPicker() {
    if (!window.idbStore || !window.idbStore.isAvailable()) {
        openRecentFloorPlansDialog([]);
        return;
    }
    window.idbStore.bgImagesGetAll().then(function (images) {
        openRecentFloorPlansDialog(images || []);
    });
}

function openRecentFloorPlansDialog(images) {
    const dialog = document.getElementById('dialogRecentFloorPlans');
    const grid = document.getElementById('recentFloorPlansGrid');
    const empty = document.getElementById('recentFloorPlansEmpty');
    if (!dialog || !grid || !empty) return;

    revokeActiveRecentFloorPlanObjectUrls();
    grid.innerHTML = '';

    if (!images || images.length === 0) {
        empty.style.display = '';
        grid.style.display = 'none';
    } else {
        empty.style.display = 'none';
        grid.style.display = '';
        const currentBgImageId = roomObj && roomObj.backgroundImage && roomObj.backgroundImage.bgImageId;
        images.forEach(function (img) {
            grid.appendChild(buildRecentFloorPlanCard(img, currentBgImageId));
        });
    }

    if (typeof dialog.showModal === 'function') {
        dialog.showModal();
    } else {
        dialog.setAttribute('open', '');
    }

    /* Re-evaluate scroll hints now the dialog is visible (the wrapper had zero size while closed); a second pass next frame catches still-settling layout. */
    if (typeof updateAllScrollHints === 'function') {
        updateAllScrollHints();
        requestAnimationFrame(updateAllScrollHints);
    }
}

function buildRecentFloorPlanCard(img, currentBgImageId) {
    const card = document.createElement('div');
    card.className = 'recentFloorPlanCard';
    if (img.id === currentBgImageId) card.classList.add('isCurrent');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Apply ' + (img.name || 'floor plan'));

    const thumb = document.createElement('div');
    thumb.className = 'recentFloorPlanThumb';
    let objUrl = '';
    try {
        objUrl = URL.createObjectURL(img.blob);
        _recentFloorPlansActiveObjectUrls.push(objUrl);
        /* CSS background-image avoids a DOM <img> (no SVG-script XSS) and gives object-fit:contain via background-size. */
        thumb.style.backgroundImage = 'url("' + objUrl + '")';
    } catch (e) {
        thumb.textContent = '(thumbnail unavailable)';
    }
    card.appendChild(thumb);

    const meta = document.createElement('div');
    meta.className = 'recentFloorPlanMeta';

    const nameEl = document.createElement('div');
    nameEl.className = 'recentFloorPlanName';
    nameEl.textContent = img.name || 'untitled';
    nameEl.title = img.name || 'untitled';
    meta.appendChild(nameEl);

    const subEl = document.createElement('div');
    subEl.className = 'recentFloorPlanSub';
    const kb = (img.sizeBytes && img.sizeBytes > 0) ? Math.round(img.sizeBytes / 1024) : null;
    const ago = img.addedAt ? formatRecentFloorPlanDate(img.addedAt) : '';
    subEl.textContent = [kb ? (kb + ' KB') : null, ago].filter(Boolean).join(' • ');
    meta.appendChild(subEl);

    card.appendChild(meta);

    const delBtn = document.createElement('button');
    delBtn.className = 'recentFloorPlanDeleteBtn';
    delBtn.type = 'button';
    delBtn.setAttribute('aria-label', 'Delete ' + (img.name || 'floor plan') + ' from library');
    delBtn.textContent = '\u2715';
    delBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (confirm('Delete "' + (img.name || 'this floor plan') + '" from your saved floor plans?')) {
            window.idbStore.bgImagesDelete(img.id).then(function () {
                /* If the deleted image was applied to this room, clear the ref so reopening won't rehydrate a missing entry (the on-canvas image stays until removed). */
                if (roomObj && roomObj.backgroundImage && roomObj.backgroundImage.bgImageId === img.id) {
                    delete roomObj.backgroundImage.bgImageId;
                }
                refreshRecentFloorPlansDropdown();
                window.idbStore.bgImagesGetAll().then(function (imgs) { openRecentFloorPlansDialog(imgs); });
            });
        }
    });
    card.appendChild(delBtn);

    function activate() { applyFloorPlanFromLibrary(img.id); }
    card.addEventListener('click', activate);
    card.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            activate();
        }
    });

    return card;
}

function formatRecentFloorPlanDate(ts) {
    try {
        const d = new Date(ts);
        return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
        return '';
    }
}

function revokeActiveRecentFloorPlanObjectUrls() {
    _recentFloorPlansActiveObjectUrls.forEach(function (u) {
        try { URL.revokeObjectURL(u); } catch (e) { /* best-effort */ }
    });
    _recentFloorPlansActiveObjectUrls = [];
}

function applyFloorPlanFromLibrary(id) {
    if (!id || !window.idbStore) return;
    window.idbStore.bgImagesGetById(id).then(function (rec) {
        if (!rec || !rec.blob) {
            console.warn('[recentFloorPlans] entry not found:', id);
            return;
        }
        const hasSavedScale = (rec.scaledWidthMeters > 0 && rec.scaledHeightMeters > 0);
        if (hasSavedScale) {
            _pendingFloorPlanPick = { rec: rec, id: id };
            openFloorPlanScaleChoiceDialog();
        } else {
            revokeActiveRecentFloorPlanObjectUrls();
            closeAllDialogModals();
            loadPickedFloorPlan(rec, id, 'fit');
        }
    });
}

function openFloorPlanScaleChoiceDialog() {
    const dialog = document.getElementById('dialogFloorPlanScaleChoice');
    if (!dialog) return;
    /* Close the picker first so the choice dialog is the only modal. */
    revokeActiveRecentFloorPlanObjectUrls();
    const picker = document.getElementById('dialogRecentFloorPlans');
    if (picker && typeof picker.close === 'function' && picker.open) picker.close();
    if (typeof dialog.showModal === 'function') {
        dialog.showModal();
    } else {
        dialog.setAttribute('open', '');
    }
}

function loadPickedFloorPlanWithScaleChoice(choice) {
    const pick = _pendingFloorPlanPick;
    _pendingFloorPlanPick = null;
    closeAllDialogModals();
    if (!pick) return;
    loadPickedFloorPlan(pick.rec, pick.id, choice);
}

/* Hand the stored Blob to processBackgroundImageFile() with skip-IDB-add, existing-id stamping, and optional saved-scale override. */
function loadPickedFloorPlan(rec, id, choice) {
    if (!rec || !rec.blob) return;

    const existingKonva = getKonvaBackgroundImageFloor();
    if (existingKonva) {
        existingKonva.destroy();
        delete roomObj.backgroundImage;
        delete roomObj.backgroundImageFile;
    }

    const options = {
        skipBgImagesAdd: true,
        existingBgImageId: id
    };
    if (choice === 'saved' && rec.scaledWidthMeters > 0 && rec.scaledHeightMeters > 0) {
        options.scaledWidthMeters = rec.scaledWidthMeters;
        options.scaledHeightMeters = rec.scaledHeightMeters;
    }

    processBackgroundImageFile(rec.blob, rec.name, options);
}

/* Convert a data URL to a Blob (null on parse error). Used to ingest legacy backgroundImageFile. */
function dataUrlToBlob(dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
    try {
        const commaIdx = dataUrl.indexOf(',');
        if (commaIdx < 0) return null;
        const meta = dataUrl.substring(5, commaIdx); /* skip "data:" prefix */
        const isBase64 = meta.endsWith(';base64');
        const mime = (isBase64 ? meta.substring(0, meta.length - 7) : meta) || 'application/octet-stream';
        const data = dataUrl.substring(commaIdx + 1);
        let bytes;
        if (isBase64) {
            const bin = atob(data);
            const len = bin.length;
            bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
        } else {
            bytes = new TextEncoder().encode(decodeURIComponent(data));
        }
        return new Blob([bytes], { type: mime });
    } catch (e) {
        console.warn('[recentFloorPlans] dataUrlToBlob failed:', e && e.message);
        return null;
    }
}

/* True if a backgroundImageFile is a loadable data URL. Rejects blob: URLs (session-scoped), empty/missing, and other non-data values that would break the <img> and crash Konva. */
function isValidBackgroundImageDataUrl(val) {
    return typeof val === 'string' && val.startsWith('data:');
}

/* The bytes to write for the floor plan, in order of preference: the <img>'s own src, roomObj's copy, then
 * the pixels the user is looking at. That last one is the point. roomObj.backgroundImageFile is stripped
 * from every undo snapshot, and rehydrating from IDB leaves the <img> on a blob: URL, so a room whose
 * library entry has since been evicted or deleted ends up with neither of the first two while the picture is
 * still plainly on screen. Re-encoding the loaded <img> means anything visible is saveable. */
function currentBackgroundImageDataUrl() {
    const src = (backgroundImageFloor && backgroundImageFloor.src) || '';
    if (isValidBackgroundImageDataUrl(src)) return src;
    if (isValidBackgroundImageDataUrl(roomObj && roomObj.backgroundImageFile)) return roomObj.backgroundImageFile;

    const w = backgroundImageFloor && backgroundImageFloor.naturalWidth;
    const h = backgroundImageFloor && backgroundImageFloor.naturalHeight;
    if (!w || !h) return '';
    try {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(backgroundImageFloor, 0, 0);
        return canvas.toDataURL('image/png');
    } catch (e) {
        console.warn('[VRC] Re-encoding the floor plan image failed:', e && e.message);
        return '';
    }
}

/* Persist a freshly-loaded background image into the IDB bgImages library if not already present (called from importJson()'s VRC branch so opening a saved file populates "Recent Floor Plans"). */
function persistImportedBackgroundImageToIdb() {
    if (!roomObj || !roomObj.backgroundImageFile) return Promise.resolve(null);
    if (!window.idbStore || !window.idbStore.isAvailable()) return Promise.resolve(null);
    if (!roomObj.backgroundImage) roomObj.backgroundImage = {};

    const existingId = roomObj.backgroundImage.bgImageId;
    const existingCheck = existingId
        ? window.idbStore.bgImagesGetById(existingId)
        : Promise.resolve(null);

    return existingCheck.then(function (rec) {
        if (rec) {
            /* Same library entry already present. Nothing to do. */
            return existingId;
        }
        const blob = dataUrlToBlob(roomObj.backgroundImageFile);
        if (!blob) return null;
        const name = (roomObj.backgroundImage && roomObj.backgroundImage.name) || 'imported-floor-plan';
        return window.idbStore.bgImagesAdd({
            name: name,
            mimeType: blob.type,
            blob: blob
        }).then(function (newId) {
            if (newId) {
                roomObj.backgroundImage.bgImageId = newId;
            }
            refreshRecentFloorPlansDropdown();
            return newId;
        });
    }).catch(function (e) {
        console.warn('[recentFloorPlans] persistImportedBackgroundImageToIdb failed:', e && e.message);
        return null;
    });
}

/* If roomObj references an IDB image but backgroundImageFloor isn't loaded yet (reload, undo, import w/o data URL), fetch the Blob and re-apply. Returns Promise<boolean>. */
function rehydrateBackgroundImageFromIdb() {
    if (!roomObj || !roomObj.backgroundImage) return Promise.resolve(false);
    const bgImageId = roomObj.backgroundImage.bgImageId;
    if (!bgImageId) return Promise.resolve(false);
    if (!window.idbStore || !window.idbStore.isAvailable()) return Promise.resolve(false);

    /* Prefer an already-loaded data URL over an IDB round-trip. */
    if (roomObj.backgroundImageFile) return Promise.resolve(false);

    return window.idbStore.bgImagesGetById(bgImageId).then(function (rec) {
        if (!rec || !rec.blob) {
            /* Entry evicted (FIFO). Drop stale reference. */
            delete roomObj.backgroundImage.bgImageId;
            return false;
        }
        const objUrl = URL.createObjectURL(rec.blob);

        return new Promise(function (resolve) {
            const onload = function () {
                backgroundImageFloor.removeEventListener('load', onload);
                insertKonvaBackgroundImageFloor();
                turnOnBackgroundImageButtons();
                /* Stamp the data URL onto roomObj so JSON exports include the binary; resolve() waits for the FileReader so .then() callers always get a data: URL, never the temp blob:. */
                try {
                    const fr = new FileReader();
                    fr.onload = function (ev) {
                        roomObj.backgroundImageFile = ev.target.result;
                        /* Konva.Image holds the <img>; revoke URL on next idle. */
                        setTimeout(function () { try { URL.revokeObjectURL(objUrl); } catch (e) { /* best-effort */ } }, 5000);
                        resolve(true);
                    };
                    fr.onerror = function () {
                        /* Conversion failed — resolve anyway so the app isn't stuck. */
                        setTimeout(function () { try { URL.revokeObjectURL(objUrl); } catch (e) { /* best-effort */ } }, 5000);
                        resolve(true);
                    };
                    fr.readAsDataURL(rec.blob);
                } catch (e) {
                    /* best-effort — still resolve so callers aren't stuck */
                    setTimeout(function () { try { URL.revokeObjectURL(objUrl); } catch (e2) { /* best-effort */ } }, 5000);
                    resolve(true);
                }
            };
            backgroundImageFloor.addEventListener('load', onload);
            backgroundImageFloor.src = objUrl;
        });
    }).catch(function (e) {
        console.warn('[recentFloorPlans] rehydrate failed:', e && e.message);
        return false;
    });
}

function registerFloorPlanUpload() {
    fileInputImage.addEventListener('change', function (e) {
        if (e.target.files && e.target.files[0]) {
            processBackgroundImageFile(e.target.files[0], fileInputImage.value);
        }
    });
}

function registerFloorPlanPaste() {
    document.addEventListener('paste', function (e) {
        if (!isMouseOverContainerInputs) return;

        const target = e.target;
        const tag = target && target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || (target && target.isContentEditable)) return;

        const cd = e.clipboardData || window.clipboardData;
        if (!cd || !cd.items) return;

        for (let i = 0; i < cd.items.length; i++) {
            const it = cd.items[i];
            if (it.kind === 'file' && it.type && it.type.startsWith('image/')) {
                const blob = it.getAsFile();
                if (blob) {
                    e.preventDefault();
                    const ext = (blob.type.split('/')[1] || 'png').replace(/[^a-z0-9]/gi, '');
                    const pasteName = `pasted-image-${Date.now()}.${ext}`;
                    processBackgroundImageFile(blob, pasteName);
                    document.getElementById("defaultOpenTab").click();
                    document.getElementById("subTabRoomFloorPlan").click();
                    alertDialog('', 'Image pasted from clipboard as background image.');
                    return;
                }
            }
        }
    });
}
