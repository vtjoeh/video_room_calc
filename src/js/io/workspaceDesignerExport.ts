interface WorkspaceDesignerPrimitive extends Record<string, unknown> {
    id: string;
    position: Array<number | undefined>;
    rotation?: number[];
    width?: number;
    length?: number;
    height?: number;
}

interface WorkspaceDesignerPrimitiveItem extends WorkspaceDesignerExportItem {
    data_labelField?: string;
    data_vHeight?: number;
    data_trapNarrowWidth?: number;
    data_color?: { value: string };
    data_role?: { value: string };
    data_mount?: { value: string };
}

interface WorkspaceDesignerPrimitiveContext {
    roomWidth: number;
    roomLength: number;
    setLayerOnWorkspaceItem(output: WorkspaceDesignerPrimitive, item: WorkspaceDesignerExportItem): void;
    setGroupOnWorkspaceItem(output: WorkspaceDesignerPrimitive, item: WorkspaceDesignerExportItem): void;
}

interface WorkspaceDesignerMappedPrimitiveContext extends WorkspaceDesignerPrimitiveContext {
    workspaceKey: Record<string, WorkspaceDesignerKeyDefinition>;
    parseDataLabelFieldJson(item: WorkspaceDesignerPrimitiveItem): { xOffset?: number; yOffset?: number } | undefined;
    parseDataLabelFieldJson(item: WorkspaceDesignerPrimitiveItem, output: WorkspaceDesignerPrimitive): WorkspaceDesignerPrimitive;
}

interface WorkspaceDesignerOffsetPrimitiveContext extends WorkspaceDesignerMappedPrimitiveContext {
    swapXY: boolean;
    findNewTransformationCoordinate(item: Pick<WorkspaceDesignerExportItem, 'x' | 'y' | 'rotation'>, offsetX: number, offsetY: number): GeometryPoint;
}

interface WorkspaceDesignerDisplayContext extends WorkspaceDesignerOffsetPrimitiveContext {
    displayHeight: number;
    diagonalInches: number;
    displayHeight21_9: number;
    diagonalInches21_9: number;
    certifiedDisplays: CertifiedDisplayDefinition[];
    validateDisplaySizeAndModel(model: unknown, size: unknown): boolean;
}

interface WorkspaceDesignerTableContext extends WorkspaceDesignerOffsetPrimitiveContext {
    getItemCenter(item: WorkspaceDesignerExportItem): GeometryPoint;
}

interface WorkspaceDesignerFurnitureContext extends WorkspaceDesignerOffsetPrimitiveContext {
    diagonalInches: number;
    displayHeight: number;
    deviceTypes: Record<string, CatalogDefinition>;
    normalizeSvgPathWindingForWd(path: string): string;
    encodeDisplayItem(item: WorkspaceDesignerPrimitiveItem): WorkspaceDesignerPrimitive;
}

interface WorkspaceDesignerWallContext extends WorkspaceDesignerMappedPrimitiveContext {
    getItemCenter(item: WorkspaceDesignerExportItem): GeometryPoint;
    roomHeight?: number;
    defaultWallHeight: number;
    isCeilingHungItem(deviceId: string): boolean;
    deviceTypes: Record<string, CatalogDefinition>;
}

(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function encodeTextItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerPrimitiveContext): WorkspaceDesignerPrimitive {

        let x = (Number(item.x) || 0) - context.roomWidth / 2;
        let y = (Number(item.y) || 0) - context.roomLength / 2;
        let z = Number(item.data_zPosition) || 0;

        let text = (item.data_labelField || '').replace(/{.*?}/g, '').trim();

        /* Spread the labelField {...} blob (comment + unknown WD attrs) FIRST so VRC's known fields stay authoritative — see notes/WORKSPACE_DESIGNER.md "Comment & unknown-attribute preservation". */
        let extras: Record<string, unknown> = {};
        const jsonMatch = /{.*}/.exec(item.data_labelField || '');
        if (jsonMatch) {
            try {
                const parsed: unknown = JSON.parse(jsonMatch[0]);
                if (typeof parsed === 'object' && parsed !== null) extras = { ...parsed };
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

        let workspaceItem: WorkspaceDesignerPrimitive = {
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

    function encodeDisplayItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerDisplayContext): WorkspaceDesignerPrimitive {

        let x, y;
        let z = context.displayHeight / 1000;
        let displayScale = Number(item.data_diagonalInches) / context.diagonalInches;
        let attr = context.workspaceKey[item.data_deviceid];


        if (item.data_deviceid === 'display21_9') {
            z = context.displayHeight21_9 / 1000;
            displayScale = Number(item.data_diagonalInches) / context.diagonalInches21_9;
            item.role = 'ultrawide';

        }

        z = z * displayScale / 2; /* center of display */

        if ('data_zPosition' in item) {
            if (item.data_zPosition !== 0 && String(item.data_zPosition) !== '') {
                z = Number(item.data_zPosition) + z;
            };
        }

        if ('yOffset' in attr || 'xOffset' in attr || 'data_labelField' in item) {
            let yOffset = 0;
            let xOffset = 0;


            if ('yOffset' in attr) yOffset = Number(attr.yOffset);
            if ('xOffset' in attr) xOffset = Number(attr.xOffset);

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

        x = (Number(item.x) - (context.roomWidth) / 2);
        y = (Number(item.y) - (context.roomLength) / 2);

        let workspaceItem: WorkspaceDesignerPrimitive = {
            id: item.id,
            "position": [
                (context.swapXY ? x : y),
                z,
                (context.swapXY ? y : x)
            ],
            "rotation": [
                (Number(item.data_tilt) * (Math.PI / 180)) || 0,
                (Number(item.rotation) * -(Math.PI / 180)),
                (Number(item.data_slant) * (Math.PI / 180)) || 0,
            ],
            size: item.data_diagonalInches,
            "role": item.role
        }

        workspaceItem = { ...attr, ...workspaceItem };
        delete workspaceItem.idRegex;

        /* displayCustom: DISCAS attrs never leave the VRC, but a 21:9 aspect pick maps to WD's native ultrawide aspect. */
        if (item.data_deviceid === 'displayCustom' && item.data_aspectRatio != null && Math.abs(Number(item.data_aspectRatio) - 2.33) < 0.01) {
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
         * validateDisplaySizeAndModel guard below passes and the model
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

    function encodeTableItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerTableContext): WorkspaceDesignerPrimitive {

        let x: number, y: number, verticalHeight: number | null;
        let workspaceItem: WorkspaceDesignerPrimitive;
        let zPosition: number | undefined = 0;
        verticalHeight = 0;

        let xy = context.getItemCenter(item);

        let attr = context.workspaceKey[item.data_deviceid];

        x = (xy.x - context.roomWidth / 2);
        y = (xy.y - context.roomLength / 2);

        if ('yOffset' in attr || 'xOffset' in attr || 'data_labelField' in item) {
            let yOffset = 0;
            let xOffset = 0;

            if ('yOffset' in attr) yOffset = Number(attr.yOffset);
            if ('xOffset' in attr) xOffset = Number(attr.xOffset);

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
            if (item.data_zPosition !== 0 && String(item.data_zPosition) !== '') zPosition = item.data_zPosition;
        } else {
            zPosition = 0;
        }

        if ('data_vHeight' in item) {
            if (item.data_vHeight !== 0 && String(item.data_vHeight) !== '') {
                verticalHeight = Number(item.data_vHeight) + verticalHeight;
            } else {
                verticalHeight = null;
            }
        }

        workspaceItem = {
            id: item.id,
            "position": [
                (context.swapXY ? x : y),
                zPosition,
                (context.swapXY ? y : x)
            ],
            "rotation": [
                (Number(item.data_tilt) * (Math.PI / 180)) || 0,
                (Number(item.rotation) * -(Math.PI / 180)),
                (Number(item.data_slant) * (Math.PI / 180)) || 0,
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
            workspaceItem.rotation![1] = ((Number(item.rotation) - 180) * -(Math.PI / 180));
        }

        /* turn the couch 90 deg when converting from VRC to Designer */
        if (item.data_deviceid === 'couch') {
            workspaceItem.scale = [item.height, 1, 1]
            workspaceItem.rotation![1] = (Number(item.rotation) - 90) * -(Math.PI / 180);
        }

        /* The Workspace handles trapezoid/tappered tables differently than the VRC.  Make the conversion */
        if (item.data_deviceid === 'tblTrap') {
            if (Number(item.data_trapNarrowWidth) < Number(item.width)) {
                workspaceItem.width = Number(item.data_trapNarrowWidth);
                workspaceItem.taper = Number(item.width) - Number(item.data_trapNarrowWidth);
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

    function encodeFurnitureItem(newItem: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerFurnitureContext): WorkspaceDesignerPrimitive[] {

        let x, y, attr;
        let z: number | undefined = 0;
        let item = structuredClone(newItem);
        const workspaceItems: WorkspaceDesignerPrimitive[] = [];

        /* plants will be converted to christmas trees. Note: scale is different */
        /*
        if (item.data_deviceid === 'plant' && roomObj.workspace.theme === 'christmas') {
            item.data_deviceid = 'tree';
        }
         */

        if ((item.data_deviceid in context.workspaceKey)) {
            attr = context.workspaceKey[item.data_deviceid];
        } else {
            /* need to write to log and on screen for end user */
            console.info('Item not in workSpaceKey', item.data_deviceid);
            attr = context.workspaceKey.customVRC;
            attr.model = item.data_deviceid;
        }

        if (item.data_deviceid.startsWith('roomKitEqx')) {

            let newData_zPosition, deltaY;
            let leftDisplay = structuredClone(item);
            let rightDisplay = structuredClone(item);
            let displayRatio = 0.98;

            /* if the data_zPosition (height) is blank or null, set to 0 */
            if (!item.data_zPosition) {
                item.data_zPosition = 0;
            }

            let deltaX = (Number(item.data_diagonalInches) / 12 / 3.804 * displayRatio) / 2; /* convert inches to meters, multiply by ratio and take half */

            let newDisplayHeight = Number(item.data_diagonalInches) / context.diagonalInches * context.displayHeight / 1000;

            if (item.data_deviceid === 'roomKitEqxFS') {
                newData_zPosition = 1.76 + Number(item.data_zPosition) - newDisplayHeight;
                deltaY = -0.07;
            }
            else if (item.data_deviceid === 'roomKitEqxWS') {
                newData_zPosition = 1.76 + Number(item.data_zPosition) - newDisplayHeight;
                deltaY = -0.12;
            }
            else {
                newData_zPosition = 1.081 + Number(item.data_zPosition) - newDisplayHeight;
                deltaY = -0.12;
            }

            let leftDisplayXY = context.findNewTransformationCoordinate(item, -deltaX, deltaY);
            let rightDisplayXY = context.findNewTransformationCoordinate(item, deltaX, deltaY);

            leftDisplay.data_deviceid = 'displaySngl';
            leftDisplay.id = 'display-KitEQX-L~' + item.data_deviceid + '-' + leftDisplay.id;
            leftDisplay.x = leftDisplayXY.x;
            leftDisplay.y = leftDisplayXY.y;
            leftDisplay.data_zPosition = newData_zPosition;
            leftDisplay.role = 'secondScreen';
            workspaceItems.push(context.encodeDisplayItem(leftDisplay));

            rightDisplay.data_deviceid = 'displaySngl';
            rightDisplay.id = 'display-KitEQX-R~' + item.data_deviceid + '-' + rightDisplay.id;

            rightDisplay.x = rightDisplayXY.x;
            rightDisplay.y = rightDisplayXY.y;
            rightDisplay.data_zPosition = newData_zPosition;
            rightDisplay.role = 'firstScreen';

            workspaceItems.push(context.encodeDisplayItem(rightDisplay));

        }


        if ('data_zPosition' in item) {
            if (item.data_zPosition !== 0 && String(item.data_zPosition) !== '') z = item.data_zPosition;
        }


        if ('yOffset' in attr || 'xOffset' in attr || 'data_labelField' in item) {
            let yOffset = 0;
            let xOffset = 0;


            if ('yOffset' in attr) yOffset = Number(attr.yOffset);
            if ('xOffset' in attr) xOffset = Number(attr.xOffset);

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

        x = (Number(item.x) - (context.roomWidth) / 2);
        y = (Number(item.y) - (context.roomLength) / 2);

        if ('vertOffset' in attr) {
            z = Number(z) + Number(attr.vertOffset);
        }

        if (item.data_deviceid === 'cylinder' || item.data_deviceid === 'sphere' || item.data_deviceid === 'cone') {
            x = x + Number(item.width) / 2;
            y = y + Number(item.width) / 2;
        }

        let workspaceItem: WorkspaceDesignerPrimitive = {
            id: item.id,
            "position": [
                (context.swapXY ? x : y),
                z,
                (context.swapXY ? y : x)
            ],
            "rotation": [
                (Number(item.data_tilt) * (Math.PI / 180)) || 0,
                (Number(item.rotation) * -(Math.PI / 180)),
                (Number(item.data_slant) * (Math.PI / 180)) || 0,
            ]
        }

        workspaceItem = { ...workspaceItem, ...attr };

        delete workspaceItem.idRegex;

        if (item.data_deviceid === 'sphere') {
            workspaceItem.radius = Number(item.width) / 2;
        }

        if (item.data_deviceid === 'cylinder' || item.data_deviceid === 'cone') {
            let zPosition = item.data_zPosition || 0;
            z = zPosition - (Number(item.width) / 2);
        }

        if ('data_role' in item && item.data_role) {
            workspaceItem.role = item.data_role.value;
            if (workspaceItem.role === 'presentertrack2') {
                workspaceItem.role = 'presentertrack';
            } else if (workspaceItem.role === 'crossviewPresenterTrack') {
                workspaceItem.role = 'crossview+presentertrack'
            }
        }

        if ('data_ceilingHeight' in item && item.data_ceilingHeight) {
            workspaceItem.ceilingHeight = item.data_ceilingHeight;
        }

        if ('data_isItemOnStage' in item) {
            workspaceItem.ignore = !item.data_isItemOnStage;
        }

        if ('data_color' in item && item.data_color) {
            workspaceItem.color = item.data_color.value;
        }

        if ('data_mount' in item && item.data_mount) {
            /* items like the PTZ 4K camera may be flipped */
            if (item.data_mount.value.startsWith('flipped')) {
                workspaceItem.scale = [1, -1, 1];
            }
            else if (item.data_mount.value.startsWith('stdMount')) {
                workspaceItem.scale = [1, 1, 1];
            }
            else {
                workspaceItem.mount = item.data_mount.value;
            }
        }

        if (item.data_deviceid.startsWith('ceilingMount')) {
            workspaceItem.scale = [1, item.data_vHeight, 1];
        };

        /* coverage of analog Ceiling Mic shows 180 from above */
        if (item.data_deviceid === 'ceilingMic') {
            workspaceItem.sphere = 'quarter';
        }

        if (item.data_hiddenInDesigner) {
            workspaceItem.hidden = true;
        }

        if ('data_vHeight' in item && item.data_vHeight && item.data_deviceid === 'pathShape') {
            workspaceItem.thickness = item.data_vHeight;
        }

        if ('data_labelField' in item) {
            workspaceItem = context.parseDataLabelFieldJson(item, workspaceItem);
        }

        if (item.data_deviceid === 'pathShape' && typeof workspaceItem.path === 'string') {
            workspaceItem.path = context.normalizeSvgPathWindingForWd(workspaceItem.path);
        }

        /* Fill/opacity push MUST run after parseDataLabelFieldJson() so Details-picker values beat legacy label-JSON keys; opacity emitted as a STRING per WD convention. */
        const __deviceDefFurnRT = context.deviceTypes[item.data_deviceid];
        if (__deviceDefFurnRT && __deviceDefFurnRT.configurableColor && item.data_fill) {
            workspaceItem.color = item.data_fill;
        }
        if (__deviceDefFurnRT && __deviceDefFurnRT.wdOpacity && item.data_opacity != null) {
            workspaceItem.opacity = String(item.data_opacity);
        }

        /* WD drops color sent without opacity — whenever color is set, always emit opacity (default "1"); runs last so it sees the final state. */
        if (__deviceDefFurnRT && __deviceDefFurnRT.configurableColor
            && workspaceItem.color && !('opacity' in workspaceItem)) {
            workspaceItem.opacity = "1";
        }

        /* WD drops pathShape color at opacity exactly 1 — clamp to the "0.999" sentinel, mirrored by the import-side snap-back (see CLAUDE.md "pathShape-only WD opacity sentinel"). */
        if (item.data_deviceid === 'pathShape'
            && 'opacity' in workspaceItem
            && Number(workspaceItem.opacity) === 1) {
            workspaceItem.opacity = "0.999";
        }

        if ('vertOffset' in workspaceItem) {
            delete workspaceItem.vertOffset;
        }

        if ('yOffset' in workspaceItem) {
            delete workspaceItem.yOffset;
        }

        if ('xOffset' in workspaceItem) {
            delete workspaceItem.xOffset;
        }

        context.setLayerOnWorkspaceItem(workspaceItem, item);
        context.setGroupOnWorkspaceItem(workspaceItem, item);
        workspaceItems.push(workspaceItem);
        return workspaceItems;
    }

    function encodeWallItem(item: WorkspaceDesignerPrimitiveItem, context: WorkspaceDesignerWallContext): WorkspaceDesignerPrimitive {

        let swapXY = true;

        let x: number, y: number, z: number, verticalHeight: number;
        let workspaceItem: WorkspaceDesignerPrimitive;

        let xy = context.getItemCenter(item);

        let attr = context.workspaceKey[item.data_deviceid];

        x = (xy.x - context.roomWidth / 2);
        y = (xy.y - context.roomLength / 2);

        verticalHeight = context.defaultWallHeight;

        if ('data_vHeight' in item && item.data_vHeight) {
            verticalHeight = item.data_vHeight;
        } else {
            verticalHeight = context.roomHeight || context.defaultWallHeight;
        }

        if (isNaN(verticalHeight)) {
            verticalHeight = Number(context.defaultWallHeight);
        }

        if ('data_zPosition' in item) {
            if (item.data_zPosition !== 0 && String(item.data_zPosition) !== '') {
                z = Number(item.data_zPosition) + (verticalHeight / 2);
            } else {
                z = (verticalHeight / 2);
            }

        } else {
            z = (verticalHeight / 2);
        }

        if (item.data_deviceid === 'sphere') {
            if (item.data_zPosition) {
                z = item.data_zPosition + (Number(item.width) / 2);
            }
            else {
                z = (Number(item.width) / 2);
            }

        }




        /* Fix hundreths place rounding error messing with placement of carpet to keep it from overlapping with table base */
        if (item.data_deviceid === 'carpet') {
            z = Math.round((z - 0.005) * 100) / 100;
        }

        workspaceItem = {
            "objectType": "wall",
            id: item.id,
            "position": [
                (swapXY ? x : y),
                z,
                (swapXY ? y : x)
            ],
            "rotation": [
                (Number(item.data_slant) * -(Math.PI / 180)) || 0,
                ((Number(item.rotation) - 90) * -(Math.PI / 180)),
                (Number(item.data_tilt) * (Math.PI / 180)) || 0,
            ],
            "height": verticalHeight,
            "length": item.width,
            "width": item.height,
        }

        if (context.isCeilingHungItem(item.data_deviceid) && item.data_deviceid !== 'cylinderPole') {
            /* Ceiling-hung wall/box: user-entered base z, height derived up to the ceiling (all meters here). */
            const hungCeilH = Number(context.roomHeight) || context.defaultWallHeight;
            const hungBaseZ = Number(item.data_zPosition) || 0;
            workspaceItem.height = Math.max(0.01, hungCeilH - hungBaseZ);
            workspaceItem.position[1] = hungBaseZ + workspaceItem.height / 2;
        }

        if (item.data_deviceid === 'sphere') {
            workspaceItem.radius = Number(item.width) / 2;
            delete workspaceItem.width;
            delete workspaceItem.height;
            delete workspaceItem.rotation;
        }

        if (item.data_deviceid === 'cylinder' || item.data_deviceid === 'cylinderPole') {
            workspaceItem.radius = Number(item.width) / 2;

            if (item.data_deviceid === 'cylinderPole') {
                /* Ceiling Pole: user-entered base z, length derived up to the ceiling (all meters here). */
                const poleCeilH = Number(context.roomHeight) || context.defaultWallHeight;
                const poleBaseZ = Number(item.data_zPosition) || 0;
                workspaceItem.length = Math.max(0.01, poleCeilH - poleBaseZ);
                workspaceItem.position[1] = poleBaseZ + workspaceItem.length / 2;
            }
            else if ('data_vHeight' in item && item.data_vHeight) {
                workspaceItem.length = item.data_vHeight;
            } else {
                workspaceItem.length = context.roomHeight || context.defaultWallHeight;
            }

            workspaceItem.rotation![0] = (Number(item.data_tilt) * (Math.PI / 180)) || 0;
            workspaceItem.rotation![1] = (Number(item.rotation) * -(Math.PI / 180)) || 0;
            workspaceItem.rotation![2] = (Number(item.data_slant) * (Math.PI / 180)) || 0;

            delete workspaceItem.width;
            delete workspaceItem.height;
        }

        if (item.data_deviceid === 'cone') {
            workspaceItem.radius = Number(item.width) / 2;
            workspaceItem.radius2 = Number(item.data_radius2) || 0;

            if ('data_vHeight' in item && item.data_vHeight) {
                workspaceItem.length = item.data_vHeight;
            } else {
                workspaceItem.length = context.roomHeight || context.defaultWallHeight;
            }

            workspaceItem.rotation![0] = (Number(item.data_tilt) * (Math.PI / 180)) || 0;
            workspaceItem.rotation![1] = (Number(item.rotation) * -(Math.PI / 180)) || 0;
            workspaceItem.rotation![2] = (Number(item.data_slant) * (Math.PI / 180)) || 0;

            delete workspaceItem.width;
            delete workspaceItem.height;
        }



        if (item.id === 'primaryCeiling') {
            workspaceItem.scale = [item.height, verticalHeight, item.width];
            workspaceItem.objectType = 'ceiling';
            delete workspaceItem.height;
            delete workspaceItem.length;
            delete workspaceItem.width;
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

        /* Fill/opacity WD export, gated on device-def flags (never coexists with dropdown data_color); opacity emitted as a STRING — see CLAUDE.md "Configurable Fill & Opacity". */
        const __deviceDefWdRT = context.deviceTypes[item.data_deviceid];
        if (__deviceDefWdRT && __deviceDefWdRT.configurableColor && item.data_fill) {
            workspaceItem.color = item.data_fill;
        }
        if (__deviceDefWdRT && __deviceDefWdRT.wdOpacity && item.data_opacity != null) {
            workspaceItem.opacity = String(item.data_opacity);
        }
        /* VRC-only canvas line style; vrc-prefixed per the WD attr naming contract. */
        if (__deviceDefWdRT && __deviceDefWdRT.lineTypeOption && item.data_lineType) {
            workspaceItem.vrcLineType = item.data_lineType;
        }

        if (item.data_deviceid === 'cone'
            && __deviceDefWdRT && __deviceDefWdRT.configurableColor
            && workspaceItem.color && !('opacity' in workspaceItem)) {
            workspaceItem.opacity = "1";
        }

        /* WD quirk mirrors pathShape: cylinder-cone with opacity exactly 1
         * silently drops the color tint. Clamp to "0.999" so a colored
         * cone keeps its tint; the import side snaps >= 0.999 back to
         * the implicit default for round-trip fidelity. */
        if (item.data_deviceid === 'cone'
            && 'opacity' in workspaceItem
            && Number(workspaceItem.opacity) === 1) {
            workspaceItem.opacity = "0.999";
        }

        if (item.data_hiddenInDesigner) {
            workspaceItem.hidden = true;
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
        encodeFurnitureItem: encodeFurnitureItem,
        encodeWallItem: encodeWallItem,
    };
})();
