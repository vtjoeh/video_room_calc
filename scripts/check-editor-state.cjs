const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const window = { VRC: { state: {} } };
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

console.log('Flat item categorization, deduplication, and VRC layer behavior passed.');
