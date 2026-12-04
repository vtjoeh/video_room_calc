window.VRC.items.registerItems('tables', [
    {
        id: 'columnRect',
        replacementGroup: "replacement4", replacementOrder: 3,
        key: 'WC',
        name: 'Column',
        type: 'column',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 60 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'columnRect-front.png' },
                    family: 'wallBox',
                    resize: ['width', 'depth', 'vheight'],
                    configurableColor: true,
                    wdOpacity: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', color: '#808080', objectType: 'wall' },
    },
    {
        id: 'cylinder',
        key: 'WK',
        name: 'Column / Cylinder',
        type: 'column',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 70 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'cylinder-menu.png' },
                    family: 'resizeItem',
                    opacity: 0.4,
                    stroke: 'black',
                    strokeWidth: 1,
                    resize: [],
                    configurableColor: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'cylinder' },
    },
]);
