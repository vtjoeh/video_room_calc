/* Polygon and path editing, measuring and Window Editor launch. */

function findShapeToolLine(selector: string): KonvaLineLike | null {
    const node = stage.findOne(selector);
    return node instanceof Konva.Line ? node : null;
}

/* Measure / Select-2-Points overlays live inside the zoom-scaled stage; counter-scale
 * the endpoint circles and the distance label so they keep a constant visual size. */
function applyMeasureToolZoomScale() {
    const inv = 1 / (zoomScaleX || 1);
    circleStart.scale({ x: inv, y: inv });
    circleEnd.scale({ x: inv, y: inv });
    measuringToolLabel.scale({ x: inv, y: inv });
}

/* Shift-drag axis lock for the poly builder (polyRoom + pathShape): snap the new point to a pure horizontal or vertical from the last committed vertex, whichever axis the mouse moved further along. Raw point when Shift is up or there's no prior vertex. */
function constrainPolyPointToAxis(existingPoints: number[], px: number, py: number, shiftHeld: boolean) {
    if (!shiftHeld || existingPoints.length < 2) return { x: px, y: py };
    const lastX = existingPoints[existingPoints.length - 2];
    const lastY = existingPoints[existingPoints.length - 1];
    if (Math.abs(px - lastX) >= Math.abs(py - lastY)) {
        return { x: px, y: lastY };
    }
    return { x: lastX, y: py };
}

function finishPolyBuilder() {
    let points: number[];
    let polyBuilderConnectorLine = findShapeToolLine('#polyBuilderConnectorLine');

    if (polyBuilderConnectorLine) {

        points = polyBuilderConnectorLine.clone().points();

        if (polylineSelfIntersects(points, { closed: true })) {

            alertDialog('Polyline intersects itself', 'Please try again. Lines cannot intersect.');

            polyBuilderOn(false);

            setTimeout(() => {
                selecting = false;
            }, 250)

            updateItem();



        } else {
            polyBuilderConnectorLine.closed(true);

            if (polyBuilderMode === 'polyRoom') {
                const geometry = convertPointsToUnit(points);
                if (!geometry) return;
                const { pointsInMeters, metersX, metersY, ...dimensions } = geometry;
                const attrs: PlacedItemRecord = {
                    ...dimensions, id: crypto.randomUUID(), data_deviceid: 'polyRoom',
                };
                /* New polyRoom goes into the user's selected "Add Items to:" layer */
                attrs.data_layerId = getDefaultLayerForNewItems();
                /* Inherit the floor's Default Software Experience (before insertShapeItem so the node mirror carries it). */
                if (roomObj.software && !attrs.data_software) {
                    attrs.data_software = roomObj.software;
                }
                insertShapeItem('polyRoom', allDeviceTypes['polyRoom'].parentGroup, attrs, attrs.id, true);

                roomObj.items.push(attrs);
                roomObjItemsMap.set(attrs.id, attrs);

                enterRoomFloorPlanModeOnFirstRoomPart();

                polyBuilderOn(false);

            } else if (polyBuilderMode === 'customPathEditor') {

                const attrs = convertPointsToUnit(points, true);
                if (!attrs) return;

                /* convertPointsToUnit returns floor coords (adds activeRoomX/Y); the Details X/Y fields are room-relative and updateItem() adds activeRoomX/Y back, so subtract them here to avoid a double offset when zoomed into a Room Part. */
                document.querySelector<HTMLInputElement>('#itemX')!.value = String(round(attrs.x - activeRoomX));
                document.querySelector<HTMLInputElement>('#itemY')!.value = String(round(attrs.y - activeRoomY));
                document.querySelector<HTMLInputElement>('#labelPath')!.value = attrs.path;
                document.querySelector<HTMLInputElement>('#itemRotation')!.value = '0';

                polyBuilderOn(false);

                updateItem();

            }
        }
    }

}

function convertPointsToUnit(points: number[], xyCenter = false) {

    if (!points || points.length < 2) {
        console.error('convertPointsToUnit() points array insufficient length. points:', points);
        return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let x, y, metersX, metersY, width, height;
    let newPoints: number[] = [];
    let pointsInMeters: number[] = [];
    let factor = (roomObj.unit === 'meters') ? 1 : 3.28084;
    /* convert the points to the local unit */

    points.forEach((point, i) => {
        if (i % 2 === 0) {
            let pointX = ((point - pxOffset) / scale) + activeRoomX;
            newPoints[i] = pointX

            if (newPoints[i] < minX) {
                minX = pointX;
            }

            if (newPoints[i] > maxX) {
                maxX = pointX;
            }

        } else {
            let pointY = ((point - pyOffset) / scale) + activeRoomY;
            newPoints[i] = pointY;


            if (newPoints[i] < minY) {
                minY = pointY;

            }
            if (newPoints[i] > maxY) {
                maxY = pointY;
            }

        }
    });


    if (xyCenter) {
        x = (minX + maxX) / 2;
        y = (minY + maxY) / 2;
    } else {
        x = minX;
        y = minY;
    }

    width = maxX - minX;
    height = maxY - minY;


    newPoints.forEach((newPoint, i) => {
        if (i % 2 === 0) {
            newPoints[i] = newPoint - x;
        } else {
            newPoints[i] = newPoint - y;
        }
    });

    pointsInMeters = newPoints.slice();

    for (let i = 0; i < pointsInMeters.length; i++) {
        pointsInMeters[i] = pointsInMeters[i] / factor;
    };

    metersX = x * factor;

    metersY = y * factor;

    let path = 'M ';

    pointsInMeters.forEach((newPoint, i) => {

        if (i === 2) {
            path = path + 'L '
        }

        path = path + round(newPoint) + ' ';
    });

    path = path + 'z'

    path = path.replaceAll(/\s-/g, '-');

    return { x: x, y: y, points: newPoints, pointsInMeters: pointsInMeters, metersX: x, metersY: y, path: path, width: width, height: height };
}

function convertPointsToPixel(points: number[]) {
    if (!points || points.length < 2) {
        console.error('convertPointsToPixel() points array insufficient length. points:', points);
        return;
    }

    let newPoints: number[] = [];
    /* convert the points to the local unit */
    points.forEach((point, i) => {

        if (i % 2 !== 0) {
            newPoints[i] = scale * point;

        } else {
            newPoints[i] = scale * point;
        }
    });

    return newPoints;
}

let polyRoomEditNodeId: string | null = null;
let _polyRoomEditSuppressed = false;
let _polyRoomEditPreDragPoints: number[] | null = null;
const POLYROOM_EDIT_CIRCLE_NAME = 'polyRoomEditCircle';
const POLYROOM_EDIT_RADIUS = 4.5;
const POLYROOM_EDIT_RADIUS_HOVER = 8;

function registerPolyRoomEditOutsideClick() {
    document.addEventListener('pointerdown', function polyRoomEditOutsideClick(ev) {
        if (!polyRoomEditNodeId) return;
        /* The canvas container includes the zoom toolbar so zooming keeps the handles visible. */
        const container = document.getElementById('ContainerRoomSvg');
        if (container && ev.target instanceof Node && container.contains(ev.target)) return;
        _polyRoomEditSuppressed = true;
        removePolyRoomEditPoints();
    }, true);
}

function getPolyRoomEditNode() {
    return polyRoomEditNodeId ? findShapeToolLine('#' + polyRoomEditNodeId) : null;
}

function removePolyRoomEditPoints() {
    const node = getPolyRoomEditNode();
    if (node) node.off('.polyRoomEdit');
    layerSelectionBox.find('.' + POLYROOM_EDIT_CIRCLE_NAME).forEach(c => c.destroy());
    polyRoomEditNodeId = null;
    layerSelectionBox.draw(); /* sync draw keeps the hit graph current even when rAF is throttled */
}

function syncPolyRoomEditPoints() {
    const trNodes = tr.nodes();
    const active = !_polyRoomEditSuppressed
        && isMultiRoomOverviewMode()
        && trNodes.length === 1
        && trNodes[0].data_deviceid === 'polyRoom';

    if (!active) {
        if (polyRoomEditNodeId) removePolyRoomEditPoints();
        return;
    }

    /* Re-resolve by id — a full drawRoom rebuild leaves stale node refs in tr.nodes(). */
    const node = findShapeToolLine('#' + trNodes[0].id());
    if (!node) {
        removePolyRoomEditPoints();
        return;
    }

    if (polyRoomEditNodeId === node.id()
        && layerSelectionBox.find('.' + POLYROOM_EDIT_CIRCLE_NAME).length > 0) {
        refreshPolyRoomEditPointPositions();
        return;
    }

    removePolyRoomEditPoints();
    polyRoomEditNodeId = node.id();

    /* getAbsoluteTransform(stage) excludes the stage's own pan/zoom, landing in the same
     * un-zoomed logical-pixel space layerSelectionBox children use. */
    const t = node.getAbsoluteTransform(stage);
    const pts = node.points();
    const invZoom = 1 / (zoomScaleX || 1);

    for (let i = 0; i < pts.length; i += 2) {
        const pos = t.point({ x: pts[i], y: pts[i + 1] });
        const circle = new Konva.Circle({
            x: pos.x,
            y: pos.y,
            radius: POLYROOM_EDIT_RADIUS,
            fill: 'white',
            stroke: 'black',
            strokeWidth: 1,
            name: POLYROOM_EDIT_CIRCLE_NAME,
            draggable: true,
        });
        circle.scale({ x: invZoom, y: invZoom });
        circle.data_pointIndex = i;

        circle.on('pointerover', () => {
            circle.radius(POLYROOM_EDIT_RADIUS_HOVER);
            document.getElementById('canvasDiv')!.style.cursor = 'auto';
        });
        circle.on('pointerleave', () => {
            circle.radius(POLYROOM_EDIT_RADIUS);
            document.getElementById('canvasDiv')!.style.cursor = 'auto';
        });

        circle.on('dragstart', () => {
            const n = getPolyRoomEditNode();
            _polyRoomEditPreDragPoints = n ? n.points().slice() : null;
        });
        circle.on('dragmove', () => movePolyRoomEditPoint(circle));
        circle.on('dragend', () => commitPolyRoomEditPoint());

        layerSelectionBox.add(circle);
    }

    /* Body drag of the polyRoom carries the circles along. */
    node.on('dragmove.polyRoomEdit', refreshPolyRoomEditPointPositions);

    layerSelectionBox.draw(); /* sync draw keeps the hit graph current even when rAF is throttled */
}

function refreshPolyRoomEditPointPositions() {
    const node = getPolyRoomEditNode();
    if (!node) return;
    const t = node.getAbsoluteTransform(stage);
    const pts = node.points();
    layerSelectionBox.find('.' + POLYROOM_EDIT_CIRCLE_NAME).forEach(circle => {
        const i = circle.data_pointIndex;
        if (typeof i !== 'number') return;
        circle.position(t.point({ x: pts[i], y: pts[i + 1] }));
    });
}

function movePolyRoomEditPoint(circle: KonvaCircleLike) {
    const node = getPolyRoomEditNode();
    if (!node) return;
    const inv = node.getAbsoluteTransform(stage).copy().invert();
    const local = inv.point(circle.position());
    const pts = node.points().slice();
    const index = circle.data_pointIndex;
    if (typeof index !== 'number') return;
    pts[index] = local.x;
    pts[index + 1] = local.y;
    node.points(pts);
}

function commitPolyRoomEditPoint() {
    const node = getPolyRoomEditNode();
    if (!node) return;

    if (polylineSelfIntersects(node.points(), { closed: true })) {
        if (_polyRoomEditPreDragPoints) node.points(_polyRoomEditPreDragPoints);
        _polyRoomEditPreDragPoints = null;
        refreshPolyRoomEditPointPositions();
        alertDialog('Polyline intersects itself', 'Room outlines cannot cross themselves. The point was moved back.');
        return;
    }
    _polyRoomEditPreDragPoints = null;

    const pts = node.points().slice();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i += 2) {
        minX = Math.min(minX, pts[i]); maxX = Math.max(maxX, pts[i]);
        minY = Math.min(minY, pts[i + 1]); maxY = Math.max(maxY, pts[i + 1]);
    }
    if (minX !== 0 || minY !== 0) {
        /* New origin = the local bbox-min point mapped through the node's transform, so
         * rotated polyRooms renormalize without the shape moving on screen. */
        const newOrigin = node.getTransform().point({ x: minX, y: minY });
        for (let i = 0; i < pts.length; i += 2) {
            pts[i] -= minX;
            pts[i + 1] -= minY;
        }
        node.points(pts);
        node.position(newOrigin);
    }

    /* Keep attrs.width/height in sync so updateRoomObjFromTrNode's rooms-branch read is real. */
    node.width(maxX - minX);
    node.height(maxY - minY);

    const item = roomObjItemsMap.get(node.id());
    if (item) {
        item.x = round(((node.x() - pxOffset) / scale) + activeRoomX);
        item.y = round(((node.y() - pyOffset) / scale) + activeRoomY);
        item.points = pts.map(p => p / scale);
        item.width = round((maxX - minX) / scale);
        item.height = round((maxY - minY) / scale);
    }

    updateShading(node);
    refreshPolyRoomEditPointPositions();
    tr.nodes(tr.nodes()); /* re-fit the transformer box to the new outline */
    updateFormatDetails(node.id());
    canvasToJson();
}

function applyPolyRoomEditZoomScale() {
    const invZoom = 1 / (zoomScaleX || 1);
    layerSelectionBox.find('.' + POLYROOM_EDIT_CIRCLE_NAME).forEach(c => c.scale({ x: invZoom, y: invZoom }));
}

/* Polyline self-intersection test. opts: closed, ignoreEndpointTouches (default true). */
function polylineSelfIntersects(points: number[], opts: { closed?: boolean; ignoreEndpointTouches?: boolean; eps?: number } = {}) {
    const {
        closed = false,
        ignoreEndpointTouches = true,
        eps = 1e-9,
    } = opts;

    const n = (points.length / 2) | 0;
    if (n < 4) return false;

    const segCount = closed ? n : (n - 1);
    if (segCount < 2) return false;

    const eq = (x1: number, y1: number, x2: number, y2: number) => Math.abs(x1 - x2) <= eps && Math.abs(y1 - y2) <= eps;

    const orient = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => {
        const v = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (Math.abs(v) <= eps) return 0;
        return v > 0 ? 1 : -1;
    };

    const onSeg = (ax: number, ay: number, bx: number, by: number, px: number, py: number) =>
        px >= Math.min(ax, bx) - eps && px <= Math.max(ax, bx) + eps &&
        py >= Math.min(ay, by) - eps && py <= Math.max(ay, by) + eps;

    const isEndpointOf = (ax: number, ay: number, bx: number, by: number, px: number, py: number) => eq(px, py, ax, ay) || eq(px, py, bx, by);

    const pointOnSegmentInterior = (ax: number, ay: number, bx: number, by: number, px: number, py: number) =>
        onSeg(ax, ay, bx, by, px, py) && !isEndpointOf(ax, ay, bx, by, px, py);

    // If segments intersect, return:
    // - null if no intersection
    // - {type:'point', x, y} if they intersect at a point
    // - {type:'overlap'} if they overlap colinearly
    function segmentIntersection(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number)
        : ({ type: 'overlap' } | ({ type: 'point' } & GeometryPoint) | null) {
        const o1 = orient(ax, ay, bx, by, cx, cy);
        const o2 = orient(ax, ay, bx, by, dx, dy);
        const o3 = orient(cx, cy, dx, dy, ax, ay);
        const o4 = orient(cx, cy, dx, dy, bx, by);

        // Colinear case
        if (o1 === 0 && o2 === 0 && o3 === 0 && o4 === 0) {
            // bounding box overlap
            const minAx = Math.min(ax, bx), maxAx = Math.max(ax, bx);
            const minAy = Math.min(ay, by), maxAy = Math.max(ay, by);
            const minCx = Math.min(cx, dx), maxCx = Math.max(cx, dx);
            const minCy = Math.min(cy, dy), maxCy = Math.max(cy, dy);

            const overlap =
                maxAx + eps >= minCx && maxCx + eps >= minAx &&
                maxAy + eps >= minCy && maxCy + eps >= minAy;

            return overlap ? { type: "overlap" } : null;
        }

        // Any intersection/touching
        const intersects =
            (o1 !== o2 && o3 !== o4) ||
            (o1 === 0 && onSeg(ax, ay, bx, by, cx, cy)) ||
            (o2 === 0 && onSeg(ax, ay, bx, by, dx, dy)) ||
            (o3 === 0 && onSeg(cx, cy, dx, dy, ax, ay)) ||
            (o4 === 0 && onSeg(cx, cy, dx, dy, bx, by));

        if (!intersects) return null;

        // Compute intersection point for non-parallel lines (best-effort)
        const rX = bx - ax, rY = by - ay;
        const sX = dx - cx, sY = dy - cy;
        const denom = rX * sY - rY * sX;

        if (Math.abs(denom) <= eps) {
            // parallel-ish touch; point is sufficient for endpoint filtering
            return { type: "point", x: cx, y: cy };
        }

        const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
        return { type: "point", x: ax + t * rX, y: ay + t * rY };
    }

    const getPt = (idx: number) => [points[2 * idx], points[2 * idx + 1]];

    for (let i = 0; i < segCount; i++) {
        const i2 = closed ? ((i + 1) % n) : (i + 1);
        const [ax, ay] = getPt(i);
        const [bx, by] = getPt(i2);

        for (let j = i + 1; j < segCount; j++) {
            // Skip adjacent segments that share an endpoint
            if (j === i) continue;
            if (j === i + 1) continue;
            if (closed && i === 0 && j === segCount - 1) continue; // first and last are adjacent only when closed

            const j2 = closed ? ((j + 1) % n) : (j + 1);
            const [cx, cy] = getPt(j);
            const [dx, dy] = getPt(j2);

            const hit = segmentIntersection(ax, ay, bx, by, cx, cy, dx, dy);
            if (!hit) continue;

            if (!ignoreEndpointTouches) return true;
            if (hit.type === "overlap") return true;

            // Ignore only if the intersection point is an endpoint of BOTH segments
            const pIsEndpointAB = isEndpointOf(ax, ay, bx, by, hit.x, hit.y);
            const pIsEndpointCD = isEndpointOf(cx, cy, dx, dy, hit.x, hit.y);
            if (pIsEndpointAB && pIsEndpointCD) continue;

            // If it hits interior of either segment, count it
            if (pointOnSegmentInterior(ax, ay, bx, by, hit.x, hit.y)) return true;
            if (pointOnSegmentInterior(cx, cy, dx, dy, hit.x, hit.y)) return true;

            return true; // fallback
        }
    }

    return false;
}

function select2Points() {
    measuringToolOn(false);
    resetBackgroundImageFloorSettings();
    document.getElementById('canvasDiv')!.style.cursor = "crosshair";
    tr.nodes([]);
    enableCopyDelBtn();
    isSelectingTwoPointsOn = true;
    select2PointsRect.show();
    updateModeStatusBadge();
}

function measuringToolOn(event: boolean | Event = true) {
    let turnOn;
    tr.nodes([]);

    enableCopyDelBtn();
    if (typeof event === 'boolean') {
        turnOn = event;
    }
    else {
        turnOn = event.target instanceof HTMLInputElement && event.target.checked;
    }

    if (turnOn && mobileDevice === 'RoomOS') {
        hideMeasuringTool();
    }

    if (isSelectingTwoPointsOn && !isMeasuringToolOn && turnOn === true) {
        alert('Measuring Tool not allowed at this step. Use Select 2 Points button.');
        document.querySelector<HTMLInputElement>('#measureTool')!.checked = false;
        return;
    }

    if (movingBackgroundImage) {
        alert('Measuring Tool not allowed at this step. Toggle off Move Room Floor Plan.');
        document.querySelector<HTMLInputElement>('#measureTool')!.checked = false;
        return;
    }

    if (turnOn) {
        if (isWallBuilderOn) wallBuilderOn(false);
        if (isWallWriterOn2) wallBuilderOn2(false);
        if (isPolyBuilderOn) polyBuilderOn(false);
        document.getElementById('canvasDiv')!.style.cursor = "crosshair";
        tr.nodes([]);
        isMeasuringToolOn = true;
        isSelectingTwoPointsOn = true;
        select2PointsRect.show();
        document.querySelector<HTMLInputElement>('#measureTool')!.checked = true;
        toggleMoreMenu('close')

    } else {
        hideMeasuringTool();
        document.querySelector<HTMLInputElement>('#measureTool')!.checked = false;
    }

    updateModeStatusBadge();
}

function hideSimplePathEditorId(hide = true) {
    if (!simplePathEditorId) return;
    let node = stage.findOne('#' + simplePathEditorId);
    if (node) {
        if (hide) {
            node.hide();
        }
        else {
            node.show();
        }

    }
}

/* idOverride: optional uuid; when supplied, use it and write it back to #itemId so the close-path updateItem() targets the right node. Used by insertItemFromMenu() right after a fresh pathShape insert. */
function simplePathEditor(idOverride?: string) {
    let id = (typeof idOverride === 'string' && idOverride)
        ? idOverride
        : document.getElementById('itemId')!.innerText;

    let node = stage.findOne('#' + id);
    if (node) {
        node.hide();
        simplePathEditorId = id;
        document.getElementById('itemId')!.innerText = id;
    } else {
        alert('item.id not found');
    }

    polyBuilderOn(true, 'customPathEditor');
}

/* Fresh-pathShape chooser (reuses the shared roleSelectionDialog, same pattern as
 * openCertifiedDisplayDialog): Draw Simple Path (poly builder) vs. the Path
 * Editor (opened in Draw mode). Shown only on first insert. */
function openPathShapeDrawChooser(uuid: string) {
    const dialogHeader = document.getElementById('headerRoleSelection');
    const chooserDialog = document.querySelector<HTMLDialogElement>('#roleSelectionDialog');
    const innerDiv = document.getElementById('roleSelection');

    if (!dialogHeader || !chooserDialog || !innerDiv) {
        openSvgPathEditor(uuid, 'draw');
        return;
    }

    dialogHeader.innerText = 'How do you want to draw the path?';
    innerDiv.innerHTML = '';

    [
        { label: 'Open Path Editor Mode', action: () => openSvgPathEditor(uuid, 'draw') },
        { label: 'Draw Simple Path on Room Canvas', action: () => simplePathEditor(uuid) },
    ].forEach(opt => {
        const buttonDiv = document.createElement('div');
        const button = document.createElement('button');
        const buttonLabel = document.createElement('span');

        buttonLabel.innerText = opt.label;
        buttonLabel.classList.add('roleSelectButtonLabel');
        buttonLabel.style.margin = 'auto';

        button.classList.add('roleSelectButton');
        button.appendChild(buttonLabel);

        innerDiv.appendChild(buttonDiv);
        buttonDiv.appendChild(button);

        button.onclick = () => {
            chooserDialog.close();
            opt.action();
        };
    });

    chooserDialog.showModal();
}

/* Open the lazy-loaded VRC SVG Path Editor (js/pathEditor/) for a pathShape.
 * The editor works in item-local meters; this glue converts room units on the way in
 * (item x/y/rotation, labelField JSON scale, background image rect) and writes the
 * result back through the same Details-field + updateItem() pipeline the simple
 * builder uses, with rotation and JSON scale baked into the returned coordinates.
 * startMode 'draw' (fresh inserts — blank canvas, click to place points) or
 * 'edit' (default — reopening an existing shape). */
function openSvgPathEditor(idOverride?: string, startMode?: 'draw' | 'edit') {
    const id = (typeof idOverride === 'string' && idOverride)
        ? idOverride
        : document.getElementById('itemId')!.innerText;

    const node = stage.findOne('#' + id);
    const item = roomObjItemsMap.get(id) || roomObj.items.find(i => i.id === id);
    if (!node || !item || item.data_deviceid !== 'pathShape') return;

    document.getElementById('itemId')!.innerText = id;
    tr.nodes([node]);
    enableCopyDelBtn();
    updateFormatDetails(id); /* populate every Details field so the close-path updateItem() carries the item's current values */

    const toM = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
    const lbl = parsePathShapeLabelFieldJson(item);
    const labelStr = String(item.data_labelField || '');

    let scaleX = 1, scaleY = 1;
    const sm = labelStr.match(/"scale"\s*:\s*\[\s*([\-0-9.]+)\s*,\s*[\-0-9.]+\s*,\s*([\-0-9.]+)\s*\]/);
    if (sm) { scaleX = Number(sm[1]) || 1; scaleY = Number(sm[2]) || 1; }

    let background: PathEditorBackground | null = null;
    const bgNode = getKonvaBackgroundImageFloor();
    const image = bgNode?.image();
    if (image && roomObj.backgroundImage) {
        const bg = roomObj.backgroundImage;
        background = {
            image,
            xM: (Number(bg.x) || 0) * toM,
            yM: (Number(bg.y) || 0) * toM,
            wM: (Number(bg.width) || 0) * toM,
            hM: (Number(bg.height) || 0) * toM,
            rotationDeg: Number(bg.rotation) || 0,
            opacity: (bg.opacity != null) ? Number(bg.opacity) / 100 : 0.5, /* transparencySlider is 0-100 */
        };
    }

    /* Zoomed into a Room Part: fit the view to it; grey band for default walls, light blue outline for polyRoom / walls-removed parts. */
    let roomPartCtx: Partial<Pick<PathEditorOptions,
        'roomWM' | 'roomLM' | 'roomOffsetXM' | 'roomOffsetYM' | 'wallStyle' | 'roomPolyM'>> = {};
    if (isActiveRoomPart && activeRoomPartItem) {
        roomPartCtx = {
            roomWM: (Number(activeRoomWidth) || 0) * toM,
            roomLM: (Number(activeRoomLength) || 0) * toM,
            roomOffsetXM: (Number(activeRoomX) || 0) * toM,
            roomOffsetYM: (Number(activeRoomY) || 0) * toM,
            wallStyle: (activeRoomPartItem.data_deviceid === 'boxRoomPart'
                && !(isRecord(activeRoomPartItem.data_workspace) && activeRoomPartItem.data_workspace.removeDefaultWalls))
                ? 'walls' : 'line',
        };
        if (activeRoomPartItem.data_deviceid === 'polyRoom'
            && Array.isArray(activeRoomAbsPoints) && activeRoomAbsPoints.length >= 3) {
            roomPartCtx.roomPolyM = activeRoomAbsPoints.map(p => ({ x: p.x * toM, y: p.y * toM }));
        }
    }

    loadScriptOnce(VRC.constants.SCRIPT_PATH_EDITOR).then(() => {
        return window.VRC.pathEditor!.open({
            path: lbl.path,
            startMode: startMode,
            scaleX: scaleX,
            scaleY: scaleY,
            rotationDeg: Number(item.rotation) || 0,
            anchorXM: (Number(item.x) || 0) * toM,
            anchorYM: (Number(item.y) || 0) * toM,
            background: background,
            roomWM: (Number(roomObj.room.roomWidth) || 8) * toM,
            roomLM: (Number(roomObj.room.roomLength) || 6) * toM,
            ...roomPartCtx,
            onClose: (res) => {
                if (!res) return;
                document.querySelector<HTMLInputElement>('#itemX')!.value = String(round(res.centerXM / toM - activeRoomX));
                document.querySelector<HTMLInputElement>('#itemY')!.value = String(round(res.centerYM / toM - activeRoomY));
                document.querySelector<HTMLInputElement>('#itemRotation')!.value = '0';
                document.querySelector<HTMLInputElement>('#labelPath')!.value = res.path;
                /* Scale was baked into the returned coordinates — strip any "scale" key from
                 * the label JSON so combinePathShapeLabel() doesn't re-apply it on render. */
                const lblInput = document.querySelector<HTMLInputElement>('#labelField')!;
                const jsonPart = /{.*}/.exec(lblInput.value);
                if (jsonPart) {
                    try {
                        const obj: unknown = JSON.parse(jsonPart[0]);
                        if (isRecord(obj) && 'scale' in obj) {
                            delete obj.scale;
                            const textPart = lblInput.value.replace(/{.*?}/g, '').trim();
                            lblInput.value = (textPart + (Object.keys(obj).length ? JSON.stringify(obj) : '')).trim();
                        }
                    } catch { /* unparseable JSON — leave the label untouched */ }
                }
                updateItem();
            },
        });
    }).then(() => {
        let mainHtml = `<li>Draw a path with lines or curved lines.</li>
        <li>Set curve control points after drawing in Edit mode.</li>
        <li>Lines cannot intersect within a single shape. Use 'Add a Hole' from Draw Mode to cut a hole out of a closed shape.</li>
        <li>Close the path when done.</li>
        <li>Path shape units are always in meters.</li>
        <li>The room walls and any floor plan background image are imported for reference.</li>
        <li>Click 'Close' when done.</li>`
            ;
        alertDialog('Path Editor', mainHtml, 'pathEditor');
    }).catch(() => {
        alertDialog('Path Editor', 'Could not load the path editor module. Please refresh the page and try again.');
    });
}

/* Open the lazy-loaded VRC Window Editor (js/windowEditor/) for a wallCustomWindow.
 * The editor works in meters, like the Path Editor; this glue converts room units on
 * the way in/out and writes the result back through the Details-field + updateItem()
 * pipeline (Wall Height into the existing #itemVheight field, the window list into the
 * hidden #customWindowsData JSON mirror updateItem() reads). */
function openWindowEditor(idOverride?: string) {
    const id = (typeof idOverride === 'string' && idOverride)
        ? idOverride
        : document.getElementById('itemId')!.innerText;

    const node = stage.findOne('#' + id);
    const item = roomObjItemsMap.get(id) || roomObj.items.find(i => i.id === id);
    if (!node || !item || item.data_deviceid !== 'wallCustomWindow') return;

    document.getElementById('itemId')!.innerText = id;
    tr.nodes([node]);
    enableCopyDelBtn();
    updateFormatDetails(id);

    const toM = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
    const wallLengthM = (Number(item.height) || 0) * toM;
    const ceilingFallback = Number(activeRoomHeight())
        || (defaultWallHeight * (roomObj.unit === 'feet' ? 3.28084 : 1));
    const wallHeightM = (Number(item.data_vHeight) || ceilingFallback) * toM;

    const windowsM: WindowEditorOpening[] = [];
    const legacyOpenings: unknown[] = [];
    const sourceOpenings: unknown[] = Array.isArray(item.data_customWindows) ? item.data_customWindows : [];
    for (const opening of sourceOpenings) {
        if (!isRecord(opening) || typeof opening.id !== 'string' ||
            (opening.type !== 'window' && opening.type !== 'windowFrame' && opening.type !== 'doorFrame')) {
            legacyOpenings.push(opening);
            continue;
        }
        windowsM.push({
            id: opening.id,
            type: opening.type,
            distFromLeft: (Number(opening.distFromLeft) || 0) * toM,
            width: (Number(opening.width) || 0) * toM,
            height: (Number(opening.height) || 0) * toM,
            baseZ: (Number(opening.baseZ) || 0) * toM,
            data_fill: typeof opening.data_fill === 'string' ? opening.data_fill : undefined,
            data_opacity: typeof opening.data_opacity === 'number' || typeof opening.data_opacity === 'string'
                ? opening.data_opacity : undefined,
        });
    }

    const toRoomUnits = (res: WindowEditorResult): unknown[] => [
        ...res.windows.map(w => {
            const out: WindowEditorOpening = {
                id: w.id,
                type: w.type,
                distFromLeft: round(w.distFromLeft / toM),
                width: round(w.width / toM),
                height: round(w.height / toM),
                baseZ: round(w.baseZ / toM),
            };
            if (w.type === 'window') {
                out.data_fill = w.data_fill;
                out.data_opacity = w.data_opacity;
            }
            return out;
        }),
        ...legacyOpenings,
    ];

    loadScriptOnce(VRC.constants.SCRIPT_WINDOW_EDITOR).then(() => {
        return window.VRC.windowEditor!.open({
            wallLengthM: wallLengthM,
            wallHeightM: wallHeightM,
            windows: windowsM,
            unit: roomObj.unit,
            /* Each settled edit, so an open Workspace Designer view tracks the wall while the
             * editor is still up. Deliberately NOT updateItem(): that rebuilds the node and
             * spends an undo step, and a session in here is meant to be one step. Writing the
             * item and the node directly is enough, since the WD export reads roomObj and the
             * 2D sceneFunc reads the node's own data_customWindows at draw time. */
            onChange: (res) => {
                if (!res || !isWorkspaceViewOpen()) return;
                const live = roomObjItemsMap.get(id) || roomObj.items.find(i => i.id === id);
                if (!live) return;
                const liveNode = stage.findOne('#' + id);
                const windowsOut = toRoomUnits(res);
                live.data_vHeight = round(res.wallHeightM / toM);
                live.data_customWindows = windowsOut;
                if (liveNode) {
                    liveNode.data_customWindows = structuredClone(windowsOut);
                    liveNode.getLayer()?.batchDraw();
                }
                postMessageToWorkspace();
            },
            onClose: (res) => {
                if (!res) return;
                document.querySelector<HTMLInputElement>('#itemVheight')!.value = String(round(res.wallHeightM / toM));
                document.querySelector<HTMLInputElement>('#customWindowsData')!.value = JSON.stringify(toRoomUnits(res));
                updateItem();
            },
        });
    }).catch(() => {
        alertDialog('Window Editor', 'Could not load the window editor module. Please refresh the page and try again.');
    });
}

function polyBuilderOn(event: boolean | Event, mode: 'polyRoom' | 'customPathEditor' = 'polyRoom') {
    let turnOn;

    polyBuilderMode = mode; /* 'polyRoom' or 'customPathEditor' */
    tr.nodes([]);

    if (typeof event === 'boolean') {
        turnOn = event;
    }
    else {
        turnOn = event.target instanceof HTMLInputElement && event.target.checked;
    }

    if (turnOn) {


        polyBuilderRect.show();
        isPolyBuilderOn = true;
        document.getElementById('canvasDiv')!.style.cursor = "crosshair";

        let polyBuilderToolCheckbox = document.querySelector<HTMLInputElement>('#polyBuilderTool');

        if (polyBuilderToolCheckbox) {
            polyBuilderToolCheckbox.checked = true;

        }


        if (polyBuilderMode === 'customPathEditor') {
            let headerHtml = `<style="fontSize: large">Draw a Simple Path</b>`;
            let mainHtml = `<li>Draw a simple path using only straight lines.</li>
        <li>Lines cannot intersect. No holes are allowed.</li>
        <li>X & Y coordinates are center of object.</li>
        <li>Close the path when done.</li>
        <li>Path units are always in meters</li>
        <li>For more complex paths edit with the Path Editor.
        `
                ;
            alertDialog(headerHtml, mainHtml, 'simplePathEditor');

        } else if (polyBuilderMode === 'polyRoom') {
            let headerHtml = `<style="fontSize: large">Draw an Irregular Room</b>`;
            let mainHtml = `<li>Draw a simple path using only straight lines.</li>
        <li>Lines cannot intersect.</li>
        <li>Close the path when done.</li>`


            alertDialog(headerHtml, mainHtml);
        }


    } else {
        hideSimplePathEditorId(false);
        isPolyBuilderOn = false;
        wallBuilderConnectorLine.hide();
        polyBuilderRect.hide();
        document.getElementById('canvasDiv')!.style.cursor = "auto";

        polyBuilderMode = 'none';

        simplePathEditorId = '';

        let polyBuilderToolCheckbox = document.querySelector<HTMLInputElement>('#polyBuilderTool');

        if (polyBuilderToolCheckbox) {
            polyBuilderToolCheckbox.checked = false;
        }


        let polyBuilderConnectorLine = stage.find('#polyBuilderConnectorLine');

        polyBuilderConnectorLine.forEach(node => {
            if (node instanceof Konva.Line) node.points([]);
            node.destroy();
        });

        let polyBuilderNextLine = stage.find('#polyBuilderNextLine');

        polyBuilderNextLine.forEach(node => {
            if (node instanceof Konva.Line) node.points([]);
            node.destroy();
        });

        let polyCircles = stage.find('.polyBuilderCircle');

        polyCircles.forEach(node => {

            node.destroy();
        });
    }

    updateModeStatusBadge();
}

function hideMeasuringTool() {
    hideSelect2PointsShapes();
}

function hideSelect2PointsShapes() {
    select2PointsRect.hide();
    circleEnd.hide();
    circleStart.hide();
    distanceLine.hide();
    measuringToolLabel.hide();
    isSelectingTwoPointsOn = false;
    isMeasuringToolOn = false;
    document.querySelector<HTMLInputElement>('#measureTool')!.checked = false;
    document.getElementById('canvasDiv')!.style.cursor = "auto";
    updateModeStatusBadge();
}

/* Reset the 2 select points if the page is resized */
function clearSelect2Points() {
    if (isSelectingTwoPointsOn) {
        circleEnd.hide();
        circleStart.hide();
        distanceLine.hide();
        measuringToolLabel.hide();
        document.getElementById('canvasDiv')!.style.cursor = "auto";
    }
}

function registerPolygonBuilderPointerHandlers() {
    polyBuilderRect.on<PointerEvent>('pointerdown', function polyBuilderRectPointerDown(pointer) {

        let polyBuilderConnectorLine = findShapeToolLine('#polyBuilderConnectorLine');

        if (!polyBuilderConnectorLine) {
            polyBuilderConnectorLine = new Konva.Line({
                stroke: 'black',
                strokeWidth: 1,
                opacity: 1,
                id: 'polyBuilderConnectorLine',
                closed: false,
                fill: '#55555533',
                listening: false,
            });

            polyBuilderConnectorLine.points([]);
            layerSelectionBox.add(polyBuilderConnectorLine);
        }

        const canvasXY = convertMouseToCanvasPixel(pointer.evt.clientX, pointer.evt.clientY);
        let pointerX = canvasXY.canvasPixel.x;
        let pointerY = canvasXY.canvasPixel.y;

        let points = polyBuilderConnectorLine.clone().points();

        /* Shift held: lock this vertex horizontal/vertical from the previous one. */
        const constrained = constrainPolyPointToAxis(points, pointerX, pointerY, pointer.evt.shiftKey);
        pointerX = constrained.x;
        pointerY = constrained.y;

        points.push(pointerX, pointerY);

        if (!polylineSelfIntersects(points, { closed: false })) {

            polyBuilderConnectorLine.points(points);

            let newCircle = new Konva.Circle({
                x: pointerX,
                y: pointerY,
                radius: 3,
                stroke: 'black',
                fill: 'white',
                strokeWidth: 1,
                name: 'polyBuilderCircle',
            });

            layerSelectionBox.add(newCircle);


            if (points.length === 2) {
                newCircle.radius(5);
                setTimeout(() => {
                    newCircle.on('pointerover', function newCirclePointerOver(pointer) {
                        newCircle.radius(9);
                        newCircle.fill('yellow');
                    });

                    newCircle.on('pointerdown', finishPolyBuilder);
                }, 500);

                newCircle.on('pointerleave', function newCirclePointerOver(pointer) {
                    newCircle.radius(5);
                    newCircle.fill('white');
                });

            }

            let polyBuilderNextLine = findShapeToolLine('#polyBuilderNextLine');

            if (polyBuilderNextLine) {
                if (polylineSelfIntersects(points, { closed: true })) {
                    polyBuilderNextLine.fill('#6d04023e')
                } else {
                    polyBuilderNextLine.fill('#55555533')
                }
            }
        }
    });

    polyBuilderRect.on<PointerEvent>('pointermove', function polyBuilderRectPointerDown(pointer) {

        let polyBuilderConnectorLine = findShapeToolLine('#polyBuilderConnectorLine');

        if (!polyBuilderConnectorLine) return;

        const canvasXY = convertMouseToCanvasPixel(pointer.evt.clientX, pointer.evt.clientY);
        let pointerX = canvasXY.canvasPixel.x;
        let pointerY = canvasXY.canvasPixel.y;

        let polyBuilderNextLine = findShapeToolLine('#polyBuilderNextLine');



        if (!polyBuilderNextLine) {
            polyBuilderNextLine = new Konva.Line({
                stroke: 'black',
                opacity: 0.3,
                id: 'polyBuilderNextLine',
                strokeWidth: 1,
                closed: true,
                listening: false,
                dash: [10, 5, 10]
            });
            layerSelectionBox.add(polyBuilderNextLine);
        }

        polyBuilderNextLine.show();
        polyBuilderNextLine.zIndex(1);
        let points = polyBuilderConnectorLine.clone().points();

        /* Shift held: preview the axis-locked segment so it matches what a click will commit. */
        const constrained = constrainPolyPointToAxis(points, pointerX, pointerY, pointer.evt.shiftKey);
        points.push(constrained.x, constrained.y);

        if (!polylineSelfIntersects(points, { ignoreEndpointTouches: false })) {
            polyBuilderNextLine.points(points);
        }



    });
}

function registerMeasurePointerHandlers() {
    select2PointsRect.on('pointerdown', function select2PointsRectOnMousedown(mouse) {
        circleEnd.radius(3);
        circleStart.radius(3);
        applyMeasureToolZoomScale();

        /* RoomOS touch likes time for logMouseMovements() to update to canvasPixel.x/.y  */
        setTimeout(() => {
            distanceLine.hide();
            circleStart.show();
            circleEnd.hide();
            measuringToolLabel.hide();
            circleStart.x(canvasPixel.x);
            circleStart.y(canvasPixel.y);
        }, 1)

    });

    select2PointsRect.on('pointermove', function select2PointsRectOnMousemove(mouse) {

        // if (mobileDevice === 'RoomOS') return;

        if (circleStart.isVisible() && !(circleEnd.isVisible())) {
            if (isMeasuringToolOn) {
                measuringToolLabel.show();
            }

            let endX = canvasPixel.x;
            let endY = canvasPixel.y;
            if (isShiftKeyDown) {
                if (Math.abs(circleStart.x() - endX) > Math.abs(circleStart.y() - endY)) {
                    endY = circleStart.y();
                } else {
                    endX = circleStart.x();
                }
            }
            distanceLine.show();
            distanceLine.points([circleStart.x(), circleStart.y(), endX, endY]);

            if (mouseUnit.x < 0) {
                measuringToolLabel.x(pxOffset);
            }
            else if (mouseUnit.x > Number(roomObj.room.roomWidth)) {
                measuringToolLabel.x(pxOffset + Number(roomObj.room.roomWidth) * scale)
            } else {
                measuringToolLabel.x(endX);
            }

            if (mouseUnit.y > 0.1) {
                measuringToolLabel.y(endY - 25 / zoomScaleX);
            } else {
                measuringToolLabel.y(endY + 60 / zoomScaleX);
            }


            const distance = Math.sqrt((circleStart.x() - endX) ** 2 + (circleStart.y() - endY) ** 2);
            const lineDistance = round(distance / scale).toFixed(2);
            let txtUnit = 'ft';
            if (roomObj.unit === 'meters') {
                txtUnit = 'm';
            }
            measuringToolText.text(lineDistance + ' ' + txtUnit);
        }
    });

    select2PointsRect.on('pointerup', function select2PointsRectOnMouseup(event) {

        circleEnd.show();
        distanceLine.show();

        if (isMeasuringToolOn) {
            measuringToolLabel.show();
        }
        let endX = canvasPixel.x;
        let endY = canvasPixel.y;
        if (isShiftKeyDown) {
            if (Math.abs(circleStart.x() - endX) > Math.abs(circleStart.y() - endY)) {
                endY = circleStart.y();
            } else {
                endX = circleStart.x();
            }
        }
        circleEnd.x(endX);
        circleEnd.y(endY);

        distanceLine.points([circleStart.x(), circleStart.y(), endX, endY]);

        measuringToolLabel.x(endX);

        if (mouseUnit.x < 0) {
            measuringToolLabel.x(pxOffset);
        }
        else if (mouseUnit.x > Number(roomObj.room.roomWidth)) {
            measuringToolLabel.x(pxOffset + Number(roomObj.room.roomWidth) * scale)
        } else {
            measuringToolLabel.x(endX);
        }

        if (mouseUnit.y > 0.1) {
            measuringToolLabel.y(endY - 25 / zoomScaleX);
        } else {
            measuringToolLabel.y(endY + 60 / zoomScaleX);
        }

        let lineDistance = Math.sqrt((circleStart.x() - endX) ** 2 + (circleStart.y() - endY) ** 2);
        lineDistance = round(lineDistance / scale);
        let txtUnit = 'ft';
        if (roomObj.unit === 'meters') {
            txtUnit = 'm';
        }
        measuringToolText.text(lineDistance + ' ' + txtUnit);


        if (isSelectingTwoPointsOn && !isMeasuringToolOn) {
            document.querySelector<HTMLButtonElement>('#btnUpdateImageScale')!.disabled = false;
        }

    });
}
