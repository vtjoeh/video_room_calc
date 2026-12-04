window.VRC.items.registerItems('stageFloors', [
    {
        id: 'stageFloor',
        key: 'FA',
        name: 'Stage Floor (Box)',
        type: 'floorSurface',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            placement: { defaultHeightMm: 500 },
            equipment: { order: 10 },
            render: {
                order: { group: 'floorSurfaces' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'box-front.png' },
                    family: 'wallBox',
                    stroke: 'black',
                    strokeWidth: 2,
                    dash: [4, 8],
                    resize: ['width', 'depth', 'vheight'],
                    configurableColor: true,
                    wdOpacity: true,
                    lineTypeOption: true,
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            idRegex: '(^stage$)|(^step-)|(^stageFloor~)',
            objectType: 'box',
        },
    },
    {
        id: 'carpet',
        key: 'FB',
        name: 'Carpet',
        type: 'floorSurface',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            placement: { defaultElevationMm: 10, defaultHeightMm: 10 },
            equipment: false,
            render: {
                order: { group: 'floorSurfaces' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'box-front.png' },
                    family: 'wallBox',
                    stroke: 'grey',
                    strokeWidth: 4,
                    dash: [8, 3],
                    resize: ['width', 'depth', 'vheight'],
                    configurableColor: true,
                    wdOpacity: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', color: '#aaa', objectType: 'carpet' },
    },
]);
