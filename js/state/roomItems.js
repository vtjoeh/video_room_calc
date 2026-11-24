(function () {
    window.VRC = window.VRC || {};
    window.VRC.state = window.VRC.state || {};

    function getItemsByParentGroup(parentGroup, room, deviceTypes) {
        if (!room || !Array.isArray(room.items)) return [];
        return room.items.filter(item =>
            deviceTypes[item.data_deviceid] &&
            deviceTypes[item.data_deviceid].parentGroup === parentGroup
        );
    }

    function firstItemOfParentGroup(parentGroup, room, deviceTypes) {
        if (!room || !Array.isArray(room.items)) return undefined;
        return room.items.find(item =>
            deviceTypes[item.data_deviceid] &&
            deviceTypes[item.data_deviceid].parentGroup === parentGroup
        );
    }

    function bucketItemsByParentGroup(room, deviceTypes) {
        const buckets = Object.create(null);
        if (!room || !Array.isArray(room.items)) return buckets;
        for (let i = 0; i < room.items.length; i++) {
            const item = room.items[i];
            const deviceType = deviceTypes[item.data_deviceid];
            if (!deviceType || !deviceType.parentGroup) continue;
            const parentGroup = deviceType.parentGroup;
            if (!buckets[parentGroup]) buckets[parentGroup] = [];
            buckets[parentGroup].push(item);
        }
        return buckets;
    }

    function dedupeRoomItems(room) {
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
