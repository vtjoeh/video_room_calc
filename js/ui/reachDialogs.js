/* Certified displays, display reach and speaker reach settings. */

/* User-facing label for a certifiedDisplays[] entry: name||model with aspect ratio appended, e.g. `Samsung QMC 43" (16:9)`. */
function certifiedDisplayLabel(entry) {
    if (!entry) return '';
    const base = entry.name || entry.model || ('Display ' + entry.index);
    return entry.aspect ? (base + ' (' + entry.aspect + ')') : base;
}

/* Fill a <select> with one <option> per certifiedDisplays[] entry; optionally pre-selects an index. Used by the Details-panel dropdown. */
function populateCertifiedDisplaySelect(selectEl, selectedIndex) {
    if (!selectEl) return;
    selectEl.options.length = 0;
    certifiedDisplays.forEach((entry) => {
        const opt = document.createElement('option');
        opt.value = entry.index;
        opt.text = certifiedDisplayLabel(entry);
        selectEl.add(opt);
    });
    if (selectedIndex != null && selectedIndex !== '') {
        selectEl.value = selectedIndex;
    }
}

/* Insertion-time picker for certifiedDisplay (reuses roleSelectionDialog button-list) so the user picks the model BEFORE it lands; closing aborts. */
function openCertifiedDisplayDialog(attrs) {
    const dialogHeader = document.getElementById('headerRoleSelection');
    const roleSelectionDialog = document.getElementById('roleSelectionDialog');
    const innerDiv = document.getElementById('roleSelection');

    /* Defensive: missing dialog markup or empty catalogue — insert the first entry so the item still lands. */
    if (!dialogHeader || !roleSelectionDialog || !innerDiv || certifiedDisplays.length === 0) {
        applyCertifiedDisplayIndexToAttrs(attrs, certifiedDisplays.length ? certifiedDisplays[0].index : 0);
        finishCertifiedDisplayInsert(attrs);
        return;
    }

    dialogHeader.innerText = 'Select a Certified Display';
    innerDiv.innerHTML = '';

    certifiedDisplays.forEach((entry) => {
        const buttonDiv = document.createElement('div');
        const button = document.createElement('button');
        const buttonLabel = document.createElement('span');

        buttonLabel.innerText = certifiedDisplayLabel(entry);
        buttonLabel.classList.add('roleSelectButtonLabel');
        buttonLabel.style.margin = 'auto';

        button.classList.add('roleSelectButton');
        button.appendChild(buttonLabel);

        innerDiv.appendChild(buttonDiv);
        buttonDiv.appendChild(button);

        button.onclick = () => {
            applyCertifiedDisplayIndexToAttrs(attrs, entry.index);
            roleSelectionDialog.close();
            finishCertifiedDisplayInsert(attrs);
        };
    });

    roleSelectionDialog.showModal();
}

/* Stamp the picked certifiedDisplays index + locked diagonal size onto an
 * attrs/item object. Shared by the insert dialog, the Details-panel
 * dropdown, and the WD import override. */
function applyCertifiedDisplayIndexToAttrs(attrs, index) {
    const entry = certifiedDisplays.find(d => d.index === Number(index)) || certifiedDisplays[0];
    if (!entry) return;
    attrs.data_certifiedDisplayIndex = entry.index;
    attrs.data_diagonalInches = entry.size; /* size is locked to the model */
}

/* Complete a fresh certifiedDisplay insert (mirror of the non-roles
 * branch of insertItemFromMenu()). Defaults data_role to Single Screen. */
function finishCertifiedDisplayInsert(attrs) {
    if (!attrs.data_role) {
        attrs.data_role = { value: 'singleScreen', index: 0 };
    }
    attrs.data_deviceid = 'certifiedDisplay';
    const uuid = crypto.randomUUID();
    attrs.id = uuid;
    insertShapeItem('certifiedDisplay', allDeviceTypes['certifiedDisplay'].parentGroup, attrs, uuid, true);
    roomObj.items.push(attrs);
    roomObjItemsMap.set(attrs.id, attrs);
    setTimeout(() => { canvasToJson() }, 100);
    canvasToJson();
}

function discasEyeLevelDefault() {
    return DISCAS_EYE_SEATED_M * ((roomObj.unit === 'feet') ? 3.28084 : 1);
}

function discasEyeLevelStanding() {
    return DISCAS_EYE_STANDING_M * ((roomObj.unit === 'feet') ? 3.28084 : 1);
}

/* Effective DISCAS inputs for an item/attrs object, defaults applied. All lengths in the current unit. */
function discasResolveSettings(src) {
    const unitFactor = (roomObj.unit === 'feet') ? 3.28084 : 1;
    return {
        diag: Number(src.data_diagonalInches) || 55,
        aspect: Number(src.data_aspectRatio) || DISCAS_DEFAULT_ASPECT,
        pe: Number(src.data_percentElementHeight) || DISCAS_DEFAULT_PERCENT_EL,
        eyeLevel: (src.data_eyeLevel != null && src.data_eyeLevel !== '') ? Number(src.data_eyeLevel) : discasEyeLevelDefault(),
        zPos: (src.data_zPosition != null && src.data_zPosition !== '') ? Number(src.data_zPosition) : 1.01 * unitFactor,
    };
}

/* Derived DISCAS geometry in the current unit: image height/width, closest viewer, farthest viewer. */
function discasComputeGeometry(src) {
    const s = discasResolveSettings(src);
    const inchesPerUnit = (roomObj.unit === 'feet') ? 12 : 39.3701;
    const ih = (s.diag / Math.sqrt(1 + s.aspect * s.aspect)) / inchesPerUnit;
    const iw = ih * s.aspect;
    const fv = ih * s.pe * 2;
    const io = s.zPos - s.eyeLevel;
    const cv = Math.max(0, (ih + io) * 1.732);
    return { ...s, ih: ih, iw: iw, fv: fv, cv: cv };
}

/* Insertion-time DISCAS dialog. Closing without Apply inserts with the standard defaults (never aborts). */
function openDiscasDialog(attrs) {
    const dlg = document.getElementById('dialogDiscas');
    if (!dlg) { finishDiscasInsert(attrs); return; }
    _discasDialogMode = 'insert';
    _discasPendingAttrs = attrs;
    _discasEditItemId = null;
    _discasConfirmed = false;
    document.getElementById('discasApplyBtn').innerText = 'Insert Display';
    populateDiscasDialog(attrs);
    wireDiscasDialogClose(dlg);
    dlg.showModal();
}

/* Details-panel entry point: edit the currently selected displayCustom. */
function openDiscasDialogForSelected() {
    const id = document.getElementById('itemId').innerText;
    const item = roomObjItemsMap.get(id);
    if (!item || item.data_deviceid !== 'displayCustom') return;
    const dlg = document.getElementById('dialogDiscas');
    if (!dlg) return;
    _discasDialogMode = 'edit';
    _discasPendingAttrs = null;
    _discasEditItemId = id;
    _discasConfirmed = false;
    document.getElementById('discasApplyBtn').innerText = 'Update Display';
    populateDiscasDialog(item);
    wireDiscasDialogClose(dlg);
    dlg.showModal();
}

function wireDiscasDialogClose(dlg) {
    if (_discasCloseWired) return;
    _discasCloseWired = true;
    dlg.addEventListener('close', () => {
        if (_discasDialogMode === 'insert' && !_discasConfirmed && _discasPendingAttrs) {
            finishDiscasInsert(_discasPendingAttrs); /* Cancel/Esc on insert = insert with defaults */
        }
        _discasDialogMode = null;
        _discasPendingAttrs = null;
        _discasEditItemId = null;
    });
}

function populateDiscasDialog(src) {
    const s = discasResolveSettings(src);
    const abbr = (roomObj.unit === 'feet') ? 'ft' : 'm';
    document.getElementById('discasDiagonalInput').value = s.diag;
    document.getElementById('discasAspectSelect').value = String(s.aspect);
    document.getElementById('discasPercentElInput').value = s.pe;
    document.getElementById('discasMountInput').value = round(s.zPos);

    const eyeSel = document.getElementById('discasEyeLevelSelect');
    const eyeCustom = document.getElementById('discasEyeLevelCustomInput');
    if (Math.abs(s.eyeLevel - discasEyeLevelDefault()) < 0.005) {
        eyeSel.value = 'seated';
    } else if (Math.abs(s.eyeLevel - discasEyeLevelStanding()) < 0.005) {
        eyeSel.value = 'standing';
    } else {
        eyeSel.value = 'custom';
    }
    eyeCustom.value = round(s.eyeLevel);

    document.querySelectorAll('.discasUnitLbl').forEach(el => { el.innerText = abbr; });
    discasRecalcOutputs();
}

/* Read the dialog fields into a plain values object (lengths in current unit). */
function discasDialogValues() {
    const eyeSel = document.getElementById('discasEyeLevelSelect').value;
    let eyeLevel;
    if (eyeSel === 'seated') eyeLevel = discasEyeLevelDefault();
    else if (eyeSel === 'standing') eyeLevel = discasEyeLevelStanding();
    else eyeLevel = Number(document.getElementById('discasEyeLevelCustomInput').value) || discasEyeLevelDefault();
    return {
        diag: Number(document.getElementById('discasDiagonalInput').value) || 55,
        aspect: Number(document.getElementById('discasAspectSelect').value) || DISCAS_DEFAULT_ASPECT,
        pe: Number(document.getElementById('discasPercentElInput').value) || DISCAS_DEFAULT_PERCENT_EL,
        eyeLevel: eyeLevel,
        zPos: Number(document.getElementById('discasMountInput').value) || 0,
    };
}

/* Live-recompute the read-only outputs and toggle the eye-level custom row. */
function discasRecalcOutputs() {
    const v = discasDialogValues();
    const abbr = (roomObj.unit === 'feet') ? 'ft' : 'm';
    document.getElementById('discasEyeLevelCustomWrap').style.display =
        (document.getElementById('discasEyeLevelSelect').value === 'custom') ? 'flex' : 'none';

    const g = discasComputeGeometry({
        data_diagonalInches: v.diag,
        data_aspectRatio: v.aspect,
        data_percentElementHeight: v.pe,
        data_eyeLevel: v.eyeLevel,
        data_zPosition: v.zPos,
    });
    document.getElementById('discasOutImage').innerText =
        round(g.iw) + ' x ' + round(g.ih) + ' ' + abbr + ' (image W x H)';
    document.getElementById('discasOutClosest').innerText = round(g.cv) + ' ' + abbr;
    document.getElementById('discasOutFarthest').innerText = round(g.fv) + ' ' + abbr;

    /* Mirror of the canvas hasArea test: warn when the two-arc conformance region is empty
     * (e.g. a very small %Element Height on a wide display -- FV drops below half the image width). */
    const dcHalf = g.iw / 2;
    const dcCross = Math.sqrt(Math.max(0, g.fv * g.fv - dcHalf * dcHalf));
    const dcApex = dcHalf * Math.tan(Math.PI / 6);
    const dcNear = Math.max(g.cv, dcApex);
    const dcWarn = document.getElementById('discasOutWarning');
    if (dcWarn) dcWarn.style.display = (g.fv > dcHalf && dcCross > dcNear) ? 'none' : '';
}

/* Write dialog values onto an item/attrs object. Defaults are DELETED, not stored (minimum-storage rule). */
function applyDiscasValuesToTarget(target, v) {
    target.data_diagonalInches = v.diag;
    if (Math.abs(v.aspect - DISCAS_DEFAULT_ASPECT) > 0.001) target.data_aspectRatio = v.aspect;
    else delete target.data_aspectRatio;
    if (Math.abs(v.pe - DISCAS_DEFAULT_PERCENT_EL) > 0.001) target.data_percentElementHeight = v.pe;
    else delete target.data_percentElementHeight;
    if (Math.abs(v.eyeLevel - discasEyeLevelDefault()) > 0.005) target.data_eyeLevel = round(v.eyeLevel);
    else delete target.data_eyeLevel;
    if (v.zPos > 0) target.data_zPosition = round(v.zPos);
}

function confirmDiscasDialog() {
    const v = discasDialogValues();
    _discasConfirmed = true;

    if (_discasDialogMode === 'insert' && _discasPendingAttrs) {
        applyDiscasValuesToTarget(_discasPendingAttrs, v);
        const attrs = _discasPendingAttrs;
        _discasPendingAttrs = null;
        document.getElementById('dialogDiscas').close();
        finishDiscasInsert(attrs);
        return;
    }

    if (_discasDialogMode === 'edit' && _discasEditItemId) {
        const item = roomObjItemsMap.get(_discasEditItemId);
        document.getElementById('dialogDiscas').close();
        if (item) {
            applyDiscasValuesToTarget(item, v);
            /* Destroy-and-reinsert (same pattern as updateItem/applyRoomObjDelta) so the node mirror and the DISCAS coverage rebuild from the new attrs. */
            const id = item.id;
            const node = stage.find('#' + id)[0];
            if (node) {
                tr.nodes([]);
                ['audio~', 'speaker~', 'fov~', 'dispDist~', 'label~'].forEach(prefix => {
                    stage.find('#' + prefix + id).forEach(n => { n.destroy(); canvasNodesMap.delete(prefix + id); });
                });
                node.destroy();
                canvasNodesMap.delete(id);
            }
            insertItem(item, id, true);
            canvasToJson();
        }
        return;
    }
}

/* Complete a fresh displayCustom insert (mirror of finishCertifiedDisplayInsert). */
function finishDiscasInsert(attrs) {
    if (!attrs.data_role) {
        attrs.data_role = { value: 'singleScreen', index: 0 };
    }
    attrs.data_deviceid = 'displayCustom';
    const uuid = crypto.randomUUID();
    attrs.id = uuid;
    insertShapeItem('displayCustom', allDeviceTypes['displayCustom'].parentGroup, attrs, uuid, true);
    roomObj.items.push(attrs);
    roomObjItemsMap.set(attrs.id, attrs);
    setTimeout(() => { canvasToJson() }, 100);
    canvasToJson();
}

function speakerMountOf(deviceDef) {
    if (!deviceDef) return 'front';
    if (deviceDef.speakerMount) return deviceDef.speakerMount;
    return deviceDef.speakerDeg === 360 ? 'ceiling' : 'front';
}

/* Effective speaker inputs for an item/attrs object, defaults applied. Lengths in the current unit. */
function speakerResolveSettings(src) {
    const unitFactor = (roomObj.unit === 'feet') ? 3.28084 : 1;
    const dev = allDeviceTypes[src.data_deviceid] || {};
    const specRadius = (Number(dev.speakerRadius) || 1500) / 1000 * unitFactor;
    const defaultZ = (('defaultVert' in dev) ? dev.defaultVert / 1000 : 2.5) * unitFactor;
    return {
        mount: speakerMountOf(dev),
        specRadius: specRadius,
        specDeg: Number(dev.speakerDeg) || 360,
        calc: (src.data_speakerCalc === 'cone' || src.data_speakerCalc === 'spl') ? src.data_speakerCalc : 'simple',
        radius: (src.data_speakerRadius != null && src.data_speakerRadius !== '') ? Number(src.data_speakerRadius) : specRadius,
        deg: (src.data_speakerDeg != null && src.data_speakerDeg !== '') ? Number(src.data_speakerDeg) : (Number(dev.speakerDeg) || 360),
        coneAngle: Number(src.data_speakerConeAngle) || SPKR_DEFAULT_CONE_ANGLE,
        earLevel: (src.data_speakerEarLevel != null && src.data_speakerEarLevel !== '') ? Number(src.data_speakerEarLevel) : discasEyeLevelDefault(),
        zPos: (src.data_zPosition != null && src.data_zPosition !== '') ? Number(src.data_zPosition) : defaultZ,
        sens: Number(src.data_speakerSensitivity) || SPKR_DEFAULT_SENSITIVITY,
        power: Number(src.data_speakerPower) || SPKR_DEFAULT_POWER,
        target: Number(src.data_speakerTargetSpl) || SPKR_DEFAULT_TARGET_SPL,
    };
}

/* Drawn coverage in the current unit: { radius, deg, ... }. */
function speakerComputeGeometry(src) {
    const s = speakerResolveSettings(src);
    const unitFactor = (roomObj.unit === 'feet') ? 3.28084 : 1;
    if (s.calc === 'cone') {
        const r = Math.max(0, s.zPos - s.earLevel) * Math.tan(s.coneAngle / 2 * Math.PI / 180);
        return { ...s, radius: r, deg: 360 };
    }
    if (s.calc === 'spl') {
        const reachM = Math.pow(10, (s.sens + 10 * Math.log10(s.power) - s.target) / 20);
        return { ...s, radius: reachM * unitFactor, deg: s.deg };
    }
    return s;
}

/* Details-panel entry point: edit the currently selected speaker-capable item. */
function openSpeakerReachDialogForSelected() {
    const id = document.getElementById('itemId').innerText;
    const item = roomObjItemsMap.get(id);
    if (!item) return;
    const dev = allDeviceTypes[item.data_deviceid];
    if (!dev || !('speakerRadius' in dev)) return;
    const dlg = document.getElementById('dialogSpeakerReach');
    if (!dlg) return;
    _spkrEditItemId = id;
    populateSpeakerReachDialog(item);
    dlg.showModal();
}

function populateSpeakerReachDialog(src) {
    const s = speakerResolveSettings(src);
    const abbr = (roomObj.unit === 'feet') ? 'ft' : 'm';
    const avixaOpt = document.getElementById('spkrMethodAvixaOpt');
    if (s.mount === 'ceiling') {
        avixaOpt.value = 'cone';
        avixaOpt.innerText = 'AVIXA Coverage Cone (ceiling)';
    } else {
        avixaOpt.value = 'spl';
        avixaOpt.innerText = 'AVIXA SPL (loudness)';
    }
    document.getElementById('spkrMethodSelect').value = (s.calc === 'simple') ? 'simple' : avixaOpt.value;

    document.getElementById('spkrRadiusInput').value = round(s.radius);
    document.getElementById('spkrDegInput').value = s.deg;
    document.getElementById('spkrConeAngleInput').value = s.coneAngle;
    document.getElementById('spkrMountHeightInput').value = round(s.zPos);
    const earSel = document.getElementById('spkrEarLevelSelect');
    if (Math.abs(s.earLevel - discasEyeLevelDefault()) < 0.005) earSel.value = 'seated';
    else if (Math.abs(s.earLevel - discasEyeLevelStanding()) < 0.005) earSel.value = 'standing';
    else earSel.value = 'custom';
    document.getElementById('spkrEarLevelCustomInput').value = round(s.earLevel);
    document.getElementById('spkrSensInput').value = s.sens;
    document.getElementById('spkrPowerInput').value = s.power;
    document.getElementById('spkrTargetInput').value = s.target;
    document.querySelectorAll('.spkrUnitLbl').forEach(el => { el.innerText = abbr; });
    spkrRecalcOutputs();
}

/* Read the dialog fields into a plain values object (lengths in current unit). */
function spkrDialogValues() {
    const item = roomObjItemsMap.get(_spkrEditItemId) || {};
    const s = speakerResolveSettings(item);
    const earSel = document.getElementById('spkrEarLevelSelect').value;
    let earLevel;
    if (earSel === 'seated') earLevel = discasEyeLevelDefault();
    else if (earSel === 'standing') earLevel = discasEyeLevelStanding();
    else earLevel = Number(document.getElementById('spkrEarLevelCustomInput').value) || discasEyeLevelDefault();
    return {
        mount: s.mount,
        specRadius: s.specRadius,
        specDeg: s.specDeg,
        calc: document.getElementById('spkrMethodSelect').value,
        radius: Number(document.getElementById('spkrRadiusInput').value) || s.specRadius,
        deg: Number(document.getElementById('spkrDegInput').value) || s.specDeg,
        coneAngle: Number(document.getElementById('spkrConeAngleInput').value) || SPKR_DEFAULT_CONE_ANGLE,
        earLevel: earLevel,
        zPos: Number(document.getElementById('spkrMountHeightInput').value) || 0,
        sens: Number(document.getElementById('spkrSensInput').value) || SPKR_DEFAULT_SENSITIVITY,
        power: Number(document.getElementById('spkrPowerInput').value) || SPKR_DEFAULT_POWER,
        target: Number(document.getElementById('spkrTargetInput').value) || SPKR_DEFAULT_TARGET_SPL,
    };
}

/* Live-recompute outputs and toggle the per-method sections. */
function spkrRecalcOutputs() {
    const v = spkrDialogValues();
    const abbr = (roomObj.unit === 'feet') ? 'ft' : 'm';
    const method = v.calc;

    document.getElementById('spkrSimpleSection').style.display = (method === 'simple') ? '' : 'none';
    document.getElementById('spkrConeSection').style.display = (method === 'cone') ? '' : 'none';
    document.getElementById('spkrSplSection').style.display = (method === 'spl') ? '' : 'none';
    /* ceiling speakers radiate a full circle — no dispersion-angle input for them */
    document.getElementById('spkrDegRow').style.display = (v.mount === 'ceiling') ? 'none' : '';
    document.getElementById('spkrEarLevelCustomWrap').style.display =
        (document.getElementById('spkrEarLevelSelect').value === 'custom') ? 'flex' : 'none';

    let radius, deg;
    if (method === 'cone') {
        radius = Math.max(0, v.zPos - v.earLevel) * Math.tan(v.coneAngle / 2 * Math.PI / 180);
        deg = 360;
    } else if (method === 'spl') {
        const unitFactor = (roomObj.unit === 'feet') ? 3.28084 : 1;
        radius = Math.pow(10, (v.sens + 10 * Math.log10(v.power) - v.target) / 20) * unitFactor;
        deg = (v.mount === 'ceiling') ? 360 : v.deg;
    } else {
        radius = v.radius;
        deg = (v.mount === 'ceiling') ? 360 : v.deg;
    }

    document.getElementById('spkrOutReach').innerText = round(radius) + ' ' + abbr
        + ((deg === 360) ? ' radius (full circle)' : ' at ' + deg + '°');
    const spacing = document.getElementById('spkrOutSpacing');
    if (method === 'cone') {
        spacing.style.display = '';
        spacing.innerHTML = 'Ceiling spacing guides: edge-to-edge <b>' + round(radius * 2) + ' ' + abbr
            + '</b> &middot; minimum overlap <b>' + round(radius * 1.414) + ' ' + abbr
            + '</b> &middot; edge-to-center <b>' + round(radius) + ' ' + abbr + '</b>';
    } else {
        spacing.style.display = 'none';
    }
}

/* Write dialog values onto the item. Defaults are DELETED, not stored (minimum-storage rule). */
function applySpeakerValuesToTarget(target, v) {
    if (v.calc === 'cone' || v.calc === 'spl') target.data_speakerCalc = v.calc;
    else delete target.data_speakerCalc;

    if (v.calc === 'simple' && Math.abs(v.radius - v.specRadius) > 0.005) target.data_speakerRadius = round(v.radius);
    else delete target.data_speakerRadius;

    if (v.mount !== 'ceiling' && Math.abs(v.deg - v.specDeg) > 0.05) target.data_speakerDeg = v.deg;
    else delete target.data_speakerDeg;

    if (v.calc === 'cone') {
        if (Math.abs(v.coneAngle - SPKR_DEFAULT_CONE_ANGLE) > 0.05) target.data_speakerConeAngle = v.coneAngle;
        else delete target.data_speakerConeAngle;
        if (Math.abs(v.earLevel - discasEyeLevelDefault()) > 0.005) target.data_speakerEarLevel = round(v.earLevel);
        else delete target.data_speakerEarLevel;
        if (v.zPos > 0) target.data_zPosition = round(v.zPos);
    } else {
        delete target.data_speakerConeAngle;
        delete target.data_speakerEarLevel;
    }

    if (v.calc === 'spl') {
        if (Math.abs(v.sens - SPKR_DEFAULT_SENSITIVITY) > 0.05) target.data_speakerSensitivity = v.sens;
        else delete target.data_speakerSensitivity;
        if (Math.abs(v.power - SPKR_DEFAULT_POWER) > 0.05) target.data_speakerPower = v.power;
        else delete target.data_speakerPower;
        if (Math.abs(v.target - SPKR_DEFAULT_TARGET_SPL) > 0.05) target.data_speakerTargetSpl = v.target;
        else delete target.data_speakerTargetSpl;
    } else {
        delete target.data_speakerSensitivity;
        delete target.data_speakerPower;
        delete target.data_speakerTargetSpl;
    }
}

function confirmSpeakerReachDialog() {
    const v = spkrDialogValues();
    const item = roomObjItemsMap.get(_spkrEditItemId);
    document.getElementById('dialogSpeakerReach').close();
    if (!item) return;
    applySpeakerValuesToTarget(item, v);
    /* Destroy-and-reinsert (same pattern as confirmDiscasDialog) so the speaker~ coverage rebuilds from the new attrs. */
    const id = item.id;
    const node = stage.find('#' + id)[0];
    if (node) {
        tr.nodes([]);
        ['audio~', 'speaker~', 'fov~', 'dispDist~', 'label~'].forEach(prefix => {
            stage.find('#' + prefix + id).forEach(n => { n.destroy(); canvasNodesMap.delete(prefix + id); });
        });
        node.destroy();
        canvasNodesMap.delete(id);
    }
    insertItem(item, id, true);
    canvasToJson();
}
