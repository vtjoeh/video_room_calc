window.VRC.items.registerItems('microphones', [
    {
        id: "laptop",
        key: "MG",
        name: "Laptop",
        type: 'desktopEquipment',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 340, depth: 260, height: 164 },
            placement: { defaultElevationMm: 720 },
            equipment: { order: 10 },
            options: { roles: [{ firstMonitor: 'First Monitor' }, { secondMonitor: 'Second Monitor' }] },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'laptop-top.png', menu: 'laptop-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'laptop', role: 'laptop', yOffset: 0.12 },
    },
    {
        id: "keyboard",
        key: "MV",
        name: "Keyboard",
        type: 'desktopEquipment',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 360, depth: 130, height: 13 },
            placement: { defaultElevationMm: 720 },
            equipment: { order: 30 },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'keyboard-top.png', menu: 'keyboard-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'keyboard' },
    },
]);

window.VRC.items.registerItems('chairs', [
    {
        id: "mouse",
        key: "UC",
        name: "Mouse",
        type: 'desktopEquipment',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 45, depth: 85, height: 33 },
            placement: { defaultElevationMm: 730 },
            equipment: { order: 40 },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'mouse-top.png', menu: 'mouse-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'mouse' },
    },
]);
