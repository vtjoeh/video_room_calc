const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(readFileSync(join(__dirname, '..', 'dist/build/js/items/itemKinds.js'), 'utf8'), context);

for (const [name, input, expected] of [
    ['isTopLeftAnchoredGroup', 'tables', true],
    ['isTopLeftAnchoredGroup', 'chairs', false],
    ['isTextItem', 'vrcText', true],
    ['isRoomPart', 'polyRoom', true],
    ['isCeilingHungItem', 'wallGlassHeader', true],
    ['isDimensionLine', 'dimensionLine', true],
    ['isWallChairs', 'wallChairsStool', true],
    ['isRoomKitEqx', 'roomKitEqxWallStand', true],
    ['isRoomKitEqx', null, false],
]) {
    assert.equal(context[name](input), expected, `${name}(${String(input)})`);
}

console.log('Item classification checks passed.');
