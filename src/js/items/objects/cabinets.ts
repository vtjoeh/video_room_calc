window.VRC.items.registerItems('tables', [
    {
        id: 'credenza',
        key: 'WM',
        name: 'Credenza / Cabinet',
        type: 'cabinet',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            placement: { defaultHeightMm: 710 },
            equipment: { order: 100 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'credenza-menu.png' },
                    family: 'resizeItem',
                    stroke: 'black',
                    strokeWidth: 2,
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'credenza' },
    },
]);
