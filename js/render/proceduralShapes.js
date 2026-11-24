/* Procedural item rendering and shape specific resize behavior. */

function insertTable(insertDevice, groupName, attrs, uuid, selectTrNode) {

    let tblWallFlr, data_zPosition, data_vHeight, data_trapNarrowWidth, width2;
    let width = 1220 / 1000 * scale; /* default width:  is about 4 feet */
    let height = 2440 / 1000 * scale; /* default table:  height is about 8 feet */
    let pixelX = scale * attrs.x + pxOffset - activeRoomX * scale;
    let pixelY = scale * attrs.y + pyOffset - activeRoomY * scale;
    let opacity = 0.8;
    let wallWidth = 0.1 * scale;
    let uShapeWidth = 0.85 * scale;
    let unitScale;
    let tblSchoolDeskRadius = 0.122;
    let radius = [];
    let points = [];

    let fillColor = 'white'; /* default color */
    let strokeColor = 'black'; /* default width */


    /* each shape gets a unique uuid for tracking.  This UUID is also in the roomObj JSON and not recreated if it exists */
    if (uuid === '') {
        uuid = crypto.randomUUID();
    }
    // else {
    //     updateNode = canvasNodesMap.get(uuid);
    // }

    /* default width of columns 1 ft x 1 ft */
    if (insertDevice.id.startsWith('column')) {
        width = 0.305 * scale;
        height = 0.305 * scale;
    } else if (insertDevice.id === 'tblShapeU') {
        width = 2.5 * scale;
        height = 3.4 * scale;
    }
    else if (insertDevice.id === 'tblBar') {
        width = 2.5 * scale;
        height = 0.5 * scale;
    }
    else if (insertDevice.id.startsWith('boxRoomPart')) {
        width = 3 * scale;
        height = 3 * scale;
    }
    else if (insertDevice.id.startsWith('box') || insertDevice.id.startsWith('stageFloor')) {
        width = 1 * scale;
        height = 1 * scale;
    }
    else if (insertDevice.id.startsWith('tblSchoolDesk')) {
        width = 1.4 * scale;
        height = 0.59 * scale;
    }
    else if (insertDevice.id.startsWith('tblPodium')) {
        width = 1 * scale;
        height = 1 * scale;
    } else if (insertDevice.id.startsWith('wallChair')) {
        wallWidth = 0.65 * scale;
    } else if (insertDevice.id.startsWith('tblCurved')) {
        width = 4.26 * scale;
        height = 1.01 * scale;
    } else if (insertDevice.id.startsWith('credenza')) {
        width = 1.83 * scale;
        height = 0.61 * scale;
    }
    else if (insertDevice.id.startsWith('tblBullet')) {
        width = 0.8 * scale;
        height = 1.05 * scale;
    }
    else if (insertDevice.id.startsWith('couch')) {
        width = 0.9 * scale;
        height = 2.2 * scale;
    }
    else if (insertDevice.id === 'cylinder') {
        width = 0.45 * scale;
        height = 0.45 * scale;
    }
    else if (insertDevice.id === 'cylinderPole') {
        /* Default diameter 0.5 ft ≈ 0.1524 m. */
        width = 0.1524 * scale;
        height = 0.1524 * scale;
    }
    else if (insertDevice.id === 'cone') {
        /* Default radius1 = 0.1 m → diameter (item.width) = 0.2 m. */
        width = 0.2 * scale;
        height = 0.2 * scale;
    }
    else if (insertDevice.id === 'ceilingGrid') {
        /* Default 6 ft x 8 ft, authored in meters; the feet-mode block below converts so the user sees 6 x 8 (feet) / 1.83 x 2.44 (meters). */
        width = 1.8288 * scale;
        height = 2.4384 * scale;
    }
    else if (insertDevice.id.startsWith('sphere')) {
        width = 1 * scale;
        height = 1 * scale;
        data_zPosition = 1;
    } else if (insertDevice.id === 'carpet') {
        width = 2 * scale;
        height = 2.5 * scale;
    }
    else if (insertDevice.id === 'dimensionLine') {
        /* Default span 1.22 m (≈ 4 ft), in meters because the feet-mode block below always converts from meters. Rect height is recomputed by updateDimensionLineWidget(); the 30px is just a constructor placeholder. */
        width = 1.22 * scale;
        height = 30; /* placeholder — recomputed by updateDimensionLineWidget */
    }

    if ('data_vHeight' in attrs) {
        data_vHeight = attrs.data_vHeight;
    }

    if ((insertDevice.id.startsWith('box') || insertDevice.id.startsWith('stageFloor') || insertDevice.id.startsWith('sphere')) && !data_vHeight) {

        if (unit === 'feet') {
            data_vHeight = 3.28;
        } else {
            data_vHeight = 1;
        }
    }

    /* NOTE: cone's 0.8 m default vHeight comes from the device-def `default_vHeight: 800` applied by insertItemFromMenu() before the items.push(); defaulting on the Konva node here would be lost on the first canvasToJson (updateRoomObjFromTrNode doesn't mirror data_vHeight). */


    if (unit === 'feet') {
        width = width * 3.28084;
        wallWidth = wallWidth * 3.28084;
        height = height * 3.28084;
        uShapeWidth = uShapeWidth * 3.28084;
        unitScale = scale * 3.28084;
        tblSchoolDeskRadius = tblSchoolDeskRadius * 3.28084;
    } else {
        unitScale = scale;
    }



    if ('tblRectRadius' in attrs && insertDevice.id === 'tblRect') {
        let tblRectRadius = attrs.tblRectRadius * scale;
        radius[0] = tblRectRadius;
        radius[1] = tblRectRadius;
        radius[2] = tblRectRadius;
        radius[3] = tblRectRadius;
    }

    if ('tblRectRadiusRight' in attrs && insertDevice.id !== 'tblDesk') {
        radius[0] = attrs.tblRectRadiusRight * scale;
        radius[1] = attrs.tblRectRadiusRight * scale;
    }

    if (insertDevice.id === 'tblSchoolDesk') {
        radius[0] = 0;
        radius[1] = 0;
        radius[2] = tblSchoolDeskRadius * scale;
        radius[3] = tblSchoolDeskRadius * scale;
    }

    if ('width' in attrs) {
        width = attrs.width * scale;
    }

    if (insertDevice.id === 'tblTrap') {
        if ('data_trapNarrowWidth' in attrs && !isNaN(attrs.data_trapNarrowWidth)) {
            width2 = attrs.data_trapNarrowWidth * scale;
        } else {
            data_trapNarrowWidth = 0.8; /* default width2 in meters */
            if (unit === 'feet') {
                data_trapNarrowWidth = round(data_trapNarrowWidth * 3.2804);
            }

            attrs.data_trapNarrowWidth = data_trapNarrowWidth;

            width2 = data_trapNarrowWidth * scale;
        }

        if (width2 > width) {
            width2 = width;
        }
    }


    if ('height' in attrs) {
        height = attrs.height * scale;
    }

    if ('rotation' in attrs) {
        rotation = attrs.rotation;
    } else {
        rotation = 0;
    }

    attrs.width = width / scale;
    attrs.height = height / scale;

    if ('data_zPosition' in attrs) {
        data_zPosition = attrs.data_zPosition;

    } else {
        data_zPosition = '';
    }

    if ('points' in attrs && attrs.points && attrs.points.length > 0) {
        points = convertPointsToPixel(attrs.points);
    }

    if (insertDevice.id === 'pathShape') {
        let label;
        let jsonScaleX = 1;
        let jsonScaleY = 1;
        let path = "M-0.5-0.5 h1.2 l0.1 1 l-0.5 -0.4 L-0.5 0.5z";

        if ('data_labelField' in attrs && attrs.data_labelField && attrs.data_labelField.trim() !== '{}') {
            label = attrs.data_labelField;
        }
        else {
            label = '{"path":"' + path + '"}';
            attrs.data_labelField = label;
        }

        let match = label.match(/{.*"path"\s*:\s*"\s*([Mm]\s*[0-9.-].*?)".*}/)


        if (match && match[1]) {
            path = match[1];
        }

        let matchScale = label.match(/{.*"scale"\s*:\s*\[\s*([\-0-9.]+)\s*,\s*[\-0-9.]+\s*,\s*([\-0-9.]+)\s*\].*?}/)
        if (matchScale) {
            jsonScaleX = matchScale[1];
            jsonScaleY = matchScale[2];
        }

        /* pathShape fill/opacity: data_* > label JSON > device default. */
        let matchColor = label.match(/"color"\s*:\s*"([^"]+)"/);
        let pathFillColor = attrs.data_fill || (matchColor ? matchColor[1] : '#D3D3D3');
        let matchOpacity = label.match(/"opacity"\s*:\s*"?([\d.]+)"?/);
        let pathOpacity = (attrs.data_opacity != null)
            ? Number(attrs.data_opacity)
            : (matchOpacity ? parseFloat(matchOpacity[1]) : opacity);

        tblWallFlr = new Konva.Path({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            data: path,
            fill: pathFillColor,
            stroke: strokeColor,
            id: uuid,
            strokeWidth: allDeviceTypes['pathShape'].strokeWidth,
            draggable: true,
            opacity: pathOpacity,
            scale: {
                x: scale * ((roomObj.unit === 'feet') ? 3.28084 : 1) * jsonScaleX,
                y: scale * ((roomObj.unit === 'feet') ? 3.28084 : 1) * jsonScaleY,
            }
        })

    }


    if (isTextItem(insertDevice.id)) {
        /* Konva.Label = Konva.Tag bg + Konva.Text whose fill/opacity track the picker; font size scales with data_fontSize and canvas scale to approximate WD (20pt ≈ 0.20 m, via WDTEXT_CANVAS_FONT_SCALE). wdText vs vrcText differ only in the tag fill/opacity (opaque grey vs near-transparent white). */
        const isVrcText = insertDevice.id === 'vrcText';
        const dataFontSize = Number(attrs.data_fontSize) || allDeviceTypes[insertDevice.id].default_fontSize || 20;
        const rawText = (attrs.data_labelField || '').replace(/{.*?}/g, '').trim();
        const textContent = rawText || 'Text';
        const konvaFontSize = computeWdTextKonvaFontSize(dataFontSize);

        /* fill/opacity defaults mirror workspaceObjTextPush (black @ opacity 1); data_fill absent ⇒ 'black', data_opacity absent ⇒ 1. */
        const textFill = attrs.data_fill || 'black';
        const textOpacity = (attrs.data_opacity == null) ? 1 : Number(attrs.data_opacity);

        tblWallFlr = new Konva.Label({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            id: uuid,
            draggable: true,
        });

        tblWallFlr.add(new Konva.Tag({
            fill: isVrcText ? 'white' : '#e0e0e0',
            opacity: isVrcText ? 0.1 : 1,
            stroke: 'white',
            strokeWidth: 1,
            cornerRadius: 5,
            lineJoin: 'round',
        }));

        tblWallFlr.add(new Konva.Text({
            text: textContent,
            fontSize: konvaFontSize,
            fontFamily: 'Helvetica',
            padding: 5,
            fill: textFill,
            stroke: 'black',
            /* wdText keeps a 1px black glyph stroke for readability on light fills; vrcText drops it so glyphs render at regular weight. */
            strokeWidth: isVrcText ? 0 : 1,
            opacity: textOpacity,
            fontStyle: isVrcText ? 'normal' : 'bold',
        }));
    }

    if (isDimensionLine(insertDevice.id)) {
        /* VRC Dimension Line — Konva.Group of: (1) transparent listening Rect = hit area + authoritative bbox; (2) non-listening Arrow with stroke/pointer from data_lineWidth/data_pointerSize (WD pt-like units → px via computeDimensionLineCanvasPx); (3) non-listening centered Label showing width in the current unit. Clicks resolve up via resolveItemAncestor; updateDimensionLineWidget() is the single source of truth for painting. */
        const ddef = allDeviceTypes['dimensionLine'] || {};
        const dataFontSize = (attrs.data_fontSize != null) ? Number(attrs.data_fontSize) : (ddef.default_fontSize || 10);
        const dataLineWidth = (attrs.data_lineWidth != null) ? Number(attrs.data_lineWidth) : (ddef.default_lineWidth || 2);
        const dataPointerSize = (attrs.data_pointerSize != null) ? Number(attrs.data_pointerSize) : (ddef.default_pointerSize || 10);
        /* Convert WD pt-like line/pointer units to canvas px for the Arrow constructor, seeding correct values to avoid a first-paint flash. */
        const lwPxInit = computeDimensionLineCanvasPx(dataLineWidth, ddef.default_lineWidth || 2);
        const psPxInit = computeDimensionLineCanvasPx(dataPointerSize, ddef.default_pointerSize || 10);

        tblWallFlr = new Konva.Group({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            id: uuid,
            width: width,   /* logical width — kept in sync with the Rect child by updateDimensionLineWidget */
            height: height, /* placeholder — recomputed by updateDimensionLineWidget */
            draggable: true,
        });

        /* Listening rect = hit area + dominant bbox; transparent fill keeps it invisible but hit-testable, `name` lets updateDimensionLineWidget findOne it. */
        tblWallFlr.add(new Konva.Rect({
            name: 'dim-rect',
            x: 0,
            y: 0,
            width: width,
            height: height,
            fill: 'rgba(0,0,0,0)',
            listening: true,
        }));

        /* Non-listening arrow — points are set by updateDimensionLineWidget. */
        const dimArrow = new Konva.Arrow({
            name: 'dim-arrow',
            points: [0, height / 2, width, height / 2],
            stroke: 'black',
            fill: 'black',
            strokeWidth: lwPxInit,
            pointerLength: psPxInit,
            pointerWidth: psPxInit,
            pointerAtBeginning: true,
            pointerAtEnding: true,
            listening: false,
        });
        /* Empty-bbox so the arrow is skipped from the Group's getClientRect union (Konva skips zero-size children). The arrow's miter outset (~10px beyond each tip) otherwise left a gap to the Transformer box; collapsing to the dim-rect bounds puts tips flush on the box edges. */
        dimArrow.getClientRect = function () {
            return { x: 0, y: 0, width: 0, height: 0 };
        };
        tblWallFlr.add(dimArrow);

        /* Non-listening pill label; updateDimensionLineWidget() owns text/font/padding/stroke/centering — constructor values just avoid a first-paint flash. */
        const dimLabel = new Konva.Label({
            name: 'dim-label',
            x: width / 2,
            y: height / 2,
            listening: false,
        });
        const labelFontPxInit = computeWdTextKonvaFontSize(dataFontSize);
        dimLabel.add(new Konva.Tag({
            fill: 'white',
            stroke: 'black',
            strokeWidth: labelFontPxInit * LABEL_TAG_STROKE_RATIO,
            cornerRadius: labelFontPxInit * LABEL_TAG_CORNER_RATIO,
            lineJoin: 'round',
        }));
        dimLabel.add(new Konva.Text({
            text: formatDimensionMeasurement(width / scale, roomObj.unit),
            fontSize: labelFontPxInit,
            fontFamily: 'Helvetica',
            padding: labelFontPxInit * LABEL_PADDING_RATIO,
            fill: 'black',
        }));
        /* Same empty-bbox trick as the arrow: a label wider/taller than the Rect (narrow lines, large fonts) would otherwise reintroduce a bbox gap. */
        dimLabel.getClientRect = function () {
            return { x: 0, y: 0, width: 0, height: 0 };
        };
        tblWallFlr.add(dimLabel);

        /* Seed data_* on the group up-front so updateDimensionLineWidget() (called next) reads user values, not device defaults. */
        tblWallFlr.data_fontSize = (attrs.data_fontSize != null) ? Number(attrs.data_fontSize) : null;
        tblWallFlr.data_lineWidth = (attrs.data_lineWidth != null) ? Number(attrs.data_lineWidth) : null;
        tblWallFlr.data_pointerSize = (attrs.data_pointerSize != null) ? Number(attrs.data_pointerSize) : null;

        /* Repaint children with the correct dimensions / font / line / pointer.
         * Also recomputes height from the font/pointer sizes. */
        updateDimensionLineWidget(tblWallFlr);
    }


    if (insertDevice.id === 'tblSchoolDesk') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            cornerRadius: radius,
            draggable: true,
            opacity: opacity,
        });
    } else if (insertDevice.id === 'tblRect' || insertDevice.id === 'tblDesk') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            cornerRadius: radius,
            draggable: true,
            opacity: allDeviceTypes[insertDevice.id].opacity ?? opacity,
        });
    } else if (insertDevice.id === 'tblUnknownObj') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: '#FFFFFF99',
            id: uuid,
            cornerRadius: radius,
            draggable: true,
            dash: allDeviceTypes[insertDevice.id].dash,
            stroke: allDeviceTypes[insertDevice.id].stroke,
            strokeWidth: allDeviceTypes[insertDevice.id].strokeWidth,
            opacity: allDeviceTypes[insertDevice.id].opacity ?? opacity,
        });
    } else if (insertDevice.id === 'credenza') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: '#8d8d8d99',
            id: uuid,
            draggable: true,
            stroke: allDeviceTypes[insertDevice.id].stroke,
            strokeWidth: allDeviceTypes[insertDevice.id].strokeWidth,
            opacity: allDeviceTypes[insertDevice.id].opacity ?? opacity,
            sceneFunc: (ctx, shape) => {
                ctx.beginPath();
                let width = shape.width();
                let height = shape.height();
                let frontLine = height - (((roomObj.unit === 'meters') ? 0.09144 : 0.3) * scale);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(width, 0);
                ctx.lineTo(width, height);
                ctx.lineTo(0, height);
                ctx.closePath(0, 0);
                ctx.moveTo(0, frontLine);
                ctx.lineTo(width, frontLine)

                ctx.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'tblBullet') {

        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            id: uuid,
            draggable: true,
            stroke: allDeviceTypes[insertDevice.id].stroke || strokeWidth,
            strokeWidth: allDeviceTypes[insertDevice.id].strokeWidth || 1,
            opacity: allDeviceTypes[insertDevice.id].opacity ?? opacity,



        });

        if ('data_role' in attrs && attrs.data_role.index === 1) {
            tblWallFlr.sceneFunc((context, shape) => {

                let width = shape.width();
                let height = shape.height();

                context.beginPath();

                context.moveTo(0, 0);
                context.lineTo(width, 0);
                context.lineTo(width, height);
                context.lineTo(0, height);
                context.lineTo(0, 0);

                context.closePath();
                context.fillStrokeShape(shape);
            });
        } else {
            tblWallFlr.sceneFunc((context, shape) => {

                let width = shape.width();
                let height = shape.height();

                // Enforce minimum width (prevent zero/negative)
                width = Math.max(width, 1);

                const radius = width / 2;

                if ('tblRectRadius' in insertDevice) {
                    radius = insertDevice.tblRectRadius * scale;
                }

                height = Math.max(height, radius);
                shape.width(width);
                shape.height(height);

                context.beginPath();

                const rectHeight = height - radius;
                context.moveTo(0, 0);
                context.lineTo(width, 0);
                context.lineTo(width, rectHeight);
                context.arc(radius, rectHeight, radius, 0, Math.PI, false);
                context.lineTo(0, 0);


                context.closePath();
                context.fillStrokeShape(shape);
            });
        }
    }
    else if (insertDevice.id === 'tblEllip') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: allDeviceTypes[insertDevice.id].opacity ?? opacity,
            sceneFunc: (context, shape) => {
                context.beginPath();
                /* don't need to set position of ellipse, Konva will handle it */
                context.ellipse(shape.getAttr('width') / 2, shape.getAttr('height') / 2, shape.getAttr('width') / 2, shape.getAttr('height') / 2, 0, 0, 2 * Math.PI);
                /* (!) Konva specific method, it is very important - it will apply are required styles */
                context.fillStrokeShape(shape);
            }
        });
    }

    if (insertDevice.id === 'sphere') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            // fill: fillColor,
            stroke: strokeColor,
            strokeWidth: allDeviceTypes['sphere'].strokeWidth,
            id: uuid,
            draggable: true,
            opacity: allDeviceTypes[insertDevice.id].opacity ?? opacity,

            sceneFunc: (context, shape) => {
                context.beginPath();
                context.ellipse(shape.getAttr('width') / 2, shape.getAttr('height') / 2, shape.getAttr('width') / 2, shape.getAttr('height') / 2, 0, 0, 2 * Math.PI);
                shape.fillRadialGradientStartPoint({ x: shape.width() * 0.3, y: shape.height() * 0.3 });
                shape.fillRadialGradientStartRadius(0)
                shape.fillRadialGradientEndPoint({ x: shape.width() * 0.3, y: shape.height() * 0.3 });
                shape.fillRadialGradientEndRadius(shape.width());
                const sphereBodyColor = shape.data_fill || 'grey';
                shape.fillRadialGradientColorStops([0, 'white', 0.5, sphereBodyColor, 1, sphereBodyColor]);
                context.fillStrokeShape(shape);
            }


        });

    } else if (insertDevice.id === 'cylinder' || insertDevice.id === 'cylinderPole') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: attrs.data_fill || 'grey',
            stroke: strokeColor,
            strokeWidth: allDeviceTypes['cylinder'].strokeWidth,
            id: uuid,
            draggable: true,
            opacity: (attrs.data_opacity == null
                ? (allDeviceTypes[insertDevice.id].opacity ?? opacity)
                : Number(attrs.data_opacity)),
            sceneFunc: (context, shape) => {
                context.beginPath();
                /* don't need to set position of ellipse, Konva will handle it */
                context.ellipse(shape.getAttr('width') / 2, shape.getAttr('height') / 2, shape.getAttr('width') / 2, shape.getAttr('height') / 2, 0, 0, 2 * Math.PI);
                /* (!) Konva specific method, it is very important - it will apply are required styles */
                context.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'cone') {
        /* Default radius2 = 0.3 m (≈ 0.98 ft). */
        const coneR2Default = (unit === 'feet') ? 0.98 : 0.3;
        const coneR2Unit = (attrs.data_radius2 == null) ? coneR2Default : Number(attrs.data_radius2);
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: attrs.data_fill || 'grey',
            stroke: strokeColor,
            strokeWidth: allDeviceTypes['cone'].strokeWidth,
            id: uuid,
            draggable: true,
            opacity: (attrs.data_opacity == null
                ? (allDeviceTypes[insertDevice.id].opacity ?? opacity)
                : Number(attrs.data_opacity)),
            sceneFunc: (context, shape) => {
                const w = shape.getAttr('width');
                const h = shape.getAttr('height');
                const cx = w / 2, cy = h / 2;
                const rOuter = w / 2;
                const rInner = (Number(shape.data_radius2) || 0) * scale;
                context.beginPath();
                context.ellipse(cx, cy, rOuter, rOuter, 0, 0, 2 * Math.PI);
                context.fillStrokeShape(shape);
                context.beginPath();
                context.ellipse(cx, cy, rInner, rInner, 0, 0, 2 * Math.PI);
                context.fillStrokeShape(shape);
            }
        });
        tblWallFlr.data_radius2 = coneR2Unit;
        tblWallFlr.getSelfRect = function () {
            const w = this.getAttr('width');
            const r2Px = (Number(this.data_radius2) || 0) * scale;
            const d = Math.max(w, 2 * r2Px);
            const offset = (d - w) / 2;
            return { x: -offset, y: -offset, width: d, height: d };
        };
    } else if (insertDevice.id === 'ceilingGrid') {
        /* Tile spacing defaults match insertItemFromMenu (current unit). Grid lines are a fixed 24 mm wide → strokeWidth uses unitScale (px/meter), unlike spacing which uses scale (px/current-unit). */
        const cgGwDefault = (unit === 'feet') ? 2 : 0.6;
        const cgGlDefault = (unit === 'feet') ? 4 : 1.2;
        const cgGwUnit = (attrs.data_gridWidth == null) ? cgGwDefault : Number(attrs.data_gridWidth);
        const cgGlUnit = (attrs.data_gridLength == null) ? cgGlDefault : Number(attrs.data_gridLength);
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            stroke: attrs.data_fill || 'black',
            strokeWidth: 0.024 * unitScale,
            id: uuid,
            draggable: true,
            opacity: (attrs.data_opacity == null ? 1 : Number(attrs.data_opacity)),
            sceneFunc: (context, shape) => {
                const w = shape.getAttr('width');
                const h = shape.getAttr('height');
                const sx = (Number(shape.data_gridWidth) || 0) * scale;
                const sy = (Number(shape.data_gridLength) || 0) * scale;
                /* First tile can differ (data_firstGridWidth/Length); 0/blank means regular spacing from the edge. */
                const fx = (Number(shape.data_firstGridWidth) || 0) * scale;
                const fy = (Number(shape.data_firstGridLength) || 0) * scale;
                context.beginPath();
                if (sx > 0) {
                    context.moveTo(0, 0);
                    context.lineTo(0, h);
                    for (let x = (fx > 0 ? fx : sx); x < w; x += sx) {
                        context.moveTo(x, 0);
                        context.lineTo(x, h);
                    }
                }
                context.moveTo(w, 0);
                context.lineTo(w, h);
                if (sy > 0) {
                    context.moveTo(0, 0);
                    context.lineTo(w, 0);
                    for (let y = (fy > 0 ? fy : sy); y < h; y += sy) {
                        context.moveTo(0, y);
                        context.lineTo(w, y);
                    }
                }
                context.moveTo(0, h);
                context.lineTo(w, h);
                context.strokeShape(shape);
            },
            /* Whole-area hit region so dragging works anywhere inside the grid, not just on the lines. */
            hitFunc: (context, shape) => {
                context.beginPath();
                context.rect(0, 0, shape.getAttr('width'), shape.getAttr('height'));
                context.closePath();
                context.fillStrokeShape(shape);
            }
        });
        tblWallFlr.data_gridWidth = cgGwUnit;
        tblWallFlr.data_gridLength = cgGlUnit;
        tblWallFlr.data_firstGridWidth = (attrs.data_firstGridWidth == null) ? null : Number(attrs.data_firstGridWidth);
        tblWallFlr.data_firstGridLength = (attrs.data_firstGridLength == null) ? null : Number(attrs.data_firstGridLength);
    } else if (insertDevice.id === 'tblPodium') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: opacity,
            sceneFunc: (context, shape) => {
                let podWidth = shape.width() * 0.8;
                let podHeight = shape.height() * 0.8;
                context.beginPath();

                context.ellipse(shape.width() / 2, shape.height() / 2, podWidth / 2, podHeight / 2, 0, 0, 2 * Math.PI);

                context.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'tblTrap') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: opacity,
            sceneFunc: (ctx, shape) => {


                ctx.beginPath();
                let width = shape.width();
                let height = shape.height();
                let width2 = attrs.data_trapNarrowWidth * scale;

                if (width2 > width) {
                    width2 = width;
                }



                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(width, 0);
                ctx.lineTo((width / 2) + (width2 / 2), height);
                ctx.lineTo((width / 2) - (width2 / 2), height);
                ctx.closePath(0, 0);
                ctx.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'tblShapeU') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: opacity,
            sceneFunc: (ctx, shape) => {
                ctx.beginPath();
                let width = shape.width();
                let height = shape.height();
                let uShapeWidth = 0.85 * scale;
                let unitScale = scale;
                if (roomObj.unit === 'feet') {
                    uShapeWidth = uShapeWidth * 3.28084;
                    unitScale = scale * 3.28084; // live value, not stale closure capture
                }

                if (width < unitScale * 1.85) {
                    width = 1.85 * unitScale;
                    shape.width(width);
                }

                if (height < unitScale * 1.65) {
                    height = 1.65 * unitScale;
                    shape.height(height);
                }
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(uShapeWidth, 0);
                ctx.lineTo(uShapeWidth, height - uShapeWidth);
                ctx.lineTo(width - uShapeWidth, height - uShapeWidth);
                ctx.lineTo(width - uShapeWidth, 0);
                ctx.lineTo(width, 0);
                ctx.lineTo(width, height);
                ctx.lineTo(0, height);
                ctx.lineTo(0, 0);
                ctx.closePath(0, 0);
                ctx.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'tblCurved') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: opacity,
            sceneFunc: (ctx, shape) => {

                let width = shape.width();
                let height = shape.height();
                let outerRadius = 510 / 426 * width; /* cm */
                let innerRadius = 432 / 426 * width;
                let outerStartAngle = 66 * Math.PI / 180;
                let outerEndAngle = 114 * Math.PI / 180;
                let innerStartAngle = 69 * Math.PI / 180;
                let innerEndAngle = 111 * Math.PI / 180;


                ctx.beginPath();
                ctx.beginPath();
                ctx.arc(width / 2, -outerRadius + height, outerRadius, outerStartAngle, outerEndAngle);
                ctx.arc(width / 2, -innerRadius + (0.27 * height), innerRadius, innerEndAngle, innerStartAngle, true);
                ctx.closePath(0, 0);
                ctx.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'box' || insertDevice.id === 'boxdrop') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: attrs.data_fill || '#FFFFFF99',
            id: uuid,
            cornerRadius: radius,
            draggable: true,
            dash: (attrs.data_lineType === 'solid') ? [] : allDeviceTypes[insertDevice.id].dash,
            stroke: allDeviceTypes[insertDevice.id].stroke || 'black',
            strokeWidth: allDeviceTypes[insertDevice.id].strokeWidth || '1',
            opacity: (attrs.data_opacity == null ? 1 : Number(attrs.data_opacity)),
        });
    } else if (insertDevice.id === 'carpet') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: attrs.data_fill || '#FFFFFF99',
            id: uuid,
            cornerRadius: radius,
            draggable: true,
            dash: allDeviceTypes[insertDevice.id].dash,
            stroke: allDeviceTypes[insertDevice.id].stroke,
            strokeWidth: allDeviceTypes[insertDevice.id].strokeWidth,
            opacity: (attrs.data_opacity == null ? 1 : Number(attrs.data_opacity)),
        });
    } else if (insertDevice.id === 'stageFloor') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: attrs.data_fill || '#FFFFFF99',
            id: uuid,
            cornerRadius: radius,
            draggable: true,
            dash: (attrs.data_lineType === 'solid') ? [] : allDeviceTypes[insertDevice.id].dash,
            stroke: allDeviceTypes[insertDevice.id].stroke,
            strokeWidth: allDeviceTypes[insertDevice.id].strokeWidth,
            opacity: (attrs.data_opacity == null ? 1 : Number(attrs.data_opacity)),
        });
    } else if (insertDevice.id === 'wallStd' || insertDevice.id === 'wallStdHeader') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: wallWidth,
            height: height,
            fill: attrs.data_fill || 'gray',
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: (attrs.data_opacity == null ? 0.8 : Number(attrs.data_opacity)),
            sceneFunc: (ctx, shape) => {
                /* Read width/height from the SHAPE, not closure locals, so updateShapesBasedOnNewScale() rescales (which mutate node size but don't recreate sceneFunc) propagate to the drawn thickness. */
                const w = shape.width();
                const h = shape.height();
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(w, 0);
                ctx.lineTo(w, h);
                ctx.lineTo(0, h);
                ctx.closePath(0, 0);
                ctx.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'wallGlass' || insertDevice.id === 'wallGlassHeader') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: wallWidth,
            height: height,
            fill: '#ADD8E6',
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: 0.8,
            sceneFunc: (ctx, shape) => {
                const w = shape.width();
                const h = shape.height();
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(w, 0);
                ctx.lineTo(w, h);
                ctx.lineTo(0, h);
                ctx.closePath(0, 0);
                ctx.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'wallCustomWindow') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: wallWidth,
            height: height,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: (attrs.data_opacity == null ? 0.8 : Number(attrs.data_opacity)),
            sceneFunc: (ctx, shape) => {
                /* 2D top-view indicator only: grey segments are solid wall (derived gaps), black
                 * segments are any window/frame span. The real per-segment editing (glass vs open
                 * frame vs door) happens in the Window Editor mini-app. */
                const w = shape.width();
                const h = shape.height();
                const runUnit = h / scale;
                const segments = window.VRC.state.customWindowWalls.computeSegments(runUnit, shape.data_customWindows);
                const solidFill = shape.data_fill || 'gray';
                segments.forEach(seg => {
                    const y0 = seg.start * scale;
                    const y1 = seg.end * scale;
                    if (y1 <= y0) return;
                    ctx.beginPath();
                    ctx.rect(0, y0, w, y1 - y0);
                    ctx.closePath();
                    ctx.fillStyle = (seg.kind === 'solid') ? solidFill : 'black';
                    ctx.fill();
                    ctx.strokeStyle = shape.stroke();
                    ctx.lineWidth = shape.strokeWidth();
                    ctx.stroke();
                });
            },
            /* Raw ctx.fillStyle/fill() calls above paint the scene canvas only — they don't
             * register a hit region the way fillStrokeShape() does, so drag/click/dblclick would
             * silently fail without this. Whole-footprint hit region, same fix as ceilingGrid. */
            hitFunc: (ctx, shape) => {
                ctx.beginPath();
                ctx.rect(0, 0, shape.getAttr('width'), shape.getAttr('height'));
                ctx.closePath();
                ctx.fillStrokeShape(shape);
            }
        });
        tblWallFlr.data_customWindows = attrs.data_customWindows ? structuredClone(attrs.data_customWindows) : [];
    } else if (insertDevice.id === 'wallWindow') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: wallWidth,
            height: height,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: 0.8,
            sceneFunc: (ctx, shape) => {
                const w = shape.width();
                const h = shape.height();
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(w, 0);
                ctx.lineTo(w, h);
                ctx.lineTo(0, h);
                ctx.closePath(0, 0);
                ctx.fillStrokeShape(shape);
            }
        });

        getCachedImage('./js/items/images/wallWindowBackground.png', (windowBackgroundObj) => {
            tblWallFlr.fillPatternImage(windowBackgroundObj);
            tblWallFlr.fillPatternRepeat('repeat');
            tblWallFlr.fillPatternOffset({ x: 8, y: 0 });
        });


    } else if (isWallChairs(insertDevice.id)) {
        /* Konva.Group with one Konva.Image per chair at a CONSTANT footprint (0.65 m × 0.716 m), spaced along Y by data_chairSpacing (tighter ⇒ overlap, wider ⇒ gaps). Row depth stays locked at DEFAULT_CHAIR_DEPTH_<unit> and glyphs never stretch. Covers all wallChairs variants; per-variant glyph + rotation resolved in layoutWallChairsChildren() via WALL_CHAIRS_IMAGE_CONFIG. wallWidth is overridden each insert to normalise legacy stored widths. */
        const defaultChairDepth = (unit === 'meters')
            ? DEFAULT_CHAIR_DEPTH_METERS
            : DEFAULT_CHAIR_DEPTH_FEET;
        wallWidth = defaultChairDepth * scale;
        tblWallFlr = new Konva.Group({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: wallWidth,
            height: height,
            id: uuid,
            draggable: true,
            opacity: 0.8,
        });
        /* Stamp data_deviceid + data_chairSpacing BEFORE layoutWallChairsChildren() so it resolves the right per-variant glyph and sees the user's spacing override. The canonical writers below re-assign both (identical values, safe). */
        tblWallFlr.data_deviceid = insertDevice.id;
        tblWallFlr.data_chairSpacing = (attrs.data_chairSpacing == null)
            ? null
            : Number(attrs.data_chairSpacing);
        layoutWallChairsChildren(tblWallFlr);

    }
    else if (insertDevice.id === 'couch') {
        tblWallFlr = new Konva.Shape({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: opacity,
            sceneFunc: (ctx, shape) => {


                let height = shape.height();
                let width = shape.width();

                if (width < unitScale * 0.3) {
                    width = 0.3 * unitScale;
                    shape.width(width);
                }

                if (height < unitScale * 0.3) {
                    height = 0.3 * unitScale;
                    shape.height(height);
                }

                let x = 0;
                let y = 0;
                let radius = Math.min(width, height) * 0.1; // proportional outer corner

                let xA = 0;
                let yA = height * 0.03; // proportional inner cushion margin
                let heightA = height - 2 * yA;
                let widthA = width * 0.3;
                let radiusA = Math.min(widthA, heightA) * 0.2;

                ctx.beginPath();

                ctx.moveTo(x + radius, y);
                ctx.lineTo(x + width - radius, y);
                ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
                ctx.lineTo(x + width, y + height - radius);
                ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
                ctx.lineTo(x + radius, y + height);
                ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
                ctx.lineTo(x, y + radius);
                ctx.quadraticCurveTo(x, y, x + radius, y);

                /* inner shape */
                ctx.moveTo(xA + radiusA, yA);
                ctx.lineTo(xA + widthA - radiusA, yA);
                ctx.quadraticCurveTo(xA + widthA, yA, xA + widthA, yA + radiusA);
                ctx.lineTo(xA + widthA, yA + heightA - radiusA);

                ctx.quadraticCurveTo(xA + widthA, yA + heightA, xA + widthA - radiusA, yA + heightA);
                ctx.lineTo(xA + radiusA, yA + heightA);
                ctx.quadraticCurveTo(xA, yA + heightA, xA, yA + heightA - radiusA);
                ctx.lineTo(xA, yA + radiusA);
                ctx.quadraticCurveTo(xA, yA, xA + radiusA, yA);

                ctx.fillStrokeShape(shape);
            }
        });
    } else if (insertDevice.id === 'columnRect') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: attrs.data_fill || 'gray',
            stroke: strokeColor,
            strokeWidth: 1,
            id: uuid,
            draggable: true,
            opacity: (attrs.data_opacity == null ? 0.8 : Number(attrs.data_opacity)),
        });

    } else if (insertDevice.id === 'boxRoomPart') {
        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: '#ADD8E655',
            name: 'boxRoomPart',
            stroke: allDeviceTypes['boxRoomPart'].stroke || 'black',
            strokeWidth: allDeviceTypes['boxRoomPart'].strokeWidth || 1,
            id: uuid,
            draggable: true,
            opacity: 1,
        });

    } else if (insertDevice.id === 'tblBar') {

        tblWallFlr = new Konva.Rect({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            width: width,
            height: height,
            fill: '#ADD8E655',
            stroke: allDeviceTypes['tblBar'].stroke || 'black',
            strokeWidth: allDeviceTypes['tblBar'].strokeWidth || 1,
            fill: attrs.data_fill || '#f0f0f0',
            id: uuid,
            draggable: true,
            opacity: (attrs.data_opacity == null ? 0.8 : Number(attrs.data_opacity)),
        });
    } else if (insertDevice.id === 'polyRoom') {
        tblWallFlr = new Konva.Line({
            x: pixelX,
            y: pixelY,
            rotation: rotation,
            points: points,
            fill: '#ADD8E655',
            stroke: 'black' || strokeColor,
            id: uuid,
            strokeWidth: 1,
            draggable: true,
            opacity: opacity,
            closed: true,
        })
    }

    if (isActiveRoomPart && (insertDevice.id === 'polyRoom' || insertDevice.id === 'boxRoomPart')) {
        tblWallFlr.hide();
        tblWallFlr.listening(false);
        tblWallFlr.draggable(false);
    }

    tblWallFlr.data_deviceid = insertDevice.id;

    tblWallFlr.data_zPosition = data_zPosition;

    tblWallFlr.data_vHeight = data_vHeight;

    tblWallFlr.data_labelField = attrs.data_labelField;

    tblWallFlr.data_trapNarrowWidth = attrs.data_trapNarrowWidth;

    /* wallChairs chair-on-center spacing (Number in current unit; absent ⇒ device default at render). */
    tblWallFlr.data_chairSpacing = (attrs.data_chairSpacing == null) ? null : Number(attrs.data_chairSpacing);

    /* perfectDrawEnabled() is a Konva.Shape method; wdText is a Konva.Label (Group) without it, hence the typeof guard. */
    if (typeof tblWallFlr.perfectDrawEnabled === 'function') {
        tblWallFlr.perfectDrawEnabled(perfectDrawEnabled);
    }

    if ('data_role' in attrs) {
        tblWallFlr.data_role = attrs.data_role;
    }

    if ('data_color' in attrs) {
        tblWallFlr.data_color = attrs.data_color;
    }

    if ('data_mount' in attrs) {
        tblWallFlr.data_mount = attrs.data_mount;
    }

    if (attrs.data_tilt) {
        tblWallFlr.data_tilt = attrs.data_tilt;
    }

    if (attrs.data_slant) {
        tblWallFlr.data_slant = attrs.data_slant;
    }

    if ('scaleX' in attrs) {
        tblWallFlr.scaleX = attrs.scaleX;
    };

    if ('scaleY' in attrs) {
        tblWallFlr.scaleY = attrs.scaleY;
    };

    tblWallFlr.data_layerId = ('data_layerId' in attrs && attrs.data_layerId) ? attrs.data_layerId : '0';
    applyLayerStateToNode(tblWallFlr, tblWallFlr.data_layerId);

    /* Group / CustomItem membership */
    tblWallFlr.data_groupId = attrs.data_groupId || null;
    tblWallFlr.data_customItemId = attrs.data_customItemId || null;

    tblWallFlr.data_fill = attrs.data_fill || null;
    tblWallFlr.data_opacity = (attrs.data_opacity == null) ? null : Number(attrs.data_opacity);
    tblWallFlr.data_lineType = attrs.data_lineType || null;

    /* wdText font size (Number; absent ⇒ null). */
    tblWallFlr.data_fontSize = (attrs.data_fontSize == null) ? null : Number(attrs.data_fontSize);

    /* Dimension Line line width + pointer size (Numbers; absent ⇒ null). The isDimensionLine branch above seeds these for first paint; this write just normalises types. */
    tblWallFlr.data_lineWidth = (attrs.data_lineWidth == null) ? null : Number(attrs.data_lineWidth);
    tblWallFlr.data_pointerSize = (attrs.data_pointerSize == null) ? null : Number(attrs.data_pointerSize);

    /* boxRoomPart per-room default-walls config (objects cloned to keep nodes independent). */
    tblWallFlr.data_roomSurfaces = attrs.data_roomSurfaces ? structuredClone(attrs.data_roomSurfaces) : null;
    tblWallFlr.data_workspace = attrs.data_workspace ? structuredClone(attrs.data_workspace) : null;
    tblWallFlr.data_software = attrs.data_software || null;
    tblWallFlr.data_roomHeight = attrs.data_roomHeight || null;
    tblWallFlr.data_roomNotes = attrs.data_roomNotes || null;

    if ('name' in attrs) {
        tblWallFlr.name(attrs.name);
    } else {
        tblWallFlr.name(insertDevice.name);
    }

    if (groupName === 'tables') {
        groupTables.add(tblWallFlr);
    }
    else if (groupName === 'stageFloors') {
        groupStageFloors.add(tblWallFlr);
    }
    else if (groupName === 'boxes') {
        groupBoxes.add(tblWallFlr);
    } else if (groupName === 'rooms') {
        groupRooms.add(tblWallFlr);
    }

    if (allDeviceTypes[tblWallFlr.data_deviceid].parentGroup === 'tables') {
        if (tblWallFlr.data_deviceid.startsWith('wallChairs') || tblWallFlr.data_deviceid.startsWith('couch')) {
            tblWallFlr.moveToTop();
        } else {
            tblWallFlr.zIndex(0);
        }
    }


    if (selectTrNode) {
        tr.nodes([tblWallFlr]);
        enableCopyDelBtn();
        /* add delay before updateFormatDetails to give time for object to be inserted and roomObj JSON to be updated */
        setTimeout(() => {
            tr.nodes([tblWallFlr]);
            resizeTableOrWall();
            updateFormatDetails(uuid)
        }, 250);
    }


    tblWallFlr.on('transform', function tableOnTransform(e) {

        if (isAllCoverageGroupHidden) return;

        /* Bake scaleX into Group width and reset scales here, BEFORE the global tr.on('transform') runs (its scaleX===1 guard then no-ops) — Group children inherit scale but not width. */
        if (e && e.target && e.target.data_deviceid === 'dimensionLine' && tr.nodes().length === 1) {
            const sx = tblWallFlr.scaleX();
            const sy = tblWallFlr.scaleY();
            if (sx !== 1 || sy !== 1) {
                const newWidth = Math.max(1, (tblWallFlr.width() || 0) * sx);
                tblWallFlr.scaleX(1);
                tblWallFlr.scaleY(1);
                tblWallFlr.width(newWidth);
            }
            updateDimensionLineWidget(tblWallFlr);
            updateFormatDetails(e);
        }

        /* Bake scaleY into Group height + relayout chairs per frame (dimensionLine pattern: runs before the global tr transform handler, whose scaleY===1 guard then no-ops). */
        if (e && e.target && isWallChairs(e.target.data_deviceid) && tr.nodes().length === 1) {
            const sy = tblWallFlr.scaleY();
            if (sy !== 1) {
                const newHeight = Math.max(1, (tblWallFlr.height() || 0) * sy);
                /* Defensive: bottom-center anchor only changes scaleY,
                 * but reset scaleX too in case future code enables a
                 * second anchor. */
                tblWallFlr.scaleX(1);
                tblWallFlr.scaleY(1);
                tblWallFlr.height(newHeight);
            }
            layoutWallChairsChildren(tblWallFlr);
            updateFormatDetails(e);
        }

        //  snapToGuideLines(e);
        if (tblWallFlr.data_labelField) {
            updateShading(tblWallFlr);
        }
    });

    /* dbltap: Konva's touch equivalent of dblclick (separate event names — its
     * touch event-name map fires "dbltap" for a double-tap, not "dblclick"). Without
     * it, entering a Room Part had no touch-gesture path at all. */
    tblWallFlr.on('dblclick dbltap', function doubleClick(e) {
        if ('data_deviceid' in tblWallFlr && (tblWallFlr.data_deviceid === 'boxRoomPart' || tblWallFlr.data_deviceid === 'polyRoom')) {
            zoomRoomPart(tblWallFlr);
        }
    });

    tblWallFlr.on('dragstart', function tableOnDragStart(e) {
        /* Snapshot pre-drag positions in dragstart, not dragmove. */
        if (e.target.data_groupId) {
            beginGroupDragFollow(e.target);
        }
        if (e.target.data_customItemId) {
            beginCustomItemDragFollow(e.target);
        }
        /* Opt-in drift diagnostic — see beginDriftCheck() docstring. */
        beginDriftCheck('tblWallFlr.dragstart', e.target);
    });

    tblWallFlr.on('dragmove', function tableOnDragMove(e) {

        if (isAllCoverageGroupHidden) return;

        /* Grid snap first, then object snap. */
        snapCenterToIncrement(tblWallFlr);

        snapToGuideLines(e);

        if (!tr.nodes().includes(e.target)) {
            if (e.target.data_groupId || e.target.data_customItemId) {
                /* Bundle member — expand to full bundle selection. */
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

                updateFormatDetails(e);
            }
        }

        if (tblWallFlr.data_labelField) {

            updateShading(tblWallFlr);
        }

        followGroupDragFromMember(tblWallFlr);
        followCustomItemDragFromMember(tblWallFlr);
    });

    tblWallFlr.on('dragend', function tableOnDragEnd(e) {

        allGuideLines.forEach(guideLine => {
            guideLine.destroy();
        });
        allGuideLines = [];

        endGroupDragFollow();
        endCustomItemDragFollow();
        endDriftCheck('tblWallFlr.dragend');
        /* canvasToJson() deferred — see stage mouseup/touchend. */
    });

    /* MultiRoom overview: default-walls preview stays frozen during the gesture, rebuilt on drop. */
    if (insertDevice.id === 'boxRoomPart') {
        tblWallFlr.on('dragend transformend', function roomPartPreviewRebuild() {
            drawRoomPartDefaultWallsPreviews();
        });
        /* Draw this room's walls immediately when first placed (no-op unless in overview). */
        drawRoomPartDefaultWallsPreviews();
    }

    tblWallFlr.on('transformstart', function tableOnTransformStart(e) {
        lastSelectedNodePosition = deepCopyNode(tblWallFlr);
        if (isWallChairs(e.target.data_deviceid) && tr.nodes().length === 1) {
            /* wallChairs is a Konva.Group; shadow* are Shape-only and throw on a Group, so use opacity() (Node-level) for the dim feedback. */
            tr.nodes()[0].opacity(0.4);
        }
    });

    tblWallFlr.on('transformend', function tableOnTransformed(e) {
        let theDeviceId = e.target.data_deviceid;
        /* Snap the wallChairs row length DOWN (Math.floor + epsilon) to the largest spacing-multiple that fits the dragged height, so the rect ends flush against the last chair. Reads spacing from the node so a user-customised data_chairSpacing is honoured. */
        if (isWallChairs(e.target.data_deviceid) && tr.nodes().length === 1) {
            let chairs = tr.nodes()[0];
            let singleChairWidth = getChairSpacing(chairs, roomObj.unit);
            /* Restore the transformstart opacity dim (opacity() only — shadowEnabled throws on a Group). */
            chairs.opacity(1);

            /* Defensive bake: fold any leftover scaleY into height (transformend can fire without a final transform on micro-drags) before measuring, else the snap counts wrong. */
            const liveSy = chairs.scaleY();
            if (liveSy !== 1) {
                const bakedH = Math.max(1, (chairs.height() || 0) * liveSy);
                chairs.scaleX(1);
                chairs.scaleY(1);
                chairs.height(bakedH);
            }

            const slotPx = singleChairWidth * scale;
            const count = Math.max(
                1,
                Math.floor((chairs.height() || 0) / slotPx + WALL_CHAIRS_COUNT_EPSILON)
            );
            const height = count * slotPx;

            document.getElementById('itemLength').value = height / scale;

            /* Sync #itemNumChairs with the snapped count; the deferred updateItem() reads it to recompute height, so it MUST agree with #itemLength here or the row round-trips back to its pre-snap length. */
            const itemNumChairsInput = document.getElementById('itemNumChairs');
            if (itemNumChairsInput) itemNumChairsInput.value = count;

            /* Konva setter (not attrs.height=) so the Group's bbox cache is invalidated for tr.forceUpdate() / getClientRect(). */
            chairs.height(height);
            /* Rebuild bg Rect + chair Images (baked at the drag's last frame, before this snap shortened the group). */
            layoutWallChairsChildren(chairs);
            /* tr.forceUpdate() re-reads the bbox in place so the selection outline isn't stuck on the pre-snap size. */
            tr.forceUpdate();

            /* forceUpdate() only updates the Transformer cache in memory, not the screen — the auto-batchDraw loop stopped at gesture end, so repaint explicitly. */
            layerTransform.batchDraw();
        }

        allGuideLines.forEach(guideLine => {
            guideLine.destroy();
        });
        allGuideLines = [];

        if (tr.nodes().length === 1) {
            updateTransformedWall(tblWallFlr);

            setTimeout((theDeviceId) => {

                /* dimensionLine is intentionally excluded: the live transform handler already keeps its children correct, and routing it through updateItem() would rebuild the Group and flash the Transformer to local 0,0. */
                if (theDeviceId === 'tblShapeU' || theDeviceId === 'tblTrap' || isWallChairs(theDeviceId) || theDeviceId === 'couch' || theDeviceId === 'sphere' || theDeviceId === 'tblBullet') {
                    updateItem();
                }

            }, 100, theDeviceId);
        }
        // layerTransform.draw()
        /* Use updateItem so table is redrawn to proper shape on transformend. UpdateItem should be replaced with something not dependent on HTML fields */
    });

    /* wdText/vrcText/dimensionLine render their text via an inner Konva.Label, so skip the redundant floating overlay label. */
    if (attrs.data_labelField && !isTextItem(insertDevice.id) && !isDimensionLine(insertDevice.id)) {
        addLabel(tblWallFlr, attrs);
    }

    canvasNodesMap.set(tblWallFlr.id(), tblWallFlr);
}

/* todo: fix slipping of when stretching walls or tables */
function updateTransformedWall(node) {
    return;

    let fourCorners = findFourCornersOfNode(node);


    let fourCornersOriginal = findFourCornersOfNode(lastSelectedNodePosition);

    fourCorners.forEach((corner, index) => {

    });

}

/* returns a clone of the node include the data_  items */
function deepCopyNode(node) {
    let newNode = node.clone();
    let keys = Object.keys(node);
    keys.forEach(key => {
        if (key.startsWith('data_')) {
            newNode[key] = node[key];
        }
    })

    return newNode;
}

/* The wallChairs object needs to be resized by deleting and reinserting or the background image does not size correctly */
function updatWallChairsOnResize() {
    let redoTrNodes = false;
    VRC.state.roomItems.getItemsByParentGroup('tables', roomObj, allDeviceTypes).forEach((item) => {
        if (isWallChairs(item.data_deviceid)) {
            let node = groupTables.findOne('#' + item.id);
            redoTrNodes = true;
            if (node) {
                node.destroy();
                insertShapeItem(item.data_deviceid, 'tables', item, item.id, false)
            }
        }
    });

    /* only redraw tr.nodes() if wallChairs were used */
    if (redoTrNodes) trNodesFromUuids(roomObj.trNodes, false);
}
