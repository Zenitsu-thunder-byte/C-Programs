export const PRODUCE_VALUE_BY_RARITY = Object.freeze({
  Common: 2,
  Uncommon: 3,
  Rare: 5,
  Epic: 7,
  Mythic: 10,
  Legendary: 14,
});

function positiveInteger(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.floor(number));
}

export function getProduceUnitValue(seed) {
  if (!seed) return 1;
  return PRODUCE_VALUE_BY_RARITY[seed.rarity] || 1;
}

export function createProduceSale({ fruit, seed = null, quantity, soldAt = Date.now(), id } = {}) {
  const cleanQuantity = positiveInteger(quantity);
  if (!fruit || cleanQuantity < 1) return null;
  const unitValue = getProduceUnitValue(seed);
  const line = {
    fruit,
    plantName: seed?.name || String(fruit).replace(/^\S+\s*/, '') || 'Garden produce',
    rarity: seed?.rarity || 'Collected crop',
    quantity: cleanQuantity,
    unitValue,
    petalsEarned: cleanQuantity * unitValue,
  };

  return {
    id: id || `market-${soldAt}-${String(fruit).replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`,
    type: 'item',
    lines: [line],
    quantity: line.quantity,
    petalsEarned: line.petalsEarned,
    soldAt,
  };
}

export function createBasketSale({ inventory = {}, seedLookup = () => null, soldAt = Date.now(), id } = {}) {
  const lines = Object.entries(inventory)
    .map(([fruit, quantity]) => {
      const sale = createProduceSale({ fruit, seed: seedLookup(fruit), quantity, soldAt });
      return sale?.lines[0] || null;
    })
    .filter(Boolean);

  if (!lines.length) return null;

  return {
    id: id || `market-basket-${soldAt}`,
    type: 'basket',
    lines,
    quantity: lines.reduce((total, line) => total + line.quantity, 0),
    petalsEarned: lines.reduce((total, line) => total + line.petalsEarned, 0),
    soldAt,
  };
}

export function getInventoryMarketValue(inventory = {}, seedLookup = () => null) {
  return Object.entries(inventory).reduce((total, [fruit, quantity]) => {
    return total + positiveInteger(quantity) * getProduceUnitValue(seedLookup(fruit));
  }, 0);
}
