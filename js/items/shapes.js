(function () {
    let stageFloors = [
        {
            name: 'Stage Floor (Box)',
            id: 'stageFloor',
            key: 'FA',
            frontImage: 'box-front.png',
            family: 'wallBox',
            stroke: 'black',
            strokeWidth: 2,
            dash: [4, 8],
            resizeable: ['width', 'depth', 'vheight'],
            default_vHeight: 500,
            configurableColor: true,
            wdOpacity: true,
            lineTypeOption: true,
        },
        {
            name: 'Carpet',
            id: 'carpet',
            key: 'FB',
            frontImage: 'box-front.png',
            family: 'wallBox',
            stroke: 'grey',
            strokeWidth: 4,
            dash: [8, 3],
            resizeable: ['width', 'depth', 'vheight'],
            default_vHeight: 10,
            configurableColor: true,
            wdOpacity: true,
            defaultVert: 10,
        }
    ]


    /*  Boxes are a higher level than tables and can start with W */
    let boxes = [
        {
            name: 'Box',
            id: 'box',
            key: 'WD',
            frontImage: 'box-front.png',
            family: 'wallBox',
            stroke: 'black',
            strokeWidth: 2,
            dash: [7, 5],
            resizeable: ['width', 'depth', 'vheight'],
            default_vHeight: 1000,
            configurableColor: true,
            wdOpacity: true,
            lineTypeOption: true,
        },
        {
            /* Ceiling-hung box: stored base z, height derived (ceiling - z). Not in the Equipment menu. */
            name: 'Ceiling Drop Box',
            id: 'boxdrop',
            key: 'WX',
            frontImage: 'box-front.png',
            family: 'wallBox',
            stroke: 'black',
            strokeWidth: 2,
            dash: [7, 5],
            resizeable: ['width', 'depth'],
            configurableColor: true,
            wdOpacity: true,
            lineTypeOption: true,
        },
        {
            name: 'Wall Builder - Multiple walls',
            id: 'wallBuilder',
            key: 'ZX',
            frontImage: 'wallBuilder-menu.png',
            strokeWidth: 1,
            resizeable: []
        },
        {
            name: 'Workspace Designer Text',
            id: 'wdText',
            key: 'WR',
            frontImage: 'wdText-menu.png',
            family: 'wdText',
            resizeable: [],
            configurableColor: true, /* user picks text fill via #itemFill (canvas + WD); default 'black' */
            wdOpacity: true,         /* user picks text opacity via #itemOpacity (canvas + WD); default 1 */
            default_fontSize: 20,
        },
        {
            /* VRC-only text item: renders like wdText but with a near-transparent tag, and round-trips via data.vrc.vrcTexts[] instead of WD customObjects (WD doesn't render it). */
            name: 'VRC Text',
            id: 'vrcText',
            key: 'XA',
            frontImage: 'vrcText-menu.png',
            family: 'wdText', /* reuse wdText family — all Konva.Label-specific code paths apply equally */
            resizeable: [],
            configurableColor: true,
            wdOpacity: true,
            default_fontSize: 20,
        },
        {
            /* VRC Dimension Line: listening Rect parent + non-listening Arrow + auto-computed Label, with draggable end-anchors. Like vrcText, round-trips via data.vrc.dimensionLines[] (WD has no native concept). */
            name: 'VRC Dimension Line',
            id: 'dimensionLine',
            key: 'XB',
            frontImage: 'dimensionLine-menu.png',
            family: 'dimensionLine',
            resizeable: ['width'],
            default_fontSize: 10,
            default_lineWidth: 2,
            default_pointerSize: 10,
        }
    ]

    let rooms = [

           {
            name: 'Room Part w/ No Walls',
            id: 'boxRoomPartNoWalls', /* menu-only alias: insertItemFromMenu converts it to boxRoomPart with walls pre-disabled */
            key: 'ZW',
            frontImage: 'box-front.png',
            family: 'wallBox',
            stroke: 'darkgrey',
            strokeWidth: 3,
            fill: 'lightblue',
            resizeable: ['width', 'depth', 'vheight']
        },
        {
            name: 'Room Part with Default Walls',
            id: 'boxRoomPart',
            key: 'ZZ',
            frontImage: 'box-front.png',
            family: 'wallBox',
            stroke: 'darkgrey',
            strokeWidth: 3,
            fill: 'lightblue',
            resizeable: ['width', 'depth', 'vheight']
        },

            {
            name: 'Room Part Irregular Shape',
            id: 'polyRoom',
            key: 'ZY',
            frontImage: 'pathShape-menu.png',
            strokeWidth: 1,
            fill: 'lightblue',
            resizeable: []
        }
    ]

    Object.assign(window.VRC.items, { stageFloors, boxes, rooms });
})();
