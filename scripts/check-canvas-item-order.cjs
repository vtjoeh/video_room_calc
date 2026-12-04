const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const Konva = require('../js/konva.min.js');

const root = join(__dirname, '..');
const window = { VRC: {} };
const overlayNames = [
    'groupGroupRects', 'groupCustomItemRects', 'cameraCoverage', 'displayDistanceCoverage',
    'microphoneCoverage', 'speakerCoverage', 'groupRoomPartWallsPreview', 'overlayLabels', 'tr',
];
const context = vm.createContext({
    Konva, window,
    isActiveRoomPart: false,
    layerTransform: new Konva.Group(),
    ...Object.fromEntries(overlayNames.map(name => [name, new Konva.Group({ name })])),
});
const read = path => readFileSync(join(root, path), 'utf8');
const run = source => vm.runInContext(source, context);
const html = read('RoomCalculator.html');
for (const [, path] of html.matchAll(/<script src="\.\/(build\/js\/items\/(?:catalog|renderOrderGroups|objects\/[^"]+)\.js)"><\/script>/g)) {
    run(read('dist/' + path));
}
run(read('dist/build/js/render/itemStack.js'));

window.VRC.items.registerItems('chairs', [{
    id: 'raw-order-test', name: 'Raw Order Test', type: 'chair',
    videoRoomCalculator: {
        geometry: { unit: 'mm', anchor: 'center' },
        render: { order: 1200.5, properties: { renderer: 'image' } },
    },
    workspaceDesigner: { kind: 'none' },
}]);
const { byId } = window.VRC.items.createCatalog(1);
context.allDeviceTypes = byId;
assert.equal(byId.chair.renderOrder, run('itemRenderOrderGroups.floorObjectsBack'));
assert.equal(byId['raw-order-test'].renderOrder, 1200.5);

const items = [
    { id: 'chair-first', data_deviceid: 'chair' },
    { id: 'plant', data_deviceid: 'plant' },
    { id: 'chair-last', data_deviceid: 'chair' },
    { id: 'person-first', data_deviceid: 'personStanding' },
    { id: 'person-last', data_deviceid: 'personStandingMan' },
    { id: 'fan', data_deviceid: 'ceilingFan' },
    { id: 'room-part', data_deviceid: 'boxRoomPart' },
    { id: 'raw-order', data_deviceid: 'raw-order-test' },
    { id: 'display', data_deviceid: 'displaySngl' },
];

function insert(item) {
    const node = new Konva.Rect({ id: item.id, width: 10, height: 10 });
    node.data_deviceid = item.data_deviceid;
    run('addCanvasItemNode')(node, byId[item.data_deviceid]);
    return node;
}

function rebuild(records, completionOrder, inRoomPart = false) {
    context.isActiveRoomPart = inRoomPart;
    run('clearCanvasItemBands()');
    run('syncCanvasItemPositions')(records);
    run('arrangeCanvasItemStack()');
    completionOrder.forEach(insert);
}

function paintOrder() {
    return context.layerTransform.getChildren().flatMap(band =>
        band.name() ? [band.name()] : band.getChildren().map(node => node.id()));
}

const expected = [
    'groupGroupRects', 'groupCustomItemRects', 'cameraCoverage', 'displayDistanceCoverage',
    'chair-last', 'plant', 'chair-first', 'person-first', 'person-last',
    'microphoneCoverage', 'speakerCoverage', 'display', 'raw-order', 'fan',
    'room-part', 'groupRoomPartWallsPreview', 'overlayLabels', 'tr',
];

rebuild(items, items);
assert.deepEqual(paintOrder(), expected);

// A fresh render can receive image callbacks in any order.
const savedItems = JSON.parse(JSON.stringify(items));
rebuild(savedItems, savedItems.slice().reverse());
assert.deepEqual(paintOrder(), expected);

// Editing an existing item preserves its place among ties.
run('getCanvasItemNodes')('chairs').find(node => node.id() === 'chair-first').destroy();
insert(items[0]);
assert.deepEqual(paintOrder(), expected);

// Incremental undo/redo can restore an item sequence without rebuilding nodes.
run('syncCanvasItemPositions')(savedItems.slice().reverse());
assert.deepEqual(Array.from(run('getCanvasItemNodes')('chairs'), node => node.id()), [
    'chair-first', 'plant', 'chair-last', 'person-last', 'person-first', 'raw-order',
]);

rebuild(savedItems, savedItems, true);
assert.deepEqual(paintOrder(), ['room-part', ...expected.filter(id => id !== 'room-part')]);
rebuild(savedItems, savedItems);
assert.deepEqual(paintOrder(), expected);

console.log('Canvas item order, reload ties, numeric ranks, and Room Part stacking passed.');
