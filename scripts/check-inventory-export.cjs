const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const downloads = [];
let exportedCsv = '';
const context = vm.createContext({
    allDeviceTypes: {
        camera: { name: 'Cisco Camera', parentGroup: 'videoDevices', colors: [{ black: 'Carbon Black' }] },
        codecRoom: { name: 'Cisco Codec', parentGroup: 'videoDevices' },
        laptop: { name: 'Laptop', parentGroup: 'microphones' },
    },
    roomObj: {
        name: 'Demo Room',
        items: [
            { id: 'camera1', data_deviceid: 'camera', data_color: { value: 'black', index: 0 } },
            { id: 'codec1', data_deviceid: 'codecRoom' },
            { id: 'laptop1', data_deviceid: 'laptop', data_labelField: 'Presenter' },
        ],
    },
    isRecord: value => value !== null && typeof value === 'object' && !Array.isArray(value),
    isRoomPart: () => false,
    isTextItem: () => false,
    roomPartItemMarginUnits: () => 0,
    closeAllDialogModals() {},
    canvasToJson() {},
    alertDialog(title, message) { throw new Error(`${title}: ${message}`); },
    Blob: class {
        constructor(parts) { exportedCsv = parts.join(''); }
    },
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL() {} },
    document: {
        createElement() {
            return { click() { downloads.push(this); } };
        },
    },
});

vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/io/inventory.js'), 'utf8'), context);
context.exportInventoryCsv(true);

assert.equal(downloads.length, 1);
assert.match(downloads[0].download, /^Demo Room_inventory_/);
assert.match(downloads[0].href, /^blob:/);
assert.match(exportedCsv, /"Cisco Camera","","Carbon Black","1",""/);
assert.match(exportedCsv, /"Cisco Codec","","","1","Requires an external camera"/);
assert.match(exportedCsv, /"Laptop","Presenter","","1",""/);

console.log('Inventory CSV colors, labels, and codec notes passed.');
