const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const window = { VRC: { items: {} } };
const context = vm.createContext({ window });
for (const file of ['catalog.js', 'renderOrderGroups.js']) {
    vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/items', file), 'utf8'), context);
}

function definition(id, key, name, type, fields = {}) {
    return {
        id, key, name, type,
        videoRoomCalculator: {
            geometry: { unit: 'mm', anchor: 'center' },
            render: { order: { group: 'floorObjectsBack' }, properties: { renderer: 'image' } },
            ...fields,
        },
        workspaceDesigner: { kind: 'none' },
    };
}

window.VRC.items.registerItems('chairs', [
    definition('chair-b', 'SB', 'B', 'chair'),
    definition('chair-a', 'SA', 'A', 'chair'),
    definition('chair-c', 'SC', 'C', 'chair', {
        geometry: { unit: 'mm', anchor: 'topLeft' },
        render: { order: 600, properties: { renderer: 'procedural' } },
    }),
]);
window.VRC.items.registerItems('videoDevices', [
    { ...definition('codec', 'VD', 'Codec', 'videoDevice', { coverage: { teleHorizontalFOV: 40 } }), inherits: { camera: 'camera' } },
]);
window.VRC.items.registerItems('cameras', [
    definition('camera', 'CA', 'Camera', 'camera', { coverage: { wideHorizontalFOV: 80, teleHorizontalFOV: 50 }, equipment: { order: 1 } }),
]);

const catalog = window.VRC.items.createCatalog(0.3);
assert.deepEqual(Array.from(catalog.categories.chairs, item => item.id), ['chair-a', 'chair-c', 'chair-b']);
assert.equal(catalog.byId.codec.wideHorizontalFOV, 80);
assert.equal(catalog.byId.codec.teleHorizontalFOV, 40);
assert.equal('equipment' in catalog.byId.codec, false);
assert.equal(catalog.byId.camera.cameraOnly, true);
assert.equal(catalog.byId.codec.parentGroup, 'videoDevices');
assert.equal(catalog.byId['chair-a'].anchor, 'center');
assert.equal(catalog.byId['chair-a'].renderer, 'image');
assert.equal(catalog.byId['chair-c'].anchor, 'topLeft');
assert.equal(catalog.byId['chair-c'].renderer, 'procedural');
assert.equal(catalog.byKey.SA.data_deviceid, 'chair-a');
assert.equal(window.VRC.items.imageUrl('chair-top.png'), './js/items/images/chair-top.png');

console.log('Catalog order, camera defaults, IDs, keys, and image paths passed.');
