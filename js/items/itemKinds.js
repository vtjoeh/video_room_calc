/* Shared item classification used by editing, drawing and persistence. */

function isTopLeftAnchoredGroup(group) {
    return group === 'tables' || group === 'stageFloors' || group === 'boxes' || group === 'rooms';
}

/* Konva.Label text items (wdText + vrcText) share the same render structure and text special-case code paths. */
function isTextItem(deviceId) {
    return deviceId === 'wdText' || deviceId === 'vrcText';
}

/* roomPart membership test: a boxRoomPart or polyRoom defines an individual room inside a multi-room floor plan. */
function isRoomPart(deviceId) {
    return deviceId === 'boxRoomPart' || deviceId === 'polyRoom';
}

/* Ceiling-hung items store base Z; height is always derived (ceiling minus z) and never stored. */
function isCeilingHungItem(deviceId) {
    return deviceId === 'cylinderPole' || deviceId === 'wallStdHeader'
        || deviceId === 'wallGlassHeader' || deviceId === 'boxdrop';
}

function isDimensionLine(deviceId) {
    return deviceId === 'dimensionLine';
}

/* "Row of …" wallChairs family: wallChairs, wallChairsSwivel, wallChairsStool. Share render plumbing; differ only by chair glyph and emitted data_deviceid. See notes/COMMENT_NOTES.md. */
function isWallChairs(deviceId) {
    return deviceId === 'wallChairs'
        || deviceId === 'wallChairsSwivel'
        || deviceId === 'wallChairsStool';
}

/* Room Kit EQX family (Wall Mount / Floor Stand / Wall Stand): renders as a Konva.Group
 * with fixed-footprint base art + a dual-display overlay sized by data_diagonalInches. */
function isRoomKitEqx(deviceId) {
    return typeof deviceId === 'string' && deviceId.startsWith('roomKitEqx');
}
