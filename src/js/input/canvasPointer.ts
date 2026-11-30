/* Canvas pointer, pan, scroll and zoom interactions. */

function updateRotaterAnchor(anchor: KonvaTransformerAnchor) {
    if (anchor.name().startsWith('rotater')) {

        anchor.height(20);
        anchor.offsetY(10);
        anchor.width(20);
        anchor.offsetX(10);
        anchor.cornerRadius(anchor.width() / 2);
        anchor.stroke('lightblue');
        anchor.fill('');
        anchor.fillPatternImage(rotateImageObj);
        anchor.fillPatternOffset({ x: 0, y: 0 });

    }
}

function setMouseEventListeners() {

    document.addEventListener('pointerdown', (event) => {
        logMouseMovements(event);
    });

    document.addEventListener('pointermove', (event) => {
        logMouseMovements(event);
    });

    document.addEventListener('click', (event) => {
        logMouseMovements(event);
    });

    document.addEventListener('pointerup', (event) => {
        logMouseMovements(event);
    });


}

function logMouseMovements(event: Pick<MouseEvent, 'clientX' | 'clientY'>) {

    if (event.clientX) {
        mouse.x = event.clientX;
        mouse.y = event.clientY;
    }


    const location = convertMouseToCanvasPixel(mouse.x, mouse.y);

    canvasPixel.x = location.canvasPixel.x;
    canvasPixel.y = location.canvasPixel.y;
    mouseUnit.x = location.mouseUnit.x;
    mouseUnit.y = location.mouseUnit.y;
}

function convertMouseToCanvasPixel(mouseX: number, mouseY: number) {

    let canvas = document.getElementById('canvasDiv')!;
    let canvasDivBound = canvas.getBoundingClientRect();

    dx = scrollContainer.scrollLeft;
    dy = scrollContainer.scrollTop;


    const canvasPixel = {
        x: (mouseX - canvasDivBound.x + dx) / zoomScaleX,
        y: (mouseY - canvasDivBound.y + dy) / zoomScaleY,
    };

    let unitX = (canvasPixel.x - pxOffset) / scale + activeRoomX;
    let unitY = (canvasPixel.y - pxOffset) / scale + activeRoomY;

    const mouseUnit = { x: round(unitX), y: round(unitY) };

    return ({ mouseUnit, canvasPixel, mouse: { x: mouseX, y: mouseY } });
}

function windowResizeEventName() {

    let blurryDiv = document.getElementById('scroll-container')!;
    blurryDiv.classList.add('my-blurred-div');

    zoomInOut('reset');

    trNodesUuidToRoomObj();
    toggleMoreMenu('close');
    closeAllMenus();
    closeRightClickMenu();

    clearTimeout(resizeWindowTimer);

    resizeWindowTimer = setTimeout(function resizingCanvas() {
        drawRoom(false, false, true);

        setTimeout(() => {
            blurryDiv.classList.remove('my-blurred-div');
        }, 200);

        setTimeout(updatWallChairsOnResize, 100);
    }, 550);

}

function toggleSelectPan() {
    let button = document.getElementById('btnSelectPan')!;
    const icon = button.firstElementChild;
    if (!(icon instanceof HTMLElement)) return;
    if (icon.dataset.type === 'select') {
        icon.dataset.type = 'pan_tool';
        button.style.color = '';

        button.classList.remove('active');

        document.getElementById('canvasDiv')!.style.cursor = "auto";

        panScrollableOn = false;
        panRectangle.hide();

    } else {

        icon.dataset.type = 'select';
        //      button.style.color = 'var(--active)'
        button.classList.add('active');

        document.getElementById('canvasDiv')!.style.cursor = "grab";

        panScrollableOn = true;

        panRectangle.show();
    }
}

/*
    On touch devices if the browser is zoomed and the user is inselect mode on the canvas, it is possible
    to get stuck on the canvas and now way to scroll, touchmove or zoom out.  Clicking 4-6 times quickly on an iOS device
    will allow it set the proper web zoom.  No idea how this works on an android device.

    Only registers if:  !(mobileDevice === 'false' || mobileDevice === 'RoomOS')
*/
function countConsectiveTouches() {
    let timeBetweenTouches = 1000; /* in ms */
    let totalTouches = 6;

    touchConsecutiveCount = touchConsecutiveCount + 1;

    if (totalTouches < touchConsecutiveCount) {
        document.body.style.zoom = "100%";
        toggleSelectPan();
        touchConsecutiveCount = 0;
        alert('Toggle between Pan & Select activated after 4-6 quick clicks.');
    }
    clearTimeout(touchConsectiveCoutTimer);
    touchConsectiveCoutTimer = setTimeout(() => {
        touchConsecutiveCount = 0;
    }, timeBetweenTouches);
}

function addListeners(stage: KonvaStageLike) {

    let x1: number, y1: number;

    /* Make the stage container keyboard-focusable (tabIndex) so stage.container().focus() works for every click handler. */
    stage.container().tabIndex = 1;

    stage.on<MouseEvent | TouchEvent>('click tap', function stageOnDblclickDbltap(e) {


        if (!(mobileDevice === 'false' || mobileDevice === 'RoomOS' || mobileDevice === 'Tesla')) {
            countConsectiveTouches();
        }

        trNodesLength = tr.nodes().length;

        if (document.querySelector<HTMLInputElement>('#resizeBackgroundImageCheckBox')!.checked) return; /* exit out if resizing the background image */


        if (e.target.findAncestor('.layerTransform')) {
            /* For Konva.Label items (wdText) e.target is the inner Text/Tag (no data_deviceid); walk up to the labeled item (no-op for normal shapes). */
            e.target = resolveItemAncestor(e.target) ?? e.target;
            document.getElementById('tabItem')!.click();

            updateFormatDetails(e);
        }

    });

    stage.on('mousedown touchstart', function stageOnMousedownTouchstart(e) {

        /* Move keyboard focus to the canvas on EVERY interaction so Space fires Quick Add (not a previously-clicked button). preventScroll keeps the container from jumping. */
        stage.container().focus({ preventScroll: true });

        /* Canvas interaction re-arms polyRoom point-edit after an outside click hid it. */
        _polyRoomEditSuppressed = false;

        if (panScrollableOn || isSelectingTwoPointsOn || movingBackgroundImage || selectingOuterWall || isWallBuilderOn || isWallWriterOn2 || isPolyBuilderOn) {
            return;
        }

        /* polyRoom vertex circles handle their own drag; don't start a selection rectangle. */
        if (typeof e.target.name === 'function' && e.target.name() === POLYROOM_EDIT_CIRCLE_NAME) {
            return;
        }

        trNodesLength = tr.nodes().length;

        clearTimeout(rightClickTouchTimer);

        if (!(mobileDevice === 'false')) {
            rightClickTouchTimer = setTimeout(() => {
                createRightClickMenu();
            }, rightClickTouchTimerDelta);
        }

        if (e.target.findAncestor('.layerTransform')) {
            return;
        }


        e.evt.preventDefault();

        const position = stage.getPointerPosition();
        if (!position) return;
        x1 = position.x / zoomScaleX;
        y1 = position.y / zoomScaleY;

        selectionRectangle.width(0);
        selectionRectangle.height(0);
        selecting = true;



    });

    stage.on('mousemove touchmove', function stageOnMousemoveTouchmove(e) {

        if (!selecting) {
            return;
        }

        if (panScrollableOn || isSelectingTwoPointsOn || movingBackgroundImage || selectingOuterWall || isWallBuilderOn || isWallWriterOn2 || isPolyBuilderOn) {
            return;
        }

        e.evt.preventDefault();

        if (!(tr.nodes().length === 1 && tr.nodes()[0].id().startsWith('backgroundImageFloor'))) {

            tr.resizeEnabled(false);
        }

        trNodesLength = tr.nodes().length;

        const position = stage.getPointerPosition();
        if (!position) return;
        const x2 = position.x / zoomScaleX;
        const y2 = position.y / zoomScaleY;

        selectionRectangle.setAttrs({
            visible: true,
            x: Math.min(x1, x2) + dx / zoomScaleX,
            y: Math.min(y1, y2) + dy / zoomScaleY,
            width: Math.abs(x2 - x1),
            height: Math.abs(y2 - y1),
        });
    });

    stage.on('mouseup touchend', function stageOnMouseupTouchend(e) {


        canvasToJson();

        clearTimeout(rightClickTouchTimer);

        /* Refresh an open right-click menu only when the selection actually changed since it
         * was built (menu creation now self-selects the item under the pointer, so this
         * rarely fires — it replaces the old unconditional 500 ms rebuild). */
        setTimeout(() => {
            const menuEl = document.getElementById(rightClickMenuDialogId);
            if (menuEl && menuEl.dataset.trSnapshot !== tr.nodes().map(n => n.id()).join('|')) {
                createRightClickMenu(true);
            }
        }, 50)

        trNodesLength = tr.nodes().length;

        selecting = false;

        if (!selectionRectangle.visible()) {
            return;
        }
        e.evt.preventDefault();
        /* update selectionRectangle visibility in setTimeout, so we can check it is in the click event */
        setTimeout(() => {
            selectionRectangle.visible(false);
        }, 1);

        let shapes = selectAllNodes();

        let box = findFourCornersOfNode(selectionRectangle);

        let selected = shapes.filter((node) => {
            if (node.listening() && node.isVisible()) {

                let nodeBox = findFourCornersOfNode(node);

                if (node.data_deviceid === 'polyRoom') {
                    if (doPolygonsIntersect(box, nodeBox)) {
                        /* TODO: may need another check if nodeBox fourcorners or X,Y is absolutely inside box */
                        if (typeof node.points !== 'function') return false;
                        const points = getAbsolutePointsOfLine(node as KonvaLineLike, true);
                        return doPolygonsIntersect2(points.corners, box);

                    } else {
                        return false;
                    }

                } else {
                    return doPolygonsIntersect(box, nodeBox);
                }

            }
        });

        tr.nodes(selected);
        expandSelectionForGroups();

        if (selected.length === 1 && isResizableParentGroup(selected[0])) {
            /* if there is a single table, make it resizable */
            resizeTableOrWall();
        }

        /* Final focus reassertion at the end of a multi-select drag (a Konva blur or button focus-steal mid-drag can move it away). */
        stage.container().focus({ preventScroll: true });
        enableCopyDelBtn();
    });



    /* clicks should select/deselect shapes */
    stage.on<MouseEvent | TouchEvent>('click tap', function stageOnClickTap(e) {

        if (e.target.getParent() === tr) return;

        /* polyRoom vertex circles are not selectable items. */
        if (typeof e.target.name === 'function' && e.target.name() === POLYROOM_EDIT_CIRCLE_NAME) return;

        /* For Konva.Label items (wdText) the click lands on the inner Text/Tag (no id/data_deviceid/draggable); walk up to the labeled item. */
        e.target = resolveItemAncestor(e.target) ?? e.target;


        count = count + 1;
        trNodesLength = tr.nodes().length;
        if (e.target.attrs.id) {
            if (tr.nodes().length === 1) {
                updateFormatDetails(e);

            }
        }

        if (selecting) {
            return;
        }

        if (selectionRectangle.visible()) {

            return;
        }

        if (!e.target.draggable()) {
            tr.resizeEnabled(false);
            tr.nodes([]);
            enableCopyDelBtn();
            return;
        }

        /* do we pressed shift or ctrl? */
        const metaPressed = e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey;
        const isSelected = tr.nodes().indexOf(e.target) >= 0;

        if (!metaPressed && !isSelected) {
            /* if no key pressed and the node is not selected */
            tr.nodes([e.target]);
            expandSelectionForGroups();

            /* tables and other objects maybe resizable (only when no group rect in selection). */
            if (!tr.nodes().some(n => n.data_deviceid === 'group') &&
                (isResizableParentGroup(e.target))) {
                resizeTableOrWall();
            } else if (!tr.nodes().some(n => n.data_deviceid === 'group')) {
                tr.resizeEnabled(false);
            }

        } else if (metaPressed && isSelected) {
            /* if we pressed keys and node was selected
             we need to remove it from selection: */

            const nodes = tr.nodes().slice(); /* use slice to have new copy of array */
            /* remove node from array */
            nodes.splice(nodes.indexOf(e.target), 1);
            tr.nodes(nodes);
            enableCopyDelBtn();
        } else if (metaPressed && !isSelected) {
            /* add the node into selection */

            const nodes = tr.nodes().concat([e.target]);
            tr.nodes(nodes);
            expandSelectionForGroups();
            enableCopyDelBtn();
            if (tr.nodes().length > 1) {
                tr.resizeEnabled(false);
            }


        }

        enableCopyDelBtn();
    });


    trNodesLength = tr.nodes().length;
    tr.on('transformstart', function onTrNodeTransformStart(e) {
        trNodesLength = tr.nodes().length;

        if (trNodesLength > 100) {
            hideAllCoverageGroups(true);

        }

        /* Snapshot whether any bundle rect is selected; gating the per-frame Details refresh on this avoids O(N) scans every event (~5-8s CPU on 1000+ item rotations). */
        _bundleInRotateSelection = tr.nodes().some(n =>
            n.data_deviceid === 'group' || n.data_deviceid === 'customItem'
        );

        /* Opt-in drift diagnostic (see beginDriftCheck); rotation only checks dRot uniformity. */
        beginDriftCheck('tr.transformstart');
    });

    tr.on('transform', function onTransform(e) {

        /* Bundle rotation: rotate is the only enabled handle, and it moves the rect's x/y + rotation, so refresh the Details panel live (before the trNodesLength early return). Gated on _bundleInRotateSelection to skip O(N) helper scans on huge rotations; transformend flushes unconditionally. */
        if (_bundleInRotateSelection) {
            refreshGroupDetailsFromCanvas();
            refreshCustomItemDetailsFromCanvas();
        }

        /* polyRoom vertex circles track a live rotation: cheap (one matrix point-map per
         * vertex) and getAbsoluteTransform includes the in-progress rotation. */
        if (polyRoomEditNodeId) refreshPolyRoomEditPointPositions();

        if (trNodesLength !== 1) return;

        let scaleX = e.target.scaleX();
        let scaleY = e.target.scaleY();

        /* Scale-absorb: flatten any non-1 scale into width/height so canvasToJson()/WD export see resized values. Guard uses `!(scaleX===1 && scaleY===1)`, NOT `||` — the latter skipped edge-anchor drags (one axis stays 1), silently dropping the resize on export/refresh/round-trip. */
        if (trNodesLength === 1 && !(scaleX === 1 && scaleY === 1) && e.target.data_deviceid != 'pathShape') {

            let width = e.target.width();
            let height = e.target.height();
            width = width * scaleX;
            height = height * scaleY;

            e.target.scaleX(1);
            e.target.scaleY(1);
            e.target.width(width);
            e.target.height(height);
            e.target.draw();

            updateFormatDetails(e);

        }

    });

    tr.on('transformend', () => {
        hideAllCoverageGroups(false);
        /* Final flush of bundle X/Y/Rotation in the Details panel after a Transformer rotation. */
        refreshGroupDetailsFromCanvas();
        refreshCustomItemDetailsFromCanvas();
        /* Clear resize-snap guide lines drawn by snapResizeBoundBox. */
        allGuideLines.forEach(g => g.destroy());
        allGuideLines = [];
        endDriftCheck('tr.transformend');
        /* Settle polyRoom vertex circles on their final rotated positions. */
        syncPolyRoomEditPoints();
        /* canvasToJson() intentionally NOT called here — see the Deferred canvasToJson sync model note above beginGroupDragFollow. */
    });

}

/* Note: a dead addItemListeners() duplicate of createItemsOnMenu()'s wiring was removed (May 2026). createItemsOnMenu() is the single source of truth for tile event listeners. */


/*
    Change stage.Width, stage.Height, stage.ScaleX and stage.ScaleY at the same time.
    Performance hits are taken with a larger canvas, so decide Zoom level allowed based on device.
    Safari supports limited canvas sizes, so limit zoom size.
    RoomOS can run into memory issues, so keep the canvas smaller.
    zoomChange is: + or - number, or 'in' or 'out' or 'reset'
 */
function zoomInOut(zoomChange: number | 'in' | 'out' | 'reset') {
    let scrollContainer = document.getElementById('scroll-container')!;

    /* when there is a large number of nodes, tr nodes take too much screen rewrite time. Temporarily move tr.nodes */
    const nodesCopy = tr.nodes().slice();
    tr.nodes([]);
    let originalZoomValue = zoomValue;
    const zoomLabel = document.getElementById('zoomValue')!;
    zoomValue = Number((zoomLabel.textContent ?? '').replace(/%/, ''));

    if (zoomChange === 'in') {
        if (zoomValue >= 150) {
            zoomChange = -25;
        }
        else {
            zoomChange = -10;
        }
    }

    if (zoomChange === 'out') {
        if (zoomValue > 150) {
            zoomChange = 25;
        }
        else {
            zoomChange = 10;
        }
    }

    if (zoomChange === 'reset') {
        zoomChange = 0;
        zoomValue = 100;

    }
    else {
        zoomValue = zoomValue - zoomChange;
    }

    if (zoomValue < 100) {
        zoomValue = 100;
    }

    document.querySelector<HTMLButtonElement>('#btnZoomIn')!.disabled = false;

    if (zoomValue > 400) {
        zoomValue = 400;
        document.querySelector<HTMLButtonElement>('#btnZoomIn')!.disabled = true;
    }

    if (zoomValue > 250 && mobileDevice != 'false') {
        zoomValue = 250;
        document.querySelector<HTMLButtonElement>('#btnZoomIn')!.disabled = true;
    }

    if (zoomValue > 150 && mobileDevice === 'RoomOS') {
        zoomValue = 150;
        document.querySelector<HTMLButtonElement>('#btnZoomIn')!.disabled = true;
    }

    if (zoomValue > 100) {
        document.querySelector<HTMLButtonElement>('#btnSelectPan')!.disabled = false;
        document.querySelector<HTMLButtonElement>('#btnZoomOut')!.disabled = false;
        document.querySelector<HTMLButtonElement>('#btnZoomReset')!.disabled = false;
    } else {
        document.querySelector<HTMLButtonElement>('#btnSelectPan')!.disabled = true;
        document.querySelector<HTMLButtonElement>('#btnZoomOut')!.disabled = true;
        document.querySelector<HTMLButtonElement>('#btnZoomReset')!.disabled = true;
        document.getElementById('btnSelectPan')!.classList.remove('active');
        document.getElementById('canvasDiv')!.style.cursor = "auto";

        panScrollableOn = false;
        panRectangle.hide();

        listItemsOffStage();

    }

    /* resend message to Workspace Designer as orphaned objects can appear if you are zoomed in, so remove zoomed in */
    if (zoomValue < 102 && zoomValue !== originalZoomValue) {

        setTimeout(() => { postMessageToWorkspace(); }, 250);
    }

    zoomScaleX = zoomValue / 100;
    zoomScaleY = zoomValue / 100;

    applyMeasureToolZoomScale();
    applyPolyRoomEditZoomScale();

    stage.scaleX(zoomScaleX);
    stage.scaleY(zoomScaleY);
    /* Batch width+height into one size() call (single _resizeDOM redraw) instead of separate sets + stage.draw() (three full redraws per zoom). */
    stage.size({ width: Number(stageOriginalWidth) * zoomScaleX, height: Number(stageOriginalLength) * zoomScaleY });

    document.getElementById('zoomValue')!.textContent = String(zoomValue) + '%';
    layerGrid.draw();

    document.getElementById('large-container')!.style.width = stage.width() + 'px';
    document.getElementById('large-container')!.style.height = stage.height() + 'px';

    if (zoomValue <= 100) {
        scrollContainer.style.borderColor = 'white';
    } else {
        scrollContainer.style.borderColor = 'black';
    }

    if (zoomValue === 100) {
        scrollContainer.scrollLeft = 0;
        scrollContainer.scrollTop = 0;

    }

    tr.borderStrokeWidth(1);
    tr.nodes(nodesCopy);
    updateTrNodesShadingTimer();
}

function onScrollContainerScroll() {
    dx = scrollContainer.scrollLeft;
    dy = scrollContainer.scrollTop;
}

function repositionStage() {
    dx = scrollContainer.scrollLeft;
    dy = scrollContainer.scrollTop;
    stage.container().style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    stage.x(-dx);
    stage.y(-dy);
}

function registerTransformerDragHandlers() {
    tr.on('dragstart', function trDragStart() {


        if (tr.nodes().length > 100) {

            hideAllCoverageGroups(true);
        }

        /* Opt-in drift diagnostic (no-op unless window.VRC.debugDriftDetection); see beginDriftCheck(). */
        beginDriftCheck('tr.dragstart');
    });

    tr.on('dragmove', function trDragMove() {

        /* Transformer drag: per-member dragmove may not fire — refresh bundle Details. */
        refreshGroupDetailsFromCanvas();
        refreshCustomItemDetailsFromCanvas();
    });

    tr.on('dragend', function trDragStart() {

        hideAllCoverageGroups(false);
        endGroupDragFollow();
        endCustomItemDragFollow();
        refreshGroupDetailsFromCanvas();
        refreshCustomItemDetailsFromCanvas();
        endDriftCheck('tr.dragend');
        /* canvasToJson() not here — single call in stage.on('mouseup touchend'). */
    });
}

function registerPanHandlers() {
    panRectangle.on<MouseEvent>('mousedown', function panRectangleOnMousedown(mouse) {
        panX = mouse.evt.clientX;
        panY = mouse.evt.clientY;
        panMove = true;
        document.getElementById('canvasDiv')!.style.cursor = "grabbing";
    });

    panRectangle.on<MouseEvent>('mousemove', function panRectangleOnMousemove(mouse) {

        if (!panMove) return;

        let changeX = panX - mouse.evt.clientX;
        let changeY = panY - mouse.evt.clientY;

        scrollContainer.scrollLeft = scrollContainer.scrollLeft + changeX;
        scrollContainer.scrollTop = scrollContainer.scrollTop + changeY;

        panX = mouse.evt.clientX;
        panY = mouse.evt.clientY;

    })

    panRectangle.on('mouseup', function panRectangleOnMouseup(event) {
        panMove = false;
        document.getElementById('canvasDiv')!.style.cursor = "grab";
    })
}
