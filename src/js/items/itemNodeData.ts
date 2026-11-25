type PlacedItemSettingsRecord = Record<string, unknown>;
type KonvaNodeSettings = Record<string, unknown>;
type ValueTransform = (value: unknown) => unknown;
type SettingKey =
    | 'data_fill' | 'data_opacity' | 'data_fontSize' | 'data_lineWidth' | 'data_pointerSize'
    | 'data_chairSpacing' | 'data_radius2' | 'data_lineType' | 'data_customWindows'
    | 'data_firstGridWidth' | 'data_firstGridLength' | 'data_gridWidth' | 'data_gridLength'
    | 'data_roomSurfaces' | 'data_workspace' | 'data_software' | 'data_roomNotes' | 'data_roomHeight'
    | 'data_certifiedDisplayIndex' | 'data_percentElementHeight' | 'data_aspectRatio' | 'data_eyeLevel'
    | 'data_speakerCalc' | 'data_speakerRadius' | 'data_speakerDeg' | 'data_speakerConeAngle'
    | 'data_speakerEarLevel' | 'data_speakerSensitivity' | 'data_speakerPower' | 'data_speakerTargetSpl';
type SettingRule = readonly [key: SettingKey, read: ValueTransform, write?: ValueTransform];

const itemNodeData = (() => {
    const displayAndSpeakerFields = [
        'data_certifiedDisplayIndex', 'data_percentElementHeight', 'data_aspectRatio', 'data_eyeLevel',
        'data_speakerCalc', 'data_speakerRadius', 'data_speakerDeg', 'data_speakerConeAngle',
        'data_speakerEarLevel', 'data_speakerSensitivity', 'data_speakerPower', 'data_speakerTargetSpl',
    ] as const;

    const truthy: ValueTransform = value => value || undefined;
    const number: ValueTransform = value => value == null ? undefined : Number(value);
    const opacity: ValueTransform = value => value == null || Number(value) === 1 ? undefined : Number(value);
    const clone: ValueTransform = value => value == null ? undefined : structuredClone(value);
    const cloneIfSet: ValueTransform = value => value ? structuredClone(value) : null;

    const settings = [
        ['data_fill', truthy],
        ['data_opacity', opacity, number],
        ['data_fontSize', number],
        ['data_lineWidth', number],
        ['data_pointerSize', number],
        ['data_chairSpacing', number],
        ['data_radius2', number],
        ['data_lineType', truthy],
        ['data_customWindows', clone, cloneIfSet],
        ['data_firstGridWidth', number],
        ['data_firstGridLength', number],
        ['data_gridWidth', number],
        ['data_gridLength', number],
        ['data_roomSurfaces', clone, cloneIfSet],
        ['data_workspace', clone, cloneIfSet],
        ['data_software', truthy],
        ['data_roomNotes', truthy],
        ['data_roomHeight', number, truthy],
    ] as const satisfies readonly SettingRule[];

    const shapeFields = new Set([
        'data_radius2', 'data_customWindows', 'data_firstGridWidth',
        'data_firstGridLength', 'data_gridWidth', 'data_gridLength',
    ]);
    const sharedSettings = settings.filter(([key]) => !shapeFields.has(key));
    const resettableFields: readonly SettingKey[] = [...settings.map(([key]) => key), ...displayAndSpeakerFields];

    function applySettings(
        node: KonvaNodeSettings,
        item: PlacedItemSettingsRecord,
        { image = false }: { image?: boolean } = {},
    ): void {
        for (const [key, read, write] of image ? settings : sharedSettings) {
            node[key] = (write ?? read)(item[key]) ?? null;
        }
    }

    function applyDisplayAndSpeakerSettings(node: KonvaNodeSettings, item: PlacedItemSettingsRecord): void {
        for (const key of displayAndSpeakerFields) node[key] = item[key] ?? null;
    }

    function readDisplayAndSpeakerSettings(node: KonvaNodeSettings, item: PlacedItemSettingsRecord): void {
        for (const key of displayAndSpeakerFields) {
            if (node[key] != null) item[key] = node[key];
        }
    }

    function readSettings(node: KonvaNodeSettings, item: PlacedItemSettingsRecord): void {
        for (const [key, read] of settings) {
            const value = read(node[key]);
            if (value !== undefined) item[key] = value;
        }
    }

    function updateSettings(item: PlacedItemSettingsRecord, nodeData: PlacedItemSettingsRecord): void {
        for (const key of resettableFields) {
            if (key in nodeData) item[key] = nodeData[key];
            else delete item[key];
        }
    }

    return {
        applySettings,
        applyDisplayAndSpeakerSettings,
        readSettings,
        readDisplayAndSpeakerSettings,
        updateSettings,
    };
})();
