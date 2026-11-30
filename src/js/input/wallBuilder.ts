/* Wall drawing and snapping at wall junctions. */

function setWallBuilderHelperDefaults() {
    lastWallBuilderNode.radius(3);
    beforeLastWallBuilderNode.radius(3);
    hingeNode.radius(3);
    degreeNode.radius(3);
    newStartNode.radius(3);
    newStartNode2.radius(3);
    newCornerNode.radius(3);
    lastWallBuilderNode.radius(3);
}

function changeWallBuilderWall(key: string) {

    let btnWallBuilderWall = document.querySelectorAll('.btnWallBuilderWall');

    btnWallBuilderWall.forEach(element => {
        element.classList.remove('wallBuilderWallSelected');
    });

    if (key === 's') {
        wallBuilderType = 'wallStd';
        wallBuilderConnectorLine.stroke('grey');
        wallBuilderConnectorLine.dash([]);
        wallBuilderLabelField = '';
        document.getElementById('btnWallBuilderStd')!.classList.add('wallBuilderWallSelected');
        document.getElementById('fillDiv2')!.style.display = '';
    }
    else if (key === 'w') {
        wallBuilderType = 'wallWindow';
        wallBuilderConnectorLine.stroke('#8993ff');
        wallBuilderLabelField = '';
        document.getElementById('btnWallBuilderWindow')!.classList.add('wallBuilderWallSelected');
        document.getElementById('fillDiv2')!.style.display = 'none';
    } else if (key === 'g') {
        wallBuilderType = 'wallGlass';
        wallBuilderConnectorLine.stroke('#ADD8E6');
        wallBuilderConnectorLine.dash([]);
        wallBuilderLabelField = '';
        document.getElementById('btnWallBuilderGlass')!.classList.add('wallBuilderWallSelected');
        document.getElementById('fillDiv2')!.style.display = 'none';
    } else if (key === 'c') {
        wallBuilderType = 'wallStd';
        wallBuilderConnectorLine.stroke('#5e3b50cc');
        wallBuilderConnectorLine.dash([]);
        wallBuilderLabelField = `{"color":"#9DD9F3", "opacity":"0.4"}`;
        document.getElementById('btnWallBuilderCustom')!.classList.add('wallBuilderWallSelected');
    }

}

function insertWallBasedOnPixelXY(startX: number, startY: number, endX: number, endY: number) {

    let x1 = ((startX - pxOffset) / scale) + activeRoomX;
    let y1 = ((startY - pyOffset) / scale) + activeRoomY;

    let x2 = ((endX - pxOffset) / scale) + activeRoomX;
    let y2 = ((endY - pyOffset) / scale) + activeRoomY;

    let rotation = lineAngleDegrees(x1, y1, x2, y2);

    lastWallBuilderRotation = rotation;

    let height = Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2);
    height = round(height);

    let width = (roomObj.unit === 'feet') ? 0.3048 : 0.1;

    let XY = findEndPointCoordinates(x2, y2, width / 2, rotation);

    const attrs: PlacedItemRecord = { id: crypto.randomUUID(), data_deviceid: wallBuilderType, x: XY.x, y: XY.y, rotation: rotation - 180, height: height, width: width, data_labelField: wallBuilderLabelField, data_layerId: getDefaultLayerForNewItems() };

    if (wallBuilderType === 'wallStd'){
        const opacityValue = document.querySelector<HTMLInputElement>('#itemOpacity2')!.value;
        if (opacityValue && opacityValue !== '1') {
            attrs.data_opacity = opacityValue;
        }
        const fillColor = document.querySelector<HTMLInputElement>('#itemFill2')!.value;
        if (fillColor && fillColor.toUpperCase() !== '#FFFFFF') {
            attrs.data_fill = fillColor.toUpperCase();
        }
    }

    wallCounter = wallCounter + 1;

    if (!isNaN(width) && width > 0.01 && !isNaN(height) && (height > 0.01)) {

        insertShapeItem(wallBuilderType, 'tables', attrs, attrs.id, false);

        roomObj.items.push(attrs);
        roomObjItemsMap.set(attrs.id, attrs);

        lastInsertedWallId = attrs.id;
        wallBuilderCreatedWallIds.push(attrs.id);
    }



}

function pointAtDistanceFromP2TowardP1(x1: number, y1: number, x2: number, y2: number, distance: number) {
    const dx = x1 - x2, dy = y1 - y2;
    const s = Math.hypot(dx, dy);
    if (s === 0) return null; // direction undefined if P1==P2
    const t = distance / s;
    return { x: x2 + dx * t, y: y2 + dy * t };
}

function lineAngleDegrees(x1: number, y1: number, x2: number, y2: number) {
    const dy = y2 - y1;
    const dx = x2 - x1;
    return (Math.atan2(dy, dx) * (180 / Math.PI)) - 90;
}

function findEndPointCoordinates(x1: number, y1: number, length: number, angleDegrees: number) {
    const angleRadians = (angleDegrees * (Math.PI / 180));
    const x2 = x1 + length * Math.cos(angleRadians);
    const y2 = y1 + length * Math.sin(angleRadians);

    return { x: x2, y: y2 };
}

/* convert a length in meters to Wall Builder canvas pixels (handles feet unit) */
function metersToWallBuilderPixels(meters: number) {
    let px = scale * meters;
    if (roomObj.unit === 'feet') px = px * 3.28084;
    return px;
}

/* project point (px,py) onto segment a-b; returns nearest point plus unclamped parameter t */
function projectPointOnSegment(px: number, py: number, a: GeometryPoint, b: GeometryPoint) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return { x: a.x, y: a.y, t: 0 };
    const t = ((px - a.x) * dx + (py - a.y) * dy) / len2;
    const tc = Math.max(0, Math.min(1, t));
    return { x: a.x + tc * dx, y: a.y + tc * dy, t: t };
}

/* build 4 virtual outer-wall snap segments from the room footprint (works whether default walls are shown or removed); see TECH_NOTES.md section 7 */
function getOuterWallSnapSegments() {
    if (!stage.findOne('#outsideWall') || isMultiRoomOverviewMode()) return [];
    if (activeRoomWidth === undefined || activeRoomLength === undefined ||
        !isFinite(activeRoomWidth) || !isFinite(activeRoomLength)) return [];

    let t = 0.115;
    if (roomObj.unit === 'feet') t = t * 3.28084;
    const ts = t * scale, ht = ts / 2;
    const w = activeRoomWidth * scale, h = activeRoomLength * scale;
    const oL = pxOffset - ts, oT = pyOffset - ts;
    const oR = pxOffset + w + ts, oB = pyOffset + h + ts;
    const iL = pxOffset, iT = pyOffset, iR = pxOffset + w, iB = pyOffset + h;

    return [
        { a: { x: oL, y: oT + ht }, b: { x: oR, y: oT + ht }, corners: [{ x: oL, y: oT }, { x: oR, y: oT }, { x: oR, y: iT }, { x: oL, y: iT }] },
        { a: { x: oL, y: oB - ht }, b: { x: oR, y: oB - ht }, corners: [{ x: oL, y: iB }, { x: oR, y: iB }, { x: oR, y: oB }, { x: oL, y: oB }] },
        { a: { x: oL + ht, y: oT }, b: { x: oL + ht, y: oB }, corners: [{ x: oL, y: oT }, { x: iL, y: oT }, { x: iL, y: oB }, { x: oL, y: oB }] },
        { a: { x: oR - ht, y: oT }, b: { x: oR - ht, y: oB }, corners: [{ x: iR, y: oT }, { x: oR, y: oT }, { x: oR, y: oB }, { x: iR, y: oB }] },
    ];
}

/* find the nearest existing wall to snap to; ends win over centerline. Returns {x,y,mode,node,corners,rotation,isOuter} or null */
function findWallBuilderSnap(px: number, py: number): WallBuilderSnapPoint | null {
    if (!snapToWallEnabled || isShiftKeyDown) return null; /* Shift takes full precedence: axis-lock wins */
    const endThreshold = metersToWallBuilderPixels(0.18);
    const lineThreshold = metersToWallBuilderPixels(0.10);
    let bestEnd: WallBuilderSnapPoint | null = null, bestEndDist = Infinity;
    let bestLine: WallBuilderSnapPoint | null = null, bestLineDist = Infinity;

    /* a,b = wall centerline endpoints; outlineCorners = polygon to highlight */
    function consider(a: GeometryPoint, b: GeometryPoint, node: KonvaDrawNode | null, outlineCorners: GeometryPoint[], isOuter: boolean, rotation: number) {
        const centerA = { x: a.x, y: a.y };
        const centerB = { x: b.x, y: b.y };
        const dA = Math.hypot(px - a.x, py - a.y);
        const dB = Math.hypot(px - b.x, py - b.y);
        if (dA <= endThreshold && dA < bestEndDist) { bestEndDist = dA; bestEnd = { x: a.x, y: a.y, mode: 'end', node, corners: outlineCorners, rotation, isOuter, centerA, centerB }; }
        if (dB <= endThreshold && dB < bestEndDist) { bestEndDist = dB; bestEnd = { x: b.x, y: b.y, mode: 'end', node, corners: outlineCorners, rotation, isOuter, centerA, centerB }; }

        const proj = projectPointOnSegment(px, py, a, b);
        const dL = Math.hypot(px - proj.x, py - proj.y);
        if (dL <= lineThreshold && proj.t > 0.02 && proj.t < 0.98 && dL < bestLineDist) {
            bestLineDist = dL;
            bestLine = { x: proj.x, y: proj.y, mode: 'line', node, corners: outlineCorners, rotation, isOuter, centerA, centerB };
        }
    }

    groupTables.getChildren().forEach(node => {
        const did = node.data_deviceid;
        if (!did || !did.startsWith('wall') || isWallChairs(did) || !node.isVisible()) return;
        if (lastInsertedWallId && node.id() === lastInsertedWallId) return;
        const corners = findFourCornersOfNode(node);
        if (!corners || corners.length < 4) return;
        const a = { x: (corners[0].x + corners[1].x) / 2, y: (corners[0].y + corners[1].y) / 2 };
        const b = { x: (corners[2].x + corners[3].x) / 2, y: (corners[2].y + corners[3].y) / 2 };
        consider(a, b, node, corners, false, node.rotation());
    });

    getOuterWallSnapSegments().forEach(seg => consider(seg.a, seg.b, null, seg.corners, true, 0));

    return bestEnd || bestLine;
}

/* Compute the mitered junction point for a wall meeting another wall at a corner.
 * Mirrors the live mid-chain miter math in the wallBuilderRect pointermove handler:
 *   - corner    = shared corner point
 *   - prevFar   = the OTHER wall's far centerline endpoint (sets the turn side)
 *   - wallRot   = lineAngleDegrees(prevFar -> corner) of the OTHER wall
 *   - tip       = the far end of the segment being drawn
 *   - width     = half wall thickness in canvas pixels
 * Returns {x,y} of the adjusted centerline point, or null when degenerate. */
function computeMiteredJunction(cornerX: number, cornerY: number, prevFarX: number, prevFarY: number, wallRot: number, tipX: number, tipY: number, width: number) {
    const newDegreePoint = pointAtDistanceFromP2TowardP1(prevFarX, prevFarY, cornerX, cornerY, width);
    if (!newDegreePoint) return null;

    const deg = getVectorAngleDegrees({ x: prevFarX, y: prevFarY }, { x: newDegreePoint.x, y: newDegreePoint.y }, { x: tipX, y: tipY });

    let factor = 1;
    if (deg > 89) factor = 1;
    else if (deg < -89) factor = -1;
    else if (deg >= 0) factor = -1;
    else factor = 1;

    const XY = findEndPointCoordinates(cornerX, cornerY, factor * width, wallRot);

    const endCorners = rightTriangleThirdPointFromHypotenuse(XY.x, XY.y, tipX, tipY, width);
    let endCornerXY;
    if (endCorners.length < 1) return null;
    else if (endCorners.length === 1) endCornerXY = endCorners[0];
    else if (deg < 0) endCornerXY = endCorners[0];
    else endCornerXY = endCorners[1];

    const newXYpoints = rightAnglePoint(XY.x, XY.y, endCornerXY.x, endCornerXY.y, width);
    if (!newXYpoints) return null;

    const chosen = (deg < 0) ? newXYpoints[1] : newXYpoints[0];
    if (!chosen || !('x' in chosen)) return null;
    return { x: chosen.x, y: chosen.y };
}

/* When the wall being drawn snaps its END onto an existing wall corner, return the
 * adjusted (mitered) end point so the drawn wall overlaps into the existing wall,
 * exactly like a mid-chain segment overlaps the previous segment. `tip` is the
 * drawn segment's start (its far end from the snap corner). Returns {x,y} or null. */
function computeWallBuilderEndMiter(snap: WallBuilderSnapPoint | null, tipX: number, tipY: number) {
    if (!snap || snap.mode !== 'end' || !snap.centerA || !snap.centerB) return null;

    const dA = Math.hypot(snap.x - snap.centerA.x, snap.y - snap.centerA.y);
    const dB = Math.hypot(snap.x - snap.centerB.x, snap.y - snap.centerB.y);
    const prevFar = dA >= dB ? snap.centerA : snap.centerB;

    let width = (roomObj.unit === 'feet') ? (3.28084 / 10) : 0.10;
    width = width / 2;
    width = scale * width * 0.97;

    const wallRot = lineAngleDegrees(prevFar.x, prevFar.y, snap.x, snap.y);

    return computeMiteredJunction(snap.x, snap.y, prevFar.x, prevFar.y, wallRot, tipX, tipY, width);
}

/* draw the yellow snap highlight: a 0.13 m square on the snap point, plus the wall outline when snapping along a wall */
function showWallBuilderSnapHighlight(snap: WallBuilderSnapPoint | null) {
    if (!snap) {
        wallSnapRect.hide();
        wallSnapOutline.hide();
        return;
    }
    const sizePx = metersToWallBuilderPixels(0.13);
    wallSnapRect.width(sizePx);
    wallSnapRect.height(sizePx);
    wallSnapRect.offsetX(sizePx / 2);
    wallSnapRect.offsetY(sizePx / 2);
    wallSnapRect.x(snap.x);
    wallSnapRect.y(snap.y);
    wallSnapRect.rotation(snap.rotation || 0);
    wallSnapRect.show();

    if (snap.mode === 'line' || snap.isOuter) {
        const pts: number[] = [];
        snap.corners.forEach(c => pts.push(c.x, c.y));
        wallSnapOutline.points(pts);
        wallSnapOutline.moveToTop();
        wallSnapOutline.show();
    } else {
        wallSnapOutline.hide();
    }
    wallSnapRect.moveToTop();
}

/* Snap to Wall toggle handler */
function snapToWallChange(e: Event) {
    snapToWallEnabled = e.target instanceof HTMLInputElement && e.target.checked;
    setItemForLocalStorage('snapToWallEnabled', snapToWallEnabled ? 'true' : 'false');
    if (!snapToWallEnabled) {
        wallBuilderSnapPoint = null;
        showWallBuilderSnapHighlight(null);
    }
}

function getVectorAngleDegrees(A: GeometryPoint, B: GeometryPoint, C: GeometryPoint) {

    const BA_x = A.x - B.x;
    const BA_y = A.y - B.y;
    const BC_x = C.x - B.x;
    const BC_y = C.y - B.y;

    const angleRadians = Math.atan2(BA_y * BC_x - BA_x * BC_y, BA_x * BC_x + BA_y * BC_y);
    const angleDegrees = angleRadians * 180 / Math.PI;

    return angleDegrees;
}

function rightTriangleThirdPointFromHypotenuse(x1: number, y1: number, x2: number, y2: number, L: number, eps = 1e-12) {
    const dx = x2 - x1, dy = y2 - y1;
    const d = Math.hypot(dx, dy);           // hypotenuse length

    if (d < eps) return [];                 // degenerate hypotenuse
    if (L <= 0) return [];                  // invalid length
    if (L > d + eps) return [];             // impossible: leg longer than hypotenuse

    // |P1P3| = R, derived from Pythagoras: d^2 = R^2 + L^2
    const R2 = d * d - L * L;
    if (R2 < -eps) return [];               // impossible (numerical safety)
    const R = Math.sqrt(Math.max(0, R2));

    // Circle-circle intersection:
    // c1=(x2,y2), r1=L ; c0=(x1,y1), r0=R
    const r0 = R, r1 = L;

    // Check for non-intersection / containment
    if (d > r0 + r1 + eps) return [];               // too far apart
    if (d < Math.abs(r0 - r1) - eps) return [];     // one inside the other

    // a = distance from c0 to the line-of-centers projection point
    const a = (r0 * r0 - r1 * r1 + d * d) / (2 * d);
    const h2 = r0 * r0 - a * a;

    // Base point along the line from c0 to c1
    const xBase = x1 + (a * dx) / d;
    const yBase = y1 + (a * dy) / d;

    if (Math.abs(h2) <= eps) {
        // tangent: one solution
        return [{ x: xBase, y: yBase }];
    }

    const h = Math.sqrt(Math.max(0, h2));

    // Perpendicular unit vector to (dx,dy)
    const ux = -dy / d;
    const uy = dx / d;

    const p3a = { x: xBase + h * ux, y: yBase + h * uy };
    const p3b = { x: xBase - h * ux, y: yBase - h * uy };

    return [p3a, p3b];
}

function rightAnglePoint(x1: number, y1: number, x2: number, y2: number, d: number): [GeometryPoint, GeometryPoint] | null {
    // Vector AB
    const dx = x2 - x1;
    const dy = y2 - y1;

    const len = Math.hypot(dx, dy);
    if (len === 0) return null;

    // Unit vector along AB
    const ux = dx / len;
    const uy = dy / len;

    // Perpendicular unit vectors
    const px1 = -uy;
    const py1 = ux;

    const px2 = uy;
    const py2 = -ux;

    // Two possible right-angle points
    const C1 = {
        x: x1 + px1 * d,
        y: y1 + py1 * d
    };

    const C2 = {
        x: x1 + px2 * d,
        y: y1 + py2 * d
    };

    return [C1, C2];
}

function wallBuilderRestart() {
    hingeNode.hide();
    newStartNode.hide();
    newStartNode2.hide();
    newCornerNode.hide();
    wallBuilderConnectorLine.hide();
    beforeLastWallBuilderNode.hide();
    lastWallBuilderNode.x(-1000);
    lastWallBuilderNode.hide();
    wallBuilderWritingState = 'none';
    wallBuilderLineArray.points([]);
    wallBuilderSnapPoint = null;
    wallBuilderStartSnap = null;
    lastInsertedWallId = null;
    showWallBuilderSnapHighlight(null);
    document.getElementById('canvasDiv')!.style.cursor = "crosshair";
    document.querySelector<HTMLButtonElement>('#btnNextWallBuilderSegment')!.disabled = true;
}

function undoLastWallBuilderWall() {
    if (!wallBuilderCreatedWallIds.length) return false;

    const id = wallBuilderCreatedWallIds.pop();
    const snapshot = wallBuilderCreatedWallStates.pop();
    const node = stage.findOne('#' + id);

    if (node) {
        tr.nodes([node]);
        deleteTrNodes();
    }

    if (snapshot) {
        wallBuilderWritingState = snapshot.state;
        lastWallBuilderNode.x(snapshot.lastX);
        lastWallBuilderNode.y(snapshot.lastY);
        beforeLastWallBuilderNode.x(snapshot.beforeX);
        beforeLastWallBuilderNode.y(snapshot.beforeY);
        lastWallBuilderRotation = snapshot.rotation;
        wallBuilderStartSnap = snapshot.startSnap || null;
    } else {
        wallBuilderWritingState = 'none';
        wallBuilderStartSnap = null;
    }

    lastInsertedWallId = wallBuilderCreatedWallIds.length
        ? wallBuilderCreatedWallIds[wallBuilderCreatedWallIds.length - 1]
        : null;

    wallBuilderConnectorLine.hide();
    hingeNode.hide();
    newStartNode.hide();
    newStartNode2.hide();
    newCornerNode.hide();
    showWallBuilderSnapHighlight(null);

    document.querySelector<HTMLButtonElement>('#btnNextWallBuilderSegment')!.disabled = wallBuilderCreatedWallIds.length === 0;

    layerSelectionBox.batchDraw();
    return true;
}

function wallBuilderRestart2() {
    let convert = true;

    if (convert) {
        const points = wallWriterConnectorLine2.points();

        points.splice(0, 2);

        for (let i = 0; i <= points.length - 4; i += 2) {
            const x1 = points[i];
            const y1 = points[i + 1];
            const x2 = points[i + 2];
            const y2 = points[i + 3];

            insertWallBasedOnPixelXY(x1, y1, x2, y2);

        }

        canvasToJson();



    } else {
        let newWall = wallWriterConnectorLine2.clone();
        newWall.draggable(true);
        if (newWall) {
            layerTransform.add(newWall);
        }
    }



    wallWriterConnectorLine2.hide();
    wallBuilderConnectorLine.hide();
    wallWriterConnectorLine2.points([]);
    lastWallBuilderNode.hide();
    lastWallBuilderNode.x(-1000);
    isWallWriterWriting = false;
}

function btnWallBuilderClicked() {
    wallBuilderOn(!isWallBuilderOn);
}

function wallBuilderOn(event: boolean | Event) {
    let turnOn;


    if (typeof event === 'boolean') {
        turnOn = event;
    }
    else {
        turnOn = event.target instanceof HTMLInputElement && event.target.checked;
    }



    lastWallBuilderNode.hide();

    let wallBuilderToolCheckBox = document.querySelector<HTMLInputElement>('#wallBuilderTool')

    if (turnOn) {

        if (isMeasuringToolOn || isSelectingTwoPointsOn) hideSelect2PointsShapes();

        document.getElementById('ContainerInputs')!.style.display = 'none';
        document.getElementById('wallBuilderDiv')!.style.display = '';

        wallBuilderRestart();
        wallBuilderCreatedWallIds = [];
        wallBuilderCreatedWallStates = [];

        wallBuilderRect.show();
        isWallBuilderOn = true;
        document.getElementById('canvasDiv')!.style.cursor = "crosshair";
        document.getElementById('btnWallBuilder')!.classList.add('active');

        if (wallBuilderToolCheckBox) {
            wallBuilderToolCheckBox.checked = true;
        }


        changeWallBuilderWall('s');

    } else {

        document.getElementById('ContainerInputs')!.style.display = '';
        document.getElementById('wallBuilderDiv')!.style.display = 'none';

        wallBuilderRestart();
        wallBuilderCreatedWallIds = [];
        wallBuilderCreatedWallStates = [];

        isWallBuilderOn = false;
        wallBuilderConnectorLine.hide();
        wallBuilderRect.hide();
        lastWallBuilderNode.x(-1000);
        document.getElementById('canvasDiv')!.style.cursor = "auto";
        document.getElementById('btnWallBuilder')!.classList.remove('active');

        if (wallBuilderToolCheckBox) {
            wallBuilderToolCheckBox.checked = false;
        }

    }

    updateModeStatusBadge();
}

function wallBuilderOn2(event: boolean | Event) {
    let turnOn;
    if (typeof event === 'boolean') {
        turnOn = event;
    }
    else {
        turnOn = event.target instanceof HTMLInputElement && event.target.checked;
    }
    lastWallBuilderNode.hide();

    let wallBuilderToolCheckBox2 = document.querySelector<HTMLInputElement>('#wallBuilderTool2')

    if (turnOn) {

        if (isMeasuringToolOn || isSelectingTwoPointsOn) hideSelect2PointsShapes();

        wallWriterRect2.show();
        isWallWriterOn2 = true;

        document.getElementById('canvasDiv')!.style.cursor = "crosshair";

        if (wallBuilderToolCheckBox2) {
            wallBuilderToolCheckBox2.checked = true;
        }
    } else {

        isWallWriterOn2 = false;
        wallWriterConnectorLine2.hide();
        wallWriterRect2.hide();

        document.getElementById('canvasDiv')!.style.cursor = "auto";

        if (wallBuilderToolCheckBox2) {
            wallBuilderToolCheckBox2.checked = false;
        }

    }

    updateModeStatusBadge();
}

function registerWallBuilderPointerHandlers() {
    wallBuilderRect.on<PointerEvent>('pointerdown', function wallBuilderRectPointerDown(pointer) {

        const canvasXY = convertMouseToCanvasPixel(pointer.evt.clientX, pointer.evt.clientY);
        let canvasX = canvasXY.canvasPixel.x;
        let canvasY = canvasXY.canvasPixel.y;

        let strokeWidth = scale * 0.1;
        if (roomObj.unit === 'feet') {
            strokeWidth = strokeWidth * 3.2808;
        }



        wallBuilderConnectorLine.strokeWidth(strokeWidth);

        wallBuilderLineArray.strokeWidth(strokeWidth);

        wallBuilderConnectorLine.hide();


        if (wallBuilderWritingState === 'firstNode' || wallBuilderWritingState === 'writing') {

            const preDrawState: WallBuilderSnapshot = {
                state: wallBuilderWritingState,
                lastX: lastWallBuilderNode.x(),
                lastY: lastWallBuilderNode.y(),
                beforeX: beforeLastWallBuilderNode.x(),
                beforeY: beforeLastWallBuilderNode.y(),
                rotation: lastWallBuilderRotation,
                startSnap: wallBuilderStartSnap,
            };

            let wallCountBeforeInsert = wallBuilderCreatedWallIds.length;

            wallBuilderWritingState = 'writing';
            wallBuilderStartSnap = null; /* the mitered start is baked into the inserted wall; later segments miter mid-chain */

            let points = wallBuilderConnectorLine.points();

            insertWallBasedOnPixelXY(points[0], points[1], points[2], points[3]);

            if (wallBuilderCreatedWallIds.length > wallCountBeforeInsert) {
                wallBuilderCreatedWallStates.push(preDrawState);
            }

            beforeLastWallBuilderNode.x(points[0]);
            beforeLastWallBuilderNode.y(points[1]);

            // beforeLastWallBuilderNode.show();

            lastWallBuilderNode.x(points[2]);
            lastWallBuilderNode.y(points[3]);
            //   lastWallBuilderNode.show();

            document.querySelector<HTMLButtonElement>('#btnNextWallBuilderSegment')!.disabled = false;

            canvasToJson();

        } else {


            setWallBuilderHelperDefaults();

            let startSnap = findWallBuilderSnap(canvasX, canvasY);
            if (startSnap) {
                canvasX = startSnap.x;
                canvasY = startSnap.y;
            }
            wallBuilderStartSnap = (startSnap && startSnap.mode === 'end') ? startSnap : null;

            lastWallBuilderNode.x(canvasX);
            lastWallBuilderNode.y(canvasY);
            //  lastWallBuilderNode.show();

            wallBuilderWritingState = 'firstNode';

            wallBuilderLineArray.points([canvasX, canvasY]);


        }

    });

    wallBuilderRect.on<PointerEvent>('pointermove', function wallBuilderRectPointerDown(pointer) {

        const canvasXY = convertMouseToCanvasPixel(pointer.evt.clientX, pointer.evt.clientY);
        let pointerX = canvasXY.canvasPixel.x;
        let pointerY = canvasXY.canvasPixel.y;

        let snap = findWallBuilderSnap(pointerX, pointerY);
        showWallBuilderSnapHighlight(snap);
        wallBuilderSnapPoint = snap;

        let snapped = !!snap;
        if (snap) {
            pointerX = snap.x;
            pointerY = snap.y;
        }

        if (wallBuilderWritingState === 'none') return;

        let lastX = lastWallBuilderNode.x();
        let lastY = lastWallBuilderNode.y();


        let adjLastX, adjLastY;

        let canvasXYNode;

        canvasXYNode = stage.findOne('#canvasNode');

        if (!canvasXYNode) {
            canvasXYNode = new Konva.Circle({
                x: 0,
                y: 0,
                radius: 3,
                fill: '#5e5c5cff',
                stroke: 'black',
                id: 'canvasNode',
                opacity: 0.5,
                listening: false,
            });
            layerSelectionBox.add(canvasXYNode);
            canvasXYNode.hide();
        }

        canvasXYNode.x(pointerX);
        canvasXYNode.y(pointerY);


        if (wallBuilderWritingState === 'writing') {
            let firstX = beforeLastWallBuilderNode.x();
            let firstY = beforeLastWallBuilderNode.y();

            //  wallBuilderLineArray.hide();
            wallBuilderConnectorLine.show();

            let width = (roomObj.unit === 'feet') ? (3.28084 / 10) : 0.10;
            width = width / 2;

            width = scale * width * 0.97;

            const newDegreePoint = pointAtDistanceFromP2TowardP1(firstX, firstY, lastX, lastY, width);
            if (!newDegreePoint) return;

            let deg = getVectorAngleDegrees({ x: firstX, y: firstY }, { x: newDegreePoint.x, y: newDegreePoint.y }, { x: pointerX, y: pointerY })

            let factor = 1;
            if (deg > 89) {
                factor = 1;
            }
            else if (deg < -89) {
                factor = -1;
            }
            else if (deg >= 0) {
                factor = -1;
            }
            else if (deg < 0) {
                factor = 1;
            }

            if (isShiftKeyDown && !snapped) {
                if (Math.abs(newDegreePoint.x - pointerX) > Math.abs(newDegreePoint.y - pointerY)) {
                    pointerY = newDegreePoint.y;
                } else {
                    pointerX = newDegreePoint.x;
                }
            }


            let XY = findEndPointCoordinates(lastX, lastY, factor * width, lastWallBuilderRotation);
            hingeNode.x(XY.x);
            hingeNode.y(XY.y);
            //  hingeNode.show();

            let endCorners = rightTriangleThirdPointFromHypotenuse(XY.x, XY.y, pointerX, pointerY, width);

            let endCornerXY;
            if (endCorners.length < 1) {
                return;
            }
            else if (endCorners.length === 1) {
                endCornerXY = endCorners[0];
            }
            else if (deg < 0) {
                endCornerXY = endCorners[0];
            } else {
                endCornerXY = endCorners[1];
            }

            newCornerNode.x(endCornerXY.x);
            newCornerNode.y(endCornerXY.y);
            //  newCornerNode.show();

            const newXYpoints = rightAnglePoint(XY.x, XY.y, endCornerXY.x, endCornerXY.y, width);
            if (!newXYpoints) return;

            let newXY1 = newXYpoints[0];

            let newXY2 = newXYpoints[1];

            newStartNode.x(newXY1.x)
            newStartNode.y(newXY1.y)
            // newStartNode.show();

            if (newXY2 && 'x' in newXY2) {
                newStartNode2.x(newXY2.x)
                newStartNode2.y(newXY2.y)
                //     newStartNode2.show();
            }


            if (deg < 0) {

                adjLastX = newXY2.x;
                adjLastY = newXY2.y;


                if (isShiftKeyDown && !snapped) {
                    if (Math.abs(adjLastX - pointerX) > Math.abs(adjLastY - pointerY)) {
                        pointerY = adjLastY;
                    } else {
                        pointerX = adjLastX;
                    }
                }

            } else {

                adjLastX = newXY1.x;
                adjLastY = newXY1.y;

                if (isShiftKeyDown && !snapped) {
                    if (Math.abs(adjLastX - pointerX) > Math.abs(adjLastY - pointerY)) {
                        pointerY = adjLastY;
                    } else {
                        pointerX = adjLastX;
                    }
                }
            }
        } else {

            adjLastX = lastX;
            adjLastY = lastY;

            /* Mitered start: the chain's first node snap-clicked onto an existing wall
             * end, so overlap into that wall exactly like a mid-chain start overlaps
             * the prior segment (same helper as the end miter; the pointer is the tip). */
            if (wallBuilderWritingState === 'firstNode' && wallBuilderStartSnap) {
                const miterStart = computeWallBuilderEndMiter(wallBuilderStartSnap, pointerX, pointerY);
                if (miterStart) {
                    adjLastX = miterStart.x;
                    adjLastY = miterStart.y;
                }
            }
        }


        if (isShiftKeyDown && !snapped) {
            if (Math.abs(lastX - pointerX) > Math.abs(lastY - pointerY)) {
                pointerY = adjLastY;
            } else {
                pointerX = adjLastX;
            }
        }

        let endX = pointerX;
        let endY = pointerY;

        /* Mitered end: when the drawn wall snaps its end onto an existing wall corner,
         * overlap into that wall just like a mid-chain start overlaps the prior segment. */
        if (snapped) {
            const miterEnd = computeWallBuilderEndMiter(snap, adjLastX, adjLastY);
            if (miterEnd) {
                endX = miterEnd.x;
                endY = miterEnd.y;
            }
        }

        wallBuilderConnectorLine.show();
        wallBuilderConnectorLine.points([adjLastX, adjLastY, endX, endY]);

    });
}

function registerWallWriterPointerHandlers() {
    wallWriterRect2.on<PointerEvent>('pointerdown', function wallBuilderRectPointerDown(pointer) {

        if (isWallWriterWriting) {
            wallBuilderRestart2();
        }

        isWallWriterWriting = true;
        const canvasXY = convertMouseToCanvasPixel(pointer.evt.clientX, pointer.evt.clientY);
        let canvasX = canvasXY.canvasPixel.x;
        let canvasY = canvasXY.canvasPixel.y;

        let strokeWidth = scale * 0.1;
        if (roomObj.unit === 'feet') {
            strokeWidth = strokeWidth * 3.2808;
        }

        // wallBuilderConnectorLine2.points([]);
        wallWriterConnectorLine2.points([]);

        wallWriterConnectorLine2.strokeWidth(strokeWidth);

        wallBuilderConnectorLine.strokeWidth(strokeWidth);



        wallWriterConnectorLine2.show();

        const wallNode = new Konva.Circle({
            x: canvasX,
            y: canvasY,
            radius: 0.5,
            stroke: 'black',
            strokeWidth: 1,
            name: 'nodeWallBuilder',

        });



        let x2 = ((wallNode.x() - pxOffset) / scale) + activeRoomX;
        let y2 = ((wallNode.y() - pyOffset) / scale) + activeRoomY;
        let points = wallWriterConnectorLine2.points();

        points.push(canvasX, canvasY);

        if (lastWallBuilderNode) {

            lastWallBuilderNode = wallNode;

            canvasToJson();

        } else {
            lastWallBuilderNode = wallNode;
            return;
        }

    });

    wallWriterRect2.on<PointerEvent>('pointermove', function wallBuilderRectPointerDown(pointer) {

        const canvasXY = convertMouseToCanvasPixel(pointer.evt.clientX, pointer.evt.clientY);
        let canvasX = canvasXY.canvasPixel.x;
        let canvasY = canvasXY.canvasPixel.y;

        let freeForm = true;

        if (freeForm) {

            let points = wallWriterConnectorLine2.points();

            points.push(canvasX, canvasY);

            wallWriterConnectorLine2.points(points);

            //  wallBuilderConnectorLine.show();

            let lastX = lastWallBuilderNode.x();
            let lastY = lastWallBuilderNode.y();

            //    wallBuilderConnectorLine.points([lastX, lastY, canvasX, canvasY]);
        } else {
            wallBuilderConnectorLine.show();

            let lastX = lastWallBuilderNode.x();
            let lastY = lastWallBuilderNode.y();
            wallBuilderConnectorLine.points([lastX, lastY, canvasPixel.x, canvasPixel.y]);
        }

    });
}
