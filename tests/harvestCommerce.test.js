import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCE_VALUE_BY_RARITY,
  createBasketSale,
  createProduceSale,
  getInventoryMarketValue,
  getProduceUnitValue,
} from '../src/harvestCommerce.js';

const seeds = {
  '🍓 Strawberry': { name: 'Strawberry', rarity: 'Common' },
  '🍇 Grapes': { name: 'Grape Vine', rarity: 'Rare' },
  '🌟 Golden Bloom': { name: 'Golden Lotus', rarity: 'Legendary' },
};
const lookup = fruit => seeds[fruit] || null;

test('produce values rise predictably with rarity', () => {
  assert.equal(getProduceUnitValue(seeds['🍓 Strawberry']), PRODUCE_VALUE_BY_RARITY.Common);
  assert.equal(getProduceUnitValue(seeds['🍇 Grapes']), PRODUCE_VALUE_BY_RARITY.Rare);
  assert.equal(getProduceUnitValue(seeds['🌟 Golden Bloom']), PRODUCE_VALUE_BY_RARITY.Legendary);
  assert.equal(getProduceUnitValue(null), 1);
});

test('single produce sale sanitizes quantity and calculates petals', () => {
  const sale = createProduceSale({
    fruit: '🍇 Grapes',
    seed: seeds['🍇 Grapes'],
    quantity: 3.9,
    soldAt: 100,
    id: 'sale-one',
  });
  assert.equal(sale.id, 'sale-one');
  assert.equal(sale.quantity, 3);
  assert.equal(sale.petalsEarned, 15);
  assert.deepEqual(sale.lines[0], {
    fruit: '🍇 Grapes',
    plantName: 'Grape Vine',
    rarity: 'Rare',
    quantity: 3,
    unitValue: 5,
    petalsEarned: 15,
  });
  assert.equal(createProduceSale({ fruit: '🍇 Grapes', quantity: 0 }), null);
});

test('basket sale ignores empty stock and keeps line-level receipts', () => {
  const sale = createBasketSale({
    inventory: { '🍓 Strawberry': 4, '🍇 Grapes': 2, '🌟 Golden Bloom': 0 },
    seedLookup: lookup,
    soldAt: 200,
    id: 'basket-one',
  });
  assert.equal(sale.id, 'basket-one');
  assert.equal(sale.type, 'basket');
  assert.equal(sale.lines.length, 2);
  assert.equal(sale.quantity, 6);
  assert.equal(sale.petalsEarned, 18);
});

test('inventory market value matches the basket receipt total', () => {
  const inventory = { '🍓 Strawberry': 5, '🍇 Grapes': 2, 'Unknown crop': 3 };
  const sale = createBasketSale({ inventory, seedLookup: lookup, soldAt: 300 });
  assert.equal(getInventoryMarketValue(inventory, lookup), sale.petalsEarned);
  assert.equal(sale.petalsEarned, 23);
});
