(function () {
    const replacementGroups = [
        ['roomBar', 'roomBarPro', 'roomKitEqQuadCam', 'roomKitProG2QuadCam', 'roomKitProQuadCam'],
        ['ptzVision2', 'ptz4kMount2', 'quadCam'],
        ['doorLeft2', 'doorRight2', 'doorLeft', 'doorRight'],
        ['box', 'stageFloor', 'columnRect'],
        ['wallGlass', 'wallWindow', 'wallStd', 'wallCustomWindow'],
        ['tblRect', 'tblDesk', 'tblEllip', 'tblTrap', 'tblShapeU', 'tblBullet'],
        ['displaySngl_2', 'displayDbl_2', 'displayTrpl_2', 'display21_9', 'certifiedDisplay', 'displayScreen_2'],
        ['doorDouble2', 'doorDouble'],
        ['tableMicPro', 'tableMic'],
        ['brdPro75G3', 'brdPro55G3', 'brdPro75G2', 'brdPro55G2'],
        ['brdPro75G3FS', 'brdPro75G3WS', 'brdPro75G3Wheel', 'brdPro55G3FS', 'brdPro55G3WS', 'brdPro55G3Wheel', 'brdPro75G2FS', 'brdPro75G2WS', 'brdPro75G2Wheel', 'brdPro55G2FS', 'brdPro55G2WS', 'brdPro55G2Wheel'],
        ['roomKitEqxFS', 'roomKitEqxWS'],
        ['personStanding', 'personStandingMan'],
        ['phone9841', 'phone9851', 'phone9861', 'phone9871'],
        ['webexDeskProG2', 'webexDeskPro', 'webexDesk', 'webexDeskMini'],
        ['chair', 'chairSwivel', 'chairHigh'],
        ['headset980', 'headset950', 'headset730', 'headset720', 'headset560', 'headset530', 'headset320'],
        ['shareCableUsbc', 'shareCableHdmi', 'shareCableMulti', 'shareCableUsbcHdmi', 'shareCableUsbcMulti', 'shareCableHdmiMulti', 'shareCableUsbcHdmiMulti'],
        ['webcam4k', 'webcam1080p'],
        ['wallChairs', 'wallChairsSwivel', 'wallChairsStool'],
        ['wdText', 'vrcText'],
    ];

    function selectableIds(ids: string[], byId: Record<string, CatalogDefinition>, currentId?: string): string[] {
        return ids.filter(id => byId[id] && (id === currentId || !byId[id].retired));
    }

    function replacementOptions(currentId: string, byId: Record<string, CatalogDefinition>): string[] {
        const { dummyMenuCodec, dummyMenuSwitch } = window.VRC.dummyMenuKey;
        const groups = replacementGroups.concat([dummyMenuCodec, dummyMenuSwitch]);
        const group = groups.find(ids => ids.includes(currentId));
        return group ? selectableIds(group, byId, currentId) : [];
    }

    function variantOptions(pickerId: string, byId: Record<string, CatalogDefinition>): string[] {
        return selectableIds(window.VRC.dummyMenuKey[pickerId], byId);
    }

    Object.assign(window.VRC.items, { replacementOptions, variantOptions });
})();
