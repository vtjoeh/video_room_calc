window.VRC.items.registerType('switch', 'microphones', [
    {
        name: "Cisco Switch",
        id: "dummyMenuSwitch",
        pickerOnly: true,
        topImage: 'switch-top.png',
        frontImage: 'dummyMenuSwitch-menu.png',
        equipment: { order: 10 },
    },
]);

window.VRC.items.registerType('switch', 'chairs', [
    {
        name: "_Switch (cable map)",  /* only created on export from VRC to Workspace Designer, then on re-import */
        id: "switch",
        key: "SQ",
        topImage: 'switch-top.png',
        frontImage: 'switch-top.png',
        width: 720,
        depth: 300,
        opacity: 0.8,
        roles: [{ ceiling: 'ceiling' }, { table: 'table' }],
        equipment: false,
    },
    {
        name: "Switch Catalyst 9200CX series**",  /* only created on export from VRC to Workspace Designer, then on re-import */
        id: "switchC9200CX",
        key: "UH",
        topImage: 'switch-top.png',
        frontImage: 'switch-top.png',
        width: 720,
        depth: 300,
        opacity: 0.8,
        roles: [{ ceiling: 'ceiling' }, { table: 'table' }],
        defaultVert: 2910,
        equipment: false,
    },
    {
        name: "Switch Catalyst 1200 series**",  /* only created on export from VRC to Workspace Designer, then on re-import */
        id: "switchC1200",
        key: "UI",
        topImage: 'switch-top.png',
        frontImage: 'switch-top.png',
        width: 720,
        depth: 300,
        opacity: 0.8,
        roles: [{ ceiling: 'ceiling' }, { table: 'table' }],
        defaultVert: 2910,
        equipment: false,
    },
]);
