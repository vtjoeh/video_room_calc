const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const window = { VRC: {} };
const context = vm.createContext({ window, console });
vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/migrations/legacyItemsShape.js'), 'utf8'), context);

const legacyRoom = { items: { cameras: [{ id: 'camera-1' }], chairs: [{ id: 'chair-1' }], ignored: null } };
assert.equal(window.VRC.migrations.migrateLegacyItemsShape(legacyRoom), legacyRoom);
assert.deepEqual(Array.from(legacyRoom.items, item => item.id), ['camera-1', 'chair-1']);

const flatRoom = { items: [{ id: 'existing' }] };
assert.equal(window.VRC.migrations.migrateLegacyItemsShape(flatRoom), flatRoom);
assert.deepEqual(Array.from(flatRoom.items, item => item.id), ['existing']);
assert.equal(window.VRC.migrations.migrateLegacyItemsShape(null), null);

console.log('Legacy bucketed items migration passed.');
