/* Room drawing, grid, title and default wall previews. */

function kAddCenteredText(text: string, x1: number, y1: number, x2: number, y2: number, groups: KonvaGroupLike) {

    let x = (x1 + (x2 - x1) / 2) - 6;
    let y = (y1 + (y2 - y1) / 2) - 9.5;

    let centeredText = new Konva.Text({
        x: x,
        y: y,
        text: text,
        fontSize: 14,
        fontFamily: 'Arial, Helvetica, sans-serif',
        opacity: 0.5,
        align: 'center',
        verticalAlign: 'center',
        preventDefault: false,

    })

    groups.add(centeredText);

    return centeredText;

}

function getDistanceA(degreeB: number, distanceB: number) {

    return distanceB / (Math.tan((degreeB * Math.PI) / 180));
}

/* Preview fill per wall type (mirrors updateDefaultWallTypeOnCanvas). */
function defaultWallTypeFill(type: unknown) {
    if (type === 'glass') return 'lightblue';
    return '#cccccc';
}

/* Fill a wall rect with the window pattern, scaled to the wall thickness and tiled along its length. Async-safe; redraws on image load. */
function applyWindowPatternToRect(rect: KonvaDrawNode, layer?: KonvaLayerLike) {
    if (!windowPatternImage) {
        windowPatternImage = new Image();
        windowPatternImage.src = './js/items/images/wallWindowBackground.png';
    }
    const image = windowPatternImage;
    const apply = () => {
        const imgW = image.naturalWidth || image.width || 1;
        const thickness = Math.min(rect.width(), rect.height()) || imgW;
        const patScale = thickness / imgW;
        rect.fill('');
        rect.fillPatternImage(image);
        rect.fillPatternRepeat('repeat');
        rect.fillPatternScale({ x: patScale, y: patScale });
        rect.fillPatternOffset({ x: 0, y: 0 });
        const lyr = layer || rect.getLayer();
        if (lyr) lyr.batchDraw();
    };
    if (windowPatternImage.complete && windowPatternImage.naturalWidth) {
        apply();
    } else {
        windowPatternImage.addEventListener('load', apply, { once: true });
    }
}

/* Add a door opening + leaf indicator to a preview wall. wallGeom is in room-local (un-rotated) space; doorPosition is 'left'|'center'|'right'. */
function addRoomPartDoorPreview(group: KonvaGroupLike, wallGeom: { x: number; y: number; width: number; height: number; horizontal: boolean }, doorPosition: string) {
    const span = wallGeom.horizontal ? wallGeom.width : wallGeom.height;
    const margin = 0.15 * scale;
    const doorWidth = Math.min(0.9 * scale, Math.max(span - margin * 2, span * 0.4));

    let offset;
    if (doorPosition === 'left') offset = margin;
    else if (doorPosition === 'right') offset = span - doorWidth - margin;
    else offset = (span - doorWidth) / 2;

    let openingX, openingY, openingW, openingH, leafPoints;
    if (wallGeom.horizontal) {
        openingX = wallGeom.x + offset;
        openingY = wallGeom.y;
        openingW = doorWidth;
        openingH = wallGeom.height;
        leafPoints = [openingX, openingY, openingX, openingY + doorWidth];
    } else {
        openingX = wallGeom.x;
        openingY = wallGeom.y + offset;
        openingW = wallGeom.width;
        openingH = doorWidth;
        leafPoints = [openingX, openingY, openingX + doorWidth, openingY];
    }

    group.add(new Konva.Rect({
        x: openingX, y: openingY, width: openingW, height: openingH,
        fill: 'white', listening: false,
    }));
    group.add(new Konva.Line({
        points: leafPoints, stroke: '#666666', strokeWidth: 1, listening: false,
    }));
}

/* MultiRoom overview: rebuild the per-room default-walls + door preview for every walled boxRoomPart. Visual only (WD export builds real geometry); rebuilt each drawRoom / roomPart drop. */
function drawRoomPartDefaultWallsPreviews() {
    if (typeof groupRoomPartWallsPreview === 'undefined') return;
    groupRoomPartWallsPreview.destroyChildren();

    /* Zoomed out: draw for every part. Zoomed in: only an odd-rotated active part draws its walls here — axis-aligned rooms use the native default walls. */
    if (isActiveRoomPart && !isActiveRoomPartRotated()) {
        layerTransform.batchDraw();
        return;
    }

    /* Wall thickness 0.10 m (matches the exported WD walls); convert to feet so feet rooms aren't too thin. */
    let wallThicknessUnits = 0.10;
    if (roomObj.unit === 'feet') wallThicknessUnits *= 3.28084;
    const wallThickness = wallThicknessUnits * scale;

    groupRooms.getChildren().forEach(node => {
        if (node.data_deviceid !== 'boxRoomPart') return;
        if (isActiveRoomPart && (!activeRoomPartItem || node.id() !== activeRoomPartItem.id)) return;

        /* Prefer the roomObj item (carries Room-mode edits); fall back to node attrs for a freshly-inserted room. */
        const item = roomObjItemsMap.get(node.id());
        const surfaces = (item && item.data_roomSurfaces) || node.data_roomSurfaces;
        const ws = (item && item.data_workspace) || node.data_workspace;
        if (!isUploadedJsonRecord(surfaces)) return;
        if (isUploadedJsonRecord(ws) && ws.removeDefaultWalls) return;

        const w = node.width() * (node.scaleX() || 1);
        const h = node.height() * (node.scaleY() || 1);
        if (!(w > 0) || !(h > 0)) return;

        const previewGroup = new Konva.Group({
            id: 'rpwPreview~' + node.id(),
            name: 'roomPartWallPreview',
            x: node.x(),
            y: node.y(),
            rotation: node.rotation(),
            listening: false,
        });

        /* Walls sit OUTSIDE the part (mirrors drawOutsideWall); top/bottom extend past the corners to cover them. */
        const wallRects = {
            videowall: { x: -wallThickness, y: -wallThickness, width: w + 2 * wallThickness, height: wallThickness, horizontal: true },
            backwall: { x: -wallThickness, y: h, width: w + 2 * wallThickness, height: wallThickness, horizontal: true },
            leftwall: { x: -wallThickness, y: 0, width: wallThickness, height: h, horizontal: false },
            rightwall: { x: w, y: 0, width: wallThickness, height: h, horizontal: false },
        };

        Object.entries(wallRects).forEach(([wallName, geom]) => {
            const value = surfaces[wallName];
            const surface = isUploadedJsonRecord(value) ? value : {};
            const wallRect = new Konva.Rect({
                x: geom.x, y: geom.y, width: geom.width, height: geom.height,
                fill: defaultWallTypeFill(surface.type),
                opacity: 0.6,
                listening: false,
            });
            previewGroup.add(wallRect);

            if (surface.type === 'window') {
                applyWindowPatternToRect(wallRect, layerTransform);
            } else if (typeof surface.door === 'string' && surface.door && surface.door !== 'none') {
                addRoomPartDoorPreview(previewGroup, geom, surface.door);
            }
        });

        groupRoomPartWallsPreview.add(previewGroup);
    });

    layerTransform.batchDraw();
}

function drawOutsideWall(grOuterWall: KonvaGroupLike) {

    /* Room sub-mode: walls hug the active room's bbox. In normal/overview mode activeRoomWidth/Length equal roomWidth/Length (no-op). */
    const roomWidth = Number(activeRoomWidth);
    const roomLength = Number(activeRoomLength);

    let outsideWallThickness = 0.115;

    if (roomObj.unit === 'feet') {
        outsideWallThickness = outsideWallThickness * 3.28084;
    }


    let outsideWall = new Konva.Rect({
        x: pxOffset - outsideWallThickness * scale,
        y: pyOffset - outsideWallThickness * scale,
        width: (roomWidth + outsideWallThickness * 2) * scale,
        height: (roomLength + outsideWallThickness * 2) * scale,
        stroke: '#CCCCCC',
        strokeWidth: 1,
        id: 'outsideWall',
        listening: false,
        preventDefault: false,
    });

    grOuterWall.add(outsideWall);

    let defaultWallColor = '#cccccc';
    let defaultWallOpacity = 0.6;

    if (!activeDefaultWallsWorkspace().removeDefaultWalls) {

        outsideWall.stroke('#888888');

        let outsideWallLeft = new Konva.Rect({
            x: pxOffset - outsideWallThickness * scale,
            y: pyOffset,
            width: outsideWallThickness * scale,
            height: roomLength * scale,
            fill: defaultWallColor,
            opacity: defaultWallOpacity,
            id: 'defaultOutsideWallLeft',
            name: 'leftwall',
            listening: true,
            preventDefault: false,
        });

        outsideWallLeft.data_deviceid = 'outsideWallLeft';

        grOuterWall.add(outsideWallLeft);

        let outsideWallRight = new Konva.Rect({
            x: pxOffset + (roomWidth + outsideWallThickness) * scale,
            y: pxOffset + roomLength * scale,
            rotation: 180,
            width: outsideWallThickness * scale,
            height: roomLength * scale,
            fill: defaultWallColor,
            opacity: defaultWallOpacity,
            id: 'defaultOutsideWallRight',
            name: 'rightwall',
            listening: true,
            preventDefault: false,
        });

        outsideWallLeft.data_deviceid = 'outsideWallRight';
        grOuterWall.add(outsideWallRight);

        let outsideWallUpper = new Konva.Rect({
            x: pxOffset + (roomWidth + outsideWallThickness) * scale,
            y: pyOffset - outsideWallThickness * scale,
            rotation: 90,
            width: outsideWallThickness * scale,
            height: (roomWidth + (outsideWallThickness * 2)) * scale,
            fill: defaultWallColor,
            opacity: defaultWallOpacity,
            id: 'defaultOutsideWallUpper',
            name: 'videowall',
            listening: true,
            preventDefault: false,
        });

        outsideWallLeft.data_deviceid = 'outsideWallUpper';

        grOuterWall.add(outsideWallUpper);

        let outsideWallLower = new Konva.Rect({
            x: pxOffset - outsideWallThickness * scale,
            y: pyOffset + (roomLength + outsideWallThickness) * scale,
            rotation: 270,
            width: outsideWallThickness * scale,
            height: (roomWidth + (outsideWallThickness * 2)) * scale,
            fill: defaultWallColor,
            opacity: defaultWallOpacity,
            id: 'defaultOutsideWallLower',
            name: 'backwall',
            listening: true,
            preventDefault: false,
        });

        outsideWallLeft.data_deviceid = 'outsideWallLower';

        grOuterWall.add(outsideWallLower);

        addOutsideWallListeners(outsideWallLeft);
        addOutsideWallListeners(outsideWallRight);
        addOutsideWallListeners(outsideWallUpper);
        addOutsideWallListeners(outsideWallLower);

        (['leftwall', 'videowall', 'backwall', 'rightwall'] as const).forEach(type => {
            updateDefaultWallTypeOnCanvas(type);
        })

        insertDefaultDoorsOnCanvas();

        function addOutsideWallListeners(wallItem: KonvaDrawNode) {

            wallItem.on('mousedown touchstart', function outsideWallOnMouseDownTouchstart(e) {
                /* tempWall is just for flashing purple when the wall is selected */
                let tempWall = stage.findOne('#tempWall');
                if (tempWall) {
                    tempWall.destroy();
                }

                selectingOuterWall = true;
                tr.nodes([]);

                e.evt.preventDefault();
                if (panScrollableOn || isSelectingTwoPointsOn || movingBackgroundImage || isWallBuilderOn || isWallWriterOn2 || isPolyBuilderOn) {
                    e.evt.preventDefault();
                    return;
                }

                tempWall = e.target.clone();

                tempWall.id('tempWall');
                tempWall.fill('purple');
                tempWall.opacity(0.2);

                grOuterWall.add(tempWall);

                document.getElementById('defaultOpenTab')!.click();
                document.getElementById('subTabDefaultWalls')!.click();
                //   document.getElementById('drpRoomSurfaces')!.value = e.target.name();
                updateDefaultWallsMenu(e.target.name());

                clickedOnItemId = e.target.id();

                clearTimeout(defaultWallHighlightTimer);

                /* sometimes pointerout does not fire on touch — auto-clear highlight */
                defaultWallHighlightTimer = setTimeout(() => {
                    let tempWall = stage.findOne('#tempWall');
                    if (tempWall) {
                        tempWall.destroy();
                    }
                }, 2000);
            });

            wallItem.on('mouseup touchend pointerout', function outsideWallMouseUpTouchend(e) {
                clearTimeout(defaultWallHighlightTimer);
                e.evt.preventDefault();
                selectingOuterWall = false;
                clickedOnItemId = '';
                let tempWall = stage.findOne('#tempWall');
                if (tempWall) {
                    tempWall.destroy();
                }

            });

        }

    } else {
        let offset = scale / 20;
        if (roomObj.unit === 'meters') {
            offset = offset / 3.28084;
        }
        let outsideGreyWall = new Konva.Rect({

            x: pxOffset - offset / 2,
            y: pyOffset - offset / 2,
            width: (roomWidth) * scale + offset,
            height: (roomLength) * scale + offset,
            stroke: '#777777',
            strokeWidth: offset,
            id: 'outsideWall',
            listening: false,
            preventDefault: false,
        });

        grOuterWall.add(outsideGreyWall);
    }

}

function kDrawGrid(startX: number, startY: number, endX: number, endY: number, scale: number, increment = 1) {

    kGroupLines = new Konva.Group();

    let smallIncrementTextOffset = 0; /* if there is small increment, change the offset of the x position */
    let outerWallWidth = 0.1 * scale;
    if (roomObj.unit === 'feet') (outerWallWidth = outerWallWidth * 3.28084);
    let lineStyle;
    const darkLine = { stroke: "#808080", strokeWidth: 1.5, opacity: 0.3 };

    const lightLine = { stroke: '#808080', strokeWidth: 0.3, opacity: 0.4 };

    let measurementY = 0;
    let pxMeasurementY = 0;

    let increments = 30;
    let toFixedValue = 0;

    if (unit === 'feet' && scale < 19) {
        increment = 2 * Math.round((increments / (increment * scale)) / 2);
    }

    if (unit === 'meters') {
        if (scale < 30) {
            increment = 2 * Math.round((increments / (increment * scale * 3.3) / 2));

        }
        else if (scale < 60) {
            increment = 1;
        }

        else if (scale < 134) {
            increment = 0.5
        }

    }

    if (increment < 1) {
        toFixedValue = 1;
        smallIncrementTextOffset = 15;
    }

    if (increment === 0.5) {
        toFixedValue = 1;
        smallIncrementTextOffset = 15;
    }

    let countY = 0;
    let countX = 0;
    do {
        measurementY += increment;
        if (measurementY % 1 != 0) {
            lineStyle = lightLine;
        } else {
            lineStyle = darkLine;
        }
        pxMeasurementY = (measurementY * scale) + startY;

        let lineHorizontal = new Konva.Line({
            points: [startX, pxMeasurementY, endX, pxMeasurementY],
            stroke: lineStyle.stroke,
            strokeWidth: lineStyle.strokeWidth,
            opacity: lineStyle.opacity,
            preventDefault: false,
        });

        kGroupLines.add(lineHorizontal);

        if (countY++ % 2 !== 0) {
            kAddCenteredText(measurementY.toFixed(toFixedValue), 0 - smallIncrementTextOffset, pxMeasurementY, startX - outerWallWidth, pxMeasurementY, kGroupLines);
        }


    } while (pxMeasurementY <= (endY - increment * scale));

    let measurementX = 0;

    let pxMeasurementX = 0;

    do {
        measurementX += increment;
        if (measurementX % 1 != 0) {
            lineStyle = lightLine;
        } else {
            lineStyle = darkLine;
        }
        pxMeasurementX = (measurementX * scale) + startX;

        let lineVertical = new Konva.Line({
            points: [pxMeasurementX, startY, pxMeasurementX, endY],
            stroke: lineStyle.stroke,
            strokeWidth: lineStyle.strokeWidth,
            opacity: lineStyle.opacity,
            preventDefault: false,
        });

        kGroupLines.add(lineVertical);

        if (countX++ % 2 !== 0) {
            kAddCenteredText(measurementX.toFixed(toFixedValue), pxMeasurementX, 0 + 20, pxMeasurementX, startY - outerWallWidth, kGroupLines);
        }
    } while (pxMeasurementX <= (endX - increment * scale));

    return kGroupLines;

}

function updatePersonCropUnit() {

    if (isNaN(Number(onePersonCrop))) {
        if (unit == 'feet') {
            onePersonCrop = Math.round(defaultOnePersonCrop * 3.2808 * 100) / 100;

        } else {
            /* meters */
            onePersonCrop = defaultOnePersonCrop;

        };
        document.querySelector<HTMLInputElement>('#onePersonCrop')!.value = onePersonCrop.toFixed(2);
    }

    if (isNaN(Number(twoPersonCrop))) {
        if (unit == 'feet') {
            /* feet */
            twoPersonCrop = Math.round(defaultTwoPersonCrop * 3.2808 * 100) / 100;

        } else {
            /* meters */
            twoPersonCrop = 3.2;
        };
        document.querySelector<HTMLInputElement>('#twoPersonCrop')!.value = twoPersonCrop.toFixed(2);

    }

}

/* remove individual nodes from the stage EXCEPT for the 'tr' transformer node and layerSelectionBox */
function clearShapeNodesFromStage(closeDetailsTab: boolean) {

    layerGrid.destroyChildren();

    let groupLayer = layerTransform.getChildren();
    let lengthGrouplayer = groupLayer.length;

    for (let i = lengthGrouplayer - 1; i >= 0; i--) {
        if (groupLayer[i].name() != 'theTransformer') {
            groupLayer[i].destroyChildren();
        }
    }

    tr.nodes([]);
    if (!closeDetailsTab) {
        enableCopyDelBtn();
    }
}

/* Adds the title and unit measurement for the layer grid */
function drawTitleGroup() {

    let groupTitle = new Konva.Group({
        name: 'groupTitle',
    })

    let unitWidth = pxOffset * 2;

    let unitText = new Konva.Text({
        x: pxOffset / 3,
        y: (pyOffset / 5),
        text: unit,
        fontSize: 14,
        fontFamily: 'Arial, Helvetica, sans-serif',
        opacity: 0.5,
        width: unitWidth,
        padding: 1,

    })

    txtAttribution = new Konva.Text({
        x: 0,
        y: stage.height() - 15,

        text: 'Video Room Calculator at https://collabexperience.com',
        fontSize: 8,
        fontFamily: 'Arial, Helvetica, sans-serif',
        opacity: 0.4,
        padding: 1,
        align: 'right',
        width: stage.width() - 35,

    })

    txtAttribution.visible(false);

    groupTitle.add(txtAttribution);
    groupTitle.add(unitText);

    return groupTitle;
}

/* redrawShapes "true" redraw all shapes, "false" resize shapes using updateShapesBasedOnNewScale() */
function drawRoom(redrawShapes = false, dontCloseDetailsTab = false, dontSaveUndo = false, isZoomingRoomPart = false) {


    stage.off();
    const state = currentCanvasRoomState();

    layerGrid.destroyChildren();

    unit = roomObj.unit;

    document.querySelector<HTMLSelectElement>('#drpMetersFeet')!.value = unit;

    updateFeetMetersToggleBtn();

    applyMultiRoomModeUi();

    if (redrawShapes) {
        clearShapeNodesFromStage(dontCloseDetailsTab);
    }

    document.querySelector<HTMLInputElement>('#roomWidth')!.value = String(round(Number(roomObj.room.roomWidth)));
    document.querySelector<HTMLInputElement>('#roomLength')!.value = String(round(Number(roomObj.room.roomLength)));

    document.querySelector<HTMLInputElement>('#roomName')!.value = roomObj.name;
    /* Clear any inherited-height placeholder left over from a Room Part; populateRoomTabFromActiveRoomPart() re-sets it when zoomed in. */
    document.querySelector<HTMLInputElement>('#roomHeight')!.placeholder = '';
    if (roomObj.room.roomHeight) {
        document.querySelector<HTMLInputElement>('#roomHeight')!.value = String(round(Number(roomObj.room.roomHeight)));
    }

    document.querySelector<HTMLInputElement>('#authorVersion')!.value = String(roomObj.authorVersion ?? '');

    if ('software' in roomObj) {
        if (roomObj.software == 'webex') {
            document.querySelector<HTMLSelectElement>('#drpSoftware')!.value = 'webex';
        }
        else if (roomObj.software == 'mtr') {
            document.querySelector<HTMLSelectElement>('#drpSoftware')!.value = 'mtr';
        } else if (roomObj.software == 'zoomRooms'){
            document.querySelector<HTMLSelectElement>('#drpSoftware')!.value = 'zoomRooms';
        }
        else if (roomObj.software == 'google') {
            document.querySelector<HTMLSelectElement>('#drpSoftware')!.value = 'google';
        }
        else {
            document.querySelector<HTMLSelectElement>('#drpSoftware')!.value = 'select';
        }
    }

    let windowWidth = window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth;



    let containerHeaderHeight = getFullHeightIncludingMargin(document.getElementById('ContainerHeader')!);


    let ctrlBtnsBndHeight = getFullHeightIncludingMargin(document.getElementById('controlButtons')!);

    let canvasWindowHeight = window.innerHeight - ctrlBtnsBndHeight - containerHeaderHeight - 20;

    let minWindowWidth = 300;
    let minWindowHeight = 600;
    let rightBuffer = 82;
    let bottomBuffer = 180;

    if (windowWidth < minWindowWidth) {
        windowWidth = minWindowWidth;
    }

    if (canvasWindowHeight < minWindowHeight) {
        canvasWindowHeight = minWindowHeight;
    }

    if (roomObj.backgroundImage) {
        turnOnBackgroundImageButtons();
        updateFloorPlanOpacityControl(roomObj.backgroundImage.opacity ?? 50);
    }

    scrollContainer.setAttribute('style', 'height:' + (canvasWindowHeight) + 'px');

    roomWidth = getNumberValue('roomWidth');
    roomObj.room.roomWidth = roomWidth;
    roomLength = getNumberValue('roomLength');
    roomObj.room.roomLength = roomLength;

    if (isActiveRoomPart === false) {
        activeRoomLength = roomLength;
        activeRoomWidth = roomWidth;
    }

    /* Room sub-mode: override the displayed Room-tab values to show THIS room part. Must run AFTER the read-back above so roomObj.room keeps the floor's values. */
    populateRoomTabFromActiveRoomPart();

    const widthUnits = Number(activeRoomWidth);
    const lengthUnits = Number(activeRoomLength);
    let divRmContainerDOMRect = document.getElementById('scroll-container')!.getBoundingClientRect();


    updateDefaultWallsMenu(currentDefaultWall);

    pxOffset = ((roomObj.unit === 'feet') ? 3.28084 : 1) * 68 / widthUnits + ((roomObj.unit === 'feet') ? 0.115 : 0.115 * 3.284) + 40;
    pyOffset = ((roomObj.unit === 'feet') ? 3.28084 : 1) * 68 / lengthUnits + 40;

    pyOffset = pxOffset;

    let xScale = (divRmContainerDOMRect.width - pxOffset * 2) / widthUnits;

    let yScale = (canvasWindowHeight - pyOffset * 2) / lengthUnits;


    if (xScale < yScale) {
        scale = xScale;
    } else {
        scale = yScale;
    }


    if (pxOffset < (scale * ((roomObj.unit === 'feet') ? 0.397 : 0.1) * 3)) {
        pxOffset = (scale * ((roomObj.unit === 'feet') ? 0.397 : 0.1) * 3);
        pyOffset = pxOffset;

        let xScale2 = (divRmContainerDOMRect.width - pxOffset * 2) / widthUnits;

        let yScale2 = (canvasWindowHeight - pyOffset * 2) / lengthUnits;

        if (xScale2 < yScale2) {
            scale = xScale;
        } else {
            scale = yScale;
        }
    }

    clipShadingBorder.x = pxOffset;
    clipShadingBorder.y = pyOffset;
    clipShadingBorder.width = (widthUnits * scale);
    clipShadingBorder.height = (lengthUnits * scale);

    microphoneCoverage.clip(clipShadingBorder);
    cameraCoverage.clip(clipShadingBorder);
    displayDistanceCoverage.clip(clipShadingBorder);
    speakerCoverage.clip(clipShadingBorder);

    let tableWidth = getNumberValue('tableWidth');
    roomObj.room.tableWidth = tableWidth;
    let tableLength = getNumberValue('tableLength');
    roomObj.room.tableLength = tableLength;
    let distDisplayToTable = getNumberValue('distDisplayToTable');
    roomObj.room.distDisplayToTable = distDisplayToTable;
    let frntWallToTv = getNumberValue('frntWallToTv');
    roomObj.room.frntWallToTv = frntWallToTv;
    let tvDiag = getNumberValue('tvDiag');
    roomObj.room.tvDiag = tvDiag;
    let wideFOV = getNumberValue('wideFOV');
    roomObj.room.wideFOV = wideFOV;   /* Wide FOV in degrees */
    let teleFOV = getNumberValue('teleFOV');  /*  Tele FOV in Degrees */
    roomObj.room.teleFOV = teleFOV;

    onePersonCrop = getNumberValue('onePersonCrop');

    twoPersonCrop = getNumberValue('twoPersonCrop');

    onePersonZoom = getNumberValue('onePersonZoom');
    roomObj.room.onePersonZoom = onePersonZoom;

    twoPersonZoom = getNumberValue('twoPersonZoom');
    roomObj.room.twoPersonZoom = twoPersonZoom;

    let drpTvNum = getNumberValue('drpTvNum');
    roomObj.room.drpTvNum = drpTvNum;

    document.getElementById('lblvDiag')!.innerText = String(tvDiag);

    updatePersonCropUnit();

    roomObj.room.onePersonCrop = onePersonCrop;
    roomObj.room.twoPersoncrop = twoPersonCrop;

    let canvasWidth = widthUnits + (pxOffset * 2) / scale;
    let canvasLength = lengthUnits + (pxOffset * 2) / scale;

    stageOriginalWidth = canvasWidth * scale;
    stageOriginalLength = (canvasLength * scale);

    stage.width(canvasWidth * scale);
    stage.height(canvasWidth * scale);

    stage.on('contextmenu', function (event) {
        event.evt.preventDefault(); /* Prevent the default context menu */
        createRightClickMenu();
        trNodesLength = tr.nodes().length;
    });

    zoomInOut(0); // update Stage based on values

    let backGroundImage = new Konva.Rect({
        x: 0,
        y: 0,
        width: stage.width(),
        height: stage.height(),
        fill: 'white',
        preventDefault: false,
    });

    panRectangle.setAttrs({
        width: stage.width(),
        height: stage.height(),
    });

    select2PointsRect.setAttrs({
        width: stage.width(),
        height: stage.height(),
    })

    wallBuilderRect.setAttrs({
        width: stage.width(),
        height: stage.height(),
    })

    polyBuilderRect.setAttrs({
        width: stage.width(),
        height: stage.height(),
    })

    wallWriterRect2.setAttrs({
        width: stage.width(),
        height: stage.height(),
    })

    groupBackground.add(backGroundImage);

    layerGrid.add(groupBackground);

    let innerWall = new Konva.Rect({
        x: pxOffset,
        y: pyOffset,
        width: widthUnits * scale,
        height: lengthUnits * scale,
        stroke: '#3e3d3d',
        strokeWidth: 2,
        id: 'cOuterWall',
        listening: false,
        preventDefault: false,
    });

    let groupOuterWall = new Konva.Group();

    groupOuterWall.id('groupOuterWall');

    groupOuterWall.add(innerWall);

    layerGrid.add(groupOuterWall);
    stage.add(layerGrid);

    /* Draw the outer-wall outline in single-room mode, the MultiRoom overview, and inside a rectangular room. Filled default walls are suppressed in the overview (gate in drawOutsideWall). */
    const drawFloorPlanWalls =
        !isActiveRoomPart ||
        (isZoomedIntoBoxRoomPart() && !isActiveRoomPartRotated());
    if (drawFloorPlanWalls) {
        drawOutsideWall(groupOuterWall);
    }


    let increment = 1.0;

    if (unit === 'meters') {
        increment = 0.25;
    }

    let kGrid = kDrawGrid(pxOffset, pxOffset, (widthUnits * scale) + pxOffset, (lengthUnits * scale) + pxOffset, scale, increment);

    titleGroup = drawTitleGroup();

    layerGrid.add(titleGroup);

    layerGrid.add(kGrid);

    document.getElementById('keyTable')!.setAttribute('style', 'background: brown; opacity: 0.7; font-size: small; border-style: solid; border-color: lightgray; border-width: 1px; ');

    document.getElementById('keyWideZoom')!.setAttribute('style', 'background: yellow; opacity: 0.4; font-size: small; border-style: solid; border-color: lightgray; border-width: 1px;');

    document.getElementById('keyOnePersonCrop')!.setAttribute('style', 'background: #8FBC8B; opacity: 1; font-size: small; border-style: solid; border-color: lightgray; border-width: 1px; ');

    document.getElementById('keyTwoPersonCrop')!.setAttribute('style', 'background: #87aeed; opacity: 1; font-size: small; border-style: solid; border-color: lightgray; border-width: 1px;');

    layerGrid.draw();

    updateLabelUnits();

    stageAddLayers();

    overlayLabelsVisible(state.overlaysVisible.overlayLabels)
    gridLinesVisible(state.overlaysVisible.gridLines);
    microphoneCoverageVisible(state.overlaysVisible.microphoneCoverage);
    displayDistanceCoverageVisible(state.overlaysVisible.displayDistanceCoverage);
    cameraCoverageVisible(state.overlaysVisible.cameraCoverage);
    speakerCoverageVisible(state.overlaysVisible.speakerCoverage);

    /* MultiRoom overview: coverage is a per-room concern (its toggle buttons are disabled here). Force the four coverage groups hidden WITHOUT touching roomObj.overlaysVisible, so zooming into a room restores the user's settings. Group visibility cascades, so items inserted onto the floor while in overview stay uncovered too. */
    if (isMultiRoomOverviewMode()) {
        cameraCoverage.visible(false);
        microphoneCoverage.visible(false);
        speakerCoverage.visible(false);
        displayDistanceCoverage.visible(false);
    }

    updateRemoveDefaultWallsCheckBox();

    if (redrawShapes) {

        updateShapesBasedOnNewScale(true);


        insertKonvaBackgroundImageFloor();

        roomObjToCanvas(isZoomingRoomPart);

        if (isZoomingRoomPart) {
            roomObj.trNodes = [];
        } else {
            trNodesFromUuids(state.trNodes ?? [], false);
        }


        if (!dontSaveUndo) {
            setTimeout(() => {

                canvasToJson();
            }, 100);
        }

    } else {

        updateShapesBasedOnNewScale();

        if (isZoomingRoomPart) {
            roomObj.trNodes = [];
        } else {
            trNodesFromUuids(state.trNodes ?? [], false);
        }

        insertKonvaBackgroundImageFloor();
    }

    /* Zoomed into a Room Part: every full rebuild re-creates the part's node with its default blue fill — re-apply the transparent/passive state here (not just in zoomRoomPart) so Update-triggered redraws don't paint the blue rect back. */
    if (isActiveRoomPart && activeRoomPartItem) {
        const activePartNode = stage.findOne('#' + activeRoomPartItem.id);
        if (activePartNode) {
            activePartNode.show();
            activePartNode.listening(false);
            activePartNode.draggable(false);
            activePartNode.fill('');
        }
    }

    ensureRoomPartWallDefaults();

    drawRoomPartDefaultWallsPreviews();

    setTimeout(() => {

        deleteNegativeShapes();

        applyRoomPartOutsideItemVisibility();

    }, 250);

    tr.nodes(tr.nodes()); /* reset tr.nodes so the box is drawn again or in correct place */

    addListeners(stage);

    if (dx > 0) {
        scrollContainer.scrollLeft = dx - 0.01;

    }
    if (dy > 0) {
        scrollContainer.scrollTop = dy - 0.01;
    }

    postMessageToWorkspace();

    renderLayersList();

    syncPolyRoomEditPoints();

    clearSelect2Points();
    setTimeout(() => {

        if (isMeasuringToolOn) {
            clearSelect2Points();
            measuringToolOn(true);
        } else if (isSelectingTwoPointsOn) {

            document.querySelector<HTMLButtonElement>('#btnUpdateImageScale')!.disabled = true;
            select2Points();
        }
    }, 300);


    hideSimplePathEditorId();

    if (isWallBuilderOn || isWallWriterOn2) {
        document.getElementById('canvasDiv')!.style.cursor = "crosshair";
    }



}

function getFullHeightIncludingMargin(element: HTMLElement) {
    const style = window.getComputedStyle(element);
    const marginTop = parseFloat(style.marginTop);
    const marginBottom = parseFloat(style.marginBottom);
    return element.offsetHeight + marginTop + marginBottom;
}

function stageAddLayers() {


    layerGrid.add(layerBackgroundImageFloor);
    layerTransform.add(groupGroupRects); /* Group rects render behind all items */
    layerTransform.add(groupCustomItemRects); /* CustomItem rects render between Group rects and items */
    layerTransform.add(groupStageFloors);
    layerTransform.add(cameraCoverage);
    layerTransform.add(displayDistanceCoverage);
    layerTransform.add(groupTables);
    layerTransform.add(groupChairs);
    layerTransform.add(groupBoxes);


    layerTransform.add(microphoneCoverage);

    layerTransform.add(speakerCoverage);

    layerTransform.add(groupDisplays);
    layerTransform.add(groupSpeakers);
    layerTransform.add(groupTouchPanels);

    layerTransform.add(groupVideoDevices);
    layerTransform.add(groupMicrophones);

    layerTransform.add(groupRooms);

    layerTransform.add(groupRoomPartWallsPreview);

    layerTransform.add(overlayLabels);

    stage.add(layerTransform);

    stage.add(layerSelectionBox);

    tr.zIndex(layerTransform.getChildren().length - 1);   // make the TR node the highest node in layerTransform

    applyRoomPartStacking();

}

/* Rescale layerTransform nodes when canvas scale changes. */
function updateShapesBasedOnNewScale(layerSelectionBoxOnly = false) {
    /* data_scale keeps track of the scale of the stage related to units of metric/feet */

    if (!('data_scale' in stage)) {
        const oldScale = Number(layerTransform.data_scale);
        const oldPxOffset = Number(layerTransform.data_pxOffset);
        const oldPyOffset = Number(layerTransform.data_pyOffset);

        if (isNaN(oldScale)) return;

        if (oldScale / scale === 1) return;

        if (!layerSelectionBoxOnly) {
            updateNodeScaleLayer(layerTransform);
            updateKonvaBackgroundImageFloor();
        }

        updateLayerSelection(layerSelectionBox);

        function updateNodeScaleLayer(layer: KonvaLayerLike) {

            layer.getChildren().forEach((parentGroup) => {

                let theObjects = parentGroup.getChildren();

                for (let i = 0; i < theObjects.length; i++) {

                    updateNode(theObjects[i]);
                };

            })
        }

        function updateLayerSelection(layer: KonvaLayerLike) {

            layer.getChildren().forEach(child => {
                if ('name' in child && child !== wallBuilderRect && child !== wallWriterRect2 && child !== select2PointsRect && child !== panRectangle && child != polyBuilderRect) {

                    updateNode(child);
                }

            });
        }

        function updateNode(node: KonvaDrawNode) {

            let attrs = node.attrs;

            /* wallChairs is a Konva.Group (no fillPattern* — those are Shape methods); children are rebuilt at the new scale by the isWallChairs branch below. */

            if (node.data_deviceid === 'pathShape') {
                let newScaleX = scale / oldScale * node.scaleX();
                let newScaleY = scale / oldScale * node.scaleY();
                node.scaleX(newScaleX);
                node.scaleY(newScaleY);
            }

            /* Text items: recompute the Konva.Text child's fontSize for the new scale (computeWdTextKonvaFontSize); x/y reposition rides the standard branch below. */
            const deviceId = node.data_deviceid ?? '';
            if (isTextItem(deviceId)) {
                const inner = node.findOne?.('Text');
                if (inner instanceof Konva.Text) {
                    const __deviceDef = allDeviceTypes[deviceId];
                    const dataFs = (node.data_fontSize == null)
                        ? ((__deviceDef && __deviceDef.default_fontSize) || 20)
                        : Number(node.data_fontSize);
                    inner.fontSize(computeWdTextKonvaFontSize(Number(dataFs)));
                }
            }




            if ('x' in attrs) {

                let newX = pxOffset + ((scale / oldScale) * (node.x() - oldPxOffset));
                node.x(newX);
            }

            if (Array.isArray(attrs.points) && node instanceof Konva.Line) {
                const points: unknown[] = attrs.points;

                /* Canvas items (polyRoom etc.) store NODE-LOCAL points — the x/y branches
                 * already move the origin, so points only rescale by ratio. The offset form
                 * is for layerSelectionBox overlays whose points are absolute layer coords. */
                const isItemNode = 'data_deviceid' in node;
                const newPoints = points.map(function (value, index) {
                    let point = Number(value);
                    if (isItemNode) {
                        point = (scale / oldScale) * point;
                    } else if (index % 2 === 0) {
                        point = pxOffset + ((scale / oldScale) * (point - oldPxOffset));
                    } else {
                        point = pyOffset + ((scale / oldScale) * (point - oldPyOffset));
                    }
                    return point;
                })

                node.points(newPoints);


            }


            /* for the shading_group, scaling works. */
            if ('name' in attrs) {
                if (attrs.name === 'shading_group') {
                    let newScaleX = scale / oldScale * node.scaleX();
                    let newScaleY = scale / oldScale * node.scaleY();
                    node.scaleX(newScaleX);
                    node.scaleY(newScaleY);
                }

                if (attrs.name === 'wallBuilderConnectorLine') {
                    let newStrokeWidth = scale / oldScale * node.strokeWidth();
                    node.strokeWidth(newStrokeWidth);
                }
            }

            if ('y' in attrs) {
                let newY = pyOffset + ((scale / oldScale) * (node.y() - oldPyOffset));
                node.y(newY);
            }

            if ('width' in attrs) {
                let newWidth = scale / oldScale * node.width();
                node.width(newWidth);
            }

            if ('height' in attrs) {
                let newHeight = scale / oldScale * node.height();
                node.height(newHeight);
            }

            if ('radius' in attrs && typeof node.radius === 'function') {
                const newRadius = scale / oldScale * Number(node.radius());
                node.radius(newRadius);
            }

            if ('fillRadialGradientEndRadius' in attrs && typeof node.fillRadialGradientEndRadius === 'function') {
                let newFillRadialGradientEndRadius = scale / oldScale * node.fillRadialGradientEndRadius();
                node.fillRadialGradientEndRadius(newFillRadialGradientEndRadius);
            }


            //     layerTransform.batchDraw();
            // }

            /* dimensionLine is a Konva.Group: the width/height branches above rescaled the Group attrs, but its inner children aren't iterated by this loop, so repaint them from the new node.width(). */
            if (isDimensionLine(deviceId)) {
                updateDimensionLineWidget(node);
            }

            /* Same reasoning as dimensionLine: repaint wallChairs' inner chair Images at the rescaled Group size. */
            if (isWallChairs(deviceId)) {
                layoutWallChairsChildren(node);
            }

            /* Same reasoning: rebuild the EQX Group's base art + display overlay at the new scale. */
            if (isRoomKitEqx(deviceId)) {
                layoutRoomKitEqxChildren(node);
            }


        }
    }

    layerTransform.data_scale = scale;
    layerTransform.data_pxOffset = pxOffset;
    layerTransform.data_pyOffset = pyOffset;

}
