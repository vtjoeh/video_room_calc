window.VRC.items.registerType('chair', 'tables', [
    {
        name: 'Row of Chairs',
        id: 'wallChairs',
        key: 'WF',
        topImage: 'chair-top.png',
        frontImage: 'wallChairs-menu.png',
        family: 'resizeItem',
        resizeable: ['depth'],
        equipment: { order: 20 },
    },
    {
        name: 'Row of Swivel Chairs',
        id: 'wallChairsSwivel',
        key: 'WO',
        topImage: 'chairSwivel-top.png',
        frontImage: 'chairsSwivelRow-menu.png',
        family: 'resizeItem',
        resizeable: ['depth'],
        equipment: false,
    },
    {
        name: 'Row of Stool Chairs',
        id: 'wallChairsStool',
        key: 'WP',
        topImage: 'chairHigh-top.png',
        frontImage: 'chairsStoolRow-menu.png',
        family: 'resizeItem',
        resizeable: ['depth'],
        equipment: false,
    },
]);

window.VRC.items.registerItem('chairs', {
    id: 'chair',
    key: 'SA',
    name: 'Chair',
    type: 'chair',
    videoRoomCalculator: {
        geometry: { unit: 'mm', width: 640, depth: 640, anchor: 'center' },
        equipment: { order: 10 },
        render: {
            order: { group: 'floorObjectsBack' },
            properties: {
                renderer: 'image',
                images: { top: 'chair-top.png', menu: 'chair-front.png' },
                opacity: 0.7,
            },
        },
    },
    workspaceDesigner: { kind: 'native', objectType: 'chair' },
});

window.VRC.items.registerType('chair', 'chairs', [
    {
        name: "Pouf (round stool)",
        id: 'pouf',
        key: 'SJ',
        width: 440,
        depth: 440,
        frontImage: 'tblPodium-menu.png',
        topImage: 'pouf-top.png',
        equipment: { order: 30 },
    },
    {
        name: "Swivel Chair",
        id: "chairSwivel",
        key: "SX",
        topImage: 'chairSwivel-top.png',
        frontImage: 'chairSwivel-top.png',
        width: 640,
        depth: 640,
        opacity: 0.7,
        equipment: false,
    },
    {
        name: "Stool Chair",
        id: "chairHigh",
        key: "UD",
        topImage: 'chairHigh-top.png',
        frontImage: 'chairHigh-top.png',
        width: 640,
        depth: 640,
        opacity: 0.7,
        equipment: false,
    },
]);
