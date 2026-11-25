window.VRC.items.registerType('unknownObject', 'tables', [
    {
        name: 'Unknown Resizeable Workspace* Designer Object*',
        id: 'tblUnknownObj',
        key: 'WI',
        frontImage: 'tblUnknownObj-menu.png',
        family: 'resizeItem',
        stroke: 'purple',
        strokeWidth: 3,
        dash: [4, 4],
        resizeable: ['width', 'depth', 'vheight'],
        equipment: { order: 60, legacyOnly: true },
    },
]);

window.VRC.items.registerType('unknownObject', 'chairs', [
    {
        name: "Unknown Workspace Designer* Object*",  /* only created on export from VRC to Workspace Designer, then on re-import */
        id: "unknownObj",
        key: "SP",
        topImage: 'unknownObj-top.png',
        frontImage: 'unknownObj-menu.png',
        width: 350,
        depth: 350,
        opacity: 0.6,
        equipment: { order: 50, legacyOnly: true },
    },
]);
