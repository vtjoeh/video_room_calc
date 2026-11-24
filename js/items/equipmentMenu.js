(function () {
    const sections = [
        ['cameraMenuContainer', ['roomKitEqQuadCam', 'roomBarPro', 'roomBar', 'roomKitProG2QuadCam', 'dummyMenuRoomKitEQX']],
        ['boardProMenuContainer', ['dummyMenuBoardPro55G3', 'dummyMenuBoardPro75G3', 'dummyMenuBoardPro55G2', 'dummyMenuBoardPro75G2']],
        ['personalDevicesMenuContainer', ['webexDeskProG2', 'webexDesk', 'webexDeskMini', 'roomBarByod']],
        ['cameraDevicesMenuContainer', ['ptzVision2', 'ptz4kMount2', 'quadCam']],
        ['cameraLegacyMenuContainer', [], ['room55', 'rmKitMini', 'roomKit', 'cameraP60', 'boardPro55', 'boardPro75']],
        ['microphoneMenuContainer', ['ceilingMicPro', 'tableMicPro', 'tableMic', 'ceilingMic', 'loudspeakerPro']],
        ['displaysMenuContainer', ['displaySngl_2', 'displayDbl_2', 'displayTrpl_2', 'display21_9', 'certifiedDisplay', 'projector', 'displayScreen_2']],
        ['navigatorsMenuContainer', ['navigatorTable', 'navigatorWall']],
        ['tablesMenuContainer', ['tblRect', 'tblDesk', 'tblEllip', 'tblTrap', 'tblShapeU', 'tblSchoolDesk', 'tblPodium', 'tblCurved', 'tblBullet', 'credenza', 'tblBar']],
        ['wallsMenuContainer', ['wallBuilder', 'wallStd', 'wallGlass', 'wallWindow', 'wallCustomWindow', 'columnRect', 'cylinder', 'cylinderPole', 'ceilingGrid', 'box', 'cone', 'sphere', 'pathShape', 'wdText', 'vrcText', 'dimensionLine']],
        ['chairsMenuContainer', ['chair', 'wallChairs', 'pouf', 'personStanding', 'plant', 'doorRight2', 'doorLeft2', 'doorDouble2', 'couch']],
        ['accessibilityMenuContainer', ['wheelchair', 'wheelchairTurnCycle', 'circulationSpace']],
        ['stageFloorMenuContainer', ['stageFloor']],
        ['cableLidMenuContainer', ['shareCableUsbc', 'shareCableHdmi', 'shareCableMulti']],
        ['ciscoDesktopMenuContainer', ['phone9871', 'headset980', 'webcam4k']],
        ['desktopMenuContainer', ['laptop', 'displayMonitor', 'keyboard', 'mouse'], ['unknownObj', 'tblUnknownObj']],
        ['codecSwitchMenuContainer', ['dummyMenuSwitch', 'dummyMenuCodec']],
    ];

    function equipmentSections(includeLegacy, byId) {
        return sections.map(([container, standardIds, legacyIds = []]) => {
            const ids = includeLegacy ? standardIds.concat(legacyIds) : standardIds;
            if (includeLegacy && container === 'displaysMenuContainer') {
                const projectorIndex = ids.indexOf('projector');
                ids.splice(projectorIndex < 0 ? ids.length : projectorIndex, 0, 'displayCustom');
            }
            return { container, ids: ids.filter(id => byId[id] && !byId[id].retired) };
        });
    }

    window.VRC.items.equipmentSections = equipmentSections;
})();
