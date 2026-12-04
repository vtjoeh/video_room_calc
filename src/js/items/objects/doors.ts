window.VRC.items.registerItems('chairs', [
    {
        id: "doorRight",
        replacementGroup: "replacement3", replacementOrder: 4,
        key: "SB",
        name: "Door Right (thin frame)**",
        type: 'door',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 1117, depth: 1016 },
            equipment: false,
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'doorRight-top.png', menu: 'doorRight-menu.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'door', scale: [ 1, 1, 1 ], yOffset: -0.47 },
    },
    {
        id: "doorLeft",
        replacementGroup: "replacement3", replacementOrder: 3,
        key: "SD",
        name: "Door Left (thin frame)**",
        type: 'door',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 1117, depth: 1016 },
            equipment: false,
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'doorLeft-top.png', menu: 'doorLeft-menu.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'door', scale: [ -1, 1, 1 ], yOffset: -0.47 },
    },
    {
        id: "doorDouble",
        replacementGroup: "replacement8", replacementOrder: 2,
        key: "SE",
        name: "Double Door (thin frame)**",
        type: 'door',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 2134, depth: 1004 },
            equipment: false,
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'doorDouble-top.png', menu: 'doorDouble-menu.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'generated', strategy: 'doubleDoor' },
    },
    {
        id: "doorRight2",
        replacementGroup: "replacement3", replacementOrder: 2,
        key: "SK",
        name: "Door Right",
        type: 'door',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 1117, depth: 1016 },
            equipment: { order: 60 },
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'doorRight-top.png', menu: 'doorRight-menu.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'door', scale: [ 1, 1, 2 ], yOffset: -0.47 },
    },
    {
        id: "doorLeft2",
        replacementGroup: "replacement3", replacementOrder: 1,
        key: "SL",
        name: "Door Left",
        type: 'door',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 1117, depth: 1016 },
            equipment: { order: 70 },
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'doorLeft-top.png', menu: 'doorLeft-menu.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'door', scale: [ -1, 1, 2 ], yOffset: -0.47 },
    },
    {
        id: "doorDouble2",
        replacementGroup: "replacement8", replacementOrder: 1,
        key: "SM",
        name: "Double Door",
        type: 'door',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 2134, depth: 1004 },
            equipment: { order: 80 },
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'doorDouble-top.png', menu: 'doorDouble-menu.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'generated', strategy: 'doubleDoor' },
    },
    {
        id: "doorDoubleRight",
        key: "SN",
        name: "Door Right (part of double)**",
        type: 'door',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 1059, depth: 1016 },
            equipment: false,
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'doorRight-top.png', menu: 'doorRight-menu.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'door', scale: [ 1, 1, 1 ] },
    },
    {
        id: "doorDoubleLeft",
        key: "SO",
        name: "Door Left (part of double)**",
        type: 'door',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 1059, depth: 1016 },
            equipment: false,
            render: {
                order: { group: 'floorObjectsBack' },
                properties: {
                    renderer: 'image',
                    images: { top: 'doorLeft-top.png', menu: 'doorLeft-menu.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'door', scale: [ -1, 1, 1 ] },
    },
]);
