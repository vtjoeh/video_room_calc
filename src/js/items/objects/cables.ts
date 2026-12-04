window.VRC.items.registerItems('microphones', [
    {
        id: "shareCableLid",
        key: "MM",
        name: "_Cable Lid",
        type: 'cable',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 500, depth: 685, height: 10 },
            placement: { defaultElevationMm: 720 },
            equipment: false,
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'shareCableUsbc-top.png', menu: 'shareCableUsbc-top.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'fallback' },
    },
]);

window.VRC.items.registerItems('chairs', [
    {
        id: "shareCableUsbc",
        key: "SU",
        name: "USB-C Cable",
        type: 'cable',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 499, depth: 499, height: 10 },
            placement: { defaultElevationMm: 710 },
            equipment: { order: 10 },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'shareCableUsbc-top.png', menu: 'shareCableUsbc-menu.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            objectType: 'sharelid',
            shareSettings: { hdmi: 0, multihead: 0, usbc: 1 },
        },
    },
    {
        id: "shareCableHdmi",
        key: "SV",
        name: "HDMI Cable",
        type: 'cable',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 499, depth: 499, height: 10 },
            placement: { defaultElevationMm: 710 },
            equipment: { order: 20 },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'shareCableHdmi-top.png', menu: 'shareCableHdmi-menu.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            objectType: 'sharelid',
            shareSettings: { hdmi: 1, multihead: 0, usbc: 0 },
        },
    },
    {
        id: "shareCableMulti",
        key: "SW",
        name: "Multi-Head Cable",
        type: 'cable',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 499, depth: 499, height: 10 },
            placement: { defaultElevationMm: 710 },
            equipment: { order: 30 },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'shareCableMulti-top.png', menu: 'shareCableMulti-menu.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            objectType: 'sharelid',
            shareSettings: { hdmi: 0, multihead: 1, usbc: 0 },
        },
    },
    {
        id: "shareCableUsbcHdmi",
        key: "SY",
        name: "USB-C & HDMI",
        type: 'cable',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 499, depth: 499, height: 10 },
            placement: { defaultElevationMm: 710 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'shareCableUsbcHdmi-top.png', menu: 'shareCableUsbcHdmi-top.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            objectType: 'sharelid',
            shareSettings: { hdmi: 1, multihead: 0, usbc: 1 },
        },
    },
    {
        id: "shareCableUsbcMulti",
        key: "SZ",
        name: "USB-C & Multi-Head",
        type: 'cable',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 499, depth: 499, height: 10 },
            placement: { defaultElevationMm: 710 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'shareCableUsbcMulti-top.png', menu: 'shareCableUsbcMulti-top.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            objectType: 'sharelid',
            shareSettings: { hdmi: 0, multihead: 1, usbc: 1 },
        },
    },
    {
        id: "shareCableHdmiMulti",
        key: "UA",
        name: "HDMI & Multi-Head",
        type: 'cable',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 499, depth: 499, height: 10 },
            placement: { defaultElevationMm: 710 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'shareCableHdmiMulti-top.png', menu: 'shareCableHdmiMulti-top.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            objectType: 'sharelid',
            shareSettings: { hdmi: 1, multihead: 1, usbc: 0 },
        },
    },
    {
        id: "shareCableUsbcHdmiMulti",
        key: "UB",
        name: "HDMI & USB-C & Multi-Head",
        type: 'cable',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 499, depth: 683, height: 10 },
            placement: { defaultElevationMm: 710 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: {
                        top: 'shareCableUsbcHdmiMulti-top.png',
                        menu: 'shareCableUsbcHdmiMulti-top.png',
                    },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            objectType: 'sharelid',
            shareSettings: { hdmi: 1, multihead: 1, usbc: 1 },
        },
    },
]);
