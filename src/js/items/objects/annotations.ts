window.VRC.items.registerType('annotation', 'boxes', [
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
        equipment: { order: 140 },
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
        equipment: { order: 150 },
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
        equipment: { order: 160 },
    },
]);
