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

    let displays = [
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
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }]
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
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }]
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
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }]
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
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }]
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
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }]
        },

        /* Coverage drawn per the AVIXA DISCAS standard (ANSI/AVIXA V201.01) — see the discas* helpers and the displayCustom branch of the dispDist~ coverage builder. */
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
            roles: [{ 'singleScreen': 'Single Screen' }, { 'firstScreen': 'First Screen' }, { 'secondScreen': 'Second Screen' }, { 'thirdScreen': 'PresenterTrack Display' }]
        },


    ]

    const displayMetrics = { displayDepth, displayHeight, displayWidth, displayDepth_2, displayHeight_2, displayWidth_2, diagonalInches, displayDepth21_9, displayHeight21_9, displayWidth21_9, displayDepth21_9_2, displayHeight21_9_2, displayWidth21_9_2, diagonalInches21_9 };

    Object.assign(window.VRC.items, { displays, displayMetrics });
})();
