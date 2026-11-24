/* Image item nodes, equipment labels and composite device geometry. */

/* Click-event target normalizer. Konva fires from the leaf shape, so for compound items (e.g. wdText's inner Text) e.target lacks data_deviceid; walk up the parent chain to the item node. No-op when e.target already has data_deviceid. */
function resolveItemAncestor(node) {
    let n = node;
    while (n && !n.data_deviceid && n !== stage && n !== layerTransform) {
        n = (typeof n.getParent === 'function') ? n.getParent() : null;
    }
    return (n && n.data_deviceid) ? n : node;
}

function computeWdTextKonvaFontSize(dataFontSize) {
    let fs = Number(dataFontSize);
    if (!fs || isNaN(fs) || fs <= 0) fs = 20;
    let heightInMeters = fs * 0.01;
    let heightInCurrentUnit = (unit === 'feet') ? heightInMeters * 3.28084 : heightInMeters;
    let px = heightInCurrentUnit * scale * WDTEXT_CANVAS_FONT_SCALE;
    if (!isFinite(px) || px <= 0) px = 12; /* defensive: before scale is computed */
    return px;
}

/* Convert a Dimension Line data_lineWidth / data_pointerSize (WD pt-like units, 1 unit ≈ 0.01 m) into canvas px × scale, so stroke/arrowhead track zoom + room size like the label glyphs. fallbackValue (the device-def default) covers bad inputs and the pre-scale boot path. */
function computeDimensionLineCanvasPx(dataValue, fallbackValue) {
    let n = Number(dataValue);
    if (!isFinite(n) || n <= 0) n = fallbackValue;
    let extentInMeters = n * 0.01;
    let extentInCurrentUnit = (unit === 'feet') ? extentInMeters * 3.28084 : extentInMeters;
    let px = extentInCurrentUnit * scale;
    if (!isFinite(px) || px <= 0) px = fallbackValue; /* defensive: before scale is computed */
    return px;
}

/* Format a Dimension Line label string: widthInUnit (roomObj.unit) → two decimals + unit suffix ("1.22 m" / "4.00 ft"). Clamps negatives to 0 for clean reads during drags through the origin. */
function formatDimensionMeasurement(widthInUnit, roomUnit) {
    let v = Number(widthInUnit);
    if (!isFinite(v)) v = 0;
    if (v < 0) v = 0;
    const suffix = (roomUnit === 'feet') ? 'ft' : 'm';
    return v.toFixed(2) + ' ' + suffix;
}

/* Repaint a Dimension Line group's children (Rect/Arrow/Label) from its width + data_fontSize/lineWidth/pointerSize. Single source of truth for first paint, the live transform handler, and zoom changes. Children found by name; rect sized to dominate getClientRect so Transformer anchors stay put. */
function updateDimensionLineWidget(group) {
    if (!group || typeof group.findOne !== 'function') return;

    /* Pull attr values from the node, falling back to device defaults when data_* is absent. */
    const deviceDef = allDeviceTypes['dimensionLine'] || {};
    const fs = (group.data_fontSize != null) ? Number(group.data_fontSize) : (deviceDef.default_fontSize || 10);
    const lw = (group.data_lineWidth != null) ? Number(group.data_lineWidth) : (deviceDef.default_lineWidth || 2);
    const ps = (group.data_pointerSize != null) ? Number(group.data_pointerSize) : (deviceDef.default_pointerSize || 10);

    const w = Math.max(1, group.width() || 0);

    /* Convert line/pointer WD units to px via the same `* 0.01 m * scale` pipeline as the font, so glyphs/stroke/arrowhead scale together across room sizes. */
    const labelKonvaFontSize = computeWdTextKonvaFontSize(fs);
    const lwDefault = deviceDef.default_lineWidth || 2;
    const psDefault = deviceDef.default_pointerSize || 10;
    const lwPx = computeDimensionLineCanvasPx(lw, lwDefault);
    const psPx = computeDimensionLineCanvasPx(ps, psDefault);

    /* Rect height = max(arrow extent ≈ pointerWidth+lw, label glyph extent, 30px floor for a generous hit area). */
    const h = Math.max(psPx + lwPx, labelKonvaFontSize * 1.6, 30);
    group.height(h);

    const rect = group.findOne('.dim-rect');
    if (rect) {
        rect.x(0);
        rect.y(0);
        rect.width(w);
        rect.height(h);
    }

    const arrow = group.findOne('.dim-arrow');
    if (arrow) {
        arrow.points([0, h / 2, w, h / 2]);
        arrow.strokeWidth(lwPx);
        arrow.pointerLength(psPx);
        arrow.pointerWidth(psPx);
    }

    const label = group.findOne('.dim-label');
    if (label) {
        const innerText = label.findOne('Text');
        const innerTag = label.findOne('Tag');
        const widthInUnit = w / scale;
        if (innerText) {
            innerText.text(formatDimensionMeasurement(widthInUnit, roomObj.unit));
            innerText.fontSize(labelKonvaFontSize);
            /* Padding scales with font px so the tag's inner whitespace stays a consistent fraction of glyph height across room sizes. */
            innerText.padding(labelKonvaFontSize * LABEL_PADDING_RATIO);
        }
        if (innerTag) {
            /* Tag stroke + corner radius scale with font px like padding; the Tag auto-sizes to its inner Text, so no width/height needed. */
            innerTag.strokeWidth(labelKonvaFontSize * LABEL_TAG_STROKE_RATIO);
            innerTag.cornerRadius(labelKonvaFontSize * LABEL_TAG_CORNER_RATIO);
        }
        /* Center the Label by offsetting half its now-recomputed size. */
        label.x(w / 2);
        label.y(h / 2);
        label.offsetX(label.width() / 2);
        label.offsetY(label.height() / 2);
    }
}

function insertShapeItem(deviceId, groupName, attrs, uuid = '', selectTrNode = false) {

    let hitStrokeWidth = 0; /* px:  allows the user to be close within X pixels to click on shape */
    let updateNode;

    /* scale the attrs to fit grid */
    let pixelX = scale * attrs.x + pxOffset - activeRoomX * scale;
    let pixelY = scale * attrs.y + pyOffset - activeRoomY * scale;

    let insertDevice = {};
    let group;
    let width, height, rotation, data_zPosition, data_vHeight, data_slant, data_tilt;
    let abbrUnit = 'm';  /* abbreviated unit - will be m for meters, f for feet. Inserted in the shape rendering. */

    if (unit === 'feet') {
        abbrUnit = 'ft'
    }


    allNodeShapeGroups.forEach(shapeGroup => {
        if (shapeGroup.name() === allDeviceTypes[deviceId].parentGroup) {
            group = shapeGroup;
        }
    });

    insertDevice = allDeviceTypes[deviceId];
    groupName = group.name();

    /* tables/stageFloors class devices (walls, columns, boxes) route to insertTable instead. */
    if (groupName === 'tables' || groupName === 'stageFloors' || groupName === 'boxes' || groupName === 'rooms') {
        insertTable(insertDevice, groupName, attrs, uuid, selectTrNode)
        return;
    }

    /* each shape gets a unique uuid for tracking.  This UUID is also in the roomObj JSON and not recreated if it exists */
    if (uuid === '') {
        uuid = crypto.randomUUID();
    }
    // else {
    //     updateNode = canvasNodesMap.get(uuid);
    // }

    tr.resizeEnabled(false);

    /* convert mm to meters * scale */
    width = insertDevice.width / 1000 * scale;
    height = insertDevice.depth / 1000 * scale;

    /* EQX wall variants: deepen the footprint by one display depth so the dual-display
     * overlay sits fully IN FRONT of the frame art (the floor-stand art is already deep
     * enough — its display rides within the stand footprint). */
    if (isRoomKitEqx(deviceId) && deviceId !== 'roomKitEqxFS') {
        height = (insertDevice.depth + displayDepth) / 1000 * scale;
    }

    let addHighlight = false;

    /* add circular highlight to any device smaller than sizeToAddOutline. Added after image obj is created */
    if (smallItemsHighlight && insertDevice.width < sizeToAddOultine && insertDevice.depth < sizeToAddOultine) {
        width = sizeToAddOultine / 1000 * scale;
        height = sizeToAddOultine / 1000 * scale;
        addHighlight = true;
    }

    if (unit === 'feet') {
        width = width * 3.28084;
        height = height * 3.28084;
    }

    if ('rotation' in attrs) {
        rotation = attrs.rotation;
    } else {
        rotation = 0;
    }

    /* should move Display calculations here */
    let data_diagonalInches = 0;


    if ('data_diagonalInches' in attrs) {
        data_diagonalInches = attrs.data_diagonalInches;
    }
    else if ('diagonalInches' in insertDevice) {
        data_diagonalInches = insertDevice.diagonalInches;
        attrs.data_diagonalInches = data_diagonalInches;
    }

    if ('data_zPosition' in attrs) {
        data_zPosition = attrs.data_zPosition;
    } else {
        data_zPosition = "";
    }

    if ('data_vHeight' in attrs) {
        data_vHeight = attrs.data_vHeight;
    } else {
        data_vHeight = "";
    }

    if ('data_tilt' in attrs) {
        data_tilt = attrs.data_tilt;
    } else {
        data_tilt = "";
    }

    if ('data_slant' in attrs) {
        data_slant = attrs.data_slant;
    } else {
        data_slant = "";
    }

    /* Diagonal-driven display width; roomKitEqx excluded (fixed frame footprint, overlay drawn by layoutRoomKitEqxChildren). */
    let displayNumber = 1;
    if (groupName === 'displays') {

        if (deviceId === 'displaySngl') {
            displayNumber = 1;
        }
        else if (deviceId.startsWith('displayDbl') || deviceId.startsWith('roomKitEqx')) {
            displayNumber = 2;
        }
        else if (deviceId.startsWith('displayTrpl')) {
            displayNumber = 3;
        }


        if (deviceId === 'display21_9') {
            width = (displayWidth21_9 / diagonalInches21_9) * data_diagonalInches / 1000 * scale * displayNumber;
        }
        else if (deviceId === 'display21_9_2') {
            width = (displayWidth21_9_2 / diagonalInches21_9) * data_diagonalInches / 1000 * scale * displayNumber;
        } else if (deviceId === 'displayCustom') {
            /* Aspect-aware image width: 25.4mm/in x A/sqrt(1+A^2) mm per diagonal inch. */
            const _dcAspect = Number(attrs.data_aspectRatio) || DISCAS_DEFAULT_ASPECT;
            width = (25.4 * _dcAspect / Math.sqrt(1 + _dcAspect * _dcAspect)) * data_diagonalInches / 1000 * scale;
        } else if (/display.*_2$/.test(deviceId)) {
            width = (displayWidth_2 / diagonalInches) * data_diagonalInches / 1000 * scale * displayNumber;
        } else {
            width = (displayWidth / diagonalInches) * data_diagonalInches / 1000 * scale * displayNumber;
        }

        if (deviceId.startsWith('displayScreen')) {
            height = allDeviceTypes['displayScreen'].depth / 1000 * scale;
        }
        else if (!deviceId.startsWith('roomKitEqx')) {
            height = displayDepth / 1000 * scale;  /* height is displayDepth, which is constant regardless of diagnol inches. roomKitEqx width is set in the videoDevices object */
        }



        if (unit === 'feet') {
            width = width * 3.28084;
            if (!deviceId.startsWith('roomKitEqx')) height = height * 3.28084;
        }


    }

    /* convert to upper left pixel position before conversion */
    let cornerXY = findUpperLeftXY({ x: pixelX, y: pixelY, rotation: rotation, width: width, height: height });

    if (updateNode) {
        updateNodeAttributes(updateNode);
        return;
    }

    function updateNodeAttributes(node) {
        node.x(cornerXY.x);
        node.y(cornerXY.y);
        node.width(width);
        node.height(height);
        node.rotation(rotation);


        if ('scaleX' in attrs) {
            node.scaleX = attrs.scaleX;
        };

        if ('scaleY' in attrs) {
            node.scaleX = attrs.scaleX;
        };

        if ('data_diagonalInches' in attrs) {
            node.data_diagonalInches = data_diagonalInches;
        }

        node.data_certifiedDisplayIndex = (attrs.data_certifiedDisplayIndex != null) ? attrs.data_certifiedDisplayIndex : null;

        /* displayCustom DISCAS inputs (absent = standard default). */
        node.data_percentElementHeight = (attrs.data_percentElementHeight != null) ? attrs.data_percentElementHeight : null;
        node.data_aspectRatio = (attrs.data_aspectRatio != null) ? attrs.data_aspectRatio : null;
        node.data_eyeLevel = (attrs.data_eyeLevel != null) ? attrs.data_eyeLevel : null;

        /* Speaker Reach inputs (absent = device default). */
        SPEAKER_REACH_ATTRS.forEach(k => { node[k] = (attrs[k] != null) ? attrs[k] : null; });

        if ('data_zPosition' in attrs && !(attrs.data_zPosition === '')) {
            node.data_zPosition = data_zPosition;
        }

        if ('data_vHeight' in attrs && attrs.data_vHeight != '') {
            node.data_vHeight = data_vHeight;
        }

        if ('data_tilt' in attrs && attrs.data_tilt != '') {
            node.data_tilt = data_tilt;
        }

        if ('data_slant' in attrs && attrs.data_slant != '') {
            node.data_slant = data_slant;
        }

        if ('data_labelField' in attrs && attrs.data_labelField.trim() !== '{}') {
            node.data_labelField = attrs.data_labelField;
        }

        if (attrs.data_fovHidden) {
            node.data_fovHidden = attrs.data_fovHidden;
        }

        if (attrs.data_audioHidden) {
            node.data_audioHidden = attrs.data_audioHidden;
        }

        if (attrs.data_dispDistHidden) {
            node.data_dispDistHidden = attrs.data_dispDistHidden;
        }

        if ('data_role' in attrs) {
            node.data_role = attrs.data_role; /* data_role.value & data_role.index */
        }

        if ('data_color' in attrs) {
            node.data_color = attrs.data_color; /* data_color.value & data_color.index */
        }


        if ('data_mount' in attrs) {
            node.data_mount = attrs.data_mount; /* data_mount.value & data_mount.index */
        }

        node.data_layerId = ('data_layerId' in attrs && attrs.data_layerId) ? attrs.data_layerId : '0';
        applyLayerStateToNode(node, node.data_layerId);

        /* Group / CustomItem membership */
        node.data_groupId = attrs.data_groupId || null;
        node.data_customItemId = attrs.data_customItemId || null;

        /* Defensive mirrors: these devices render via insertTable(), but the four-place rule keeps both writers in sync for any future Image-rendered device adopting these attrs. */
        node.data_fill = attrs.data_fill || null;
        node.data_opacity = (attrs.data_opacity == null) ? null : Number(attrs.data_opacity);
        node.data_fontSize = (attrs.data_fontSize == null) ? null : Number(attrs.data_fontSize);
        node.data_lineWidth = (attrs.data_lineWidth == null) ? null : Number(attrs.data_lineWidth);
        node.data_pointerSize = (attrs.data_pointerSize == null) ? null : Number(attrs.data_pointerSize);
        node.data_chairSpacing = (attrs.data_chairSpacing == null) ? null : Number(attrs.data_chairSpacing);

        node.data_radius2 = (attrs.data_radius2 == null) ? null : Number(attrs.data_radius2);

        node.data_lineType = attrs.data_lineType || null;

        node.data_customWindows = attrs.data_customWindows ? structuredClone(attrs.data_customWindows) : null;

        node.data_gridWidth = (attrs.data_gridWidth == null) ? null : Number(attrs.data_gridWidth);
        node.data_firstGridWidth = (attrs.data_firstGridWidth == null) ? null : Number(attrs.data_firstGridWidth);
        node.data_firstGridLength = (attrs.data_firstGridLength == null) ? null : Number(attrs.data_firstGridLength);
        node.data_gridLength = (attrs.data_gridLength == null) ? null : Number(attrs.data_gridLength);

        /* boxRoomPart per-room default-walls config — defensive mirror. */
        node.data_roomSurfaces = attrs.data_roomSurfaces ? structuredClone(attrs.data_roomSurfaces) : null;
        node.data_workspace = attrs.data_workspace ? structuredClone(attrs.data_workspace) : null;
        node.data_software = attrs.data_software || null;
        node.data_roomHeight = attrs.data_roomHeight || null;
        node.data_roomNotes = attrs.data_roomNotes || null;

        if ('name' in insertDevice) {
            node.name(insertDevice.name);
        }

        if ('opacity' in insertDevice) {
            node.opacity(insertDevice.opacity);
        }

        /* EQX composite: (re)build the Group children now that width/height/diagonal are set. */
        if (isRoomKitEqx(deviceId) && typeof node.getChildren === 'function') {
            layoutRoomKitEqxChildren(node);
        }

    }

    const imageObjOnLoad = function (imageObj) {
        let imageItem;
        if (isRoomKitEqx(deviceId)) {
            /* EQX composite: Group with fixed-footprint base art + diagonal-driven dual-display
             * overlay; children built by layoutRoomKitEqxChildren() from updateNodeAttributes(). */
            imageItem = new Konva.Group({
                x: cornerXY.x,
                y: cornerXY.y,
                width: width,
                height: height,
                id: uuid,
                draggable: true,
                rotation: rotation,
            });
            imageItem.data_eqxBaseImage = imageObj;
        } else {
            imageItem = new Konva.Image({
                x: cornerXY.x,
                y: cornerXY.y,
                image: imageObj,
                width: width,
                height: height,
                id: uuid,
                draggable: true,
                rotation: rotation,
                /* Match the global perf flag: Image defaults perfectDrawEnabled=true, but stroked images then buffer at zoomed size (multi-select redraw cost scales with zoom^2). */
                perfectDrawEnabled: perfectDrawEnabled,
            });

            imageItem.hitStrokeWidth(hitStrokeWidth); /* don't need to be close to the image to be selected */
        }

        imageItem.data_deviceid = deviceId;

        updateNodeAttributes(imageItem);

        imageItem.on('dragend', function imageItemOnDragEnd() {
            endGroupDragFollow();
            endCustomItemDragFollow();
            /* Drift diagnostic runs BEFORE the bundle early-return so bundle drags are still measured (the early-return only skips single-item cleanup + canvasToJson, which bundles defer to stage mouseup). */
            endDriftCheck('imageItem.dragend');
            if (trNodesLength > 1) return;
            allGuideLines.forEach(guideLine => {
                guideLine.destroy();
            });

            allGuideLines = [];

            canvasToJson();
        });



        imageItem.on('dragstart', function imageItemOnDragStart(e) {
            /* Capture the pre-drag snapshot for group/customItem follow BEFORE Konva advances the target (see tblWallFlr.on('dragstart')). */
            if (e.target.data_groupId) {
                beginGroupDragFollow(e.target);
            }
            if (e.target.data_customItemId) {
                beginCustomItemDragFollow(e.target);
            }
            /* Opt-in drift diagnostic — see beginDriftCheck() docstring. */
            beginDriftCheck('imageItem.dragstart', e.target);
        });

        imageItem.on('dragmove', function imageItemOnDragMove(e) {

            if (isAllCoverageGroupHidden) return;

            snapCenterToIncrement(imageItem);

            snapToGuideLines(e);


            updateShading(imageItem);


            /* in case the dragged item is not the tr.node, make it the tr.node */

            if (!tr.nodes().includes(e.target)) {
                if (e.target.data_groupId || e.target.data_customItemId) {
                    /* Bundle member dragged solo — select the whole bundle, not just this item. */
                    tr.nodes([e.target]);
                    expandSelectionForGroups();
                } else {
                    tr.nodes([e.target]);
                    /* tables and other objects maybe resizable. */
                    if (isResizableParentGroup(e.target)) {
                        resizeTableOrWall();
                    } else {
                        tr.resizeEnabled(false);
                    }
                }
                enableCopyDelBtn();
            }

            if (e.target.attrs.id) {
                if (tr.nodes().length === 1) {
                    updateFormatDetails(e, true);
                }
            }

            /* Drag the rest of any Group/CustomItem bundle along. Group follower runs first; the CustomItem follower's guard avoids double-shifting siblings already moved. */
            followGroupDragFromMember(imageItem);
            followCustomItemDragFromMember(imageItem);
        });

        imageItem.on('mousedown touchstart', function imageItemOnMouseDownTouchstart(e) {

            if (panScrollableOn || isSelectingTwoPointsOn || movingBackgroundImage || isWallBuilderOn || isWallWriterOn2 || isPolyBuilderOn) {
                e.evt.preventDefault();
                return;
            }


            updateShading(imageItem);
            clickedOnItemId = imageItem.id();
        });

        imageItem.on('mouseup touchend', function imageItemMouseUpTouchend(e) {


            clickedOnItemId = '';

            let overlapItemOutlines = layerTransform.find('#overlapItemOutline');


            overlapItemOutlines.forEach(overlapItemOutline => {

                overlapItemOutline.data_dragNode.data_zPosition = overlapItemOutline.data_dragItem_zPosition;

                overlapItemOutline.data_dragItem.data_zPosition = overlapItemOutline.data_dragItem_zPosition;

                overlapItemOutline.destroy();

            });
        });

        imageItem.on('transform', function imageItemOnTrasform() {

            if (isAllCoverageGroupHidden) return;

            updateShading(imageItem);
        });


        /* add the shape to the layer */
        group.add(imageItem);

        updateShading(imageItem);

        if (selectTrNode) {

            tr.nodes([imageItem]);
            enableCopyDelBtn();
            /* add delay before updateFormatDetails to give time for object to be inserted and roomObj JSON to be updated */
            setTimeout(() => {
                updateFormatDetails(uuid)
            }, 500);
        }

        /* on insert and refresh of the page, make sure person is over the chair. */
        if (imageItem.data_deviceid.startsWith('person')) {
            imageItem.moveToTop();
        }

        if (imageItem.data_deviceid.startsWith('chair') || imageItem.data_deviceid.startsWith('plant') || imageItem.data_deviceid.startsWith('door') || imageItem.data_deviceid.startsWith('pouf')) {
            imageItem.zIndex(0);
        }

        if (allDeviceTypes[imageItem.data_deviceid].parentGroup === 'videoDevices') {
            if (imageItem.data_deviceid.startsWith('ptz')) {
                imageItem.moveToTop();
            } else {
                imageItem.zIndex(0);
            }
        }

        /* only add labels to Video Devices and Microphones, or devices that have labels */
        if (groupName === 'videoDevices' || groupName === 'microphones' || 'data_labelField' in attrs) {

            if (isCiscoInventoryDevice(deviceId)) {
                addLabel(imageItem, attrs, true);
            }
            else if (attrs.data_labelField) {
                addLabel(imageItem, attrs);
            }

        }

        canvasNodesMap.set(imageItem.id(), imageItem);
    };


    if (addHighlight) {
        createHighlightImage(deviceId, imageObjOnLoad);
    } else {
        getCachedImage(VRC.items.imageUrl(insertDevice.topImage), imageObjOnLoad);
    }

    /* add coverage for cameras */
    if ('wideHorizontalFOV' in insertDevice) {

        let groupFov = new Konva.Group({
            id: 'fov~' + uuid,
            x: pixelX,
            y: pixelY,
            listening: false,
            rotation: 0,
            name: 'shading_group',
        })

        /* Index coverage node for O(1) lookup in updateShading() / applyLayerStateToCoverageNodes(). */
        canvasNodesMap.set('fov~' + uuid, groupFov);

        if (attrs.data_fovHidden) {
            groupFov.visible(false);
        } else {
            groupFov.visible(true);
        }

        let teleAngle;
        /* teleFullWidth is for multi-lense devices like the Quad Camera were the combined teleAngle equals the wide FOV. */
        if (insertDevice.teleFullWidth) {
            teleAngle = insertDevice.wideHorizontalFOV;
        } else {
            teleAngle = insertDevice.teleHorizontalFOV;
        }

        /* Show narrow field of FOV based on field view for the ptz 4k camera when  */
        if ('data_role' in attrs && attrs.data_role && (attrs.data_role.value.startsWith('extended_reach') || attrs.data_role.value.startsWith('presentertrack') || attrs.data_role.value === 'virtualLens')) {
            insertDevice = { ...insertDevice, ...insertDevice[attrs.data_role.value] };
            teleAngle = insertDevice[attrs.data_role.value].teleHorizontalFOV;
        }

        let onePersonCrop = defaultOnePersonCrop;
        let twoPersonCrop = defaultTwoPersonCrop;

        if (unit == 'feet') {
            /*  feet  */
            twoPersonCrop = twoPersonCrop * 3.28084;
            onePersonCrop = onePersonCrop * 3.28084;
        }


        let onePersonDistance = (insertDevice.onePersonDistance * (roomObj.unit === 'feet' ? 3.28084 : 1)) || getDistanceA(insertDevice.teleHorizontalFOV / 2, onePersonCrop / 2) * insertDevice.onePersonZoom;

        let twoPersonDistance = (insertDevice.twoPersonDistance * (roomObj.unit === 'feet' ? 3.28084 : 1)) || getDistanceA(insertDevice.teleHorizontalFOV / 2, twoPersonCrop / 2) * insertDevice.twoPersonZoom;

        let gradientRatio = onePersonDistance / twoPersonDistance;

        let gradientStop1 = gradientRatio * 0.9;

        let gradientStop2 = gradientRatio * 1.1;

        let onePersonCropColor = "#8FBC8B";
        let twoPersonCropColor = "#87aeed";

        let wideFOV = new Konva.Wedge({
            /* x and y should be tracked in the group only */
            radius: twoPersonDistance * scale * 1.3,
            angle: insertDevice.wideHorizontalFOV,
            fill: 'yellow',
            stroke: 'black',
            strokeWidth: 1,
            name: 'wFOV-' + deviceId + '-' + groupName,
            rotation: -insertDevice.wideHorizontalFOV / 2 + 90,
            opacity: 0.1,
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
        });



        let teleTwoPersonFOV = new Konva.Wedge({
            /* x and y should be tracked in the group only */
            opacity: 0.55,
            radius: twoPersonDistance * scale,
            angle: teleAngle,
            stroke: '#0000004D',
            strokeWidth: 1,
            name: 'singleTeleFOV' + deviceId + '-' + groupName,
            rotation: 0 - teleAngle / 2 + 90,
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,

            fillRadialGradientStartPoint: { x: 0, y: 0 },
            fillRadialGradientStartRadius: 0,
            fillRadialGradientEndPoint: { x: 0, y: 0 },
            fillRadialGradientEndRadius: twoPersonDistance * scale,
            fillRadialGradientColorStops: [0, onePersonCropColor, gradientStop1, onePersonCropColor, gradientStop2, twoPersonCropColor, 1, twoPersonCropColor + '64'],

        });

        let txtTwoPersonFov = new Konva.Text({
            x: -1000,
            y: twoPersonDistance * scale - 15,
            width: 2000,
            text: '2 person zoom: ' + twoPersonDistance.toFixed(1) + ' ' + abbrUnit + ' to camera',
            fontSize: 12,
            fill: '#6495ED',
            padding: 3,
            align: 'center',
        });

        let teleOnePersonFOV = new Konva.Wedge({
            /* x and y should be tracked in the group only */
            opacity: 0.3,
            radius: onePersonDistance * scale,
            angle: teleAngle,
            stroke: '#0000004D',
            strokeWidth: 1,
            name: 'singleTeleFOV' + deviceId + '-' + groupName,
            rotation: -teleAngle / 2 + 90,
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
        });

        let txtOnePersonFov = new Konva.Text({
            x: -1000,
            y: onePersonDistance * scale - 15,
            width: 2000,
            text: '1 person zoom: ' + onePersonDistance.toFixed(1) + ' ' + abbrUnit + ' to camera',
            fontSize: 12,
            fill: '#023020',
            padding: 3,
            align: 'center',
        });

        /* multiLens shows multiple lens ranges on the outside for Room Bar Pro and Board Pros*/
        if ('multiLensReach' in insertDevice) {

            insertDevice.multiLensReach.forEach((lensReach, index) => {

                let gradientRatio = lensReach.onePersonDistance / lensReach.twoPersonDistance;

                let gradientStop1 = gradientRatio * 0.9;

                let gradientStop2 = gradientRatio * 1.1;

                let twoPersonDistMultiLens = lensReach.twoPersonDistance * scale * (roomObj.unit === 'feet' ? 3.28084 : 1)

                let teleMultiTwoPersonFOV = new Konva.Wedge({
                    /* x and y should be tracked in the group only */
                    opacity: 0.55,
                    radius: twoPersonDistMultiLens,
                    angle: lensReach.teleAngle,
                    stroke: '#8989894D',
                    strokeWidth: 0.5,
                    name: 'singleMutliLensTeleFOV-' + index + '-' + deviceId + '-' + groupName,
                    rotation: lensReach.rotation,
                    listening: false,
                    perfectDrawEnabled: perfectDrawEnabled,
                    fillRadialGradientStartPoint: { x: 0, y: 0 },
                    fillRadialGradientStartRadius: 0,
                    fillRadialGradientEndPoint: { x: 0, y: 0 },
                    fillRadialGradientEndRadius: twoPersonDistMultiLens,
                    fillRadialGradientColorStops: [0, onePersonCropColor, gradientStop1, onePersonCropColor, gradientStop2, twoPersonCropColor, 1, twoPersonCropColor + '64'],
                });

                groupFov.add(teleMultiTwoPersonFOV.clone());

            })
        };


        /* make the ptz4k more closely match hte Workspace Designer limit, and only show green */
        if ((deviceId.startsWith('ptz')) && onePersonDistance === 0) {
            teleTwoPersonFOV.fillRadialGradientColorStops([0, onePersonCropColor, gradientStop2, onePersonCropColor, 1, onePersonCropColor + '64'])
            wideFOV.radius(twoPersonDistance * scale * 1.3 * 2);

        }


        if (!(deviceId.startsWith('ptz'))) {
            groupFov.add(txtOnePersonFov);
            groupFov.add(txtTwoPersonFov);
        }


        groupFov.add(teleOnePersonFOV);
        groupFov.add(wideFOV);
        groupFov.add(teleTwoPersonFOV);
        cameraCoverage.add(groupFov);

    }


    if ('micRadius' in insertDevice) {

        let groupAudioShading = new Konva.Group({
            id: 'audio~' + uuid,
            x: pixelX,
            y: pixelY,
            listening: false,
            rotation: 0,
            name: 'shading_group',
        })

        canvasNodesMap.set('audio~' + uuid, groupAudioShading);

        if (attrs.data_audioHidden) {
            groupAudioShading.visible(false);
        } else {
            groupAudioShading.visible(true);
        }

        let micRadius = insertDevice.micRadius / 1000 * scale;

        let lblMicRadius = insertDevice.micRadius / 1000;

        if (unit === 'feet') {
            micRadius = micRadius * 3.28084;
            lblMicRadius = lblMicRadius * 3.28084;
        }

        let audioShadingLine = new Konva.Wedge({
            /* x and y should be tracked in the group only */
            radius: micRadius,
            angle: insertDevice.micDeg,
            name: 'audio-' + deviceId + '-' + groupName,
            rotation: 90 - insertDevice.micDeg / 2,
            opacity: 0.3,
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
            opacity: 0.3,
            stroke: '#00000080',
            strokeWidth: 1,
        });

        /* audioShadingLine & audioShadingShade combine to form the coverage */
        let audioShadingShade = new Konva.Wedge({
            /* x and y should be tracked in the group only */
            radius: micRadius * 1.2,
            angle: insertDevice.micDeg,
            stroke: '',
            strokeWidth: 3,
            name: 'audio-' + deviceId + '-' + groupName,
            rotation: 90 - insertDevice.micDeg / 2,
            opacity: 0.3,
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
            opacity: 0.3,
            fillRadialGradientStartPoint: { x: 0, y: 0 },
            fillRadialGradientStartRadius: 0,
            fillRadialGradientEndPoint: { x: 0, y: 0 },
            fillRadialGradientEndRadius: micRadius * 1.2,
            fillRadialGradientColorStops: [0, 'purple', 0.6, '#800080EE', 0.8, '#80008088', 1, '#80008000'],
        });


        let txtAudio = new Konva.Text({
            x: -1000,
            y: micRadius - 10,
            width: 2000,
            text: lblMicRadius.toFixed(1) + ' ' + abbrUnit + ' from mic',
            fontSize: 12,
            fill: 'purple',
            padding: 3,
            align: 'center',
        });

        groupAudioShading.add(audioShadingLine);
        groupAudioShading.add(audioShadingShade);
        groupAudioShading.add(txtAudio);
        microphoneCoverage.add(groupAudioShading);
    }

    if ('speakerRadius' in insertDevice && 'speakerDeg' in insertDevice) {


        let groupSpeakerCoverage = new Konva.Group({
            id: 'speaker~' + uuid,
            x: pixelX,
            y: pixelY,
            listening: false,
            rotation: 0,
            name: 'shading_group',
        })

        canvasNodesMap.set('speaker~' + uuid, groupSpeakerCoverage);

        if (attrs.data_speakerHidden) {
            groupSpeakerCoverage.visible(false);
        } else {
            groupSpeakerCoverage.visible(true);
        }

        /* Per-item Speaker Reach settings (test-mode feature) override the device spec;
         * speakerComputeGeometry returns the drawn radius/deg in the CURRENT unit. */
        const spkGeom = speakerComputeGeometry({ ...attrs, data_deviceid: deviceId });
        let speakerRadius = spkGeom.radius * scale;
        let speakerDeg = spkGeom.deg;
        let lblSpeakerRadius = spkGeom.radius;

        let innerRadius = 0;

        /* millimeters, like speakerRadius */
        if ('innerSpeakerRadius' in insertDevice) {
            innerRadius = insertDevice.innerSpeakerRadius / 1000 * scale;
            if (unit === 'feet') {
                innerRadius = innerRadius * 3.28084;
            }
        }

        let speakerShadingLine = new Konva.Arc({
            /* x and y should be tracked in the group only */
            innerRadius: innerRadius,
            outerRadius: speakerRadius,
            angle: speakerDeg,
            name: 'speaker-' + deviceId + '-' + groupName,
            rotation: 90 - speakerDeg / 2,
            opacity: 0.3,
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
            opacity: 0.3,
            stroke: '#96969680',
            strokeWidth: 1,
        });

        /* audioShadingLine & audioShadingShade combine to form the coverage */
        let speakerShadingShade = new Konva.Arc({
            /* x and y should be tracked in the group only */
            innerRadius: innerRadius,
            outerRadius: speakerRadius * 1.2,
            angle: speakerDeg,
            strokeWidth: 3,
            name: 'speaker-' + deviceId + '-' + groupName,
            rotation: 90 - speakerDeg / 2,
            opacity: 0.3,
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
            opacity: 0.3,
            fillRadialGradientStartPoint: { x: 0, y: 0 },
            fillRadialGradientStartRadius: 0,
            fillRadialGradientEndPoint: { x: 0, y: 0 },
            fillRadialGradientEndRadius: speakerRadius * 1.2,
            fillRadialGradientColorStops: [0, 'blue', 0.6, '#001c80ee', 0.8, '#02629da8', 1, 'rgba(36, 0, 128, 0)'],

        });


        let txtSpeaker = new Konva.Text({
            x: -1000,
            y: speakerRadius - 10,
            width: 2000,
            text: lblSpeakerRadius.toFixed(1) + ' ' + abbrUnit + ' from mic',
            fontSize: 12,
            fill: 'purple',
            padding: 3,
            align: 'center',
        });

        groupSpeakerCoverage.add(speakerShadingLine);
        groupSpeakerCoverage.add(speakerShadingShade);
        // groupSpeakerCoverage.add(txtSpeaker);
        speakerCoverage.add(groupSpeakerCoverage);
    }




    /* DISCAS coverage rides the standard dispDist~ group (image centered on origin, viewers +y) so drag-follow, toggles, and layer hiding apply unchanged. */
    if (deviceId === 'displayCustom') {

        const dg = discasComputeGeometry(attrs);
        const halfPx = (dg.iw * scale) / 2;
        const cvPx = dg.cv * scale;
        const fvPx = dg.fv * scale;
        const TAN30 = Math.tan(Math.PI / 6);
        const SIN60 = Math.sin(Math.PI / 3);
        const apexY = halfPx * TAN30; /* depth where the two 60-deg edge lines cross */
        const nearY = Math.max(cvPx, apexY);

        /* Far boundary = TWO FV arcs centered on the image EDGES (not one center arc), so every conforming viewer is within FV of both edges — see CLAUDE.md "Custom Reach Display". */
        const xFar = -halfPx + SIN60 * fvPx;  /* right-far corner x (left-far is the mirror) */
        const yFar = 0.5 * fvPx;
        const yCross = Math.sqrt(Math.max(0, fvPx * fvPx - halfPx * halfPx)); /* two-arc crease on the centerline */
        const xNear = Math.max(0, nearY / TAN30 - halfPx);
        const hasArea = fvPx > halfPx && yCross > nearY;

        let groupItemDisplayDistance = new Konva.Group({
            id: 'dispDist~' + uuid,
            x: pixelX,
            y: pixelY,
            listening: false,
            rotation: 0,
            name: 'shading_group',
        });

        canvasNodesMap.set('dispDist~' + uuid, groupItemDisplayDistance);
        groupItemDisplayDistance.visible(!attrs.data_dispDistHidden);

        /* Area of conformance: closest line -> up the left 60-deg boundary -> right-edge FV arc to the
         * centerline crease -> left-edge FV arc -> down the right boundary. */
        const discasConformance = new Konva.Shape({
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
            opacity: 0.5,
            fill: '#0080004d',
            stroke: '#96969680',
            strokeWidth: 2,
            name: 'shading_group',
            sceneFunc: (context, shape) => {
                if (!hasArea) return;
                /* angles measured from each arc's own center (the image edge) */
                const aFL = Math.atan2(yFar, -xFar - halfPx);      /* left-far corner, from right edge */
                const aCrossR = Math.atan2(yCross, -halfPx);       /* crease, from right edge */
                const aCrossL = Math.atan2(yCross, halfPx);        /* crease, from left edge */
                const aFR = Math.atan2(yFar, xFar + halfPx);       /* right-far corner, from left edge */
                context.beginPath();
                context.moveTo(-xNear, nearY);
                context.lineTo(-xFar, yFar);
                context.arc(halfPx, 0, fvPx, aFL, aCrossR, true);  /* arc centered on the RIGHT image edge */
                context.arc(-halfPx, 0, fvPx, aCrossL, aFR, true); /* arc centered on the LEFT image edge */
                context.lineTo(xNear, nearY);
                context.closePath();
                context.fillStrokeShape(shape);
            },
        });
        discasConformance.getSelfRect = function () {
            const xMax = Math.max(xFar, halfPx);
            return { x: -xMax, y: 0, width: 2 * xMax, height: Math.max(yCross, yFar) + 4 };
        };

        /* Construction lines per the CTS plan-view drawing: the two 60-deg lines drawn from each
         * image edge toward the opposite side, and (BDM) the closest-viewer line. */
        const discasConstruction = new Konva.Shape({
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
            opacity: 0.6,
            stroke: '#96969680',
            strokeWidth: 1,
            dash: [6, 4],
            name: 'shading_group',
            sceneFunc: (context, shape) => {
                if (fvPx <= 0) return;
                context.beginPath();
                context.moveTo(-halfPx, 0);
                context.lineTo(xFar, yFar);
                context.moveTo(halfPx, 0);
                context.lineTo(-xFar, yFar);
                if (cvPx > 0) {
                    const xCv = Math.max(xNear, 0.5);
                    context.moveTo(-xCv, cvPx);
                    context.lineTo(xCv, cvPx);
                }
                context.strokeShape(shape);
            },
        });
        discasConstruction.getSelfRect = discasConformance.getSelfRect;

        groupItemDisplayDistance.add(discasConformance);
        groupItemDisplayDistance.add(discasConstruction);
        displayDistanceCoverage.add(groupItemDisplayDistance);

    }
    /* Add shading lines for a display */
    else if (data_diagonalInches > 0) {

        let groupItemDisplayDistance = new Konva.Group({
            id: 'dispDist~' + uuid,
            x: pixelX,
            y: pixelY,
            listening: false,
            rotation: 0,
            name: 'shading_group',
        })

        canvasNodesMap.set('dispDist~' + uuid, groupItemDisplayDistance);



        if (attrs.data_dispDistHidden) {
            groupItemDisplayDistance.visible(false);
        } else {
            groupItemDisplayDistance.visible(true);
        }
        groupItemDisplayDistance.visible(true);

        let widthRatio = 1 * displayNumber;
        let diagonalUnit = data_diagonalInches / 12;

        if (unit === 'meters') {
            diagonalUnit = diagonalUnit / 3.28084;
        }

        let xc1 = -diagonalUnit * scale * widthRatio;
        let distance1 = diagonalUnit * scale;
        let distance1unit = diagonalUnit;
        let xc2 = diagonalUnit * scale * widthRatio;

        let angle = 145;
        if (deviceId === 'display21_9') {
            distance1 = distance1 * 0.8;
            distance1unit = distance1unit * 0.8;
        }


        let outerRadius = distance1 * 3.2;

        if (displayNumber > 1) {
            outerRadius = distance1 * 3.65;
            angle = 138;
        }

        if ('data_role' in attrs && !attrs.data_role.value.startsWith('single')) {
            outerRadius = distance1 * 3.65;
        }




        let displayDistanceWedge1 = new Konva.Arc({
            /* x and y should be tracked in the group only */
            innerRadius: distance1,
            outerRadius: outerRadius,
            angle: angle,
            rotation: (90 - angle / 2),
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
            opacity: 0.5,
            stroke: '#96969680',
            strokeWidth: 2,
            name: 'shading_group',
            fill: '#0080004d',
            visibile: true,
        });

        /* audioShadingLine & audioShadingShade combine to form the coverage */
        let displayCoverage4x = new Konva.Arc({
            /* x and y should be tracked in the group only */
            innerRadius: outerRadius,
            outerRadius: distance1 * 4,
            angle: angle,
            rotation: (90 - angle / 2),
            opacity: 0.3,
            listening: false,
            perfectDrawEnabled: perfectDrawEnabled,
            opacity: 0.6,
            fillRadialGradientStartPoint: { x: 0, y: 0 },
            fillRadialGradientStartRadius: distance1 * 3.2,
            fillRadialGradientEndPoint: { x: 0, y: 0 },
            fillRadialGradientEndRadius: distance1 * 4,
            fillRadialGradientColorStops: [0, '#00805a4d', 1, 'rgba(0, 124, 128, 0.18)'],
            name: 'displayCoverage4x',

        });

        groupItemDisplayDistance.add(displayCoverage4x);
        groupItemDisplayDistance.add(displayDistanceWedge1);
        displayDistanceCoverage.add(groupItemDisplayDistance);

        if (document.getElementById('showDisplayCoverage4x').checked === true) {
            displayCoverage4x.show();
        } else {
            displayCoverage4x.hide();
        }


    }

    /* Coverage/label nodes are created after the first applyLayerStateToNode — re-apply so hidden layers also hide them. */
    const insertedNode = stage.findOne('#' + uuid);
    if (insertedNode) {
        const _layer = getLayerById(insertedNode.data_layerId || '0');
        applyLayerStateToCoverageNodes(insertedNode, _layer ? _layer.visible : true);
    }

}

function updateLabel(node, attrs) {
    let label = stage.findOne('#label~' + node.id())
    let text;
    let textCandidate = '';

    node.data_labelField = attrs.data_labelField;

    if ('data_labelField' in attrs) {
        textCandidate = attrs.data_labelField.replace(/{.*?}/g, '');
        if (textCandidate) {
            text = textCandidate;
        }
    }

    if (label && (textCandidate.trim() === '' || textCandidate.trim() === '{}')) {
        label.destroy();
    } else if (label && textCandidate) {

        let children = label.getChildren();


        children.forEach(child => {
            if (child instanceof Konva.Text) {
                child.text(text);
            }
        });


    } else if (textCandidate) {
        addLabel(node, attrs);
    }

}

function addLabel(node, attrs, alwaysLabel = false) {
    let text = node.name();
    let textCandidate = '';

    if ('data_labelField' in attrs) {
        textCandidate = attrs.data_labelField.replace(/{.*?}/g, '');
        if (textCandidate) {
            text = textCandidate;
        }
    }

    if (textCandidate === '' && !alwaysLabel) return

    let fontSize = 10;

    let boundingBox = node.getClientRect();
    let center = getNodeCenter(node);
    let bottomY = center.y + boundingBox.height / 2 * (100 / zoomValue);
    let centerX = center.x;

    const labelTip = new Konva.Label({
        x: centerX,
        y: bottomY,
        opacity: 0.85,
        id: 'label~' + node.id(),
        name: 'labelText',
        listening: false,
    });

    canvasNodesMap.set('label~' + node.id(), labelTip);

    labelTip.add(
        new Konva.Tag({
            fill: 'black',
            stroke: 'darkgrey',
            strokeWidth: 0.5,
            pointerDirection: 'up',
            pointerWidth: 10,
            pointerHeight: 10,
            lineJoin: 'round',
            shadowColor: 'black',
            shadowBlur: 7,
            shadowOffsetX: 5,
            shadowOffsetY: 5,
            shadowOpacity: 0.5,
            cornerRadius: 2,
        })
    );

    labelTip.add(
        new Konva.Text({
            text: text,
            fontSize: fontSize,
            padding: 5,
            fill: 'white'
        })
    );

    overlayLabels.add(labelTip);

    /* If the parent item is in a hidden VRC layer, hide the label too. */
    if (isItemInHiddenLayer(node)) {
        labelTip.visible(false);
    }

}

function moveLabel(imageItem, labelTip) {
    let boundingBox = imageItem.getClientRect();
    let center = getNodeCenter(imageItem);
    let bottomY = center.y + boundingBox.height / 2 * (100 / zoomValue);
    let centerX = center.x;

    labelTip.x(centerX);
    labelTip.y(bottomY);
}

/* Chair-on-center spacing for a wallChairs row in `unit`: item.data_chairSpacing if a finite >0 value, else the default (2.35 ft / 0.716 m). Guards against divide-by-zero from hand-edited input. */
function getChairSpacing(item, unit) {
    unit = unit || roomObj.unit;
    if (item && item.data_chairSpacing != null) {
        const v = Number(item.data_chairSpacing);
        if (isFinite(v) && v > 0) return v;
    }
    return (unit === 'meters') ? DEFAULT_CHAIR_SPACING_METERS : DEFAULT_CHAIR_SPACING_FEET;
}

/* Clamp chair spacing to the MIN/MAX_CHAIR_SPACING_* bounds (caller must pass a finite positive value). */
function clampChairSpacing(value, unit) {
    unit = unit || roomObj.unit;
    const min = (unit === 'meters') ? MIN_CHAIR_SPACING_METERS : MIN_CHAIR_SPACING_FEET;
    const max = (unit === 'meters') ? MAX_CHAIR_SPACING_METERS : MAX_CHAIR_SPACING_FEET;
    if (value < min) return min;
    if (value > max) return max;
    return value;
}

function getWallChairsImageSrc(deviceId) {
    const cfg = WALL_CHAIRS_IMAGE_CONFIG[deviceId] || WALL_CHAIRS_IMAGE_CONFIG['wallChairs'];
    return cfg.src;
}

function getWallChairsImageRotation(deviceId) {
    const cfg = WALL_CHAIRS_IMAGE_CONFIG[deviceId] || WALL_CHAIRS_IMAGE_CONFIG['wallChairs'];
    return cfg.rotation || 0;
}

/* Per-variant anisotropic render scale (see WALL_CHAIRS_IMAGE_CONFIG): returns { across, along } finite >0, defaulting
 * to {1,1}. Accepts undefined/null → {1,1}, a number → {s,s}, or { across, along } (each invalid field → 1). */
function getWallChairsImageScale(deviceId) {
    const cfg = WALL_CHAIRS_IMAGE_CONFIG[deviceId] || WALL_CHAIRS_IMAGE_CONFIG['wallChairs'];
    const s = cfg.scale;
    const sane = (v) => (isFinite(Number(v)) && Number(v) > 0) ? Number(v) : 1;
    if (s == null) return { across: 1, along: 1 };
    if (typeof s === 'number') {
        const v = sane(s);
        return { across: v, along: v };
    }
    return { across: sane(s.across), along: sane(s.along) };
}

function getCachedWallChairsImage(deviceId) {
    return _wallChairsImageCache.get(deviceId) || null;
}

function loadWallChairsChairImage(deviceId, then) {
    const cached = _wallChairsImageCache.get(deviceId);
    if (cached) {
        then(cached);
        return;
    }
    let pending = _wallChairsImagePending.get(deviceId);
    if (!pending) {
        pending = [];
        _wallChairsImagePending.set(deviceId, pending);
    }
    pending.push(then);
    /* First caller kicks off the load; subsequent callers just queue. */
    if (pending.length > 1) return;
    const img = new Image();
    img.onload = function wallChairsChairImageOnLoad() {
        _wallChairsImageCache.set(deviceId, img);
        const cbs = _wallChairsImagePending.get(deviceId) || [];
        _wallChairsImagePending.delete(deviceId);
        cbs.forEach(cb => { try { cb(img); } catch (_) { /* swallow */ } });
    };
    img.src = getWallChairsImageSrc(deviceId);
}

/* Shared displayDblBlack-top.png element; on first load back-fills every EQX overlay already on canvas. */
function getEqxDisplayOverlayImage() {
    if (_eqxDisplayOverlayImage) return _eqxDisplayOverlayImage;
    _eqxDisplayOverlayImage = new Image();
    _eqxDisplayOverlayImage.onload = function eqxDisplayOverlayReady() {
        stage.find('.roomKitEqx-display').forEach(n => n.image(_eqxDisplayOverlayImage));
        layerTransform.batchDraw();
    };
    _eqxDisplayOverlayImage.src = './js/items/images/displayDblBlack-top.png';
    return _eqxDisplayOverlayImage;
}

/* EQX group children: transparent hit/highlight Rect + fixed-footprint base art + a
 * dual-display overlay whose width tracks data_diagonalInches (same width formula the
 * displayDbl item uses). Rebuilt on insert, diagonal update, and canvas rescale —
 * mirrors layoutWallChairsChildren(). */
function layoutRoomKitEqxChildren(group) {
    if (!group || typeof group.getChildren !== 'function') return;
    const deviceId = group.data_deviceid || 'roomKitEqx';
    const w = group.width() || 0;
    const h = group.height() || 0;
    const unitFactor = (unit === 'feet') ? 3.28084 : 1;
    const deviceDef = allDeviceTypes[deviceId] || {};
    const diag = Number(group.data_diagonalInches) || deviceDef.diagonalInches || 75;

    const dispW = (displayWidth / diagonalInches) * diag / 1000 * scale * 2 * unitFactor;
    const dispH = displayDepth / 1000 * scale * unitFactor;

    /* Floor-stand art carries the display within it; wall variants get one displayDepth of extra footprint in insertShapeItem() so the display sits in front. */
    let baseH = h;
    let dispY;
    if (deviceId === 'roomKitEqxFS') {
        dispY = h * 0.53;
    } else {
        baseH = (deviceDef.depth || 152) / 1000 * scale * unitFactor;
        dispY = baseH;
    }

    group.destroyChildren();

    group.add(new Konva.Rect({
        x: 0, y: 0, width: w, height: h,
        fill: 'rgba(0,0,0,0)',
        listening: true,
        name: 'roomKitEqx-bg',
    }));

    group.add(new Konva.Image({
        x: 0, y: 0, width: w, height: baseH,
        image: group.data_eqxBaseImage || null,
        listening: true,
        perfectDrawEnabled: perfectDrawEnabled,
        name: 'roomKitEqx-base',
    }));

    group.add(new Konva.Image({
        x: (w - dispW) / 2,
        y: dispY,
        width: dispW,
        height: dispH,
        image: getEqxDisplayOverlayImage(),
        listening: false,
        perfectDrawEnabled: perfectDrawEnabled,
        name: 'roomKitEqx-display',
    }));
}

function layoutWallChairsChildren(group) {
    if (!group) return;
    const groupHeight = group.height() || 0;
    const groupWidth = group.width() || 0;
    const chairSpacing = getChairSpacing(group, unit);
    const defaultSpacing = (unit === 'meters')
        ? DEFAULT_CHAIR_SPACING_METERS
        : DEFAULT_CHAIR_SPACING_FEET;
    /* Canonical chair footprint (2.13 × 2.35 ft / 0.65 × 0.716 m). */
    const chairDepthUnit = (unit === 'meters')
        ? DEFAULT_CHAIR_DEPTH_METERS
        : DEFAULT_CHAIR_DEPTH_FEET;
    const chairDepthPx = chairDepthUnit * scale; /* across the row (X) */
    const chairLengthPx = defaultSpacing * scale; /* along the row (Y) */
    /* Fall back to canonical depth if width isn't set yet, so we never paint a zero-width row. */
    const widthPx = groupWidth || chairDepthPx;

    /* Per-variant glyph (see WALL_CHAIRS_IMAGE_CONFIG). deviceId may be missing on the first render frame (insertTable sets it after this call), so default to 'wallChairs'. */
    const deviceId = group.data_deviceid || 'wallChairs';
    const imageSrcRotation = getWallChairsImageRotation(deviceId);
    const imageRenderScale = getWallChairsImageScale(deviceId);
    const cachedImage = getCachedWallChairsImage(deviceId);

    const slotPx = chairSpacing * scale;
    /* Math.floor + WALL_CHAIRS_COUNT_EPSILON (see that const) so a partial last chair is never drawn and no phantom chair pops in mid-resize. The transformend snap (insertTable's wallChairs branch) sets height to count*slotPx so the drag finishes flush. */
    let count = Math.max(1, Math.floor(groupHeight / slotPx + WALL_CHAIRS_COUNT_EPSILON));

    group.destroyChildren();

    /* bg Rect tracks the live-dragged groupHeight (not count*slotPx) so the outline resizes smoothly (painting at count*slotPx flickered in chair-width jumps). The transformend snap + deferred updateItem() reconcile the slack shortly after. */
    group.add(new Konva.Rect({
        x: 0,
        y: 0,
        width: widthPx,
        height: groupHeight,
        fill: 'rgba(0,0,0,0)',
        stroke: '#aaaaaa',
        strokeWidth: 1,
        listening: true,
        name: 'wallChairs-bg',
    }));

    /* listening:false on each chair Image so hit-testing routes to the bg Rect (the row is one selectable unit).
     * Each chair anchors flush with its slot start (first centre at chairLengthPx/2, then step slotPx), matching
     * expandChairs()'s WD contract; at default spacing this reduces to (i+0.5)*slotPx (no regression). Swivel/Stool
     * reuse back-on-TOP glyphs via a -90° rotation (width/height swapped so the post-rotation footprint still fits the slot). */
    const isImageRotated = imageSrcRotation !== 0;
    /* Pre-rotation Image dims. 0°: extent == footprint. ±90°: axes swap so the post-rotation footprint fits the slot.
     * imageRenderScale { across, along } shrinks the art inside the slot per-axis (chair stays centred via offsetX/Y).
     * Axis map: Group X = across-row → scale.across, Group Y = along-row → scale.along; when rotated the source
     * width/height map to the swapped axes, so preRotW uses scale.along and preRotH uses scale.across. */
    const preRotW = isImageRotated
        ? chairLengthPx * imageRenderScale.along
        : chairDepthPx * imageRenderScale.across;
    const preRotH = isImageRotated
        ? chairDepthPx * imageRenderScale.across
        : chairLengthPx * imageRenderScale.along;

    for (let i = 0; i < count; i++) {
        const cx = widthPx / 2;
        /* First chair flush with row start; subsequent chairs step by slotPx (see comment block above). */
        const cy = chairLengthPx / 2 + i * slotPx;
        const chair = new Konva.Image({
            x: cx,
            y: cy,
            width: preRotW,
            height: preRotH,
            offsetX: preRotW / 2,
            offsetY: preRotH / 2,
            rotation: imageSrcRotation,
            image: cachedImage || null,
            listening: false,
            name: 'wallChairs-chair',
        });
        group.add(chair);
    }

    /* First use this session: async-load the glyph, back-fill every empty chair Image, then batchDraw. */
    if (!cachedImage) {
        loadWallChairsChairImage(deviceId, function wallChairsChairImageReady(img) {
            group.find('.wallChairs-chair').forEach(function (node) {
                if (!node.image()) node.image(img);
            });
            const layer = group.getLayer();
            if (layer) layer.batchDraw();
        });
    }
}

/* Expand a wallChairs-family row into individual chair items, keying the emitted id off EXPANDED_CHAIR_DEVICE_FOR_ROW (defaults to plain Chair for unknown ids). */
function expandChairs(item, unit = roomObj.unit) {
    let singleChairWidth = getChairSpacing(item, unit);
    let chairArray = [];

    /* Same Math.floor + WALL_CHAIRS_COUNT_EPSILON as layoutWallChairsChildren() so the export count == the rendered count. */
    let numberOfChairs = Math.max(1, Math.floor(item.height / singleChairWidth + WALL_CHAIRS_COUNT_EPSILON));

    let rotation = normalizeDegree(item.rotation - 90);

    const expandedDef = EXPANDED_CHAIR_DEVICE_FOR_ROW[item.data_deviceid]
        || EXPANDED_CHAIR_DEVICE_FOR_ROW['wallChairs'];

    let tempChair =
    {
        "x": item.x,
        "y": item.y,
        "rotation": item.rotation,
        "height": 0.64,
        "width": 0.64,
        "name": expandedDef.name,
        "data_deviceid": expandedDef.id,
        "id": item.id
    }



    let centerXY = getItemCenter(tempChair);

    let primaryChair = structuredClone(tempChair);

    primaryChair.x = centerXY.x;
    primaryChair.y = centerXY.y;
    primaryChair.id = 'primaryChair-1-of-' + numberOfChairs + '-' + item.id;
    primaryChair.rotation = rotation;

    if ('data_zPosition' in item) {
        primaryChair.data_zPosition = item.data_zPosition;
    }

    if ('data_tilt' in item) {
        primaryChair.data_tilt = item.data_tilt;
    }

    if ('data_slant' in item) {
        primaryChair.data_slant = item.data_slant;
    }

    chairArray.push(primaryChair);

    for (let i = 1; i < numberOfChairs; i++) {
        let newXY = findNewTransformationCoordinate(primaryChair, singleChairWidth * i, 0);
        let rowChair = structuredClone(primaryChair);
        rowChair.x = newXY.x;
        rowChair.y = newXY.y;
        rowChair.id = 'rowChair-' + (i + 1) + '-of-' + numberOfChairs + '-' + item.id;
        chairArray.push(rowChair);
    }


    return chairArray;


}
