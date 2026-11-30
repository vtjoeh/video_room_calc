type WorkspaceDesignerExportItem = PlacedItemRecord & {
    data_deviceid: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    rotation?: number;
    data_zPosition?: number;
};

interface WorkspaceDesignerRoomPartExportItem extends WorkspaceDesignerExportItem {
    x: number;
    y: number;
    width: number;
    height: number;
    data_roomSurfaces?: Partial<CanvasSyncRoomState['roomSurfaces']>;
    data_workspace?: Partial<CanvasRoomWorkspaceState>;
}

interface WorkspaceDesignerChildPart extends Record<string, unknown> {
    data_deviceid: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    rotation?: number;
    data_zPosition?: number;
}

interface WorkspaceDesignerExportChildContext {
    deviceTypes: Record<string, CatalogDefinition>;
    roomLayers?: VrcLayerRecord[];
    customObjects: Record<string, unknown>[];
    defaultRoomSurfaces: CanvasSyncRoomState['roomSurfaces'];
    roomHeight?: number;
    defaultWallHeight: number;
    round(value: number): number;
    findNewTransformationCoordinate(shape: GeometryPoint & { rotation: number }, offsetX: number, offsetY: number): GeometryPoint;
    computeSegments(run: number, windows: unknown): CustomWindowWallSegment[];
    pushWall(item: WorkspaceDesignerExportItem): void;
    pushDisplay(item: WorkspaceDesignerExportItem): void;
}

(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function pushRoomPartDefaultWalls(part: WorkspaceDesignerRoomPartExportItem, context: WorkspaceDesignerExportChildContext) {
        const surfaces = part.data_roomSurfaces || context.defaultRoomSurfaces; /* ensureRoomPartWallDefaults safety net */
        if (part.data_workspace && part.data_workspace.removeDefaultWalls) return;
        if (!(part.width > 0) || !(part.height > 0)) return;

        const t = 0.10;
        const wallHeight = context.roomHeight || context.defaultWallHeight;
        const typeToDevice: Record<string, string> = { regular: 'wallStd', glass: 'wallGlass', window: 'wallWindow' };
        const rot = part.rotation || 0;

        /* Top/bottom walls ride as -90-degree-rotated VERTICAL walls (width=thickness, height=run); a width/height-swapped rect would put the run in WD length and collapse glass walls. */
        const localRects = {
            videowall: { x: -t, y: 0, width: t, height: part.width + 2 * t, wallRot: -90 },
            backwall: { x: -t, y: part.height + t, width: t, height: part.width + 2 * t, wallRot: -90 },
            leftwall: { x: -t, y: 0, width: t, height: part.height, wallRot: 0 },
            rightwall: { x: part.width, y: 0, width: t, height: part.height, wallRot: 0 },
        };

        (Object.keys(localRects) as Array<keyof typeof localRects>).forEach(wallName => {
            const surface = surfaces[wallName] || {};
            const geom = localRects[wallName];
            const worldUL = context.findNewTransformationCoordinate({ x: part.x, y: part.y, rotation: rot }, -geom.x, -geom.y);

            const wall: WorkspaceDesignerExportItem = {
                id: 'secondary-roomPartWall-' + wallName + '-' + part.id,
                data_deviceid: (surface.type && typeToDevice[surface.type]) || 'wallStd',
                x: worldUL.x,
                y: worldUL.y,
                width: geom.width,
                height: geom.height,
                rotation: rot + geom.wallRot,
                data_zPosition: 0,
                data_vHeight: wallHeight,
            };

            if ('acousticTreatment' in surface) {
                wall.data_labelField = JSON.stringify({ acousticTreatment: surface.acousticTreatment });
            }

            if (part.data_layerId) {
                wall.data_layerId = part.data_layerId;
            }

            context.pushWall(wall);
        });
    }

    /* Parent Item record and derived child builders. */
    function buildParentItemExportRecord(item: WorkspaceDesignerExportItem, context: WorkspaceDesignerExportChildContext) {
        const rec: Record<string, unknown> = {
            itemId: item.id,
            data_deviceid: item.data_deviceid,
            name: item.name || (context.deviceTypes[item.data_deviceid] && context.deviceTypes[item.data_deviceid].name) || '',
            version: '1',
            x: context.round(item.x || 0),
            y: context.round(item.y || 0),
            width: context.round(item.width || 0),
            height: context.round(item.height || 0),
            rotation: item.rotation || 0,
            data_zPosition: context.round(item.data_zPosition || 0),
        };
        ['data_tilt', 'data_slant', 'data_vHeight', 'data_fill', 'data_opacity',
            'data_color', 'data_role', 'data_mount', 'data_hiddenInDesigner',
            'data_labelField'].forEach(k => {
                if (item[k] !== undefined && item[k] !== null && item[k] !== '') rec[k] = item[k];
            });
        const layerId = item.data_layerId;
        if (layerId && layerId !== '0' && context.roomLayers) {
            const layer = context.roomLayers.find(l => l.layerid === layerId);
            if (layer && layer.name) rec.layerName = layer.name;
        }
        if (item.data_groupId) rec.group = item.data_groupId;
        if (item.data_customItemId) rec.customItem = item.data_customItemId;
        return rec;
    }

    function pushParentItemChildren(parent: WorkspaceDesignerExportItem, wsKey: WorkspaceDesignerKeyDefinition & { childItemParts: WorkspaceDesignerChildPart[] }, context: WorkspaceDesignerExportChildContext) {
        /* UL-vs-center anchor keys off the device CLASS (parentGroup), never off instance width/height (reload backfills them and would flip the anchor). See CLAUDE.md "Parent anchor heuristic". */
        const dev: CatalogDefinition | undefined = context.deviceTypes?.[parent.data_deviceid];
        const pg = dev?.parentGroup;
        const parentIsUL = (pg === 'tables' || pg === 'stageFloors'
            || pg === 'boxes' || pg === 'rooms');
        const hasW = (parent.width != null && String(parent.width) !== '');
        const hasH = (parent.height != null && String(parent.height) !== '');
        const parentEffW = hasW ? Number(parent.width) : ((dev?.width || 0) / 1000);
        const parentEffH = hasH ? Number(parent.height) : ((dev?.depth || 0) / 1000);
        /* Pivot + anchor-offset model: the anchor offset is part of the LOCAL vector and must rotate with it, or rotated parents misplace every child. See CLAUDE.md "Parent anchor heuristic". */
        const pivotX = Number(parent.x) || 0;
        const pivotY = Number(parent.y) || 0;
        const anchorOffX = parentIsUL ? 0 : -parentEffW / 2;
        const anchorOffY = parentIsUL ? 0 : -parentEffH / 2;

        wsKey.childItemParts.forEach((part, idx) => {
            /* Rotate the FULL local vector (anchor offset + part offset)
             * around the parent pivot, then translate to the pivot. With
             * rotation=0 this collapses to (pivot + anchorOff + part). */
            const rad = (parent.rotation || 0) * Math.PI / 180;
            const cos = Math.cos(rad), sin = Math.sin(rad);
            const localX = (part.x || 0) + anchorOffX;
            const localY = (part.y || 0) + anchorOffY;
            const worldX = pivotX + localX * cos - localY * sin;
            const worldY = pivotY + localX * sin + localY * cos;

            const synth: WorkspaceDesignerExportItem = {
                /* Deterministic child id <parentDeviceId>~<parentUuid>~<index> keeps re-exports diff-stable. */
                id: `${parent.data_deviceid}~${parent.id}~${idx}`,
                data_deviceid: part.data_deviceid,
                x: worldX,
                y: worldY,
                width: part.width || 0,
                height: part.height || 0,
                rotation: (parent.rotation || 0) + (part.rotation || 0),
                data_zPosition: (parent.data_zPosition || 0) + (part.data_zPosition || 0),
                data_vHeight: part.data_vHeight,
                data_tilt: part.data_tilt,
                data_slant: part.data_slant,
            };
            ['data_fill', 'data_opacity', 'data_radius2', 'data_labelField',
                'data_diagonalInches', 'data_role', 'data_color', 'data_mount'].forEach(k => {
                    if (part[k] !== undefined) synth[k] = part[k];
                });
            /* Inherit parent's layer / bundle membership / hidden flag so
             * a hidden parent's children stay hidden, a grouped parent's
             * children carry the group ref into WD JSON, etc. */
            synth.data_layerId = parent.data_layerId;
            synth.data_groupId = parent.data_groupId;
            synth.data_customItemId = parent.data_customItemId;
            synth.data_hiddenInDesigner = parent.data_hiddenInDesigner;

            /* Dispatch through the EXISTING push helpers so cylinder /
             * sphere / cone / box / wall coordinate math, color/opacity
             * round-trip, and rotation conversions are reused untouched.
             * Extend this list as new child primitive types are added. */
            const lenBefore = context.customObjects.length;
            const childDev: CatalogDefinition | undefined = context.deviceTypes?.[synth.data_deviceid];
            const supported = ['sphere', 'cylinder', 'cylinderPole', 'cone', 'box', 'wallStd', 'wallGlass',
                'wallWindow', 'columnRect', 'floor', 'carpet', 'stageFloor'];
            if (childDev?.parentGroup === 'displays') {
                /* Display-class children (screen/projector) size themselves
                 * from data_diagonalInches in context.pushDisplay, which
                 * ignores width/height. Default the diagonal to the device
                 * definition when the template omitted it, and give a sane
                 * single-screen role so WD renders one panel. */
                if (synth.data_diagonalInches == null) {
                    synth.data_diagonalInches = childDev.diagonalInches;
                }
                if (synth.role == null && synth.data_role == null) {
                    synth.role = 'firstScreen';
                }
                context.pushDisplay(synth);
            } else if (supported.indexOf(synth.data_deviceid) >= 0) {
                context.pushWall(synth);
            } else {
                console.warn('[VRC] parentItem child type not yet routed:', synth.data_deviceid);
                return;
            }
            /* Parent back-refs tagged outside the push helpers (keeps them parentItem-agnostic); vrc-prefixed to avoid future WD attribute collisions. */
            const pushed = context.customObjects[lenBefore];
            if (pushed) {
                pushed.vrcParent = parent.id;
                pushed.vrcParentDeviceId = parent.data_deviceid;
            }
        });
    }

    /* ceilingGrid → one thin box per grid line. The parent record
     * round-trips verbatim via data.vrc.ceilingGrids[]; these boxes are
     * the WD-visible representation and are DROPPED on import (every
     * customObjects[] entry whose id starts with `gridLines~`). Reuses
     * context.pushWall so the box coordinate / rotation / color /
     * opacity math is shared. parent is a meters-space item from
     * wdBuckets.boxes (UL-anchored, so its (x, y) is the upper-left and
     * also the rotation pivot, same as the parentItem UL-class case). */
    function pushCeilingGridChildren(parent: WorkspaceDesignerExportItem, context: WorkspaceDesignerExportChildContext) {

        const W = Number(parent.width) || 0;
        const H = Number(parent.height) || 0;
        const gw = Number(parent.data_gridWidth) || 0;
        const gl = Number(parent.data_gridLength) || 0;
        const t = 0.024;              /* grid-line width (m) */
        const lineZThickness = 0.05;  /* WD Y height (vertical thickness) of each grid-line box (m) */
        if (W <= 0 || H <= 0) return;

        /* Plane height = data_zPosition (defaultVert 2.5 m). data_vHeight is legacy only (older items stored the plane height there; the sum keeps them correct. updateItem folds it into z on edit). */
        const restingZ = (Number(parent.data_zPosition) || 0) + (Number(parent.data_vHeight) || 0);

        const pivotX = Number(parent.x) || 0;
        const pivotY = Number(parent.y) || 0;
        const rad = (parent.rotation || 0) * Math.PI / 180;
        const cos = Math.cos(rad), sin = Math.sin(rad);

        /* Color rule: emit a per-line fill only when the parent carries an
         * explicit NON-black data_fill. A black (or unset) fill exports as
         * "no color" so WD renders its default grey (trade-off: an
         * explicit black pick reads as "no color" on export). data_opacity
         * rides along whenever set so transparency still round-trips. */
        const fill = parent.data_fill;
        const isBlackFill = (c: unknown) => {
            if (!c) return true;
            const s = String(c).trim().toLowerCase();
            return s === 'black' || s === '#000' || s === '#000000' || s === '#000000ff';
        };
        const fillIsBlack = isBlackFill(fill);

        const pushLine = (localULx: number, localULy: number, fw: number, fh: number, id: string) => {
            const synth: WorkspaceDesignerExportItem = {
                id: id,
                data_deviceid: 'box',
                x: pivotX + localULx * cos - localULy * sin,
                y: pivotY + localULx * sin + localULy * cos,
                width: fw,
                height: fh,
                rotation: (parent.rotation || 0),
                data_zPosition: restingZ,
                data_vHeight: lineZThickness,
                data_layerId: parent.data_layerId,
                data_groupId: parent.data_groupId,
                data_customItemId: parent.data_customItemId,
                data_hiddenInDesigner: parent.data_hiddenInDesigner,
            };
            if (!fillIsBlack) synth.data_fill = fill;
            if (parent.data_opacity != null) synth.data_opacity = parent.data_opacity;

            context.pushWall(synth);
        };

        /* Vertical lines (run along Y): footprint t (X) × H (Y), centered
         * on each grid x. Interior lines step by gw; the right edge is
         * always drawn so the grid closes (mirrors the canvas sceneFunc). */
        const fgw = Number(parent.data_firstGridWidth) || 0;
        const fgl = Number(parent.data_firstGridLength) || 0;
        let vRow = 0;
        if (gw > 0) {
            pushLine(0 - t / 2, 0, t, H, `gridLines~v~${vRow}~${parent.id}`);
            vRow += 1;
            for (let x = (fgw > 0 ? fgw : gw); x < W - 1e-6; x += gw) {
                pushLine(x - t / 2, 0, t, H, `gridLines~v~${vRow}~${parent.id}`);
                vRow += 1;
            }
        }
        pushLine(W - t / 2, 0, t, H, `gridLines~v~${vRow}~${parent.id}`);

        /* Horizontal lines (run along X): footprint W (X) × t (Y). */
        let hRow = 0;
        if (gl > 0) {
            pushLine(0, 0 - t / 2, W, t, `gridLines~h~${hRow}~${parent.id}`);
            hRow += 1;
            for (let y = (fgl > 0 ? fgl : gl); y < H - 1e-6; y += gl) {
                pushLine(0, y - t / 2, W, t, `gridLines~h~${hRow}~${parent.id}`);
                hRow += 1;
            }
        }
        pushLine(0, H - t / 2, W, t, `gridLines~h~${hRow}~${parent.id}`);
    }

    /* wallCustomWindow → derived solid/window/gap segments along the wall's run, each pushed as
     * its own WD wall object via workspaceObjWallPush. The parent record round-trips verbatim via
     * data.vrc.customWindowWalls[]; these segments are the WD-visible representation and are
     * DROPPED on import (every customObjects[] entry whose id starts with `customWindow~`).
     * Children are always colinear with the parent's own run axis (local thickness offset is
     * always 0 because the wall's thickness never varies), so this is the UL/pivot-only case of the
     * parentItem rotation formula (see pushParentItemChildren / pushCeilingGridChildren's pushLine). */
    function pushCustomWindowWallChildren(parent: WorkspaceDesignerExportItem, context: WorkspaceDesignerExportChildContext) {

        const runTotal = Number(parent.height) || 0;
        if (runTotal <= 0) return;

        const wallThickness = Number(parent.width) || 0.10;
        const wallVHeight = Number(parent.data_vHeight) || context.roomHeight || context.defaultWallHeight;

        const pivotX = Number(parent.x) || 0;
        const pivotY = Number(parent.y) || 0;
        const rad = (parent.rotation || 0) * Math.PI / 180;
        const cos = Math.cos(rad), sin = Math.sin(rad);
        /* localX = across-thickness offset, localY = along-run offset, rotated together about the pivot (parentItem formula); worldFromLocalY is the flush localX=0 shorthand. */
        const worldFromLocal = (localY: number, localX?: number) => ({
            x: pivotX + (localX || 0) * cos - localY * sin,
            y: pivotY + (localX || 0) * sin + localY * cos,
        });

        /* Window glass rides thinner than the wall and centered in its thickness (0.03 m
         * gap on the inside and outside face for the default 0.10 m wall), instead of
         * spanning the full wallThickness like solid segments and door/window-frame jambs. */
        const WINDOW_GLASS_WIDTH_M = 0.04;

        let idx = 0;
        const pushPiece = (startY: number, spanH: number, zBase: number, zHeight: number, fill: unknown, opacity: unknown, boxWidth?: number, localXOffset?: number) => {
            if (spanH <= 1e-6 || zHeight <= 1e-6) return;
            const bw = (boxWidth != null) ? boxWidth : wallThickness;
            const world = worldFromLocal(startY, localXOffset);
            const synth: WorkspaceDesignerExportItem = {
                id: `customWindow~${idx}~${parent.id}`,
                data_deviceid: 'wallStd',
                x: world.x,
                y: world.y,
                width: bw,
                height: spanH,
                rotation: (parent.rotation || 0),
                data_zPosition: zBase,
                data_vHeight: zHeight,
                data_layerId: parent.data_layerId,
                data_groupId: parent.data_groupId,
                data_customItemId: parent.data_customItemId,
                data_hiddenInDesigner: parent.data_hiddenInDesigner,
            };
            if (fill) synth.data_fill = fill;
            if (opacity != null) synth.data_opacity = opacity;
            idx += 1;
            context.pushWall(synth);
        };

        const segments = context.computeSegments(runTotal, parent.data_customWindows);
        segments.forEach(seg => {
            const spanH = seg.end - seg.start;
            if (seg.kind === 'solid') {
                pushPiece(seg.start, spanH, 0, wallVHeight, parent.data_fill, parent.data_opacity);
                return;
            }

            const w = typeof seg.record === 'object' && seg.record !== null ? seg.record as Record<string, unknown> : {};
            const isDoor = (w.type === 'doorFrame');
            const baseZ = isDoor ? 0 : (Number(w.baseZ) || 0);
            const openHeight = Number(w.height) || 0;
            const top = baseZ + openHeight;

            if (baseZ > 0) pushPiece(seg.start, spanH, 0, baseZ, parent.data_fill, parent.data_opacity);
            if (top < wallVHeight) pushPiece(seg.start, spanH, top, wallVHeight - top, parent.data_fill, parent.data_opacity);

            if (w.type === 'window') {
                const glassWidth = Math.min(WINDOW_GLASS_WIDTH_M, wallThickness);
                const glassOffset = (wallThickness - glassWidth) / 2;
                pushPiece(seg.start, spanH, baseZ, openHeight,
                    w.data_fill || '#2FA6C0',
                    (w.data_opacity != null) ? w.data_opacity : 0.15,
                    glassWidth, glassOffset);
            }
            /* windowFrame / doorFrame: the band itself is a literal gap, with no WD object pushed. */
        });

        /* Full-width + floor-to-ceiling opening pushes 0 pieces, so the wall vanishes in 3D. Fall back to a thin top sentinel strip; see CLAUDE.md "Wall vanishing in the WD 3D view". */
        if (idx === 0) {
            const sentinelHeight = Math.min(0.05, wallVHeight);
            pushPiece(0, runTotal, wallVHeight - sentinelHeight, sentinelHeight, parent.data_fill, parent.data_opacity);
        }
    }

    window.VRC.io.workspaceDesignerExportChildren = {
        pushRoomPartDefaultWalls: pushRoomPartDefaultWalls,
        buildParentItemExportRecord: buildParentItemExportRecord,
        pushParentItemChildren: pushParentItemChildren,
        pushCeilingGridChildren: pushCeilingGridChildren,
        pushCustomWindowWallChildren: pushCustomWindowWallChildren,
    };
})();
