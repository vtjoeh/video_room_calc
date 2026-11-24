(function () {
    window.VRC = window.VRC || {};
    window.VRC.state = window.VRC.state || {};

    function getDefaultLayers() {
        return [
            { name: 'Default', visible: true, locked: false, layerid: '0' },
            { name: 'Ceiling', visible: true, locked: false, layerid: '1' },
        ];
    }

    function ensureDefaultLayers(layers) {
        if (!layers.find(layer => layer.layerid === '0')) {
            layers.unshift({ name: 'Default', visible: true, locked: false, layerid: '0' });
        }
        if (!layers.find(layer => layer.layerid === '1')) {
            const defaultIndex = layers.findIndex(layer => layer.layerid === '0');
            layers.splice(defaultIndex + 1, 0, { name: 'Ceiling', visible: true, locked: false, layerid: '1' });
        }
    }

    function getLayerById(layerId, layers) {
        if (!layers) return null;
        return layers.find(layer => layer.layerid === layerId) || null;
    }

    function isItemInHiddenLayer(itemOrNode, layers) {
        if (!itemOrNode) return false;
        const layer = getLayerById(itemOrNode.data_layerId || '0', layers);
        return !!(layer && layer.visible === false);
    }

    function isItemInLockedLayer(itemOrNode, layers) {
        if (!itemOrNode) return false;
        const layer = getLayerById(itemOrNode.data_layerId || '0', layers);
        return !!(layer && layer.locked);
    }

    function removeHiddenLayerItemsForExport(roomToExport, layers) {
        if (!roomToExport || !Array.isArray(roomToExport.items) || !layers) return;
        const hiddenLayerIds = new Set(
            layers.filter(layer => layer.visible === false).map(layer => layer.layerid)
        );
        if (hiddenLayerIds.size === 0) return;
        roomToExport.items = roomToExport.items.filter(item => {
            const layerId = item.data_layerId || '0';
            return !hiddenLayerIds.has(layerId);
        });
        if (Array.isArray(roomToExport.customItems)) {
            roomToExport.customItems = roomToExport.customItems.filter(customItem => {
                const layerId = customItem.data_layerId || '0';
                return !hiddenLayerIds.has(layerId);
            });
        }
    }

    function nextLayerUrlNumber(layers) {
        const used = layers
            .filter(layer => layer.layerid !== '0' && layer.layerid !== '1' && layer._urlNum != null)
            .map(layer => layer._urlNum);
        for (let number = 20; ; number++) {
            if (!used.includes(number)) return number;
        }
    }

    window.VRC.state.layers = {
        getDefault: getDefaultLayers,
        ensureDefault: ensureDefaultLayers,
        getById: getLayerById,
        isItemHidden: isItemInHiddenLayer,
        isItemLocked: isItemInLockedLayer,
        removeHiddenItemsForExport: removeHiddenLayerItemsForExport,
        nextUrlNumber: nextLayerUrlNumber,
    };
})();
