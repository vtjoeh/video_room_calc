(function () {
    let ptzCameraRoles = [{ crossview: 'Cross-View' }, { extended_reach: 'Extended Speaker View' }, { presentertrack: 'PresenterTrack' }, { presentertrack2: 'Manual Camera' }]


    let roomVisionRoles = [...ptzCameraRoles, { crossviewPresenterTrack: 'Cross-View & PresenterTrack' }]

    /* camera keys: C; need zoom or distance fields. */
    let ptzCameraMounts = [{ stdMount: 'Standard' }, { flipped: 'Flipped' }, { flippedPole: 'Flipped & Ceiling Pole' }];

    /* used for ptz4kNarrowFov crossview and extended_reach */
    let ptz4kExtendedReach = { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 8, twoPersonDistance: 18 };

    let ptz4kPresenterTrack = { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 8, twoPersonDistance: 16 };

    window.VRC.items.registerType('camera', 'cameras', [
        {
            name: "Precision 60 Camera*", id: 'cameraP60', key: 'CA', wideHorizontalFOV: 83, teleHorizontalFOV: 83,
            onePersonZoom: 20, twoPersonZoom: 20, topImage: 'cameraP60-top.png', frontImage: 'cameraP60-front.png',
            width: 268.1, depth: 162.5, height: 151.9, cameraShadeOffSet: 40, displayOffSetY: 35, defaultVert: 1900,
            equipment: { order: 40, section: 'cameraLegacy', legacyOnly: true },
        },
        {
            name: "_PTZ 4K Camera*", id: 'ptz4k', key: 'CB', wideHorizontalFOV: 70, teleHorizontalFOV: 70,
            onePersonZoom: 2.4, twoPersonZoom: 3, topImage: 'ptz4k-top.png', frontImage: 'ptz4k-front.png',
            width: 158.4, depth: 200.2, height: 177.5, cameraShadeOffSet: 50, displayOffSetY: 60, defaultVert: 1900,
            mounts: ptzCameraMounts, roles: ptzCameraRoles, extended_reach: ptz4kExtendedReach,
            presentertrack: ptz4kPresenterTrack, presentertrack2: ptz4kPresenterTrack,
            rolesDialog: 'How do you want to use the camera?',
            equipment: false,
        },
        {
            name: "Quad Camera", id: 'quadCam', key: 'CC', wideHorizontalFOV: 83, teleHorizontalFOV: 50,
            onePersonDistance: 5.96, twoPersonDistance: 10.96, teleFullWidth: true, topImage: 'quadCam-top.png',
            frontImage: 'quadCam-front.png', width: 950, depth: 102.5, height: 120, defaultVert: 890,
            colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }], speakerRadius: 6930, speakerDeg: 140,
            equipment: { order: 30 },
        },
        {
            name: "_Quad Cam Extended (720p)", id: 'quadCamExt', key: 'CD', wideHorizontalFOV: 83,
            teleHorizontalFOV: 50, onePersonZoom: 4, twoPersonZoom: 4, teleFullWidth: true,
            topImage: 'quadCamExt-top.png', frontImage: 'quadCamExt-front.png', width: 950, depth: 102.5, height: 120,
            defaultVert: 890, colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
            equipment: false,
        },
        {
            name: "_Quad Cam + PTZ 4K Extended*", id: 'quadPtz4kExt', key: 'CE', wideHorizontalFOV: 83,
            teleHorizontalFOV: 50, onePersonZoom: 2.64, twoPersonZoom: 5, teleFullWidth: true,
            topImage: 'quadPtz4kExt-top.png', frontImage: 'quadPtz4kExt-front.png', width: 950, depth: 200.2,
            height: 177.5, displayOffSetY: 60, defaultVert: 1900,
            equipment: false,
        },
        {
            name: "_Room Vision PTZ", id: 'ptzVision', key: 'CF', wideHorizontalFOV: 80, teleHorizontalFOV: 80,
            onePersonDistance: 5, twoPersonDistance: 10, topImage: 'ptzVision-top.png',
            frontImage: 'ptzVision-menu.png', width: 165, depth: 248, height: 193, cameraShadeOffSet: 34,
            defaultVert: 1900, mounts: ptzCameraMounts, roles: ptzCameraRoles,
            colors: [{ light: 'Arctic White' }, { dark: 'Carbon Black' }],
            extended_reach: { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 13, twoPersonDistance: 26 },
            presentertrack: { wideHorizontalFOV: 80, teleHorizontalFOV: 80, onePersonDistance: 10, twoPersonDistance: 22 },
            presentertrack2: { wideHorizontalFOV: 80, teleHorizontalFOV: 80, onePersonDistance: 10, twoPersonDistance: 22 },
            rolesDialog: 'How do you want to use the camera?',
            equipment: false,
        },
        {
            name: "_PTZ 4K & Bracket", id: 'ptz4kMount', key: 'CG', wideHorizontalFOV: 70, teleHorizontalFOV: 70,
            onePersonZoom: 2.4, twoPersonZoom: 3, topImage: 'ptz4kMount-top.png', frontImage: 'ptz4kMount-menu.png',
            width: 158.4, depth: 290, height: 177.5, cameraShadeOffSet: 50, displayOffSetY: 60, defaultVert: 1900,
            mounts: ptzCameraMounts, roles: ptzCameraRoles, extended_reach: ptz4kExtendedReach,
            presentertrack: ptz4kPresenterTrack, presentertrack2: ptz4kPresenterTrack,
            rolesDialog: 'How do you want to use the camera?',
            equipment: false,
        },
        {
            name: "Room Vision PTZ Camera & Bracket ", id: 'ptzVision2', key: 'CH', wideHorizontalFOV: 80,
            teleHorizontalFOV: 80, onePersonDistance: 5, twoPersonDistance: 10, topImage: 'ptzVision-top.png',
            frontImage: 'ptzVision-menu.png', width: 165, depth: 248, height: 193, cameraShadeOffSet: 34,
            defaultVert: 1900, mounts: ptzCameraMounts, roles: roomVisionRoles,
            colors: [{ light: 'Arctic White' }, { dark: 'Carbon Black' }],
            extended_reach: { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 13, twoPersonDistance: 26 },
            presentertrack: { wideHorizontalFOV: 80, teleHorizontalFOV: 80, onePersonDistance: 10, twoPersonDistance: 22 },
            presentertrack2: { wideHorizontalFOV: 80, teleHorizontalFOV: 80, onePersonDistance: 10, twoPersonDistance: 22 },
            rolesDialog: 'How do you want to use the camera?',
            equipment: { order: 10 },
        },
        {
            name: "PTZ 4K Camera & Bracket", id: 'ptz4kMount2', key: 'CI', wideHorizontalFOV: 70,
            teleHorizontalFOV: 70, onePersonZoom: 2.4, twoPersonZoom: 3, topImage: 'ptz4kMount-top.png',
            frontImage: 'ptz4kMount-menu.png', width: 158.4, depth: 290, height: 177.5, cameraShadeOffSet: 50,
            displayOffSetY: 60, defaultVert: 1900, mounts: ptzCameraMounts, roles: ptzCameraRoles,
            extended_reach: ptz4kExtendedReach, presentertrack: ptz4kPresenterTrack,
            presentertrack2: ptz4kPresenterTrack, rolesDialog: 'How do you want to use the camera?',
            equipment: { order: 20 },
        },
        { name: "Unkown Camera**", id: 'unknownCamera', key: 'CJ', topImage: 'unknownCamera-top.png', frontImage: 'unknownCamera-menu.png', width: 350, depth: 350, opacity: 0.6,
            equipment: false,
        },
    ]);

    window.VRC.items.registerType('camera', 'microphones', [
        {
            name: "Desk Camera 4K (webcam)",
            id: "webcam4k",
            key: "MN",
            topImage: 'webcam-top.png',
            frontImage: 'webcam4k-menu.png',
            width: 92,
            depth: 67,
            height: 73,
            defaultVert: 1180,
            equipment: { order: 30, section: 'ciscoDesktop' },
        },
        {
            name: "Desk Camera 1080p (webcam)",
            id: "webcam1080p",
            key: "MY",
            topImage: 'webcam-top.png',
            frontImage: 'webcam4k-menu.png',
            width: 92,
            depth: 67,
            height: 73,
            defaultVert: 1180,
            equipment: false,
        },
        {
            name: "Security Camera (generic)",
            id: "genericSecurityCamera",
            key: "NA",
            topImage: 'genericSecurityCamera-top.png',
            frontImage: 'genericSecurityCamera-menu.png',
            width: 120,
            depth: 120,
            height: 6,
            defaultVert: 2400,
            defaultLayerId: "1",
            equipment: false,
        },
    ]);
})();
