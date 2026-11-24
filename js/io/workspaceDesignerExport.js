(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function encodeTextItem(item, context) {

        let x = (Number(item.x) || 0) - context.roomWidth / 2;
        let y = (Number(item.y) || 0) - context.roomLength / 2;
        let z = Number(item.data_zPosition) || 0;

        let text = (item.data_labelField || '').replace(/{.*?}/g, '').trim();

        /* Spread the labelField {...} blob (comment + unknown WD attrs) FIRST so VRC's known fields stay authoritative — see notes/WORKSPACE_DESIGNER.md "Comment & unknown-attribute preservation". */
        let extras = {};
        const jsonMatch = /{.*}/.exec(item.data_labelField || '');
        if (jsonMatch) {
            try {
                extras = JSON.parse(jsonMatch[0]);
            } catch (e) {
                console.info('Error parsing wdText JSON blob', jsonMatch);
            }
        }

        /* Rotation: WD uses radians on three axes — mirror of
         * wallStd/cylinder. rotation[0]=tilt (X), rotation[1]=item.rotation
         * around vertical Y (sign-flipped to match WD's CCW convention),
         * rotation[2]=lean/slant (Z). */
        let rotationX = ((Number(item.data_tilt) || 0) * (Math.PI / 180));
        let rotationY = ((Number(item.rotation) || 0) * -(Math.PI / 180));
        let rotationZ = ((Number(item.data_slant) || 0) * (Math.PI / 180));

        let workspaceItem = {
            ...extras,
            objectType: 'text',
            id: item.id,
            text: text,
            position: [x, z, y],
            rotation: [rotationX, rotationY, rotationZ],
            size: Number(item.data_fontSize) || 20,
            color: item.data_fill || 'black',
        };

        /* wdOpacity export — mirror of the workspaceObjWallPush pattern
         * (gated on the device-def `wdOpacity` flag). Only emit when
         * the user explicitly set an opacity; absent ⇒ WD default. */
        if (item.data_opacity != null) {
            workspaceItem.opacity = String(item.data_opacity);
        }

        context.setLayerOnWorkspaceItem(workspaceItem, item);
        context.setGroupOnWorkspaceItem(workspaceItem, item);

        if (item.data_hiddenInDesigner) {
            workspaceItem.hidden = true;
        }

        return workspaceItem;
    }

    function encodeDisplayItem(item, context) {

        let x, y;
        let z = context.displayHeight / 1000;
        let displayScale = item.data_diagonalInches / context.diagonalInches;
        let attr = context.workspaceKey[item.data_deviceid];


        if (item.data_deviceid === 'display21_9') {
            z = context.displayHeight21_9 / 1000;
            displayScale = item.data_diagonalInches / context.diagonalInches21_9;
            item.role = 'ultrawide';

        }

        z = z * displayScale / 2; /* center of display */

        if ('data_zPosition' in item) {
            if (item.data_zPosition != "") {
                z = item.data_zPosition + z;
            };
        }

        if ('yOffset' in attr || 'xOffset' in attr || 'data_labelField' in item) {
            let yOffset = 0;
            let xOffset = 0;


            if ('yOffset' in attr) yOffset = attr.yOffset;
            if ('xOffset' in attr) xOffset = attr.xOffset;

            if ('data_labelField' in item) {
                let labelParsed = context.parseDataLabelFieldJson(item);
                if (labelParsed) {
                    xOffset = labelParsed.xOffset || xOffset;
                    yOffset = labelParsed.yOffset || yOffset;
                }
            }

            let newXY = context.findNewTransformationCoordinate(item, xOffset, yOffset);

            item.y = newXY.y;
            item.x = newXY.x;
        }

        x = (item.x - (context.roomWidth) / 2);
        y = (item.y - (context.roomLength) / 2);

        let workspaceItem = {
            id: item.id,
            "position": [
                (context.swapXY ? x : y),
                z,
                (context.swapXY ? y : x)
            ],
            "rotation": [
                ((item.data_tilt) * (Math.PI / 180)) || 0,
                ((item.rotation) * -(Math.PI / 180)),
                ((item.data_slant) * (Math.PI / 180)) || 0,
            ],
            size: item.data_diagonalInches,
            "role": item.role
        }

        workspaceItem = { ...attr, ...workspaceItem };
        delete workspaceItem.idRegex;

        /* displayCustom: DISCAS attrs never leave the VRC, but a 21:9 aspect pick maps to WD's native ultrawide aspect. */
        if (item.data_deviceid === 'displayCustom' && item.data_aspectRatio != null && Math.abs(item.data_aspectRatio - 2.33) < 0.01) {
            workspaceItem.aspect = '21:9';
        }

        if ('data_role' in item && item.data_role) {
            workspaceItem.role = item.data_role.value;
        }

        if ('data_color' in item && item.data_color) {
            workspaceItem.color = item.data_color.value;
        }

        if ('data_mount' in item && item.data_mount) {
            workspaceItem.mount = item.data_mount.value;
        }

        if (item.data_hiddenInDesigner) {
            workspaceItem.hidden = true;
        }


        if ('data_labelField' in item) {
            workspaceItem = context.parseDataLabelFieldJson(item, workspaceItem);
        }

        /* certifiedDisplay: emit the WD model/aspect/size from the picked
         * catalogue entry. size is locked to the model, so the
         * context.validateDisplaySizeAndModel guard below passes and the model
         * survives the export (round-trips back to certifiedDisplay on
         * import via the screen+model override). */
        if (item.data_deviceid === 'certifiedDisplay' && item.data_certifiedDisplayIndex != null) {
            const cdEntry = context.certifiedDisplays.find(d => d.index === Number(item.data_certifiedDisplayIndex));
            if (cdEntry) {
                workspaceItem.model = cdEntry.model;
                workspaceItem.aspect = cdEntry.aspect;
                workspaceItem.size = cdEntry.size;
            }
        }

        if ('model' in workspaceItem && 'size' in workspaceItem) {

            if (!context.validateDisplaySizeAndModel(workspaceItem.model, workspaceItem.size)) {
                console.info('Model and size inches mismatch:', workspaceItem.model, workspaceItem.size, 'Removing model from display.');
                delete workspaceItem.model;
            }
        }



        if ('data_isItemOnStage' in item) {
            workspaceItem.ignore = !item.data_isItemOnStage;
        }

        if ('yOffset' in workspaceItem) {
            delete workspaceItem.yOffset;
        }

        if ('xOffset' in workspaceItem) {
            delete workspaceItem.xOffset;
        }

        context.setLayerOnWorkspaceItem(workspaceItem, item);
        context.setGroupOnWorkspaceItem(workspaceItem, item);
        return workspaceItem;
    }

    function encodeTableItem(item, context) {

        let x, y, z, verticalHeight, workspaceItem;
        z = 0;
        verticalHeight = 0;

        let xy = context.getItemCenter(item);

        let attr = context.workspaceKey[item.data_deviceid];

        x = (xy.x - context.roomWidth / 2);
        y = (xy.y - context.roomLength / 2);

        if ('yOffset' in attr || 'xOffset' in attr || 'data_labelField' in item) {
            let yOffset = 0;
            let xOffset = 0;

            if ('yOffset' in attr) yOffset = attr.yOffset;
            if ('xOffset' in attr) xOffset = attr.xOffset;

            if ('data_labelField' in item) {
                let labelParsed = context.parseDataLabelFieldJson(item);
                if (labelParsed) {
                    xOffset = labelParsed.xOffset || xOffset;
                    yOffset = labelParsed.yOffset || yOffset;
                }
            }

            let newXY = context.findNewTransformationCoordinate({ x: x, y: y, rotation: item.rotation }, xOffset, yOffset);

            y = newXY.y;
            x = newXY.x;
        }

        if ('data_zPosition' in item) {
            if (item.data_zPosition != "") z = item.data_zPosition;
        } else {
            z = 0;
        }

        if ('data_vHeight' in item) {
            if (item.data_vHeight != "") {
                verticalHeight = item.data_vHeight + verticalHeight;
            } else {
                verticalHeight = null;
            }
        }

        workspaceItem = {
            id: item.id,
            "position": [
                (context.swapXY ? x : y),
                z,
                (context.swapXY ? y : x)
            ],
            "rotation": [
                ((item.data_tilt) * (Math.PI / 180)) || 0,
                ((item.rotation) * -(Math.PI / 180)),
                ((item.data_slant) * (Math.PI / 180)) || 0,
            ],
            "width": item.width,
            "length": item.height
        }

        // TODO: come back to this once the WD json api is set
        // if(item.data_deviceid === 'tblBullet' && 'data_role' in item && item.data_role.index === 1){
        //
        //     workspaceItem.radius = 0;
        // }


        if (verticalHeight) {
            workspaceItem.height = verticalHeight;
        }

        /* tblSchoolDesk does not support radius or radiusRight in the Workspace Designer, remove if present */
        if ('tblRectRadius' in item && item.data_deviceid != 'tblSchoolDesk' && item.data_deviceid != 'tblDesk') {
            workspaceItem.radius = item.tblRectRadius;
        }

        if ('tblRectRadiusRight' in item && item.data_deviceid != 'tblSchoolDesk' && item.data_deviceid != 'tblDesk') {
            workspaceItem.radiusRight = item.tblRectRadiusRight;
        }

        /* flip school desks around when converting from the VRC to the Designer.  This way the desk is facing forward when rendered */
        if (item.data_deviceid === 'tblSchoolDesk') {
            workspaceItem.rotation[1] = ((item.rotation - 180) * -(Math.PI / 180));
        }

        /* turn the couch 90 deg when converting from VRC to Designer */
        if (item.data_deviceid === 'couch') {
            workspaceItem.scale = [item.height, 1, 1]
            workspaceItem.rotation[1] = (item.rotation - 90) * -(Math.PI / 180);
        }

        /* The Workspace handles trapezoid/tappered tables differently than the VRC.  Make the conversion */
        if (item.data_deviceid === 'tblTrap') {
            if (item.data_trapNarrowWidth < item.width) {
                workspaceItem.width = Number(item.data_trapNarrowWidth);
                workspaceItem.taper = item.width - item.data_trapNarrowWidth;
            }
            else {
                workspaceItem.width = Number(item.width); /* if data_trapNarrowWidth > table.width, just use the table.width */
                workspaceItem.taper = 0;
            }
        }

        workspaceItem = { ...workspaceItem, ...attr };
        delete workspaceItem.idRegex;

        if ('data_role' in item && item.data_role) {
            workspaceItem.role = item.data_role.value;
        }

        if ('data_color' in item && item.data_color) {
            workspaceItem.color = item.data_color.value;
        }

        if ('data_mount' in item && item.data_mount) {
            workspaceItem.mount = item.data_mount.value;
        }

        if (item.data_hiddenInDesigner) {
            workspaceItem.hidden = true;
        }

        if ('yOffset' in workspaceItem) {
            delete workspaceItem.yOffset;
        }

        if ('xOffset' in workspaceItem) {
            delete workspaceItem.xOffset;
        }

        if ('data_labelField' in item) {
            workspaceItem = context.parseDataLabelFieldJson(item, workspaceItem);
        }

        context.setLayerOnWorkspaceItem(workspaceItem, item);
        context.setGroupOnWorkspaceItem(workspaceItem, item);
        return workspaceItem;
    }

    window.VRC.io.workspaceDesignerExport = {
        encodeTextItem: encodeTextItem,
        encodeDisplayItem: encodeDisplayItem,
        encodeTableItem: encodeTableItem,
    };
})();
