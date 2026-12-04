const canvasItemBands = new Map<number, KonvaGroupLike>();
const canvasItemPositions = new Map<string, number>();
let nextCanvasItemPosition = 0;

function compareCanvasItemOrder(orderA: number, positionA: number, orderB: number, positionB: number): number {
    if (orderA !== orderB) return orderA - orderB;
    // These bands used to insert new nodes at index zero.
    const prepend = orderA === itemRenderOrderGroups.structureBack
        || orderA === itemRenderOrderGroups.floorObjectsBack
        || orderA === itemRenderOrderGroups.videoEquipmentBack;
    return prepend ? positionB - positionA : positionA - positionB;
}

function reserveCanvasItemPosition(id: string): void {
    if (!canvasItemPositions.has(id)) canvasItemPositions.set(id, nextCanvasItemPosition++);
}

function syncCanvasItemPositions(items: PlacedItemRecord[]): void {
    canvasItemPositions.clear();
    nextCanvasItemPosition = 0;
    for (const item of items) reserveCanvasItemPosition(item.id);

    for (const [order, band] of canvasItemBands) {
        band.getChildren().filter(node => node.data_deviceid)
            .sort((a, b) => compareCanvasItemOrder(order, canvasItemPosition(a), order, canvasItemPosition(b)))
            .forEach((node, index) => node.zIndex(index));
    }
}

function canvasItemPosition(node: KonvaDrawNode): number {
    return canvasItemPositions.get(node.id()) ?? nextCanvasItemPosition;
}

function clearCanvasItemBands(): void {
    for (const band of canvasItemBands.values()) band.destroy();
    canvasItemBands.clear();
}

function arrangeCanvasItemStack(): void {
    const coverage: Array<[number, KonvaGroupLike]> = [
        [350, cameraCoverage],
        [400, displayDistanceCoverage],
        [800, microphoneCoverage],
        [900, speakerCoverage],
    ];
    const paintBands = [...coverage, ...canvasItemBands].sort(([a], [b]) => a - b)
        .filter(([order]) => order !== -Infinity)
        .map(([, band]) => band);
    const roomBackdrop = canvasItemBands.get(-Infinity);
    const stack = [
        ...(roomBackdrop ? [roomBackdrop] : []),
        groupGroupRects, groupCustomItemRects,
        ...paintBands,
        groupRoomPartWallsPreview, overlayLabels, tr,
    ];
    stack.forEach((node, index) => {
        if (!node.getParent()) layerTransform.add(node);
        node.zIndex(index);
    });
}

function addCanvasItemNode(node: KonvaDrawNode, definition: CatalogDefinition): void {
    const order = isActiveRoomPart && definition.parentGroup === 'rooms' ? -Infinity : definition.renderOrder;
    if (order === undefined) throw new Error(`Missing canvas render order for ${definition.id}`);

    let band = canvasItemBands.get(order);
    if (!band) {
        band = new Konva.Group();
        canvasItemBands.set(order, band);
        arrangeCanvasItemStack();
    }

    // Reserve the position before image loading so paint order does not depend on fetch timing.
    reserveCanvasItemPosition(node.id());
    const position = canvasItemPosition(node);
    const children = band.getChildren();
    const index = children.findIndex(sibling => !sibling.data_deviceid
        || compareCanvasItemOrder(order, canvasItemPosition(sibling), order, position) > 0);
    band.add(node);
    if (index >= 0) node.zIndex(index);
}

function getCanvasItemCategory(node: KonvaDrawNode): CatalogCategory | undefined {
    return node.data_deviceid ? allDeviceTypes[node.data_deviceid]?.parentGroup : undefined;
}

function getCanvasItemNodes(category?: CatalogCategory): KonvaDrawNode[] {
    return Array.from(canvasItemBands.entries()).sort(([a], [b]) => a - b)
        .flatMap(([, band]) => band.getChildren().filter(node =>
            node.data_deviceid && (!category || getCanvasItemCategory(node) === category)));
}
