const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const uiRoot = path.join(__dirname, '../Merchant-Viet/ui');

async function loadOdds() {
  const context = vm.createContext({
    Blob,
    $: () => ({ addEventListener() {} }),
    Ear: { fileTemplate: async () => null },
    localStorage: { getItem: () => null },
    MERCHANT_SIDE: 0.5,
    PRICE_MARKUP: 1.1,
    PRICE_MATCH_LOG: 0.25,
    PRIOR_N: 20,
    MYSTERY_TIERS: { rare: { name: 'Rare Mystery Cargo' } },
    order: q => ['red', 'gold', 'purple', 'blue', 'green', 'white'].indexOf(q),
    profile: 1,
    includeBlue: false,
    purchases: [],
    basePurchases: [],
  });
  for (const name of ['library.js', 'js/odds.js', 'js/screen.js']) {
    vm.runInContext(fs.readFileSync(path.join(uiRoot, name), 'utf8'), context, { filename: name });
  }
  const files = ['groups.json', 'merchant.json', 'names_ru.json'].map(name => ({
    path: name,
    blob: new Blob([fs.readFileSync(path.join(uiRoot, 'library', name))]),
  }));
  const lib = await vm.runInContext('Library.load', context)(files);
  const itemById = new Map(lib.sounds.flatMap(sound => sound.items.map(item => [item.id, item])));
  Object.assign(context, { itemById, libPools: lib.pools, itemQ: lib.itemQ });
  return { context, sounds: lib.sounds };
}

const flammables = {
  w: 2, h: 2, price: 20000,
  label: { name: 'Flammables', category: 'Flammables' },
};

test('an incompatible sound cannot override the cargo price or its known label', async () => {
  const { context, sounds } = await loadOdds();
  const teapot = sounds.find(sound => sound.id === 'lib:acc_teapot');
  assert.equal(context.cargoRedOdds(flammables).red, 0);
  const info = context.cargoInfo(flammables);
  assert.ok(info.priceW.size > 0);
  assert.equal(context.itemOdds(teapot, '2x2', info).length, 0);
  assert.equal(context.itemOdds(teapot, '2x2', flammables.label).length, 0);
});

test('catalog weights exclude incompatible items even when a purchase was recorded', async () => {
  const { context, sounds } = await loadOdds();
  const info = context.cargoInfo(flammables);
  const item = [...context.itemById.values()].find(item => item.size === '2x2' && info.priceW.has(item.id));
  const teapot = sounds.find(sound => sound.id === 'lib:acc_teapot').items.find(item => item.size === '2x2');
  assert.ok(item && teapot);
  const mixedSound = { id: 'test-sound', items: [item, teapot] };
  context.purchases = [{ t: 1, soundId: mixedSound.id, label: 'Flammables', itemId: teapot.id, price: 20000, profile: 1 }];
  const list = context.itemOdds(mixedSound, '2x2', info);
  assert.equal(list.length, 1);
  assert.equal(list[0].it.id, item.id);
  assert.equal(list[0].p, 1);
});

test('a custom sound without catalog constraints keeps its uniform estimate', async () => {
  const { context } = await loadOdds();
  const sound = { id: 'custom', items: [{ id: 1, q: 'red', w: 0 }, { id: 2, q: 'gold', w: 0 }] };
  const list = context.itemOdds(sound, '', null);
  assert.equal(list.length, 2);
  assert.ok(list.every(item => item.p === 0.5));
});
