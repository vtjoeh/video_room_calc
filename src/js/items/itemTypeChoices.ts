(function () {
    function selectableIds(ids: string[], byId: Record<string, CatalogDefinition>, currentId?: string): string[] {
        return ids.filter(id => byId[id] && (id === currentId || !byId[id].retired));
    }

    function replacementOptions(currentId: string, byId: Record<string, CatalogDefinition>): string[] {
        const group = byId[currentId]?.replacementGroup;
        if (!group) return [];
        const ids = Object.values(byId)
            .filter(item => item.replacementGroup === group)
            .sort((a, b) => (a.replacementOrder ?? Number.MAX_SAFE_INTEGER) - (b.replacementOrder ?? Number.MAX_SAFE_INTEGER))
            .map(item => item.id);
        return selectableIds(ids, byId, currentId);
    }

    function variantOptions(pickerId: string, byId: Record<string, CatalogDefinition>): string[] {
        return selectableIds(byId[pickerId]?.choices ?? [], byId);
    }

    Object.assign(window.VRC.items, { replacementOptions, variantOptions });
})();
