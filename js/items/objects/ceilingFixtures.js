window.VRC.items.registerType('ceilingFixture', 'microphones', [
    {
        name: "Ceiling Fan",
        id: "ceilingFan",
        key: "NB",
        topImage: 'ceilingFan-top.png',
        frontImage: 'ceilingFan-menu.png',
        width: 1000,
        depth: 1000,
        height: 400,
        defaultVert: 2280,
        defaultLayerId: "1",
        equipment: false,
    },
]);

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
