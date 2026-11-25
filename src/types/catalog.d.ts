type CatalogCategory =
    | 'videoDevices' | 'microphones' | 'chairs' | 'tables' | 'displays'
    | 'stageFloors' | 'boxes' | 'rooms';

type CatalogRenderGroup = CatalogCategory | 'cameras';

interface CatalogDefinition {
    id: string;
    key?: string;
    name: string;
    width?: number;
    depth?: number;
    parentGroup?: CatalogCategory;
    type?: string;
    cameraParent?: string;
    codecParent?: string;
    cameraOnly?: boolean;
    equipment?: unknown;
    [key: string]: unknown;
}

interface CatalogKeySummary {
    groupName: CatalogCategory;
    data_deviceid: string;
    name: string;
    width: number | undefined;
    height: number | undefined;
}

interface VrcCatalogApi {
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
    VRC: {
        items: VrcCatalogApi;
        io: {
            shareableUrlValues?: VrcShareableUrlValuesApi;
            [key: string]: unknown;
        };
    };
}
