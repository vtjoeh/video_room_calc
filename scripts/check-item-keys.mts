import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

type Registration = Pick<CatalogDefinition, 'id' | 'key' | 'name' | 'pickerOnly' | 'retired' | 'choices' | 'replacementGroup' | 'replacementOrder'> & { images: string[] };
type RegisteredItem = Registration & { source: string };

const root = fileURLToPath(new URL('..', import.meta.url));
const objectsDir = 'src/js/items/objects';
const mapPath = 'notes/ITEM_KEY_MAP.md';
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');
const html = read('RoomCalculator.html');
const itemScripts = Array.from(
    html.matchAll(/<script src="\.\/build\/js\/items\/(catalog|renderOrderGroups|objects\/[^"]+)\.js"><\/script>/g),
    ([, path]) => `src/js/items/${path}.ts`,
);
const objectScripts = itemScripts.filter(path => path.startsWith(`${objectsDir}/`));
const sw = read('src/sw.ts');
const precacheScripts = Array.from(sw.matchAll(/'\.\/build\/js\/items\/objects\/([^']+)\.js'/g), ([, path]) => path);
const expectedScripts = objectScripts.map(path => path.slice(`${objectsDir}/`.length, -3)).sort();
assert.deepEqual(precacheScripts.slice().sort(), expectedScripts, 'Precache every item definition script exactly once');
assert.deepEqual(
    objectScripts.slice().sort(),
    readdirSync(resolve(root, objectsDir), { recursive: true, encoding: 'utf8' })
        .filter(path => path.endsWith('.ts')).map(path => `${objectsDir}/${path}`).sort(),
    'Load each item definition file exactly once in RoomCalculator.html',
);

const window = { VRC: {} as Pick<VrcNamespace, 'items'> };
const context = vm.createContext({ window });
const registered: RegisteredItem[] = [];
let source = '';
for (const path of itemScripts) {
    source = path;
    const script = ts.transpileModule(read(path), {
        fileName: path,
        compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const before = registered.length;
    vm.runInContext(script, context, { filename: path });
    if (path === 'src/js/items/catalog.ts') {
        const { registerItems } = window.VRC.items;
        window.VRC.items.registerItems = (group, definitions) => {
            for (const definition of definitions) {
                const images = definition.pickerOnly
                    ? Object.values(definition.videoRoomCalculator.images)
                    : Object.values(definition.videoRoomCalculator.render.properties.images ?? {});
                registered.push({
                    id: definition.id,
                    key: definition.key,
                    name: definition.name,
                    pickerOnly: definition.pickerOnly,
                    retired: definition.retired,
                    choices: definition.choices,
                    replacementGroup: definition.replacementGroup,
                    replacementOrder: definition.replacementOrder,
                    images: images.filter((value): value is string => typeof value === 'string'),
                    source,
                });
            }
            registerItems(group, definitions);
        };
    }
    if (path.startsWith(`${objectsDir}/`)) {
        assert(registered.length > before, `No items registered by ${path}`);
    }
}

function validateKeys(items: RegisteredItem[]): Map<string, RegisteredItem> {
    const byId = new Map<string, RegisteredItem>();
    const byKey = new Map<string, RegisteredItem>();
    const label = (item: RegisteredItem) => `${item.id} (${item.source})`;
    for (const item of items) {
        const previousId = byId.get(item.id);
        if (previousId) throw new Error(`Duplicate item ID: ${label(previousId)} and ${label(item)}`);
        byId.set(item.id, item);
        if (item.pickerOnly) {
            assert.equal(item.key, undefined, `Picker entry must omit the URL key: ${label(item)}`);
            continue;
        }
        const key = item.key;
        assert(typeof key === 'string' && /^[A-Z]{2}$/.test(key),
            `Expected a two-letter uppercase URL key for ${label(item)}; received ${String(key)}`);
        const previousKey = byKey.get(key);
        if (previousKey) throw new Error(`Duplicate URL key ${key}: ${label(previousKey)} and ${label(item)}`);
        byKey.set(key, item);
    }
    return byKey;
}

const byKey = validateKeys(registered);
const byId = new Map(registered.map(item => [item.id, item]));
for (const item of registered) {
    for (const choice of item.choices ?? []) {
        assert(byId.has(choice), `Unknown picker choice ${choice} referenced by ${item.id}`);
    }
    for (const image of item.images) {
        assert(existsSync(resolve(root, 'js/items/images', image)), `Missing artwork ${image} referenced by ${item.id}`);
    }
}
for (const item of registered.filter(entry => entry.replacementGroup)) {
    assert(Number.isInteger(item.replacementOrder) && item.replacementOrder! > 0,
        `Expected a positive replacementOrder for ${item.id}`);
    const group = registered.filter(entry => entry.replacementGroup === item.replacementGroup);
    const orders = group.map(entry => entry.replacementOrder);
    assert.equal(new Set(orders).size, orders.length, `Duplicate replacementOrder in ${item.replacementGroup}`);
}
const runtimeKeys = window.VRC.items.createCatalog(0.3).byKey;
assert.deepEqual(Object.keys(runtimeKeys).sort(), Array.from(byKey.keys()).sort(), 'Runtime URL index keys');
for (const [key, item] of byKey) {
    assert.equal(runtimeKeys[key].data_deviceid, item.id, `Runtime URL lookup for ${key}`);
}

vm.runInContext(ts.transpileModule(read('src/js/items/itemTypeChoices.ts'), {
    fileName: 'src/js/items/itemTypeChoices.ts',
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
}).outputText, context);
const runtimeCatalog = window.VRC.items.createCatalog(0.3);
for (const item of registered.filter(entry => entry.choices)) {
    const expected = Array.from(item.choices!).filter(id => byId.has(id) && !byId.get(id)!.retired);
    assert.deepEqual(Array.from(window.VRC.items.variantOptions!(item.id, runtimeCatalog.byId)), expected,
        `Runtime picker choices for ${item.id}`);
}
for (const item of registered.filter(entry => entry.replacementGroup)) {
    const expected = registered
        .filter(candidate => candidate.replacementGroup === item.replacementGroup && !candidate.retired)
        .sort((a, b) => a.replacementOrder! - b.replacementOrder!)
        .map(candidate => candidate.id);
    assert.deepEqual(Array.from(window.VRC.items.replacementOptions!(item.id, runtimeCatalog.byId)), expected,
        `Runtime replacement choices for ${item.id}`);
}

const escapeCell = (value: string) => value.replaceAll('|', '\\|').replace(/[\r\n]+/g, ' ');
const rows = Array.from(byKey.keys()).sort().map(key => {
    const { id, name, source } = byKey.get(key)!;
    return `| \`${key}\` | \`${id}\` | ${escapeCell(name)} | [${source.split('/').at(-1)}](../${source}) |`;
});
const contents = [
    '# Design object URL keys',
    '',
    'Generated by `npm run items:keys:update`. Edit the definitions in `src/js/items/objects/` to change this list. Item loader and service worker precache entries are generated from that directory during `npm run build`.',
    '',
    '| URL key | Design object ID | Name | Source |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
].join('\n');

if (process.argv.includes('--update')) {
    writeFileSync(resolve(root, mapPath), contents);
} else {
    assert.equal(read(mapPath) === contents, true, `Stale ${mapPath}. Run npm run items:keys:update.`);
}
console.log(`Checked ${byKey.size} unique URL keys across ${objectScripts.length} files.`);
