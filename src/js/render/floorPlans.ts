/* Floor plan images on the canvas and their scaling controls. */

function requiredFloorPlanElement(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Missing floor plan control: ${id}`);
    return element;
}

function requiredFloorPlanInput(id: string): HTMLInputElement {
    const element = requiredFloorPlanElement(id);
    if (!(element instanceof HTMLInputElement)) throw new Error(`Floor plan control is not an input: ${id}`);
    return element;
}

function requiredFloorPlanDisabledControl(id: string): HTMLInputElement | HTMLButtonElement {
    const element = requiredFloorPlanElement(id);
    if (!(element instanceof HTMLInputElement) && !(element instanceof HTMLButtonElement)) {
        throw new Error(`Floor plan control cannot be disabled: ${id}`);
    }
    return element;
}

function createKonvaBackgroundImageFloor(x = pxOffset - 5, y = pyOffset - 5, height = stage.height() * 1.05, opacity = 0.5) {

    /* remove previous instances of the background image */
    let tempKonvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (tempKonvaBackgroundImageFloor) {
        tempKonvaBackgroundImageFloor.destroy();
    }

    let konvaBackgroundImageFloor = new Konva.Image({
        image: backgroundImageFloor,
        x: x,
        y: y,
        height: height,
        opacity: opacity,
        id: 'konvaBackgroundImageFloor',
        listening: false
    });

    konvaBackgroundImageFloor.data_deviceid = 'backgroundImageFloor';

    konvaBackgroundImageFloor.on('dragend', function konvaBackgroundImageFloorOnDragend() {
        canvasToJson();
    });

    return konvaBackgroundImageFloor;
}

function deleteBackgroundImageConfirmation() {
    let text = "Delete Room Floor Plan Background?";
    if (confirm(text) == true) {
        deleteBackgroundImage();
    }
}

function deleteBackgroundImage() {
    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (konvaBackgroundImageFloor) {
        konvaBackgroundImageFloor.destroy();
        requiredFloorPlanInput('fileInputImage').value = '';

    }


    delete roomObj.backgroundImage;
    delete roomObj.backgroundImageFile;

    updateFloorPlanOpacityControl();

    turnOffBackgroundImageButtons();


}

function getKonvaBackgroundImageFloor(): KonvaDrawNode | undefined {
    return stage.find('#konvaBackgroundImageFloor')[0] as KonvaDrawNode | undefined;
}

function updateFloorPlanOpacityControl(value: number | string = 50): void {
    const slider = requiredFloorPlanInput('transparencySlider');
    slider.value = String(value);
    const percentage = `${slider.value}%`;
    slider.style.setProperty('--opacity-progress', percentage);
    requiredFloorPlanElement('transparencyOutput').textContent = percentage;
}

function changeTransparency(value = 50) {
    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();
    if (!konvaBackgroundImageFloor) return;

    updateFloorPlanOpacityControl(value);
    konvaBackgroundImageFloor.opacity(value / 100);

    if (!roomObj.backgroundImage) {
        roomObj.backgroundImage = {};
    }
    roomObj.backgroundImage.opacity = value;
}

function insertKonvaBackgroundImageFloor() {

    let tempKonvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (tempKonvaBackgroundImageFloor) {
        tempKonvaBackgroundImageFloor.destroy();
    }

    const backgroundImage = roomObj.backgroundImage;
    if (backgroundImage) {
        const x = Number(backgroundImage.x);
        const y = Number(backgroundImage.y);
        const width = Number(backgroundImage.width);
        const height = Number(backgroundImage.height);
        if (![x, y, width, height].every(Number.isFinite)) return;
        /* backgroundImage.x/y are floor coords; activeRoomX/Y re-anchor them when zoomed into a Room Part (both 0 otherwise, mirroring the +activeRoomX write-back in canvasToJson). */
        let pixelX = scale * (x - activeRoomX) + pxOffset;
        let pixelY = scale * (y - activeRoomY) + pyOffset;
        let heightPixel = scale * height;
        let widthPixel = scale * width;

        let konvaBackgroundImageFloor = new Konva.Image({
            image: backgroundImageFloor,
            x: pixelX,
            y: pixelY,
            height: heightPixel,
            width: widthPixel,
            rotation: backgroundImage.rotation ?? 0,
            opacity: Number(backgroundImage.opacity ?? 50) / 100,
            id: 'konvaBackgroundImageFloor',
            listening: false,
            name: backgroundImage.name,
        });

        updateFloorPlanOpacityControl(backgroundImage.opacity ?? 50);

        konvaBackgroundImageFloor.data_deviceid = 'backgroundImageFloor';

        layerBackgroundImageFloor.add(konvaBackgroundImageFloor);

        konvaBackgroundImageFloor.on('dragend', function konvaBackgroundImageFloorOnDragEnd() {
            canvasToJson();
        });


    }

}

function changeLayerBackgroundImageFl() {
    const checkBox = requiredFloorPlanInput('resizeBackgroundImageCheckBox');

    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (!konvaBackgroundImageFloor) return;

    if (checkBox.checked) {
        requiredFloorPlanElement("canvasDiv").style.cursor = "auto";
        konvaBackgroundImageFloor.listening(true);
        konvaBackgroundImageFloor.moveTo(layerSelectionBox);
        konvaBackgroundImageFloor.draggable(true);
        tr.nodes([]);
        movingBackgroundImage = true;
    } else {
        requiredFloorPlanElement("canvasDiv").style.cursor = "auto";
        konvaBackgroundImageFloor.moveTo(layerBackgroundImageFloor);
        konvaBackgroundImageFloor.draggable(false);
        konvaBackgroundImageFloor.listening(false);
        movingBackgroundImage = false;
    }

    hideSelect2PointsShapes();
    updateModeStatusBadge();
}

function updateBackgroundImageScale() {
    const measurement = Number(requiredFloorPlanInput('backgroundImageMeasurement').value);

    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (!konvaBackgroundImageFloor) return;

    if (isNaN(measurement) || measurement < 0.1) {
        alert('Please enter a number larger than 0.1');
        return;
    } else {
        let points = distanceLine.points();
        let x1 = points[0];
        let y1 = points[1];
        let x2 = points[2];
        let y2 = points[3];

        let pixelDistance = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);

        let imageHeight = konvaBackgroundImageFloor.height();


        let imageWidth = konvaBackgroundImageFloor.width();

        let pointsActualDistance = pixelDistance / scale;

        if (pointsActualDistance < 0.05) {
            alert('Please select two points by dragging the mouse');
            return;
        }

        konvaBackgroundImageFloor.height(imageHeight * measurement / pointsActualDistance);

        konvaBackgroundImageFloor.width(imageWidth * measurement / pointsActualDistance);

        /* Persist calibrated scale to IDB for Recent Floor Plans re-apply. */
        if (roomObj.backgroundImage?.bgImageId
            && typeof window !== 'undefined' && window.idbStore
            && typeof window.idbStore.bgImagesUpdate === 'function') {
            const scaledWidthMeters = konvaBackgroundImageFloor.width() / scale;
            const scaledHeightMeters = konvaBackgroundImageFloor.height() / scale;
            window.idbStore.bgImagesUpdate(roomObj.backgroundImage.bgImageId, {
                scaledWidthMeters: scaledWidthMeters,
                scaledHeightMeters: scaledHeightMeters
            });
        }

        requiredFloorPlanDisabledControl('btnUpdateImageScale').disabled = true;

        hideSelect2PointsShapes();

    }
}

function resetBackgroundImageFloorSettings() {
    hideSelect2PointsShapes();
    requiredFloorPlanInput('resizeBackgroundImageCheckBox').checked = false;
    changeLayerBackgroundImageFl();
    requiredFloorPlanElement("canvasDiv").style.cursor = "auto";
}

function updateKonvaBackgroundImageFloor() {


    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (!konvaBackgroundImageFloor) {
        return;
    }

    const oldScale = Number(layerTransform.data_scale);
    const oldPxOffset = Number(layerTransform.data_pxOffset);
    const oldPyOffset = Number(layerTransform.data_pyOffset);

    konvaBackgroundImageFloor.x(pxOffset + ((scale / oldScale) * (konvaBackgroundImageFloor.x() - oldPxOffset)));

    konvaBackgroundImageFloor.y(pxOffset + ((scale / oldScale) * (konvaBackgroundImageFloor.y() - oldPyOffset)));

    konvaBackgroundImageFloor.height(scale / oldScale * konvaBackgroundImageFloor.height());

    konvaBackgroundImageFloor.width(scale / oldScale * konvaBackgroundImageFloor.width());
}

function rotateBackgroundImage(rotationAmount: number, rotationCenter: GeometryPoint): void {
    const node = stage.findOne('#konvaBackgroundImageFloor') as KonvaDrawNode | null;

    if (node) {
        const nodeCenter = getNodeCenter(node);
        const newNodeXY = rotatePointAroundOrigin(nodeCenter.x, nodeCenter.y, rotationCenter.x, rotationCenter.y, rotationAmount);

        let totalRotation = normalizeDegree(node.rotation() + rotationAmount);

        let nodeCornerXY = findUpperLeftXY({ x: newNodeXY.x, y: newNodeXY.y, rotation: totalRotation, width: node.width(), height: node.height() })
        node.x(nodeCornerXY.x);
        node.y(nodeCornerXY.y);

        node.offsetX(nodeCenter.x - node.x());
        node.offsetY(nodeCenter.y - node.y());

        node.rotation(totalRotation);

        node.offsetX(0); /* reset the offsetX and offsetY back to zero */
        node.offsetY(0);

    }
}

function turnOnBackgroundImageButtons() {
    requiredFloorPlanInput('resizeBackgroundImageCheckBox').disabled = false;
    requiredFloorPlanInput('transparencySlider').disabled = false;
    requiredFloorPlanDisabledControl('btnSelect2Points').disabled = false;
    requiredFloorPlanDisabledControl('btnDeleteBackgroundImage').disabled = false;

}

function turnOffBackgroundImageButtons() {
    requiredFloorPlanInput('resizeBackgroundImageCheckBox').disabled = true;
    requiredFloorPlanInput('transparencySlider').disabled = true;
    requiredFloorPlanDisabledControl('btnSelect2Points').disabled = true;
    requiredFloorPlanDisabledControl('btnUpdateImageScale').disabled = true;
    requiredFloorPlanDisabledControl('btnDeleteBackgroundImage').disabled = true;

}
