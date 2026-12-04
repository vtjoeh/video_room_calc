(() => {
    const registrations: Array<{ renderGroup: CatalogRenderGroup; definitions: CatalogEntryDefinition[] }> = [];

    function registerItems(renderGroup: CatalogRenderGroup, definitions: CatalogEntryDefinition[]): void {
        registrations.push({ renderGroup, definitions });
    }

    function copyDefined(target: Record<string, unknown>, fields: Record<string, unknown>): void {
        for (const [key, value] of Object.entries(fields)) {
            if (value !== undefined) target[key] = value;
        }
    }

    function toRuntimeDefinition(definition: CatalogEntryDefinition, scale: number): CatalogDefinition {
        const { id, key, name, type } = definition;
        const item: CatalogDefinition = { id, name, type };
        copyDefined(item, {
            replacementGroup: definition.replacementGroup,
            replacementOrder: definition.replacementOrder,
            choices: definition.choices,
        });
        if (definition.pickerOnly) {
            item.pickerOnly = true;
            item.equipment = definition.videoRoomCalculator.equipment;
            const { top, menu } = definition.videoRoomCalculator.images;
            copyDefined(item, { topImage: top, frontImage: menu, newItem: definition.videoRoomCalculator.newItem });
            return item;
        }

        const { geometry, placement, equipment, render, options, coverage, newItem } = definition.videoRoomCalculator;
        const { images, strokeWidth, resize, defaultFontSize, defaultLineWidth, defaultPointerSize, renderer, ...appearance } = render.properties;
        const order = typeof render.order === 'number' ? render.order : itemRenderOrderGroups[render.order.group];
        if (!Number.isFinite(order)) throw new Error(`Invalid render order for ${id}`);

        // The editor consumes flat fields and treats an absent field differently from an undefined value.
        copyDefined(item, {
            key, retired: definition.retired, cameraParent: definition.inherits?.camera, codecParent: definition.inherits?.codec,
            width: geometry.width, depth: geometry.depth, height: geometry.height,
            anchor: geometry.anchor, renderer,
            diagonalInches: geometry.diagonalInches, aspect: geometry.aspect,
            defaultVert: placement?.defaultElevationMm, default_vHeight: placement?.defaultHeightMm,
            defaultLayerId: placement?.defaultLayerId, defaultLean: placement?.defaultLean, defaultTilt: placement?.defaultTilt,
            equipment, newItem,
            topImage: images?.top, frontImage: images?.menu,
            strokeWidth: typeof strokeWidth === 'object' ? strokeWidth.value / scale : strokeWidth,
            resizeable: resize, default_fontSize: defaultFontSize, default_lineWidth: defaultLineWidth, default_pointerSize: defaultPointerSize,
            ...appearance, ...options, ...coverage, renderOrder: order,
        });
        return item;
    }

    function getWorkspaceDesignerMappings(): ReadonlyMap<string, WorkspaceDesignerKeyDefinition> {
        const mappings = new Map<string, WorkspaceDesignerKeyDefinition>();
        for (const { definitions } of registrations) {
            for (const definition of definitions) {
                if (definition.pickerOnly) continue;
                const { workspaceDesigner } = definition;
                if (workspaceDesigner.kind === 'native') {
                    const { kind, ...mapping } = workspaceDesigner;
                    mappings.set(definition.id, mapping);
                } else if (workspaceDesigner.kind === 'passthrough') {
                    mappings.set(definition.id, {});
                } else if (workspaceDesigner.kind === 'assembled') {
                    const childItemParts = workspaceDesigner.composition.components.map(part => {
                        const child: WorkspaceDesignerChildPart = { data_deviceid: part.deviceId };
                        copyDefined(child, {
                            x: part.offset.x, y: part.offset.y, data_zPosition: part.offset.elevation,
                            width: part.dimensions?.width, height: part.dimensions?.depth,
                            data_vHeight: part.heightRule === 'toCeiling' ? undefined : part.dimensions?.height,
                            rotation: part.rotationDegrees ?? 0, data_tilt: part.tiltDegrees, data_slant: part.slantDegrees,
                            ...part.settings,
                        });
                        return child;
                    });
                    mappings.set(definition.id, { parentItem: true, childItemParts });
                }
            }
        }
        return mappings;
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
                const defaults = { ...combined[parentIndex] };
                delete defaults.equipment;
                delete defaults.replacementGroup;
                delete defaults.replacementOrder;
                delete defaults.choices;
                delete defaults.retired;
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

        for (const { renderGroup, definitions } of registrations) {
            const group = renderGroup === 'cameras' ? cameras : categories[renderGroup];
            for (const definition of definitions) group.push(toRuntimeDefinition(definition, scale));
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
                if (item.key === undefined) continue;
                byKey[item.key] = {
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

    window.VRC.items = { registerItems, getWorkspaceDesignerMappings, createCatalog, imageUrl };
})();
