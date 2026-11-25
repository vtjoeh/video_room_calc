/* Sort and render saved Custom Item library records. */

interface CustomItemLibraryRecord extends Record<string, unknown> {
    updatedAt?: string | number;
    addedAt?: string | number;
}

interface CustomItemMenuContext<T extends CustomItemLibraryRecord> {
    getRecordName(record: T): unknown;
    createTile(record: T): HTMLElement;
    afterRender?: () => void;
}

function sortLibraryRecords<T extends CustomItemLibraryRecord>(
    records: unknown,
    getRecordName: (record: T) => unknown,
): T[] {
    if (!Array.isArray(records)) return [];
    return records
        .filter((record): record is T => {
            if (record === null || typeof record !== 'object') return false;
            return String(getRecordName(record as T)).trim().length > 0;
        })
        .sort((left, right) => {
            const leftTime = String(left.updatedAt || left.addedAt || '');
            const rightTime = String(right.updatedAt || right.addedAt || '');
            return rightTime.localeCompare(leftTime);
        });
}

function populateCustomItemMenu<T extends CustomItemLibraryRecord>(
    container: HTMLElement | null,
    emptyState: HTMLElement | null,
    idbStore: StartupIdbStore | undefined,
    context: CustomItemMenuContext<T>,
): void {
    if (!container) return;
    if (!idbStore || typeof idbStore.customItemGetAll !== 'function') {
        container.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }

    idbStore.customItemGetAll().then(records => {
        const namedRecords = sortLibraryRecords<T>(records, context.getRecordName);
        container.innerHTML = '';
        namedRecords.forEach(record => container.appendChild(context.createTile(record)));
        if (emptyState) emptyState.style.display = namedRecords.length ? 'none' : 'block';
        context.afterRender?.();
    }).catch((error: unknown) => {
        console.warn('[customItemLibrary] sidebar fetch failed:', error instanceof Error ? error.message : String(error));
    });
}

window.VRC.render = window.VRC.render || {};
window.VRC.render.customItemMenu = {
    sortLibraryRecords,
    populate: populateCustomItemMenu,
};
