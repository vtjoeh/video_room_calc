window.VRC.items.registerItems('microphones', [
    {
        id: 'ceilingFan',
        key: 'NB',
        name: 'Ceiling Fan',
        type: 'ceilingFixture',
        videoRoomCalculator: {
            geometry: { unit: 'mm', width: 1000, depth: 1000, height: 400, anchor: 'center' },
            placement: { defaultElevationMm: 2280, defaultLayerId: '1' },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'ceilingFan-top.png', menu: 'ceilingFan-menu.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'assembled',
            composition: {
                unit: 'm',
                origin: 'parentTopLeft',
                components: [
                    {
                        deviceId: 'box',
                        offset: { x: 0.9834, y: 0.0976, elevation: 0.0213 },
                        dimensions: { width: 1.2527279599127055, depth: 0.13106399580595213, height: 0.006095999804928007 },
                        rotationDegrees: 135,
                        tiltDegrees: 0,
                        slantDegrees: 0,
                    },
                    {
                        deviceId: 'box',
                        offset: { x: 0.9498, y: 0.9906, elevation: 0.0213 },
                        dimensions: { width: 1.2618719596200971, depth: 0.13106399580595213, height: 0.006095999804928007 },
                        rotationDegrees: -135,
                        tiltDegrees: 0,
                        slantDegrees: 0,
                    },
                    {
                        deviceId: 'cylinder',
                        offset: { x: 0.3768, y: 0.3201, elevation: 0 },
                        dimensions: { width: 0.2804159910266883, depth: 0.2804159910266883, height: 0.06095999804928007 },
                        tiltDegrees: 0,
                        slantDegrees: 0,
                    },
                    {
                        deviceId: 'cylinderPole',
                        offset: { x: 0.5018, y: 0.4572, elevation: 0 },
                        dimensions: { width: 0.030479999024640034, depth: 0.030479999024640034 },
                        heightRule: 'toCeiling',
                        tiltDegrees: 0,
                        slantDegrees: 0,
                    },
                ],
            },
        },
    },
]);

window.VRC.items.registerItems('tables', [
    {
        /* The ceiling and stored base elevation determine the pole height. */
        id: 'cylinderPole',
        key: 'WU',
        name: 'Ceiling Pole',
        type: 'ceilingFixture',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            placement: { defaultLayerId: "1" },
            equipment: { order: 80 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'cylinderPole-menu.png' },
                    family: 'resizeItem',
                    opacity: 0.4,
                    stroke: 'black',
                    strokeWidth: 1,
                    resize: [],
                    configurableColor: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', idRegex: '^cylinderPole~', objectType: 'cylinder' },
    },
    {
        id: 'ceilingGrid',
        key: 'WS',
        name: 'Ceiling Grid',
        type: 'ceilingFixture',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            placement: { defaultElevationMm: 2500 },
            equipment: { order: 90 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'ceilingGrid-menu.png' },
                    family: 'resizeItem',
                    stroke: 'black',
                    strokeWidth: 1,
                    resize: ['width', 'depth'],
                },
            },
        },
        workspaceDesigner: { kind: 'generated', strategy: 'ceilingGrid' },
    },
]);

window.VRC.items.registerItems('boxes', [
    {
        /* The ceiling and stored base elevation determine the box height. */
        id: 'boxdrop',
        key: 'WX',
        name: 'Ceiling Drop Box',
        type: 'ceilingFixture',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: false,
            render: {
                order: { group: 'layoutShapes' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'box-front.png' },
                    family: 'wallBox',
                    stroke: 'black',
                    strokeWidth: 2,
                    dash: [7, 5],
                    resize: ['width', 'depth'],
                    configurableColor: true,
                    wdOpacity: true,
                    lineTypeOption: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', idRegex: '^boxdrop~', objectType: 'box' },
    },
]);
