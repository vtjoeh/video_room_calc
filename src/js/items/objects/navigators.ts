window.VRC.items.registerItems('microphones', [
    {
        id: "navigatorTable",
        key: "ME",
        name: "Table Navigator",
        type: 'navigator',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 242, depth: 163, height: 96 },
            placement: { defaultElevationMm: 710 },
            equipment: { order: 10 },
            options: {
                colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
                roles: [{ navigator: 'Navigator' }, { scheduler: 'Scheduler' }],
            },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'navigatorTable-top.png', menu: 'navigatorTable-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'navigator', role: 'navigator', yOffset: 0.04 },
    },
    {
        id: "navigatorWall",
        key: "MF",
        name: "Wall Navigator",
        type: 'navigator',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 242, depth: 115, height: 164 },
            placement: { defaultElevationMm: 1100 },
            equipment: { order: 20 },
            options: {
                colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
                roles: [{ scheduler: 'Scheduler' }, { navigator: 'Navigator' }],
            },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'navigatorWall-top.png', menu: 'navigatorWall-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'scheduler', role: 'scheduler', yOffset: 0.0575 },
    },
]);
