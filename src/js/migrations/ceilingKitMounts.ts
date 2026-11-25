/* Normalize legacy Ceiling Mic Pro and Ceiling Speaker Pro mount values. */

const legacyMountAliases: Record<string, Record<string, string>> = {
    ceilingMicPro: {
        suspended: 'ceilingMount',
        normal: 'ceilingBracket',
        recessed: 'dropCeilingGrid',
    },
    loudspeakerPro: {
        ceilingMount: 'suspended',
        ceilingBracket: 'normal',
        dropCeilingGrid: 'recessed',
    },
};

function getMountKey(option: unknown): string | undefined {
    if (typeof option === 'string') return option;
    if (isRecord(option)) return Object.keys(option)[0];
    return undefined;
}

function migrateLegacyCeilingKitMountsImpl(snapshot: unknown): number {
    if (!isRecord(snapshot) || !Array.isArray(snapshot.items)) return 0;
    let migrated = 0;

    for (const item of snapshot.items) {
        if (!isRecord(item) || typeof item.data_deviceid !== 'string') continue;
        const deviceId = item.data_deviceid;
        const aliases = legacyMountAliases[deviceId];
        if (!aliases) continue;

        const definition = allDeviceTypes[deviceId];
        const mounts = Array.isArray(definition?.mounts) ? definition.mounts : [];
        if (mounts.length === 0) continue;

        const oldMount = item.data_mount;
        const oldMountRecord = isRecord(oldMount) ? oldMount : undefined;
        let mountValue = typeof oldMount === 'string'
            ? oldMount
            : typeof oldMountRecord?.value === 'string' ? oldMountRecord.value : undefined;
        if (mountValue) mountValue = aliases[mountValue] || mountValue;

        let mountIndex = mounts.findIndex(option => getMountKey(option) === mountValue);
        const oldIndex = oldMountRecord?.index;
        if (mountIndex < 0 && typeof oldIndex === 'number' && Number.isInteger(oldIndex)
            && oldIndex >= 0 && oldIndex < mounts.length) {
            mountIndex = oldIndex;
        }
        if (mountIndex < 0) mountIndex = 0;

        const normalizedValue = getMountKey(mounts[mountIndex]);
        if (normalizedValue === undefined) continue;
        if (oldMountRecord?.value !== normalizedValue || oldMountRecord.index !== mountIndex) {
            item.data_mount = { value: normalizedValue, index: mountIndex };
            migrated += 1;
        }
    }

    return migrated;
}

const ceilingMountMigrationRegistry = window.VRC.migrations || {};
ceilingMountMigrationRegistry.migrateLegacyCeilingKitMounts = migrateLegacyCeilingKitMountsImpl;
window.VRC.migrations = ceilingMountMigrationRegistry;
