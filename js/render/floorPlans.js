/* Floor plan images on the canvas and their scaling controls. */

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
        document.getElementById('fileInputImage').value = '';

    }


    delete roomObj.backgroundImage;
    delete roomObj.backgroundImageFile;

    updateFloorPlanOpacityControl();

    turnOffBackgroundImageButtons();


}

function getKonvaBackgroundImageFloor() {
    let konvaBackgroundImageFloor = stage.find('#konvaBackgroundImageFloor')[0];
    return konvaBackgroundImageFloor;
}

function updateFloorPlanOpacityControl(value = 50) {
    const slider = document.getElementById('transparencySlider');
    slider.value = value;
    const percentage = `${slider.value}%`;
    slider.style.setProperty('--opacity-progress', percentage);
    document.getElementById('transparencyOutput').textContent = percentage;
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

    if ('backgroundImage' in roomObj) {
        /* backgroundImage.x/y are floor coords; activeRoomX/Y re-anchor them when zoomed into a Room Part (both 0 otherwise, mirroring the +activeRoomX write-back in canvasToJson). */
        let pixelX = scale * (roomObj.backgroundImage.x - activeRoomX) + pxOffset;
        let pixelY = scale * (roomObj.backgroundImage.y - activeRoomY) + pyOffset;
        let heightPixel = scale * roomObj.backgroundImage.height;
        let widthPixel = scale * roomObj.backgroundImage.width;

        let konvaBackgroundImageFloor = new Konva.Image({
            image: backgroundImageFloor,
            x: pixelX,
            y: pixelY,
            height: heightPixel,
            width: widthPixel,
            rotation: roomObj.backgroundImage.rotation,
            opacity: Number(roomObj.backgroundImage.opacity / 100),
            id: 'konvaBackgroundImageFloor',
            listening: false,
            name: roomObj.backgroundImage.name,
        });

        updateFloorPlanOpacityControl(roomObj.backgroundImage.opacity ?? 50);

        konvaBackgroundImageFloor.data_deviceid = 'backgroundImageFloor';

        layerBackgroundImageFloor.add(konvaBackgroundImageFloor);

        konvaBackgroundImageFloor.on('dragend', function konvaBackgroundImageFloorOnDragEnd() {
            canvasToJson();
        });


    }

}

function changeLayerBackgroundImageFl() {
    let checkBox = document.getElementById('resizeBackgroundImageCheckBox');

    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (!konvaBackgroundImageFloor) return;

    if (checkBox.checked) {
        document.getElementById("canvasDiv").style.cursor = "auto";
        konvaBackgroundImageFloor.listening(true);
        konvaBackgroundImageFloor.moveTo(layerSelectionBox);
        konvaBackgroundImageFloor.draggable(true);
        tr.nodes([]);
        movingBackgroundImage = true;
    } else {
        document.getElementById("canvasDiv").style.cursor = "auto";
        konvaBackgroundImageFloor.moveTo(layerBackgroundImageFloor);
        konvaBackgroundImageFloor.draggable(false);
        konvaBackgroundImageFloor.listening(false);
        movingBackgroundImage = false;
    }

    hideSelect2PointsShapes();
    updateModeStatusBadge();
}

function updateBackgroundImageScale() {
    let measurement = document.getElementById('backgroundImageMeasurement').value;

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
        if (roomObj.backgroundImage && roomObj.backgroundImage.bgImageId
            && typeof window !== 'undefined' && window.idbStore
            && typeof window.idbStore.bgImagesUpdate === 'function') {
            const scaledWidthMeters = konvaBackgroundImageFloor.width() / scale;
            const scaledHeightMeters = konvaBackgroundImageFloor.height() / scale;
            window.idbStore.bgImagesUpdate(roomObj.backgroundImage.bgImageId, {
                scaledWidthMeters: scaledWidthMeters,
                scaledHeightMeters: scaledHeightMeters
            });
        }

        document.getElementById('btnUpdateImageScale').disabled = true;

        hideSelect2PointsShapes();

    }
}

function resetBackgroundImageFloorSettings() {
    hideSelect2PointsShapes();
    document.getElementById('resizeBackgroundImageCheckBox').checked = false;
    changeLayerBackgroundImageFl();
    document.getElementById("canvasDiv").style.cursor = "auto";
}

function updateKonvaBackgroundImageFloor() {


    let konvaBackgroundImageFloor = getKonvaBackgroundImageFloor();

    if (!konvaBackgroundImageFloor) {
        return;
    }

    let oldScale, oldPxOffset, oldPyOffset;
    oldScale = layerTransform.data_scale;
    oldPxOffset = layerTransform.data_pxOffset;
    oldPyOffset = layerTransform.data_pyOffset;

    konvaBackgroundImageFloor.x(pxOffset + ((scale / oldScale) * (konvaBackgroundImageFloor.x() - oldPxOffset)));

    konvaBackgroundImageFloor.y(pxOffset + ((scale / oldScale) * (konvaBackgroundImageFloor.y() - oldPyOffset)));

    konvaBackgroundImageFloor.height(scale / oldScale * konvaBackgroundImageFloor.height());

    konvaBackgroundImageFloor.width(scale / oldScale * konvaBackgroundImageFloor.width());
}

function rotateBackgroundImage(rotationAmount, rotationCenter) {
    let node = stage.findOne('#konvaBackgroundImageFloor');

    if (node) {
        let nodeCenter = getNodeCenter(node);
        let newNodeXY = rotatePointAroundOrigin(nodeCenter.x, nodeCenter.y, rotationCenter.x, rotationCenter.y, rotationAmount);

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
    document.getElementById('resizeBackgroundImageCheckBox').disabled = false;
    document.getElementById('transparencySlider').disabled = false;
    document.getElementById('btnSelect2Points').disabled = false;
    document.getElementById('btnDeleteBackgroundImage').disabled = false;

}

function turnOffBackgroundImageButtons() {
    document.getElementById('resizeBackgroundImageCheckBox').disabled = true;
    document.getElementById('transparencySlider').disabled = true;
    document.getElementById('btnSelect2Points').disabled = true;
    document.getElementById('btnUpdateImageScale').disabled = true;
    document.getElementById('btnDeleteBackgroundImage').disabled = true;

}
