const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const window = { VRC: { state: {}, io: {} } };
const context = vm.createContext({ window, console });
for (const file of ['roomItems.js', 'layers.js']) {
    vm.runInContext(readFileSync(join(__dirname, '..', `dist/build/js/state/${file}`), 'utf8'), context);
}

const state = window.VRC.state;
const itemA = { id: 'a', data_deviceid: 'chair', data_layerId: '0' };
const itemDuplicate = { ...itemA };
const itemB = { id: 'b', data_deviceid: 'table', data_layerId: '2' };
const room = { items: [itemA, itemDuplicate, itemB] };
const deviceTypes = {
    chair: { id: 'chair', key: 'SA', name: 'Chair', parentGroup: 'chairs' },
    table: { id: 'table', key: 'TA', name: 'Table', parentGroup: 'tables' },
};

assert.equal(state.roomItems.getItemsByParentGroup('chairs', room, deviceTypes)[0].id, 'a');
assert.equal(state.roomItems.firstItemOfParentGroup('tables', room, deviceTypes).id, 'b');
assert.deepEqual(Array.from(state.roomItems.bucketItemsByParentGroup(room, deviceTypes).chairs, item => item.id), ['a', 'a']);
assert.equal(state.roomItems.dedupe(room), 1);
assert.deepEqual(Array.from(room.items, item => item.id), ['a', 'b']);

const layers = state.layers.getDefault();
layers.push({ name: 'Hidden', visible: false, locked: true, layerid: '2', _urlNum: 20 });
state.layers.ensureDefault(layers);
assert.equal(layers.length, 3);
assert.equal(state.layers.isItemHidden(itemB, layers), true);
assert.equal(state.layers.isItemLocked(itemB, layers), true);
assert.equal(state.layers.nextUrlNumber(layers), 21);

const exportRoom = { items: [itemA, itemB], customItems: [{ customitemid: 'custom-a', data_layerId: '2' }] };
state.layers.removeHiddenItemsForExport(exportRoom, layers);
assert.deepEqual(Array.from(exportRoom.items, item => item.id), ['a']);
assert.equal(exportRoom.customItems.length, 0);

for (const file of [
    'util/geometry.js', 'render/itemGeometry.js', 'state/roomParts.js', 'io/workspaceDesignerExportChildren.js',
]) {
    vm.runInContext(readFileSync(join(__dirname, '..', `dist/build/js/${file}`), 'utf8'), context);
}

Object.assign(context, {
    structuredClone,
    allDeviceTypes: {
        ceilingFan: { width: 1000, depth: 1000, anchor: 'center', parentGroup: 'microphones' },
        chair: { width: 640, depth: 640, anchor: 'center', parentGroup: 'chairs' },
        tblRect: { anchor: 'topLeft', parentGroup: 'tables' },
    },
    isActiveRoomPart: false,
    pxOffset: 40,
    pyOffset: 40,
    scale: 40,
    ROOM_PART_EDGE_DEVICES: [],
    itemsOffStageId: [],
    roomPartCanvasOnlyIds: [],
});

for (const [unit, unitsPerMeter] of [['meters', 1], ['feet', 3.28084]]) {
    const fan = { id: 'fan', data_deviceid: 'ceilingFan', x: 3, y: 3, rotation: 90 };
    const chair = { id: 'chair', data_deviceid: 'chair', x: 7, y: 3 };
    const outside = { ...fan, id: 'outside', x: 30 };
    context.roomObj = { unit, room: { roomWidth: 10, roomLength: 10 }, items: [fan, chair, outside] };
    context.listItemsOffStage();
    assert.deepEqual(Array.from(context.itemsOffStageId), ['outside'],
        `New equipment must be included in exports in ${unit}`);
    const corners = context.findFourCorners(fan);
    const span = Math.max(...corners.map(point => point.x)) - Math.min(...corners.map(point => point.x));
    assert(Math.abs(span - unitsPerMeter) < 1e-10, `Fan footprint in ${unit}`);
    assert.deepEqual(context.findFourCorners({ ...fan, width: unitsPerMeter, height: unitsPerMeter }), corners,
        `Reloaded fan dimensions must preserve the rotated footprint in ${unit}`);
    const tableCorner = context.findFourCorners({
        data_deviceid: 'tblRect', x: 2, y: 3, rotation: 33, width: 2, height: 1,
    })[0];
    assert.equal(tableCorner.x, 2);
    assert.equal(tableCorner.y, 3);
}

const mapping = { childItemParts: [{ data_deviceid: 'box', x: 1, y: 0.5 }] };
const fan = { id: 'fan', data_deviceid: 'ceilingFan', x: 3, y: 4, rotation: 90 };

function exportedChildPosition(parent, definition) {
    const customObjects = [];
    window.VRC.io.workspaceDesignerExportChildren.pushParentItemChildren(parent, mapping, {
        customObjects,
        deviceTypes: { ceilingFan: definition },
        pushWall: item => customObjects.push(item),
    });
    return customObjects.map(({ x, y, rotation }) => ({ x, y, rotation }));
}

const fanDefinition = context.allDeviceTypes.ceilingFan;
assert.deepEqual(exportedChildPosition(fan, fanDefinition), [{ x: 3, y: 4.5, rotation: 90 }]);
assert.deepEqual(exportedChildPosition({ ...fan, width: 1, height: 1 }, fanDefinition),
    exportedChildPosition(fan, fanDefinition));
assert.deepEqual(exportedChildPosition(fan, { ...fanDefinition, anchor: 'topLeft' }),
    [{ x: 2.5, y: 5, rotation: 90 }]);

console.log('Flat items, VRC layers, and rotated item bounds and assembly export passed.');
