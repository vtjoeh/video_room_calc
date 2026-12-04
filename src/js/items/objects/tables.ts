window.VRC.items.registerItems('tables', [
    {
        id: 'tblRect',
        replacementGroup: "replacement6", replacementOrder: 1,
        key: 'TA',
        name: 'Table Rect (round corners)',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 10 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblRect-front.png' },
                    family: 'resizeItem',
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'regular', objectType: 'table' },
    },
    {
        id: 'tblDesk',
        replacementGroup: "replacement6", replacementOrder: 2,
        key: 'TG',
        name: 'Table Desk',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 20 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblRect-front.png' },
                    family: 'resizeItem',
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'desk', objectType: 'table' },
    },
    {
        id: 'tblEllip',
        replacementGroup: "replacement6", replacementOrder: 3,
        key: 'TB',
        name: 'Table Ellipse',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 30 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblEllip-front.png' },
                    family: 'resizeItem',
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'round', objectType: 'table' },
    },
    {
        id: 'tblTrap',
        replacementGroup: "replacement6", replacementOrder: 4,
        key: 'TC',
        name: 'Table Tapered (trapezoid)',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 40 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblTrap-front.png' },
                    family: 'resizeItem',
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'tapered', objectType: 'table' },
    },
    {
        id: 'tblShapeU',
        replacementGroup: "replacement6", replacementOrder: 5,
        key: 'TD',
        name: 'Table U-Shaped',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 50 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblShapeU-menu.png' },
                    family: 'tableBox',
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'ushape', objectType: 'table' },
    },
    {
        id: 'tblSchoolDesk',
        key: 'TE',
        name: 'School Desk',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft', depth: 590 },
            equipment: { order: 60 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblSchoolDesk-menu.png' },
                    family: 'resizeItem',
                    resize: ['width', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'schooldesk', objectType: 'table' },
    },
    {
        id: 'tblPodium',
        key: 'TF',
        name: 'Podium, round',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 70 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblPodium-menu.png' },
                    family: 'resizeItem',
                    resize: ['width', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'podium', objectType: 'table' },
    },
    {
        id: 'tblCurved',
        key: 'WG',
        name: 'Table Curved',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 80 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblCurved-menu.png' },
                    family: 'resizeItem',
                    resize: [],
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'tableCurved', yOffset: 0.263 },
    },
    {
        id: 'tblBullet',
        replacementGroup: "replacement6", replacementOrder: 6,
        key: 'WN',
        name: 'Huddle (Bullet) Table',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 90 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblBullet-menu.png' },
                    family: 'resizeItem',
                    stroke: 'black',
                    strokeWidth: 1,
                    resize: ['width', 'depth', 'vheight'],
                },
            },
        },
        workspaceDesigner: { kind: 'native', model: 'bullet', objectType: 'table' },
    },
    {
        id: 'tblBar',
        key: 'WT',
        name: 'Bar (Table)',
        type: 'table',
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'topLeft' },
            equipment: { order: 110 },
            render: {
                order: { group: 'structureBack' },
                properties: {
                    renderer: 'procedural',
                    images: { menu: 'tblBar-menu.png' },
                    family: 'resizeItem',
                    data_opacity: 0.8,
                    stroke: 'black',
                    strokeWidth: 1,
                    resize: ['width', 'depth', 'vheight'],
                    configurableColor: true,
                },
            },
        },
        workspaceDesigner: { kind: 'native', objectType: 'bar' },
    },
]);
