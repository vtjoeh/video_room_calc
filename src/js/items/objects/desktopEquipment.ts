window.VRC.items.registerType('desktopEquipment', 'microphones', [
    {
        name: "Laptop",
        id: "laptop",
        key: "MG",
        topImage: 'laptop-top.png',
        frontImage: 'laptop-menu.png',
        width: 340,
        depth: 260,
        height: 164,
        defaultVert: 720,
        roles: [{ firstMonitor: 'First Monitor' }, { secondMonitor: 'Second Monitor' }],
        equipment: { order: 10 },
    },
    {
        name: "Keyboard",
        id: "keyboard",
        key: "MV",
        topImage: 'keyboard-top.png',
        frontImage: 'keyboard-menu.png',
        width: 360,
        depth: 130,
        height: 13,
        defaultVert: 720,
        equipment: { order: 30 },
    },
]);

window.VRC.items.registerType('desktopEquipment', 'chairs', [
    {
        name: "Mouse",
        id: "mouse",
        key: "UC",
        topImage: 'mouse-top.png',
        frontImage: 'mouse-menu.png',
        width: 45,
        depth: 85,
        height: 33,
        defaultVert: 730,
        equipment: { order: 40 },
    },
]);
