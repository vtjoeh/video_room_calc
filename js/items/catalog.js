(function () {
    function expandVideoDevices(devices, cameras) {
        const combined = devices.concat(cameras);
        for (const parentKey of ['cameraParent', 'codecParent']) {
            combined.forEach((device, index) => {
                if (!(parentKey in device)) return;
                combined.forEach(parent => {
                    if (device[parentKey] === parent.id) combined[index] = { ...parent, ...device };
                });
            });
        }
        const cameraIds = new Set(cameras.map(camera => camera.id));
        combined.forEach(device => {
            if (cameraIds.has(device.id)) device.cameraOnly = true;
        });
        return combined;
    }

    function createCatalog(scale) {
        const definitions = window.VRC.items;
        const { tables, chairs } = definitions.createFurnitureDefinitions(scale);
        const categories = {
            videoDevices: expandVideoDevices(definitions.videoDevices, definitions.cameras),
            microphones: definitions.microphones.concat(definitions.dummyMenuItems),
            chairs,
            tables,
            displays: definitions.displays,
            stageFloors: definitions.stageFloors,
            boxes: definitions.boxes,
            rooms: definitions.rooms,
        };
        const byId = {};
        const keyById = {};
        const byKey = {};

        for (const [groupName, devices] of Object.entries(categories)) {
            for (const item of devices) {
                item.parentGroup = groupName;
                byId[item.id] = item;
                keyById[item.id] = item.key;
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
    function imageUrl(fileName) {
        return imageDirectory + fileName;
    }

    window.VRC.items = { createCatalog, imageUrl };
})();
