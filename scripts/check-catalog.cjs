const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const window = { VRC: { items: {} } };
const context = vm.createContext({ window });
vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/items/catalog.js'), 'utf8'), context);

window.VRC.items.registerType('chair', 'chairs', [
    { id: 'chair-b', key: 'SB', name: 'B' },
    { id: 'chair-a', key: 'SA', name: 'A' },
    { id: 'chair-c', key: 'SC', name: 'C' },
]);
window.VRC.items.registerType('videoDevice', 'videoDevices', [
    { id: 'codec', key: 'VD', name: 'Codec', cameraParent: 'camera', ownValue: 'kept' },
]);
window.VRC.items.registerType('camera', 'cameras', [
    { id: 'camera', key: 'CA', name: 'Camera', inheritedValue: 'from camera', equipment: { order: 1 } },
]);

const catalog = window.VRC.items.createCatalog(0.3);
assert.deepEqual(Array.from(catalog.categories.chairs, item => item.id), ['chair-a', 'chair-c', 'chair-b']);
assert.equal(catalog.byId.codec.inheritedValue, 'from camera');
assert.equal(catalog.byId.codec.ownValue, 'kept');
assert.equal('equipment' in catalog.byId.codec, false);
assert.equal(catalog.byId.camera.cameraOnly, true);
assert.equal(catalog.byId.codec.parentGroup, 'videoDevices');
assert.equal(catalog.byKey.SA.data_deviceid, 'chair-a');
assert.equal(window.VRC.items.imageUrl('chair-top.png'), './js/items/images/chair-top.png');

console.log('Catalog order, camera defaults, IDs, keys, and image paths passed.');
