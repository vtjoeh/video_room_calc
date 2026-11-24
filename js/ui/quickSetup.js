/* Quick Setup equipment and table layout. */

function updateSelectVideoDeviceOptions() {

    let drpVideoDevice = document.getElementById('drpVideoDevice');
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
    roomObj.room.roomWidth = document.getElementById('roomWidth2').value;
    roomObj.room.roomLength = document.getElementById('roomLength2').value;
    roomObj.name = document.getElementById('roomName2').value;

    drawRoom(true, true, true);
    setTimeout(() => { quickSetupInsert() }, 100);
}

function quickSetupInsert() {

    let tableWidth = getNumberValue('tableWidth');
    let tableLength = getNumberValue('tableLength');
    let videoDeviceId = document.getElementById('drpVideoDevice').value;
    let distDisplayToTable = getNumberValue('distDisplayToTable');
    let frntWallToTv = getNumberValue('frntWallToTv');
    let tvDiag = getNumberValue('tvDiag');
    let drpTvNum = document.getElementById('drpTvNum').value;
    let roomWidth = getNumberValue('roomWidth');


    const newItemLayerId = getDefaultLayerForNewItems();

    let tableUuid = crypto.randomUUID();
    let tblAttrs = {};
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
    let videoAttr = {};
    videoAttr.x = roomWidth / 2;
    videoAttr.rotation = 0;

    if ('defaultVert' in allDeviceTypes[videoDeviceId]) {
        let defaultVert = allDeviceTypes[videoDeviceId].defaultVert / 1000;
        if (roomObj.unit === 'feet') {
            defaultVert = round(defaultVert * 3.28084)
        }
        videoAttr.data_zPosition = defaultVert;
    }

    if ('defaultLean' in allDeviceTypes[videoDeviceId]) {

        videoAttr.data_slant = allDeviceTypes[videoDeviceId].defaultLean;
    }

    if ('defaultTilt' in allDeviceTypes[videoDeviceId]) {

        videoAttr.data_tilt = allDeviceTypes[videoDeviceId].defaultTilt;
    }


    videoDevices.forEach((item) => {
        if (videoDeviceId === item.id) {
            let displayId;

            let offset = (item.depth / 1000) / 2;

            if ('displayOffSetY' in item) {
                offset = offset - (item.displayOffSetY / 1000);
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
                let displayAttr = {};

                displayAttr.x = roomWidth / 2;

                displayAttr.y = videoAttr.y;
                displayAttr.data_diagonalInches = tvDiag;
                displayAttr.rotation = 0;

                if (drpTvNum == 1) {
                    displayId = 'displaySngl_2';
                } else if (drpTvNum == 2) {
                    displayId = 'displayDbl_2';
                }
                else if (drpTvNum == 3) {
                    displayId = 'displayTrpl_3';
                }

                if ('defaultVert' in allDeviceTypes[displayId]) {
                    let defaultVert = allDeviceTypes[displayId].defaultVert / 1000;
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
