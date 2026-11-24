/* Layer controls and application of VRC layer state to Konva nodes. */

function getDefaultLayers() {
    return VRC.state.layers.getDefault();
}

/* Ensure reserved layers '0' and '1' are always present in a layers array */
function ensureDefaultLayers(layers) {
    VRC.state.layers.ensureDefault(layers);
}

function getLayerById(layerId) {
    return VRC.state.layers.getById(layerId, roomObj.layers);
}

/* Returns true if the given item (or Konva node) is assigned to a hidden VRC layer. */
function isItemInHiddenLayer(itemOrNode) {
    return VRC.state.layers.isItemHidden(itemOrNode, roomObj.layers);
}

function isItemInLockedLayer(itemOrNode) {
    return VRC.state.layers.isItemLocked(itemOrNode, roomObj.layers);
}

/* Drop hidden-layer items from a WD export clone (mutates roomObj2). */
function removeHiddenLayerItemsForExport(roomObj2) {
    VRC.state.layers.removeHiddenItemsForExport(roomObj2, roomObj.layers);
}

/* Returns the next available URL layer number (20, 21, ...) for custom layers */
function nextLayerUrlNumber() {
    return VRC.state.layers.nextUrlNumber(roomObj.layers);
}

/* Apply layer visible/locked to node + coverage children. Hidden layer hides all coverage. */
function applyLayerStateToNode(node, layerId) {
    if (!layerId || layerId === '') layerId = '0';
    const layer = getLayerById(layerId);
    if (!layer) return;
    if (layer.visible) {
        node.show();
    } else {
        node.hide();
    }
    node.listening(!layer.locked);
    applyLayerLockOpacity(node, layer.locked);
    applyLayerStateToCoverageNodes(node, layer.visible);
}

/* A node can be dimmed for more than one reason at once (locked layer, outside the room in a zoomed
 * Room Part), so each reason is a flag and the opacity is recomputed as a product of ONE captured base.
 * Letting each reason capture and restore its own "original" made whichever ran second bake the first
 * one's dimmed value in as the original, and the node never came back to full. */
function applyNodeDimming(node, flag, on) {
    if (!node || typeof node.opacity !== 'function') return;
    if (!!node[flag] === !!on) return;
    if (typeof node.data_baseOpacity !== 'number') node.data_baseOpacity = node.opacity();
    node[flag] = !!on;

    let value = node.data_baseOpacity;
    if (node.data_lockOpacityApplied) value *= LAYER_LOCK_OPACITY;
    if (node.data_roomGhostApplied) value *= ROOM_PART_GHOST_OPACITY;
    node.opacity(value);

    if (!node.data_lockOpacityApplied && !node.data_roomGhostApplied) delete node.data_baseOpacity;
}

function applyLayerLockOpacity(node, locked) {
    applyNodeDimming(node, 'data_lockOpacityApplied', locked);
}

/* A greyed item's camera, mic, speaker and display coverage comes OFF, rather than being dimmed with the
 * item: a wedge cast by the room next door is the one thing the zoomed view is there to keep out, and a
 * faint one still reads as this room's. The label rides the dim, since it only names the item. */
function applyRoomGhostOpacity(node, ghost) {
    applyNodeDimming(node, 'data_roomGhostApplied', ghost);
    const id = node && node.id();
    if (!id) return;
    applyNodeDimming(stage.findOne('#label~' + id), 'data_roomGhostApplied', ghost);
    setRoomPartCoverageVisible(node, !ghost);
}

/* Coming back on goes through applyLayerStateToCoverageNodes so the per-item data_*Hidden flags and the
 * VRC layer decide it, not this. */
function setRoomPartCoverageVisible(node, on) {
    if (!node || !node.id()) return;
    if (on) {
        applyLayerStateToCoverageNodes(node, !isItemInHiddenLayer(node));
        return;
    }
    ROOM_PART_COVERAGE_PREFIXES.forEach(prefix => {
        const cov = stage.findOne('#' + prefix + node.id());
        if (cov) cov.hide();
    });
}

/* Coverage/label visibility = layer visible AND per-item hidden flags. */
function applyLayerStateToCoverageNodes(node, layerVisible) {
    const id = node.id();
    if (!id) return;

    /* O(1) Map lookup (see updateShading()); .parent guard drops stale entries from unsynced destroys. */
    const audioNode = canvasNodesMap.get('audio~' + id);
    if (audioNode && audioNode.parent) {
        audioNode.visible(layerVisible && node.data_audioHidden !== true);
    } else if (audioNode) {
        canvasNodesMap.delete('audio~' + id);
    }

    const speakerNode = canvasNodesMap.get('speaker~' + id);
    if (speakerNode && speakerNode.parent) {
        speakerNode.visible(layerVisible && node.data_speakerHidden !== true);
    } else if (speakerNode) {
        canvasNodesMap.delete('speaker~' + id);
    }

    const fovNode = canvasNodesMap.get('fov~' + id);
    if (fovNode && fovNode.parent) {
        fovNode.visible(layerVisible && node.data_fovHidden !== true);
    } else if (fovNode) {
        canvasNodesMap.delete('fov~' + id);
    }

    const dispDistNode = canvasNodesMap.get('dispDist~' + id);
    if (dispDistNode && dispDistNode.parent) {
        dispDistNode.visible(layerVisible && node.data_dispDistHidden !== true);
    } else if (dispDistNode) {
        canvasNodesMap.delete('dispDist~' + id);
    }

    const labelNode = canvasNodesMap.get('label~' + id);
    if (labelNode && labelNode.parent) {
        /* Labels have no per-item hidden flag; just respect layer visibility */
        labelNode.visible(layerVisible);
    } else if (labelNode) {
        canvasNodesMap.delete('label~' + id);
    }
}

/* Re-apply layer visible/locked to all canvas nodes + coverage. Selector includes Label/Group so text + wallChairs/dimensionLine (data_layerId on the parent) react to toggles. */
function applyAllLayerStates() {
    const allNodes = layerTransform.find('Image, Rect, Circle, Shape, Line, Text, RegularPolygon, Label, Group');
    allNodes.forEach(node => {
        if (node.data_layerId) {
            applyLayerStateToNode(node, node.data_layerId);
        }
    });
    /* Layer toggles re-show nodes; re-hide anything outside the active Room Part. */
    applyRoomPartOutsideItemVisibility();
    updateModeStatusBadge();
}

/* ---- Layer CRUD ---- */
function addLayer(name) {
    if (!name || name.trim() === '') name = 'New Layer';
    name = DOMPurify.sanitize(name.trim());

    if (isLayerNameDuplicate(name)) {
        name = makeUniqueLayerName(name);
    }
    const urlNum = nextLayerUrlNumber();
    const newLayer = { name: name, visible: true, locked: false, layerid: crypto.randomUUID(), _urlNum: urlNum };
    roomObj.layers.push(newLayer);
    renderLayersList();
    canvasToJson();
    return newLayer;
}

function deleteLayer(layerId) {
    if (layerId === '0' || layerId === '1') return; /* reserved layers cannot be deleted */

    /* Items move to currentAddLayerId, or Default if that layer is being deleted. */
    let targetLayerId = currentAddLayerId;
    if (targetLayerId === layerId || !getLayerById(targetLayerId)) {
        currentAddLayerId = '0';
        targetLayerId = '0';
    }

    getAllCanvasNodes().forEach(node => {
        if (node.data_layerId === layerId) {
            node.data_layerId = targetLayerId;
            applyLayerStateToNode(node, targetLayerId);
        }
    });
    /* update roomObj items */
    roomObj.items.forEach(item => {
        if (item.data_layerId === layerId) {
            if (targetLayerId === '0') {
                /* Default layer is implicit — omit data_layerId */
                delete item.data_layerId;
            } else {
                item.data_layerId = targetLayerId;
            }
        }
    });
    roomObj.layers = roomObj.layers.filter(l => l.layerid !== layerId);
    renderLayersList();
    canvasToJson();
}

function renameLayer(layerId, newName) {
    if (layerId === '0' || layerId === '1') return;
    newName = DOMPurify.sanitize(newName.trim());
    if (!newName) return;
    if (isLayerNameDuplicate(newName, layerId)) {
        alertDialog('Duplicate Layer Name', 'A layer with that name already exists. Please choose a unique name.');
        return false;
    }
    const layer = getLayerById(layerId);
    if (layer) {
        layer.name = newName;
        renderLayersList();
        canvasToJson();
    }
    return true;
}

/* ---- Layer dialog modals ---- */

/* Count canvas items on a layer (implicit Default when data_layerId absent). */
function countItemsInLayer(layerId) {
    if (typeof layerTransform === 'undefined' || !layerTransform.find) return 0;
    return getAllCanvasNodes().filter(node => {
        const id = node.data_layerId || '0';
        return id === layerId;
    }).length;
}

/* Add Layer modal — unique default name, focused on open. */
function openAddLayerDialog() {
    const dlg = document.getElementById('dialogLayerAdd');
    const input = document.getElementById('layerAddNameInput');
    if (!dlg || !input) return;
    let defaultName = 'New Layer';
    if (typeof isLayerNameDuplicate === 'function' && isLayerNameDuplicate(defaultName)) {
        defaultName = makeUniqueLayerName(defaultName);
    }
    input.value = defaultName;
    dlg.showModal();
    setTimeout(() => { input.focus(); input.select(); }, 0);
}

/* dialogLayerAdd "Add" handler — duplicate-name check, then addLayer(). */
function confirmAddLayerFromDialog() {
    const input = document.getElementById('layerAddNameInput');
    if (!input) return;
    const name = (input.value || '').trim();
    if (!name) {
        alertDialog('Invalid Layer Name', 'Please enter a name for the new layer.');
        return;
    }
    if (typeof isLayerNameDuplicate === 'function' && isLayerNameDuplicate(name)) {
        alertDialog('Duplicate Layer Name', 'A layer with that name already exists. Please choose a unique name.');
        return;
    }
    document.getElementById('dialogLayerAdd').close();
    addLayer(name);
}

/* Delete Layer confirmation modal. */
function openDeleteLayerDialog(layerId) {
    if (layerId === '0' || layerId === '1') return; /* reserved layers cannot be deleted */
    const layer = getLayerById(layerId);
    if (!layer) return;

    /* Mirror deleteLayer() destination logic. */
    let destName = 'Default';
    if (currentAddLayerId !== '0' && currentAddLayerId !== layerId) {
        const dest = getLayerById(currentAddLayerId);
        if (dest) destName = dest.name;
    }

    const itemCount = countItemsInLayer(layerId);
    const itemWord = itemCount === 1 ? 'item' : 'items';

    const layerNameSafe = DOMPurify.sanitize(layer.name);
    const destNameSafe = DOMPurify.sanitize(destName);

    let html = `<div>Delete layer <b>"${layerNameSafe}"</b>?</div>`;
    html += `<div style="margin-top: 8px;">${itemCount} ${itemWord} will move to <b>${destNameSafe}</b>.</div>`;
    if (!layer.visible) {
        html += `<div style="margin-top: 8px; color: var(--mds-color-theme-text-warning-normal);"><i class="icon icon-hide-bold" style="vertical-align: middle;"></i> Note: this layer is currently <b>hidden</b>.</div>`;
    }

    const main = document.getElementById('dialogLayerDeleteMain');
    if (main) main.innerHTML = html;

    const btn = document.getElementById('dialogLayerDeleteConfirmBtn');
    if (btn) {
        btn.onclick = () => {
            document.getElementById('dialogLayerDelete').close();
            deleteLayer(layerId);
        };
    }
    document.getElementById('dialogLayerDelete').showModal();
}

function toggleLayerVisible(layerId) {
    const layer = getLayerById(layerId);
    if (!layer) return;
    layer.visible = !layer.visible;
    applyAllLayerStates();
    if (!layer.visible || layer.locked) {
        removeLayerNodesFromSelection(layerId);
    }
    renderLayersList();
    canvasToJson();
}

function toggleLayerLocked(layerId) {
    const layer = getLayerById(layerId);
    if (!layer) return;
    layer.locked = !layer.locked;
    applyAllLayerStates();
    if (layer.locked || !layer.visible) {
        removeLayerNodesFromSelection(layerId);
    }
    renderLayersList();
    canvasToJson();
}

/* Remove layer's nodes from tr selection (Layers tab hide/lock). */
function removeLayerNodesFromSelection(layerId) {
    const remaining = tr.nodes().filter(n => (n.data_layerId || '0') !== layerId);
    tr.nodes(remaining);
    refreshCopyDelBtnState();
}

/* Global hide/show: any hidden layer → show all, else hide all. */
function toggleAllLayersVisible() {
    if (!roomObj.layers) return;
    const anyHidden = roomObj.layers.some(l => !l.visible);
    const newVisible = anyHidden; /* if any hidden → show all; else hide all */
    roomObj.layers.forEach(l => { l.visible = newVisible; });
    applyAllLayerStates();
    if (!newVisible) {
        tr.nodes([]);
        refreshCopyDelBtnState();
    }
    renderLayersList();
    canvasToJson();
}

/* Global lock/unlock: any locked layer → unlock all, else lock all. */
function toggleAllLayersLocked() {
    if (!roomObj.layers) return;
    const anyLocked = roomObj.layers.some(l => l.locked);
    const newLocked = !anyLocked; /* if any locked → unlock all; else lock all */
    roomObj.layers.forEach(l => { l.locked = newLocked; });
    applyAllLayerStates();
    if (newLocked) {
        tr.nodes([]);
        refreshCopyDelBtnState();
    }
    renderLayersList();
    canvasToJson();
}

function isLayerNameDuplicate(name, excludeLayerId) {
    if (!name) return false;
    const lower = String(name).trim().toLowerCase();
    if (!lower) return false;

    /* Block renaming custom layers to reserved names Default/Ceiling. */
    if (lower === 'default' && excludeLayerId !== '0') return true;
    if (lower === 'ceiling' && excludeLayerId !== '1') return true;

    return roomObj.layers.some(l => l.name.toLowerCase() === lower && l.layerid !== excludeLayerId);
}

function makeUniqueLayerName(baseName) {
    let n = 2;
    let candidate = baseName + ' ' + n;
    while (isLayerNameDuplicate(candidate)) {
        n++;
        candidate = baseName + ' ' + n;
    }
    return candidate;
}

/* Return every draggable/data-carrying Konva node from layerTransform */
function getAllCanvasNodes() {
    return layerTransform.find('Image, Rect, Circle, Shape, Line, RegularPolygon');
}

/* Change one item's layer; Group/CustomItem rects cascade to all members. */
function updateItemLayer(nodeId, newLayerId) {
    if (!newLayerId) newLayerId = '0';
    const node = stage.find('#' + nodeId)[0];
    if (!node) return;

    if (node.data_deviceid === 'group') {
        const groupId = node.data_groupId;
        const group = getGroupById(groupId);
        if (group) group.data_layerId = newLayerId;
        node.data_layerId = newLayerId;
        applyLayerStateToNode(node, newLayerId);
        getGroupMemberNodes(groupId).forEach(m => {
            m.data_layerId = newLayerId;
            applyLayerStateToNode(m, newLayerId);
        });
    } else if (node.data_deviceid === 'customItem') {
        const customItemId = node.data_customItemId;
        const customItem = getCustomItemById(customItemId);
        if (customItem) customItem.data_layerId = newLayerId;
        node.data_layerId = newLayerId;
        applyLayerStateToNode(node, newLayerId);
        getCustomItemMemberNodes(customItemId).forEach(m => {
            m.data_layerId = newLayerId;
            applyLayerStateToNode(m, newLayerId);
        });
    } else {
        node.data_layerId = newLayerId;
        applyLayerStateToNode(node, newLayerId);
    }
    canvasToJson();
    renderLayersList();
}

/* Multi-select layer change; "none"/empty is a no-op. */
function updateMultipleItemsLayer(newLayerId) {
    if (!newLayerId || newLayerId === 'none') return;
    tr.nodes().forEach(node => {
        node.data_layerId = newLayerId;
        applyLayerStateToNode(node, newLayerId);
    });
    canvasToJson();
    renderLayersList();
}

/* Layer item count via selectAllNodes() (excludes bundle rects). */
function getLayerItemCount(layerId) {
    if (typeof groupVideoDevices === 'undefined' || !groupVideoDevices) return 0;
    return selectAllNodes().filter(n => {
        if (n.data_deviceid === 'group' || n.data_deviceid === 'customItem') return false;
        return (n.data_layerId || '0') === layerId;
    }).length;
}

/* Select layer items via selectAllNodes() — NOT getAllCanvasNodes() (nested children overflow Konva stack). */
function selectLayerItems(layerId) {
    const nodes = selectAllNodes().filter(node => {
        if (!node.listening() || !node.isVisible()) return false;
        const nLayerId = node.data_layerId || '0';
        return nLayerId === layerId;
    });
    tr.nodes(nodes);
    if (nodes.length > 0) {
        expandSelectionForGroups();
    }
    refreshCopyDelBtnState();
}

/* Setter wired to the "Add Items to:" dropdown's onchange handler. */
function setCurrentAddLayerId(layerId) {
    currentAddLayerId = (layerId && getLayerById(layerId)) ? layerId : '0';
}

/* New-item layer id; reset currentAddLayerId to Default if selection was deleted. */
function getDefaultLayerForNewItems() {
    if (currentAddLayerId && getLayerById(currentAddLayerId)) {
        return currentAddLayerId;
    }
    currentAddLayerId = '0';
    return '0';
}

/* Populate Add Items to: dropdown; reset to Default if selected layer gone. */
function populateAddItemLayerDropdown() {
    const sel = document.getElementById('drpAddItemLayer');
    if (!sel) return;
    if (!getLayerById(currentAddLayerId)) currentAddLayerId = '0';
    populateLayerDropdown('drpAddItemLayer', currentAddLayerId);
}

/* Layer <select>; includeNoneOption adds blank "none" (multi-select no-op on update). */
function populateLayerDropdown(selectId, selectedLayerId, includeNoneOption) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    sel.innerHTML = '';

    if (includeNoneOption) {
        const none = document.createElement('option');
        none.value = 'none';
        none.textContent = '';
        if (selectedLayerId === 'none' || selectedLayerId == null) none.selected = true;
        sel.appendChild(none);
    }

    roomObj.layers.forEach(layer => {
        const opt = document.createElement('option');
        opt.value = layer.layerid;
        opt.textContent = layer.name;
        if (layer.layerid === selectedLayerId) opt.selected = true;
        sel.appendChild(opt);
    });
}

/* Render / refresh the Layers tab list and refresh open layer dropdowns */
function renderLayersList() {
    const container = document.getElementById('layersListContainer');
    if (container) {
        container.innerHTML = '';

        const anyHidden = roomObj.layers.some(l => !l.visible);
        const anyLocked = roomObj.layers.some(l => l.locked);

        const headerRow = document.createElement('div');
        headerRow.className = 'layer-row layer-header-row';
        headerRow.dataset.layerid = '__header__';

        const globalVisBtn = document.createElement('button');
        globalVisBtn.className = 'layer-icon-btn' + (!anyHidden ? ' layer-btn-active' : '');
        globalVisBtn.title = anyHidden ? 'Show all layers' : 'Hide all layers';
        globalVisBtn.innerHTML = `<i class="icon ${anyHidden ? 'icon-hide-bold' : 'icon-show-bold'}"></i>`;
        globalVisBtn.onclick = () => toggleAllLayersVisible();

        const globalLockBtn = document.createElement('button');
        globalLockBtn.className = 'layer-icon-btn' + (anyLocked ? ' layer-btn-active layer-btn-locked' : '');
        globalLockBtn.title = anyLocked ? 'Unlock all layers' : 'Lock all layers';
        globalLockBtn.innerHTML = `<i class="icon ${anyLocked ? 'icon-secure-lock-bold' : 'icon-unsecure-unlocked-bold'}"></i>`;
        globalLockBtn.onclick = () => toggleAllLayersLocked();

        const headerLabel = document.createElement('span');
        headerLabel.className = 'layer-name layer-header-label';
        headerLabel.textContent = 'All Layers';

        /* Spacers align header hide/lock with per-row columns. */
        const headerSpacerSelect = document.createElement('span');
        headerSpacerSelect.className = 'layer-header-spacer';
        const headerSpacerDel = document.createElement('span');
        headerSpacerDel.className = 'layer-header-spacer';

        headerRow.appendChild(globalVisBtn);
        headerRow.appendChild(globalLockBtn);
        headerRow.appendChild(headerLabel);
        headerRow.appendChild(headerSpacerSelect);
        headerRow.appendChild(headerSpacerDel);
        container.appendChild(headerRow);

        roomObj.layers.forEach(layer => {
            const isReserved = (layer.layerid === '0' || layer.layerid === '1');

            const row = document.createElement('div');
            row.className = 'layer-row';
            row.dataset.layerid = layer.layerid;

            const visBtn = document.createElement('button');
            visBtn.className = 'layer-icon-btn' + (layer.visible ? ' layer-btn-active' : '');
            visBtn.title = layer.visible ? 'Hide layer' : 'Show layer';
            visBtn.innerHTML = `<i class="icon ${layer.visible ? 'icon-show-bold' : 'icon-hide-bold'}"></i>`;
            visBtn.onclick = () => toggleLayerVisible(layer.layerid);

            const lockBtn = document.createElement('button');
            lockBtn.className = 'layer-icon-btn' + (layer.locked ? ' layer-btn-active layer-btn-locked' : '');
            lockBtn.title = layer.locked ? 'Unlock layer' : 'Lock layer';
            lockBtn.innerHTML = `<i class="icon ${layer.locked ? 'icon-secure-lock-bold' : 'icon-unsecure-unlocked-bold'}"></i>`;
            lockBtn.onclick = () => toggleLayerLocked(layer.layerid);

            const nameSpan = document.createElement('span');
            nameSpan.className = 'layer-name' + (!layer.visible ? ' layer-name-hidden' : '');
            nameSpan.textContent = layer.name;
            if (isReserved) {
                nameSpan.title = 'Reserved layer (cannot be renamed)';
                nameSpan.classList.add('layer-name-reserved');
            } else {
                nameSpan.title = 'Click to rename';
                nameSpan.onclick = (e) => startInlineRename(e, layer.layerid, nameSpan);
            }

            /* Select all layer items; disabled when hidden, locked, or empty. */
            const layerItemCount = getLayerItemCount(layer.layerid);
            const canSelectLayerItems =
                layer.visible && !layer.locked && layerItemCount > 0;
            const selBtn = document.createElement('button');
            selBtn.className = 'layer-icon-btn layer-select-btn'
                + (canSelectLayerItems ? ' layer-btn-active' : '');
            if (!layer.visible) {
                selBtn.title = 'Layer is hidden — cannot select items';
            } else if (layer.locked) {
                selBtn.title = 'Layer is locked — cannot select items';
            } else if (layerItemCount === 0) {
                selBtn.title = 'Layer is empty — no items to select';
            } else {
                selBtn.title = `Select ${layerItemCount} item${layerItemCount === 1 ? '' : 's'} in this layer`;
            }
            selBtn.disabled = !canSelectLayerItems;
            selBtn.innerHTML = `<i class="icon icon-selection-bold"></i>`;
            selBtn.onclick = () => selectLayerItems(layer.layerid);

            const delBtn = document.createElement('button');
            delBtn.className = 'layer-icon-btn layer-delete-btn';
            delBtn.title = isReserved ? 'Reserved layer cannot be deleted' : 'Delete layer';
            delBtn.disabled = isReserved;
            delBtn.innerHTML = `<i class="icon icon-delete-bold"></i>`;
            delBtn.onclick = () => openDeleteLayerDialog(layer.layerid);

            row.appendChild(visBtn);
            row.appendChild(lockBtn);
            row.appendChild(nameSpan);
            row.appendChild(selBtn);
            row.appendChild(delBtn);
            container.appendChild(row);
        });
    } /* end if (container) */

    const singleSel = document.getElementById('drpItemLayer');
    if (singleSel) {
        const cur = singleSel.value;
        populateLayerDropdown('drpItemLayer', cur);
    }
    const multiSel = document.getElementById('drpItemLayer2');
    if (multiSel) {
        const cur2 = multiSel.value;
        populateLayerDropdown('drpItemLayer2', cur2, true);
    }

    populateAddItemLayerDropdown();

    /* Sync layer hide/lock badge on load/undo paths (toggle path already calls this). */
    updateModeStatusBadge();
}

/* Inline rename via single-click on a custom layer's name span (reserved layers are not editable) */
function startInlineRename(e, layerId, nameSpan) {
    e.stopPropagation();
    const currentName = nameSpan.textContent;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentName;
    input.className = 'layer-name-input';
    nameSpan.replaceWith(input);
    input.focus();
    input.select();

    function commit() {
        const newName = input.value.trim();
        if (newName && newName !== currentName) {
            const ok = renameLayer(layerId, newName);
            if (!ok) {
                input.replaceWith(nameSpan);
            }
        } else {
            input.replaceWith(nameSpan);
        }
    }

    input.onblur = commit;
    input.onkeydown = (ev) => {
        if (ev.key === 'Enter') { commit(); ev.preventDefault(); }
        if (ev.key === 'Escape') { input.replaceWith(nameSpan); ev.preventDefault(); }
    };
}
