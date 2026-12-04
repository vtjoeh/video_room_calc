type CatalogCategory =
    | 'videoDevices' | 'microphones' | 'chairs' | 'tables' | 'displays'
    | 'stageFloors' | 'boxes' | 'rooms';

type CatalogRenderGroup = CatalogCategory | 'cameras';

type ItemRenderOrder = number | { group: keyof typeof itemRenderOrderGroups };

interface CatalogItemDefinition {
    id: string;
    key: string;
    name: string;
    type: string;
    videoRoomCalculator: {
        geometry: {
            unit: 'mm';
            width: number;
            depth: number;
            height?: number;
            anchor: 'center';
        };
        placement?: { defaultElevationMm?: number; defaultLayerId?: string };
        equipment?: false | EquipmentPlacement;
        render: {
            order: ItemRenderOrder;
            properties: {
                renderer: 'image';
                images: { top: string; menu: string };
                opacity?: number;
            };
        };
    };
    workspaceDesigner: { kind: 'native'; objectType: string } | {
        kind: 'assembled';
        composition: {
            unit: 'm';
            origin: 'parentTopLeft';
            components: CatalogAssemblyComponent[];
        };
    };
}

type CatalogAssemblyComponent = {
    offset: { x: number; y: number; elevation: number };
    rotationDegrees?: number;
} & (
    | { deviceId: 'box' | 'cylinder'; dimensions: { width: number; depth: number; height: number }; heightRule?: never }
    | { deviceId: 'cylinderPole'; dimensions: { width: number; depth: number }; heightRule: 'toCeiling' }
);

interface CatalogDefinition {
    id: string;
    key?: string;
    name: string;
    width?: number;
    depth?: number;
    height?: number;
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
    registerItem(legacyGroup: 'chairs' | 'microphones', definition: CatalogItemDefinition): void;
    getWorkspaceDesignerMapping(id: string): WorkspaceDesignerKeyDefinition;
    displayMetrics?: Record<string, number>;
    replacementOptions?: (currentId: string, byId: Record<string, CatalogDefinition>) => string[];
    variantOptions?: (pickerId: string, byId: Record<string, CatalogDefinition>) => string[];
    equipmentSections?: (includeLegacy: boolean, byId: Record<string, CatalogDefinition>) => Array<{ container: string; ids: string[] }>;
    registerType(
        type: string,
        renderGroup: CatalogRenderGroup,
        definitions: CatalogDefinition[] | ((scale: number) => CatalogDefinition[]),
    ): void;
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
