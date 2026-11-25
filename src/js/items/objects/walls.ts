window.VRC.items.registerType('wall', 'tables', [
    {
        name: 'Wall Standard (10 cm / 3.9")',
        id: 'wallStd',
        key: 'WA',
        frontImage: 'wallStd-front.png',
        family: 'wallBox',
        resizeable: ['depth', 'vheight'],
        configurableColor: true,
        wdOpacity: true,
        equipment: { order: 20 },
    },
    {
        name: 'Glass Wall',
        id: 'wallGlass',
        key: 'WB',
        frontImage: 'wallGlass-front.png',
        family: 'wallBox',
        resizeable: ['depth', 'vheight'],
        equipment: { order: 30 },
    },
    {
        /* Ceiling-hung wall (door header): stored base z, height derived (ceiling - z). Not in the Equipment menu. */
        name: '_Door Header Wall',
        id: 'wallStdHeader',
        key: 'WV',
        frontImage: 'wallStd-front.png',
        family: 'wallBox',
        resizeable: ['depth'],
        configurableColor: true,
        wdOpacity: true,
        equipment: false,
    },
    {
        /* Ceiling-hung glass wall (door header): stored base z, height derived (ceiling - z). Not in the Equipment menu. */
        name: '_Door Header Glass',
        id: 'wallGlassHeader',
        key: 'WW',
        frontImage: 'wallGlass-front.png',
        family: 'wallBox',
        resizeable: ['depth'],
        equipment: false,
    },
    {
        /* Wall with an editable list of windows/door frames (data_customWindows). Solid segments,
         * window glass, and open frames are all DERIVED from the sorted array at render/export time.
         * See CLAUDE.md "Custom Window Wall". */
        name: 'Custom Window Wall',
        id: 'wallCustomWindow',
        key: 'WY',
        frontImage: 'wallStd-front.png',
        family: 'wallBox',
        resizeable: ['depth', 'vheight'],
        configurableColor: true,
        wdOpacity: true,
        equipment: { order: 50 },
    },
    {
        name: 'Wall with Windows',
        id: 'wallWindow',
        key: 'WE',
        frontImage: 'wallWindow-front.png',
        topImage: 'wallWindow-top.png',
        family: 'wallBox',
        resizeable: ['depth', 'vheight'],
        equipment: { order: 40 },
    },
]);

window.VRC.items.registerType('wall', 'boxes', [
    {
        name: 'Wall Builder - Multiple walls',
        id: 'wallBuilder',
        key: 'ZX',
        frontImage: 'wallBuilder-menu.png',
        strokeWidth: 1,
        resizeable: [],
        equipment: { order: 10 },
    },
]);
