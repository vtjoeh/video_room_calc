(function () {
    let ptzCameraRoles = [{ crossview: 'Cross-View' }, { extended_reach: 'Extended Speaker View' }, { presentertrack: 'PresenterTrack' }, { presentertrack2: 'Manual Camera' }]


    let roomVisionRoles = [...ptzCameraRoles, { crossviewPresenterTrack: 'Cross-View & PresenterTrack' }]

    /* camera keys: C; need zoom or distance fields. */
    let ptzCameraMounts = [{ stdMount: 'Standard' }, { flipped: 'Flipped' }, { flippedPole: 'Flipped & Ceiling Pole' }];

    /* used for ptz4kNarrowFov crossview and extended_reach */
    let ptz4kExtendedReach = { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 8, twoPersonDistance: 18 };

    let ptz4kPresenterTrack = { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 8, twoPersonDistance: 16 };

    window.VRC.items.registerItems('cameras', [
        {
            id: 'cameraP60',
            key: 'CA',
            name: "Precision 60 Camera*",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 268.1, depth: 162.5, height: 151.9 },
                placement: { defaultElevationMm: 1900 },
                equipment: { order: 40, section: 'cameraLegacy', legacyOnly: true },
                coverage: {
                    cameraShadeOffSet: 40,
                    displayOffSetY: 35,
                    wideHorizontalFOV: 83,
                    teleHorizontalFOV: 83,
                    onePersonZoom: 20,
                    twoPersonZoom: 20,
                },
                render: {
                    order: { group: 'videoEquipmentBack' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'cameraP60-top.png', menu: 'cameraP60-front.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'Legacy',
                objectType: 'videoDevice',
                scale: [ 0.25, 1.5, 1 ],
            },
        },
        {
            id: 'ptz4k',
            key: 'CB',
            name: "_PTZ 4K Camera*",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 158.4, depth: 200.2, height: 177.5 },
                placement: { defaultElevationMm: 1900 },
                equipment: false,
                coverage: {
                    cameraShadeOffSet: 50,
                    displayOffSetY: 60,
                    wideHorizontalFOV: 70,
                    teleHorizontalFOV: 70,
                    onePersonZoom: 2.4,
                    twoPersonZoom: 3,
                    extended_reach: ptz4kExtendedReach,
                    presentertrack: ptz4kPresenterTrack,
                    presentertrack2: ptz4kPresenterTrack,
                },
                options: {
                    mounts: ptzCameraMounts,
                    roles: ptzCameraRoles,
                    rolesDialog: 'How do you want to use the camera?',
                },
                render: {
                    order: { group: 'videoEquipmentFront' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'ptz4k-top.png', menu: 'ptz4k-front.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'ptz',
                objectType: 'camera',
                role: 'extended_reach',
                yOffset: 0.183,
            },
        },
        {
            id: 'quadCam',
            replacementGroup: "replacement2", replacementOrder: 3,
            key: 'CC',
            name: "Quad Camera",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 950, depth: 102.5, height: 120 },
                placement: { defaultElevationMm: 890 },
                equipment: { order: 30 },
                coverage: {
                    wideHorizontalFOV: 83,
                    teleHorizontalFOV: 50,
                    onePersonDistance: 5.96,
                    twoPersonDistance: 10.96,
                    teleFullWidth: true,
                    speakerDeg: 140,
                    speakerRadius: 6930,
                },
                options: { colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }] },
                render: {
                    order: { group: 'videoEquipmentBack' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'quadCam-top.png', menu: 'quadCam-front.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'quad',
                objectType: 'camera',
                role: 'crossview',
                yOffset: 0.076,
            },
        },
        {
            id: 'quadCamExt',
            key: 'CD',
            name: "_Quad Cam Extended (720p)",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 950, depth: 102.5, height: 120 },
                placement: { defaultElevationMm: 890 },
                equipment: false,
                coverage: {
                    wideHorizontalFOV: 83,
                    teleHorizontalFOV: 50,
                    onePersonZoom: 4,
                    twoPersonZoom: 4,
                    teleFullWidth: true,
                },
                options: { colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }] },
                render: {
                    order: { group: 'videoEquipmentBack' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'quadCamExt-top.png', menu: 'quadCamExt-front.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'quad',
                objectType: 'camera',
                role: 'crossview',
                yOffset: 0.076,
            },
        },
        {
            id: 'quadPtz4kExt',
            key: 'CE',
            name: "_Quad Cam + PTZ 4K Extended*",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 950, depth: 200.2, height: 177.5 },
                placement: { defaultElevationMm: 1900 },
                equipment: false,
                coverage: {
                    displayOffSetY: 60,
                    wideHorizontalFOV: 83,
                    teleHorizontalFOV: 50,
                    onePersonZoom: 2.64,
                    twoPersonZoom: 5,
                    teleFullWidth: true,
                },
                render: {
                    order: { group: 'videoEquipmentBack' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'quadPtz4kExt-top.png', menu: 'quadPtz4kExt-front.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'quad',
                objectType: 'camera',
                role: 'crossview',
                yOffset: 0.076,
            },
        },
        {
            id: 'ptzVision',
            key: 'CF',
            name: "_Room Vision PTZ",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 165, depth: 248, height: 193 },
                placement: { defaultElevationMm: 1900 },
                equipment: false,
                coverage: {
                    cameraShadeOffSet: 34,
                    wideHorizontalFOV: 80,
                    teleHorizontalFOV: 80,
                    onePersonDistance: 5,
                    twoPersonDistance: 10,
                    extended_reach: { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 13, twoPersonDistance: 26 },
                    presentertrack: { wideHorizontalFOV: 80, teleHorizontalFOV: 80, onePersonDistance: 10, twoPersonDistance: 22 },
                    presentertrack2: { wideHorizontalFOV: 80, teleHorizontalFOV: 80, onePersonDistance: 10, twoPersonDistance: 22 },
                },
                options: {
                    colors: [{ light: 'Arctic White' }, { dark: 'Carbon Black' }],
                    mounts: ptzCameraMounts,
                    roles: ptzCameraRoles,
                    rolesDialog: 'How do you want to use the camera?',
                },
                render: {
                    order: { group: 'videoEquipmentFront' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'ptzVision-top.png', menu: 'ptzVision-menu.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'vision',
                objectType: 'camera',
                role: 'extended_reach',
                yOffset: 0.121,
            },
        },
        {
            id: 'ptz4kMount',
            key: 'CG',
            name: "_PTZ 4K & Bracket",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 158.4, depth: 290, height: 177.5 },
                placement: { defaultElevationMm: 1900 },
                equipment: false,
                coverage: {
                    cameraShadeOffSet: 50,
                    displayOffSetY: 60,
                    wideHorizontalFOV: 70,
                    teleHorizontalFOV: 70,
                    onePersonZoom: 2.4,
                    twoPersonZoom: 3,
                    extended_reach: ptz4kExtendedReach,
                    presentertrack: ptz4kPresenterTrack,
                    presentertrack2: ptz4kPresenterTrack,
                },
                options: {
                    mounts: ptzCameraMounts,
                    roles: ptzCameraRoles,
                    rolesDialog: 'How do you want to use the camera?',
                },
                render: {
                    order: { group: 'videoEquipmentFront' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'ptz4kMount-top.png', menu: 'ptz4kMount-menu.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'ptz',
                objectType: 'camera',
                role: 'extended_reach',
                yOffset: 0.144,
            },
        },
        {
            id: 'ptzVision2',
            replacementGroup: "replacement2", replacementOrder: 1,
            key: 'CH',
            name: "Room Vision PTZ Camera & Bracket ",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 165, depth: 248, height: 193 },
                placement: { defaultElevationMm: 1900 },
                equipment: { order: 10 },
                coverage: {
                    cameraShadeOffSet: 34,
                    wideHorizontalFOV: 80,
                    teleHorizontalFOV: 80,
                    onePersonDistance: 5,
                    twoPersonDistance: 10,
                    extended_reach: { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 13, twoPersonDistance: 26 },
                    presentertrack: { wideHorizontalFOV: 80, teleHorizontalFOV: 80, onePersonDistance: 10, twoPersonDistance: 22 },
                    presentertrack2: { wideHorizontalFOV: 80, teleHorizontalFOV: 80, onePersonDistance: 10, twoPersonDistance: 22 },
                },
                options: {
                    colors: [{ light: 'Arctic White' }, { dark: 'Carbon Black' }],
                    mounts: ptzCameraMounts,
                    roles: roomVisionRoles,
                    rolesDialog: 'How do you want to use the camera?',
                },
                render: {
                    order: { group: 'videoEquipmentFront' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'ptzVision-top.png', menu: 'ptzVision-menu.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'vision',
                objectType: 'camera',
                role: 'extended_reach',
                yOffset: 0.121,
            },
        },
        {
            id: 'ptz4kMount2',
            replacementGroup: "replacement2", replacementOrder: 2,
            key: 'CI',
            name: "PTZ 4K Camera & Bracket",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 158.4, depth: 290, height: 177.5 },
                placement: { defaultElevationMm: 1900 },
                equipment: { order: 20 },
                coverage: {
                    cameraShadeOffSet: 50,
                    displayOffSetY: 60,
                    wideHorizontalFOV: 70,
                    teleHorizontalFOV: 70,
                    onePersonZoom: 2.4,
                    twoPersonZoom: 3,
                    extended_reach: ptz4kExtendedReach,
                    presentertrack: ptz4kPresenterTrack,
                    presentertrack2: ptz4kPresenterTrack,
                },
                options: {
                    mounts: ptzCameraMounts,
                    roles: ptzCameraRoles,
                    rolesDialog: 'How do you want to use the camera?',
                },
                render: {
                    order: { group: 'videoEquipmentFront' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'ptz4kMount-top.png', menu: 'ptz4kMount-menu.png' },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'native',
                model: 'ptz',
                objectType: 'camera',
                role: 'extended_reach',
                yOffset: 0.144,
            },
        },
        {
            id: 'unknownCamera',
            key: 'CJ',
            name: "Unkown Camera**",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 350, depth: 350 },
                equipment: false,
                render: {
                    order: { group: 'videoEquipmentBack' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'unknownCamera-top.png', menu: 'unknownCamera-menu.png' },
                        opacity: 0.6,
                    },
                },
            },
            workspaceDesigner: { kind: 'native', objectType: 'camera' },
        },
    ]);

    window.VRC.items.registerItems('microphones', [
        {
            id: "webcam4k",
            replacementGroup: "replacement19", replacementOrder: 1,
            key: "MN",
            name: "Desk Camera 4K (webcam)",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 92, depth: 67, height: 73 },
                placement: { defaultElevationMm: 1180 },
                equipment: { order: 30, section: 'ciscoDesktop' },
                render: {
                    order: { group: 'upperEquipment' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'webcam-top.png', menu: 'webcam4k-menu.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', model: '4k', objectType: 'webcam' },
        },
        {
            id: "webcam1080p",
            replacementGroup: "replacement19", replacementOrder: 2,
            key: "MY",
            name: "Desk Camera 1080p (webcam)",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 92, depth: 67, height: 73 },
                placement: { defaultElevationMm: 1180 },
                equipment: false,
                render: {
                    order: { group: 'upperEquipment' },
                    properties: {
                        renderer: 'image',
                        images: { top: 'webcam-top.png', menu: 'webcam4k-menu.png' },
                    },
                },
            },
            workspaceDesigner: { kind: 'native', model: '1080p', objectType: 'webcam' },
        },
        {
            id: "genericSecurityCamera",
            key: "NA",
            name: "Security Camera (generic)",
            type: 'camera',
            videoRoomCalculator: {
                geometry: { unit: 'mm', anchor: 'center', width: 120, depth: 120, height: 6 },
                placement: { defaultElevationMm: 2400, defaultLayerId: "1" },
                equipment: false,
                render: {
                    order: { group: 'upperEquipment' },
                    properties: {
                        renderer: 'image',
                        images: {
                            top: 'genericSecurityCamera-top.png',
                            menu: 'genericSecurityCamera-menu.png',
                        },
                    },
                },
            },
            workspaceDesigner: {
                kind: 'assembled',
                composition: {
                    unit: 'm',
                    origin: 'parentTopLeft',
                    components: [
                        {
                            deviceId: 'cylinder',
                            offset: { x: 0, y: 0, elevation: 0.05 },
                            dimensions: { width: 0.12, depth: 0.12, height: 0.05 },
                            tiltDegrees: 0,
                            slantDegrees: 0,
                        },
                        {
                            deviceId: 'sphere',
                            offset: { x: 0.01, y: 0.01, elevation: 0 },
                            dimensions: { width: 0.1, depth: 0.1, height: 0.1 },
                            tiltDegrees: 0,
                            slantDegrees: 0,
                            settings: { data_fill: '#595959' },
                        },
                    ],
                },
            },
        },
    ]);
})();
