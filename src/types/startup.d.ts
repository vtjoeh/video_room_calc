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

interface KonvaStageLike extends KonvaContainerLike {
    toDataURL(options?: { pixelRatio?: number }): string;
    width(): number;
    width(value: number): this;
    height(): number;
    height(value: number): this;
    scaleX(): number;
    scaleY(): number;
    x(): number;
    y(): number;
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

interface KonvaDrawNode extends InventoryCanvasNode {
    attrs: Record<string, unknown>;
    [key: string]: unknown;
    getChildren(): KonvaDrawNode[];
    findOne?(selector: string): KonvaDrawNode | undefined;
    data_groupId?: string | null;
    data_customItemId?: string | null;
    data_layerId?: string;
    getClientRect(options?: { skipShadow?: boolean; relativeTo?: KonvaDrawNode }): { x: number; y: number; width: number; height: number };
    getParent(): KonvaGroupLike | null;
    name(): string;
    clone(): this;
    getAbsoluteTransform(top?: KonvaStageLike): { point(point: GeometryPoint): GeometryPoint };
    destroy(): void;
    on(event: string, listener: () => void): this;
    show(): this;
    hide(): this;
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
    draggable(value: boolean): this;
    moveTo(layer: KonvaGroupLike): this;
}

interface KonvaLineLike extends KonvaDrawNode {
    points(): number[];
    getAbsoluteTransform(): { point(point: GeometryPoint): GeometryPoint };
}

interface KonvaGroupLike extends KonvaDrawNode, KonvaContainerLike {
    findOne(selector: string): KonvaDrawNode | undefined;
    add(...nodes: KonvaDrawNode[]): this;
    find(selector: string | ((node: KonvaDrawNode) => boolean)): KonvaDrawNode[];
}

interface KonvaLayerLike extends KonvaGroupLike {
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
    fill(color: string): this;
    stroke(color: string): this;
}

interface KonvaTransformerLike extends KonvaDrawNode {
    nodes(): KonvaDrawNode[];
    nodes(nodes: KonvaDrawNode[]): void;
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
    Stage: new(options: KonvaNodeOptions & { container: HTMLElement | string }) => KonvaStageLike & {
        add(layer: KonvaLayerLike): void;
        destroy(): void;
    };
    Layer: new(options?: KonvaNodeOptions) => KonvaLayerLike;
    Group: new(options?: KonvaNodeOptions) => KonvaGroupLike;
    Label: new(options: KonvaNodeOptions) => KonvaGroupLike;
    Tag: new(options: KonvaNodeOptions) => KonvaDrawNode;
    Text: new(options: KonvaNodeOptions) => KonvaDrawNode;
    Circle: new(options: KonvaNodeOptions) => KonvaDrawNode;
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
declare function rehydrateBackgroundImageFromIdb(): Promise<boolean>;
declare function processBackgroundImageFile(file: File, fileName: string): void;
declare function importCustomItemsFile(file: Record<string, unknown>): void;
declare function importXConfigFile(text: string, fileName: string): void;
declare function migrateLegacyOverlayKeys(room: RoomObject): void;
declare function sanitizeSvgDataUrl(value: unknown): string;
declare function isValidBackgroundImageDataUrl(value: unknown): value is string;
declare function insertKonvaBackgroundImageFloor(): void;
declare function turnOnBackgroundImageButtons(): void;
declare function persistImportedBackgroundImageToIdb(): Promise<unknown>;
declare function getDefaultLayers(): VrcLayerRecord[];
declare function ensureDefaultLayers(layers: VrcLayerRecord[]): void;
declare function ensureCustomItems(room?: RoomObject): void;
declare function ensureCustomItemBaseIds(room?: RoomObject): void;
declare function getKonvaBackgroundImageFloor(): KonvaDrawNode | undefined;
declare function currentBackgroundImageDataUrl(): string | null;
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
declare function copyLinkToClipboard(value: number): void;
declare function showToast(message: string): void;
declare function windowResizeEventName(): void;
declare function updateRoomDetails(): void;
declare function resetBackgroundImageFloorSettings(): void;
declare function syncMultiRoomFloorPlanModeToggle(): void;
declare function ensureTemplatesPopulated(): void;
declare function resetRoomObj(): void;
declare function parseShortenedXYUrl(url: string): void;
declare function reorderItemsForSharing(items: PlacedItemRecord[]): PlacedItemRecord[];
declare function redirectToCollabExpereince(): void;
declare function updateSelectVideoDeviceOptions(): void;
declare function getQueryString(): void;
declare function saveToUndoArray(): void;
declare function postHeartbeat(): void;
declare function createEquipmentMenu(): void;
declare function addEventUpdateItemsDropDown(): void;
declare function makeButtonsVisible(): void;
declare function updateRemoveDefaultWallsCheckBox(): void;
declare function updateModeStatusBadge(): void;
declare function applyRoomObjDelta(previous: RoomObject, next: RoomObject): void;
declare function applyMultiRoomModeUi(): void;
declare function closeAllDialogModals(): void;
declare function showUndoRedoRoomOs(): void;
declare function showEntireFloor(saveUndo: boolean): void;
declare function createShareableLink(): void;
declare function enableBtnUndoRedo(): void;
declare function canvasToJson(): void;
declare function createQrCode(): void;

interface Window {
    Konva: KonvaGlobal;
}

declare const Konva: KonvaGlobal;
declare function disableRoomSettings(disable: boolean): void;
declare function updateCustomItemBounds(customItemId: string): void;
declare function applyAllLayerStates(): void;
declare function renderLayersList(): void;
declare function refreshRoomPartGhostState(): void;
declare function overlayLabelsVisible(show: boolean): void;
declare function gridLinesVisible(show: boolean): void;
declare function speakerCoverageVisible(show: boolean): void;
declare function applyRoomPartOutsideItemVisibility(): void;
declare function getCustomItemMemberNodes(customItemId: string): LayerPanelNode[];
declare function expandSelectionForGroups(): void;
declare function activeRoomHeight(): number;
declare function trNodesFromUuids(ids: string[], saveUndo?: boolean): void;
declare function getNodeCenter(node: KonvaDrawNode): GeometryPoint;
declare function getCustomItemById(customItemId: string): BundleEntityRecord | null;
declare function getLayerById(layerId: string): VrcLayerRecord | null;
declare function insertShapeItem(deviceId: string, parent: CatalogCategory | string | undefined, attrs: Record<string, unknown>, id?: string, selectTrNode?: boolean): void;
declare function snapCenterToIncrement(node: KonvaDrawNode): void;
declare function checkForMultipleCodecsOnPaste(items: ClipboardEntry[]): void;
declare function hideSelect2PointsShapes(): void;
declare function rotatePointAroundOrigin(pointX: number, pointY: number, originX: number, originY: number, angleInDegrees: number): GeometryPoint;
declare function normalizeDegree(degree: number | string): number;
declare const DOMPurify: { sanitize(value: string): string };
declare function downloadWithFallback(content: string | Blob, fileName: string, mimeType: string): Promise<void>;
declare function alertDialog(title: string, message: string): void;
declare function roomPartItemMarginUnits(deviceId?: string): number;
declare function getBoundingBoxInUnit(node: InventoryCanvasNode): { x: number; y: number; width: number; height: number; corners: GeometryPoint[] } | null;
declare function findFourCorners(item: PlacedItemRecord): GeometryPoint[];
declare function expandPolygonByMargin(points: GeometryPoint[], margin: number): GeometryPoint[];
declare function isRoomPartEdgeDevice(deviceId: string): boolean;
declare function isRoomPart(deviceId: string): boolean;
declare function isTextItem(deviceId: string): boolean;
declare function drpVideoDeviceChange(isQuickSetup: boolean): void;
declare function getDefaultLayerForNewItems(): string;
declare function fillInTopElevationDisplay(display: PlacedItemRecord | KonvaDrawNode, draw?: boolean): number;
declare function createRoomId(): string;
declare function closeNewRoomDialog(): void;
declare function exportXConfigFile(): void;
declare function exportDxfFile(): void;
declare function downloadRoomObj(): void;
declare function measuringToolOn(enabled: boolean): void;
declare function splitViewToggle(): void;
declare function toggleQuickAdd(show: boolean): void;
declare function changeWallBuilderWall(key: string): void;
declare function cameraCoverageVisible(show?: boolean): void;
declare function displayDistanceCoverageVisible(show?: boolean): void;
declare function microphoneCoverageVisible(show?: boolean): void;
declare function hideMeasuringTool(): void;
declare function hideSelect2PointsShapes(): void;
declare function wallBuilderRestart(): void;
declare function wallBuilderOn(enabled: boolean): void;
declare function wallBuilderRestart2(): void;
declare function wallBuilderOn2(enabled: boolean): void;
declare function polyBuilderOn(enabled: boolean): void;
declare function undoLastWallBuilderWall(): boolean;
declare function duplicateItems(): void;
declare function copyItems(): void;
declare function pasteItems(fromClipboard: boolean): void;
declare function cutItems(): void;
declare function hideAllCoverageGroups(hidden: boolean): void;
declare function updateShading(node: TransformableKonvaNode): void;
declare function updateFormatDetails(nodeId: string): void;
declare function drawRoomPartDefaultWallsPreviews(): void;

/* Synchronous startup calls into classic scripts that load before the runtime. */
declare function updateFillSwatch(fillId: string, opacityId: string, swatchId: string): void;
declare function snapResizeBoundBox(oldBox: KonvaTransformerBox, newBox: KonvaTransformerBox): KonvaTransformerBox;
declare function registerTransformerDragHandlers(): void;
declare function updateRotaterAnchor(anchor: KonvaDrawNode): void;
declare function registerWallBuilderPointerHandlers(): void;
declare function registerPolygonBuilderPointerHandlers(): void;
declare function removePolyRoomEditPoints(): void;
declare function registerWallWriterPointerHandlers(): void;
declare function registerMeasurePointerHandlers(): void;
declare function registerPanHandlers(): void;
declare function addOnBlurUnitInputListener(): void;
declare function addOnFillInputListeners(): void;
declare function addOnNumberInputListener(): void;
declare function setMouseEventListeners(): void;
declare function initEquipmentCategoryPills(): void;
declare function initEquipmentScrollSpy(): void;
declare function populateCustomItemsMenuContainer(): void;
declare function addButtonListeners(): void;
declare function loadRoomPartTolerance(): void;
declare function repositionStage(): void;
declare function registerFloorPlanUpload(): void;
declare function revokeActiveRecentFloorPlanObjectUrls(): void;
declare function refreshRecentFloorPlansDropdown(): void;
declare function registerFloorPlanPaste(): void;
declare function tooltipTitleHover(): void;
declare function tooltip2Hover(): void;
declare function logMouseMovements(event: Pick<MouseEvent, 'clientX' | 'clientY'>): void;
declare function closeRightClickMenu(): void;
declare function registerSaveMenuControls(): void;

declare function isDimensionLine(deviceId: string): boolean;
declare function isRoomKitEqx(deviceId: string): boolean;
declare function refreshCustomItemDetailsFromCanvas(): void;
declare function persistCustomItemToLibrary(item: BundleEntityRecord): Promise<string | null>;

declare function updateLabel(node: KonvaDrawNode, attrs: { data_labelField: string }): void;
declare function updateCustomItemItem(customItem: BundleEntityRecord): void;
declare function applyCertifiedDisplayIndexToAttrs(attrs: PlacedItemRecord, index: number): void;
declare function clampChairSpacing(value: number, unit: RoomUnit): number;
declare function getChairSpacing(item: PlacedItemRecord, unit: RoomUnit): number;
declare function syncPolyRoomEditPoints(): void;
declare function updateTrNodesShadingTimer(): void;
declare function getActiveCustomItemSelection(nodes?: KonvaDrawNode[]): { rectNode: KonvaDrawNode; customItem: BundleEntityRecord; customItemId: string } | null;
declare function setDefaultBlankElements(): void;


declare function listItemsOffStage(): void;
declare function isActiveRoomPartRotated(): boolean;
declare function roomPartBoundsMarginM(): number;
declare function activeDefaultWallsSurfaces(): CanvasSyncRoomState['roomSurfaces'];
declare function activeDefaultWallsWorkspace(): CanvasRoomWorkspaceState;
declare function activeSoftware(): string | undefined;
declare function expandChairs(item: WorkspaceDesignerPrimitiveItem, unit?: RoomUnit): WorkspaceDesignerPrimitiveItem[];
