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

    window.VRC.items.registerType('display', 'chairs', [
        {
            name: 'PC Monitor 27"',
            id: 'displayMonitor',
            key: 'ST',
            frontImage: 'displayMonitor-menu.png',
            topImage: 'displayMonitor-top.png',
            width: 615,
            depth: 35,
            height: 450,
            defaultVert: 710,
            roles: [{ firstMonitor: 'First Monitor' }, { secondMonitor: 'Second Monitor' }],
            equipment: { order: 20, section: 'desktop' },
        },
    ]);

    window.VRC.items.registerType('display', 'displays', [
        {
            name: '_Single Display',
            id: 'displaySngl',
            key: 'DA',
            frontImage: 'displaySngl-front.png',
            topImage: 'displaySngl-top.png',
            width: displayWidth * 1,
            depth: displayDepth,
            height: displayHeight,
            diagonalInches: diagonalInches,
            defaultVert: 1010,
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
            equipment: false,
        },
        {
            name: '_Dual Displays',
            id: 'displayDbl',
            key: 'DB',
            frontImage: 'displayDbl-front.png',
            topImage: 'displayDbl-top.png',
            width: displayWidth * 2,
            depth: displayDepth,
            height: displayHeight,
            diagonalInches: diagonalInches,
            defaultVert: 1010,
            equipment: false,
        },
        {
            name: '_Triple Displays',
            id: 'displayTrpl',
            key: 'DC',
            frontImage: 'displayTrpl-front.png',
            topImage: 'displayTrpl-top.png',
            width: displayWidth * 3,
            depth: displayDepth,
            height: displayHeight,
            diagonalInches: diagonalInches,
            defaultVert: 1010,
            equipment: false,
        },
        {
            name: 'Single 21:9 display',
            id: 'display21_9',
            key: 'DD',
            frontImage: 'display21_9-front.png',
            topImage: 'displaySngl-top.png',
            width: displayWidth21_9,
            depth: displayDepth21_9,
            height: displayHeight21_9,
            diagonalInches: diagonalInches21_9,
            defaultVert: 1010,
            equipment: { order: 40 },
        },
        {
            name: '_Projector Screen',
            id: 'displayScreen',
            key: 'DE',
            frontImage: 'displayScreen-menu.png',
            topImage: 'displayScreen-top.png',
            width: displayWidth * 2,
            depth: displayDepth * 0.7,
            height: displayHeight * 2,
            diagonalInches: diagonalInches * 2,
            defaultVert: 1010,
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
            equipment: false,
        },
        {
            name: 'Single Display',
            id: 'displaySngl_2',
            key: 'DF',
            frontImage: 'displaySngl-front.png',
            topImage: 'displaySngl-top.png',
            width: displayWidth_2 * 1,
            depth: displayDepth_2,
            height: displayHeight_2,
            diagonalInches: diagonalInches,
            defaultVert: 1010,
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
            equipment: { order: 10 },
        },
        {
            name: 'Dual Displays',
            id: 'displayDbl_2',
            key: 'DG',
            frontImage: 'displayDbl-front.png',
            topImage: 'displayDbl-top.png',
            width: displayWidth_2 * 2,
            depth: displayDepth_2,
            height: displayHeight_2,
            diagonalInches: diagonalInches,
            defaultVert: 1010,
            equipment: { order: 20 },
        },
        {
            name: 'Triple Displays',
            id: 'displayTrpl_2',
            key: 'DH',
            frontImage: 'displayTrpl-front.png',
            topImage: 'displayTrpl-top.png',
            width: displayWidth_2 * 3,
            depth: displayDepth_2,
            height: displayHeight_2,
            diagonalInches: diagonalInches,
            defaultVert: 1010,
            equipment: { order: 30 },
        },
        {
            name: '_Single 21:9 display',
            id: 'display21_9_2',
            key: 'DI',
            frontImage: 'display21_9-front.png',
            topImage: 'displaySngl-top.png',
            width: displayWidth21_9_2,
            depth: displayDepth21_9_2,
            height: displayHeight21_9_2,
            diagonalInches: diagonalInches21_9,
            defaultVert: 1010,
            equipment: false,
        },
        {
            name: 'Projector Screen',
            id: 'displayScreen_2',
            key: 'DJ',
            frontImage: 'displayScreen-menu.png',
            topImage: 'displayScreen-top.png',
            width: displayWidth_2 * 2,
            depth: displayDepth_2 * 0.7,
            height: displayHeight_2 * 2,
            diagonalInches: diagonalInches * 2,
            defaultVert: 1010,
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
            equipment: { order: 80 },
        },
        {
            name: 'Certified Display',
            id: 'certifiedDisplay',
            key: 'DK',
            frontImage: 'displaySngl-front.png',
            topImage: 'displaySngl-top.png',
            width: displayWidth * 1,
            depth: displayDepth,
            height: displayHeight,
            diagonalInches: diagonalInches,
            defaultVert: 1010,
            aspect: '16:9',
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
            equipment: { order: 50 },
        },
        {
            name: 'Custom Reach Display*',
            id: 'displayCustom',
            key: 'DL',
            frontImage: 'displaySngl-front.png',
            topImage: 'displaySngl-top.png',
            width: displayWidth_2 * 1,
            depth: displayDepth_2,
            height: displayHeight_2,
            diagonalInches: diagonalInches,
            defaultVert: 1010,
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }],
            equipment: { order: 60, legacyOnly: true },
        },
    ]);

    const displayMetrics = { displayDepth, displayHeight, displayWidth, displayDepth_2, displayHeight_2, displayWidth_2, diagonalInches, displayDepth21_9, displayHeight21_9, displayWidth21_9, displayDepth21_9_2, displayHeight21_9_2, displayWidth21_9_2, diagonalInches21_9 };
    window.VRC.items.displayMetrics = displayMetrics;
})();
