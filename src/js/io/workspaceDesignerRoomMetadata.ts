(function () {
    window.VRC = window.VRC || {};
    window.VRC.io = window.VRC.io || {};

    function append(
        workspaceObj: WorkspaceDesignerRoomPayload,
        roomObj: RoomObject,
        context: { round(value: number): number },
    ): void {
        /* VRC Groups round-trip through data.vrc.groups. The importer rebuilds groupMembers from data_groupId. Empty groups are skipped. */
        if (Array.isArray(roomObj.groups) && roomObj.groups.length > 0) {
            const groupRatio = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
            const exportedGroups: Record<string, unknown>[] = [];
            roomObj.groups.forEach((g: RoomEntityRecord) => {
                if (!g || !g.groupid) return;
                if (Array.isArray(g.groupMembers) && g.groupMembers.length === 0) return;
                const exportedGroup: Record<string, unknown> = {
                    groupid: g.groupid,
                    name: g.name || '',
                    x: context.round(Number(g.x || 0) * groupRatio),
                    y: context.round(Number(g.y || 0) * groupRatio),
                    width: context.round(Number(g.width || 0) * groupRatio),
                    height: context.round(Number(g.height || 0) * groupRatio),
                    rotation: g.rotation || 0,
                    data_zPosition: context.round(Number(g.data_zPosition || 0) * groupRatio),
                };
                /* Emit the layer NAME (not UUID) so it's stable across UUID-regenerating round-trips; Default ('0') implicit. Lookup via roomObj.layers (convertToMeters drops roomObj2.layers). */
                const groupLayerId = g.data_layerId;
                if (groupLayerId && groupLayerId !== '0' && roomObj.layers) {
                    const groupLayer = roomObj.layers.find(l => l.layerid === groupLayerId);
                    if (groupLayer && groupLayer.name) exportedGroup.layerName = groupLayer.name;
                }
                exportedGroups.push(exportedGroup);
            });
            if (exportedGroups.length > 0) {
                workspaceObj.data.vrc.groups = exportedGroups;
            }
        }

        /* VRC CustomItems round-trip via data.vrc.customItems , mirror of the Groups block above (meters, VRC top-left, members rebuilt on import, empties skipped, layerName). */
        if (Array.isArray(roomObj.customItems) && roomObj.customItems.length > 0) {
            const customItemRatio = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
            const exportedCustomItems: Record<string, unknown>[] = [];
            roomObj.customItems.forEach((c: RoomEntityRecord) => {
                if (!c || !c.customitemid) return;
                if (Array.isArray(c.customItemMembers) && c.customItemMembers.length === 0) return;
                const exportedCustomItem: Record<string, unknown> = {
                    customitemid: c.customitemid,
                    /* Family/template id , round-trips so Save/Open Workspace preserves Library identity; omitted if missing (importer assigns a fresh baseId). */
                    customItemBaseId: c.customItemBaseId || undefined,
                    name: c.name || '',
                    /* Optional metadata, emitted only when present so older importers don't see empty-string noise. */
                    author: c.author || undefined,
                    description: c.description || undefined,
                    version: c.version || undefined,
                    x: context.round(Number(c.x || 0) * customItemRatio),
                    y: context.round(Number(c.y || 0) * customItemRatio),
                    width: context.round(Number(c.width || 0) * customItemRatio),
                    height: context.round(Number(c.height || 0) * customItemRatio),
                    rotation: c.rotation || 0,
                    data_zPosition: context.round(Number(c.data_zPosition || 0) * customItemRatio),
                };
                if (!exportedCustomItem.customItemBaseId) delete exportedCustomItem.customItemBaseId;
                if (!exportedCustomItem.author) delete exportedCustomItem.author;
                if (!exportedCustomItem.description) delete exportedCustomItem.description;
                if (!exportedCustomItem.version) delete exportedCustomItem.version;
                if (Array.isArray(roomObj.items)) {
                    const nested = roomObj.items
                        .filter((it: PlacedItemRecord) => it.data_customItemId === c.customitemid && it.data_groupId)
                        .map((it: PlacedItemRecord) => it.id);
                    if (nested.length) exportedCustomItem.customItemMembers = nested;
                }
                const customItemLayerId = c.data_layerId;
                if (customItemLayerId && customItemLayerId !== '0' && roomObj.layers) {
                    const customItemLayer = roomObj.layers.find(l => l.layerid === customItemLayerId);
                    if (customItemLayer && customItemLayer.name) exportedCustomItem.layerName = customItemLayer.name;
                }
                exportedCustomItems.push(exportedCustomItem);
            });
            if (exportedCustomItems.length > 0) {
                workspaceObj.data.vrc.customItems = exportedCustomItems;
            }
        }

        /* VRC-only vrcText items round-trip via data.vrc.vrcTexts[] (WD can't render them, so they're excluded from customObjects and stashed here verbatim in meters, VRC top-left frame; layer emitted as layerName; data_groupId/data_customItemId ride through). */
        if (Array.isArray(roomObj.items)) {
            const vrcTextRatio = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
            const exportedVrcTexts: PlacedItemRecord[] = [];
            roomObj.items.forEach((it: PlacedItemRecord) => {
                if (!it || it.data_deviceid !== 'vrcText') return;
                const exportedVrcText = structuredClone(it);
                /* Unit-scaled numeric fields (width/height preserved for completeness; data_zPosition kept even at 0 for uniform wire shape). */
                if (typeof exportedVrcText.x === 'number') {
                    exportedVrcText.x = context.round(exportedVrcText.x * vrcTextRatio);
                }
                if (typeof exportedVrcText.y === 'number') {
                    exportedVrcText.y = context.round(exportedVrcText.y * vrcTextRatio);
                }
                if (typeof exportedVrcText.width === 'number') {
                    exportedVrcText.width = context.round(exportedVrcText.width * vrcTextRatio);
                }
                if (typeof exportedVrcText.height === 'number') {
                    exportedVrcText.height = context.round(exportedVrcText.height * vrcTextRatio);
                }
                if (typeof exportedVrcText.data_zPosition === 'number') {
                    exportedVrcText.data_zPosition = context.round(exportedVrcText.data_zPosition * vrcTextRatio);
                }
                /* Swap data_layerId UUID for layerName (Default '0' omitted); lookup via roomObj.layers. */
                const vrcTextLayerId = exportedVrcText.data_layerId;
                if (vrcTextLayerId && vrcTextLayerId !== '0' && roomObj.layers) {
                    const vrcTextLayer = roomObj.layers.find(l => l.layerid === vrcTextLayerId);
                    if (vrcTextLayer && vrcTextLayer.name) exportedVrcText.layerName = vrcTextLayer.name;
                }
                delete exportedVrcText.data_layerId;
                exportedVrcTexts.push(exportedVrcText);
            });
            if (exportedVrcTexts.length > 0) {
                workspaceObj.data.vrc.vrcTexts = exportedVrcTexts;
            }
        }

        /* VRC-only dimensionLine items round-trip via data.vrc.dimensionLines[] , mirror of the vrcTexts block above. */
        if (Array.isArray(roomObj.items)) {
            const dimLineRatio = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
            const exportedDimLines: PlacedItemRecord[] = [];
            roomObj.items.forEach((it: PlacedItemRecord) => {
                if (!it || it.data_deviceid !== 'dimensionLine') return;
                const exported = structuredClone(it);
                if (typeof exported.x === 'number') {
                    exported.x = context.round(exported.x * dimLineRatio);
                }
                if (typeof exported.y === 'number') {
                    exported.y = context.round(exported.y * dimLineRatio);
                }
                if (typeof exported.width === 'number') {
                    exported.width = context.round(exported.width * dimLineRatio);
                }
                if (typeof exported.height === 'number') {
                    exported.height = context.round(exported.height * dimLineRatio);
                }
                if (typeof exported.data_zPosition === 'number') {
                    exported.data_zPosition = context.round(exported.data_zPosition * dimLineRatio);
                }
                /* data_lineWidth/data_pointerSize are unit-agnostic pt-like units (1 ≈ 0.01m, like data_fontSize); renderer applies *0.01m*scale at paint time, so no ratio here. */
                const lineLayerId = exported.data_layerId;
                if (lineLayerId && lineLayerId !== '0' && roomObj.layers) {
                    const lineLayer = roomObj.layers.find(l => l.layerid === lineLayerId);
                    if (lineLayer && lineLayer.name) exported.layerName = lineLayer.name;
                }
                delete exported.data_layerId;
                exportedDimLines.push(exported);
            });
            if (exportedDimLines.length > 0) {
                workspaceObj.data.vrc.dimensionLines = exportedDimLines;
            }
        }

        /* ceilingGrid parent records round-trip verbatim via data.vrc.ceilingGrids[] (the grid is also emitted as thin gridLines~* boxes, dropped on import). Mirror of the vrcTexts/dimensionLines blocks. */
        if (Array.isArray(roomObj.items)) {
            const cgRatio = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
            const exportedCeilingGrids: PlacedItemRecord[] = [];
            roomObj.items.forEach((it: PlacedItemRecord) => {
                if (!it || it.data_deviceid !== 'ceilingGrid') return;

                const exported = structuredClone(it);
                ['x', 'y', 'width', 'height', 'data_zPosition', 'data_vHeight'].forEach(f => {
                    if (typeof exported[f] === 'number') {
                        exported[f] = context.round(exported[f] * cgRatio);
                    }
                });
                window.VRC.util.itemMeasurements.scaleCeilingGrid(exported, cgRatio, { coerce: false, round: context.round });
                const cgLayerId = exported.data_layerId;
                if (cgLayerId && cgLayerId !== '0' && roomObj.layers) {
                    const cgLayer = roomObj.layers.find(l => l.layerid === cgLayerId);
                    if (cgLayer && cgLayer.name) exported.layerName = cgLayer.name;
                }
                delete exported.data_layerId;
                exportedCeilingGrids.push(exported);
            });
            if (exportedCeilingGrids.length > 0) {

                workspaceObj.data.vrc.ceilingGrids = exportedCeilingGrids;
            }
        }

        /* wallCustomWindow parent records round-trip verbatim via data.vrc.customWindowWalls[]
         * (the wall is also emitted as solid/window/gap segments, dropped on import via the
         * customWindow~ id prefix). Mirror of the ceilingGrids block above. */
        if (Array.isArray(roomObj.items)) {
            const cwRatio = (roomObj.unit === 'feet') ? (1 / 3.28084) : 1;
            const exportedCustomWindowWalls: PlacedItemRecord[] = [];
            roomObj.items.forEach((it: PlacedItemRecord) => {
                if (!it || it.data_deviceid !== 'wallCustomWindow') return;

                const exported = structuredClone(it);
                ['x', 'y', 'width', 'height', 'data_zPosition', 'data_vHeight'].forEach(f => {
                    if (typeof exported[f] === 'number') {
                        exported[f] = context.round(exported[f] * cwRatio);
                    }
                });
                window.VRC.util.itemMeasurements.scaleWindowOpenings(exported, cwRatio, { coerce: false, round: context.round });
                const cwLayerId = exported.data_layerId;
                if (cwLayerId && cwLayerId !== '0' && roomObj.layers) {
                    const cwLayer = roomObj.layers.find(l => l.layerid === cwLayerId);
                    if (cwLayer && cwLayer.name) exported.layerName = cwLayer.name;
                }
                delete exported.data_layerId;
                exportedCustomWindowWalls.push(exported);
            });
            if (exportedCustomWindowWalls.length > 0) {
                workspaceObj.data.vrc.customWindowWalls = exportedCustomWindowWalls;
            }
        }



    }

    window.VRC.io.workspaceDesignerRoomMetadata = {
        append: append,
    };
})();
