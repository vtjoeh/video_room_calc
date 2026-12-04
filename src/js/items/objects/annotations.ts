window.VRC.items.registerItems('boxes', [
    {
        id: 'wdText',
        replacementGroup: "replacement21", replacementOrder: 1,
        key: 'WR',
        name: 'Workspace Designer Text',
        type: 'annotation',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 140 },
            render: {
                order: { group: 'layoutShapes' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'wdText-menu.png' },
                    family: 'wdText',
                    resize: [],
                    configurableColor: true,
                    wdOpacity: true,
                    defaultFontSize: 20,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'text' },
    },
    {
        id: 'vrcText',
        replacementGroup: "replacement21", replacementOrder: 2,
        key: 'XA',
        name: 'VRC Text',
        type: 'annotation',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 150 },
            render: {
                order: { group: 'layoutShapes' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'vrcText-menu.png' },
                    family: 'wdText',
                    resize: [],
                    configurableColor: true,
                    wdOpacity: true,
                    defaultFontSize: 20,
                },
            },
        },
        workspaceDesigner: { kind: 'metadataOnly', record: 'vrcTexts' },
    },
    {
        id: 'dimensionLine',
        key: 'XB',
        name: 'VRC Dimension Line',
        type: 'annotation',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 160 },
            render: {
                order: { group: 'layoutShapes' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'dimensionLine-menu.png' },
                    family: 'dimensionLine',
                    resize: ['width'],
                    defaultFontSize: 10,
                    defaultLineWidth: 2,
                    defaultPointerSize: 10,
                },
            },
        },
        workspaceDesigner: { kind: 'metadataOnly', record: 'dimensionLines' },
    },
]);
