interface CustomItemSourceItem extends Record<string, unknown> {
    id: string;
    data_deviceid?: string;
    width?: number | string;
    height?: number | string;
    x?: number | string;
    y?: number | string;
    rotation?: number | string;
    data_customWindows?: unknown;
}

interface CustomItemDefinition extends BundleEntityRecord {
    customItemBaseId?: string;
    customItemName?: string;
    data_labelField?: string;
    customItemMembers?: string[];
    cornerRadius?: number | number[];
}

interface CustomItemRenderRect {
    data_deviceid: string;
    localX: number;
    localY: number;
    width: number;
    height: number;
    localRotation: number;
}

interface CustomItemPartExport extends Record<string, unknown> {
    data_deviceid: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
}

interface CustomItemLibraryRecord {
    customItemBaseId: string;
    customItemName: string;
    author: string;
    description: string;
    version: string;
    width: number;
    height: number;
    customItemParts: CustomItemPartExport[];
    menuImage: string;
}

interface CustomItemIdStore {
    customItemGetAllIds?: () => Promise<string[]>;
}

function isCustomItemRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

(function () {
    window.VRC = window.VRC || {};
    window.VRC.state = window.VRC.state || {};

    /* Compute a customItem member's geometry in the customItem's normalized local frame (UL at 0,0, rotation removed); null on invalid. See notes/COMMENT_NOTES.md for the math. */
    function getPartRenderRect(item: CustomItemSourceItem | null | undefined, customItem: CustomItemDefinition | null | undefined, unit: RoomUnit, deviceTypes: Record<string, CatalogDefinition>): CustomItemRenderRect | null {
        if (!item || !customItem) return null;
        if (!item.data_deviceid) return null;

        /* Resolve w/h. Fixed-size devices pull from device library (mm); device .height is 3D vHeight, use .depth for floor-plan height. */
        let w = Number(item.width);
        let h = Number(item.height);
        if (!w || !h) {
            const dt = deviceTypes && deviceTypes[item.data_deviceid];
            if (dt) {
                if (!w && typeof dt.width === 'number') w = dt.width / 1000;
                if (!h && typeof dt.depth === 'number') h = dt.depth / 1000;
            }
            /* Feet rooms: re-scale mm→meters output to feet for parity with item.x/y. */
            if (unit === 'feet') {
                if (!Number(item.width) && w) w = w * 3.28084;
                if (!Number(item.height) && h) h = h * 3.28084;
            }
        }
        w = w || 0;
        h = h || 0;

        const partX = Number(item.x) || 0;
        const partY = Number(item.y) || 0;
        const partRotation = Number(item.rotation) || 0;
        const ciX = Number(customItem.x) || 0;
        const ciY = Number(customItem.y) || 0;
        const ciRotation = Number(customItem.rotation) || 0;

        const dx = partX - ciX;
        const dy = partY - ciY;

        const theta = ciRotation * Math.PI / 180;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const localX = cosT * dx + sinT * dy;
        const localY = -sinT * dx + cosT * dy;

        let localRotation = partRotation - ciRotation;
        /* Wrap into (-180, 180] for stable export/import round-trips. */
        while (localRotation > 180) localRotation -= 360;
        while (localRotation <= -180) localRotation += 360;

        return {
            data_deviceid: item.data_deviceid,
            localX: localX,
            localY: localY,
            width: w,
            height: h,
            localRotation: localRotation,
        };
    }

    /* Look up a roomObj item entry by uuid (O(n) scan); for Konva nodes use roomObjItemsMap (O(1)) instead. */
    function findRoomItemByUuid(uuid: string | null | undefined, room: RoomObject | null | undefined): PlacedItemRecord | null {
        if (!uuid || !room || !Array.isArray(room.items)) return null;
        return room.items.find(i => i && i.id === uuid) || null;
    }

    /* Per-part data_* fields that round-trip through .vrcCustomItems export; fields not listed are dropped intentionally. */
    const CUSTOM_ITEM_PART_VERBATIM_FIELDS = [
        'data_color',
        'data_fill',
        'data_opacity',
        'data_labelField',
        'data_role',
        'data_mount',
        'data_tilt',
        'data_slant',
        'data_diagonalInches',
        'data_fovHidden',
        'data_audioHidden',
    ];

    /* Per-part fields stored in roomObj.unit; scaled to meters on export. */
    const CUSTOM_ITEM_UNIT_SCALED_PART_FIELDS = [
        'data_zPosition',
        'data_vHeight',
        'data_trapNarrowWidth',
        'tblRectRadius',
        'tblRectRadiusRight',
    ];

    /* Read top-level customItem name; falls back to legacy data_labelField. */
    function getCustomItemRecordName(rec: unknown): string {
        if (!rec) return '';
        if (!isCustomItemRecord(rec)) return '';
        return String(rec.customItemName || rec.data_labelField || '');
    }

    function ensureCustomItems(room: RoomObject): void {
        if (!room.customItems) room.customItems = [];
    }

    function ensureCustomItemBaseIds(room: RoomObject | null | undefined, randomUUID: () => string): number {
        if (!room || !Array.isArray(room.customItems)) return 0;
        let assigned = 0;
        room.customItems.forEach(customItem => {
            if (!customItem) return;
            if (!customItem.customItemBaseId) {
                customItem.customItemBaseId = randomUUID();
                assigned++;
            }
        });
        return assigned;
    }

    /* Build serializable export record for a customItem (METERS, menuImage empty); null on missing baseId or empty members. */
    function buildExportRecord(customItem: CustomItemDefinition | null | undefined, room: RoomObject, deviceTypes: Record<string, CatalogDefinition>): CustomItemLibraryRecord | null {
        if (!customItem || !customItem.customItemBaseId) return null;
        if (!Array.isArray(customItem.customItemMembers) || !customItem.customItemMembers.length) return null;

        const unitToMeters = (room && room.unit === 'feet') ? (1 / 3.28084) : 1;

        const parts: CustomItemPartExport[] = [];
        customItem.customItemMembers.forEach(uuid => {
            const item = findRoomItemByUuid(uuid, room);
            if (!item) return;
            const rect = getPartRenderRect(item, customItem, room.unit, deviceTypes);
            if (!rect) return;

            const part: CustomItemPartExport = {
                data_deviceid: rect.data_deviceid,
                x: rect.localX * unitToMeters,
                y: rect.localY * unitToMeters,
                width: rect.width * unitToMeters,
                height: rect.height * unitToMeters,
                rotation: rect.localRotation,
            };

            CUSTOM_ITEM_PART_VERBATIM_FIELDS.forEach(field => {
                if (item[field] !== undefined && item[field] !== null) {
                    /* Deep-clone objects so canvas edits don't mutate IDB record. */
                    if (typeof item[field] === 'object') {
                        try { part[field] = JSON.parse(JSON.stringify(item[field])); }
                        catch (e) { part[field] = item[field]; }
                    } else {
                        part[field] = item[field];
                    }
                }
            });

            CUSTOM_ITEM_UNIT_SCALED_PART_FIELDS.forEach(field => {
                const v = item[field];
                if (typeof v === 'number') part[field] = v * unitToMeters;
            });

            /* cornerRadius is number or 4-element array (Konva per-corner). */
            if (typeof item.cornerRadius === 'number') {
                part.cornerRadius = item.cornerRadius * unitToMeters;
            } else if (Array.isArray(item.cornerRadius)) {
                part.cornerRadius = item.cornerRadius.map(v => (typeof v === 'number' ? v * unitToMeters : v));
            }

            /* `points` is flat [x0, y0, x1, y1, ...], so scale every value. */
            if (Array.isArray(item.points)) {
                part.points = item.points.map(v => (typeof v === 'number' ? v * unitToMeters : v));
            }

            parts.push(part);
        });

        if (!parts.length) return null;

        /* `version` is a string (forward-compat); UI writes "1" currently. */
        return {
            customItemBaseId: customItem.customItemBaseId,
            customItemName: String(customItem.name || ''),
            author: String(customItem.author || ''),
            description: String(customItem.description || ''),
            version: String(customItem.version || '1'),
            width: (Number(customItem.width) || 0) * unitToMeters,
            height: (Number(customItem.height) || 0) * unitToMeters,
            customItemParts: parts,
            menuImage: '', /* populated by createCustomItemMenuImage() */
        };
    }

    let libraryIds = new Set<string>();

    function getLibraryIds(): Set<string> {
        return libraryIds;
    }

    function hydrateLibraryIds(idbStore: CustomItemIdStore | null | undefined, onChange: () => void): Promise<void> {
        if (!idbStore || typeof idbStore.customItemGetAllIds !== 'function') {
            return Promise.resolve();
        }
        return idbStore.customItemGetAllIds()
            .then(ids => {
                libraryIds = new Set(ids || []);
                console.info('[customItemLibrary] hydrated', libraryIds.size, 'template id(s) from IDB');
                if (typeof onChange === 'function') onChange();
            })
            .catch(e => {
                console.warn('[customItemLibrary] hydrate failed:', e && e.message);
            });
    }

    function isInLibrary(customItemBaseId: string | null | undefined): boolean {
        return !!customItemBaseId && libraryIds.has(customItemBaseId);
    }

    function markInLibrary(customItemBaseId: string | null | undefined, onChange?: () => void): void {
        if (!customItemBaseId) return;
        const before = libraryIds.size;
        libraryIds.add(customItemBaseId);
        if (libraryIds.size !== before && typeof onChange === 'function') onChange();
    }

    function unmarkInLibrary(customItemBaseId: string | null | undefined, onChange?: () => void): boolean {
        if (!customItemBaseId) return false;
        const before = libraryIds.size;
        libraryIds.delete(customItemBaseId);
        const changed = libraryIds.size !== before;
        if (changed && typeof onChange === 'function') onChange();
        return changed;
    }

    window.VRC.state.customItemLibrary = {
        partVerbatimFields: CUSTOM_ITEM_PART_VERBATIM_FIELDS,
        partUnitScaledFields: CUSTOM_ITEM_UNIT_SCALED_PART_FIELDS,
        getRecordName: getCustomItemRecordName,
        ensureCustomItems: ensureCustomItems,
        ensureCustomItemBaseIds: ensureCustomItemBaseIds,
        findRoomItemByUuid: findRoomItemByUuid,
        buildExportRecord: buildExportRecord,
        getLibraryIds: getLibraryIds,
        hydrateLibraryIds: hydrateLibraryIds,
        isInLibrary: isInLibrary,
        markInLibrary: markInLibrary,
        unmarkInLibrary: unmarkInLibrary,
    };
})();
