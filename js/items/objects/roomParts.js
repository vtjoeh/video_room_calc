window.VRC.items.registerType('roomPart', 'rooms', [
    {
        name: 'Room Part w/ No Walls',
        id: 'boxRoomPartNoWalls', /* menu-only alias: insertItemFromMenu converts it to boxRoomPart with walls pre-disabled */
        key: 'ZW',
        frontImage: 'box-front.png',
        family: 'wallBox',
        stroke: 'darkgrey',
        strokeWidth: 3,
        fill: 'lightblue',
        resizeable: ['width', 'depth', 'vheight']
    },
    {
        name: 'Room Part with Default Walls',
        id: 'boxRoomPart',
        key: 'ZZ',
        frontImage: 'box-front.png',
        family: 'wallBox',
        stroke: 'darkgrey',
        strokeWidth: 3,
        fill: 'lightblue',
        resizeable: ['width', 'depth', 'vheight']
    },
    {
        name: 'Room Part Irregular Shape',
        id: 'polyRoom',
        key: 'ZY',
        frontImage: 'pathShape-menu.png',
        strokeWidth: 1,
        fill: 'lightblue',
        resizeable: []
    },
]);
