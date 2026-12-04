type CatalogCategory =
    | 'videoDevices' | 'microphones' | 'chairs' | 'tables' | 'displays'
    | 'stageFloors' | 'boxes' | 'rooms';

type CatalogRenderGroup = CatalogCategory | 'cameras';

type ItemRenderOrder = number | { group: keyof typeof itemRenderOrderGroups };

interface CatalogItemIdentity {
    id: string;
    name: string;
    type: string;
}

interface CatalogChoiceDefinition {
    replacementGroup?: string;
    replacementOrder?: number;
    choices?: string[];
}

interface CatalogItemDefinition extends CatalogItemIdentity, CatalogChoiceDefinition {
    key: string;
    pickerOnly?: never;
    retired?: boolean;
    inherits?: { camera?: string; codec?: string };
    videoRoomCalculator: {
        geometry: {
            unit: 'mm';
            width?: number;
            depth?: number;
            height?: number;
            diagonalInches?: number;
            aspect?: string;
            anchor: 'center' | 'topLeft';
        };
        placement?: {
            defaultElevationMm?: number;
            defaultHeightMm?: number;
            defaultLayerId?: string;
            defaultLean?: number;
            defaultTilt?: number;
        };
        equipment?: false | EquipmentPlacement;
        newItem?: boolean;
        coverage?: CatalogCoverage;
        options?: {
            colors?: CatalogDefinition['colors'];
            mounts?: CatalogDefinition['mounts'];
            roles?: CatalogDefinition['roles'];
            rolesDialog?: string;
        };
        render: {
            order: ItemRenderOrder;
            properties: {
                renderer: 'image' | 'procedural';
                images?: { top?: string; menu?: string };
                family?: string;
                opacity?: number;
                data_opacity?: number;
                fill?: string;
                stroke?: string;
                strokeWidth?: number | { unit: 'room'; value: number };
                dash?: number[];
                resize?: string[];
                configurableColor?: boolean;
                wdOpacity?: boolean;
                lineTypeOption?: boolean;
                defaultFontSize?: number;
                defaultLineWidth?: number;
                defaultPointerSize?: number;
            };
        };
    };
    workspaceDesigner: CatalogWorkspaceDesigner;
}

interface CatalogPickerDefinition extends CatalogItemIdentity, CatalogChoiceDefinition {
    pickerOnly: true;
    key?: never;
    videoRoomCalculator: {
        images: { top?: string; menu: string };
        equipment: EquipmentPlacement;
        newItem?: boolean;
    };
}

type CatalogEntryDefinition = CatalogItemDefinition | CatalogPickerDefinition;

interface CatalogCoverage extends Pick<CatalogDefinition, 'wideHorizontalFOV' | 'teleHorizontalFOV' | 'multiLensReach' | 'displayOffSetY'> {
    cameraShadeOffSet?: number;
    onePersonZoom?: number;
    twoPersonZoom?: number;
    onePersonDistance?: number;
    twoPersonDistance?: number;
    teleFullWidth?: boolean;
    extended_reach?: CatalogCoverage;
    presentertrack?: CatalogCoverage;
    presentertrack2?: CatalogCoverage;
    micDeg?: number;
    micRadius?: number;
    speakerDeg?: number;
    speakerRadius?: number;
    innerSpeakerRadius?: number;
    speakerMount?: string;
}

type CatalogWorkspaceNative = Pick<WorkspaceDesignerKeyDefinition,
    'model' | 'color' | 'mount' | 'size' | 'role' | 'xOffset' | 'yOffset' | 'scale' | 'aspect' | 'shareSettings'> & {
    kind: 'native';
    objectType: string;
    idRegex?: string;
    height?: number;
    length?: number;
    width?: number;
    opacity?: string;
    vertOffset?: number;
};

type CatalogWorkspaceDesigner =
    | CatalogWorkspaceNative
    | CatalogWorkspaceAssembly
    | { kind: 'generated'; strategy: 'chairRow' | 'doubleDoor' | 'multiDisplay' | 'ceilingGrid' | 'customWindowWall' | 'roomPartWalls' }
    | { kind: 'metadataOnly'; record: 'vrcTexts' | 'dimensionLines' }
    | { kind: 'passthrough' | 'fallback' | 'none' };

interface CatalogWorkspaceAssembly {
    kind: 'assembled';
    composition: {
        unit: 'm';
        origin: 'parentTopLeft';
        components: CatalogAssemblyComponent[];
    };
}

interface CatalogAssemblyComponent {
    deviceId: string;
    offset: { x: number; y: number; elevation?: number };
    dimensions?: { width?: number; depth?: number; height?: number };
    rotationDegrees?: number;
    tiltDegrees?: number;
    slantDegrees?: number;
    heightRule?: 'toCeiling';
    settings?: Partial<Pick<WorkspaceDesignerChildPart,
        'data_fill' | 'data_opacity' | 'data_radius2' | 'data_labelField' | 'data_diagonalInches' | 'data_role' | 'data_color' | 'data_mount'>>;
}

interface CatalogDefinition {
    id: string;
    key?: string;
    name: string;
    width?: number;
    depth?: number;
    height?: number;
    anchor?: CatalogItemDefinition['videoRoomCalculator']['geometry']['anchor'];
    renderer?: CatalogItemDefinition['videoRoomCalculator']['render']['properties']['renderer'];
    renderOrder?: number;
    resizeable?: string[];
    topImage?: string;
    defaultVert?: number;
    defaultLean?: number;
    defaultTilt?: number;
    displayOffSetY?: number;
    diagonalInches?: number;
    mounts?: Array<string | Record<string, unknown>>;
    colors?: InventoryColorOption[] | null;
    roles?: Record<string, unknown>[];
    parentGroup?: CatalogCategory;
    type?: string;
    cameraParent?: string;
    codecParent?: string;
    wideHorizontalFOV?: number;
    teleHorizontalFOV?: number;
    multiLensReach?: Array<{
        rotation: number;
        teleAngle: number;
        onePersonDistance: number;
        twoPersonDistance: number;
    }>;
    cameraOnly?: boolean;
    retired?: boolean;
    pickerOnly?: true;
    replacementGroup?: string;
    replacementOrder?: number;
    choices?: string[];
    equipment?: false | EquipmentPlacement;
    [key: string]: unknown;
}

interface EquipmentPlacement {
    order?: number;
    section?: string;
    legacyOnly?: boolean;
}

interface CatalogKeySummary {
    groupName: CatalogCategory;
    data_deviceid: string;
    name: string;
    width: number | undefined;
    height: number | undefined;
}

interface VrcCatalogApi {
    registerItems(legacyGroup: CatalogRenderGroup, definitions: CatalogEntryDefinition[]): void;
    getWorkspaceDesignerMappings(): ReadonlyMap<string, WorkspaceDesignerKeyDefinition>;
    displayMetrics?: Record<string, number>;
    replacementOptions?: (currentId: string, byId: Record<string, CatalogDefinition>) => string[];
    variantOptions?: (pickerId: string, byId: Record<string, CatalogDefinition>) => string[];
    equipmentSections?: (includeLegacy: boolean, byId: Record<string, CatalogDefinition>) => Array<{ container: string; ids: string[] }>;
    createCatalog(scale: number): {
        categories: Record<CatalogCategory, CatalogDefinition[]>;
        byId: Record<string, CatalogDefinition>;
        keyById: Record<string, string | undefined>;
        byKey: Record<string, CatalogKeySummary>;
    };
    imageUrl(fileName: string): string;
}

interface Window {
    VRC: VrcNamespace;
}
