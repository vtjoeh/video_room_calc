const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const window = { VRC: {} };
const allDeviceTypes = {
    ceilingMicPro: { mounts: ['ceilingMount', 'ceilingBracket', 'dropCeilingGrid'] },
    loudspeakerPro: { mounts: ['suspended', 'normal', 'recessed'] },
};
const context = vm.createContext({
    window,
    allDeviceTypes,
    isRecord: value => value !== null && typeof value === 'object' && !Array.isArray(value),
});
vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/migrations/ceilingKitMounts.js'), 'utf8'), context);

const room = { items: [
    { data_deviceid: 'ceilingMicPro', data_mount: 'suspended' },
    { data_deviceid: 'loudspeakerPro', data_mount: { value: 'ceilingMount', index: 0 } },
    { data_deviceid: 'ceilingMicPro', data_mount: { value: 'ceilingBracket', index: 1 } },
] };
assert.equal(window.VRC.migrations.migrateLegacyCeilingKitMounts(room), 2);
assert.equal(room.items[0].data_mount.value, 'ceilingMount');
assert.equal(room.items[0].data_mount.index, 0);
assert.equal(room.items[1].data_mount.value, 'suspended');
assert.equal(room.items[1].data_mount.index, 0);
assert.equal(window.VRC.migrations.migrateLegacyCeilingKitMounts(room), 0);

console.log('Legacy ceiling mount aliases and index fallback passed.');
