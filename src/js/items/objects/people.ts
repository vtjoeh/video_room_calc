window.VRC.items.registerItems('chairs', [
    {
        id: "personStanding",
        replacementGroup: "replacement13", replacementOrder: 1,
        key: "SC",
        name: "Person Standing (woman)",
        type: 'person',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 640, depth: 640 },
            equipment: { order: 40 },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'person-top.png', menu: 'person-front.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'woman-standing', objectType: 'person' },
    },
    {
        id: "personStandingMan",
        replacementGroup: "replacement13", replacementOrder: 2,
        key: "SS",
        name: "Person Standing (man)",
        type: 'person',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 640, depth: 640 },
            equipment: false,
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'person-top.png', menu: 'person-front.png' },
                    opacity: 1,
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'man-standing-pen', objectType: 'person' },
    },
]);
