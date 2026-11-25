window.VRC.items.registerType('cabinet', 'tables', [
    {
        name: 'Credenza / Cabinet',
        id: 'credenza',
        key: 'WM',
        frontImage: 'credenza-menu.png',
        family: 'resizeItem',
        stroke: 'black',
        strokeWidth: 2,
        resizeable: ['width', 'depth', 'vheight'],
        default_vHeight: 710,
        equipment: { order: 100 },
    },
]);
