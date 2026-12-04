window.VRC.items.registerItems('tables', [
    {
        id: 'couch',
        key: 'WH',
        name: 'Couch',
        type: 'sofa',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 90 },
            render: {
                order: { group: 'structureFront' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'couch-menu.png' },
                    family: 'resizeItem',
                    resize: ['depth'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'couch', xOffset: -0.05 },
    },
]);
