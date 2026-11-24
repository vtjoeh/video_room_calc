(function () {
    let videoDevices = [




        {
            name: "Room Bar", id: 'roomBar', key: 'AB', wideHorizontalFOV: 120, teleHorizontalFOV: 120,
            onePersonZoom: 2.94, twoPersonDistance: 4.456, topImage: 'roomBar-top.png',
            frontImage: 'roomBar-front.png', width: 534, depth: 64.4, height: 82, micRadius: 2951, micDeg: 140,
            speakerRadius: 4365, speakerDeg: 160, cameraShadeOffSet: 20, defaultVert: 930,
            colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
        },

        {
            name: "Room Bar Pro", id: 'roomBarPro', key: 'AC', wideHorizontalFOV: 110, teleHorizontalFOV: 44,
            onePersonDistance: 5.45, twoPersonDistance: 8, topImage: 'roomBarPro-top.png',
            frontImage: 'roomBarPro-front.png', width: 960, depth: 90, height: 120, micRadius: 4000, micDeg: 100,
            speakerRadius: 5265, speakerDeg: 140, defaultVert: 900,
            colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
        },

        {
            name: 'Room Kit EQX: Wall Mount**', id: 'roomKitEqx', key: 'AD', codecParent: "roomKitEqQuadCam",
            cameraParent: "quadCam", topImage: 'roomKitEqx-top.png', frontImage: 'roomKitEqx-front.png', width: 3362,
            depth: 152, height: 1230, diagonalInches: 75, defaultVert: 681, colors: null, speakerRadius: 6147,
            speakerDeg: 140,
        },

        { name: "Room Kit EQ: Quad Camera", key: 'AE', id: 'roomKitEqQuadCam', cameraParent: 'quadCam', topImage: 'quadCam-top.png', frontImage: 'quadCam-front.png' },

        { name: "_Kit EQ: Quad Cam Extended (720p)", key: 'AF', id: 'roomKitEqQuadCamExt', cameraParent: 'quadCamExt' },

        { name: "_Room Kit EQ: PTZ 4K Camera", key: 'AG', id: 'roomKitEqPtz4k', cameraParent: 'ptz4k' },

        {
            name: "_Room Kit EQ: Quad Cam + PTZ 4K Extended", key: 'AH', id: 'roomKitEqQuadPtz4k',
            cameraParent: 'quadPtz4kExt', topImage: 'roomKitEqQuadPtz4k-top.png',
            frontImage: 'roomKitEqQuadPtz4k-front.png', defaultVert: 1900,
        },

        { name: "Room Kit Pro (G1): Quad Camera", id: 'roomKitProQuadCam', key: 'AI', cameraParent: "quadCam", frontImage: 'roomKitEqQuadCam-menu.png' },

        {
            name: "Board Pro 55*", id: 'boardPro55', key: 'AJ', codecParent: "boardPro75",
            topImage: 'boardPro55-top.png', frontImage: 'boardPro55-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, defaultVert: 974,
        },

        {
            name: "Board Pro 75*", id: 'boardPro75', key: 'AK', wideHorizontalFOV: 120, teleHorizontalFOV: 85,
            onePersonZoom: 2.39, twoPersonZoom: 3.82, topImage: 'boardPro75-top.png',
            frontImage: 'boardPro75-front.png', width: 1719, depth: 95, height: 1102, diagonalInches: 75,
            defaultVert: 760,
        },

        {
            name: "Board Pro 55 G2: Wall Mount**", id: 'brdPro55G2', key: 'AL', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2-top.png', frontImage: 'brdPro55G2-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, micRadius: 4000, micDeg: 100, defaultVert: 970,
        },

        {
            name: "Board Pro 75 G2: Wall Mount**", id: 'brdPro75G2', key: 'AM', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2-top.png', frontImage: 'brdPro75G2-front.png', width: 1719, depth: 95, height: 1102,
            diagonalInches: 75, micRadius: 4000, micDeg: 100, defaultVert: 760,
        },

        {
            name: "Desk [RoomOS]", id: 'webexDesk', key: 'AN', wideHorizontalFOV: 64, teleHorizontalFOV: 64,
            onePersonZoom: 1, twoPersonZoom: 1, topImage: 'webexDesk-top.png', frontImage: 'webexDesk-front.png',
            width: 565, depth: 160, height: 474, diagonalInches: 24, speakerRadius: 2475, speakerDeg: 140,
            innerSpeakerRadius: 0, defaultVert: 710, micRadius: 1049, micDeg: 140,
        },

        {
            name: "Desk Pro (G1)", id: 'webexDeskPro', key: 'AO', wideHorizontalFOV: 71, teleHorizontalFOV: 71,
            onePersonDistance: 1.45, twoPersonDistance: 2.45, topImage: 'webexDeskPro-top.png',
            frontImage: 'webexDeskPro-front.png', width: 627.7, depth: 169.9, height: 497.8, diagonalInches: 27,
            speakerRadius: 3195, speakerDeg: 140, innerSpeakerRadius: 0, cameraShadeOffSet: 40, defaultVert: 710,
            micRadius: 1049, micDeg: 140,
        },

        {
            name: "Desk Mini [RoomOS]", id: 'webexDeskMini', key: 'AP', wideHorizontalFOV: 64, teleHorizontalFOV: 64,
            onePersonZoom: 1, twoPersonZoom: 1, topImage: 'webexDeskMini-top.png',
            frontImage: 'webexDeskMini-front.png', width: 371, depth: 135, height: 162.5, diagonalInches: 15,
            speakerRadius: 2475, speakerDeg: 140, innerSpeakerRadius: 0, cameraShadeOffSet: 30, defaultVert: 710,
            micRadius: 1049, micDeg: 140,
        },

        {
            name: "Room 55*", id: 'room55', key: 'AQ', wideHorizontalFOV: 83, teleHorizontalFOV: 83,
            onePersonZoom: 2.72, twoPersonZoom: 3.99, topImage: 'room55-top.png', frontImage: 'room55-front.png',
            width: 1245, depth: 775, height: 1593, diagonalInches: 55, displayOffSetY: 370,
        },

        {
            name: "Room Kit Mini*", id: 'rmKitMini', key: 'AR', wideHorizontalFOV: 112, teleHorizontalFOV: 112,
            onePersonZoom: 2.04, twoPersonZoom: 3.41, topImage: 'rmKitMini-top.png', frontImage: 'rmKitMini-front.png',
            width: 500, depth: 77, height: 80, defaultVert: 710,
        },

        {
            name: "Room Kit*", id: 'roomKit', key: 'AS', wideHorizontalFOV: 83, teleHorizontalFOV: 83,
            onePersonZoom: 2.72, twoPersonZoom: 3.99, topImage: 'roomKit-top.png', frontImage: 'roomKit-front.png',
            width: 700, depth: 88, height: 106, defaultVert: 1200,
        },

        { name: "_Virtual Lens Bar Pro", id: 'rmBarProVirtualLens', key: 'AT', codecParent: 'roomBarPro', wideHorizontalFOV: 112, teleHorizontalFOV: 70, onePersonZoom: 4.335, twoPersonZoom: 3.5, defaultVert: 1200 },

        {
            name: 'Room Kit EQX: Floor Stand**', id: 'roomKitEqxFS', key: 'AU', codecParent: "roomKitEqQuadCam",
            cameraParent: "quadCam", topImage: 'roomKitEqxFS-top.png', frontImage: 'roomKitEqxFS-front.png',
            width: 3362, depth: 924, height: 1910, diagonalInches: 75, displayOffSetY: 450, defaultVert: 0,
            colors: null, speakerRadius: 6300, speakerDeg: 140,
        },

        {
            name: "Board Pro 55 G2: Floor Stand**", id: 'brdPro55G2FS', key: 'AV', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2FS-top.png', frontImage: 'brdPro55G2FS-front.png', width: 1278, depth: 944,
            height: 1778, diagonalInches: 55, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
        },

        {
            name: "Board Pro 75 G2: Floor Stand**", id: 'brdPro75G2FS', key: 'AW', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2FS-top.png', frontImage: 'brdPro75G2FS-front.png', width: 1719, depth: 926,
            height: 1866, diagonalInches: 75, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
        },

        {
            name: 'Room Kit EQX: Wall Stand**', id: 'roomKitEqxWS', key: 'AX', codecParent: "roomKitEqQuadCam",
            cameraParent: "quadCam", topImage: 'roomKitEqx-top.png', frontImage: 'roomKitEqx-front.png', width: 3362,
            depth: 152, height: 1892, diagonalInches: 75, defaultVert: 0, colors: null, speakerRadius: 6300,
            speakerDeg: 140,
        },

        {
            name: "Board Pro 75 G2: Wheel Stand**", id: 'brdPro75G2Wheel', key: 'AY', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2Wheel-top.png', frontImage: 'brdPro75G2FS-front.png', width: 1719, depth: 950,
            height: 1905, diagonalInches: 75, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
        },

        {
            name: "Board Pro 55 G2: Wheel Stand**", id: 'brdPro55G2Wheel', key: 'AZ', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2FS-top.png', frontImage: 'brdPro55G2FS-front.png', width: 1278, depth: 944,
            height: 1778, diagonalInches: 55, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
        },

        {
            name: "Board Pro 55 G2: Wall Stand**", id: 'brdPro55G2WS', key: 'BA', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2-top.png', frontImage: 'brdPro55G2-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, micRadius: 4000, micDeg: 100, defaultVert: 0,
        },

        {
            name: "Board Pro 75 G2: Wall Stand**", id: 'brdPro75G2WS', key: 'BB', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2-top.png', frontImage: 'brdPro75G2-front.png', width: 1719, depth: 95, height: 1102,
            diagonalInches: 75, micRadius: 4000, micDeg: 100, defaultVert: 0,
        },

        {
            name: "Room Bar BYOD", id: 'roomBarByod', key: 'BC', wideHorizontalFOV: 120, teleHorizontalFOV: 120,
            onePersonZoom: 2.94, twoPersonDistance: 4.456, topImage: 'roomBar-top.png',
            frontImage: 'roomBar-front.png', width: 534, depth: 64.4, height: 82, micRadius: 2951, micDeg: 140,
            speakerRadius: 4050, speakerDeg: 160, cameraShadeOffSet: 20, defaultVert: 930,
            colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
        },

        { name: "Unkown Video Device**", id: 'unknownVideoDevice', key: 'BD', topImage: 'unknownCamera-top.png', frontImage: 'unknownCamera-menu.png', width: 350, depth: 350, opacity: 0.6, },

        {
            name: "Desk Pro G2", id: 'webexDeskProG2', key: 'BE', wideHorizontalFOV: 105, teleHorizontalFOV: 71,
            onePersonDistance: 1.6, twoPersonDistance: 3.9, topImage: 'webexDeskPro-top.png',
            frontImage: 'webexDeskProG2-menu2.png', width: 627.7, depth: 169.9, height: 497.8, diagonalInches: 27,
            speakerRadius: 3195, speakerDeg: 140, innerSpeakerRadius: 0, cameraShadeOffSet: 40, defaultVert: 710,
            micRadius: 2150, micDeg: 140, mounts: [{ desk: 'Desk' }, { wall: 'Wall' }], newItem: true,
        },

        { name: "Room Kit Pro G2: Quad Camera", key: 'BF', id: 'roomKitProG2QuadCam', cameraParent: 'quadCam', topImage: 'quadCam-top.png', frontImage: 'roomKitProG2QuadCam-menu.png', newItem: true },

        {
            name: "Board Pro 55 G3: Wall Mount**", id: 'brdPro55G3', key: 'BG', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2-top.png', frontImage: 'brdPro55G2-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, micRadius: 4000, micDeg: 100, defaultVert: 970,
        },

        {
            name: "Board Pro 75 G3: Wall Mount**", id: 'brdPro75G3', key: 'BH', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2-top.png', frontImage: 'brdPro75G2-front.png', width: 1719, depth: 95, height: 1102,
            diagonalInches: 75, micRadius: 4000, micDeg: 100, defaultVert: 760,
        },

        {
            name: "Board Pro 75 G3: Wheel Stand**", id: 'brdPro75G3Wheel', key: 'BI', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2Wheel-top.png', frontImage: 'brdPro75G2FS-front.png', width: 1719, depth: 950,
            height: 1905, diagonalInches: 75, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
        },

        {
            name: "Board Pro 55 G3: Wheel Stand**", id: 'brdPro55G3Wheel', key: 'BJ', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2FS-top.png', frontImage: 'brdPro55G2FS-front.png', width: 1278, depth: 944,
            height: 1778, diagonalInches: 55, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
        },

        {
            name: "Board Pro 55 G3: Wall Stand**", id: 'brdPro55G3WS', key: 'BK', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2-top.png', frontImage: 'brdPro55G2-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, micRadius: 4000, micDeg: 100, defaultVert: 0,
        },

        {
            name: "Board Pro 75 G3: Wall Stand**", id: 'brdPro75G3WS', key: 'BL', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2-top.png', frontImage: 'brdPro75G2-front.png', width: 1719, depth: 95, height: 1102,
            diagonalInches: 75, micRadius: 4000, micDeg: 100, defaultVert: 0,
        },

        {
            name: "Board Pro 55 G3: Floor Stand**", id: 'brdPro55G3FS', key: 'BM', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2FS-top.png', frontImage: 'brdPro55G2FS-front.png', width: 1278, depth: 944,
            height: 1778, diagonalInches: 55, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
        },

        {
            name: "Board Pro 75 G3: Floor Stand**", id: 'brdPro75G3FS', key: 'BN', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2FS-top.png', frontImage: 'brdPro75G2FS-front.png', width: 1719, depth: 926,
            height: 1866, diagonalInches: 75, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
        },



    ]



    let ptzCameraRoles = [{ crossview: 'Cross-View' }, { extended_reach: 'Extended Speaker View' }, { presentertrack: 'PresenterTrack' }, { presentertrack2: 'Manual Camera' }]


    let roomVisionRoles = [...ptzCameraRoles, { crossviewPresenterTrack: 'Cross-View & PresenterTrack' }]

    /* camera keys: C; need zoom or distance fields. */
    let ptzCameraMounts = [{ stdMount: 'Standard' }, { flipped: 'Flipped' }, { flippedPole: 'Flipped & Ceiling Pole' }];

    /* used for ptz4kNarrowFov crossview and extended_reach */
    let ptz4kExtendedReach = { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 8, twoPersonDistance: 18 };

    let ptz4kPresenterTrack = { wideHorizontalFOV: 33, teleHorizontalFOV: 33, onePersonDistance: 8, twoPersonDistance: 16 };

    let cameras = [
        {
            name: "Precision 60 Camera*", id: 'cameraP60', key: 'CA', wideHorizontalFOV: 83, teleHorizontalFOV: 83,
            onePersonZoom: 20, twoPersonZoom: 20, topImage: 'cameraP60-top.png', frontImage: 'cameraP60-front.png',
            width: 268.1, depth: 162.5, height: 151.9, cameraShadeOffSet: 40, displayOffSetY: 35, defaultVert: 1900,
        },

        {
            name: "_PTZ 4K Camera*", id: 'ptz4k', key: 'CB', wideHorizontalFOV: 70, teleHorizontalFOV: 70,
            onePersonZoom: 2.4, twoPersonZoom: 3, topImage: 'ptz4k-top.png', frontImage: 'ptz4k-front.png',
            width: 158.4, depth: 200.2, height: 177.5, cameraShadeOffSet: 50, displayOffSetY: 60, defaultVert: 1900,
            mounts: ptzCameraMounts, roles: ptzCameraRoles, extended_reach: ptz4kExtendedReach,
            presentertrack: ptz4kPresenterTrack, presentertrack2: ptz4kPresenterTrack,
            rolesDialog: 'How do you want to use the camera?',
        },

        {
            name: "Quad Camera", id: 'quadCam', key: 'CC', wideHorizontalFOV: 83, teleHorizontalFOV: 50,
            onePersonDistance: 5.96, twoPersonDistance: 10.96, teleFullWidth: true, topImage: 'quadCam-top.png',
            frontImage: 'quadCam-front.png', width: 950, depth: 102.5, height: 120, defaultVert: 890,
            colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }], speakerRadius: 6930, speakerDeg: 140,
        },

        {
            name: "_Quad Cam Extended (720p)", id: 'quadCamExt', key: 'CD', wideHorizontalFOV: 83,
            teleHorizontalFOV: 50, onePersonZoom: 4, twoPersonZoom: 4, teleFullWidth: true,
            topImage: 'quadCamExt-top.png', frontImage: 'quadCamExt-front.png', width: 950, depth: 102.5, height: 120,
            defaultVert: 890, colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
        },

        {
            name: "_Quad Cam + PTZ 4K Extended*", id: 'quadPtz4kExt', key: 'CE', wideHorizontalFOV: 83,
            teleHorizontalFOV: 50, onePersonZoom: 2.64, twoPersonZoom: 5, teleFullWidth: true,
            topImage: 'quadPtz4kExt-top.png', frontImage: 'quadPtz4kExt-front.png', width: 950, depth: 200.2,
            height: 177.5, displayOffSetY: 60, defaultVert: 1900,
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
        },

        {
            name: "_PTZ 4K & Bracket", id: 'ptz4kMount', key: 'CG', wideHorizontalFOV: 70, teleHorizontalFOV: 70,
            onePersonZoom: 2.4, twoPersonZoom: 3, topImage: 'ptz4kMount-top.png', frontImage: 'ptz4kMount-menu.png',
            width: 158.4, depth: 290, height: 177.5, cameraShadeOffSet: 50, displayOffSetY: 60, defaultVert: 1900,
            mounts: ptzCameraMounts, roles: ptzCameraRoles, extended_reach: ptz4kExtendedReach,
            presentertrack: ptz4kPresenterTrack, presentertrack2: ptz4kPresenterTrack,
            rolesDialog: 'How do you want to use the camera?',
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
        },

        {
            name: "PTZ 4K Camera & Bracket", id: 'ptz4kMount2', key: 'CI', wideHorizontalFOV: 70,
            teleHorizontalFOV: 70, onePersonZoom: 2.4, twoPersonZoom: 3, topImage: 'ptz4kMount-top.png',
            frontImage: 'ptz4kMount-menu.png', width: 158.4, depth: 290, height: 177.5, cameraShadeOffSet: 50,
            displayOffSetY: 60, defaultVert: 1900, mounts: ptzCameraMounts, roles: ptzCameraRoles,
            extended_reach: ptz4kExtendedReach, presentertrack: ptz4kPresenterTrack,
            presentertrack2: ptz4kPresenterTrack, rolesDialog: 'How do you want to use the camera?',
        },

        { name: "Unkown Camera**", id: 'unknownCamera', key: 'CJ', topImage: 'unknownCamera-top.png', frontImage: 'unknownCamera-menu.png', width: 350, depth: 350, opacity: 0.6, },

    ]/* Room Bar Pro */
    const roomBarPro = videoDevices.find(device => device.id === 'roomBarPro');
    if (roomBarPro) roomBarPro.multiLensReach = [
        { rotation: roomBarPro.teleHorizontalFOV / 2 + 90, teleAngle: 13, onePersonDistance: 2.5, twoPersonDistance: 6.85 },
        { rotation: (180 - roomBarPro.wideHorizontalFOV) / 2 + ((roomBarPro.wideHorizontalFOV - roomBarPro.teleHorizontalFOV) / 2) - 13, teleAngle: 13, onePersonDistance: 2.5, twoPersonDistance: 6.85 },
        { rotation: roomBarPro.teleHorizontalFOV / 2 + 90 + 13, teleAngle: 20, onePersonDistance: 1.4, twoPersonDistance: 4 },
        { rotation: (180 - roomBarPro.wideHorizontalFOV) / 2, teleAngle: 20, onePersonDistance: 1.4, twoPersonDistance: 4 },
    ]

    /* Desk Pro G2 */
    const deskProG2 = videoDevices.find(device => device.id === 'webexDeskProG2');
    if (deskProG2) deskProG2.multiLensReach = [
        { rotation: deskProG2.teleHorizontalFOV / 2 + 90, teleAngle: 17, onePersonDistance: 1.3, twoPersonDistance: 2.7 },
        { rotation: 37.5, teleAngle: 17, onePersonDistance: 1.3, twoPersonDistance: 2.75 },
    ];

    Object.assign(window.VRC.items, { videoDevices, cameras });
})();
