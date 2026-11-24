(function () {
    window.VRC = window.VRC || {};
    window.VRC.render = window.VRC.render || {};

    function sortLibraryRecords(records, getRecordName) {
        return (Array.isArray(records) ? records : [])
            .filter(function (record) {
                const name = getRecordName(record);
                return record && String(name).trim().length > 0;
            })
            .sort(function (a, b) {
                const aTime = String(a.updatedAt || a.addedAt || '');
                const bTime = String(b.updatedAt || b.addedAt || '');
                return bTime.localeCompare(aTime);
            });
    }

    function populate(container, emptyState, idbStore, context) {
        if (!container) return;

        if (!idbStore || typeof idbStore.customItemGetAll !== 'function') {
            container.innerHTML = '';
            if (emptyState) emptyState.style.display = 'block';
            return;
        }

        idbStore.customItemGetAll().then(function (records) {
            const namedRecords = sortLibraryRecords(records, context.getRecordName);
            container.innerHTML = '';
            namedRecords.forEach(function (record) {
                container.appendChild(context.createTile(record));
            });

            if (emptyState) emptyState.style.display = namedRecords.length ? 'none' : 'block';
            if (typeof context.afterRender === 'function') context.afterRender();
        }).catch(function (error) {
            console.warn('[customItemLibrary] sidebar fetch failed:', error && error.message);
        });
    }

    window.VRC.render.customItemMenu = {
        sortLibraryRecords: sortLibraryRecords,
        populate: populate,
    };
})();
