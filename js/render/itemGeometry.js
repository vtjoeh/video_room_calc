/* Coordinate transforms and measurement for placed items. */

/* Derived height (current unit) for ceiling-hung items: ceiling height minus the stored
 * base elevation (data_zPosition). Never stored on the item — the Details Height input
 * shows it read-only, and the WD export recomputes it in meters. */
function ceilingPoleDerivedHeight(baseZ) {
    const ceilH = Number(activeRoomHeight())
        || (defaultWallHeight * (roomObj.unit === 'feet' ? 3.28084 : 1));
    return Math.max(0.01, round(ceilH - (Number(baseZ) || 0)));
}

function findUpperLeftXY(shape) {

    return {
        x:
            shape.x
            - (shape.width / 2) * Math.cos(Math.PI / 180 * shape.rotation)
            - (shape.height / 2) * Math.sin(Math.PI / 180 * (-shape.rotation)),
        y:
            shape.y -
            (shape.height / 2) * Math.cos(Math.PI / 180 * shape.rotation) -
            (shape.width / 2) * Math.sin(Math.PI / 180 * shape.rotation)
    };
}

/* Four corners in room units; pathShape/polyRoom use getClientRect. */
function findFourCorners(item) {

    let shapeCorners = [];

    let width, height;

    /* pathShape/polyRoom: bbox from live Konva node. */
    if (item.data_deviceid === 'pathShape' || item.data_deviceid === 'polyRoom') {
        const node = stage.findOne('#' + item.id);
        if (node) {
            let b = node.getClientRect();

            /* getClientRect() bakes in the stage pan position (stage.x/y) AND zoom (stage.scaleX/Y); pxOffset/scale are un-panned, un-zoomed logical pixels, so invert both (subtract stage position, divide by stage scale) or a scrolled/zoomed bbox mis-classifies the shape in the off-stage filter. See getAbsolutePointsOfLine for the same guard and the scroll/reset race it defends against. */
            const stageScaleX = stage.scaleX() || 1;
            const stageScaleY = stage.scaleY() || 1;
            /* +activeRoomX/Y so corners are FLOOR coords (0 when zoomed out). getClientRect() is on-screen pixels, so without this the bbox comes back relative to the active Room Part — the off-stage/intersection tests (listItemsOffStage, inventory) compare against floor-coord room borders, so an offset room would wrongly filter this shape out of the WD export. Matches the (pixel - pxOffset)/scale + activeRoomX convention used everywhere else. */
            let x = (((b.x - stage.x()) / stageScaleX - pxOffset) / scale) + activeRoomX;
            let y = (((b.y - stage.y()) / stageScaleY - pyOffset) / scale) + activeRoomY;
            let width = (b.width / stageScaleX) / scale;
            let height = (b.height / stageScaleY) / scale;

            shapeCorners[0] = { x: x, y: y };
            shapeCorners[1] = { x: x + width, y: y };
            shapeCorners[2] = { x: x + width, y: y + height };
            shapeCorners[3] = { x: x, y: y + height };
        }
        else {
            /* if the node does not exist, return fake corners */
            shapeCorners[0] = { x: -20, y: -20 };
            shapeCorners[1] = { x: -20, y: -10 };
            shapeCorners[2] = { x: -10, y: -10 };
            shapeCorners[3] = { x: -10, y: -20 };

        }
    }
    else if ('width' in item) {
        width = item.width;
        height = item.height;

        shapeCorners[0] = { x: item.x, y: item.y };
        shapeCorners[1] = findNewTransformationCoordinate(item, -width, 0);
        shapeCorners[2] = findNewTransformationCoordinate(item, -width, -height);
        shapeCorners[3] = findNewTransformationCoordinate(item, 0, -height);

    } else {
        width = allDeviceTypes[item.data_deviceid].width / 1000;
        height = allDeviceTypes[item.data_deviceid].depth / 1000;

        if (roomObj.unit === 'feet') {
            width = width * 3.28084;
            height = height * 3.28084;
        }

        shapeCorners[0] = findNewTransformationCoordinate(item, width / 2, height / 2);
        shapeCorners[1] = findNewTransformationCoordinate(item, -width / 2, height / 2);
        shapeCorners[2] = findNewTransformationCoordinate(item, - width / 2, - height / 2);
        shapeCorners[3] = findNewTransformationCoordinate(item, width / 2, - height / 2);

    }

    return shapeCorners;
}

function findFourCornersOfNode(node) {
    let width = node.width();
    let height = node.height();
    let x = node.x();
    let y = node.y();
    let rotation = node.rotation();
    let shapeCorners = [];

    if (!rotation) {
        rotation = 0;
    }

    if (width === null || height === null || node.data_deviceid === 'pathShape') {
        let b = node.getClientRect();
        let x = b.x;
        let y = b.y;
        let width = b.width;
        let height = b.height;

        shapeCorners[0] = { x: x, y: y };
        shapeCorners[1] = { x: x + width, y: y };
        shapeCorners[2] = { x: x + width, y: y + height };
        shapeCorners[3] = { x: x, y: y + height };
    } else {
        let attrs = {};
        attrs.x = x;
        attrs.y = y;
        attrs.rotation = rotation;

        shapeCorners[0] = { x: x, y: y };
        shapeCorners[1] = findNewTransformationCoordinate(attrs, -width, 0);
        shapeCorners[2] = findNewTransformationCoordinate(attrs, -width, -height);
        shapeCorners[3] = findNewTransformationCoordinate(attrs, 0, -height);
    }

    return shapeCorners;
}

/* returns the bounding box of a node in the local unit (meters/feet) */
function getBoundingBoxInUnit(node) {


    if (node instanceof Konva.Line) {

        return getAbsolutePointsOfLine(node);

    } else {
        let shapeCorners = [];
        let item = (typeof roomObjItemsMap !== 'undefined' && roomObjItemsMap.get(node.id()))
            || (Array.isArray(roomObj.items) ? roomObj.items.find(s => s.id === node.id()) : undefined);

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;



        shapeCorners[0] = { x: item.x, y: item.y };
        shapeCorners[1] = findNewTransformationCoordinate(item, -item.width, 0);
        shapeCorners[2] = findNewTransformationCoordinate(item, -item.width, -item.height);
        shapeCorners[3] = findNewTransformationCoordinate(item, 0, -item.height);

        shapeCorners.forEach(point => {

            if (point.x < minX) {
                minX = point.x;
            }

            if (point.y < minY) {
                minY = point.y;
            }

            if (point.x > maxX) {
                maxX = point.x;
            }

            if (point.y > maxY) {
                maxY = point.y;
            }

        });





        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY, corners: shapeCorners };
    }

}

// Function to get absolute positions of all points in a line for konva.
function getAbsolutePointsOfLine(node, pixelUnit = false) {
    const localPoints = node.points();
    const absoluteTransform = node.getAbsoluteTransform(); // Get the combined transform
    const absolutePoints = [];
    const unitPoints = [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    // Konva points array is flat: [x1, y1, x2, y2, ...]
    for (let i = 0; i < localPoints.length; i += 2) {
        const localPoint = {
            x: localPoints[i],
            y: localPoints[i + 1]
        };

        // Apply the absolute transform to the local point to get the stage position
        const absolutePoint = absoluteTransform.point(localPoint);
        absolutePoints.push(absolutePoint);
    }


    absolutePoints.forEach((point, index) => {

        let x, y;

        if (pixelUnit) {
            x = point.x;
            y = point.y;
        } else {
            /* getAbsoluteTransform() bakes in the stage's pan position (stage.x/y, set to -scrollLeft/-scrollTop by repositionStage on scroll) AND its zoom (stage.scaleX/Y), but pxOffset/scale are un-panned, un-zoomed logical pixels. Invert both — subtract the stage position, divide by the stage scale — so the bbox is correct regardless of scroll/zoom. Without this, toolbar-zooming (zoomValue > 100) and scrolling to a Room Part before double-clicking it reads an offset/inflated bbox → wrong activeRoomX/Y (room mislocated) and wrong bounds (items filtered off-stage → room looks empty). The reset in zoomRoomPart clears scroll but repositionStage runs on the async scroll event, so stage.x/y can still hold the pre-reset pan when this runs synchronously. */
            const stageScaleX = stage.scaleX() || 1;
            const stageScaleY = stage.scaleY() || 1;
            /* +activeRoomX/Y so the result is FLOOR coords (0 when zoomed out). Without this, computing a polyRoom's bbox while already zoomed into another Room Part returns coords relative to the active room, so switching rooms mislocates everything. Matches the (pixel - pxOffset)/scale + activeRoomX convention used everywhere else. */
            x = (((point.x - stage.x()) / stageScaleX - pxOffset) / scale) + activeRoomX;
            y = (((point.y - stage.y()) / stageScaleY - pyOffset) / scale) + activeRoomY;
        }


        if (x > maxX) {
            maxX = x;
        }

        if (y > maxY) {
            maxY = y;
        }

        if (x < minX) {
            minX = x;
        }

        if (y < minY) {
            minY = y;
        }

        unitPoints[index] = { x: x, y: y };
    });


    return { corners: unitPoints, x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function findNewTransformationCoordinate(item, deltaX, deltaY) {
    return {
        x:
            item.x
            - (deltaX) * Math.cos(Math.PI / 180 * item.rotation)
            - (deltaY) * Math.sin(Math.PI / 180 * (-item.rotation)),
        y:
            item.y -
            (deltaY) * Math.cos(Math.PI / 180 * item.rotation) -
            (deltaX) * Math.sin(Math.PI / 180 * item.rotation)
    };
}

/* Get center of a shape from upper left x, upper right y cooridnate. A shape comes from Canvas / Konva.js */
function getNodeCenter(node) {

    return {

        x:
            node.x()
            + (node.width() / 2) * Math.cos(Math.PI / 180 * node.rotation())
            + (node.height() / 2) * Math.sin(Math.PI / 180 * (-node.rotation())),
        y:
            node.y() +
            (node.height() / 2) * Math.cos(Math.PI / 180 * node.rotation()) +
            (node.width() / 2) * Math.sin(Math.PI / 180 * node.rotation())
    };
}

/* Get center of an item from upper left x, y cooridnates. An 'item' is found in roomObj.items[] */
function getItemCenter(item) {

    return {
        x:
            item.x
            + (item.width / 2) * Math.cos(Math.PI / 180 * item.rotation)
            + (item.height / 2) * Math.sin(Math.PI / 180 * (-item.rotation)),
        y:
            item.y +
            (item.height / 2) * Math.cos(Math.PI / 180 * item.rotation) +
            (item.width / 2) * Math.sin(Math.PI / 180 * item.rotation)
    }

}

function getListOfNodes(smallDeviceTypeIdArray) {
    let arraySmallItems = [];
    roomObj.items.forEach(item => {
        if (smallDeviceTypeIdArray.includes(item.data_deviceid)) {
            arraySmallItems.push(item);
        }
    });

    return arraySmallItems;
}
