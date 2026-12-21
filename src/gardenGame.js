export const GARDEN_LEVELS = [
  { level: 1, xp: 0, title: 'New Gardener', unlockedPlots: 4 },
  { level: 2, xp: 70, title: 'Green Thumb', unlockedPlots: 6 },
  { level: 3, xp: 180, title: 'Garden Keeper', unlockedPlots: 7 },
  { level: 4, xp: 340, title: 'Master Grower', unlockedPlots: 8 },
  { level: 5, xp: 560, title: 'Wild Botanist', unlockedPlots: 8 },
  { level: 6, xp: 850, title: 'Mythic Gardener', unlockedPlots: 8 },
];

export const GARDEN_XP = {
  plant: 6,
  water: 9,
  collect: 7,
  finishHarvest: 18,
};

export const GARDEN_ACHIEVEMENTS = [
  { id: 'first-seed', icon: '🌱', title: 'First Seed', detail: 'Plant your first species.', test: game => game.discoveredSeedIds.length >= 1 },
  { id: 'watering-can', icon: '💧', title: 'Watering Can', detail: 'Water plants 10 times.', test: game => game.totalWaterings >= 10 },
  { id: 'harvest-basket', icon: '🧺', title: 'Harvest Basket', detail: 'Collect 25 produce items.', test: game => game.totalCollected >= 25 },
  { id: 'seven-day-flame', icon: '🔥', title: 'Seven-Day Flame', detail: 'Stay active in the garden for 7 days.', test: game => game.dailyStreak >= 7 },
  { id: 'botanical-album', icon: '📖', title: 'Botanical Album', detail: 'Discover 10 plant species.', test: game => game.discoveredSeedIds.length >= 10 },
  { id: 'master-grower', icon: '🏆', title: 'Master Grower', detail: 'Reach garden level 4.', test: game => getGardenLevel(game.xp).level >= 4 },
];

export const DEFAULT_GARDEN_GAME_STATE = {
  xp: 0,
  totalWaterings: 0,
  totalCollected: 0,
  discoveredSeedIds: [],
  unlockedDecorations: ['stone-path'],
  dailyStreak: 0,
  lastActiveDate: null,
  unlockedAchievementIds: [],
  tutorial: {
    completed: false,
    dismissed: false,
    step: 'select-plot',
    plotId: null,
    harvestCoachPending: false,
  },
};

const GARDEN_TUTORIAL_STEPS = new Set([
  'select-plot',
  'choose-seed',
  'earn-water',
  'water',
  'complete',
]);

function normalizeGardenTutorial(value = {}) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const rawPlotId = Number(source.plotId);
  const requestedStep = source.step === 'place-seed' ? 'choose-seed' : source.step;
  return {
    completed: Boolean(source.completed),
    dismissed: Boolean(source.dismissed),
    step: GARDEN_TUTORIAL_STEPS.has(requestedStep) ? requestedStep : 'select-plot',
    plotId: Number.isFinite(rawPlotId) && rawPlotId > 0 ? Math.floor(rawPlotId) : null,
    harvestCoachPending: Boolean(source.harvestCoachPending),
  };
}

export function normalizeGardenGameState(value = {}) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    xp: Math.max(0, Math.floor(Number(source.xp) || 0)),
    totalWaterings: Math.max(0, Math.floor(Number(source.totalWaterings) || 0)),
    totalCollected: Math.max(0, Math.floor(Number(source.totalCollected) || 0)),
    discoveredSeedIds: [...new Set(Array.isArray(source.discoveredSeedIds) ? source.discoveredSeedIds.filter(Boolean).map(String) : [])],
    unlockedDecorations: [...new Set(Array.isArray(source.unlockedDecorations) ? source.unlockedDecorations.filter(Boolean).map(String) : ['stone-path'])],
    dailyStreak: Math.max(0, Math.floor(Number(source.dailyStreak) || 0)),
    lastActiveDate: typeof source.lastActiveDate === 'string' ? source.lastActiveDate : null,
    unlockedAchievementIds: [...new Set(Array.isArray(source.unlockedAchievementIds) ? source.unlockedAchievementIds.filter(Boolean).map(String) : [])],
    tutorial: normalizeGardenTutorial(source.tutorial),
  };
}

export function getGardenLevel(xp = 0) {
  const safeXp = Math.max(0, Number(xp) || 0);
  return [...GARDEN_LEVELS].reverse().find(entry => safeXp >= entry.xp) || GARDEN_LEVELS[0];
}

export function getGardenLevelProgress(xp = 0) {
  const current = getGardenLevel(xp);
  const next = GARDEN_LEVELS.find(entry => entry.level === current.level + 1) || null;
  if (!next) return { current, next: null, percent: 100, remaining: 0 };
  const span = Math.max(1, next.xp - current.xp);
  const progress = Math.max(0, (Number(xp) || 0) - current.xp);
  return {
    current,
    next,
    percent: Math.min(100, Math.round((progress / span) * 100)),
    remaining: Math.max(0, next.xp - (Number(xp) || 0)),
  };
}

export function addGardenXp(state, amount, discoveredSeedId = null) {
  const normalized = normalizeGardenGameState(state);
  return {
    ...normalized,
    xp: normalized.xp + Math.max(0, Math.floor(Number(amount) || 0)),
    discoveredSeedIds: discoveredSeedId
      ? [...new Set([...normalized.discoveredSeedIds, String(discoveredSeedId)])]
      : normalized.discoveredSeedIds,
  };
}

export function isSeedUnlocked(seed, level) {
  return Math.max(1, Number(seed?.requiredLevel) || 1) <= Math.max(1, Number(level) || 1);
}

export function createPlantingTransaction({
  plots = [],
  plotId,
  seed,
  seedInventory = {},
  wildSeeds = 0,
  gardenLevel = 1,
  unlockedPlotCount = 0,
  plantedAt = Date.now(),
} = {}) {
  const sourcePlots = Array.isArray(plots) ? plots : [];
  const targetPlotId = Math.floor(Number(plotId));
  const seedId = String(seed?.id || '').trim();
  const targetPlot = sourcePlots.find(plot => Number(plot?.id) === targetPlotId);

  if (!targetPlot) return { ok: false, reason: 'missing-plot' };
  if (targetPlot.plant) return { ok: false, reason: 'occupied-plot' };
  if (targetPlotId > Math.max(0, Math.floor(Number(unlockedPlotCount) || 0))) {
    return { ok: false, reason: 'locked-plot' };
  }
  if (!seedId) return { ok: false, reason: 'invalid-seed' };
  if (!isSeedUnlocked(seed, gardenLevel)) return { ok: false, reason: 'locked-seed' };

  const safeInventory = seedInventory && typeof seedInventory === 'object' && !Array.isArray(seedInventory)
    ? seedInventory
    : {};
  const specificSeedCount = Math.max(0, Math.floor(Number(safeInventory[seedId]) || 0));
  const wildSeedCount = Math.max(0, Math.floor(Number(wildSeeds) || 0));
  const seedSource = specificSeedCount > 0 ? 'owned' : wildSeedCount > 0 ? 'wild' : null;
  if (!seedSource) return { ok: false, reason: 'no-seed' };

  const plant = {
    ...seed,
    growth: 0,
    water: 0,
    plantXp: 0,
    harvestRemaining: null,
    harvestCycles: 0,
    plantedAt: Number.isFinite(Number(plantedAt)) ? Number(plantedAt) : Date.now(),
  };
  const nextInventory = {
    ...safeInventory,
    ...(seedSource === 'owned' ? { [seedId]: specificSeedCount - 1 } : {}),
  };

  return {
    ok: true,
    seedSource,
    plant,
    plots: sourcePlots.map(plot => Number(plot?.id) === targetPlotId ? { ...plot, plant } : plot),
    seedInventory: nextInventory,
    wildSeeds: seedSource === 'wild' ? wildSeedCount - 1 : wildSeedCount,
  };
}
