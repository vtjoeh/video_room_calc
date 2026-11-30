interface RoomTemplate {
    id: string;
    name: string;
    url: string;
    image?: string;
    note?: string;
    noteUrl?: string;
}

interface KonvaContainerLike {
    getChildren(): KonvaDrawNode[];
}

interface KonvaStageLike extends KonvaDrawNode, KonvaContainerLike {
    container(): HTMLDivElement;
    destroy(): void;
    add(...layers: KonvaLayerLike[]): this;
    size(size: { width: number; height: number }): this;
    getPointerPosition(): GeometryPoint | null;
    toDataURL(options?: { pixelRatio?: number }): string;
    width(): number;
    width(value: number): this;
    height(): number;
    height(value: number): this;
    find(selector: string | ((node: KonvaDrawNode) => boolean)): KonvaDrawNode[];
    findOne(selector: string): KonvaDrawNode | null;
}

interface InventoryCanvasNode extends TransformableKonvaNode {
    width(): number;
    width(value: number): this;
    height(): number;
    height(value: number): this;
    image(): HTMLImageElement | undefined;
    image(value: HTMLImageElement): this;
}

interface KonvaCanvasEvent<T extends Event = Event> {
    target: KonvaDrawNode;
    currentTarget: KonvaDrawNode;
    evt: T;
    cancelBubble?: boolean;
}

interface KonvaTransformLike {
    copy(): KonvaTransformLike;
    invert(): KonvaTransformLike;
    point(point: GeometryPoint): GeometryPoint;
}

interface KonvaDrawNode extends InventoryCanvasNode {
    draw(): this;
    findAncestor(selector: string, includeSelf?: boolean, stopNode?: KonvaDrawNode): KonvaDrawNode | undefined;
    setAttrs(attrs: KonvaNodeOptions): this;
    dragDistance(distance: number): this;
    scale(point: GeometryPoint): this;
    position(): GeometryPoint;
    position(point: GeometryPoint): this;
    getLayer(): KonvaLayerLike | null;
    scaleX(): number;
    scaleX(value: number): this;
    scaleY(): number;
    scaleY(value: number): this;
    attrs: Record<string, unknown>;
    [key: string]: unknown;
    getChildren(): KonvaDrawNode[];
    findOne?(selector: string): KonvaDrawNode | null | undefined;
    data_groupId?: string | null;
    data_customItemId?: string | null;
    data_layerId?: string;
    getClientRect(options?: { skipShadow?: boolean; relativeTo?: KonvaDrawNode }): { x: number; y: number; width: number; height: number };
    getParent(): KonvaGroupLike | null;
    name(): string;
    name(value: string): this;
    clone(): this;
    getAbsoluteTransform(top?: KonvaStageLike): KonvaTransformLike;
    destroy(): void;
    on<T extends Event = Event>(event: string, listener: (event: KonvaCanvasEvent<T>) => void): this;
    show(): this;
    hide(): this;
    data_origFill?: string;
    data_origStroke?: string;
    data_origStrokeWidth?: number;
    data_origOpacity?: number;
    fill(): string | undefined;
    fill(color: string | undefined): this;
    stroke(): string | undefined;
    stroke(color: string | undefined): this;
    strokeWidth(): number;
    strokeWidth(width: number): this;
    strokeEnabled(enabled: boolean): this;
    dash(segments: number[]): this;
    shadowColor(color: string): this;
    shadowBlur(radius: number): this;
    shadowEnabled(enabled: boolean): this;
    fillPatternImage(image: HTMLImageElement | null): this;
    zIndex(index: number): this;
    moveToTop(): boolean;
    visible(): boolean;
    visible(value: boolean): this;
    isVisible(): boolean;
    opacity(): number;
    opacity(value: number): this;
    rotation(): number;
    rotation(value: number): this;
    offsetX(): number;
    offsetX(value: number): this;
    offsetY(): number;
    offsetY(value: number): this;
    listening(): boolean;
    listening(value: boolean): this;
    absolutePosition(): GeometryPoint;
    absolutePosition(position: GeometryPoint): this;
    isDragging(): boolean;
    draggable(): boolean;
    draggable(value: boolean): this;
    moveTo(layer: KonvaGroupLike): this;
}

interface KonvaPathLike extends KonvaDrawNode {
    data(path: string): this;
    getSelfRect(): { x: number; y: number; width: number; height: number };
}

interface KonvaCircleLike extends KonvaDrawNode {
    radius(radius: number): this;
}

interface KonvaLineLike extends KonvaDrawNode {
    points(points: number[]): this;
    points(): number[];
}

interface KonvaGroupLike extends KonvaDrawNode, KonvaContainerLike {
    clip(bounds: { x: number; y: number; width: number; height: number }): this;
    findOne(selector: string): KonvaDrawNode | undefined;
    add(...nodes: KonvaDrawNode[]): this;
    find(selector: string | ((node: KonvaDrawNode) => boolean)): KonvaDrawNode[];
}

interface KonvaLayerLike extends KonvaGroupLike {
    destroyChildren(): this;
    batchDraw(): this;
    getIntersection(point: GeometryPoint): KonvaDrawNode | null;
    draw(): this;
    data_scale?: number;
    data_pxOffset?: number;
    data_pyOffset?: number;
}

interface KonvaNodeOptions {
    id?: string;
    name?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    opacity?: number;
    visible?: boolean;
    listening?: boolean;
    draggable?: boolean;
    [option: string]: unknown;
}

interface KonvaTransformerBox {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
}

interface KonvaTransformerAnchor extends KonvaDrawNode {
    cornerRadius(radius: number): this;
    fillPatternOffset(offset: GeometryPoint): this;

}

interface KonvaTransformerLike extends KonvaGroupLike {
    nodes(): KonvaDrawNode[];
    nodes(nodes: KonvaDrawNode[]): void;
    shouldOverdrawWholeArea(enabled: boolean): this;
    borderStrokeWidth(width: number): this;
    getActiveAnchor(): string | null;
    rotationSnaps(angles: number[]): void;
    enabledAnchors(anchors: string[]): this;
    resizeEnabled(enabled: boolean): this;
    isDragging(): boolean;
    boundBoxFunc(callback: (oldBox: KonvaTransformerBox, newBox: KonvaTransformerBox) => KonvaTransformerBox): this;
    anchorStyleFunc(callback: (anchor: KonvaTransformerAnchor) => void): this;
}

interface KonvaGlobal {
    pixelRatio: number;
    getAngle(angle: number): number;
    Util: {
        haveIntersection(left: { x: number; y: number; width: number; height: number }, right: { x: number; y: number; width: number; height: number }): boolean;
    };
    Stage: new(options: KonvaNodeOptions & { container: HTMLElement | string }) => KonvaStageLike;
    Layer: new(options?: KonvaNodeOptions) => KonvaLayerLike;
    Group: new(options?: KonvaNodeOptions) => KonvaGroupLike;
    Label: new(options: KonvaNodeOptions) => KonvaGroupLike;
    Tag: new(options: KonvaNodeOptions) => KonvaDrawNode;
    Text: new(options: KonvaNodeOptions) => KonvaDrawNode;
    Circle: new(options: KonvaNodeOptions) => KonvaCircleLike;
    Path: new(options: KonvaNodeOptions) => KonvaPathLike;
    Rect: new(options: KonvaNodeOptions) => KonvaDrawNode;
    Line: new(options: KonvaNodeOptions) => KonvaLineLike;
    Image: new(options: KonvaNodeOptions & { image: HTMLImageElement }) => KonvaDrawNode;
    Transformer: new(options: KonvaNodeOptions) => KonvaTransformerLike;
}

interface VisibilityNode {
    visible(visible: boolean): void;
}

interface DebugOverlayState {
    enabled: boolean;
    overlayEl: HTMLDivElement | null;
    lastFpsTime: number;
    frames: number;
    fps: number;
    rafId: number | null;
    refreshIntervalId: ReturnType<typeof setInterval> | null;
}

interface TransformableKonvaNode {
    data_deviceid?: string;
    data_zPosition?: number | string;
    id(): string;
    x(): number;
    x(value: number): this;
    y(): number;
    y(value: number): this;
}

interface VrcNamespace {
    constants: VrcConstantsApi;
    migrations?: {
        migrateLegacyItemsShape?: (snapshot: unknown) => unknown;
        migrateLegacyCeilingKitMounts?: (snapshot: unknown) => number;
    };
}

declare const VRC: VrcNamespace;

declare function updateExportCustomItemsButtonState(): void;
declare function roomObjHasAnyItems(snapshot: unknown): boolean;
declare function ensureOverlaysVisibleDefaulted(snapshot: unknown): void;
declare function importCustomItemsFile(file: Record<string, unknown>): void;
declare function importXConfigFile(text: string, fileName: string): void;
declare function migrateLegacyOverlayKeys(room: RoomObject): void;
declare function insertKonvaBackgroundImageFloor(): void;
declare function turnOnBackgroundImageButtons(): void;
declare function getDefaultLayers(): VrcLayerRecord[];
declare function ensureDefaultLayers(layers: VrcLayerRecord[]): void;
declare function ensureCustomItems(room?: RoomObject): void;
declare function ensureCustomItemBaseIds(room?: RoomObject): void;
declare function getKonvaBackgroundImageFloor(): KonvaDrawNode | undefined;
declare function getListOfNodes(deviceIds: string[]): PlacedItemRecord[];
declare function findUpperLeftXY(shape: { x: number; y: number; rotation: number; width: number; height: number }): GeometryPoint;
declare function moveLabel(imageItem: InventoryCanvasNode, labelTip: InventoryCanvasNode): void;
interface SplitViewRuntimeState {
    iframeLoaded: boolean;
    isActive: boolean;
    rightWidthPct: number;
    isDragging: boolean;
}
declare function splitViewClose(fromDrag?: boolean): void;
declare function splitViewSetWidth(pct: number, forceExact?: boolean): void;
declare function resetBackgroundImageFloorSettings(): void;
declare function resetRoomObj(): void;
declare function redirectToCollabExpereince(): void;
declare function updateSelectVideoDeviceOptions(): void;
declare function saveToUndoArray(): void;
declare function postHeartbeat(): void;
declare function makeButtonsVisible(): void;
declare function applyRoomObjDelta(previous: RoomObject, next: RoomObject): void;
declare function enableBtnUndoRedo(): void;
declare function canvasToJson(): void;

interface Window {
    Konva: KonvaGlobal;
}

declare const Konva: KonvaGlobal;
declare function updateCustomItemBounds(customItemId: string): void;
declare function applyAllLayerStates(): void;
declare function renderLayersList(): void;
declare function getCustomItemMemberNodes(customItemId: string): LayerPanelNode[];
declare function trNodesFromUuids(ids: string[], saveUndo?: boolean): void;
declare function getNodeCenter(node: KonvaDrawNode): GeometryPoint;
declare function getCustomItemById(customItemId: string): BundleEntityRecord | null;
declare function getLayerById(layerId: string): VrcLayerRecord | null;
declare function insertShapeItem(deviceId: string, parent: CatalogCategory | string | undefined, attrs: Record<string, unknown>, id?: string, selectTrNode?: boolean): void;
declare function hideSelect2PointsShapes(): void;
declare function rotatePointAroundOrigin(pointX: number, pointY: number, originX: number, originY: number, angleInDegrees: number): GeometryPoint;
declare function normalizeDegree(degree: number | string): number;
interface SvgSanitizeAttribute {
    attrName: string;
    attrValue: string;
    keepAttr: boolean;
}

declare const DOMPurify: {
    sanitize(value: string, options?: { USE_PROFILES: { svg: boolean; svgFilters: boolean }; ADD_TAGS: string[] }): string;
    addHook(name: 'uponSanitizeAttribute', callback: (node: Element, data: SvgSanitizeAttribute) => void): void;
    removeHook(name: 'uponSanitizeAttribute'): void;
    removed?: unknown[];
};
declare function downloadWithFallback(content: string | Blob, fileName: string, mimeType: string): Promise<void>;
declare function getBoundingBoxInUnit(node: InventoryCanvasNode): { x: number; y: number; width: number; height: number; corners: GeometryPoint[] } | null;
declare function findFourCorners(item: PlacedItemRecord): GeometryPoint[];
declare function isRoomPart(deviceId: string): boolean;
declare function isTextItem(deviceId: string): boolean;
declare function getDefaultLayerForNewItems(): string;
declare function createRoomId(): string;
declare function exportXConfigFile(): void;
declare function downloadRoomObj(): void;
declare function measuringToolOn(enabled: boolean): void;
declare function splitViewToggle(): void;
declare function changeWallBuilderWall(key: string): void;
declare function hideMeasuringTool(): void;
declare function hideSelect2PointsShapes(): void;
declare function wallBuilderRestart(): void;
declare function wallBuilderOn(enabled: boolean): void;
declare function wallBuilderRestart2(): void;
declare function wallBuilderOn2(enabled: boolean): void;
declare function polyBuilderOn(enabled: boolean, kind?: 'polyRoom'): void;
declare function undoLastWallBuilderWall(): boolean;
declare function duplicateItems(): void;
declare function copyItems(): void;
declare function pasteItems(fromClipboard: boolean): void;
declare function cutItems(): void;
declare function drawRoomPartDefaultWallsPreviews(): void;

/* Synchronous startup calls into classic scripts that load before the runtime. */
declare function registerWallBuilderPointerHandlers(): void;
declare function registerPolygonBuilderPointerHandlers(): void;
declare function removePolyRoomEditPoints(): void;
declare function registerWallWriterPointerHandlers(): void;
declare function registerMeasurePointerHandlers(): void;
declare function populateCustomItemsMenuContainer(): void;

declare function isDimensionLine(deviceId: string): boolean;
declare function isRoomKitEqx(deviceId: string): boolean;
declare function refreshCustomItemDetailsFromCanvas(): void;
declare function persistCustomItemToLibrary(item: BundleEntityRecord): Promise<string | null>;

declare function updateLabel(node: KonvaDrawNode, attrs: { data_labelField: string }): void;
declare function updateCustomItemItem(customItem: BundleEntityRecord): void;
declare function clampChairSpacing(value: number, unit: RoomUnit): number;
declare function getChairSpacing(item: Record<string, unknown>, unit: RoomUnit): number;
declare function syncPolyRoomEditPoints(): void;
declare function getActiveCustomItemSelection(nodes?: KonvaDrawNode[]): { rectNode: KonvaDrawNode; customItem: BundleEntityRecord; customItemId: string } | null;


declare function expandChairs(item: WorkspaceDesignerPrimitiveItem, unit?: RoomUnit): WorkspaceDesignerPrimitiveItem[];
declare function expandChairs(item: PlacedItemRecord & { data_deviceid: string; x: number; y: number }, unit?: RoomUnit): (PlacedItemRecord & { x: number; y: number })[];

declare function qrcode(version: number, errorCorrection: 'L' | 'M' | 'Q' | 'H'): {
    addData(data: string): void;
    make(): void;
    createImgTag(): string;
};

declare function blurRoom(): void;

/* The legacy Custom Item library view. */
declare function loadCustomItemLibraryRecordsForQuickAdd(): Promise<Record<string, unknown>[]>;
declare function buildCustomItemTile(record: Record<string, unknown>, options?: { onClick: 'insertCenter' }): HTMLElement;
declare function openPathShapeDrawChooser(id: string): void;
declare function openCreateCustomItemDialog(): void;
declare function exportCustomItem(item: BundleEntityRecord): void;
declare function removeCustomItemFromLibrary(item: BundleEntityRecord): void;
declare function addCustomItemToLibrary(item: BundleEntityRecord): void;
declare function resolveItemAncestor(node: KonvaDrawNode): KonvaDrawNode | null;
declare function applyWindowPatternToRect(rect: KonvaDrawNode, layer?: KonvaLayerLike): void;
declare function updatWallChairsOnResize(): void;
declare function applyMeasureToolZoomScale(): void;
declare function applyPolyRoomEditZoomScale(): void;
declare function refreshPolyRoomEditPointPositions(): void;
declare function populateCustomItemDetails(node: KonvaDrawNode): void;
