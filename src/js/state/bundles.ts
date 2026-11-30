/* Group and Custom Item membership, selection and transforms. */

function getBundleValueField(id: string): HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null {
    const field = document.getElementById(id);
    return field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement
        ? field : null;
}

/* Returns the inner highlight child for composite items (Tag for text, .dim-rect for dimensionLine, .wallChairs-bg for wallChairs, .roomKitEqx-bg for EQX); null otherwise. */
function getCompositeHighlightRect(node: KonvaDrawNode | null | undefined) {
    if (!node?.data_deviceid || !node.findOne) return null;
    if (isTextItem(node.data_deviceid)) return node.findOne('Tag');
    if (isDimensionLine(node.data_deviceid)) return node.findOne('.dim-rect');
    if (isWallChairs(node.data_deviceid)) return node.findOne('.wallChairs-bg');
    if (isRoomKitEqx(node.data_deviceid)) return node.findOne('.roomKitEqx-bg');
    return null;
}

/* CustomItem rects whose members ALL belong to groupId ride along on Group drags/rotates; split-membership ones stay put. */
function getCustomItemRectsAllInGroup(groupId: string | null | undefined) {
    if (!groupId || typeof groupCustomItemRects === 'undefined' || !groupCustomItemRects) return [];
    const result: KonvaDrawNode[] = [];
    groupCustomItemRects.getChildren().forEach(rect => {
        const ciId = rect.data_customItemId;
        if (!ciId) return;
        const members = getCustomItemMemberNodes(ciId);
        if (members.length === 0) return;
        if (members.every(m => m.data_groupId === groupId)) result.push(rect);
    });
    return result;
}

/* Per-handler dragend/transformend intentionally skip canvasToJson(); the single call is in stage.on('mouseup touchend'). */

/* Snapshot sibling + Group rect positions. MUST be called from dragstart (by the first dragmove, target.x() has advanced). */
function beginGroupDragFollow(target: KonvaDrawNode | null | undefined) {
    if (!target || !target.data_groupId) return;
    if (tr.isDragging()) { _groupDragSnapshot = null; return; }
    const snapshot: GroupDragSnapshot = {
        groupId: target.data_groupId,
        target: target,
        startPos: { x: target.x(), y: target.y() },
        others: new Map(),
    };
    _groupDragSnapshot = snapshot;
    getGroupMemberNodes(target.data_groupId).forEach(member => {
        if (member === target) return;
        snapshot.others.set(member, { x: member.x(), y: member.y() });
    });
    if (groupGroupRects) {
        const rectNode = groupGroupRects.find(n => n.data_groupId === target.data_groupId)[0];
        if (rectNode && rectNode !== target) {
            snapshot.others.set(rectNode, { x: rectNode.x(), y: rectNode.y() });
        }
    }
    /* Pull in fully-contained CustomItem rects so they don't get left behind. */
    getCustomItemRectsAllInGroup(target.data_groupId).forEach(rect => {
        if (rect === target) return;
        if (snapshot.others.has(rect)) return;
        snapshot.others.set(rect, { x: rect.x(), y: rect.y() });
    });
}

/* Apply group drag-follow during a member-direct drag; no-op during Transformer drag (Konva moves nodes natively). */
function followGroupDragFromMember(target: KonvaDrawNode | null | undefined) {
    if (!target || !target.data_groupId) return;
    if (tr.isDragging()) { _groupDragSnapshot = null; return; }

    if (!_groupDragSnapshot || _groupDragSnapshot.target !== target) {
        beginGroupDragFollow(target);
        if (!_groupDragSnapshot) return; /* tr.isDragging guard kicked in */
    }

    const dx = target.x() - _groupDragSnapshot.startPos.x;
    const dy = target.y() - _groupDragSnapshot.startPos.y;
    if (dx === 0 && dy === 0) return;
    _groupDragSnapshot.others.forEach((startPos, node) => {
        node.x(startPos.x + dx);
        node.y(startPos.y + dy);
        /* Sync coverage; skip group/customItem rects (no coverage, not in allDeviceTypes). */
        if (node.data_deviceid !== 'group' && node.data_deviceid !== 'customItem') {
            updateShading(node);
        }
    });
    refreshGroupDetailsFromCanvas();
}

function endGroupDragFollow() {
    _groupDragSnapshot = null;
}

function beginCustomItemDragFollow(target: KonvaDrawNode | null | undefined) {
    if (!target || !target.data_customItemId) return;
    if (tr.isDragging()) { _customItemDragSnapshot = null; return; }
    const snapshot: CustomItemDragSnapshot = {
        customItemId: target.data_customItemId,
        target: target,
        startPos: { x: target.x(), y: target.y() },
        others: new Map(),
    };
    _customItemDragSnapshot = snapshot;
    getCustomItemMemberNodes(target.data_customItemId).forEach(member => {
        if (member === target) return;
        snapshot.others.set(member, { x: member.x(), y: member.y() });
    });
    if (groupCustomItemRects) {
        const rectNode = groupCustomItemRects.find(n => n.data_customItemId === target.data_customItemId)[0];
        if (rectNode && rectNode !== target) {
            snapshot.others.set(rectNode, { x: rectNode.x(), y: rectNode.y() });
        }
    }
}

/* Apply customItem drag-follow during a member-direct drag; skips items already moved by the Group follower. */
function followCustomItemDragFromMember(target: KonvaDrawNode | null | undefined) {
    if (!target || !target.data_customItemId) return;
    if (tr.isDragging()) { _customItemDragSnapshot = null; return; }

    if (!_customItemDragSnapshot || _customItemDragSnapshot.target !== target) {
        beginCustomItemDragFollow(target);
        if (!_customItemDragSnapshot) return;
    }

    const dx = target.x() - _customItemDragSnapshot.startPos.x;
    const dy = target.y() - _customItemDragSnapshot.startPos.y;
    if (dx === 0 && dy === 0) return;

    const dragGroupId = target.data_groupId || null;

    _customItemDragSnapshot.others.forEach((startPos, node) => {
        /* Skip siblings already moved by the Group follower (avoid double-shift). */
        if (dragGroupId && node.data_groupId === dragGroupId && node.data_deviceid !== 'customItem') {
            return;
        }
        node.x(startPos.x + dx);
        node.y(startPos.y + dy);
        if (node.data_deviceid !== 'customItem' && node.data_deviceid !== 'group') {
            updateShading(node);
        }
    });
    refreshCustomItemDetailsFromCanvas();
}

function endCustomItemDragFollow() {
    _customItemDragSnapshot = null;
}

function _driftCheckEnabled() {
    return !!(typeof window !== 'undefined' && window.VRC && window.VRC.debugDriftDetection);
}

/* Returns Set<Konva.Node> of bundle members for current drag/transform. */
function _collectBundleMemberSet(target?: KonvaDrawNode | null) {
    const set = new Set<KonvaDrawNode>();
    const addByGroupId = (gid: string | null | undefined) => {
        if (!gid || typeof getGroupMemberNodes !== 'function') return;
        getGroupMemberNodes(gid).forEach(n => set.add(n));
        if (typeof groupGroupRects !== 'undefined' && groupGroupRects) {
            const r = groupGroupRects.find(n => n.data_groupId === gid)[0];
            if (r) set.add(r);
        }
    };
    const addByCustomItemId = (cid: string | null | undefined) => {
        if (!cid || typeof getCustomItemMemberNodes !== 'function') return;
        getCustomItemMemberNodes(cid).forEach(n => set.add(n));
        if (typeof groupCustomItemRects !== 'undefined' && groupCustomItemRects) {
            const r = groupCustomItemRects.find(n => n.data_customItemId === cid)[0];
            if (r) set.add(r);
        }
    };
    if (target) {
        addByGroupId(target.data_groupId);
        addByCustomItemId(target.data_customItemId);
        set.add(target);
    }
    /* Only walk tr.nodes() if no target or target IS in tr.nodes(); otherwise stale tr.nodes() produces false drift positives. */
    const targetInTrNodes = target && typeof tr !== 'undefined' && tr && tr.nodes
        ? tr.nodes().includes(target)
        : false;
    if ((!target || targetInTrNodes) && typeof tr !== 'undefined' && tr && tr.nodes) {
        tr.nodes().forEach(n => {
            addByGroupId(n.data_groupId);
            addByCustomItemId(n.data_customItemId);
            if (n.data_deviceid === 'group') addByGroupId(n.data_groupId);
            if (n.data_deviceid === 'customItem') addByCustomItemId(n.data_customItemId);
        });
    }
    return set;
}

function beginDriftCheck(source: string, target?: KonvaDrawNode | null) {
    if (!_driftCheckEnabled()) { _driftCheckSnapshot = null; return; }
    /* Snapshot once on the FIRST dragstart only — Konva fires dragstart per-node, so later overwrites would capture post-shift positions. */
    if (_driftCheckSnapshot) return;
    const members = _collectBundleMemberSet(target);
    if (members.size < 2) { _driftCheckSnapshot = null; return; }
    const positions = new Map<KonvaDrawNode, BundleDriftPosition>();
    members.forEach(n => {
        positions.set(n, {
            x: n.x(),
            y: n.y(),
            rotation: n.rotation(),
            id: n.id ? n.id() : null,
            data_deviceid: n.data_deviceid || null,
            data_groupId: n.data_groupId || null,
            data_customItemId: n.data_customItemId || null,
        });
    });
    _driftCheckSnapshot = {
        source: source,
        target: target || null,
        targetId: (target && target.id) ? target.id() : null,
        startedAt: Date.now(),
        positions: positions,
        kind: (source && source.indexOf('transform') >= 0) ? 'rotation' : 'translation',
    };
}

function endDriftCheck(source: string) {
    if (!_driftCheckEnabled() || !_driftCheckSnapshot) {
        _driftCheckSnapshot = null;
        return;
    }
    const snap = _driftCheckSnapshot;
    _driftCheckSnapshot = null;

    const POS_TOL = 0.5;   /* px */
    const ROT_TOL = 0.01;  /* degrees */

    /* Normalize angle delta to [-180, 180) to absorb ±180 wrap mid-rotation. */
    const _norm180 = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

    const deltas: Array<Pick<BundleDriftPosition, 'id' | 'data_deviceid' | 'data_groupId' | 'data_customItemId'> & {
        startX: number;
        startY: number;
        startRot: number;
        endX: number;
        endY: number;
        endRot: number;
        dx: number;
        dy: number;
        dRot: number;
    }> = [];
    snap.positions.forEach((startPos, node) => {
        if (!node || typeof node.x !== 'function') return; /* destroyed mid-drag */
        deltas.push({
            id: startPos.id,
            data_deviceid: startPos.data_deviceid,
            data_groupId: startPos.data_groupId,
            data_customItemId: startPos.data_customItemId,
            startX: startPos.x, startY: startPos.y, startRot: startPos.rotation,
            endX: node.x(), endY: node.y(), endRot: node.rotation(),
            dx: node.x() - startPos.x,
            dy: node.y() - startPos.y,
            dRot: node.rotation() - startPos.rotation,
        });
    });

    if (deltas.length < 2) return;

    /* Pick dragged target's deltas as reference; fall back to first snapshot entry. */
    let referenceDelta: typeof deltas[number] | null = null;
    if (snap.targetId) {
        referenceDelta = deltas.find(d => d.id === snap.targetId) || null;
    }
    if (!referenceDelta) referenceDelta = deltas[0];

    const drifted = deltas.filter(d => {
        if (d === referenceDelta) return false;
        if (snap.kind === 'rotation') {
            /* Compare normalized angle delta to absorb ±180 wrap. */
            return Math.abs(_norm180(d.dRot - referenceDelta.dRot)) > ROT_TOL;
        }
        return (
            Math.abs(d.dx - referenceDelta.dx) > POS_TOL ||
            Math.abs(d.dy - referenceDelta.dy) > POS_TOL
        );
    });

    if (!drifted.length) return;

    const report = {
        source: source,
        beganAt: snap.source,
        kind: snap.kind,
        durationMs: Date.now() - snap.startedAt,
        targetId: snap.targetId,
        targetDeviceId: snap.target ? snap.target.data_deviceid : null,
        reference: {
            id: referenceDelta.id,
            data_deviceid: referenceDelta.data_deviceid,
            dx: referenceDelta.dx, dy: referenceDelta.dy, dRot: referenceDelta.dRot,
        },
        drifted: drifted.map(d => ({
            id: d.id,
            data_deviceid: d.data_deviceid,
            data_groupId: d.data_groupId,
            data_customItemId: d.data_customItemId,
            dx: d.dx, dy: d.dy, dRot: d.dRot,
            expectedDx: referenceDelta.dx,
            expectedDy: referenceDelta.dy,
            expectedDRot: referenceDelta.dRot,
            errorDx: d.dx - referenceDelta.dx,
            errorDy: d.dy - referenceDelta.dy,
            errorDRot: d.dRot - referenceDelta.dRot,
        })),
        allDeltas: deltas,
    };

    console.warn('[VRC drift detected]', report);
    if (typeof window !== 'undefined') {
        window.VRC = window.VRC || {};
        window.VRC._driftReports = window.VRC._driftReports || [];
        window.VRC._driftReports.push(report);
    }
}

/* ---- Group helper functions ---- */
function getGroupById(groupId: string | null | undefined) {
    if (!roomObj.groups) return null;
    return roomObj.groups.find(g => g.groupid === groupId) || null;
}

function ensureGroups(obj?: RoomObject) {
    const target = obj || roomObj;
    if (!target.groups) target.groups = [];
}

/* Bounding box in layerTransform-local coords (same getClientRect the Transformer uses). */
function getMemberBoundingRect(node: KonvaDrawNode) {
    return node.getClientRect({
        skipShadow: true,
        relativeTo: layerTransform,
    });
}

/* Return all Konva nodes (across all item groups) whose data_groupId matches groupId */
function getGroupMemberNodes(groupId: string) {
    const members: KonvaDrawNode[] = [];
    allNodeShapeGroups.forEach(kg => {
        kg.getChildren().forEach(node => {
            if (node.data_groupId === groupId) members.push(node);
        });
    });
    return members;
}

/* Image items join the canvas only once their image loads, so a Group with no stored size (one made in the WD) waits
 * for its members before measuring. Gives up waiting after about two seconds and measures what is there. */
function measureGroupBoundsWhenDrawn(groupId: string, memberCount: number, tries = 0) {
    if (getGroupMemberNodes(groupId).length >= memberCount || tries >= 40) {
        updateGroupBounds(groupId);
        return;
    }
    setTimeout(() => measureGroupBoundsWhenDrawn(groupId, memberCount, tries + 1), 50);
}

/* Recalculate the Group rect x/y/width/height from member positions; update both the Konva node and the roomObj.groups entry. */
function updateGroupBounds(groupId: string) {
    if (!groupGroupRects) return;
    const members = getGroupMemberNodes(groupId);
    if (!members.length) return;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    members.forEach(node => {
        const r = getMemberBoundingRect(node);
        if (r.x < minX) minX = r.x;
        if (r.y < minY) minY = r.y;
        if (r.x + r.width > maxX) maxX = r.x + r.width;
        if (r.y + r.height > maxY) maxY = r.y + r.height;
    });

    /* No padding — match the Transformer's tight blue box exactly. */
    const newX = minX;
    const newY = minY;
    const newW = maxX - minX;
    const newH = maxY - minY;

    /* Update Konva node */
    const groupRectNode = groupGroupRects.find(n => n.data_groupId === groupId)[0];
    if (groupRectNode) {
        groupRectNode.x(newX);
        groupRectNode.y(newY);
        groupRectNode.width(newW);
        groupRectNode.height(newH);
    }

    /* Update roomObj.groups entry (in unit space) */
    const g = getGroupById(groupId);
    if (g) {
        g.x = ((newX - pxOffset) / scale) + activeRoomX;
        g.y = ((newY - pyOffset) / scale) + activeRoomY;
        g.width = newW / scale;
        g.height = newH / scale;
        const zPositions = members
            .map(n => parseFloat(String(n.data_zPosition)) || 0)
            .filter(z => !isNaN(z));
        if (zPositions.length) g.data_zPosition = Math.min(...zPositions);
    }
}

/* Returns { rectNode, group, groupId } when tr.nodes() is exactly one Group bundle (rect + only its members); null otherwise. */
function getActiveGroupSelection(nodes?: KonvaDrawNode[]) {
    nodes = nodes || tr.nodes();
    if (!nodes || !nodes.length) return null;
    const groupRects = nodes.filter(n => n.data_deviceid === 'group');
    if (groupRects.length !== 1) return null;
    const rectNode = groupRects[0];
    const groupId = rectNode.data_groupId;
    if (!groupId) return null;
    /* Allow fellow-traveler CustomItem rects (members are in this group). */
    const allBelong = nodes.every(n =>
        n === rectNode ||
        n.data_deviceid === 'customItem' ||
        n.data_groupId === groupId
    );
    if (!allBelong) return null;
    const group = getGroupById(groupId);
    if (!group) return null;
    return { rectNode: rectNode, group: group, groupId: groupId };
}

/* Visual centre of a (possibly rotated) Konva.Rect in parent coords. */
function getRotatedRectCenter(rectNode: KonvaDrawNode) {
    const r = rectNode.rotation();
    const rad = Math.PI / 180 * r;
    const cosR = Math.cos(rad);
    const sinR = Math.sin(rad);
    const halfW = rectNode.width() / 2;
    const halfH = rectNode.height() / 2;
    return {
        x: rectNode.x() + halfW * cosR - halfH * sinR,
        y: rectNode.y() + halfW * sinR + halfH * cosR,
    };
}

/* Rigid-body rotation of a Konva node around parent-space (cx, cy). */
function rotateNodeAroundPoint(node: KonvaDrawNode, cx: number, cy: number, deltaR: number) {
    if (!deltaR) return;
    const newPos = rotatePointAroundOrigin(node.x(), node.y(), cx, cy, deltaR);
    node.x(newPos.x);
    node.y(newPos.y);
    node.rotation(node.rotation() + deltaR);
}

/* Live-refresh Group Details-panel X/Y/Rotation/W/L during drag/rotate. */
function refreshGroupDetailsFromCanvas() {
    const sel = getActiveGroupSelection();
    if (!sel) return;
    const r = sel.rectNode;
    const itemX = getBundleValueField('itemX');
    const itemY = getBundleValueField('itemY');
    const itemRot = getBundleValueField('itemRotation');
    const itemW = getBundleValueField('itemWidth');
    const itemL = getBundleValueField('itemLength');
    if (itemX) itemX.value = String(round(((r.x() - pxOffset) / scale) + activeRoomX));
    if (itemY) itemY.value = String(round(((r.y() - pyOffset) / scale) + activeRoomY));
    if (itemRot) itemRot.value = String(round(r.rotation(), -1));
    if (itemW) itemW.value = String(round(r.width() / scale));
    if (itemL) itemL.value = String(round(r.height() / scale));
}

/* Populate Details panel with Group fields. Width/Length are read-only; X/Y/Z/Rotation/Label/Layer editable via updateGroupItem(). */
function populateGroupDetails(rectNode: KonvaDrawNode) {
    const group = getGroupById(rectNode.data_groupId);
    if (!group) return;

    /* Hide everything that doesn't apply to a Group (non-group branch of updateFormatDetails re-shows itemNameDiv). */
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

    /* Show the divs we use */
    const showIds = [
        'labelFieldDiv', 'itemLayerDiv', 'itemWidthLengthDiv',
        'itemWidthDiv', 'itemLengthDiv', 'itemRotationDiv',
        'itemZpositionDiv',
    ];
    showIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = '';
    });

    document.getElementById('itemLabeldiv')!.textContent = 'Group Name:';
    getBundleValueField('labelField')!.value = group.name || '';

    /* X/Y track the rect's top-left, same convention as tables/walls. */
    getBundleValueField('itemX')!.value = String(round(((rectNode.x() - pxOffset) / scale) + activeRoomX));
    getBundleValueField('itemY')!.value = String(round(((rectNode.y() - pyOffset) / scale) + activeRoomY));
    getBundleValueField('itemZposition')!.value = String(group.data_zPosition ?? 0);

    /* Width/Length are display-only — set by updateGroupBounds() / Transformer. */
    getBundleValueField('itemWidth')!.value = String(round(rectNode.width() / scale));
    getBundleValueField('itemLength')!.value = String(round(rectNode.height() / scale));
    getBundleValueField('itemWidth')!.disabled = true;
    getBundleValueField('itemLength')!.disabled = true;

    getBundleValueField('itemRotation')!.value = String(round(rectNode.rotation(), -1));

    document.getElementById('itemId')!.innerText = String(group.groupid);
    document.getElementById('itemType')!.innerText = 'Group';
    document.getElementById('itemGroup')!.innerText = '';

    populateLayerDropdown('drpItemLayer', group.data_layerId || '0');
}

/* Apply a Group-level Details edit: X/Y/Z translate members + rect; rotation around the rect centre; label/layer cascade to members. */
/* Bundle (Group/CustomItem) Z delta applied to one member node + its roomObj entry.
 * A Ceiling Pole member needs no special case: its stored z moves like any member and
 * its height re-derives from the ceiling, so the top stays pinned automatically. */
function applyBundleDeltaZToMember(m: KonvaDrawNode, deltaZ: number) {
    const existingZ = Number(m.data_zPosition) || 0;
    m.data_zPosition = existingZ + deltaZ;
    /* Mirror to roomObj.items directly — canvasToJson() only writes data_zPosition already in the node. */
    if (roomObj && Array.isArray(roomObj.items)) {
        const entry = roomObj.items.find(it => it.id === m.id());
        if (entry) entry.data_zPosition = m.data_zPosition;
    }
}

function updateGroupItem(group: BundleEntityRecord | null | undefined) {
    if (!group?.groupid || !groupGroupRects) return;
    const rectNode = groupGroupRects.find(n => n.data_groupId === group.groupid)[0];
    if (!rectNode) return;

    const newName = (DOMPurify.sanitize(getBundleValueField('labelField')!.value) || '').trim() || group.name;
    const newX = Number(getBundleValueField('itemX')!.value) || 0;
    const newY = Number(getBundleValueField('itemY')!.value) || 0;
    /* Z field: empty / null / non-numeric all collapse to 0 (matches the missing-data_zPosition rule applied to members below). */
    const newZ = Number(getBundleValueField('itemZposition')!.value) || 0;
    const newRot = normalizeDegree(Number(getBundleValueField('itemRotation')!.value) || 0);
    const newLayerId = getBundleValueField('drpItemLayer')?.value || '0';

    /* Compute deltas in the same units the form uses */
    const currentX_user = ((rectNode.x() - pxOffset) / scale) + activeRoomX;
    const currentY_user = ((rectNode.y() - pyOffset) / scale) + activeRoomY;
    /* group.data_zPosition is the group's current baseline (lowest member z, kept in sync by every updateGroupItem call). Missing / NaN -> 0. */
    const currentZ = Number(group.data_zPosition) || 0;
    const currentRot = rectNode.rotation();

    const deltaX_px = (newX - currentX_user) * scale;
    const deltaY_px = (newY - currentY_user) * scale;
    const deltaZ = newZ - currentZ;
    const deltaR = newRot - currentRot;

    const members = getGroupMemberNodes(group.groupid);
    /* CustomItem rects fully contained in this Group ride along on translate / rotate (same rule as the drag-follow; see beginGroupDragFollow). */
    const customItemRects = getCustomItemRectsAllInGroup(group.groupid);

    /* 1) Translate first so the rotation pivot is the visual centre at the new location. */
    if (deltaX_px !== 0 || deltaY_px !== 0) {
        members.forEach(m => { m.x(m.x() + deltaX_px); m.y(m.y() + deltaY_px); });
        rectNode.x(rectNode.x() + deltaX_px);
        rectNode.y(rectNode.y() + deltaY_px);
        customItemRects.forEach(r => { r.x(r.x() + deltaX_px); r.y(r.y() + deltaY_px); });
    }

    /* 2) Rigid rotation around the (post-translation) rect centre. */
    if (deltaR !== 0) {
        const centre = getRotatedRectCenter(rectNode);
        members.forEach(m => rotateNodeAroundPoint(m, centre.x, centre.y, deltaR));
        rotateNodeAroundPoint(rectNode, centre.x, centre.y, deltaR);
        customItemRects.forEach(r => rotateNodeAroundPoint(r, centre.x, centre.y, deltaR));
    }

    /* 3) Z elevation: deltaZ adds to every member's data_zPosition (missing/NaN treated as 0); group holds the new baseline. Ceiling Poles instead shrink/grow their height so the top stays at the ceiling. */
    if (deltaZ !== 0) {
        members.forEach(m => applyBundleDeltaZToMember(m, deltaZ));
    }
    group.data_zPosition = newZ;
    rectNode.data_zPosition = newZ;

    /* 4) Group name */
    group.name = newName;
    rectNode.data_labelField = newName;

    /* 5) Layer cascade — share-a-layer invariant matches createGroup(). */
    if (newLayerId !== (group.data_layerId || '0')) {
        group.data_layerId = newLayerId;
        rectNode.data_layerId = newLayerId;
        applyLayerStateToNode(rectNode, newLayerId);
        members.forEach(m => {
            m.data_layerId = newLayerId;
            applyLayerStateToNode(m, newLayerId);
        });
        renderLayersList();
    }

    /* 6) Re-align FOV / audio / display-distance / labels for moved members. */
    members.forEach(m => updateShading(m));

    canvasToJson();

    /* Match the existing single-item updateItem button-debounce. */
    const btn = document.getElementById("btnUpdateItemId");
    if (btn instanceof HTMLInputElement || btn instanceof HTMLButtonElement) {
        btn.disabled = true;
        setTimeout(() => { btn.disabled = false; }, 700);
    }
}

/* ---- Group creation / destruction ---- */

/* Dissolve a group. keepItems=true → leave member nodes on canvas (Ungroup).
 * keepItems=false → destroy member nodes too (Delete path). */
function ungroupItems(groupId: string | null | undefined, keepItems: boolean) {
    if (!groupId) return;
    ensureGroups();

    const members = getGroupMemberNodes(groupId);

    members.forEach(node => {
        node.data_groupId = null;
        if (keepItems) {
            /* Members already had listening:true; nothing to restore.
             * Just clear the group attribute from the roomObj.items entry. */
            const entry = roomObj.items.find(i => i.id === node.id());
            if (entry) delete entry.data_groupId;
        } else {
            /* Hard-delete: destroy member and its coverage nodes */
            ['audio~', 'speaker~', 'fov~', 'dispDist~'].forEach(prefix => {
                const cov = stage.find('#' + prefix + node.id())[0];
                if (cov) cov.destroy();
            });
            stage.find('#label~' + node.id()).forEach(l => l.destroy());
            canvasNodesMap.delete(node.id());
            node.destroy();
        }
    });

    /* Remove the Konva group rect */
    if (groupGroupRects) {
        const rectNode = groupGroupRects.find(n => n.data_groupId === groupId)[0];
        if (rectNode) rectNode.destroy();
    }

    /* Remove from roomObj.groups */
    roomObj.groups = (roomObj.groups ?? []).filter(g => g.groupid !== groupId);

    if (!keepItems) {
        /* Clean up roomObj.items entries for hard-deleted members */
        roomObj.items = roomObj.items.filter(i => i.data_groupId !== groupId);
    }

    /* No batchDraw() — Konva v8+ auto-redraws after node.destroy() / .remove() above. */
}

/* Group the current tr.nodes() selection (or the nodes passed in). */
function createGroup(nodesToGroup?: KonvaDrawNode[]) {
    ensureGroups();

    const candidates = nodesToGroup || tr.nodes();
    /* Only group actual items — skip Group rects ('group') and CustomItem rects ('customItem'); a CustomItem's members are added individually and the rect stays its own bundle. Excluding the CustomItem rect prevents it being mis-tagged as a Group member and dropped on copy. */
    const itemNodes = candidates.filter(n =>
        n.data_deviceid && n.data_deviceid !== 'group' && n.data_deviceid !== 'customItem' && n.isVisible()
    );

    if (itemNodes.length < 2) {
        alertDialog('Cannot Group', 'Select at least two items to create a group.');
        return;
    }

    /* Collect unique group IDs already on the selection — dissolve them first */
    const existingGroupIds = new Set(
        itemNodes.filter(n => n.data_groupId).map(n => n.data_groupId)
    );
    existingGroupIds.forEach(id => ungroupItems(id, true));

    /* Re-collect after dissolve (data_groupId is now null on all) */
    const finalNodes = itemNodes; /* same Konva node references, groupId cleared */

    /* Layer resolution */
    const layerIds = [...new Set(finalNodes.map(n => n.data_layerId || '0'))];
    let targetLayerId: string;
    if (layerIds.length === 1) {
        targetLayerId = layerIds[0];
    } else {
        const drp = getBundleValueField('drpAddItemLayer');
        targetLayerId = (drp && drp.value) ? drp.value : '0';
        /* Move all members to the target layer */
        finalNodes.forEach(n => updateItemLayer(n.id(), targetLayerId));
    }

    /* Bounding box in layerTransform-local px via the same getClientRect the Transformer uses, so the Group rect hugs the items with no gap. */
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    finalNodes.forEach(node => {
        const r = getMemberBoundingRect(node);
        if (r.x < minX) minX = r.x;
        if (r.y < minY) minY = r.y;
        if (r.x + r.width > maxX) maxX = r.x + r.width;
        if (r.y + r.height > maxY) maxY = r.y + r.height;
    });

    const pixelX = minX;
    const pixelY = minY;
    const pixelW = maxX - minX;
    const pixelH = maxY - minY;

    const lowestZ = Math.min(...finalNodes.map(n => parseFloat(String(n.data_zPosition)) || 0));

    const newGroup = {
        groupid: crypto.randomUUID(),
        // name: 'Group ' + (roomObj.groups.length + 1),
        name: '',
        data_layerId: targetLayerId,
        x: ((pixelX - pxOffset) / scale) + activeRoomX,
        y: ((pixelY - pyOffset) / scale) + activeRoomY,
        width: pixelW / scale,
        height: pixelH / scale,
        rotation: 0,
        data_zPosition: lowestZ,
        groupMembers: finalNodes.map(n => n.id()),
    };

    (roomObj.groups ??= []).push(newGroup);

    /* Tag member Konva nodes */
    finalNodes.forEach(node => {
        node.data_groupId = newGroup.groupid;
        /* Tag roomObj.items entry */
        const entry = roomObj.items.find(i => i.id === node.id());
        if (entry) entry.data_groupId = newGroup.groupid;
    });

    const groupRectNode = insertGroupRect(newGroup);

    /* Select the group rect + all members so Konva's Transformer can
     * move/rotate them as one bundle when the user grabs any of them. */
    if (groupRectNode) {
        tr.nodes([groupRectNode, ...finalNodes]);
    } else {
        tr.nodes(finalNodes);
    }
    /* Re-pull any CustomItem rects whose members just joined the new Group, so a following Ctrl+C copies them too. Also re-clamps the Transformer anchors. */
    expandSelectionForGroups();
    tr.enabledAnchors([]);
    tr.resizeEnabled(false);
    enableCopyDelBtn();
    canvasToJson();
    console.info('Group created:', newGroup.groupid, 'with', finalNodes.length, 'members');
}

/* Ungroup all groups referenced in the current tr.nodes() selection */
function ungroupSelectedItems() {
    const groupIds = new Set<string | null | undefined>();
    tr.nodes().forEach(n => {
        if (n.data_deviceid === 'group') groupIds.add(n.data_groupId);
        else if (n.data_groupId) groupIds.add(n.data_groupId);
    });
    if (!groupIds.size) return;
    tr.nodes([]);
    groupIds.forEach(id => ungroupItems(id, true));
    canvasToJson();
}

/* CustomItem creation/destruction. Mirrors createGroup/ungroupItems with data_customItemId / roomObj.customItems / groupCustomItemRects. */
function ungroupCustomItem(customItemId: string | null | undefined, keepItems: boolean) {
    if (!customItemId) return;
    ensureCustomItems();

    const members = getCustomItemMemberNodes(customItemId);

    members.forEach(node => {
        node.data_customItemId = null;
        if (keepItems) {
            const entry = roomObj.items.find(i => i.id === node.id());
            if (entry) delete entry.data_customItemId;
        } else {
            ['audio~', 'speaker~', 'fov~', 'dispDist~'].forEach(prefix => {
                const cov = stage.find('#' + prefix + node.id())[0];
                if (cov) cov.destroy();
            });
            stage.find('#label~' + node.id()).forEach(l => l.destroy());
            canvasNodesMap.delete(node.id());
            node.destroy();
        }
    });

    if (groupCustomItemRects) {
        const rectNode = groupCustomItemRects.find(n => n.data_customItemId === customItemId)[0];
        if (rectNode) rectNode.destroy();
    }

    roomObj.customItems = (roomObj.customItems ?? []).filter(c => c.customitemid !== customItemId);

    if (!keepItems) {
        roomObj.items = roomObj.items.filter(i => i.data_customItemId !== customItemId);
    }

    /* No batchDraw() — Konva v8+ auto-redraws after node.destroy() / .remove() above. */
}

/* Create a CustomItem from tr.nodes() (or supplied nodes). Dissolves any existing CustomItem memberships and every Group touched by the selection (CustomItem can't contain Groups; co-tenants lose membership too — see CLAUDE.md). `name` optional for programmatic callers. */
function createCustomItem(nodesToGroup?: KonvaDrawNode[] | null, name?: string, author?: string, description?: string) {
    ensureCustomItems();

    const candidates = nodesToGroup || tr.nodes();
    const itemNodes = candidates.filter(n =>
        n.data_deviceid && n.data_deviceid !== 'group' && n.data_deviceid !== 'customItem' && n.isVisible()
    );

    /* Selection floor: 2+ real items, with a single-item exception for a lone pathShape (user-authored geometry worth saving as a standalone template). deleteTrNodes still dissolves any CustomItem that drops below 2 members. */
    const isSinglePathShape =
        itemNodes.length === 1 && itemNodes[0].data_deviceid === 'pathShape';
    if (itemNodes.length < 2 && !isSinglePathShape) {
        alertDialog('Cannot Create Custom Item',
            'Select at least two items, or a single Custom Path Shape, to create a Custom Item.');
        return;
    }

    /* Dissolve existing customItem memberships so each item ends with exactly the new data_customItemId. */
    const existingCustomItemIds = new Set(
        itemNodes.filter(n => n.data_customItemId).map(n => n.data_customItemId)
    );
    existingCustomItemIds.forEach(id => ungroupCustomItem(id, true));

    /* Strip all Group memberships touched by the selection: dissolve each distinct data_groupId via ungroupItems(id, true). Side effect: Group co-tenants outside the selection also become loose items — the documented trade-off of an atomic dissolve. */
    const groupIdsToDissolve = new Set(
        itemNodes.filter(n => n.data_groupId).map(n => n.data_groupId)
    );
    groupIdsToDissolve.forEach(id => ungroupItems(id, true));

    const finalNodes = itemNodes;

    /* Layer resolution (as createGroup): all members share one layer, falling back to the "Add Items to:" dropdown if the selection spans layers. */
    const layerIds = [...new Set(finalNodes.map(n => n.data_layerId || '0'))];
    let targetLayerId: string;
    if (layerIds.length === 1) {
        targetLayerId = layerIds[0];
    } else {
        const drp = getBundleValueField('drpAddItemLayer');
        targetLayerId = (drp && drp.value) ? drp.value : '0';
        finalNodes.forEach(n => updateItemLayer(n.id(), targetLayerId));
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    finalNodes.forEach(node => {
        const r = getMemberBoundingRect(node);
        if (r.x < minX) minX = r.x;
        if (r.y < minY) minY = r.y;
        if (r.x + r.width > maxX) maxX = r.x + r.width;
        if (r.y + r.height > maxY) maxY = r.y + r.height;
    });

    const pixelX = minX;
    const pixelY = minY;
    const pixelW = maxX - minX;
    const pixelH = maxY - minY;

    const lowestZ = Math.min(...finalNodes.map(n => parseFloat(String(n.data_zPosition)) || 0));

    const newCustomItem = {
        customitemid: crypto.randomUUID(),
        /* Template/"family" id, stable across copies/pastes/exports and the primary key for the IDB library. (customitemid is per-instance and changes on paste; customItemBaseId persists.) */
        customItemBaseId: crypto.randomUUID(),
        /* Name from the dialog; '' for unnamed programmatic/import callers. */
        name: (name == null) ? '' : String(name),
        /* Optional free-form metadata from the create dialog; version defaults to '1'. */
        author: (author == null) ? '' : String(author),
        description: (description == null) ? '' : String(description),
        version: '1',
        data_layerId: targetLayerId,
        x: ((pixelX - pxOffset) / scale) + activeRoomX,
        y: ((pixelY - pyOffset) / scale) + activeRoomY,
        width: pixelW / scale,
        height: pixelH / scale,
        rotation: 0,
        data_zPosition: lowestZ,
        customItemMembers: finalNodes.map(n => n.id()),
    };

    (roomObj.customItems ??= []).push(newCustomItem);

    finalNodes.forEach(node => {
        node.data_customItemId = newCustomItem.customitemid;
        const entry = roomObj.items.find(i => i.id === node.id());
        if (entry) entry.data_customItemId = newCustomItem.customitemid;
    });

    const customItemRectNode = insertCustomItemRect(newCustomItem);

    /* Select customItem rect + members so the Transformer carries the bundle as one unit (expandSelectionForGroups also pulls in any containing Group rect). */
    if (customItemRectNode) {
        tr.nodes([customItemRectNode, ...finalNodes]);
    } else {
        tr.nodes(finalNodes);
    }
    expandSelectionForGroups();
    tr.enabledAnchors([]);
    tr.resizeEnabled(false);
    enableCopyDelBtn();
    canvasToJson();
    console.info('CustomItem created:', newCustomItem.customitemid, 'with', finalNodes.length, 'members');

    /* Fire-and-forget save to the IDB Custom Item Library (only affects future Quick Add / menu state). Toast only on success so a silent IDB failure isn't misrepresented. */
    persistCustomItemToLibrary(newCustomItem).then(function (savedBaseId) {
        if (savedBaseId) {
            showToast('Custom Item saved to library');
        }
    });
}

/* Ungroup all customItems referenced in the current tr.nodes() selection */
function ungroupSelectedCustomItems() {
    const customItemIds = new Set<string | null | undefined>();
    tr.nodes().forEach(n => {
        if (n.data_deviceid === 'customItem') customItemIds.add(n.data_customItemId);
        else if (n.data_customItemId) customItemIds.add(n.data_customItemId);
    });
    if (!customItemIds.size) return;
    tr.nodes([]);
    customItemIds.forEach(id => ungroupCustomItem(id, true));
    canvasToJson();
}

/* ---- Group rect visual ---- Creates/recreates the bounding-box rect for a VRC Group in groupGroupRects (behind all items). groupObj: an entry from roomObj.groups. */
function insertGroupRect(groupObj: BundleEntityRecord) {
    if (!groupObj || !groupObj.groupid) return;

    /* Remove any stale rect for this group first */
    const existing = groupGroupRects.find(n => n.data_groupId === groupObj.groupid)[0];
    if (existing) existing.destroy();

    const pixelX = scale * Number(groupObj.x) + pxOffset - activeRoomX * scale;
    const pixelY = scale * Number(groupObj.y) + pyOffset - activeRoomY * scale;
    const pixelW = scale * Number(groupObj.width || 1);
    const pixelH = scale * Number(groupObj.height || 1);

    /* listening:false — passive anchor; selection starts by clicking a member, then expandSelectionForGroups() adds this rect to tr.nodes(). draggable:true so the Transformer can carry it. opacity:0 by default; updateTrNodesShading() raises it to 0.2 when selected (colours baked in so the highlight just toggles opacity). */
    const groupRect = new Konva.Rect({
        x: pixelX,
        y: pixelY,
        width: pixelW,
        height: pixelH,
        rotation: groupObj.rotation || 0,
        fill: '#8FD9FB',
        stroke: 'blue',
        strokeWidth: 1,
        dash: [6, 4],
        opacity: 0,
        name: 'Group Item',
        id: groupObj.groupid,
        draggable: true,
        listening: false,
    });

    groupRect.data_deviceid = 'group';
    groupRect.data_groupId = groupObj.groupid;
    groupRect.data_zPosition = groupObj.data_zPosition || 0;
    groupRect.data_layerId = groupObj.data_layerId || '0';
    groupRect.data_labelField = groupObj.name || 'Group Item';

    groupGroupRects.add(groupRect);
    /* No batchDraw() — Konva v8+ auto-redraws after .add() (Konva.autoDrawEnabled === true). */
    return groupRect;
}

/* ---- CustomItem rect visual ---- Mirrors insertGroupRect(); differs only in style (green) and parent group (groupCustomItemRects). */
function insertCustomItemRect(customItemObj: BundleEntityRecord) {
    if (!customItemObj || !customItemObj.customitemid) return;

    const existing = groupCustomItemRects.find(n => n.data_customItemId === customItemObj.customitemid)[0];
    if (existing) existing.destroy();

    const pixelX = scale * Number(customItemObj.x) + pxOffset - activeRoomX * scale;
    const pixelY = scale * Number(customItemObj.y) + pyOffset - activeRoomY * scale;
    const pixelW = scale * Number(customItemObj.width || 1);
    const pixelH = scale * Number(customItemObj.height || 1);

    const customItemRect = new Konva.Rect({
        x: pixelX,
        y: pixelY,
        width: pixelW,
        height: pixelH,
        rotation: customItemObj.rotation || 0,
        fill: '#B6EAB0',
        stroke: 'green',
        strokeWidth: 1,
        dash: [4, 4],
        opacity: 0,
        name: 'Custom Item',
        id: customItemObj.customitemid,
        draggable: true,
        listening: false,
    });

    customItemRect.data_deviceid = 'customItem';
    customItemRect.data_customItemId = customItemObj.customitemid;
    customItemRect.data_zPosition = customItemObj.data_zPosition || 0;
    customItemRect.data_layerId = customItemObj.data_layerId || '0';
    customItemRect.data_labelField = customItemObj.name || 'Custom Item';

    groupCustomItemRects.add(customItemRect);
    /* No batchDraw() — Konva v8+ auto-redraws after .add() (Konva.autoDrawEnabled === true). */
    return customItemRect;
}
