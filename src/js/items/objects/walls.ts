window.VRC.items.registerItems('tables', [
    {
        id: 'wallStd',
        replacementGroup: "replacement5", replacementOrder: 3,
        key: 'WA',
        name: 'Wall Standard (10 cm / 3.9")',
        type: 'wall',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 20 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'wallStd-front.png' },
                    family: 'wallBox',
                    resize: ['depth', 'vheight'],
                    configurableColor: true,
                    wdOpacity: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'wall' },
    },
    {
        id: 'wallGlass',
        replacementGroup: "replacement5", replacementOrder: 1,
        key: 'WB',
        name: 'Glass Wall',
        type: 'wall',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 30 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'wallGlass-front.png' },
                    family: 'wallBox',
                    resize: ['depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            length: 0.03,
            model: 'glass',
            objectType: 'wall',
            opacity: '0.3',
        },
    },
    {
        /* Header height is derived from the ceiling and stored base elevation. */
        id: 'wallStdHeader',
        key: 'WV',
        name: '_Door Header Wall',
        type: 'wall',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: false,
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'wallStd-front.png' },
                    family: 'wallBox',
                    resize: ['depth'],
                    configurableColor: true,
                    wdOpacity: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', idRegex: '^wallStdHeader~', objectType: 'wall' },
    },
    {
        /* Header height is derived from the ceiling and stored base elevation. */
        id: 'wallGlassHeader',
        key: 'WW',
        name: '_Door Header Glass',
        type: 'wall',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: false,
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'wallGlass-front.png' },
                    family: 'wallBox',
                    resize: ['depth'],
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            idRegex: '^wallGlassHeader~',
            length: 0.03,
            model: 'glass',
            objectType: 'wall',
            opacity: '0.3',
        },
    },
    {
        /* The exporter generates wall pieces around the placed openings. */
        id: 'wallCustomWindow',
        replacementGroup: "replacement5", replacementOrder: 4,
        key: 'WY',
        name: 'Custom Window Wall',
        type: 'wall',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 50 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'wallStd-front.png' },
                    family: 'wallBox',
                    resize: ['depth', 'vheight'],
                    configurableColor: true,
                    wdOpacity: true,
                },
            },
        },
        workspaceDesigner: { kind: 'generated', strategy: 'customWindowWall' },
    },
    {
        id: 'wallWindow',
        replacementGroup: "replacement5", replacementOrder: 2,
        key: 'WE',
        name: 'Wall with Windows',
        type: 'wall',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 40 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { top: 'wallWindow-top.png', menu: 'wallWindow-front.png' },
                    family: 'wallBox',
                    resize: ['depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'window', objectType: 'wall' },
    },
]);

window.VRC.items.registerItems('boxes', [
    {
        id: 'wallBuilder',
        key: 'ZX',
        name: 'Wall Builder - Multiple walls',
        type: 'wall',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 10 },
            render: {
                order: { group: 'layoutShapes' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'wallBuilder-menu.png' },
                    strokeWidth: 1,
                    resize: [],
                },
            },
        },
        workspaceDesigner: { kind: 'none' },
    },
]);
