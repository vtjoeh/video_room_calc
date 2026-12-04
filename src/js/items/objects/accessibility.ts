window.VRC.items.registerItems('chairs', [
    {
        id: "wheelchair",
        key: "SG",
        name: "Wheelchair",
        type: 'accessibility',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 665, depth: 1050 },
            equipment: { order: 10 },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'wheelchair-top.png', menu: 'wheelchair-menu.png' },
                    opacity: 0.6,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'wheelchair' },
    },
    {
        id: 'wheelchairTurnCycle',
        key: "SH",
        name: 'Wheelchair turn cycle (150cm/60")',
        type: 'accessibility',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 1500, depth: 1500 },
            equipment: { order: 20 },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'wheelchairTurnCycle-top.png', menu: 'wheelchairTurnCycle-menu.png' },
                    opacity: 0.65,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'wheelchair' },
    },
    {
        id: 'circulationSpace',
        key: "SI",
        name: "Circulation space (120cm/4')",
        type: 'accessibility',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 1200, depth: 1200 },
            equipment: { order: 30 },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'circulationSpace-top.png', menu: 'circulationSpace-menu.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            color: '#8FDBCE',
            height: 0.02,
            length: 1.2,
            objectType: 'box',
            opacity: '0.5',
            width: 1.2,
        },
    },
]);
