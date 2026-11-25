const itemNodeData = (() => {
    const displayAndSpeakerFields = [
        'data_certifiedDisplayIndex', 'data_percentElementHeight', 'data_aspectRatio', 'data_eyeLevel',
        'data_speakerCalc', 'data_speakerRadius', 'data_speakerDeg', 'data_speakerConeAngle',
        'data_speakerEarLevel', 'data_speakerSensitivity', 'data_speakerPower', 'data_speakerTargetSpl',
    ];

    const truthy = value => value || undefined;
    const number = value => value == null ? undefined : Number(value);
    const opacity = value => value == null || Number(value) === 1 ? undefined : Number(value);
    const clone = value => value == null ? undefined : structuredClone(value);
    const cloneIfSet = value => value ? structuredClone(value) : null;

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
    ];

    /* Procedural renderers set geometry-dependent values as they draw the shape. */
    const shapeFields = new Set([
        'data_radius2', 'data_customWindows', 'data_firstGridWidth',
        'data_firstGridLength', 'data_gridWidth', 'data_gridLength',
    ]);
    const sharedSettings = settings.filter(([key]) => !shapeFields.has(key));
    const resettableFields = settings.map(([key]) => key).concat(displayAndSpeakerFields);

    function applySettings(node, item, { image = false } = {}) {
        for (const [key, read, write = read] of image ? settings : sharedSettings) {
            node[key] = write(item[key]) ?? null;
        }
    }

    function applyDisplayAndSpeakerSettings(node, item) {
        for (const key of displayAndSpeakerFields) node[key] = item[key] ?? null;
    }

    function readDisplayAndSpeakerSettings(node, item) {
        for (const key of displayAndSpeakerFields) {
            if (node[key] != null) item[key] = node[key];
        }
    }

    function readSettings(node, item) {
        for (const [key, read] of settings) {
            const value = read(node[key]);
            if (value !== undefined) item[key] = value;
        }
    }

    function updateSettings(item, nodeData) {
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
