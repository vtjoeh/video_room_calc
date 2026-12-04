/* Keep the first match when mappings score equally. New catalog entries append. */
(() => {
    const existingImportOrder = `
    unknownObj tblUnknownObj switch switchC9200CX switchC1200 codec codecEQX codecEQ codecPro
    codecProG2QuadCam codecProG2RoomVision phoneUnknown phone9841 phone9851 phone9861 phone9871
    unknownVideoDevice roomBar roomBarPro roomKitEqx roomBarByod roomKitEqQuadCam roomKitEqQuadCamExt
    roomKitProG2QuadCam roomKitProQuadCam boardPro55 boardPro75 brdPro55G2 brdPro55G2FS brdPro75G2
    brdPro75G2FS brdPro75G2Wheel brdPro55G2Wheel brdPro55G2WS brdPro75G2WS brdPro55G3 brdPro55G3FS
    brdPro75G3 brdPro75G3FS brdPro75G3Wheel brdPro55G3Wheel brdPro55G3WS brdPro75G3WS webexDesk
    webexDeskProG2 webexDeskPro webexDeskMini rmKitMini roomKit roomKitEqxFS roomKitEqxWS cameraP60 quadCam
    quadCamExt quadPtz4kExt chair chairSwivel chairHigh plant tree tblRect tblDesk tblShapeU tblTrap
    tblEllip tblSchoolDesk tblPodium tblBar tblBullet carpet ceilingMicPro ceilingMount tableMicPro
    tableMic ceilingMic loudspeakerPro loudspeaker projector shareCableUsbc shareCableHdmi shareCableMulti
    shareCableUsbcHdmi shareCableUsbcMulti shareCableHdmiMulti shareCableUsbcHdmiMulti mouse displaySngl_2
    displayScreen_2 displayMonitor displaySngl displayScreen display21_9 display21_9_2 certifiedDisplay
    displayCustom wallStd wallWindow ceiling columnRect box wdText doorRight doorLeft doorDoubleRight
    doorDoubleLeft doorRight2 doorLeft2 doorDouble2Right doorDouble2Left floor stageFloor personStanding
    personStandingMan wheelchair wheelchairTurnCycle circulationSpace frontSpeaker navigatorTable
    navigatorWall laptop pouf couch credenza sphere cylinder cylinderPole cone customVRC unknownCamera
    ptz4kMount2 ptzVision2 ptz4kMount ptz4k ptzVision webcam4k webcam1080p wallGlass wallStdHeader
    wallGlassHeader boxdrop tblCurved headset980 headset950 headset730 headset720 headset560 headset530
    headset320 keyboard pathShape roomKitEqPtz4k rmBarProVirtualLens roomKitEqQuadPtz4k ceilingFan
    genericSecurityCamera room55
    `.trim().split(/\s+/);

    const mappings = new Map(window.VRC.items.getWorkspaceDesignerMappings());
    const supportMappings: Record<string, WorkspaceDesignerKeyDefinition> = {
        ceilingMount: { objectType: 'ceilingMount' },
        ceiling: { objectType: 'ceiling' },
        doorDouble2Right: { objectType: 'door', scale: [ 1, 1, 2 ] },
        doorDouble2Left: { objectType: 'door', scale: [ -1, 1, 2 ] },
        floor: { objectType: 'floor' },
        customVRC: { kind: '', objectType: 'Customer Video Room Calc' },
    };
    for (const [id, mapping] of Object.entries(supportMappings)) mappings.set(id, mapping);

    const workspaceKey: Record<string, WorkspaceDesignerKeyDefinition> = {};
    for (const id of existingImportOrder) {
        const mapping = mappings.get(id);
        if (mapping) workspaceKey[id] = mapping;
        mappings.delete(id);
    }
    for (const [id, mapping] of mappings) workspaceKey[id] = mapping;
    window.VRC.workspaceKey = workspaceKey;
})();
