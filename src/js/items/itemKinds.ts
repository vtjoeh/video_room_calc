function isTopLeftAnchoredGroup(group: string): boolean {
    return group === 'tables' || group === 'stageFloors' || group === 'boxes' || group === 'rooms';
}

function isTextItem(deviceId: string): boolean {
    return deviceId === 'wdText' || deviceId === 'vrcText';
}

function isRoomPart(deviceId: string): boolean {
    return deviceId === 'boxRoomPart' || deviceId === 'polyRoom';
}

function isCeilingHungItem(deviceId: string): boolean {
    return deviceId === 'cylinderPole' || deviceId === 'wallStdHeader'
        || deviceId === 'wallGlassHeader' || deviceId === 'boxdrop';
}

function isDimensionLine(deviceId: string): boolean {
    return deviceId === 'dimensionLine';
}

function isWallChairs(deviceId: string): boolean {
    return deviceId === 'wallChairs'
        || deviceId === 'wallChairsSwivel'
        || deviceId === 'wallChairsStool';
}

function isRoomKitEqx(deviceId: unknown): deviceId is `roomKitEqx${string}` {
    return typeof deviceId === 'string' && deviceId.startsWith('roomKitEqx');
}
