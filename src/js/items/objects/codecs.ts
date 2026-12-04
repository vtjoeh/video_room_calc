window.VRC.items.registerItems('microphones', [
    {
        id: "dummyMenuCodec",
        choices: ["codecEQ","codecEQX","codecProG2QuadCam","codecProG2RoomVision","codecPro"],
        name: "Codec (for cable map)",
        type: 'codec',
        pickerOnly: true,
        videoRoomCalculator: {
            images: { top: 'codec-top.png', menu: 'dummyMenuCodec-menu.png' },
            equipment: { order: 20 },
        },
    },
]);

window.VRC.items.registerItems('chairs', [
    {
        id: "codec",
        key: "SR",
        name: "_Codec (cable map)",
        type: 'codec',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'codec-top.png', menu: 'codec-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'codec' },
    },
    {
        id: "codecPro",
        key: "UE",
        name: "Codec: Room Kit Pro**",
        type: 'codec',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            placement: { defaultElevationMm: 1400, defaultLean: 180, defaultTilt: 90 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'codec-top.png', menu: 'codec-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Room Kit Pro', objectType: 'codec' },
    },
    {
        id: "codecEQ",
        key: "UF",
        name: "Codec: Room Kit EQ**",
        type: 'codec',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            placement: { defaultElevationMm: 1400, defaultLean: 180, defaultTilt: 90 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'codec-top.png', menu: 'codec-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Room Kit EQ', objectType: 'codec' },
    },
    {
        id: "codecEQX",
        key: "UG",
        name: "Codec: Room Kit EQX**",
        type: 'codec',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            placement: { defaultElevationMm: 1400, defaultLean: 180, defaultTilt: 90 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'codec-top.png', menu: 'codec-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'EQX', objectType: 'codec' },
    },
    {
        id: "codecProG2QuadCam",
        key: "UK",
        name: "Codec: Kit Pro G2 (Quad Cam)**",
        type: 'codec',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            placement: { defaultElevationMm: 1400, defaultLean: 180, defaultTilt: -90 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'codec-top.png', menu: 'codec-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Room Kit Pro G2', objectType: 'codec' },
    },
    {
        id: "codecProG2RoomVision",
        key: "UL",
        name: "Codec: Kit Pro G2 (Room Vision Cam)**",
        type: 'codec',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 720, depth: 300 },
            placement: { defaultElevationMm: 1400, defaultLean: 180, defaultTilt: -90 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'codec-top.png', menu: 'codec-top.png' },
                    opacity: 0.8,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Vision Kit Pro G2', objectType: 'codec' },
    },
]);
