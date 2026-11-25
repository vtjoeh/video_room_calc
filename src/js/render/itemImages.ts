/* Item image caching, preload and small item highlights. */

interface HighlightImageAttributes {
    x: number;
    y: number;
    width: number;
    height: number;
}

type CachedImageCallback = (image: HTMLImageElement) => void;
type HighlightDataCallback = (dataUrl: string) => void;

function hasTopImageAndDimensions(value: CatalogDefinition | undefined): value is CatalogDefinition & { width: number; depth: number; topImage: string } {
    return !!value && typeof value.width === 'number' && typeof value.depth === 'number'
        && typeof value.topImage === 'string';
}

function itemCoordinate(value: unknown): number {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

function toggleHighlightItem(): void {
    tr.nodes(tr.nodes());
    smallItemsHighlight = !smallItemsHighlight;
    updateCreateHighlightImage()


}

function getListOfSmallDeviceTypes(minimumSize = 500): string[] {
    const smallDeviceTypeIdArray: string[] = [];

    for (const deviceTypeId in allDeviceTypes) {
        const type = allDeviceTypes[deviceTypeId];
        if (typeof type.width === 'number' && typeof type.depth === 'number'
            && type.width < minimumSize && type.depth < minimumSize) {
            smallDeviceTypeIdArray.push(type.id);
        }
    }

    return smallDeviceTypeIdArray;
}

function updateCreateHighlightImage(minimumSize = 500): void {
    /* get all images */

    const smallDeviceTypeIdArray = getListOfSmallDeviceTypes(minimumSize);
    const arraySmallItems = getListOfNodes(smallDeviceTypeIdArray);

    arraySmallItems.forEach((item: PlacedItemRecord) => {
        const deviceId = item.data_deviceid;
        if (!deviceId) return;
        const itemType = allDeviceTypes[deviceId];
        if (!hasTopImageAndDimensions(itemType)) return;
        let node = stage.findOne('#' + item.id);
        if (!node) return; /* zoomed into a Room Part — items in other rooms have no node */
        if (smallItemsHighlight) {
            let width = sizeToAddOultine / 1000 * scale;
            let height = sizeToAddOultine / 1000 * scale;

            if (roomObj.unit === 'feet') {
                width = width * 3.28084;
                height = height * 3.28084;
            }
            /* item.x/y are floor coords; activeRoomX/Y re-anchor when zoomed into a Room Part (0 otherwise) — same convention as insertShapeItem's pixelX/Y */
            let centerX = ((itemCoordinate(item.x) - activeRoomX) * scale) + pxOffset;
            let centerY = ((itemCoordinate(item.y) - activeRoomY) * scale) + pyOffset;

            let cornerXY = findUpperLeftXY({ x: centerX, y: centerY, rotation: itemCoordinate(item.rotation), width: width, height: height });

            let newItemAttr = { x: cornerXY.x, y: cornerXY.y, width: width, height: height }

            updateSingleHighlightImage(node, item, newItemAttr);


        } else {
            let width = itemType.width / 1000 * scale;
            let height = itemType.depth / 1000 * scale;

            if (roomObj.unit === 'feet') {
                width = width * 3.28084;
                height = height * 3.28084;
            }

            let centerX = ((itemCoordinate(item.x) - activeRoomX) * scale) + pxOffset;
            let centerY = ((itemCoordinate(item.y) - activeRoomY) * scale) + pyOffset;

            let cornerXY = findUpperLeftXY({ x: centerX, y: centerY, rotation: itemCoordinate(item.rotation), width: width, height: height });

            getCachedImage(VRC.items.imageUrl(itemType.topImage), (newImageObj) => {
                node.image(newImageObj);
                node.x(cornerXY.x);
                node.y(cornerXY.y);
                node.width(width);
                node.height(height);

                let textLabel = stage.findOne('#label~' + node.id());

                if (textLabel) {
                    moveLabel(node, textLabel);
                }
            });
        }
    });
}

function getCachedImage(src: string, onReady: CachedImageCallback): void {
    let img = _imageElementCache.get(src);
    if (!img) {
        img = new Image();
        _imageElementCache.set(src, img);
        img.src = src;
    }
    if (img.complete && img.naturalWidth > 0) {
        queueMicrotask(() => onReady(img));
    } else {
        img.addEventListener('load', () => onReady(img), { once: true });
    }
}

/* Render the orange-outline composite for a small device once per deviceId, cache the data URL,
 * and destroy the temp stage. Konva registers every Stage in Konva.stages until destroy() is
 * called, so the old build-per-insert version leaked one hidden stage per call. */
function getHighlightImageDataUrl(deviceId: string, onReady: HighlightDataCallback): void {
    const cached = _highlightImageDataUrlCache.get(deviceId);
    if (cached) {
        onReady(cached);
        return;
    }

    const imageSize = 200; /* pixels */
    const picScale = imageSize / sizeToAddOultine;
    const itemType = allDeviceTypes[deviceId];
    if (!hasTopImageAndDimensions(itemType)) return;

    const divContainer = document.createElement('div');
    divContainer.style.display = 'none';
    document.body.appendChild(divContainer);

    const tempStage = new Konva.Stage({
        container: divContainer,
        width: imageSize,
        height: imageSize,
    });
    const layer = new Konva.Layer();
    tempStage.add(layer);
    layer.add(createHighlightRect());

    getCachedImage(VRC.items.imageUrl(itemType.topImage), (imageObj) => {
        layer.add(new Konva.Image({
            x: (imageSize - (picScale * itemType.width)) / 2,
            y: (imageSize - (picScale * itemType.depth)) / 2,
            image: imageObj,
            width: picScale * itemType.width,
            height: picScale * itemType.depth,
        }));
        const dataUrl = tempStage.toDataURL();
        tempStage.destroy();
        divContainer.remove();
        _highlightImageDataUrlCache.set(deviceId, dataUrl);
        onReady(dataUrl);
    });
}

function updateSingleHighlightImage(node: InventoryCanvasNode, item: PlacedItemRecord, newItemAttr: HighlightImageAttributes): void {
    if (!item.data_deviceid) return;
    getHighlightImageDataUrl(item.data_deviceid, (dataUrl) => {
        getCachedImage(dataUrl, (cardImage) => {
            node.image(cardImage);
            node.width(newItemAttr.width);
            node.height(newItemAttr.height);
            node.x(newItemAttr.x);
            node.y(newItemAttr.y);

            let textLabel = stage.findOne('#label~' + node.id());
            if (textLabel) {
                moveLabel(node, textLabel);
            }
        });
    });
}

function createHighlightRect(): InventoryCanvasNode {
    const rect = new Konva.Rect({
        x: 8,
        y: 8,
        width: 184,
        height: 184,
        stroke: '#FFA500',
        strokeWidth: 16,
        cornerRadius: 100,
        fill: '#0001',
    });
    return rect;
}

function createHighlightImage(deviceId: string, onReady: CachedImageCallback, minimumSize = 500): void {
    const itemType = allDeviceTypes[deviceId];
    if (!hasTopImageAndDimensions(itemType)) return;
    if (itemType.width >= minimumSize || itemType.depth >= minimumSize) return;
    getHighlightImageDataUrl(deviceId, (dataUrl) => getCachedImage(dataUrl, onReady));
}

/* Cache top images so canvas inserts still work if the internet drops. */
function preLoadTopImages(): void {
    [videoDevices, microphones, displays, chairs].forEach(list => {
        list.forEach((item) => {
            if (typeof item.topImage === 'string') {
                getCachedImage(VRC.items.imageUrl(item.topImage), () => { });
            }
        });
    });
}
