type RoomUnit = 'feet' | 'meters';
type LooseMeasurement = number | string | null | undefined;

interface RoomDimensions {
    roomWidth: LooseMeasurement;
    roomLength: LooseMeasurement;
    roomHeight?: LooseMeasurement;
    tableWidth?: LooseMeasurement;
    frntWallToTv?: LooseMeasurement;
    tableLength?: LooseMeasurement;
    distDisplayToTable?: LooseMeasurement;
    onePersonCrop?: LooseMeasurement;
    twoPersonCrop?: LooseMeasurement;
    [key: string]: unknown;
}

interface PlacedItemRecord {
    id: string;
    data_deviceid?: string;
    data_layerId?: string;
    x?: number | string;
    y?: number | string;
    width?: number | string;
    height?: number | string;
    rotation?: number | string;
    data_zPosition?: number | string;
    data_labelField?: unknown;
    data_color?: unknown;
    data_customWindows?: unknown;
    [key: string]: unknown;
}

interface RoomEntityRecord {
    id?: string;
    groupid?: string;
    customitemid?: string;
    groupMembers?: unknown[];
    customItemMembers?: unknown[];
    customItemBaseId?: string;
    data_layerId?: string;
    name?: string;
    author?: string;
    description?: string;
    version?: string;
    x?: unknown;
    y?: unknown;
    width?: unknown;
    height?: unknown;
    rotation?: unknown;
    data_zPosition?: unknown;
    [key: string]: unknown;
}

interface BundleEntityRecord extends RoomEntityRecord {
    groupid?: string;
    customitemid?: string;
    groupMembers?: string[];
    customItemMembers?: string[];
    customItemBaseId?: string;
    data_layerId?: string;
    data_zPosition?: LooseMeasurement;
    x?: LooseMeasurement;
    y?: LooseMeasurement;
    width?: LooseMeasurement;
    height?: LooseMeasurement;
    rotation?: LooseMeasurement;
}

interface VrcLayerRecord {
    layerid: string;
    name?: string;
    visible?: boolean;
    locked?: boolean;
    _urlNum?: number;
}

interface VrcRoomItemsApi {
    getItemsByParentGroup(parentGroup: string, room: RoomObject | null | undefined, deviceTypes: Record<string, CatalogDefinition>): PlacedItemRecord[];
    firstItemOfParentGroup(parentGroup: string, room: RoomObject | null | undefined, deviceTypes: Record<string, CatalogDefinition>): PlacedItemRecord | undefined;
    bucketItemsByParentGroup<T extends PlacedItemRecord>(room: { items: T[] } | null | undefined, deviceTypes: Record<string, CatalogDefinition>): Record<string, T[]>;
    dedupe(room: RoomObject | null | undefined): number;
}

interface VrcLayersApi {
    getDefault(): VrcLayerRecord[];
    ensureDefault(layers: VrcLayerRecord[]): void;
    getById(layerId: string, layers: VrcLayerRecord[] | undefined): VrcLayerRecord | null;
    isItemHidden(item: LayeredItemRecord | null | undefined, layers: VrcLayerRecord[] | undefined): boolean;
    isItemLocked(item: LayeredItemRecord | null | undefined, layers: VrcLayerRecord[] | undefined): boolean;
    removeHiddenItemsForExport(room: Pick<RoomObject, 'items' | 'customItems'> | null | undefined, layers: VrcLayerRecord[] | undefined): void;
    nextUrlNumber(layers: VrcLayerRecord[]): number;
}

interface CustomWindowWallSegment {
    start: number;
    end: number;
    kind: unknown;
    record?: unknown;
}

interface VrcCustomWindowWallsApi {
    computeSegments(runUnit: number, windows: unknown): CustomWindowWallSegment[];
    pruneForExport(items: PlacedItemRecord[]): PlacedItemRecord[];
    pruneForExport(items: unknown): unknown;
}

interface VrcCustomItemLibraryApi {
    partVerbatimFields: string[];
    partUnitScaledFields: string[];
    getRecordName(record: unknown): string;
    ensureCustomItems(room: RoomObject): void;
    ensureCustomItemBaseIds(room: RoomObject | null | undefined, randomUUID: () => string): number;
    findRoomItemByUuid(uuid: string | null | undefined, room: RoomObject | null | undefined): PlacedItemRecord | null;
    buildExportRecord(customItem: BundleEntityRecord, room: RoomObject, deviceTypes: Record<string, CatalogDefinition>): CustomItemLibraryRecord | null;
    getLibraryIds(): Set<string>;
    hydrateLibraryIds(store: StartupIdbStore | undefined, onChange: () => void): Promise<void>;
    isInLibrary(customItemBaseId: string | null | undefined): boolean;
    markInLibrary(customItemBaseId: string | null | undefined, onChange?: () => void): void;
    unmarkInLibrary(customItemBaseId: string | null | undefined, onChange?: () => void): boolean;
}

interface VrcUndoApplyApi {
    requiresFullRedraw(previous: RoomObject, next: RoomObject): boolean;
    diffItems(previous: RoomObject, next: RoomObject): UndoApplyDiffSet;
    diffGroups(previous: RoomObject, next: RoomObject): UndoApplyDiffSet;
    diffCustomItems(previous: RoomObject, next: RoomObject): UndoApplyDiffSet;
    diffLayers(previous: RoomObject, next: RoomObject): boolean;
    diffOverlays(previous: RoomObject, next: RoomObject): string[];
    isOnlyTrNodesChanged(next: unknown, previous: unknown): boolean;
    MAX_PATCHABLE_ITEM_DELTAS: number;
}

interface LayeredItemRecord {
    data_layerId?: string;
}

interface WorkspaceDesignerRoomPayload {
    data: {
        vrc: Record<string, unknown>;
    };
}

interface RoomBackgroundImage {
    id?: string;
    x: LooseMeasurement;
    y: LooseMeasurement;
    width: LooseMeasurement;
    height: LooseMeasurement;
    rotation?: number;
    name?: string;
    opacity?: number | string;
    bgImageId?: string;
}

interface RoomObject {
    name: string;
    unit: RoomUnit;
    room: RoomDimensions;
    items: PlacedItemRecord[];
    activeRoomLength?: number;
    activeRoomWidth?: number;
    activeRoomX?: number;
    activeRoomY?: number;
    backgroundImage?: Partial<RoomBackgroundImage>;
    groups?: BundleEntityRecord[];
    customItems?: BundleEntityRecord[];
    layers?: VrcLayerRecord[];
    [key: string]: unknown;
}

interface CanvasRoomOverlayState {
    cameraCoverage: boolean;
    displayDistanceCoverage: boolean;
    microphoneCoverage: boolean;
    gridLines: boolean;
    speakerCoverage: boolean;
    overlayLabels: boolean;
}

interface CanvasRoomWorkspaceState {
    theme: string;
    addCeiling?: boolean;
    removeDefaultWalls?: boolean;
    [key: string]: unknown;
}

interface CanvasRoomSurfaceWall {
    type?: string;
    acousticTreatment?: boolean;
    door?: string;
}

interface CanvasSyncRoomState extends RoomObject {
    overlaysVisible: CanvasRoomOverlayState;
    workspace: CanvasRoomWorkspaceState;
    roomSurfaces: Record<'leftwall' | 'rightwall' | 'videowall' | 'backwall', CanvasRoomSurfaceWall>;
    groups: BundleEntityRecord[];
    customItems: BundleEntityRecord[];
    trNodes?: string[];
}

interface MeterRoomDraft {
    name: string;
    room: Partial<RoomDimensions>;
    items: PlacedItemRecord[];
    activeRoomLength?: number;
    activeRoomWidth?: number;
    activeRoomX?: number;
    activeRoomY?: number;
    backgroundImage?: RoomBackgroundImage;
    [key: string]: unknown;
}

interface ItemMeasurementOptions {
    coerce: boolean;
    round: ((value: number) => number) | null;
}

interface VrcUtilityApi {
    itemMeasurements: {
        scale(item: PlacedItemRecord, ratio: number, options: ItemMeasurementOptions): void;
        scaleCeilingGrid(item: PlacedItemRecord, ratio: number, options: ItemMeasurementOptions): void;
        scaleWindowOpenings(item: PlacedItemRecord, ratio: number, options: ItemMeasurementOptions): void;
    };
    convertToUnit(input: string): number;
    convertToMeters(room: RoomObject): MeterRoomDraft;
    convertMetersFeet(isDrawRoom: string | boolean, newUnit?: RoomUnit | null): void;
}

interface WorkspaceDesignerRoomMetadataApi {
    append(
        workspaceObj: WorkspaceDesignerRoomPayload,
        roomObj: RoomObject,
        context: { round(value: number): number },
    ): void;
}

interface VrcNamespace {
    constants: VrcConstantsApi;
    items: VrcCatalogApi;
    dummyMenuKey: Record<string, string[]>;
    insertMessages: InsertMessage[];
    workspaceKey: Record<string, WorkspaceDesignerKeyDefinition>;
    certifiedDisplays: CertifiedDisplayDefinition[];
    state: {
        roomItems?: VrcRoomItemsApi;
        layers: VrcLayersApi;
        customWindowWalls?: VrcCustomWindowWallsApi;
        customItemLibrary: VrcCustomItemLibraryApi;
        [key: string]: unknown;
    };
    undoApply?: VrcUndoApplyApi;
    debugDriftDetection?: boolean;
    _driftReports?: unknown[];
    roomFile?: { buildRoomObjJsonPayload?: typeof buildRoomObjJsonPayload };
    io: {
        shareableUrl?: VrcShareableUrlApi;
        shareableUrlState?: VrcShareableUrlStateApi;
        shareableUrlValues?: VrcShareableUrlValuesApi;
        workspaceDesignerRoomMetadata?: WorkspaceDesignerRoomMetadataApi;
        workspaceDesignerImport?: {
            convertDocument(document: unknown, sourceRoom: CanvasSyncRoomState, context: WorkspaceDesignerImportContext): WorkspaceDesignerImportedRoom;
            convertItem(item: WorkspaceDesignerIncomingObject, deviceId: string, sourceRoom: CanvasSyncRoomState, workspace: WorkspaceDesignerIncomingRoom, context: WorkspaceDesignerImportContext): WorkspaceDesignerItemImportResult | undefined;
            resolveImportedGroupIds(room: RoomObject, vrcData?: Record<string, unknown>): void;
            groupsFromWorkspaceDesigner(room: RoomObject, ensureGroups: (room: RoomObject) => void): void;
            wdMeetingPlatformToSoftware(platform: unknown): string;
            resolveImportLayerName(layerName: unknown, room: RoomObject, helper: WorkspaceDesignerImportContext['layers']): string;
        };
        workspaceDesignerExport?: {
            encodeTextItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerPrimitiveContext): WorkspaceDesignerPrimitive;
            encodeDisplayItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerDisplayContext): WorkspaceDesignerPrimitive;
            encodeTableItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerTableContext): WorkspaceDesignerPrimitive;
            encodeFurnitureItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerFurnitureContext): WorkspaceDesignerPrimitive[];
            encodeWallItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerWallContext): WorkspaceDesignerPrimitive;
        };
        workspaceDesignerExportChildren?: {
            pushRoomPartDefaultWalls(part: WorkspaceDesignerRoomPartExportItem, context: WorkspaceDesignerExportChildContext): void;
            buildParentItemExportRecord(item: WorkspaceDesignerExportItem, context: WorkspaceDesignerExportChildContext): Record<string, unknown>;
            pushParentItemChildren(parent: WorkspaceDesignerExportItem, wsKey: WorkspaceDesignerKeyDefinition & { childItemParts: WorkspaceDesignerChildPart[] }, context: WorkspaceDesignerExportChildContext): void;
            pushCeilingGridChildren(parent: WorkspaceDesignerExportItem, context: WorkspaceDesignerExportChildContext): void;
            pushCustomWindowWallChildren(parent: WorkspaceDesignerExportItem, context: WorkspaceDesignerExportChildContext): void;
        };
        [key: string]: unknown;
    };
    util: VrcUtilityApi;
    render: {
        customItemMenu?: CustomItemMenuApi;
        customItemThumbnail?: CustomItemThumbnailApi;
        [key: string]: unknown;
    };
}

interface VrcConstantsApi {
    SCRIPT_QRCODE: string;
    SCRIPT_DRPDOWN_OVERRIDE: string;
    SCRIPT_DXF_WRITER: string;
    SCRIPT_DXF_BLOCK_LIB: string;
    SCRIPT_MIGRATE_LEGACY_ITEMS: string;
    SCRIPT_COLOR_PICKER: string;
    SCRIPT_PATH_EDITOR: string;
    SCRIPT_WINDOW_EDITOR: string;
    DEBUG_OVERLAY_REFRESH_MS: number;
    QS_DEBUG: string;
    QS_TEST_LOGIN: string;
    QS_SPLIT: string;
    WEBEX_API_BASE: string;
    WEBEX_OAUTH_AUTHORIZE_URL: string;
    WEBEX_SDK_URL: string;
    WEBEX_HYDRA_URL: string;
    WEBEX_SPACE_TITLE: string;
    WEBEX_ROOMMAP_FILENAME: string;
    WEBEX_OAUTH_STORAGE_PREFIX: string;
}

interface CustomItemMenuApi {
    sortLibraryRecords<T extends CustomItemLibraryRecord>(records: unknown, getRecordName: (record: T) => unknown): T[];
    populate<T extends CustomItemLibraryRecord>(container: HTMLElement | null, emptyState: HTMLElement | null, store: StartupIdbStore | undefined, context: CustomItemMenuContext<T>): void;
}

interface CustomItemThumbnailApi {
    create(record: ThumbnailRecord | null | undefined, context: ThumbnailContext): Promise<string>;
}

interface CertifiedDisplayDefinition {
    index: number;
    size: number;
    model: string;
    aspect: string;
    name: string;
}

interface WorkspaceDesignerKeyDefinition {
    objectType?: string;
    model?: string;
    color?: string;
    mount?: string;
    size?: number;
    role?: string;
    yOffset?: number | string;
    xOffset?: number | string;
    scale?: number[];
    aspect?: string;
    shareSettings?: Record<string, number>;
    parentItem?: boolean;
    childItemParts?: WorkspaceDesignerChildPart[];
    [key: string]: unknown;
}

interface Window {
    updateFillSwatch?: (fillId: string, opacityId: string, swatchId: string) => void;
    VRC_openColorPicker?: (config: ColorPickerConfig) => void;
    VRC: VrcNamespace;
}

interface ColorPickerConfig {
    fillId: string;
    opacityId: string;
    swatchId: string;
    container?: HTMLElement;
    showColor?: boolean;
    showOpacity?: boolean;
    onApply?: () => void;
    omitOpacityAtFull?: boolean;
    resetHex?: unknown;
    resetAlpha?: unknown;
}

declare function wallBuilderOn(active: boolean): void;
declare function polyBuilderOn(active: boolean): void;
declare function zoomInOut(direction: string): void;
declare function setItemForLocalStorage(key: string, value: string): void;
declare function updateFeetMetersToggleBtn(): void;
declare function getNumberValue(id: string): number;
declare function convertItemUnitBasedOnRatio<T extends Record<string, unknown>>(item: T, ratio: number): T;
declare function drawRoom(fullRedraw?: boolean, preserveSelection?: boolean, skipSomething?: boolean, keepRoomPartZoom?: boolean): void;
declare function isWallChairs(deviceId: string): boolean;
declare function isRoomPart(deviceId: string): boolean;
