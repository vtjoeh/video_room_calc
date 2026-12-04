window.VRC.items.registerItems('microphones', [
    {
        id: "phoneUnknown",
        key: "MH",
        name: "_Phone (unknown)",
        type: 'phone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 210, depth: 190, height: 160 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'phone9861-top.png', menu: 'phone9861-top.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            objectType: 'phone',
            role: 'phone',
            xOffset: -0.04,
            yOffset: -0.1,
        },
    },
    {
        id: "phone9841",
        replacementGroup: "replacement14", replacementOrder: 1,
        key: "MI",
        name: "Phone 9841",
        type: 'phone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 210, depth: 190, height: 160 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            options: { colors: [{ dark: 'Carbon Black' }, { light: 'First Light' }] },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'phone9861-top.png', menu: 'phone9861-top.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            model: '9841',
            objectType: 'phone',
            role: 'phone',
            xOffset: -0.04,
            yOffset: -0.1,
        },
    },
    {
        id: "phone9851",
        replacementGroup: "replacement14", replacementOrder: 2,
        key: "MJ",
        name: "Phone 9851",
        type: 'phone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 210, depth: 190, height: 160 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            options: { colors: [{ dark: 'Carbon Black' }, { light: 'First Light' }] },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'phone9861-top.png', menu: 'phone9861-top.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            model: '9851',
            objectType: 'phone',
            role: 'phone',
            xOffset: -0.04,
            yOffset: -0.1,
        },
    },
    {
        id: "phone9861",
        replacementGroup: "replacement14", replacementOrder: 3,
        key: "MK",
        name: "Phone 9861",
        type: 'phone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 210, depth: 190, height: 160 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            options: { colors: [{ dark: 'Carbon Black' }, { light: 'First Light' }] },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'phone9861-top.png', menu: 'phone9861-top.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            model: '9861',
            objectType: 'phone',
            role: 'phone',
            xOffset: -0.04,
            yOffset: -0.1,
        },
    },
    {
        id: "phone9871",
        replacementGroup: "replacement14", replacementOrder: 4,
        key: "ML",
        name: "Phone 9871",
        type: 'phone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 210, depth: 190, height: 160 },
            placement: { defaultElevationMm: 720 },
            equipment: { order: 10 },
            options: { colors: [{ dark: 'Carbon Black' }, { light: 'First Light' }] },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'phone9861-top.png', menu: 'phone9871-menu.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            model: '9871',
            objectType: 'phone',
            role: 'phone',
            xOffset: -0.04,
            yOffset: -0.1,
        },
    },
]);
