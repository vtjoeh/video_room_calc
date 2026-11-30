const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({
    window: {},
    structuredClone,
    unit: 'feet',
    isWallChairs: () => false,
    activeRoomX: 0,
    activeRoomY: 0,
    activeRoomWidth: 12,
    activeRoomLength: 10,
    itemsOffStageId: [],
    isActiveRoomPart: false,
});
for (const path of [
    'dist/build/js/util/units.js', 'dist/build/js/util/values.js', 'dist/build/js/ui/roomSettings.js',
    'dist/build/js/io/workspaceDesignerRoomMetadata.js',
]) {
    vm.runInContext(readFileSync(join(__dirname, '..', path), 'utf8'), context, { filename: path });
}
const { util, io } = context.window.VRC;
assert.equal(util.convertToUnit('5 ft 6 in'), 5.5);
context.unit = 'meters';
assert.equal(util.convertToUnit('1 m'), 1);

function ceilingGrid(id, [width, length, firstWidth, firstLength]) {
    const item = {
        id, data_deviceid: 'ceilingGrid', data_gridWidth: width, data_gridLength: length,
        data_firstGridWidth: firstWidth,
    };
    if (firstLength !== undefined) item.data_firstGridLength = firstLength;
    return item;
}

function opening(id, type, [distance, width, height, baseZ]) {
    const record = { id, type, distFromLeft: distance, width, height, details: { label: id } };
    if (baseZ !== undefined) record.baseZ = baseZ;
    return record;
}

function items(radius, grid, sparseGrid, window, frame) {
    return [
        { id: 'cone', data_deviceid: 'cone', data_radius2: radius, data_labelField: 'Fixture' },
        ceilingGrid('grid', grid),
        ceilingGrid('sparse-grid', sparseGrid),
        { id: 'wall', data_deviceid: 'wallCustomWindow', data_customWindows: [
            opening('window-a', 'window', window),
            opening('frame-b', 'doorFrame', frame),
        ] },
    ];
}

const original = items('3.125', [3.125, '2.125', 0, 1.1875], ['invalid', null, ''],
    [1.1875, '2.125', 3.125, 0], ['1.25', 0, 'invalid']);
const feetPerMeter = 3.28084;

function editor(target, ratio) {
    context.roomObj = { unit: target };
    return structuredClone(original).map(item => context.convertItemUnitBasedOnRatio(item, ratio));
}

function exportValues(unit) {
    const live = { name: 'Fixture', unit, room: { roomWidth: 12, roomLength: 10 }, items: structuredClone(original) };
    const geometry = structuredClone(util.convertToMeters(structuredClone(live)).items);
    const workspace = { data: { vrc: {} } };
    io.workspaceDesignerRoomMetadata.append(workspace, live, { round: context.round });
    const { ceilingGrids, customWindowWalls } = workspace.data.vrc;
    const metadata = [...ceilingGrids, ...customWindowWalls];
    assert.deepEqual(live.items, original);
    assert.notEqual(customWindowWalls[0].data_customWindows[0].details, live.items[3].data_customWindows[0].details);
    return { geometry, metadata };
}

const feet = exportValues('feet');
const meters = exportValues('meters');
const actual = {
    editorToMeters: editor('meters', 1 / feetPerMeter),
    editorToFeet: editor('feet', feetPerMeter),
    geometryFromFeet: feet.geometry,
    geometryFromMeters: meters.geometry,
    metadataFromFeet: feet.metadata,
    metadataFromMeters: meters.metadata,
};

const staged = records => records.map(item => ({ ...item, data_isItemOnStage: true }));
const expected = {
    editorToMeters: items(0.95, [0.95, 0.65, 0, 0.36], ['invalid', 0, 0],
        [0.36, 0.65, 0.95, 0], [0.38, 0, 'invalid']),
    editorToFeet: items(10.25, [10.25, 6.97, 0, 3.9], ['invalid', 0, 0],
        [3.9, 6.97, 10.25, 0], [4.1, 0, 'invalid']),
    geometryFromFeet: staged(items(0.9524999695200009,
        [0.9524999695200009, 0.6476999792736007, 0, 0.36194998841760034], ['invalid', 0, 0],
        [0.36194998841760034, 0.6476999792736007, 0.9524999695200009, 0], [0.3809999878080004, 0, 'invalid'])),
    geometryFromMeters: staged(items(3.125, [3.125, 2.125, 0, 1.1875], ['invalid', 0, 0],
        [1.1875, 2.125, 3.125, 0], [1.25, 0, 'invalid'])),
    metadataFromFeet: items(null, [0.95, '2.125', 0, 0.36], ['invalid', null, ''],
        [0.36, '2.125', 0.95, 0], ['1.25', 0, 'invalid']).slice(1),
    metadataFromMeters: items(null, [3.13, '2.125', 0, 1.19], ['invalid', null, ''],
        [1.19, '2.125', 3.13, 0], ['1.25', 0, 'invalid']).slice(1),
};

for (const [name, records] of Object.entries(expected)) {
    assert.deepEqual(actual[name], records, name);
}

const legacyWall = {
    id: 'offstage-wall', data_deviceid: 'wallCustomWindow',
    data_customWindows: ['legacy placeholder', { id: 'window-c', width: 3.125 }],
};
const legacyRoom = { unit: 'feet', room: { roomWidth: 12, roomLength: 10 }, items: [legacyWall] };
context.itemsOffStageId.push(legacyWall.id);
const offstageGeometry = util.convertToMeters(structuredClone(legacyRoom));
assert.equal(offstageGeometry.items.length, 0);

const legacyWorkspace = { data: { vrc: {} } };
io.workspaceDesignerRoomMetadata.append(legacyWorkspace, legacyRoom, { round: context.round });
assert.deepEqual(legacyWorkspace.data.vrc.customWindowWalls[0].data_customWindows,
    ['legacy placeholder', { id: 'window-c', width: 0.95 }]);

console.log('Matched six unit conversion fixtures and the offstage legacy window export fixture.');
