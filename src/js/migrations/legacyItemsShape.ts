/* One-shot, idempotent migration from legacy item buckets to a flat array. */

function migrateLegacyItemsShape(snapshot: unknown): unknown {
    if (snapshot === null || typeof snapshot !== 'object' || Array.isArray(snapshot)) return snapshot;
    const room = snapshot as Record<string, unknown>;
    const items = room.items;
    if (!items || typeof items !== 'object' || Array.isArray(items)) return snapshot;

    const flat: unknown[] = [];
    for (const category in items) {
        if (!Object.prototype.hasOwnProperty.call(items, category)) continue;
        const values = (items as Record<string, unknown>)[category];
        if (Array.isArray(values)) flat.push(...values);
    }
    room.items = flat;

    if (!legacyItemsMigrationLogged) {
        console.info('[VRC] Migrating legacy items shape (object-of-arrays → flat array)');
        legacyItemsMigrationLogged = true;
    }
    return snapshot;
}

let legacyItemsMigrationLogged = false;

const migrationRegistry = window.VRC.migrations || {};
migrationRegistry.migrateLegacyItemsShape = migrateLegacyItemsShape;
window.VRC.migrations = migrationRegistry;
