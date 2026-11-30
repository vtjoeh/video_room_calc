/* Snap placed items and selections to increments and guides. */

type SnapOrientation = 'H' | 'V';
type SnapSource = 'start' | 'end' | 'center';
type SnapRotation = 0 | 90 | 180 | 270;
type SnapEdges = { left: boolean; right: boolean; top: boolean; bottom: boolean };
type SnapWorldBounds = { minX: number; minY: number; maxX: number; maxY: number };
type SnapAxes<T> = { vertical: T[]; horizontal: T[] };
type SnapBounds = { guide: number; offset: number; snap: SnapSource; ignore?: boolean };
type SnapLine = { lineGuide: number; orientation: SnapOrientation };
type SnapMatch = SnapLine & { offset: number; snap: SnapSource };
type SnapCandidate = Omit<SnapMatch, 'orientation'> & { diff: number };
type SnapBundle = { rectNode: KonvaDrawNode } & ({ groupId: string } | { customItemId: string });
type SnapBundleIds = { groupId: string | null; customItemId: string | null };

/* Snap the node center to the grid increment. Bundle drags use the bundle RECT center as source (rect_only rule): Transformer drag shifts rect + every member; member-direct drag projects the rect center from the dragstart snapshot, snaps, and shifts only `node` (followers propagate to siblings). */
function snapCenterToIncrement(node: KonvaDrawNode) {
    let snapIncrement = Number(document.querySelector<HTMLInputElement>('#snapToIncrement')!.value);
    let snapIncrementCheckBox = document.querySelector<HTMLInputElement>('#snapIncrementCheckBox')!;

    if (snapIncrement < 0.02 || (snapIncrement > Number(roomObj.room.roomWidth) / 2)) {
        snapIncrement = 0.25;
        document.querySelector<HTMLInputElement>('#snapToIncrement')!.value = String(snapIncrement);
    }

    if (!snapIncrementCheckBox.checked) return;

    const bundleSel = (typeof getActiveGroupSelection === 'function' ? getActiveGroupSelection() : null)
        || (typeof getActiveCustomItemSelection === 'function' ? getActiveCustomItemSelection() : null);

    if (!bundleSel) {
        if (tr.nodes().length !== 1) return;

        /* get the center of the node in pixels */
        let pixelXY = getNodeCenter(node);

        /* convert pixels to feet/meters */
        let x = (pixelXY.x - pxOffset) / scale;
        let y = (pixelXY.y - pyOffset) / scale;

        /* round to increment */
        let newX = Math.round(x / snapIncrement) * snapIncrement;
        let newY = Math.round(y / snapIncrement) * snapIncrement;

        /* get delta of new position - old position */
        let deltaX = newX - x;
        let deltaY = newY - y;

        /* convert the delta back to pixels */
        let deltaPixelX = ((deltaX) * scale);
        let deltaPixelY = ((deltaY) * scale);

        /* add the delta back to the original node */
        node.x(node.x() + deltaPixelX);
        node.y(node.y() + deltaPixelY);
        return;
    }

    /* Bundle path — source is the rect's center. */
    const rectNode = bundleSel.rectNode;
    if (!rectNode) return;

    /* rect's would-be center (member-direct) or current center (Transformer drag). */
    let projectionDx = 0;
    let projectionDy = 0;
    if (!tr.isDragging() && node && node !== rectNode) {
        const snapshot = 'groupId' in bundleSel ? _groupDragSnapshot : _customItemDragSnapshot;
        if (!snapshot || snapshot.target !== node) return;
        projectionDx = node.x() - snapshot.startPos.x;
        projectionDy = node.y() - snapshot.startPos.y;
    }

    const rectCenter = getNodeCenter(rectNode);
    const x = ((rectCenter.x + projectionDx) - pxOffset) / scale;
    const y = ((rectCenter.y + projectionDy) - pyOffset) / scale;

    const newX = Math.round(x / snapIncrement) * snapIncrement;
    const newY = Math.round(y / snapIncrement) * snapIncrement;

    const deltaPixelX = (newX - x) * scale;
    const deltaPixelY = (newY - y) * scale;
    if (deltaPixelX === 0 && deltaPixelY === 0) return;

    if (tr.isDragging()) {
        const memberNodes = 'groupId' in bundleSel
            ? getGroupMemberNodes(bundleSel.groupId)
            : getCustomItemMemberNodes(bundleSel.customItemId);
        /* First-frame proxyDrag double-application guard (see snapBundleToGuideLines): skip snap on the first frame where any non-target member isn't yet dragging, else _proxyDrag re-applies the snap delta. */
        if (node && memberNodes.some(m => m !== node && !m.isDragging())) {
            return;
        }
        rectNode.x(rectNode.x() + deltaPixelX);
        rectNode.y(rectNode.y() + deltaPixelY);
        memberNodes.forEach(m => {
            m.x(m.x() + deltaPixelX);
            m.y(m.y() + deltaPixelY);
        });
    } else if (node) {
        node.x(node.x() + deltaPixelX);
        node.y(node.y() + deltaPixelY);
    }
}

/* snap to object start */

/* Where can objects snap? If resize=true, ignore center. `excludeBundle` ({groupId, customItemId}) drops the bundle's own rect so it never snaps to itself. All other bundle MEMBERS are also dropped — only bundle rects + non-bundled items remain as snap targets. */
function getLineGuideStops(skipShape: KonvaDrawNode | null, resize = false, excludeBundle: SnapBundleIds | null = null) {
    /* we can snap to stage borders and the center of the stage */

    let outerWall = stage.find("#cOuterWall")[0];
    let outerBox = outerWall.getClientRect();
    let outsideBox;
    let vertical: (number | number[])[] = [outerBox.x, outerBox.x + outerBox.width / 2, outerBox.x + outerBox.width];
    let horizontal: (number | number[])[] = [outerBox.y, outerBox.y + outerBox.height / 2, outerBox.y + outerBox.height];

    /* remove center items*/
    if (resize) {
        vertical.splice(1, 1);
        horizontal.splice(1, 1);
    }


    let outsideWall = stage.find("#outsideWall")[0];
    if (outsideWall) {
        outsideBox = outsideWall.getClientRect();
        if (resize) {
            vertical.push([outsideBox.x, outsideBox.x + outsideBox.width]);
            horizontal.push([outsideBox.y, outsideBox.y + outsideBox.height])
        } else {
            vertical.push([outsideBox.x, outsideBox.x + outsideBox.width / 2, outsideBox.x + outsideBox.width]);
            horizontal.push([outsideBox.y, outsideBox.y + outsideBox.height / 2, outsideBox.y + outsideBox.height]);
        }
    }



    /* Go through objects on the primary layer.  Only return draggable() items.  and we snap over edges and center of each object on the canvas */
    layerTransform.find(node => {
        let groupName = node.getParent()?.name();
        /* ignore the shading and the temporary groups */
        if (!(groupName === 'theTransformer' || groupName === 'microphoneCoverage' || groupName === 'cameraCoverage' || groupName === 'displayDistanceCoverage' || groupName === 'speakerCoverage')) {

            /* Drop bundle MEMBER items globally — only bundle rects represent a bundle as a snap target (avoids noisy per-member guides). */
            if (node.data_groupId && node.data_deviceid !== 'group') return false;
            if (node.data_customItemId && node.data_deviceid !== 'customItem') return false;

            /* Drop the dragged bundle's own rect (skipShape is a member on member-direct drag, not the rect). */
            if (excludeBundle) {
                if (excludeBundle.groupId
                    && node.data_deviceid === 'group'
                    && node.data_groupId === excludeBundle.groupId) return false;
                if (excludeBundle.customItemId
                    && node.data_deviceid === 'customItem'
                    && node.data_customItemId === excludeBundle.customItemId) return false;
            }

            if (node.draggable() && Konva.Util.haveIntersection(outerBox, node.getClientRect())) {
                return true;
            } else {
                return false;
            }


        }
        return false;
    }).forEach((guideItem) => {
        if (guideItem === skipShape) {
            return;
        }
        let box = guideItem.getClientRect();
        /* and we can snap to all edges of shapes. If resize equals true, don't grab center values */
        if (resize) {
            vertical.push([box.x, box.x + box.width]);
            horizontal.push([box.y, box.y + box.height]);
        } else {
            vertical.push([box.x, box.x + box.width / 2, box.x + box.width]);
            horizontal.push([box.y, box.y + box.height / 2, box.y + box.height]);
        }

    });

    /* Room Parts with default walls: add the OUTER wall faces as snap targets (the inner faces come from the draggable room-part rect above). The preview group only holds walled parts, so removeDefaultWalls parts are skipped automatically. */
    if (typeof groupRoomPartWallsPreview !== 'undefined') {
        groupRoomPartWallsPreview.getChildren().forEach((previewGroup) => {
            /* Skip the dragged part's own walls — they travel with it. */
            if (skipShape && previewGroup.id() === 'rpwPreview~' + skipShape.id()) return;
            const box = previewGroup.getClientRect();
            if (!(box.width > 0) || !(box.height > 0)) return;
            if (resize) {
                vertical.push([box.x, box.x + box.width]);
                horizontal.push([box.y, box.y + box.height]);
            } else {
                vertical.push([box.x, box.x + box.width / 2, box.x + box.width]);
                horizontal.push([box.y, box.y + box.height / 2, box.y + box.height]);
            }
        });
    }


    return {
        vertical: vertical.flat(),
        horizontal: horizontal.flat(),
    };
}

/* what points of the object will trigger to snapping?
 If it is resize, igonore center of objects.  */
function getObjectSnappingEdges(node: KonvaDrawNode, resize = false) {
    let box = node.getClientRect();
    let absPos = node.absolutePosition();
    const vertical: SnapBounds[] = [
        {
            guide: round(box.x),
            offset: round(absPos.x - box.x),
            snap: 'start',
        },
        {
            guide: round(box.x + box.width),
            offset: round(absPos.x - box.x - box.width),
            snap: 'end',
        },
    ];

    const horizontal: SnapBounds[] = [
        {
            guide: round(box.y),
            offset: round(absPos.y - box.y),
            snap: 'start',
        },
        {
            guide: round(box.y + box.height),
            offset: round(absPos.y - box.y - box.height),
            snap: 'end',
        },
    ];

    if (!resize) {

        vertical[2] = {

            guide: Math.round(box.x + box.width / 2),
            offset: Math.round(absPos.x - box.x - box.width / 2),
            snap: 'center',

        };

        horizontal[2] = {
            guide: Math.round(box.y + box.height / 2),
            offset: Math.round(absPos.y - box.y - box.height / 2),
            snap: 'center',
        };
    }

    return { vertical, horizontal };
}

/* find all snapping possibilities */
function getGuides(lineGuideStops: SnapAxes<number>, itemBounds: SnapAxes<SnapBounds>) {
    let resultV: SnapCandidate[] = [];
    let resultH: SnapCandidate[] = [];

    lineGuideStops.vertical.forEach((lineGuide) => {
        itemBounds.vertical.forEach((itemBound) => {
            let diff = Math.abs(lineGuide - itemBound.guide);
            /* if the distance between guild line and object snap point is close we can consider this for snapping */
            if (diff < GUIDELINE_OFFSET && !itemBound.ignore) {
                resultV.push({
                    lineGuide: lineGuide,
                    diff: diff,
                    snap: itemBound.snap,
                    offset: itemBound.offset,
                });
            }
        });
    });

    lineGuideStops.horizontal.forEach((lineGuide) => {
        itemBounds.horizontal.forEach((itemBound) => {
            let diff = Math.abs(lineGuide - itemBound.guide);
            if (diff < GUIDELINE_OFFSET && !itemBound.ignore) {
                resultH.push({
                    lineGuide: lineGuide,
                    diff: diff,
                    snap: itemBound.snap,
                    offset: itemBound.offset,
                });
            }
        });
    });


    /* find closest snap */

    let guides: SnapMatch[] = [];
    let minV = resultV.sort((a, b) => a.diff - b.diff)[0];
    let minH = resultH.sort((a, b) => a.diff - b.diff)[0];
    if (minV) {
        guides.push({
            lineGuide: minV.lineGuide,
            offset: minV.offset,
            orientation: 'V',
            snap: minV.snap,
        });


    }
    if (minH) {
        guides.push({
            lineGuide: minH.lineGuide,
            offset: minH.offset,
            orientation: 'H',
            snap: minH.snap,
        });
    }
    return guides;
}

/* Resize-snap helpers — PowerPoint-style snap-to-objects while dragging a Transformer resize handle on a single axis-aligned item (rotation ∈ {0,90,180,270}, deviceid not group/customItem/pathShape/cone). Wired via tr.boundBoxFunc(snapResizeBoundBox). Anchor names decode to LOCAL edges; mapLocalEdgesToWorld rotates them to world-AABB edges. Guides cleared in tr.on('transformend'). */
function getLocalEdgesFromAnchor(name: string) {
    return {
        left: name.endsWith('-left'),
        right: name.endsWith('-right'),
        top: name.startsWith('top-'),
        bottom: name.startsWith('bottom-'),
    };
}

function mapLocalEdgesToWorld(local: SnapEdges, rot: SnapRotation) {
    /* Konva positive rotation = visual CW, so local edges rotate into world edges. */
    if (rot === 0) return { ...local };
    if (rot === 90) return {
        top: local.left,
        right: local.top,
        bottom: local.right,
        left: local.bottom,
    };
    if (rot === 180) return {
        top: local.bottom,
        right: local.left,
        bottom: local.top,
        left: local.right,
    };
    /* rot === 270 */
    return {
        top: local.right,
        right: local.bottom,
        bottom: local.left,
        left: local.top,
    };
}

function worldAabbFromBox(box: KonvaTransformerBox, rot: SnapRotation) {
    /* box.x/y is the node origin world pos; box.width/height are LOCAL dims. Convert to the visible world AABB for each axis-aligned rotation (about the origin). */
    const { x, y, width: w, height: h } = box;
    if (rot === 0) return { minX: x, minY: y, maxX: x + w, maxY: y + h };
    if (rot === 90) return { minX: x - h, minY: y, maxX: x, maxY: y + w };
    if (rot === 180) return { minX: x - w, minY: y - h, maxX: x, maxY: y };
    /* rot === 270 */
    return { minX: x, minY: y - w, maxX: x + h, maxY: y };
}

function boxFromWorldAabb(aabb: SnapWorldBounds, rot: SnapRotation): KonvaTransformerBox {
    /* Inverse of worldAabbFromBox: recover node-origin world pos + LOCAL w/h (swapped at rot 90/270). */
    const visW = aabb.maxX - aabb.minX;
    const visH = aabb.maxY - aabb.minY;
    if (rot === 0) {
        return { x: aabb.minX, y: aabb.minY, width: visW, height: visH, rotation: rot };
    }
    if (rot === 90) {
        return { x: aabb.maxX, y: aabb.minY, width: visH, height: visW, rotation: rot };
    }
    if (rot === 180) {
        return { x: aabb.maxX, y: aabb.maxY, width: visW, height: visH, rotation: rot };
    }
    /* rot === 270 */
    return { x: aabb.minX, y: aabb.maxY, width: visH, height: visW, rotation: rot };
}

function trySnapEdge(aabb: SnapWorldBounds, edgeKey: keyof SnapWorldBounds, stops: number[], matched: SnapLine[], orientation: SnapOrientation) {
    /* Snap the AABB edge to the nearest stop within GUIDELINE_OFFSET and record the guide. */
    const current = aabb[edgeKey];
    let best = null;
    let bestDiff = GUIDELINE_OFFSET;
    for (let i = 0; i < stops.length; i++) {
        const diff = Math.abs(stops[i] - current);
        if (diff < bestDiff) {
            bestDiff = diff;
            best = stops[i];
        }
    }
    if (best === null) return;
    aabb[edgeKey] = best;
    matched.push({ lineGuide: best, orientation });
}

function snapResizeBoundBox(oldBox: KonvaTransformerBox, newBox: KonvaTransformerBox) {
    if (!document.querySelector<HTMLInputElement>('#snapGuidelinesCheckBox')!.checked) return newBox;
    if (tr.nodes().length !== 1) return newBox;
    const node = tr.nodes()[0];
    const did = node.data_deviceid;
    if (did === 'group' || did === 'customItem' || did === 'pathShape' || did === 'cone') return newBox;

    const anchorName = typeof tr.getActiveAnchor === 'function' ? tr.getActiveAnchor() : null;
    if (!anchorName || anchorName === 'rotater') return newBox;

    /* newBox.rotation is in RADIANS; convert to a discrete {0,90,180,270} enum with a small float-drift tolerance. */
    const rotDeg = (((newBox.rotation || 0) * 180 / Math.PI) % 360 + 360) % 360;
    let rot: SnapRotation;
    const TOL = 0.5;
    if (rotDeg < TOL || Math.abs(rotDeg - 360) < TOL) rot = 0;
    else if (Math.abs(rotDeg - 90) < TOL) rot = 90;
    else if (Math.abs(rotDeg - 180) < TOL) rot = 180;
    else if (Math.abs(rotDeg - 270) < TOL) rot = 270;
    else return newBox;

    const localEdges = getLocalEdgesFromAnchor(anchorName);
    const worldEdges = mapLocalEdgesToWorld(localEdges, rot);
    const aabb = worldAabbFromBox(newBox, rot);

    const stops = getLineGuideStops(node, true);
    const matchedGuides: SnapLine[] = [];
    if (worldEdges.left) trySnapEdge(aabb, 'minX', stops.vertical, matchedGuides, 'V');
    if (worldEdges.right) trySnapEdge(aabb, 'maxX', stops.vertical, matchedGuides, 'V');
    if (worldEdges.top) trySnapEdge(aabb, 'minY', stops.horizontal, matchedGuides, 'H');
    if (worldEdges.bottom) trySnapEdge(aabb, 'maxY', stops.horizontal, matchedGuides, 'H');

    if (matchedGuides.length === 0) return newBox;

    allGuideLines.forEach(g => g.destroy());
    allGuideLines = [];
    drawSnapGuides(matchedGuides);

    /* boxFromWorldAabb returns degrees; Konva expects radians, so restore newBox.rotation (unchanged). */
    const snapped = boxFromWorldAabb(aabb, rot);
    snapped.rotation = newBox.rotation;
    return snapped;
}

/* Snap a Group/CustomItem bundle to other objects using the bundle RECT bounds (rect_only; members never contribute edges). Transformer drag: rect+members already moved, so shift them all by the snap delta (not e.target, since the follower no-ops while tr.isDragging). Member-direct drag: only e.target moved, so project the rect's would-be pos, snap, and shift e.target only (follower propagates). Idempotent within a frame. */
function snapBundleToGuideLines(e: { target: KonvaDrawNode } | null, bundleSel: SnapBundle) {
    const rectNode = bundleSel.rectNode;
    if (!rectNode) return;

    /* Clear any prior magenta guide lines before drawing new ones. */
    allGuideLines.forEach(guideLine => { guideLine.destroy(); });
    allGuideLines = [];

    /* Identify the bundle so getLineGuideStops drops the rect AND its members (member-direct drag passes a member as e.target, so skipShape alone isn't enough). */
    const excludeBundle = 'groupId' in bundleSel
        ? { groupId: bundleSel.groupId, customItemId: null }
        : { groupId: null, customItemId: bundleSel.customItemId };

    const lineGuideStops = getLineGuideStops(rectNode, false, excludeBundle);

    /* For member-direct drag, project the rect to its would-be position; for Transformer drag the rect already moved. */
    let projectedRect = null;     /* {dx, dy} projection delta, member-direct only */

    if (!tr.isDragging() && e && e.target && e.target !== rectNode) {
        /* Member-direct path: read the snapshot captured at dragstart. */
        const snapshot = 'groupId' in bundleSel
            ? _groupDragSnapshot
            : _customItemDragSnapshot;
        if (!snapshot || snapshot.target !== e.target) return;
        projectedRect = {
            dx: e.target.x() - snapshot.startPos.x,
            dy: e.target.y() - snapshot.startPos.y,
        };
    }

    /* itemBounds against the rect's projected (or actual) bounds. */
    const itemBounds = getObjectSnappingEdges(rectNode, false);
    if (projectedRect) {
        /* Shift guides by the projection delta so getGuides compares against the would-be rect position. */
        const { dx, dy } = projectedRect;
        itemBounds.vertical.forEach(bound => { bound.guide += dx; });
        itemBounds.horizontal.forEach(bound => { bound.guide += dy; });
    }

    const guides = getGuides(lineGuideStops, itemBounds);
    if (!guides.length) return;

    drawSnapGuides(guides);

    /* Snap deltas (sdx, sdy): new rect absPos = lineGuide + offset, delta = newAbsPos - currentRectAbsPos. */
    const rectAbsPos = rectNode.absolutePosition();
    let sdx = 0;
    let sdy = 0;
    guides.forEach((lg) => {
        if (lg.orientation === 'V') {
            const newAbsX = lg.lineGuide + lg.offset;
            sdx = newAbsX - rectAbsPos.x;
            if (projectedRect) sdx -= projectedRect.dx; /* rect hasn't moved yet in member-direct drag */
        } else if (lg.orientation === 'H') {
            const newAbsY = lg.lineGuide + lg.offset;
            sdy = newAbsY - rectAbsPos.y;
            if (projectedRect) sdy -= projectedRect.dy;
        }
    });
    if (sdx === 0 && sdy === 0) return;

    if (tr.isDragging()) {
        const memberNodes = 'groupId' in bundleSel
            ? getGroupMemberNodes(bundleSel.groupId)
            : getCustomItemMemberNodes(bundleSel.customItemId);
        /* CRITICAL first-frame guard: on the first member-direct dragmove, Konva's _proxyDrag (chained after this listener) hasn't shifted siblings yet and will re-apply our snap delta, causing a permanent sdx drift. Detect via any non-target member with isDragging()===false and skip snap that frame (it fires again next frame in lockstep). */
        if (e && e.target && memberNodes.some(m => m !== e.target && !m.isDragging())) {
            return;
        }
        /* Transformer drag OR subsequent member-direct frame — shift rect + every member by (sdx, sdy). */
        rectNode.x(rectNode.x() + sdx);
        rectNode.y(rectNode.y() + sdy);
        memberNodes.forEach(m => {
            m.x(m.x() + sdx);
            m.y(m.y() + sdy);
        });
    } else if (e && e.target) {
        /* Member-direct drag — shift only e.target; the dragmove follower propagates the new delta to siblings + rect. */
        e.target.x(e.target.x() + sdx);
        e.target.y(e.target.y() + sdy);
    }
}

function snapToGuideLines(e: { target: KonvaDrawNode }, resize = false) {

    if (!document.querySelector<HTMLInputElement>('#snapGuidelinesCheckBox')!.checked) return; /* bail out if snap to guidelines not turned on */

    /* Bundle selection (rect + members) routes to the bundle-aware snapper using the rect as source; resize snap is meaningless on a bundle so skip it. */
    const bundleSel = (typeof getActiveGroupSelection === 'function' ? getActiveGroupSelection() : null)
        || (typeof getActiveCustomItemSelection === 'function' ? getActiveCustomItemSelection() : null);
    if (bundleSel) {
        if (resize) return;
        snapBundleToGuideLines(e, bundleSel);
        return;
    }

    if (tr.nodes().length != 1) return;  /* only work if one node */

    allGuideLines.forEach(guideLine => {
        guideLine.destroy();
    });
    allGuideLines = [];

    /* find possible snapping lines */
    let lineGuideStops = getLineGuideStops(e.target, resize);



    let absPos = e.target.absolutePosition();
    if (resize === true) {

        let original = lastSelectedNodePosition;
        if (!original) return;
        let moved = e.target;
        /* make sure it is a resize transformation and not a rotation, and is 0, 90, 180, 270 */
        if (Math.round(original.rotation() * 10) === Math.round(moved.rotation() * 10) && (moved.rotation() % 90) === 0) {

            /* find snapping points of current object .guide, .offset, .snap: start & end */
            let itemBounds = getObjectSnappingEdges(e.target, resize);

            let itemOriginalBounds = getObjectSnappingEdges(original, resize);


            if (!itemOriginalBounds) return;
            if (!itemBounds) return;




            if (Math.abs(itemBounds.vertical[1].guide - itemOriginalBounds.vertical[1].guide) > Math.abs(itemBounds.vertical[0].guide - itemOriginalBounds.vertical[0].guide)) {
                itemBounds.vertical[0].ignore = true;

            } else {
                itemBounds.vertical[1].ignore = true;
            }

            if (Math.abs(itemBounds.horizontal[1].guide - itemOriginalBounds.horizontal[1].guide) > Math.abs(itemBounds.horizontal[0].guide - itemOriginalBounds.horizontal[0].guide)) {
                itemBounds.horizontal[0].ignore = true;
            } else {
                itemBounds.horizontal[1].ignore = true;
            }


            /* now find where can we snap current object */
            let guides = getGuides(lineGuideStops, itemBounds);

            /* do nothing of no snapping */
            if (!guides.length) {
                return;
            }

            /* only show vertical guides */
            if (Math.round(original.width() * 1000) === Math.round(moved.width() * 1000) && ((moved.rotation() % 180) === 0)) {
                drawSnapGuides(guides, 'H');
            }
            else {
                drawSnapGuides(guides, 'V');
            }
        }

    } else {

        /* find snapping points of current object */
        let itemBounds = getObjectSnappingEdges(e.target, resize);

        /* now find where can we snap current object */
        let guides = getGuides(lineGuideStops, itemBounds);

        /* do nothing of no snapping */
        if (!guides.length) {
            return;
        }
        drawSnapGuides(guides);

        /* now force object position */
        guides.forEach((lg) => {
            switch (lg.orientation) {
                case 'V': {
                    absPos.x = lg.lineGuide + lg.offset;
                    break;
                }
                case 'H': {
                    absPos.y = lg.lineGuide + lg.offset;
                    break;
                }
            }
        });
        e.target.absolutePosition(absPos);
    }

}

function drawSnapGuides(guides: SnapLine[], direction: SnapOrientation | 'both' = 'both') {
    let snapGuidesDrawn = false;
    guides.forEach((lg) => {
        if (lg.orientation === 'H' && (direction === 'both' || direction === 'H')) {
            let line = new Konva.Line({
                points: [-6000, 0, 6000, 0],
                stroke: 'rgb(247, 0, 255)',
                strokeWidth: 1,
                name: 'guide-line',
                dash: [4, 6],
            });
            layerTransform.add(line);
            allGuideLines.push(line);
            line.absolutePosition({
                x: 0,
                y: lg.lineGuide,
            });
            snapGuidesDrawn = true;
        } else if (lg.orientation === 'V' && (direction === 'both' || direction === 'V')) {
            let line = new Konva.Line({
                points: [0, -6000, 0, 6000],
                stroke: 'rgb(247, 0, 255)',
                strokeWidth: 1,
                name: 'guide-line',
                dash: [4, 6],
            });
            layerTransform.add(line);
            allGuideLines.push(line);
            line.absolutePosition({
                x: lg.lineGuide,
                y: 0,
            });
            snapGuidesDrawn = true;
        }
    });

    return snapGuidesDrawn;
}

function snapChange(e: Event) {
    if (!(e.target instanceof HTMLInputElement)) return;

    if (e.target.id === 'snapGuidelinesCheckBox' && e.target.checked) {
        document.querySelector<HTMLInputElement>('#snapIncrementCheckBox')!.checked = false;
        setItemForLocalStorage('snapGuidelinesCheckBox', 'true');
    }

    if (e.target.id === 'snapIncrementCheckBox' && e.target.checked) {
        document.querySelector<HTMLInputElement>('#snapGuidelinesCheckBox')!.checked = false;

    }

    if (document.querySelector<HTMLInputElement>('#snapIncrementCheckBox')!.checked) {
        document.querySelector<HTMLInputElement>('#snapToIncrement')!.disabled = false;
        setItemForLocalStorage('snapIncrementCheckBox', 'true');
    } else {
        document.querySelector<HTMLInputElement>('#snapToIncrement')!.disabled = true;
        setItemForLocalStorage('snapIncrementCheckBox', 'false');
    }

    if (document.querySelector<HTMLInputElement>('#snapGuidelinesCheckBox')!.checked) {
        setItemForLocalStorage('snapGuidelinesCheckBox', 'true');
    } else {
        setItemForLocalStorage('snapGuidelinesCheckBox', 'false');
    }

    setItemForLocalStorage('snapToIncrement', document.querySelector<HTMLInputElement>('#snapToIncrement')!.value)

}

function snapRotationOffChange(e: Event) {
    if (!(e.target instanceof HTMLInputElement)) return;

    if (e.target.checked !== true) {
        setItemForLocalStorage('snapRotationOffCheckBox', 'true');
        tr.rotationSnaps([]);
    } else {
        setItemForLocalStorage('snapRotationOffCheckBox', 'false');
        tr.rotationSnaps([0, 45, 90, 135, 180, 225, 270, 315, 360]);
    }
}

function autoZpositionOn(e: Event) {
    if (!(e.target instanceof HTMLInputElement)) return;
    if (e.target.checked) {
        setItemForLocalStorage('autoZposition', 'true');
    } else {
        setItemForLocalStorage('autoZposition', 'false');
    }
}

function updateSnapToIncrement() {
    let snapIncrement = document.querySelector<HTMLInputElement>('#snapToIncrement')!.value;
    const increment = Number(snapIncrement);
    if (increment < 0.02 || (increment > Number(roomObj.room.roomWidth) / 2)) {
        snapIncrement = '0.25';
    }
    setItemForLocalStorage('snapToIncrement', snapIncrement);
}
