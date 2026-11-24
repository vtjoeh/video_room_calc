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

    window.VRC.io.workspaceDesignerExport = {
        encodeTextItem: encodeTextItem,
    };
})();
