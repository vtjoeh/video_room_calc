(function () {
    const systems: CatalogDefinition[] = [
        {
            name: "Room Bar", id: 'roomBar', key: 'AB', wideHorizontalFOV: 120, teleHorizontalFOV: 120,
            onePersonZoom: 2.94, twoPersonDistance: 4.456, topImage: 'roomBar-top.png',
            frontImage: 'roomBar-front.png', width: 534, depth: 64.4, height: 82, micRadius: 2951, micDeg: 140,
            speakerRadius: 4365, speakerDeg: 160, cameraShadeOffSet: 20, defaultVert: 930,
            colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
            equipment: { order: 30 },
        },
        {
            name: "Room Bar Pro", id: 'roomBarPro', key: 'AC', wideHorizontalFOV: 110, teleHorizontalFOV: 44,
            onePersonDistance: 5.45, twoPersonDistance: 8, topImage: 'roomBarPro-top.png',
            frontImage: 'roomBarPro-front.png', width: 960, depth: 90, height: 120, micRadius: 4000, micDeg: 100,
            speakerRadius: 5265, speakerDeg: 140, defaultVert: 900,
            colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
            equipment: { order: 20 },
        },
        {
            name: 'Room Kit EQX: Wall Mount**', id: 'roomKitEqx', key: 'AD', codecParent: "roomKitEqQuadCam",
            cameraParent: "quadCam", topImage: 'roomKitEqx-top.png', frontImage: 'roomKitEqx-front.png', width: 3362,
            depth: 152, height: 1230, diagonalInches: 75, defaultVert: 681, colors: null, speakerRadius: 6147,
            speakerDeg: 140,
            equipment: false,
        },
        { name: "Room Kit EQ: Quad Camera", key: 'AE', id: 'roomKitEqQuadCam', cameraParent: 'quadCam', topImage: 'quadCam-top.png', frontImage: 'quadCam-front.png',
            equipment: { order: 10 },
        },
        { name: "_Kit EQ: Quad Cam Extended (720p)", key: 'AF', id: 'roomKitEqQuadCamExt', cameraParent: 'quadCamExt', equipment: false, },
        { name: "_Room Kit EQ: PTZ 4K Camera", key: 'AG', id: 'roomKitEqPtz4k', cameraParent: 'ptz4k', equipment: false, },
        {
            name: "_Room Kit EQ: Quad Cam + PTZ 4K Extended", key: 'AH', id: 'roomKitEqQuadPtz4k',
            cameraParent: 'quadPtz4kExt', topImage: 'roomKitEqQuadPtz4k-top.png',
            frontImage: 'roomKitEqQuadPtz4k-front.png', defaultVert: 1900,
            equipment: false,
        },
        { name: "Room Kit Pro (G1): Quad Camera", id: 'roomKitProQuadCam', key: 'AI', cameraParent: "quadCam", frontImage: 'roomKitEqQuadCam-menu.png',
            equipment: false,
        },
        {
            name: "Board Pro 55*", id: 'boardPro55', key: 'AJ', codecParent: "boardPro75",
            topImage: 'boardPro55-top.png', frontImage: 'boardPro55-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, defaultVert: 974,
            equipment: { order: 50, section: 'cameraLegacy', legacyOnly: true },
        },
        {
            name: "Board Pro 75*", id: 'boardPro75', key: 'AK', wideHorizontalFOV: 120, teleHorizontalFOV: 85,
            onePersonZoom: 2.39, twoPersonZoom: 3.82, topImage: 'boardPro75-top.png',
            frontImage: 'boardPro75-front.png', width: 1719, depth: 95, height: 1102, diagonalInches: 75,
            defaultVert: 760,
            equipment: { order: 60, section: 'cameraLegacy', legacyOnly: true },
        },
        {
            name: "Board Pro 55 G2: Wall Mount**", id: 'brdPro55G2', key: 'AL', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2-top.png', frontImage: 'brdPro55G2-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, micRadius: 4000, micDeg: 100, defaultVert: 970,
            equipment: false,
        },
        {
            name: "Board Pro 75 G2: Wall Mount**", id: 'brdPro75G2', key: 'AM', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2-top.png', frontImage: 'brdPro75G2-front.png', width: 1719, depth: 95, height: 1102,
            diagonalInches: 75, micRadius: 4000, micDeg: 100, defaultVert: 760,
            equipment: false,
        },
        {
            name: "Desk [RoomOS]", id: 'webexDesk', key: 'AN', wideHorizontalFOV: 64, teleHorizontalFOV: 64,
            onePersonZoom: 1, twoPersonZoom: 1, topImage: 'webexDesk-top.png', frontImage: 'webexDesk-front.png',
            width: 565, depth: 160, height: 474, diagonalInches: 24, speakerRadius: 2475, speakerDeg: 140,
            innerSpeakerRadius: 0, defaultVert: 710, micRadius: 1049, micDeg: 140,
            equipment: { order: 20, section: 'personalDevices' },
        },
        {
            name: "Desk Pro (G1)", id: 'webexDeskPro', key: 'AO', wideHorizontalFOV: 71, teleHorizontalFOV: 71,
            onePersonDistance: 1.45, twoPersonDistance: 2.45, topImage: 'webexDeskPro-top.png',
            frontImage: 'webexDeskPro-front.png', width: 627.7, depth: 169.9, height: 497.8, diagonalInches: 27,
            speakerRadius: 3195, speakerDeg: 140, innerSpeakerRadius: 0, cameraShadeOffSet: 40, defaultVert: 710,
            micRadius: 1049, micDeg: 140,
            equipment: false,
        },
        {
            name: "Desk Mini [RoomOS]", id: 'webexDeskMini', key: 'AP', wideHorizontalFOV: 64, teleHorizontalFOV: 64,
            onePersonZoom: 1, twoPersonZoom: 1, topImage: 'webexDeskMini-top.png',
            frontImage: 'webexDeskMini-front.png', width: 371, depth: 135, height: 162.5, diagonalInches: 15,
            speakerRadius: 2475, speakerDeg: 140, innerSpeakerRadius: 0, cameraShadeOffSet: 30, defaultVert: 710,
            micRadius: 1049, micDeg: 140,
            equipment: { order: 30, section: 'personalDevices' },
        },
        {
            name: "Room 55*", id: 'room55', key: 'AQ', wideHorizontalFOV: 83, teleHorizontalFOV: 83,
            onePersonZoom: 2.72, twoPersonZoom: 3.99, topImage: 'room55-top.png', frontImage: 'room55-front.png',
            width: 1245, depth: 775, height: 1593, diagonalInches: 55, displayOffSetY: 370,
            equipment: { order: 10, section: 'cameraLegacy', legacyOnly: true },
        },
        {
            name: "Room Kit Mini*", id: 'rmKitMini', key: 'AR', wideHorizontalFOV: 112, teleHorizontalFOV: 112,
            onePersonZoom: 2.04, twoPersonZoom: 3.41, topImage: 'rmKitMini-top.png', frontImage: 'rmKitMini-front.png',
            width: 500, depth: 77, height: 80, defaultVert: 710,
            equipment: { order: 20, section: 'cameraLegacy', legacyOnly: true },
        },
        {
            name: "Room Kit*", id: 'roomKit', key: 'AS', wideHorizontalFOV: 83, teleHorizontalFOV: 83,
            onePersonZoom: 2.72, twoPersonZoom: 3.99, topImage: 'roomKit-top.png', frontImage: 'roomKit-front.png',
            width: 700, depth: 88, height: 106, defaultVert: 1200,
            equipment: { order: 30, section: 'cameraLegacy', legacyOnly: true },
        },
        { name: "_Virtual Lens Bar Pro", id: 'rmBarProVirtualLens', key: 'AT', codecParent: 'roomBarPro', wideHorizontalFOV: 112, teleHorizontalFOV: 70, onePersonZoom: 4.335, twoPersonZoom: 3.5, defaultVert: 1200,
            equipment: false,
        },
        {
            name: 'Room Kit EQX: Floor Stand**', id: 'roomKitEqxFS', key: 'AU', codecParent: "roomKitEqQuadCam",
            cameraParent: "quadCam", topImage: 'roomKitEqxFS-top.png', frontImage: 'roomKitEqxFS-front.png',
            width: 3362, depth: 924, height: 1910, diagonalInches: 75, displayOffSetY: 450, defaultVert: 0,
            colors: null, speakerRadius: 6300, speakerDeg: 140,
            equipment: false,
        },
        {
            name: "Board Pro 55 G2: Floor Stand**", id: 'brdPro55G2FS', key: 'AV', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2FS-top.png', frontImage: 'brdPro55G2FS-front.png', width: 1278, depth: 944,
            height: 1778, diagonalInches: 55, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 75 G2: Floor Stand**", id: 'brdPro75G2FS', key: 'AW', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2FS-top.png', frontImage: 'brdPro75G2FS-front.png', width: 1719, depth: 926,
            height: 1866, diagonalInches: 75, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
            equipment: false,
        },
        {
            name: 'Room Kit EQX: Wall Stand**', id: 'roomKitEqxWS', key: 'AX', codecParent: "roomKitEqQuadCam",
            cameraParent: "quadCam", topImage: 'roomKitEqx-top.png', frontImage: 'roomKitEqx-front.png', width: 3362,
            depth: 152, height: 1892, diagonalInches: 75, defaultVert: 0, colors: null, speakerRadius: 6300,
            speakerDeg: 140,
            equipment: false,
        },
        {
            name: "Board Pro 75 G2: Wheel Stand**", id: 'brdPro75G2Wheel', key: 'AY', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2Wheel-top.png', frontImage: 'brdPro75G2FS-front.png', width: 1719, depth: 950,
            height: 1905, diagonalInches: 75, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 55 G2: Wheel Stand**", id: 'brdPro55G2Wheel', key: 'AZ', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2FS-top.png', frontImage: 'brdPro55G2FS-front.png', width: 1278, depth: 944,
            height: 1778, diagonalInches: 55, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 55 G2: Wall Stand**", id: 'brdPro55G2WS', key: 'BA', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2-top.png', frontImage: 'brdPro55G2-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, micRadius: 4000, micDeg: 100, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 75 G2: Wall Stand**", id: 'brdPro75G2WS', key: 'BB', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2-top.png', frontImage: 'brdPro75G2-front.png', width: 1719, depth: 95, height: 1102,
            diagonalInches: 75, micRadius: 4000, micDeg: 100, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Room Bar BYOD", id: 'roomBarByod', key: 'BC', wideHorizontalFOV: 120, teleHorizontalFOV: 120,
            onePersonZoom: 2.94, twoPersonDistance: 4.456, topImage: 'roomBar-top.png',
            frontImage: 'roomBar-front.png', width: 534, depth: 64.4, height: 82, micRadius: 2951, micDeg: 140,
            speakerRadius: 4050, speakerDeg: 160, cameraShadeOffSet: 20, defaultVert: 930,
            colors: [{ light: 'First Light' }, { dark: 'Carbon Black' }],
            equipment: { order: 40, section: 'personalDevices' },
        },
        { name: "Unkown Video Device**", id: 'unknownVideoDevice', key: 'BD', topImage: 'unknownCamera-top.png', frontImage: 'unknownCamera-menu.png', width: 350, depth: 350, opacity: 0.6,
            equipment: false,
        },
        {
            name: "Desk Pro G2", id: 'webexDeskProG2', key: 'BE', wideHorizontalFOV: 105, teleHorizontalFOV: 71,
            onePersonDistance: 1.6, twoPersonDistance: 3.9, topImage: 'webexDeskPro-top.png',
            frontImage: 'webexDeskProG2-menu2.png', width: 627.7, depth: 169.9, height: 497.8, diagonalInches: 27,
            speakerRadius: 3195, speakerDeg: 140, innerSpeakerRadius: 0, cameraShadeOffSet: 40, defaultVert: 710,
            micRadius: 2150, micDeg: 140, mounts: [{ desk: 'Desk' }, { wall: 'Wall' }], newItem: true,
            equipment: { order: 10, section: 'personalDevices' },
        },
        { name: "Room Kit Pro G2: Quad Camera", key: 'BF', id: 'roomKitProG2QuadCam', cameraParent: 'quadCam', topImage: 'quadCam-top.png', frontImage: 'roomKitProG2QuadCam-menu.png', newItem: true,
            equipment: { order: 40 },
        },
        {
            name: "Board Pro 55 G3: Wall Mount**", id: 'brdPro55G3', key: 'BG', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2-top.png', frontImage: 'brdPro55G2-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, micRadius: 4000, micDeg: 100, defaultVert: 970,
            equipment: false,
        },
        {
            name: "Board Pro 75 G3: Wall Mount**", id: 'brdPro75G3', key: 'BH', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2-top.png', frontImage: 'brdPro75G2-front.png', width: 1719, depth: 95, height: 1102,
            diagonalInches: 75, micRadius: 4000, micDeg: 100, defaultVert: 760,
            equipment: false,
        },
        {
            name: "Board Pro 75 G3: Wheel Stand**", id: 'brdPro75G3Wheel', key: 'BI', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2Wheel-top.png', frontImage: 'brdPro75G2FS-front.png', width: 1719, depth: 950,
            height: 1905, diagonalInches: 75, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 55 G3: Wheel Stand**", id: 'brdPro55G3Wheel', key: 'BJ', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2FS-top.png', frontImage: 'brdPro55G2FS-front.png', width: 1278, depth: 944,
            height: 1778, diagonalInches: 55, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 55 G3: Wall Stand**", id: 'brdPro55G3WS', key: 'BK', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2-top.png', frontImage: 'brdPro55G2-front.png', width: 1278, depth: 92, height: 823,
            diagonalInches: 55, micRadius: 4000, micDeg: 100, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 75 G3: Wall Stand**", id: 'brdPro75G3WS', key: 'BL', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2-top.png', frontImage: 'brdPro75G2-front.png', width: 1719, depth: 95, height: 1102,
            diagonalInches: 75, micRadius: 4000, micDeg: 100, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 55 G3: Floor Stand**", id: 'brdPro55G3FS', key: 'BM', codecParent: 'roomBarPro',
            topImage: 'brdPro55G2FS-top.png', frontImage: 'brdPro55G2FS-front.png', width: 1278, depth: 944,
            height: 1778, diagonalInches: 55, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
            equipment: false,
        },
        {
            name: "Board Pro 75 G3: Floor Stand**", id: 'brdPro75G3FS', key: 'BN', codecParent: 'roomBarPro',
            topImage: 'brdPro75G2FS-top.png', frontImage: 'brdPro75G2FS-front.png', width: 1719, depth: 926,
            height: 1866, diagonalInches: 75, micRadius: 4000, micDeg: 100, displayOffSetY: 420, defaultVert: 0,
            equipment: false,
        },
    ];

    /* Room Bar Pro */
    const roomBarPro = systems.find(device => device.id === 'roomBarPro');
    if (roomBarPro && roomBarPro.teleHorizontalFOV !== undefined && roomBarPro.wideHorizontalFOV !== undefined) roomBarPro.multiLensReach = [
        { rotation: roomBarPro.teleHorizontalFOV / 2 + 90, teleAngle: 13, onePersonDistance: 2.5, twoPersonDistance: 6.85 },
        { rotation: (180 - roomBarPro.wideHorizontalFOV) / 2 + ((roomBarPro.wideHorizontalFOV - roomBarPro.teleHorizontalFOV) / 2) - 13, teleAngle: 13, onePersonDistance: 2.5, twoPersonDistance: 6.85 },
        { rotation: roomBarPro.teleHorizontalFOV / 2 + 90 + 13, teleAngle: 20, onePersonDistance: 1.4, twoPersonDistance: 4 },
        { rotation: (180 - roomBarPro.wideHorizontalFOV) / 2, teleAngle: 20, onePersonDistance: 1.4, twoPersonDistance: 4 },
    ]

    /* Desk Pro G2 */
    const deskProG2 = systems.find(device => device.id === 'webexDeskProG2');
    if (deskProG2 && deskProG2.teleHorizontalFOV !== undefined) deskProG2.multiLensReach = [
        { rotation: deskProG2.teleHorizontalFOV / 2 + 90, teleAngle: 17, onePersonDistance: 1.3, twoPersonDistance: 2.7 },
        { rotation: 37.5, teleAngle: 17, onePersonDistance: 1.3, twoPersonDistance: 2.75 },
    ];

    window.VRC.items.registerType('videoDevice', 'videoDevices', systems);

    window.VRC.items.registerType('videoDevice', 'microphones', [
        { name: 'Board Pro 75 G3', id: 'dummyMenuBoardPro75G3', pickerOnly: true, frontImage: 'brdPro75G2FS-front.png', newItem: true, equipment: { order: 20, section: 'boardPro' }, },
        { name: 'Board Pro 55 G3', id: 'dummyMenuBoardPro55G3', pickerOnly: true, frontImage: 'brdPro55G2FS-front.png', newItem: true, equipment: { order: 10, section: 'boardPro' }, },
        { name: 'Board Pro 75 G2', id: 'dummyMenuBoardPro75G2', pickerOnly: true, frontImage: 'brdPro75G2FS-front.png', equipment: { order: 40, section: 'boardPro' }, },
        { name: 'Board Pro 55 G2', id: 'dummyMenuBoardPro55G2', pickerOnly: true, frontImage: 'brdPro55G2FS-front.png', equipment: { order: 30, section: 'boardPro' }, },
        { name: 'Room Kit EQX', id: 'dummyMenuRoomKitEQX', pickerOnly: true, frontImage: 'roomKitEqxFS-front.png', equipment: { order: 50 }, },
    ]);
})();
