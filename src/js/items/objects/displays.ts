(function () {
    let updatedDisplayRation = 0.985;
    let displayDepth = 90;
    let displayHeight = 695;
    let displayWidth = 1223;
    let displayDepth_2 = 90;
    let displayHeight_2 = 695 * updatedDisplayRation;
    let displayWidth_2 = 1223 * updatedDisplayRation;
    let diagonalInches = 55; /* inches */

    let displayDepth21_9 = 90;
    let displayHeight21_9 = 1073;
    let displayWidth21_9 = 2490;

    let displayDepth21_9_2 = 90;
    let displayHeight21_9_2 = 1073 * updatedDisplayRation;
    let displayWidth21_9_2 = 2490 * updatedDisplayRation;

    let diagonalInches21_9 = 105;

    window.VRC.items.registerItems('chairs', [
        {
            id: 'displayMonitor',
            key: 'ST',
            name: 'PC Monitor 27"',
            type: 'display',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 615, depth: 35, height: 450 },
                placement: { defaultElevationMm: 710 },
                equipment: { order: 20, section: 'desktop' },
                options: {
                    roles: [{ firstMonitor: 'First Monitor' }, { secondMonitor: 'Second Monitor' }],
                },
                render: {
                    order: { group: 'floorObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displayMonitor-top.png', menu: 'displayMonitor-menu.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', objectType: 'monitor' },
        },
    ]);

    window.VRC.items.registerItems('displays', [
        {
            id: 'displaySngl',
            key: 'DA',
            name: '_Single Display',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth * 1,
                    depth: displayDepth,
                    height: displayHeight,
                    diagonalInches: diagonalInches,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: false,
                options: {
                    roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
                },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displaySngl-top.png', menu: 'displaySngl-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', objectType: 'screen', yOffset: -0.01 },
        },
        {
            id: 'displayDbl',
            key: 'DB',
            name: '_Dual Displays',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth * 2,
                    depth: displayDepth,
                    height: displayHeight,
                    diagonalInches: diagonalInches,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: false,
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displayDbl-top.png', menu: 'displayDbl-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'generated', strategy: 'multiDisplay' },
        },
        {
            id: 'displayTrpl',
            key: 'DC',
            name: '_Triple Displays',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth * 3,
                    depth: displayDepth,
                    height: displayHeight,
                    diagonalInches: diagonalInches,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: false,
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displayTrpl-top.png', menu: 'displayTrpl-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'generated', strategy: 'multiDisplay' },
        },
        {
            id: 'display21_9',
            replacementGroup: "replacement7", replacementOrder: 4,
            key: 'DD',
            name: 'Single 21:9 display',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth21_9,
                    depth: displayDepth21_9,
                    height: displayHeight21_9,
                    diagonalInches: diagonalInches21_9,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: { order: 40 },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displaySngl-top.png', menu: 'display21_9-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', aspect: '21:9', objectType: 'screen', yOffset: -0.01 },
        },
        {
            id: 'displayScreen',
            key: 'DE',
            name: '_Projector Screen',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth * 2,
                    depth: displayDepth * 0.7,
                    height: displayHeight * 2,
                    diagonalInches: diagonalInches * 2,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: false,
                options: {
                    roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
                },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displayScreen-top.png', menu: 'displayScreen-menu.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', model: 'canvas', objectType: 'screen', yOffset: -0.01 },
        },
        {
            id: 'displaySngl_2',
            replacementGroup: "replacement7", replacementOrder: 1,
            key: 'DF',
            name: 'Single Display',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth_2 * 1,
                    depth: displayDepth_2,
                    height: displayHeight_2,
                    diagonalInches: diagonalInches,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: { order: 10 },
                options: {
                    roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
                },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displaySngl-top.png', menu: 'displaySngl-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', objectType: 'screen', yOffset: -0.01 },
        },
        {
            id: 'displayDbl_2',
            replacementGroup: "replacement7", replacementOrder: 2,
            key: 'DG',
            name: 'Dual Displays',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth_2 * 2,
                    depth: displayDepth_2,
                    height: displayHeight_2,
                    diagonalInches: diagonalInches,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: { order: 20 },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displayDbl-top.png', menu: 'displayDbl-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'generated', strategy: 'multiDisplay' },
        },
        {
            id: 'displayTrpl_2',
            replacementGroup: "replacement7", replacementOrder: 3,
            key: 'DH',
            name: 'Triple Displays',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth_2 * 3,
                    depth: displayDepth_2,
                    height: displayHeight_2,
                    diagonalInches: diagonalInches,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: { order: 30 },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displayTrpl-top.png', menu: 'displayTrpl-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'generated', strategy: 'multiDisplay' },
        },
        {
            id: 'display21_9_2',
            key: 'DI',
            name: '_Single 21:9 display',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth21_9_2,
                    depth: displayDepth21_9_2,
                    height: displayHeight21_9_2,
                    diagonalInches: diagonalInches21_9,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: false,
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displaySngl-top.png', menu: 'display21_9-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', aspect: '21:9', objectType: 'screen', yOffset: -0.01 },
        },
        {
            id: 'displayScreen_2',
            replacementGroup: "replacement7", replacementOrder: 6,
            key: 'DJ',
            name: 'Projector Screen',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth_2 * 2,
                    depth: displayDepth_2 * 0.7,
                    height: displayHeight_2 * 2,
                    diagonalInches: diagonalInches * 2,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: { order: 80 },
                options: {
                    roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
                },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displayScreen-top.png', menu: 'displayScreen-menu.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', model: 'canvas', objectType: 'screen', yOffset: -0.02 },
        },
        {
            id: 'certifiedDisplay',
            replacementGroup: "replacement7", replacementOrder: 5,
            key: 'DK',
            name: 'Certified Display',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth * 1,
                    depth: displayDepth,
                    height: displayHeight,
                    diagonalInches: diagonalInches,
                    aspect: '16:9',
                },
                placement: { defaultElevationMm: 1010 },
                equipment: { order: 50 },
                options: {
                    roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
                },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displaySngl-top.png', menu: 'displaySngl-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', objectType: 'screen', yOffset: -0.01 },
        },
        {
            id: 'displayCustom',
            key: 'DL',
            name: 'Custom Reach Display*',
            type: 'display',
            videoRoomCalculator: {
                geometry: {
                    unit: 'mm',
                    anchor: 'center',
                    width: displayWidth_2 * 1,
                    depth: displayDepth_2,
                    height: displayHeight_2,
                    diagonalInches: diagonalInches,
                },
                placement: { defaultElevationMm: 1010 },
                equipment: { order: 60, legacyOnly: true },
                options: {
                    roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
                },
                render: {
                    order: { group: 'displayObjects' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'displaySngl-top.png', menu: 'displaySngl-front.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', objectType: 'screen', yOffset: -0.01 },
        },
    ]);

    const displayMetrics = { displayDepth, displayHeight, displayWidth, displayDepth_2, displayHeight_2, displayWidth_2, diagonalInches, displayDepth21_9, displayHeight21_9, displayWidth21_9, displayDepth21_9_2, displayHeight21_9_2, displayWidth21_9_2, diagonalInches21_9 };
    window.VRC.items.displayMetrics = displayMetrics;
})();
