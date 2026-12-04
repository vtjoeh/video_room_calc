window.VRC.items.registerItems('microphones', [
    {
        id: "dummyMenuSwitch",
        choices: ["switchC9200CX","switchC1200"],
        name: "Cisco Switch",
        type: 'switch',
        pickerOnly: true,
        videoRoomCalculator: {
            images: { top: 'switch-top.png', menu: 'dummyMenuSwitch-menu.png' },
            equipment: { order: 10 },
        },
    },
]);

window.VRC.items.registerItems('chairs', [
    {
        id: "switch",
        key: "SQ",
        name: "_Switch (cable map)",
        type: 'switch',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            equipment: false,
            options: { roles: [{ ceiling: 'ceiling' }, { table: 'table' }] },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'switch-top.png', menu: 'switch-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'switch' },
    },
    {
        id: "switchC9200CX",
        key: "UH",
        name: "Switch Catalyst 9200CX series**",
        type: 'switch',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            placement: { defaultElevationMm: 2910 },
            equipment: false,
            options: { roles: [{ ceiling: 'ceiling' }, { table: 'table' }] },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'switch-top.png', menu: 'switch-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Catalyst 9200CX Series', objectType: 'switch' },
    },
    {
        id: "switchC1200",
        key: "UI",
        name: "Switch Catalyst 1200 series**",
        type: 'switch',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            placement: { defaultElevationMm: 2910 },
            equipment: false,
            options: { roles: [{ ceiling: 'ceiling' }, { table: 'table' }] },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'switch-top.png', menu: 'switch-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Catalyst 1200 Series', objectType: 'switch' },
    },
]);
