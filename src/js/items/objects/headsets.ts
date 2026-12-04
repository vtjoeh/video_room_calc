window.VRC.items.registerItems('microphones', [
    {
        id: "headset980",
        replacementGroup: "replacement17", replacementOrder: 1,
        key: "MO",
        name: "B&O Cisco 980",
        type: 'headset',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 175, depth: 175, height: 73 },
            placement: { defaultElevationMm: 720 },
            equipment: { order: 20 },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'headset-top.png', menu: 'headset980-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: '980', objectType: 'headset' },
    },
    {
        id: "headset950",
        replacementGroup: "replacement17", replacementOrder: 2,
        key: "MP",
        name: "B&O Cisco 950",
        type: 'headset',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 175, depth: 175, height: 73 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'headset-top.png', menu: 'headset-top.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: '950', objectType: 'headset' },
    },
    {
        id: "headset730",
        replacementGroup: "replacement17", replacementOrder: 3,
        key: "MQ",
        name: "Headset 730",
        type: 'headset',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 175, depth: 175, height: 73 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'headset-top.png', menu: 'headset-top.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: '730', objectType: 'headset' },
    },
    {
        id: "headset720",
        replacementGroup: "replacement17", replacementOrder: 4,
        key: "MR",
        name: "Headset 720",
        type: 'headset',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 175, depth: 175, height: 73 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'headset-top.png', menu: 'headset-top.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: '720', objectType: 'headset' },
    },
    {
        id: "headset560",
        replacementGroup: "replacement17", replacementOrder: 5,
        key: "MS",
        name: "Headset 560",
        type: 'headset',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 175, depth: 175, height: 73 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'headset-top.png', menu: 'headset-top.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: '560', objectType: 'headset' },
    },
    {
        id: "headset530",
        replacementGroup: "replacement17", replacementOrder: 6,
        key: "MT",
        name: "Headset 530",
        type: 'headset',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 175, depth: 175, height: 73 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'headset-top.png', menu: 'headset-top.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: '530', objectType: 'headset', yOffset: -0.08 },
    },
    {
        id: "headset320",
        replacementGroup: "replacement17", replacementOrder: 7,
        key: "MU",
        name: "Headset 320",
        type: 'headset',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 175, depth: 175, height: 73 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'headset-top.png', menu: 'headset-top.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: '320', objectType: 'headset', yOffset: -0.08 },
    },
]);
