const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({ structuredClone });
vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/items/itemNodeData.js'), 'utf8'), context);
const itemNodeData = vm.runInContext('itemNodeData', context);

const item = {
    data_fill: '#abc',
    data_opacity: '0.5',
    data_fontSize: '12',
    data_gridWidth: '2.5',
    data_customWindows: [{ id: 'opening-a', width: 2 }],
    data_roomHeight: '0',
};
const node = {};

itemNodeData.applySettings(node, item);
assert.equal(node.data_fill, '#abc');
assert.equal(node.data_opacity, 0.5);
assert.equal(node.data_fontSize, 12);
assert.equal(node.data_gridWidth, undefined);
assert.equal(node.data_roomHeight, '0');

itemNodeData.applySettings(node, item, { image: true });
assert.equal(node.data_gridWidth, 2.5);
assert.notEqual(node.data_customWindows, item.data_customWindows);

const restored = {};
itemNodeData.readSettings(node, restored);
assert.equal(restored.data_opacity, 0.5);
assert.equal(restored.data_fontSize, 12);
assert.deepEqual(restored.data_customWindows, item.data_customWindows);

itemNodeData.applyDisplayAndSpeakerSettings(node, { data_certifiedDisplayIndex: 0 });
const display = {};
itemNodeData.readDisplayAndSpeakerSettings(node, display);
assert.equal(display.data_certifiedDisplayIndex, 0);

const reset = { data_fill: '#def', data_fontSize: 10 };
itemNodeData.updateSettings(reset, { data_fill: '#fff' });
assert.equal(reset.data_fill, '#fff');
assert.equal('data_fontSize' in reset, false);

console.log('Placed-item settings round-trip, cloning, shape fields, and reset checks passed.');
