window.VRC.items.registerItems('microphones', [
    {
        id: "tableMic",
        replacementGroup: "replacement9", replacementOrder: 2,
        key: "MB",
        name: "Table Microphone",
        type: 'microphone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 63.9, depth: 63.9, height: 10.9 },
            placement: { defaultElevationMm: 710 },
            equipment: { order: 30 },
            coverage: { micDeg: 360, micRadius: 1000 },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'tableMic-top.png', menu: 'tableMic-front.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Table Mic', objectType: 'microphone' },
    },
    {
        id: "tableMicPro",
        replacementGroup: "replacement9", replacementOrder: 1,
        key: "MC",
        name: "Table Microphone Pro",
        type: 'microphone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 98, depth: 98, height: 29 },
            placement: { defaultElevationMm: 710 },
            equipment: { order: 20 },
            coverage: { micDeg: 360, micRadius: 1500 },
            options: { colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }] },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'tableMicPro-top.png', menu: 'tableMicPro-front.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Table Mic Pro', objectType: 'microphone' },
    },
    {
        id: "ceilingMic",
        key: "MD",
        name: "Ceiling Microphone",
        type: 'microphone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 750, depth: 550, height: 270 },
            placement: { defaultElevationMm: 2500 },
            equipment: { order: 40 },
            coverage: { micDeg: 180, micRadius: 4200 },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'ceilingMic-top.png', menu: 'ceilingMic-front.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            model: 'Ceiling Mic',
            objectType: 'microphone',
            yOffset: 0.275,
        },
    },
    {
        id: "ceilingMicPro",
        key: "MA",
        name: "Ceiling Microphone Pro",
        type: 'microphone',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 420, depth: 420, height: 48 },
            placement: { defaultElevationMm: 2500 },
            equipment: { order: 10 },
            coverage: { micDeg: 360, micRadius: 3500 },
            options: {
                colors: [{ light: 'Arctic White' }, { dark: 'Carbon Black' }],
                mounts: [{ ceilingMount: 'Wired Hanging Mount' }, { ceilingBracket: 'Ceiling Bracket Mount' }, { dropCeilingGrid: 'Drop Ceiling Grid Mount' }],
            },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'ceilingMicPro-top.png', menu: 'ceilingMicPro-front.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Ceiling Mic Pro', objectType: 'microphone' },
    },
]);
