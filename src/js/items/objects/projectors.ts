window.VRC.items.registerItems('microphones', [
    {
        id: "projector",
        key: "MW",
        name: "Ceiling Projector",
        type: 'projector',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 580, depth: 680, height: 200 },
            placement: { defaultElevationMm: 2500 },
            equipment: { order: 70 },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'projector-top.png', menu: 'projector-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'projector' },
    },
]);
