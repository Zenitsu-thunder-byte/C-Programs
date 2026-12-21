import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GARDEN_GAME_STATE,
  addGardenXp,
  createPlantingTransaction,
  getGardenLevel,
  getGardenLevelProgress,
  isSeedUnlocked,
  normalizeGardenGameState,
} from '../src/gardenGame.js';

test('garden XP unlocks ranks and additional plots at stable thresholds', () => {
  assert.equal(getGardenLevel(0).level, 1);
  assert.equal(getGardenLevel(69).unlockedPlots, 4);
  assert.equal(getGardenLevel(70).level, 2);
  assert.equal(getGardenLevel(70).unlockedPlots, 6);
  assert.equal(getGardenLevel(340).level, 4);
  assert.equal(getGardenLevel(340).unlockedPlots, 8);
});

test('level progress reports remaining XP without exceeding one hundred percent', () => {
  const progress = getGardenLevelProgress(125);
  assert.equal(progress.current.level, 2);
  assert.equal(progress.next.level, 3);
  assert.equal(progress.remaining, 55);
  assert.ok(progress.percent > 0 && progress.percent < 100);

  const max = getGardenLevelProgress(10_000);
  assert.equal(max.next, null);
  assert.equal(max.percent, 100);
  assert.equal(max.remaining, 0);
});

test('garden state normalization removes invalid totals and duplicate discoveries', () => {
  const normalized = normalizeGardenGameState({
    xp: -5,
    totalWaterings: '8.9',
    totalCollected: 'bad',
    discoveredSeedIds: ['rose', 'rose', null, 'mint'],
    unlockedDecorations: ['stone-path', 'stone-path'],
  });
  assert.equal(normalized.xp, 0);
  assert.equal(normalized.totalWaterings, 8);
  assert.equal(normalized.totalCollected, 0);
  assert.deepEqual(normalized.discoveredSeedIds, ['rose', 'mint']);
  assert.deepEqual(normalized.unlockedDecorations, ['stone-path']);
});

test('XP rewards preserve discoveries and plant unlocks respect the player level', () => {
  const rewarded = addGardenXp(DEFAULT_GARDEN_GAME_STATE, 25, 'sunflower');
  const rewardedAgain = addGardenXp(rewarded, 10, 'sunflower');
  assert.equal(rewardedAgain.xp, 35);
  assert.deepEqual(rewardedAgain.discoveredSeedIds, ['sunflower']);

  assert.equal(isSeedUnlocked({ requiredLevel: 3 }, 2), false);
  assert.equal(isSeedUnlocked({ requiredLevel: 3 }, 3), true);
  assert.equal(isSeedUnlocked({}, 1), true);
});

test('plot-first planting immediately creates a persisted plant and spends an owned seed first', () => {
  const result = createPlantingTransaction({
    plots: [{ id: 1, plant: null }, { id: 2, plant: null }],
    plotId: 2,
    seed: { id: 'mint', name: 'Mint', requiredLevel: 1, yield: 5 },
    seedInventory: { mint: 2 },
    wildSeeds: 3,
    gardenLevel: 1,
    unlockedPlotCount: 4,
    plantedAt: 1234,
  });

  assert.equal(result.ok, true);
  assert.equal(result.seedSource, 'owned');
  assert.equal(result.seedInventory.mint, 1);
  assert.equal(result.wildSeeds, 3);
  assert.equal(result.plots[1].plant.name, 'Mint');
  assert.equal(result.plots[1].plant.growth, 0);
  assert.equal(result.plots[1].plant.plantedAt, 1234);
});

test('plot-first planting spends one wild seed and rejects locked or occupied plots', () => {
  const base = {
    plots: [{ id: 1, plant: null }, { id: 5, plant: null }],
    seed: { id: 'strawberry', name: 'Strawberry', requiredLevel: 1 },
    seedInventory: {},
    wildSeeds: 2,
    gardenLevel: 1,
    unlockedPlotCount: 4,
    plantedAt: 5678,
  };
  const planted = createPlantingTransaction({ ...base, plotId: 1 });
  assert.equal(planted.ok, true);
  assert.equal(planted.seedSource, 'wild');
  assert.equal(planted.wildSeeds, 1);

  const locked = createPlantingTransaction({ ...base, plotId: 5 });
  assert.deepEqual(locked, { ok: false, reason: 'locked-plot' });

  const occupied = createPlantingTransaction({
    ...base,
    plots: [{ id: 1, plant: { id: 'mint' } }],
    plotId: 1,
  });
  assert.deepEqual(occupied, { ok: false, reason: 'occupied-plot' });
});
