window.VRC.items.registerItems('tables', [
    {
        id: 'wallChairs',
        replacementGroup: "replacement20", replacementOrder: 1,
        key: 'WF',
        name: 'Row of Chairs',
        type: 'chair',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 20 },
            render: {
                order: { group: 'structureFront' },
                properties: {
                    renderer: 'procedural',
                    images: { top: 'chair-top.png', menu: 'wallChairs-menu.png' },
                    family: 'resizeItem',
                    resize: ['depth'],
                },
            },
        },
        workspaceDesigner: { kind: 'generated', strategy: 'chairRow' },
    },
    {
        id: 'wallChairsSwivel',
        replacementGroup: "replacement20", replacementOrder: 2,
        key: 'WO',
        name: 'Row of Swivel Chairs',
        type: 'chair',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: false,
            render: {
                order: { group: 'structureFront' },
                properties: {
                    renderer: 'procedural',
                    images: { top: 'chairSwivel-top.png', menu: 'chairsSwivelRow-menu.png' },
                    family: 'resizeItem',
                    resize: ['depth'],
                },
            },
        },
        workspaceDesigner: { kind: 'generated', strategy: 'chairRow' },
    },
    {
        id: 'wallChairsStool',
        replacementGroup: "replacement20", replacementOrder: 3,
        key: 'WP',
        name: 'Row of Stool Chairs',
        type: 'chair',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: false,
            render: {
                order: { group: 'structureFront' },
                properties: {
                    renderer: 'procedural',
                    images: { top: 'chairHigh-top.png', menu: 'chairsStoolRow-menu.png' },
                    family: 'resizeItem',
                    resize: ['depth'],
                },
            },
        },
        workspaceDesigner: { kind: 'generated', strategy: 'chairRow' },
    },
]);

window.VRC.items.registerItems('chairs', [
    {
        id: 'chair',
        replacementGroup: "replacement16", replacementOrder: 1,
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
    },
    {
        id: 'pouf',
        key: 'SJ',
        name: "Pouf (round stool)",
        type: 'chair',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 440, depth: 440 },
            equipment: { order: 30 },
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'pouf-top.png', menu: 'tblPodium-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'pouf' },
    },
    {
        id: "chairSwivel",
        replacementGroup: "replacement16", replacementOrder: 2,
        key: "SX",
        name: "Swivel Chair",
        type: 'chair',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 640, depth: 640 },
            equipment: false,
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'chairSwivel-top.png', menu: 'chairSwivel-top.png' },
                    opacity: 0.7,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'swivel', objectType: 'chair' },
    },
    {
        id: "chairHigh",
        replacementGroup: "replacement16", replacementOrder: 3,
        key: "UD",
        name: "Stool Chair",
        type: 'chair',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 640, depth: 640 },
            equipment: false,
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'chairHigh-top.png', menu: 'chairHigh-top.png' },
                    opacity: 0.7,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'high', objectType: 'chair' },
    },
]);
