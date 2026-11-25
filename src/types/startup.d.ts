interface UndoRedoHydrationState {
    undo: unknown;
    redo: unknown;
    priorHadData: unknown;
}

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
    height(): number;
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
    getClientRect(): { x: number; y: number; width: number; height: number };
    getParent(): { name(): string };
    destroy(): void;
    on(event: string, listener: () => void): this;
    opacity(): number;
    opacity(value: number): this;
    rotation(): number;
    rotation(value: number): this;
    offsetX(): number;
    offsetX(value: number): this;
    offsetY(): number;
    offsetY(value: number): this;
    listening(value: boolean): this;
    draggable(value: boolean): this;
    moveTo(layer: KonvaLayerLike): this;
}

interface KonvaLineLike extends KonvaDrawNode {
    points(): number[];
    getAbsoluteTransform(): { point(point: GeometryPoint): GeometryPoint };
}

interface KonvaLayerLike extends KonvaDrawNode, KonvaContainerLike {
    add(node: KonvaDrawNode): this;
    find(selector: string | ((node: KonvaDrawNode) => boolean)): KonvaDrawNode[];
}

interface KonvaGlobal {
    pixelRatio: number;
    Stage: new(options: { container: HTMLElement; width: number; height: number }) => KonvaStageLike & {
        add(layer: KonvaLayerLike): void;
        destroy(): void;
    };
    Layer: new() => KonvaLayerLike;
    Image: new(options: { x?: number; y?: number; image: HTMLImageElement; width?: number; height?: number; opacity?: number; rotation?: number; id?: string; listening?: boolean; name?: string }) => KonvaDrawNode;
    Rect: new(options: { x: number; y: number; width: number; height: number; stroke: string; strokeWidth: number; cornerRadius: number; fill: string }) => KonvaDrawNode;
    Line: new(options: Record<string, unknown>) => KonvaLineLike;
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
    data_zPosition?: number;
    id(): string;
    x(): number;
    x(value: number): this;
    y(): number;
    y(value: number): this;
}

interface KeyboardTransformer {
    nodes(): KonvaDrawNode[];
    nodes(nodes: KonvaDrawNode[]): void;
    x(): number;
    y(): number;
    rotationSnaps(angles: number[]): void;
}

interface StartupIdbStore {
    isAvailable?: () => boolean;
    undoCount?: () => Promise<number | null>;
    redoCount?: () => Promise<number | null>;
    customItemCount?: () => Promise<number | null>;
    customItemGetAllIds?: () => Promise<string[]>;
    bgImagesCount?: () => Promise<number | null>;
    bgImagesUpdate?: (id: string, values: { scaledWidthMeters: number; scaledHeightMeters: number }) => Promise<unknown>;
    clearAllUndoRedo?: () => Promise<void>;
    clearAllStores?: () => Promise<void>;
    _constants?: {
        MAX_UNDO_ENTRIES?: number;
        MAX_REDO_ENTRIES?: number;
        MAX_CUSTOM_ITEMS?: number;
        MAX_BG_IMAGES?: number;
    };
    hydrateUndoRedoFromIdb(): Promise<UndoRedoHydrationState>;
    undoPopLast(): Promise<void>;
    undoAdd(snapshot: unknown): Promise<void>;
    redoPopLast(): Promise<void>;
    redoAdd(snapshot: unknown): Promise<void>;
    redoClearAll(): Promise<void>;
    customItemGetAll(): Promise<unknown[]>;
}

interface Window {
    idbStore?: StartupIdbStore;
}

interface VrcNamespace {
    constants: {
        SCRIPT_MIGRATE_LEGACY_ITEMS: string;
        SCRIPT_QRCODE: string;
        SCRIPT_DRPDOWN_OVERRIDE: string;
        DEBUG_OVERLAY_REFRESH_MS: number;
    };
    migrations?: {
        migrateLegacyItemsShape?: (snapshot: unknown) => unknown;
        migrateLegacyCeilingKitMounts?: (snapshot: unknown) => number;
    };
}

declare const VRC: VrcNamespace;
declare let undoArray: unknown[];
declare let redoArray: unknown[];
declare let priorUndoArrayHasData: boolean;
declare let addressBarUpdate: boolean;
declare const pageLoadTimeBeforeAddresBarUpdate: number;
declare let snapToWallEnabled: boolean;
declare let firstLoad: boolean;

declare function updateExportCustomItemsButtonState(): void;
declare function roomObjHasAnyItems(snapshot: unknown): boolean;
declare function ensureOverlaysVisibleDefaulted(snapshot: unknown): void;
declare function rehydrateBackgroundImageFromIdb(): Promise<boolean>;
declare function processBackgroundImageFile(file: File, fileName: string): void;
declare function importCustomItemsFile(file: Record<string, unknown>): void;
declare function importWorkspaceDesignerFile(file: Record<string, unknown>): void;
declare function importXConfigFile(text: string, fileName: string): void;
declare function migrateLegacyOverlayKeys(room: RoomObject): void;
declare function sanitizeSvgDataUrl(value: unknown): string;
declare function isValidBackgroundImageDataUrl(value: unknown): value is string;
declare function insertKonvaBackgroundImageFloor(): void;
declare function turnOnBackgroundImageButtons(): void;
declare function persistImportedBackgroundImageToIdb(): Promise<unknown>;
declare let isBackgroundImageFloorFileLoad: boolean;
declare const backgroundImageFloor: HTMLImageElement;
declare const defaultRoomSurfaces: Record<string, unknown>;
declare function getDefaultLayers(): VrcLayerRecord[];
declare function ensureDefaultLayers(layers: VrcLayerRecord[]): void;
declare function ensureGroups(room?: RoomObject): void;
declare function ensureCustomItems(room?: RoomObject): void;
declare function ensureCustomItemBaseIds(room?: RoomObject): void;
declare function getKonvaBackgroundImageFloor(): KonvaDrawNode | undefined;
declare function currentBackgroundImageDataUrl(): string | null;
declare const fileJsonUpload: HTMLInputElement;
declare let smallItemsHighlight: boolean;
declare const sizeToAddOultine: number;
declare let scale: number;
declare let pxOffset: number;
declare let pyOffset: number;
declare const _imageElementCache: Map<string, HTMLImageElement>;
declare const _highlightImageDataUrlCache: Map<string, string>;
declare function getListOfNodes(deviceIds: string[]): PlacedItemRecord[];
declare function findUpperLeftXY(shape: { x: number; y: number; rotation: number; width: number; height: number }): GeometryPoint;
declare function moveLabel(imageItem: InventoryCanvasNode, labelTip: InventoryCanvasNode): void;
declare const microphones: CatalogDefinition[];
declare const displays: CatalogDefinition[];
declare const chairs: CatalogDefinition[];
interface SplitViewRuntimeState {
    iframeLoaded: boolean;
    isActive: boolean;
    rightWidthPct: number;
    isDragging: boolean;
}
declare let splitViewState: SplitViewRuntimeState;
declare function splitViewClose(fromDrag?: boolean): void;
declare function splitViewSetWidth(pct: number, forceExact?: boolean): void;
declare function loadSplitViewIframe(): void;
declare function copyLinkToClipboard(value: number): void;
declare const SPLIT_VIEW_CLOSE_PCT: number;
declare const SPLIT_VIEW_MIN_PCT: number;
declare const SPLIT_VIEW_MAX_PCT: number;
declare const SPLIT_VIEW_FULL_PCT: number;
declare const SPLIT_VIEW_DEFAULT_PCT: number;
declare let testiFrameInitialized: boolean;
declare const THEME_STORAGE_KEY: string;
declare function showToast(message: string): void;
declare let testiFrame: boolean;
declare let qrCodeButtonsVisible: boolean;
declare function windowResizeEventName(): void;
declare function updateRoomDetails(): void;
declare function resetBackgroundImageFloorSettings(): void;
declare function syncMultiRoomFloorPlanModeToggle(): void;
declare const SCROLL_HINT_PANEL_SELECTOR: string;
declare const SCROLL_HINT_OVERFLOW_SLOP_PX: number;
declare const SCROLL_HINT_PAGE_FRACTION: number;
declare function ensureTemplatesPopulated(): void;
declare let _templatesPopulationPromise: Promise<void> | null;
declare let newRoomDialogOpenCount: number;
declare let roomLoadedFromXQuery: boolean;
declare let isLoadingTemplate: boolean;
declare let loadTemplateTime: number;
declare const version: string;
declare function convertMetersFeet(isDrawRoom: string | boolean, newUnit?: RoomUnit | null): void;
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
declare let undoArrayTimer: ReturnType<typeof setTimeout>;
declare let polyBuilderMode: string;
declare let activeRoomPartItem: PlacedItemRecord | null;
declare let roomPartZoomUndoBaselineEntry: unknown;
declare const maxUndoArrayLength: number;
declare function applyRoomObjDelta(previous: RoomObject, next: RoomObject): void;
declare function applyMultiRoomModeUi(): void;
declare function closeAllDialogModals(): void;
declare function updateItem(): void;
declare function showUndoRedoRoomOs(): void;
declare function showEntireFloor(saveUndo: boolean): void;
declare function createShareableLink(): void;
declare function enableBtnUndoRedo(): void;
declare function postMessageToWorkspace(): void;
declare let mobileDevice: 'iOS' | 'Android' | 'RoomOS' | 'Tesla' | 'false';
declare let qrCodeAlwaysOn: boolean;
declare const _loadedScripts: Map<string, Promise<string>>;
declare function canvasToJson(): void;
declare function createQrCode(): void;

interface Window {
    Konva: KonvaGlobal;
}

declare const Konva: KonvaGlobal;
declare let layerBackgroundImageFloor: KonvaLayerLike;
declare let layerSelectionBox: KonvaLayerLike;
declare let layerTransform: KonvaLayerLike & { data_scale: number; data_pxOffset: number; data_pyOffset: number };
declare let movingBackgroundImage: boolean;
declare let defaultWallHeight: number;
declare let roomObjItemsMap: Map<string, PlacedItemRecord>;
declare let canvasNodesMap: Map<string, KonvaDrawNode | PlacedItemRecord>;
declare let groupGroupRects: KonvaLayerLike | undefined;
declare let groupCustomItemRects: KonvaLayerLike | undefined;
declare let tr: KeyboardTransformer;
declare let currentAddLayerId: string;
declare let isRotatingRoom: boolean;
declare let undoArrayTimeDelta: number;
declare function disableRoomSettings(disable: boolean): void;
declare function measureGroupBoundsWhenDrawn(groupId: string, memberCount: number): void;
declare function updateCustomItemBounds(customItemId: string): void;
declare function applyAllLayerStates(): void;
declare function renderLayersList(): void;
declare function refreshRoomPartGhostState(): void;
declare function overlayLabelsVisible(show: boolean): void;
declare function gridLinesVisible(show: boolean): void;
declare function speakerCoverageVisible(show: boolean): void;
declare const LAYER_LOCK_OPACITY: number;
declare const ROOM_PART_GHOST_OPACITY: number;
declare const ROOM_PART_COVERAGE_PREFIXES: readonly string[];
declare function applyRoomPartOutsideItemVisibility(): void;
declare function refreshCopyDelBtnState(): void;
declare function getGroupMemberNodes(groupId: string): LayerPanelNode[];
declare function getCustomItemMemberNodes(customItemId: string): LayerPanelNode[];
declare function selectAllNodes(): LayerPanelNode[];
declare function expandSelectionForGroups(): void;
declare const groupVideoDevices: KonvaLayerLike | undefined;
declare function activeRoomHeight(): number;
declare function trNodesFromUuids(ids: string[], saveUndo?: boolean): void;
declare const distanceLine: { points(): number[] };
declare function getNodeCenter(node: KonvaDrawNode): GeometryPoint;
declare function getGroupById(groupId: string): BundleEntityRecord | null;
declare function getCustomItemById(customItemId: string): BundleEntityRecord | null;
declare function getLayerById(layerId: string): VrcLayerRecord | null;
declare function insertShapeItem(deviceId: string, parent: string, attrs: Record<string, unknown>, id: string): void;
declare function insertGroupRect(group: BundleEntityRecord): void;
declare function insertCustomItemRect(customItem: BundleEntityRecord): void;
declare function snapCenterToIncrement(node: KonvaDrawNode): void;
declare function checkForMultipleCodecsOnPaste(items: ClipboardEntry[]): void;
declare let canvasClipBoard: CanvasClipboard;
declare let itemCount: number;
declare let dx: number;
declare let dy: number;
declare let zoomScaleX: number;
declare let zoomScaleY: number;
declare function hideSelect2PointsShapes(): void;
declare function rotatePointAroundOrigin(pointX: number, pointY: number, originX: number, originY: number, angleInDegrees: number): GeometryPoint;
declare function normalizeDegree(degree: number | string): number;
declare const _debug: DebugOverlayState;
declare let stage: KonvaStageLike;
declare const sessionId: string;
declare const clientTimeStamp: string;
declare let lastAction: string;
declare const allDeviceTypes: Record<string, CatalogDefinition>;
declare const DOMPurify: { sanitize(value: string): string };
declare const txtAttribution: VisibilityNode;
declare const groupBackground: VisibilityNode;
declare function downloadWithFallback(content: string | Blob, fileName: string, mimeType: string): Promise<void>;
declare function alertDialog(title: string, message: string): void;
declare function roomPartItemMarginUnits(deviceId?: string): number;
declare function getBoundingBoxInUnit(node: InventoryCanvasNode): { x: number; y: number; width: number; height: number; corners: GeometryPoint[] } | null;
declare function findFourCorners(item: PlacedItemRecord): GeometryPoint[];
declare function expandPolygonByMargin(points: GeometryPoint[], margin: number): GeometryPoint[];
declare function isRoomPartEdgeDevice(deviceId: string): boolean;
declare function isRoomPart(deviceId: string): boolean;
declare function isTextItem(deviceId: string): boolean;
declare const videoDevices: CatalogDefinition[];
declare let primaryDeviceIsAllInOne: boolean;
declare function drpVideoDeviceChange(isQuickSetup: boolean): void;
declare function getDefaultLayerForNewItems(): string;
declare function insertItem(item: PlacedItemRecord, id: string): void;
declare function addItemToRoomObj(item: PlacedItemRecord): void;
declare function createTableChairs(table: PlacedItemRecord, id: string): void;
declare function fillInTopElevationDisplay(display: PlacedItemRecord, draw: boolean): number;
declare function createRoomId(): string;
declare function closeNewRoomDialog(): void;
declare const migrateLegacyCeilingKitMounts: (room: RoomObject) => number;
declare let blockKeyActions: boolean;
declare const quickAddMouse: { x: number; y: number };
declare const mouseUnit: { x: number; y: number };
declare let isWallBuilderOn: boolean;
declare let isShiftKeyDown: boolean;
declare let isMeasuringToolOn: boolean;
declare let isSelectingTwoPointsOn: boolean;
declare let wallBuilderWritingState: string;
declare const wallWriterConnectorLine2: { isVisible(): boolean };
declare let isWallWriterOn2: boolean;
declare let simplePathEditorId: string;
declare let isPolyBuilderOn: boolean;
declare let lastKeyDownMovement: boolean;
declare function exportXConfigFile(): void;
declare function downloadFileWorkspace(): void;
declare function exportDxfFile(): void;
declare function rotateRoom(degrees: number): void;
declare function downloadRoomObj(): void;
declare function measuringToolOn(enabled: boolean): void;
declare function splitViewToggle(): void;
declare function toggleQuickAdd(show: boolean): void;
declare function changeWallBuilderWall(key: string): void;
declare function cameraCoverageVisible(show?: boolean): void;
declare function displayDistanceCoverageVisible(show?: boolean): void;
declare function microphoneCoverageVisible(show?: boolean): void;
declare function deleteTrNodes(): void;
declare function hideMeasuringTool(): void;
declare function hideSelect2PointsShapes(): void;
declare function wallBuilderRestart(): void;
declare function wallBuilderOn(enabled: boolean): void;
declare function wallBuilderRestart2(): void;
declare function wallBuilderOn2(enabled: boolean): void;
declare function polyBuilderOn(enabled: boolean): void;
declare function enableCopyDelBtn(enabled?: boolean): void;
declare function undoLastWallBuilderWall(): boolean;
declare function duplicateItems(): void;
declare function copyItems(): void;
declare function pasteItems(fromClipboard: boolean): void;
declare function cutItems(): void;
declare function rotateTrNodeItems(): void;
declare function createGroup(): void;
declare function ungroupSelectedItems(): void;
declare function hideAllCoverageGroups(hidden: boolean): void;
declare function updateShading(node: TransformableKonvaNode): void;
declare function updateFormatDetails(nodeId: string): void;
declare function drawRoomPartDefaultWallsPreviews(): void;
declare function round(value: number): number;
