(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function applyRoomEntityToken(item, room, context) {
        if (item.sid === "A") {
            if ('text' in item) {
                room.name = context.sanitize(item.text);
            }

            if ('value' in item) {
                if ((item.value === '1')) {
                    room.unit = 'feet';
                }
                else if (item.value === '0') {
                    room.unit = 'meters'
                }
            }

            if ('b' in item) {
                room.room.roomWidth = item.b / 100;
            }

            if ('c' in item) {
                room.room.roomLength = item.c / 100;
            }

            if ('f' in item) {
                room.room.roomHeight = context.round(item.f / 100);
            }

            if ('e' in item) {
                if (item.e == "0") {
                    room.software = 'webex';
                } else if (item.e == '1') {
                    room.software = 'mtr';
                }
                else if (item.e == '2'){
                    room.software = 'zoomRooms';
                } 
                else if (item.e == '3'){
                    room.software = 'google';
                }
            }

        }
        else if (item.sid === "B") {
            if ('value' in item) {
                let value = item.value;
                let shadeArray = value.split('');


                if (shadeArray[0] == '1') {
                    room.overlaysVisible.cameraCoverage = true;
                } else {
                    room.overlaysVisible.cameraCoverage = false;
                }

                if (shadeArray[1] == '1') {
                    room.overlaysVisible.displayDistanceCoverage = true;
                } else {
                    room.overlaysVisible.displayDistanceCoverage = false;
                }

                if (shadeArray[2] == '1') {
                    room.overlaysVisible.microphoneCoverage = true;
                } else {
                    room.overlaysVisible.microphoneCoverage = false;
                }

                if (shadeArray[3] == '1') {
                    room.overlaysVisible.gridLines = true;
                } else {
                    room.overlaysVisible.gridLines = false;
                }

                if (shadeArray[4] == '1') {
                    room.workspace.addCeiling = true;
                } else {
                    room.workspace.addCeiling = false;
                }

                if (shadeArray[5] == '1') {
                    room.workspace.removeDefaultWalls = true;
                } else {
                    room.workspace.removeDefaultWalls = false;
                }

                if (shadeArray[6] == '1') {
                    room.overlaysVisible.overlayLabels = true;
                } else {
                    room.overlaysVisible.overlayLabels = false;
                }

                if (shadeArray[7] == '1') {
                    room.overlaysVisible.speakerCoverage = true;
                } else {
                    room.overlaysVisible.speakerCoverage = false;
                }

                if (shadeArray[8] === '1') {
                    /* room.workspace.theme = 'christmas'; */
                    room.workspace.theme = 'regular';
                } else {
                    room.workspace.theme = 'regular';
                }


            }

        } else if (item.sid === "C") { /* authorVersion */
            if ('text' in item) {
                room.authorVersion = context.sanitize(item.text);
            }
        }
        else if (item.sid === "L" && 'value' in item) {
            const urlNum = parseInt(item.value, 10);
            if (!isNaN(urlNum)) {
                const visible = !('v' in item && item.v === '0');
                const locked = ('k' in item && item.k === '1');
                if (!room.layers) room.layers = context.getDefaultLayers();

                if (urlNum === 0 || urlNum === 1) {
                    const reservedId = String(urlNum);
                    const reserved = room.layers.find(l => l.layerid === reservedId);
                    if (reserved) {
                        reserved.visible = visible;
                        reserved.locked = locked;
                    }
                } else if (urlNum >= 20) {
                    const layerName = context.sanitize('text' in item ? decodeURIComponent(item.text.replaceAll('+', ' ')) : 'Layer ' + urlNum);
                    let existing = room.layers.find(l => l._urlNum === urlNum);
                    if (existing) {
                        existing.name = layerName;
                        existing.visible = visible;
                        existing.locked = locked;
                    } else {
                        room.layers.push({ name: layerName, visible: visible, locked: locked, layerid: context.randomUUID(), _urlNum: urlNum });
                    }
                }
            }
        }
        else if (item.sid === "H" && 'value' in item) {
            /* H{n}: group geometry; members from item s{n}. */
            const grpUrlNum = parseInt(item.value, 10);
            if (!isNaN(grpUrlNum) && grpUrlNum > 0) {
                context.ensureGroups(room);

                const grpName = context.sanitize(
                    'text' in item
                        ? decodeURIComponent(item.text.replaceAll('+', ' '))
                        : ''
                );

                let grpLayerId = '0';
                if ('ll' in item) {
                    const layerUrlNum = parseInt(item.ll, 10);
                    if (layerUrlNum === 1) {
                        grpLayerId = '1';
                    } else if (layerUrlNum >= 20) {
                        if (!room.layers) room.layers = context.getDefaultLayers();
                        let matchedLayer = room.layers.find(l => l._urlNum === layerUrlNum);
                        if (!matchedLayer) {
                            matchedLayer = { name: 'Layer ' + layerUrlNum, visible: true, locked: false, layerid: context.randomUUID(), _urlNum: layerUrlNum };
                            room.layers.push(matchedLayer);
                        }
                        grpLayerId = matchedLayer.layerid;
                    }
                }

                const grpRotation = ('f' in item) ? (parseInt(item.f, 10) / 10) : 0;
                const grpX = ('x' in item) ? (parseInt(item.x, 10) / 100) : 0;
                const grpY = ('y' in item) ? (parseInt(item.y, 10) / 100) : 0;
                const grpZ = ('z' in item) ? (parseInt(item.z, 10) / 100) : 0;
                const grpW = ('w' in item) ? (parseInt(item.w, 10) / 100) : 0;
                const grpH = ('h' in item) ? (parseInt(item.h, 10) / 100) : 0;

                let existingGroup = room.groups.find(g => g._urlNum === grpUrlNum);
                if (existingGroup) {
                    existingGroup.name = grpName;
                    existingGroup.data_layerId = grpLayerId;
                    existingGroup.rotation = grpRotation;
                    existingGroup.x = grpX;
                    existingGroup.y = grpY;
                    existingGroup.data_zPosition = grpZ;
                    existingGroup.width = grpW;
                    existingGroup.height = grpH;
                } else {
                    room.groups.push({
                        groupid: context.randomUUID(),
                        name: grpName,
                        data_layerId: grpLayerId,
                        x: grpX,
                        y: grpY,
                        width: grpW,
                        height: grpH,
                        rotation: grpRotation,
                        data_zPosition: grpZ,
                        groupMembers: [],
                        _urlNum: grpUrlNum,
                    });
                }
            }
        }
        else if (item.sid === "J" && 'value' in item) {
            const cUrlNum = parseInt(item.value, 10);
            if (!isNaN(cUrlNum) && cUrlNum > 0) {
                context.ensureCustomItems(room);

                const cName = context.sanitize(
                    'text' in item
                        ? decodeURIComponent(item.text.replaceAll('+', ' '))
                        : ''
                );

                let cLayerId = '0';
                if ('ll' in item) {
                    const layerUrlNum = parseInt(item.ll, 10);
                    if (layerUrlNum === 1) {
                        cLayerId = '1';
                    } else if (layerUrlNum >= 20) {
                        if (!room.layers) room.layers = context.getDefaultLayers();
                        let matchedLayer = room.layers.find(l => l._urlNum === layerUrlNum);
                        if (!matchedLayer) {
                            matchedLayer = { name: 'Layer ' + layerUrlNum, visible: true, locked: false, layerid: context.randomUUID(), _urlNum: layerUrlNum };
                            room.layers.push(matchedLayer);
                        }
                        cLayerId = matchedLayer.layerid;
                    }
                }

                const cRotation = ('f' in item) ? (parseInt(item.f, 10) / 10) : 0;
                const cX = ('x' in item) ? (parseInt(item.x, 10) / 100) : 0;
                const cY = ('y' in item) ? (parseInt(item.y, 10) / 100) : 0;
                const cZ = ('z' in item) ? (parseInt(item.z, 10) / 100) : 0;
                const cW = ('w' in item) ? (parseInt(item.w, 10) / 100) : 0;
                const cH = ('h' in item) ? (parseInt(item.h, 10) / 100) : 0;

                let existingCustomItem = room.customItems.find(c => c._urlNum === cUrlNum);
                if (existingCustomItem) {
                    existingCustomItem.name = cName;
                    existingCustomItem.data_layerId = cLayerId;
                    existingCustomItem.rotation = cRotation;
                    existingCustomItem.x = cX;
                    existingCustomItem.y = cY;
                    existingCustomItem.data_zPosition = cZ;
                    existingCustomItem.width = cW;
                    existingCustomItem.height = cH;
                } else {
                    room.customItems.push({
                        customitemid: context.randomUUID(),
                        name: cName,
                        data_layerId: cLayerId,
                        x: cX,
                        y: cY,
                        width: cW,
                        height: cH,
                        rotation: cRotation,
                        data_zPosition: cZ,
                        customItemMembers: [],
                        _urlNum: cUrlNum,
                    });
                }
            }
        }
        else if (item.sid === "D" || item.sid === "E" || item.sid === "F" || item.sid === "G") {
            let roomSurface = {};
            let wall;

            if ('value' in item) {
                if (item.value === '0') {
                    roomSurface.type = 'regular';
                }
                else if (item.value === '1') {
                    roomSurface.type = 'glass';
                }
                else if (item.value === '2') {
                    roomSurface.type = 'window';
                }
            }

            if ('a' in item) {
                if (item.a === '0') {
                    roomSurface.acousticTreatment = false;
                }
                else if (item.a === '1') {
                    roomSurface.acousticTreatment = true;
                }
            }

            if ('b' in item) {
                if (item.b === '0') {
                    roomSurface.door = 'left';
                }
                else if (item.b === '1') {
                    roomSurface.door = 'center';
                }
                else if (item.b === '2') {
                    roomSurface.door = 'right';
                }
            }

            if (item.sid === "D") {
                wall = 'leftwall';
            } else if (item.sid === 'E') {
                wall = 'rightwall';
            } else if (item.sid === 'F') {
                wall = 'videowall';
            } else if (item.sid === 'G') {
                wall = 'backwall';
            }

            room.roomSurfaces[wall] = roomSurface;
        }

    }

    window.VRC.io.shareableUrlState = {
        applyRoomEntityToken: applyRoomEntityToken,
    };
})();
