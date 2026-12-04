window.VRC.items.registerItems('tables', [
    {
        id: 'tblUnknownObj',
        key: 'WI',
        name: 'Unknown Resizeable Workspace* Designer Object*',
        type: 'unknownObject',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 60, legacyOnly: true },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblUnknownObj-menu.png' },
                    family: 'resizeItem',
                    stroke: 'purple',
                    strokeWidth: 3,
                    dash: [4, 4],
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'passthrough' },
    },
]);

window.VRC.items.registerItems('chairs', [
    {
        id: "unknownObj",
        key: "SP",
        name: "Unknown Workspace Designer* Object*",
        type: 'unknownObject',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center', width: 350, depth: 350 },
            equipment: { order: 50, legacyOnly: true },
            render: {
                order: { group: 'floorObjects' },
                properties: {
                    renderer: 'image',
                    images: { top: 'unknownObj-top.png', menu: 'unknownObj-menu.png' },
                    opacity: 0.6,
                },
            },
        },
        workspaceDesigner: { kind: 'passthrough' },
    },
]);
