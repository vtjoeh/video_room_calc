(() => {
    const registrations: Array<{
        type: string;
        renderGroup: CatalogRenderGroup;
        definitions: CatalogDefinition[] | ((scale: number) => CatalogDefinition[]);
    }> = [];

    function registerType(
        type: string,
        renderGroup: CatalogRenderGroup,
        definitions: CatalogDefinition[] | ((scale: number) => CatalogDefinition[]),
    ): void {
        registrations.push({ type, renderGroup, definitions });
    }

    const existingKeyOrder: Partial<Record<CatalogCategory, string>> = {
        microphones: [
            'MB MC MD MA ME MF MG MH MI MJ MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NC NA NB ND',
            'dummyMenuBoardPro75G3 dummyMenuBoardPro55G3 dummyMenuBoardPro75G2 dummyMenuBoardPro55G2',
            'dummyMenuRoomKitEQX dummyMenuSwitch dummyMenuCodec',
        ].join(' '),
        chairs: 'SA SC SB SD SE SF SG SH SI SJ SK SL SM SN SO SP SQ SR SS ST SU SV SW SX SY SZ UA UB UC UD UE UF UG UH UI UJ UK UL',
        tables: 'TA TG TB TC TD TE TF WA WB WV WW WY WC WE WF WO WP WG WH WI WJ WK WU WQ WL WM WN WS WT',
        boxes: 'WD WX ZX WR XA XB',
        displays: 'DA DB DC DD DE DF DG DH DI DJ DK DL',
    };

    function keepExistingOrder(groupName: CatalogCategory, items: CatalogDefinition[]): void {
        const keys = existingKeyOrder[groupName];
        if (!keys) return;
        const rank = new Map(keys.split(' ').map((key, index) => [key, index]));
        const position = (item: CatalogDefinition): number => rank.get(item.key ?? item.id) ?? Number.MAX_SAFE_INTEGER;
        items.sort((a, b) => position(a) - position(b));
    }

    function expandVideoDevices(devices: CatalogDefinition[], cameras: CatalogDefinition[]): CatalogDefinition[] {
        const combined = devices.concat(cameras);
        const indexById = new Map(combined.map((device, index) => [device.id, index]));
        for (const parentKey of ['cameraParent', 'codecParent'] as const) {
            combined.forEach((device, index) => {
                if (!(parentKey in device)) return;
                const parentId = device[parentKey];
                if (typeof parentId !== 'string') return;
                const parentIndex = indexById.get(parentId);
                if (parentIndex === undefined) return;
                const { equipment, ...defaults } = combined[parentIndex];
                combined[index] = { ...defaults, ...device };
            });
        }
        const cameraIds = new Set(cameras.map(camera => camera.id));
        combined.forEach(device => {
            if (cameraIds.has(device.id)) device.cameraOnly = true;
        });
        return combined;
    }

    function createCatalog(scale: number) {
        const cameras: CatalogDefinition[] = [];
        const categories: Record<CatalogCategory, CatalogDefinition[]> = {
            videoDevices: [],
            microphones: [],
            chairs: [],
            tables: [],
            displays: [],
            stageFloors: [],
            boxes: [],
            rooms: [],
        };

        for (const { type, renderGroup, definitions } of registrations) {
            const items = typeof definitions === 'function' ? definitions(scale) : definitions;
            const group = renderGroup === 'cameras' ? cameras : categories[renderGroup];
            for (const item of items) group.push({ ...item, type });
        }

        categories.videoDevices = expandVideoDevices(categories.videoDevices, cameras);
        const byId: Record<string, CatalogDefinition> = {};
        const keyById: Record<string, string | undefined> = {};
        const byKey: Record<string, CatalogKeySummary> = {};

        for (const [groupName, devices] of Object.entries(categories) as Array<[CatalogCategory, CatalogDefinition[]]>) {
            keepExistingOrder(groupName, devices);
            for (const item of devices) {
                item.parentGroup = groupName;
                byId[item.id] = item;
                keyById[item.id] = item.key;
                byKey[String(item.key)] = {
                    groupName,
                    data_deviceid: item.id,
                    name: item.name,
                    width: item.width,
                    height: item.depth,
                };
            }
        }
        return { categories, byId, keyById, byKey };
    }

    const imageDirectory = './js/items/images/';
    function imageUrl(fileName: string): string {
        return imageDirectory + fileName;
    }

    window.VRC.items = { registerType, createCatalog, imageUrl };
})();
