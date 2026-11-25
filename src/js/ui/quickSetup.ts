/* Quick Setup equipment and table layout. */

function requiredQuickSetupSelect(id: string): HTMLSelectElement {
    const element = document.getElementById(id);
    if (!(element instanceof HTMLSelectElement)) throw new Error(`Expected select element #${id}`);
    return element;
}

function requiredQuickSetupInput(id: string): HTMLInputElement {
    const element = document.getElementById(id);
    if (!(element instanceof HTMLInputElement)) throw new Error(`Expected input element #${id}`);
    return element;
}

function updateSelectVideoDeviceOptions() {

    const drpVideoDevice = requiredQuickSetupSelect('drpVideoDevice');
    videoDevices.forEach((device) => {

        let name = device.name;

        if (device.id.match(/^(roomBar|roomBarPro|roomKitEqx(FS)?|roomKitEqQuadCam|brdPro\d\dG2(FS)?)$/)) {
            let drpOption = new Option(name, device.id);
            drpVideoDevice.add(drpOption, undefined);
        }
    })

    drpVideoDevice.value = 'roomBarPro'; // Set the Room Bar Pro as the default device.

    drpVideoDeviceChange(true);

}

function quickSetupUpdate() {
    roomObj.items = [];
    roomObj.room.roomWidth = requiredQuickSetupInput('roomWidth2').value;
    roomObj.room.roomLength = requiredQuickSetupInput('roomLength2').value;
    roomObj.name = requiredQuickSetupInput('roomName2').value;

    drawRoom(true, true, true);
    setTimeout(() => { quickSetupInsert() }, 100);
}

function quickSetupInsert() {

    let tableWidth = getNumberValue('tableWidth');
    let tableLength = getNumberValue('tableLength');
    const videoDeviceId = requiredQuickSetupSelect('drpVideoDevice').value;
    let distDisplayToTable = getNumberValue('distDisplayToTable');
    let frntWallToTv = getNumberValue('frntWallToTv');
    let tvDiag = getNumberValue('tvDiag');
    const drpTvNum = requiredQuickSetupSelect('drpTvNum').value;
    let roomWidth = getNumberValue('roomWidth');


    const newItemLayerId = getDefaultLayerForNewItems();

    let tableUuid = crypto.randomUUID();
    const tblAttrs: PlacedItemRecord = { id: tableUuid };
    tblAttrs.x = roomWidth / 2 - tableWidth / 2;
    tblAttrs.y = frntWallToTv + distDisplayToTable;
    tblAttrs.width = tableWidth;
    tblAttrs.height = tableLength;
    tblAttrs.data_deviceid = 'tblRect';
    tblAttrs.id = tableUuid;
    tblAttrs.rotation = 0;
    tblAttrs.data_layerId = newItemLayerId;
    insertItem(tblAttrs, tableUuid);
    addItemToRoomObj(tblAttrs);


    createTableChairs(tblAttrs, tableUuid);

    let videoDeviceUuid = crypto.randomUUID();
    const videoAttr: PlacedItemRecord = { id: videoDeviceUuid };
    videoAttr.x = roomWidth / 2;
    videoAttr.rotation = 0;

    const videoDefinition = allDeviceTypes[videoDeviceId];
    if (typeof videoDefinition?.defaultVert === 'number') {
        let defaultVert = videoDefinition.defaultVert / 1000;
        if (roomObj.unit === 'feet') {
            defaultVert = round(defaultVert * 3.28084)
        }
        videoAttr.data_zPosition = defaultVert;
    }

    if (typeof videoDefinition?.defaultLean === 'number') {
        videoAttr.data_slant = videoDefinition.defaultLean;
    }

    if (typeof videoDefinition?.defaultTilt === 'number') {
        videoAttr.data_tilt = videoDefinition.defaultTilt;
    }


    videoDevices.forEach((item) => {
        if (videoDeviceId === item.id) {
            let displayId;

            let offset = typeof item.depth === 'number' ? (item.depth / 1000) / 2 : Number.NaN;

            if ('displayOffSetY' in item) {
                offset = typeof item.displayOffSetY === 'number'
                    ? offset - (item.displayOffSetY / 1000)
                    : Number.NaN;
            }

            if (unit === 'feet') {
                offset = offset * 3.2808;
            }

            videoAttr.y = frntWallToTv - offset;

            if ('diagonalInches' in item) {
                primaryDeviceIsAllInOne = true;
            } else {
                primaryDeviceIsAllInOne = false;
                let displayUuid = crypto.randomUUID();
                const displayAttr: PlacedItemRecord = { id: displayUuid };

                displayAttr.x = roomWidth / 2;

                displayAttr.y = videoAttr.y;
                displayAttr.data_diagonalInches = tvDiag;
                displayAttr.rotation = 0;

                if (drpTvNum === '1') {
                    displayId = 'displaySngl_2';
                } else if (drpTvNum === '2') {
                    displayId = 'displayDbl_2';
                }
                else if (drpTvNum === '3') {
                    displayId = 'displayTrpl_3';
                }

                const displayDefinition = displayId ? allDeviceTypes[displayId] : undefined;
                if (displayDefinition && typeof displayDefinition.defaultVert === 'number') {
                    let defaultVert = displayDefinition.defaultVert / 1000;
                    defaultVert = defaultVert - 0.23;

                    if (roomObj.unit === 'feet') {
                        defaultVert = round(defaultVert * 3.28084)
                    }
                    displayAttr.data_zPosition = defaultVert;
                }

                displayAttr.data_deviceid = displayId;
                displayAttr.id = displayUuid;
                displayAttr.data_layerId = newItemLayerId;

                insertItem(displayAttr, displayUuid);

                addItemToRoomObj(displayAttr);

                videoAttr.data_zPosition = fillInTopElevationDisplay(displayAttr, false);
            }
        }
    });

    videoAttr.id = videoDeviceId;
    videoAttr.data_deviceid = videoDeviceId;
    videoAttr.data_layerId = newItemLayerId;
    insertItem(videoAttr, videoDeviceId);
    addItemToRoomObj(videoAttr);


    setTimeout(() => {
        canvasToJson()
    }, 250);


}

function quickUpdateButton() {

    zoomInOut('reset');

    roomObj.roomId = createRoomId();

    lastAction = 'quickupdate button';
    postHeartbeat();

    quickSetupUpdate();

    closeNewRoomDialog()
}
