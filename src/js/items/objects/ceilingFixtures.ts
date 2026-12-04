window.VRC.items.registerItem('microphones', {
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
                },
                {
                    deviceId: 'box',
                    offset: { x: 0.9498, y: 0.9906, elevation: 0.0213 },
                    dimensions: { width: 1.2618719596200971, depth: 0.13106399580595213, height: 0.006095999804928007 },
                    rotationDegrees: -135,
                },
                {
                    deviceId: 'cylinder',
                    offset: { x: 0.3768, y: 0.3201, elevation: 0 },
                    dimensions: { width: 0.2804159910266883, depth: 0.2804159910266883, height: 0.06095999804928007 },
                },
                {
                    deviceId: 'cylinderPole',
                    offset: { x: 0.5018, y: 0.4572, elevation: 0 },
                    dimensions: { width: 0.030479999024640034, depth: 0.030479999024640034 },
                    heightRule: 'toCeiling',
                },
            ],
        },
    },
});

window.VRC.items.registerType('ceilingFixture', 'tables', [
    {
        /* Cylinder that hangs from the ceiling. vHeight always derived from room height - z value.  */
        name: 'Ceiling Pole',
        id: 'cylinderPole',
        key: 'WU',
        frontImage: 'cylinderPole-menu.png',
        family: 'resizeItem',
        stroke: 'black',
        strokeWidth: 1,
        opacity: 0.4,
        resizeable: [],
        configurableColor: true,
        defaultLayerId: "1",
        equipment: { order: 80 },
    },
    {
        name: 'Ceiling Grid',
        id: 'ceilingGrid',
        key: 'WS',
        frontImage: 'ceilingGrid-menu.png',
        family: 'resizeItem',
        stroke: 'black',
        strokeWidth: 1,
        resizeable: ['width', 'depth'],
        defaultVert: 2500,
        equipment: { order: 90 },
    },
]);

window.VRC.items.registerType('ceilingFixture', 'boxes', [
    {
        /* Ceiling-hung box: stored base z, height derived (ceiling - z). Not in the Equipment menu. */
        name: 'Ceiling Drop Box',
        id: 'boxdrop',
        key: 'WX',
        frontImage: 'box-front.png',
        family: 'wallBox',
        stroke: 'black',
        strokeWidth: 2,
        dash: [7, 5],
        resizeable: ['width', 'depth'],
        configurableColor: true,
        wdOpacity: true,
        lineTypeOption: true,
        equipment: false,
    },
]);
