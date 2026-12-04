window.VRC.items.registerItems('microphones', [
    {
        id: "speaker",
        key: "MX",
        name: "_Ceiling Speaker Round",
        type: 'speaker',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 300, depth: 300, height: 6 },
            placement: { defaultElevationMm: 2500 },
            equipment: false,
            coverage: {
                speakerDeg: 360,
                speakerRadius: 1500,
                innerSpeakerRadius: 0,
                speakerMount: 'ceiling',
            },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'ceilingSpeaker-top.png', menu: 'ceilingSpeaker-top.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'fallback' },
    },
    {
        id: "loudspeaker",
        key: "MZ",
        name: "Ceiling Speaker (generic)**",
        type: 'speaker',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 300, depth: 300, height: 6 },
            placement: { defaultElevationMm: 2500 },
            equipment: false,
            coverage: {
                speakerDeg: 360,
                speakerRadius: 1500,
                innerSpeakerRadius: 0,
                speakerMount: 'ceiling',
            },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'ceilingSpeaker-top.png', menu: 'ceilingSpeaker-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'loudspeaker' },
    },
    {
        id: "frontSpeaker",
        key: "NC",
        name: "Front of Room Speaker (generic)**",
        type: 'speaker',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 200, depth: 150, height: 300 },
            placement: { defaultElevationMm: 1800 },
            equipment: false,
            coverage: { speakerDeg: 90, speakerRadius: 4000, innerSpeakerRadius: 0, speakerMount: 'front' },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'frontSpeaker-top.png', menu: 'frontSpeaker-menu.png' },
                },
            },
        },
        workspaceDesigner: {
            kind: 'native',
            height: 0.6096,
            idRegex: '^frontSpeaker~',
            length: 0.3048,
            objectType: 'box',
            vertOffset: 0.3048,
            width: 0.3048,
        },
    },
    {
        id: "loudspeakerPro",
        key: "ND",
        name: "Ceiling Speaker Pro",
        type: 'speaker',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 420, depth: 420, height: 88 },
            placement: { defaultElevationMm: 2500 },
            equipment: { order: 50 },
            newItem: true,
            coverage: {
                speakerDeg: 360,
                speakerRadius: 1600,
                innerSpeakerRadius: 0,
                speakerMount: 'ceiling',
            },
            options: {
                colors: [{ light: 'Arctic White' }, { dark: 'Carbon Black' }],
                mounts: [{ normal: 'Ceiling Bracket Mount' }, { recessed: 'Drop Ceiling Grid Mount' }, { suspended: 'Wire Hanging Mount' }],
            },
            render: {
                order: { group: 'upperEquipment' },
                properties: {
                    renderer: 'image',
                    images: { top: 'ceilingSpeaker-top.png', menu: 'ceilingSpeaker-menu.png' },
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'Ceiling Speaker Pro', objectType: 'loudspeaker' },
    },
]);
