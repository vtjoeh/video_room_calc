window.VRC.items.registerItems('rooms', [
    {
        /* Equipment inserts boxRoomPart with its default walls disabled. */
        id: 'boxRoomPartNoWalls',
        key: 'ZW',
        name: 'Room Part w/ No Walls',
        type: 'roomPart',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            render: {
                order: { group: 'roomParts' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'box-front.png' },
                    family: 'wallBox',
                    fill: 'lightblue',
                    stroke: 'darkgrey',
                    strokeWidth: 3,
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'none' },
    },
    {
        id: 'boxRoomPart',
        key: 'ZZ',
        name: 'Room Part with Default Walls',
        type: 'roomPart',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            render: {
                order: { group: 'roomParts' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'box-front.png' },
                    family: 'wallBox',
                    fill: 'lightblue',
                    stroke: 'darkgrey',
                    strokeWidth: 3,
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'generated', strategy: 'roomPartWalls' },
    },
    {
        id: 'polyRoom',
        key: 'ZY',
        name: 'Room Part Irregular Shape',
        type: 'roomPart',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            render: {
                order: { group: 'roomParts' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'pathShape-menu.png' },
                    fill: 'lightblue',
                    strokeWidth: 1,
                    resize: [],
                },
            },
        },
        workspaceDesigner: { kind: 'none' },
    },
]);
