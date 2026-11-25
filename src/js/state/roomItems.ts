(function () {
    window.VRC = window.VRC || {};
    window.VRC.state = window.VRC.state || {};

    function getItemsByParentGroup(
        parentGroup: string,
        room: RoomObject | null | undefined,
        deviceTypes: Record<string, CatalogDefinition>,
    ): PlacedItemRecord[] {
        if (!room || !Array.isArray(room.items)) return [];
        return room.items.filter(item => {
            const deviceId = item.data_deviceid;
            return !!deviceId && deviceTypes[deviceId]?.parentGroup === parentGroup;
        });
    }

    function firstItemOfParentGroup(
        parentGroup: string,
        room: RoomObject | null | undefined,
        deviceTypes: Record<string, CatalogDefinition>,
    ): PlacedItemRecord | undefined {
        if (!room || !Array.isArray(room.items)) return undefined;
        return room.items.find(item => {
            const deviceId = item.data_deviceid;
            return !!deviceId && deviceTypes[deviceId]?.parentGroup === parentGroup;
        });
    }

    function bucketItemsByParentGroup(
        room: RoomObject | null | undefined,
        deviceTypes: Record<string, CatalogDefinition>,
    ): Record<string, PlacedItemRecord[]> {
        const buckets: Record<string, PlacedItemRecord[]> = Object.create(null) as Record<string, PlacedItemRecord[]>;
        if (!room || !Array.isArray(room.items)) return buckets;
        for (let i = 0; i < room.items.length; i++) {
            const item = room.items[i];
            const deviceId = item.data_deviceid;
            const deviceType = deviceId ? deviceTypes[deviceId] : undefined;
            if (!deviceType || !deviceType.parentGroup) continue;
            const parentGroup = deviceType.parentGroup;
            if (!buckets[parentGroup]) buckets[parentGroup] = [];
            buckets[parentGroup].push(item);
        }
        return buckets;
    }

    function dedupeRoomItems(room: RoomObject | null | undefined): number {
        if (!room || !Array.isArray(room.items)) return 0;
        const seen = new Set();
        const items = [];
        let dropped = 0;
        for (let i = 0; i < room.items.length; i++) {
            const item = room.items[i];
            if (!item || !item.id) { items.push(item); continue; }
            if (seen.has(item.id)) { dropped++; continue; }
            seen.add(item.id);
            items.push(item);
        }
        if (dropped) {
            room.items = items;
            try { console.info('[VRC] dedupeRoomItems removed ' + dropped + ' duplicate item(s) from roomObj.items'); } catch (e) { }
        }
        return dropped;
    }

    window.VRC.state.roomItems = {
        getItemsByParentGroup: getItemsByParentGroup,
        firstItemOfParentGroup: firstItemOfParentGroup,
        bucketItemsByParentGroup: bucketItemsByParentGroup,
        dedupe: dedupeRoomItems,
    };
})();
