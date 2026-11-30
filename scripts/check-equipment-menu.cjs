const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const window = { VRC: { items: {} } };
const context = vm.createContext({ window });
vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/items/equipmentMenu.js'), 'utf8'), context);

const byId = {
    later: { id: 'later', type: 'videoDevice', equipment: { order: 20 } },
    earlier: { id: 'earlier', type: 'videoDevice', equipment: { order: 10 } },
    legacy: { id: 'legacy', type: 'videoDevice', equipment: { legacyOnly: true } },
    retired: { id: 'retired', type: 'videoDevice', retired: true },
    hidden: { id: 'hidden', type: 'videoDevice', equipment: false },
    display: { id: 'display', type: 'display', equipment: { section: 'cameraLegacy' } },
};

const standard = window.VRC.items.equipmentSections(false, byId);
const legacy = window.VRC.items.equipmentSections(true, byId);
assert.deepEqual(Array.from(standard.find(section => section.container === 'cameraMenuContainer').ids), ['earlier', 'later']);
assert.deepEqual(Array.from(legacy.find(section => section.container === 'cameraMenuContainer').ids), ['earlier', 'later', 'legacy']);
assert.deepEqual(Array.from(standard.find(section => section.container === 'cameraLegacyMenuContainer').ids), ['display']);
console.log('Equipment grouping, order, and legacy visibility passed.');
