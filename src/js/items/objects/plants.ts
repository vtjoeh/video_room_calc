window.VRC.items.registerItems('chairs', [
    {
        id: "plant",
        key: "SF",
        name: "Plant",
        type: 'plant',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 640, depth: 640 },
            equipment: { order: 50 },
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'plant.png', menu: 'plant.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'plant', scale: [ 1, 1, 1 ] },
    },
    {
        id: "tree",
        key: "UJ",
        name: "Christmas Tree**",
        type: 'plant',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 800, depth: 800 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'tree.png', menu: 'tree.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'tree', scale: [ 0.533, 0.533, 0.533 ] },
    },
]);
