const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const window = { VRC: { io: {} } };
const context = vm.createContext({ window, console });
vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/io/shareableUrlValues.js'), 'utf8'), context);
const values = window.VRC.io.shareableUrlValues;

assert.deepEqual(Array.from(values.parsePoints('125 -250')), [1.25, -2.5]);
assert.equal(values.encodeRoomPartWallsDigits({
    data_roomSurfaces: { leftwall: { type: 'regular', acousticTreatment: true } },
    data_workspace: { removeDefaultWalls: false },
}), '');

const roomPart = {
    data_roomSurfaces: {
        leftwall: { type: 'glass', acousticTreatment: true },
        videowall: { type: 'window', acousticTreatment: false },
    },
    data_workspace: { removeDefaultWalls: true },
};
const wallsDigits = values.encodeRoomPartWallsDigits(roomPart);
const decodedRoomPart = {};
values.decodeRoomPartWallsDigits(wallsDigits, decodedRoomPart);
assert.equal(decodedRoomPart.data_roomSurfaces.leftwall.type, 'glass');
assert.equal(decodedRoomPart.data_roomSurfaces.videowall.type, 'window');
assert.equal(decodedRoomPart.data_workspace.removeDefaultWalls, true);

assert.equal(values.hexToUrlRgb('#abc'), '170187204');
assert.equal(values.urlRgbToHex('017034051'), '#112233');
const token = values.encodeCustomWindowsCompact([{
    id: 'opening-a', type: 'window', distFromLeft: 0.5, width: 1.2, height: 1.3,
    baseZ: 0.2, data_fill: '#112233', data_opacity: 0.4,
}]);
const compact = values.decodeCustomWindowsToken(token, () => 'generated-id');
assert.equal(compact[0].id, 'generated-id');
assert.equal(compact[0].width, 1.2);
assert.equal(compact[0].data_fill, '#112233');
assert.equal(compact[0].data_opacity, 0.4);

const legacy = values.decodeCustomWindowsToken(encodeURIComponent(JSON.stringify([
    'legacy placeholder', { id: 'opening-b', width: 2 },
])), () => 'unused');
assert.equal(legacy.length, 2);
assert.equal(legacy[0], 'legacy placeholder');

console.log('Shareable URL value codecs and legacy window placeholders passed.');
