/* Export an image of the current design. */

/* download a transparent image */
function downloadCanvasTransPNG(): void {
    zoomInOut('reset');
    /* allow time to reset */

    setTimeout(() => { downloadCanvasPNG2(false); }, 100);
}

function downloadCanvasPNG(): void {
    zoomInOut('reset');
    /* allow time to reset */
    setTimeout(() => { downloadCanvasPNG2(true); }, 100);
}

async function downloadCanvasPNG2(isSolidBackground = true): Promise<void> {

    txtAttribution.visible(true);

    if (!isSolidBackground) groupBackground.visible(false);
    tr.nodes([]);
    enableCopyDelBtn(false);
    try {

        const roomName = DOMPurify.sanitize(requiredInput('roomName').value);

        let downloadRoomName;

        if (roomName == null || roomName == '') {
            downloadRoomName = 'VideoRoomCalc.png';
        } else {
            downloadRoomName = roomName.replace(/[/\\?%*:|"<>]/g, '-');
            downloadRoomName = downloadRoomName.trim() + '.png'
        }

        let stageDataUrl = stage.toDataURL({ pixelRatio: 5 });

        const response = await fetch(stageDataUrl);
        const blob = await response.blob();
        downloadWithFallback(blob, downloadRoomName, 'image/png');

        lastAction = 'download png';
        postHeartbeat();

    } catch (err) {
        console.error(`Error: ${err}`);
    }
    if (!isSolidBackground) groupBackground.visible(true)

    txtAttribution.visible(false);
}
