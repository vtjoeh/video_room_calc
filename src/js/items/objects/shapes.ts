window.VRC.items.registerItems('tables', [
    {
        id: 'sphere',
        key: 'WJ',
        name: 'Sphere',
        type: 'shape',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 120 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'sphere-menu.png' },
                    family: 'resizeItem',
                    stroke: 'black',
                    strokeWidth: 0.5,
                    resize: [],
                    configurableColor: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'sphere' },
    },
    {
        id: 'cone',
        key: 'WQ',
        name: 'Cone',
        type: 'shape',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            placement: { defaultHeightMm: 800 },
            equipment: { order: 110 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'cone-menu.png' },
                    family: 'resizeItem',
                    opacity: 0.4,
                    stroke: 'black',
                    strokeWidth: 1,
                    resize: [],
                    configurableColor: true,
                    wdOpacity: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'cylinder' },
    },
    {
        id: 'pathShape',
        key: 'WL',
        name: 'Custom Path Shape',
        type: 'shape',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 130 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'pathShape-menu.png' },
                    strokeWidth: { unit: 'room', value: 1 },
                    resize: [],
                    configurableColor: true,
                    wdOpacity: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'shape' },
    },
]);

window.VRC.items.registerItems('boxes', [
    {
        id: 'box',
        replacementGroup: "replacement4", replacementOrder: 1,
        key: 'WD',
        name: 'Box',
        type: 'shape',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            placement: { defaultHeightMm: 1000 },
            equipment: { order: 100 },
            render: {
                order: { group: 'layoutShapes' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'box-front.png' },
                    family: 'wallBox',
                    stroke: 'black',
                    strokeWidth: 2,
                    dash: [7, 5],
                    resize: ['width', 'depth', 'vheight'],
                    configurableColor: true,
                    wdOpacity: true,
                    lineTypeOption: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'box' },
    },
]);
