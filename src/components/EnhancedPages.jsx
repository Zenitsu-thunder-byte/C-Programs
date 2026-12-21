import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
  Award, Check, ChevronRight, Clock3, Droplets,
  Flame, Footprints, Lock, Medal, Pencil, Settings2, ShieldCheck,
  Sparkles, Sprout, Target, TimerReset, TrendingUp, Trophy, LogOut,
  BellRing, Volume2, Download, Trash2, ImagePlus, X, Unplug, DatabaseBackup,
  ArrowRight, CircleAlert, CircleCheck, Coins, Info, PackageOpen, BookOpen,
  Gamepad2, Star, MousePointerClick, Flower2, Leaf, SunMedium, MoonStar, CloudRain, CloudSun
} from 'lucide-react';
import { PLANT_CATEGORIES, SEED_CATALOG } from '../data';
import { calculateProgressData } from '../progress';
import SeedArtwork from './SeedArtwork';
import { clearFlorivowStorage, downloadFlorivowExport, playFlorivowSound, resizeProfileImage } from '../profileSettings';
import { DashboardTopBar, DashboardCard, GardenEcosystemTabs } from './DashboardUI';
import { useAccessibleDialog } from '../hooks';
import { PLANT_WATERINGS_TO_MATURE } from '../productConfig.js';
import { createPlantingTransaction, GARDEN_ACHIEVEMENTS, GARDEN_XP, getGardenLevel, getGardenLevelProgress, isSeedUnlocked, normalizeGardenGameState } from '../gardenGame.js';
import emptySoilArtwork from '../assets/garden/plot/empty-soil.webp';
import { getGardenStageArtwork } from '../assets/garden/stages/index.js';



function resolveGardenAmbience(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5 || hour >= 20) return 'night';
  if (hour < 9) return 'morning';
  if (hour >= 17) return 'evening';
  return 'sunny';
}

const GARDEN_AMBIENCE_OPTIONS = ['auto', 'sunny', 'cloudy', 'rain', 'night'];

function dateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function previousDateKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return dateKey(date);
}

function getSeasonMeta(date = new Date()) {
  const month = date.getMonth();
  if ([2,3,4].includes(month)) return { name: 'Spring Bloom', icon: '🌸', ids: ['sunflower','rose','lavender','cherry-blossom'] };
  if ([5,6,7].includes(month)) return { name: 'Summer Harvest', icon: '☀️', ids: ['tomato','strawberry','corn','blueberry'] };
  if ([8,9,10].includes(month)) return { name: 'Autumn Grove', icon: '🍂', ids: ['pumpkin','apple','grape','orange'] };
  return { name: 'Winter Magic', icon: '❄️', ids: ['moonflower','crystal-cactus','glowshroom','golden-lotus'] };
}

const GARDEN_AMBIENCE_LABELS = {
  auto: 'Auto',
  sunny: 'Sunny',
  cloudy: 'Cloudy',
  rain: 'Rain',
  night: 'Night',
};

function toPersistedPlant(plant = {}) {
  const { image, imageStyle, accent, thumbBg, ...persisted } = plant;
  return persisted;
}

const Card = ({ children, className = '' }) => (
  <DashboardCard className={className}>{children}</DashboardCard>
);

const GardenPortal = ({ children }) => {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
};

export function EnhancedTopBar(props) {
  return <DashboardTopBar {...props}/>;
}

const PLANT_GROWTH_STAGES = [
  { minGrowth: 0, label: 'Seed planted', shortLabel: 'Seed', tone: 'seed' },
  { minGrowth: 1, label: 'Tiny sprout', shortLabel: 'Sprout', tone: 'sprout' },
  { minGrowth: 30, label: 'Growing bush', shortLabel: 'Growing', tone: 'growing' },
  { minGrowth: 65, label: 'Flowering', shortLabel: 'Flowers', tone: 'blooming' },
  { minGrowth: 100, label: 'Ripe harvest', shortLabel: 'Ripe', tone: 'ready' },
];

const LOCKED_PLOT_PREVIEWS = {
  5: { level: 2, seedId: 'orange', label: 'Citrus grove' },
  6: { level: 2, seedId: 'grape', label: 'Vine corner' },
  7: { level: 3, seedId: 'apple', label: 'Apple orchard' },
  8: { level: 4, seedId: 'blueberry', label: 'Berry hollow' },
};

function GardenPlotArtwork({ seedId, stageIndex = 4, className = '' }) {
  const src = getGardenStageArtwork(seedId, stageIndex);
  if (!src) return null;
  return <img className={`premium-plot-artwork ${className}`} src={src} alt="" draggable="false" />;
}

function getLockedPlotPreview(plotId) {
  const preview = LOCKED_PLOT_PREVIEWS[plotId] || { level: 2, seedId: 'orange', label: 'New garden patch' };
  return {
    ...preview,
    seed: SEED_CATALOG.find(seed => seed.id === preview.seedId) || SEED_CATALOG[0],
  };
}

function getPlantStage(plant) {
  const growth = Math.max(0, Math.min(100, Number(plant?.growth || 0)));
  let stageIndex = 0;
  for (let index = 0; index < PLANT_GROWTH_STAGES.length; index += 1) {
    if (growth >= PLANT_GROWTH_STAGES[index].minGrowth) stageIndex = index;
  }
  return { ...PLANT_GROWTH_STAGES[stageIndex], index: stageIndex };
}

function getNextPlantStage(stage) {
  return PLANT_GROWTH_STAGES[Math.min(PLANT_GROWTH_STAGES.length - 1, stage.index + 1)] || stage;
}


function PlantVisual({ plant, compact = false }) {
  const stage = getPlantStage(plant);
  const growth = Math.max(0, Math.min(100, Number(plant?.growth || 0)));
  const harvestReady = Math.max(0, Number(plant?.harvestRemaining || 0));
  const growthScale = .78 + (growth / 100) * .26;
  return (
    <div className={`garden-plant-visual ${compact ? 'is-compact' : ''} is-${stage.tone}`}>
      <span className="garden-plant-ground-shadow" aria-hidden="true" />
      <span className="garden-plant-backdrop" aria-hidden="true" />
      <motion.div
        animate={stage.tone === 'ready' ? { y: [0, -5, 0] } : { rotate: [-1, 1, -1], y: [0, -2, 0] }}
        transition={{ repeat: Infinity, duration: stage.tone === 'ready' ? 2.8 : 4.2, ease: 'easeInOut' }}
        className="garden-plant-art"
        style={{ scale: compact ? Math.max(.82, growthScale - .08) : growthScale }}
      >
        <span className="garden-plant-aura" aria-hidden="true" />
        <span className="garden-plant-leaf garden-plant-leaf-a" aria-hidden="true" />
        <span className="garden-plant-leaf garden-plant-leaf-b" aria-hidden="true" />
        <SeedArtwork seed={plant} variant="plot" />
      </motion.div>
      {!compact && harvestReady > 0 && <span className="garden-plant-ready-count">{harvestReady} ready</span>}
      <span className={`garden-stage-chip is-${stage.tone}`}>{stage.label}</span>
    </div>
  );
}


const HARVEST_ITEM_POSITIONS = [
  { left: '10%', top: '34%' },
  { right: '9%', top: '31%' },
  { left: '25%', top: '5%' },
  { right: '26%', top: '4%' },
  { left: '7%', bottom: '8%' },
  { right: '7%', bottom: '9%' },
];

const getHarvestItemStyle = index => ({
  ...HARVEST_ITEM_POSITIONS[index % HARVEST_ITEM_POSITIONS.length],
});

const GARDEN_TUTORIAL_STEP_META = {
  'select-plot': {
    number: 1,
    eyebrow: 'Garden tour · 1 of 5',
    title: 'Choose your first patch',
    body: 'Tap the glowing empty patch. Florivow will reveal only the actions that make sense there.',
    icon: MousePointerClick,
  },
  'choose-seed': {
    number: 2,
    eyebrow: 'Garden tour · 2 of 5',
    title: 'Choose a seed',
    body: 'Open Plant, then pick any available species. A wild seed can become any unlocked common plant.',
    icon: Sprout,
  },
  'earn-water': {
    number: 3,
    eyebrow: 'Garden tour · 3 of 4',
    title: 'Earn a water drop',
    body: 'Complete one mission in Today. Your garden tour will wait here and resume when you return.',
    icon: Target,
  },
  water: {
    number: 3,
    eyebrow: 'Garden tour · 3 of 4',
    title: 'Water your new plant',
    body: 'Open the highlighted plant and tap Water. Each water drop moves it toward the next growth stage.',
    icon: Droplets,
  },
  complete: {
    number: 4,
    eyebrow: 'Garden tour · 4 of 4',
    title: 'You know the growth loop',
    body: 'Missions earn water, watering grows plants, and ripe produce can be collected into your basket.',
    icon: CircleCheck,
  },
  harvest: {
    number: 5,
    eyebrow: 'Harvest lesson',
    title: 'Your first harvest is ready',
    body: 'Tap a glowing fruit to collect one, or use Collect to gather everything from this patch.',
    icon: PackageOpen, BookOpen,
  },
};

export function EnhancedGardenPage({
  plots, setPlots, inventory, setInventory, setHarvestHistory,
  seeds, setSeeds, coins, setCoins, waterDrops, setWaterDrops, seedInventory, setSeedInventory,
  gardenGame, setGardenGame, onNavigate,
}) {
  const MAX_WATERINGS = PLANT_WATERINGS_TO_MATURE;
  const [seedPickerPlot, setSeedPickerPlot] = useState(null);
  const [seedCategory, setSeedCategory] = useState('All');
  const [detailPlotId, setDetailPlotId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pickupBursts, setPickupBursts] = useState([]);
  const [waterSplashes, setWaterSplashes] = useState([]);
  const [isGardenGuideOpen, setIsGardenGuideOpen] = useState(false);
  const [selectedPlotId, setSelectedPlotId] = useState(null);
  const [recentlyPlantedPlotId, setRecentlyPlantedPlotId] = useState(null);
  const [ambienceMode, setAmbienceMode] = useState('auto');
  const [ambienceClock, setAmbienceClock] = useState(() => Date.now());
  const [progressionOpen, setProgressionOpen] = useState(false);
  const [interactionFx, setInteractionFx] = useState(null);
  const waterLocksRef = useRef(new Set());
  const collectLocksRef = useRef(new Set());
  const seedPickerDialogRef = useRef(null);
  const detailDialogRef = useRef(null);
  const plantingFeedbackTimerRef = useRef(null);
  const waterBalanceRef = useRef(waterDrops);
  const wildSeedBalanceRef = useRef(seeds);
  const seedInventoryRef = useRef(seedInventory);
  const gameRef = useRef(normalizeGardenGameState(gardenGame));
  waterBalanceRef.current = waterDrops;
  wildSeedBalanceRef.current = seeds;
  seedInventoryRef.current = seedInventory;
  gameRef.current = normalizeGardenGameState(gardenGame);

  useEffect(() => {
    setPlots(current => {
      let changed = false;
      const next = current.map(plot => {
        if (!plot?.plant) return plot;
        const hasTransientArtwork = ['image', 'imageStyle', 'accent', 'thumbBg']
          .some(key => Object.prototype.hasOwnProperty.call(plot.plant, key));
        if (!hasTransientArtwork) return plot;
        changed = true;
        return { ...plot, plant: toPersistedPlant(plot.plant) };
      });
      return changed ? next : current;
    });
  }, [setPlots]);


  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.documentElement.classList.add('garden-one-screen-active');
    document.body.classList.add('garden-one-screen-active');
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    return () => {
      document.documentElement.classList.remove('garden-one-screen-active');
      document.body.classList.remove('garden-one-screen-active');
    };
  }, []);

  useEffect(() => () => {
    if (plantingFeedbackTimerRef.current) window.clearTimeout(plantingFeedbackTimerRef.current);
  }, []);

  useEffect(() => {
    if (!isGardenGuideOpen) return undefined;
    const closeOnEscape = event => {
      if (event.key === 'Escape') setIsGardenGuideOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isGardenGuideOpen]);

  useEffect(() => {
    const timer = window.setInterval(() => setAmbienceClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeAmbience = ambienceMode === 'auto' ? resolveGardenAmbience(new Date(ambienceClock)) : ambienceMode;
  const cycleGardenAmbience = () => {
    setAmbienceMode(current => GARDEN_AMBIENCE_OPTIONS[(GARDEN_AMBIENCE_OPTIONS.indexOf(current) + 1) % GARDEN_AMBIENCE_OPTIONS.length]);
  };

  const levelProgress = getGardenLevelProgress(gameRef.current.xp);
  const gardenLevel = levelProgress.current.level;
  const unlockedPlotCount = levelProgress.current.unlockedPlots;

  const getMaxWaterings = plant => Math.max(3, Math.floor(Number(plant?.growthDays) || MAX_WATERINGS));
  const getWaterCount = plant => {
    const maxWaterings = getMaxWaterings(plant);
    const growthPerWater = 100 / maxWaterings;
    return Math.min(
      maxWaterings,
      Math.max(Number(plant?.water || 0), Math.ceil(Number(plant?.growth || 0) / growthPerWater)),
    );
  };
  const getHarvestRemaining = plant => plant?.growth >= 100
    ? Math.max(0, Number.isFinite(Number(plant.harvestRemaining)) ? Number(plant.harvestRemaining) : Number(plant.yield || 0))
    : 0;
  const plotIsUnlocked = plot => Boolean(plot?.plant) || Number(plot?.id) <= unlockedPlotCount;
  const resolvePlant = plant => {
    if (!plant) return null;
    const catalogSeed = SEED_CATALOG.find(seed => seed.id === plant.id) || {};
    return {
      ...catalogSeed,
      ...plant,
      image: catalogSeed.image || plant.image || '',
      imageStyle: catalogSeed.imageStyle || plant.imageStyle || 'emoji',
      accent: catalogSeed.accent || plant.accent,
      thumbBg: catalogSeed.thumbBg || plant.thumbBg,
    };
  };

  const collectionCount = Object.values(inventory).reduce((total, quantity) => total + Math.max(0, Number(quantity || 0)), 0);
  const detailPlot = plots.find(plot => plot.id === detailPlotId) || null;
  const detailPlant = resolvePlant(detailPlot?.plant);
  const selectedPlot = plots.find(plot => plot.id === selectedPlotId) || null;
  const visiblePickerSeeds = SEED_CATALOG.filter(seed => seedCategory === 'All' || seed.category === seedCategory);
  const firstAvailablePickerSeedId = visiblePickerSeeds.find(seed => (
    isSeedUnlocked(seed, gardenLevel)
    && (Math.max(0, Number(seedInventory[seed.id] || 0)) + seeds) > 0
  ))?.id || null;

  const showNotice = (type, message) => {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(current => current?.message === message ? null : current), 3600);
  };

  const updateGardenGame = ({ xp = 0, waterings = 0, collected = 0, discoveredSeedId = null }) => {
    const previous = normalizeGardenGameState(gameRef.current);
    const today = dateKey();
    const streak = previous.lastActiveDate === today
      ? previous.dailyStreak
      : previous.lastActiveDate === previousDateKey() ? previous.dailyStreak + 1 : 1;
    let next = {
      ...previous,
      xp: previous.xp + Math.max(0, Math.floor(Number(xp) || 0)),
      totalWaterings: previous.totalWaterings + Math.max(0, Math.floor(Number(waterings) || 0)),
      totalCollected: previous.totalCollected + Math.max(0, Math.floor(Number(collected) || 0)),
      dailyStreak: streak,
      lastActiveDate: today,
      discoveredSeedIds: discoveredSeedId
        ? [...new Set([...previous.discoveredSeedIds, String(discoveredSeedId)])]
        : previous.discoveredSeedIds,
    };
    const newlyUnlocked = GARDEN_ACHIEVEMENTS.filter(item => item.test(next) && !previous.unlockedAchievementIds.includes(item.id));
    next = { ...next, unlockedAchievementIds: [...new Set([...previous.unlockedAchievementIds, ...newlyUnlocked.map(item => item.id)])] };
    gameRef.current = next;
    setGardenGame(next);
    const previousLevel = getGardenLevel(previous.xp);
    const nextLevel = getGardenLevel(next.xp);
    if (nextLevel.level > previousLevel.level) {
      const unlockedSeeds = SEED_CATALOG.filter(seed => Number(seed.requiredLevel) === nextLevel.level).map(seed => seed.name);
      window.setTimeout(() => showNotice('success', `Garden level ${nextLevel.level} unlocked — ${nextLevel.title}! ${unlockedSeeds.length ? `New seeds: ${unlockedSeeds.join(', ')}.` : 'New garden rewards are available.'}`), 80);
    }
    if (newlyUnlocked.length) window.setTimeout(() => showNotice('success', `Achievement unlocked: ${newlyUnlocked[0].icon} ${newlyUnlocked[0].title}`), 240);
  };

  const updateGardenTutorial = patch => {
    const previous = normalizeGardenGameState(gameRef.current);
    const next = {
      ...previous,
      tutorial: {
        ...previous.tutorial,
        ...patch,
      },
    };
    gameRef.current = next;
    setGardenGame(next);
  };

  const findTutorialStartingPoint = () => {
    const emptyPlot = plots.find(item => !item.plant && plotIsUnlocked(item));
    if (emptyPlot) return { step: 'select-plot', plotId: emptyPlot.id };
    const growingPlot = plots.find(item => {
      const plant = resolvePlant(item.plant);
      return Boolean(plant) && getHarvestRemaining(plant) <= 0 && Number(plant.growth || 0) < 100;
    });
    if (growingPlot) return { step: waterDrops > 0 ? 'water' : 'earn-water', plotId: growingPlot.id };
    const readyPlot = plots.find(item => getHarvestRemaining(resolvePlant(item.plant)) > 0);
    return { step: 'complete', plotId: readyPlot?.id || null };
  };

  const restartGardenTutorial = () => {
    const start = findTutorialStartingPoint();
    setSeedPickerPlot(null);
    setSelectedPlotId(start.step === 'select-plot' ? null : start.plotId);
    updateGardenTutorial({
      completed: false,
      dismissed: false,
      harvestCoachPending: false,
      ...start,
    });
  };

  const dismissGardenTutorial = () => {
    setSeedPickerPlot(null);
    setSelectedPlotId(null);
    updateGardenTutorial({
      completed: true,
      dismissed: true,
      step: 'complete',
      plotId: null,
      harvestCoachPending: false,
    });
  };

  const finishGardenTutorial = () => {
    updateGardenTutorial({
      completed: true,
      dismissed: false,
      step: 'complete',
      harvestCoachPending: true,
    });
    setSelectedPlotId(null);
    showNotice('success', 'Garden tour complete. Florivow will point out your first ripe harvest when it appears.');
  };

  useEffect(() => {
    const tutorial = normalizeGardenGameState(gameRef.current).tutorial;
    if (tutorial.completed || tutorial.dismissed) return;
    const tutorialPlot = plots.find(item => item.id === tutorial.plotId) || null;

    if (['choose-seed', 'earn-water', 'water'].includes(tutorial.step) && tutorial.plotId && !tutorialPlot) {
      updateGardenTutorial({ step: 'select-plot', plotId: null });
      return;
    }

    if (['choose-seed'].includes(tutorial.step) && tutorialPlot?.plant) {
      updateGardenTutorial({ step: waterDrops > 0 ? 'water' : 'earn-water' });
      setSelectedPlotId(tutorial.plotId);
      return;
    }

    if (tutorial.step === 'earn-water' && waterDrops > 0 && tutorialPlot?.plant) {
      updateGardenTutorial({ step: 'water' });
      setSelectedPlotId(tutorial.plotId);
    }
  // Recovery intentionally follows the persisted tutorial snapshot rather than
  // re-running when the helper closures are recreated during ordinary renders.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plots, waterDrops]);

  useAccessibleDialog({
    active: Boolean(seedPickerPlot),
    containerRef: seedPickerDialogRef,
    onClose: () => setSeedPickerPlot(null),
  });
  useAccessibleDialog({
    active: Boolean(detailPlot?.plant),
    containerRef: detailDialogRef,
    onClose: () => setDetailPlotId(null),
  });

  const getWaterDisabledReason = plant => {
    if (!plant) return 'No plant in this plot.';
    if (plant.growth >= 100 || getWaterCount(plant) >= getMaxWaterings(plant)) return 'The harvest is ready. Click the items growing around the plant.';
    if (waterDrops <= 0) return 'Complete a mission to earn another water drop.';
    return '';
  };

  const water = id => {
    const plot = plots.find(item => item.id === id);
    const resolvedPlant = resolvePlant(plot?.plant);
    const currentWater = getWaterCount(resolvedPlant);
    const maxWaterings = getMaxWaterings(resolvedPlant);
    if (!resolvedPlant || plot.plant.growth >= 100 || currentWater >= maxWaterings) return;
    if (waterBalanceRef.current <= 0 || waterLocksRef.current.has(id)) return;

    waterLocksRef.current.add(id);
    setInteractionFx({ type: 'watering', plotId: id, label: 'Pouring water…' });
    waterBalanceRef.current -= 1;
    setWaterDrops(waterBalanceRef.current);
    const splash = { id: `${id}-${Date.now()}`, plotId: id };
    setWaterSplashes(current => [...current.filter(item => item.plotId !== id), splash]);
    window.setTimeout(() => {
      setWaterSplashes(current => current.filter(item => item.id !== splash.id));
    }, 1050);
    const plantedAt = resolvedPlant.plantedAt;
    const nextWater = Math.min(maxWaterings, currentWater + 1);
    const nextGrowth = Math.min(100, Math.round(nextWater * (100 / maxWaterings)));
    setPlots(items => items.map(item => {
      if (item.id !== id || !item.plant || item.plant.plantedAt !== plantedAt) return item;
      return {
        ...item,
        plant: {
          ...toPersistedPlant(resolvePlant(item.plant)),
          water: nextWater,
          growth: nextGrowth,
          plantXp: Math.max(0, Number(item.plant.plantXp || 0)) + GARDEN_XP.water,
          harvestRemaining: nextGrowth >= 100 ? Number(item.plant.yield || 0) : null,
          lastWatered: Date.now(),
        },
      };
    }));
    updateGardenGame({ xp: GARDEN_XP.water, waterings: 1, discoveredSeedId: resolvedPlant.id });
    const tutorial = normalizeGardenGameState(gameRef.current).tutorial;
    if (!tutorial.completed && !tutorial.dismissed && tutorial.plotId === id && ['earn-water', 'water'].includes(tutorial.step)) {
      updateGardenTutorial({ step: 'complete' });
      setSelectedPlotId(id);
    }
    showNotice('success', nextGrowth >= 100
      ? `${resolvedPlant.name} is ready! Click each ${resolvedPlant.fruit.replace(/^\S+\s*/, '')} to collect it.`
      : `${resolvedPlant.name} reached ${nextGrowth}% growth. +${GARDEN_XP.water} garden XP.`);
    window.setTimeout(() => waterLocksRef.current.delete(id), 520);
    window.setTimeout(() => setInteractionFx(current => current?.plotId === id ? null : current), 1150);
  };

  const addPickupBurst = (plotId, plant, itemIndex, xp, petals) => {
    const burst = {
      id: `${Date.now()}-${Math.random()}`,
      plotId,
      itemIndex,
      emoji: plant.emoji,
      image: plant.image || '',
      name: plant.name,
      xp,
      petals,
    };
    setPickupBursts(current => [...current, burst]);
    window.setTimeout(() => setPickupBursts(current => current.filter(item => item.id !== burst.id)), 1100);
  };

  const collectOne = (plotId, itemIndex = 0) => {
    const plot = plots.find(item => item.id === plotId);
    const plant = resolvePlant(plot?.plant);
    const remaining = getHarvestRemaining(plant);
    const lockKey = `${plotId}:${plant?.plantedAt}:${itemIndex}`;
    if (!plant || remaining <= 0 || collectLocksRef.current.has(lockKey)) return;
    collectLocksRef.current.add(lockKey);

    const petalReward = 2 + Math.ceil((Number(plant.requiredLevel) || 1) / 2);
    const isFinalItem = remaining === 1;
    setInventory(current => ({ ...current, [plant.fruit]: (current[plant.fruit] || 0) + 1 }));
    setCoins(value => value + petalReward);
    updateGardenGame({
      xp: GARDEN_XP.collect + (isFinalItem ? GARDEN_XP.finishHarvest : 0),
      collected: 1,
      discoveredSeedId: plant.id,
    });
    addPickupBurst(plotId, plant, itemIndex, GARDEN_XP.collect + (isFinalItem ? GARDEN_XP.finishHarvest : 0), petalReward);

    setPlots(items => items.map(item => {
      if (item.id !== plotId || !item.plant || item.plant.plantedAt !== plant.plantedAt) return item;
      if (!isFinalItem) return { ...item, plant: { ...toPersistedPlant(item.plant), harvestRemaining: remaining - 1 } };
      if (plant.perennial) {
        return {
          ...item,
          plant: {
            ...toPersistedPlant(item.plant),
            growth: Math.round(Math.max(1, Math.floor(getMaxWaterings(plant) * .4)) * (100 / getMaxWaterings(plant))),
            water: Math.max(1, Math.floor(getMaxWaterings(plant) * .4)),
            harvestRemaining: null,
            harvestCycles: Math.max(0, Number(item.plant.harvestCycles || 0)) + 1,
            lastHarvested: Date.now(),
          },
        };
      }
      return { ...item, plant: null };
    }));

    if (isFinalItem) {
      setHarvestHistory?.(current => [{
        id: `harvest-${Date.now()}-${plotId}`,
        plotId,
        seedId: plant.id,
        plantName: plant.name,
        fruit: plant.fruit,
        quantity: Number(plant.yield || 0),
        petalReward: Number(plant.yield || 0) * petalReward,
        harvestedAt: Date.now(),
        plantedAt: plant.plantedAt || null,
      }, ...(Array.isArray(current) ? current : [])].slice(0, 100));
      showNotice('success', plant.perennial
        ? `${plant.name} harvest complete. It has started its next growth cycle.`
        : `${plant.name} harvest complete. The plot is ready for a new seed.`);
      if (detailPlotId === plotId) setDetailPlotId(null);
    }
    const tutorial = normalizeGardenGameState(gameRef.current).tutorial;
    if (tutorial.harvestCoachPending) {
      updateGardenTutorial({ harvestCoachPending: false, plotId: null });
      showNotice('success', 'Harvest lesson complete — your produce is now waiting in the Basket.');
    }
    window.setTimeout(() => collectLocksRef.current.delete(lockKey), 260);
  };

  const plantSeed = (plotId, seed) => {
    const transaction = createPlantingTransaction({
      plots,
      plotId,
      seed: toPersistedPlant(seed),
      seedInventory: seedInventoryRef.current,
      wildSeeds: wildSeedBalanceRef.current,
      gardenLevel,
      unlockedPlotCount,
    });
    if (!transaction.ok) {
      const message = {
        'missing-plot': 'That garden patch is no longer available.',
        'occupied-plot': `Plot ${plotId} already has a plant. Choose an empty patch.`,
        'locked-plot': `Reach a higher garden level to unlock plot ${plotId}.`,
        'invalid-seed': 'That seed could not be loaded. Choose another species.',
        'locked-seed': `${seed.name} unlocks at garden level ${seed.requiredLevel}.`,
        'no-seed': `You do not have a ${seed.name} seed or a wild seed available.`,
      }[transaction.reason] || 'This seed could not be planted. Please try another patch.';
      showNotice('error', message);
      return;
    }

    setInteractionFx({ type: 'planting', plotId, label: `Planting ${seed.name}…` });
    setPlots(transaction.plots);
    seedInventoryRef.current = transaction.seedInventory;
    wildSeedBalanceRef.current = transaction.wildSeeds;
    setSeedInventory(transaction.seedInventory);
    setSeeds(transaction.wildSeeds);
    updateGardenGame({ xp: GARDEN_XP.plant, discoveredSeedId: seed.id });
    setSeedPickerPlot(null);
    setSelectedPlotId(null);
    const tutorial = normalizeGardenGameState(gameRef.current).tutorial;
    if (!tutorial.completed && !tutorial.dismissed && ['select-plot', 'choose-seed'].includes(tutorial.step)) {
      updateGardenTutorial({ step: waterDrops > 0 ? 'water' : 'earn-water', plotId });
    }
    setRecentlyPlantedPlotId(plotId);
    if (plantingFeedbackTimerRef.current) window.clearTimeout(plantingFeedbackTimerRef.current);
    plantingFeedbackTimerRef.current = window.setTimeout(() => { setRecentlyPlantedPlotId(null); setInteractionFx(current => current?.plotId === plotId ? null : current); }, 1650);
    showNotice('success', `${seed.name} planted in plot ${plotId}. ${transaction.seedSource === 'owned' ? 'Purchased seed used.' : '1 wild seed used.'} +${GARDEN_XP.plant} garden XP.`);
  };

  const harvestAllFromPlot = plotId => {
    const plot = plots.find(item => item.id === plotId);
    const plant = resolvePlant(plot?.plant);
    const remaining = getHarvestRemaining(plant);
    const lockKey = `${plotId}:${plant?.plantedAt}:all`;
    if (!plant || remaining <= 0 || collectLocksRef.current.has(lockKey)) return;
    collectLocksRef.current.add(lockKey);

    const petalRewardPerItem = 2 + Math.ceil((Number(plant.requiredLevel) || 1) / 2);
    const totalPetals = remaining * petalRewardPerItem;
    const totalXp = (GARDEN_XP.collect * remaining) + GARDEN_XP.finishHarvest;
    setInventory(current => ({ ...current, [plant.fruit]: (current[plant.fruit] || 0) + remaining }));
    setCoins(value => value + totalPetals);
    updateGardenGame({ xp: totalXp, collected: remaining, discoveredSeedId: plant.id });

    Array.from({ length: Math.min(remaining, 6) }, (_, index) => {
      window.setTimeout(() => addPickupBurst(plotId, plant, index, GARDEN_XP.collect, petalRewardPerItem), index * 70);
      return index;
    });

    setPlots(items => items.map(item => {
      if (item.id !== plotId || !item.plant || item.plant.plantedAt !== plant.plantedAt) return item;
      if (plant.perennial) {
        const regrowWater = Math.max(1, Math.floor(getMaxWaterings(plant) * .4));
        return {
          ...item,
          plant: {
            ...toPersistedPlant(item.plant),
            growth: Math.round(regrowWater * (100 / getMaxWaterings(plant))),
            water: regrowWater,
            harvestRemaining: null,
            harvestCycles: Math.max(0, Number(item.plant.harvestCycles || 0)) + 1,
            lastHarvested: Date.now(),
          },
        };
      }
      return { ...item, plant: null };
    }));

    setHarvestHistory?.(current => [{
      id: `harvest-${Date.now()}-${plotId}`,
      plotId,
      seedId: plant.id,
      plantName: plant.name,
      fruit: plant.fruit,
      quantity: remaining,
      petalReward: totalPetals,
      harvestedAt: Date.now(),
      plantedAt: plant.plantedAt || null,
    }, ...(Array.isArray(current) ? current : [])].slice(0, 100));

    showNotice('success', plant.perennial
      ? `${remaining} ${plant.fruit.replace(/^\S+\s*/, '')} collected. ${plant.name} has started regrowing.`
      : `${remaining} ${plant.fruit.replace(/^\S+\s*/, '')} collected. The plot is ready for a new seed.`);
    if (detailPlotId === plotId) setDetailPlotId(null);
    const tutorial = normalizeGardenGameState(gameRef.current).tutorial;
    if (tutorial.harvestCoachPending) {
      updateGardenTutorial({ harvestCoachPending: false, plotId: null });
      showNotice('success', 'Harvest lesson complete — your produce is now waiting in the Basket.');
    }
    window.setTimeout(() => collectLocksRef.current.delete(lockKey), 420);
  };


  const plantedPlots = plots.filter(item => Boolean(resolvePlant(item.plant))).length;
  const readyPlots = plots.filter(item => getHarvestRemaining(resolvePlant(item.plant)) > 0).length;
  const growingPlots = Math.max(0, plantedPlots - readyPlots);
  const openPlots = plots.filter(item => !item.plant && plotIsUnlocked(item)).length;
  const thirstyPlots = plots.filter(item => {
    const plant = resolvePlant(item.plant);
    return Boolean(plant && Number(plant.growth || 0) < 100 && getWaterCount(plant) < getMaxWaterings(plant));
  });
  const emptyUnlockedPlot = plots.find(item => !item.plant && plotIsUnlocked(item)) || null;
  const readyTutorialPlot = plots.find(item => getHarvestRemaining(resolvePlant(item.plant)) > 0) || null;
  const tutorialState = normalizeGardenGameState(gameRef.current).tutorial;
  const coreTutorialActive = !tutorialState.completed && !tutorialState.dismissed;
  const harvestCoachActive = Boolean(tutorialState.completed && tutorialState.harvestCoachPending && readyTutorialPlot);
  const activeTutorialStep = harvestCoachActive ? 'harvest' : coreTutorialActive ? tutorialState.step : null;
  const tutorialTargetPlotId = harvestCoachActive
    ? readyTutorialPlot?.id
    : tutorialState.plotId || emptyUnlockedPlot?.id || null;
  const tutorialMeta = activeTutorialStep ? GARDEN_TUTORIAL_STEP_META[activeTutorialStep] : null;
  const TutorialIcon = tutorialMeta?.icon || Info;
  const nextUnlockSeed = SEED_CATALOG.find(seed => seed.requiredLevel > gardenLevel) || null;
  const gardenGuideVisible = (!coreTutorialActive && plantedPlots === 0) || isGardenGuideOpen;
  const showGardenGuidePanel = gardenGuideVisible && isGardenGuideOpen;
  const nextUnlockProgress = nextUnlockSeed ? levelProgress.percent : 100;
  const tutorialPrimaryAction = (() => {
    if (activeTutorialStep === 'choose-seed') return {
      label: firstAvailablePickerSeedId ? 'Open seed picker' : 'Visit Seed Bank',
      action: () => {
        if (!firstAvailablePickerSeedId) {
          onNavigate?.('plant');
          return;
        }
        const targetId = tutorialTargetPlotId || emptyUnlockedPlot?.id;
        if (!targetId) return;
        setSelectedPlotId(targetId);
        setSeedCategory('All');
        setSeedPickerPlot(targetId);
      },
    };
    if (activeTutorialStep === 'earn-water') return {
      label: 'Go to Today',
      action: () => onNavigate?.('today'),
    };
    if (activeTutorialStep === 'water') return {
      label: 'Show my plant',
      action: () => setSelectedPlotId(tutorialTargetPlotId),
    };
    if (activeTutorialStep === 'complete') return {
      label: 'Finish garden tour',
      action: finishGardenTutorial,
    };
    if (activeTutorialStep === 'harvest') return {
      label: 'Show ripe plant',
      action: () => setSelectedPlotId(tutorialTargetPlotId),
    };
    return null;
  })();

  const openWateringFlow = () => {
    if (!thirstyPlots.length) {
      showNotice('success', plantedPlots > 0 ? 'Every growing plant is watered for now.' : 'Plant a seed first, then water it from here.');
      return;
    }
    if (waterDrops <= 0) {
      showNotice('error', 'You need a water drop. Complete a Today mission to earn one.');
      window.dispatchEvent(new CustomEvent('florivow:open-reward-wallet', { detail: { resource: 'water' } }));
      return;
    }
    const currentIndex = thirstyPlots.findIndex(item => item.id === selectedPlotId);
    const nextPlot = thirstyPlots[(currentIndex + 1) % thirstyPlots.length];
    const nextPlant = resolvePlant(nextPlot.plant);
    setSelectedPlotId(nextPlot.id);
    showNotice('success', `${nextPlant.name} is selected. Confirm “Water plant” below.`);
  };


  return <>
    <main className="garden-game-page garden-one-screen-page">
      <section className={`garden-window ${activeTutorialStep ? 'has-guided-tour' : ''} ${selectedPlot ? 'has-selected-plot' : ''}`} aria-label="Florivow playable bush garden">
        <header className="garden-window-hud">
          <div className="garden-window-brand">
            <span><Sprout size={20}/></span>
            <div><small>Your living garden</small><b>Florivow Meadow</b></div>
          </div>

          <nav className="garden-window-resources" aria-label="Garden resources and shortcuts">
            <button type="button" data-resource="water" className={thirstyPlots.length ? 'has-thirsty-plants' : ''} onClick={openWateringFlow} aria-label={`${waterDrops} water drops. ${thirstyPlots.length ? `Select one of ${thirstyPlots.length} plants that needs water.` : 'No plants need water right now.'}`}><Droplets size={16}/><b>{waterDrops}</b><small>{thirstyPlots.length ? 'water plants' : 'water'}</small>{thirstyPlots.length > 0 && <i aria-hidden="true"/>}</button>
            <button type="button" data-resource="seeds" onClick={() => window.dispatchEvent(new CustomEvent('florivow:open-reward-wallet', { detail: { resource: 'seeds' } }))} aria-label={`${seeds} wild seeds. Open rewards wallet.`}><Sprout size={16}/><b>{seeds}</b><small>seeds</small></button>
            <button type="button" data-resource="petals" onClick={() => window.dispatchEvent(new CustomEvent('florivow:open-reward-wallet', { detail: { resource: 'petals' } }))} aria-label={`${coins} petals. Open rewards wallet.`}><Coins size={16}/><b>{coins}</b><small>petals</small></button>
            <button type="button" data-resource="basket" className={collectionCount > 0 ? 'has-harvest' : ''} onClick={() => onNavigate?.('harvest')} aria-label={`${collectionCount} harvested items. Open Harvest.`}><PackageOpen size={16}/><b>{collectionCount}</b><small>harvest</small>{collectionCount > 0 && <i aria-hidden="true"/>}</button>
            <button type="button" className="garden-progression-button" onClick={() => setProgressionOpen(true)} aria-label="Open garden progression and achievements"><Trophy size={16}/><b>{normalizeGardenGameState(gardenGame).unlockedAchievementIds.length}</b><small>badges</small></button>
            <button type="button" className="garden-collection-book-button" onClick={() => onNavigate?.('collection')} aria-label="Open plant collection book"><BookOpen size={16}/><b>{gardenGame.discoveredSeedIds.length}</b><small>collection</small></button>
          </nav>

          <div className="garden-window-level">
            <span>Lv {gardenLevel}</span>
            <div><b>{levelProgress.current.title}</b><i><em style={{ width: `${levelProgress.percent}%` }}/></i></div>
            <small>{gameRef.current.xp} XP · <span className="garden-streak-flame"><Flame size={11}/> {gameRef.current.dailyStreak} day streak</span></small>
          </div>
        </header>

        <div className="garden-route-tabs-shell">
          <GardenEcosystemTabs active="garden" />
          <div className="garden-route-tools" aria-label="Garden display and help controls">
            <button type="button" className="garden-context-tour" onClick={restartGardenTutorial} aria-label="Start the guided garden tour"><Gamepad2 size={15}/><span>Tour</span></button>
            <button type="button" className={`garden-context-guide ${isGardenGuideOpen ? 'is-active' : ''}`} onClick={() => setIsGardenGuideOpen(current => !current)} aria-expanded={isGardenGuideOpen} aria-controls="garden-how-to-play" aria-label={isGardenGuideOpen ? 'Hide garden guide' : 'Show garden guide'}><Info size={15}/><span>Guide</span></button>
            <button type="button" className={`garden-ambience-toggle is-${activeAmbience}`} onClick={cycleGardenAmbience} aria-label={`Garden ambience: ${GARDEN_AMBIENCE_LABELS[ambienceMode]}. Tap to change.`} title="Change garden ambience">
              {activeAmbience === 'night' ? <MoonStar size={15}/> : activeAmbience === 'rain' ? <CloudRain size={15}/> : activeAmbience === 'cloudy' ? <CloudSun size={15}/> : <SunMedium size={15}/>}
              <span>{GARDEN_AMBIENCE_LABELS[ambienceMode]}</span>
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {tutorialMeta && <motion.aside
            className={`garden-guided-tour is-${activeTutorialStep}`}
            initial={{ opacity: 0, y: -12, scale: .98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: .98 }}
            transition={{ duration: .2 }}
            role="status"
            aria-live="polite"
          >
            <span className="garden-guided-tour-icon"><TutorialIcon size={20}/></span>
            <div className="garden-guided-tour-copy">
              <small>{tutorialMeta.eyebrow}</small>
              <b>{tutorialMeta.title}</b>
              <p>{tutorialMeta.body}</p>
              <div className="garden-guided-tour-progress" aria-label={`Garden tour step ${tutorialMeta.number} of 5`}>
                {Array.from({ length: 5 }, (_, index) => <i key={index} className={index < tutorialMeta.number ? 'is-active' : ''}/>) }
              </div>
            </div>
            <div className="garden-guided-tour-actions">
              {tutorialPrimaryAction && <button type="button" className="is-primary" onClick={tutorialPrimaryAction.action}>{tutorialPrimaryAction.label}<ArrowRight size={14}/></button>}
              {!harvestCoachActive && activeTutorialStep !== 'complete' && <button type="button" className="is-skip" onClick={dismissGardenTutorial}>Skip tour</button>}
              {harvestCoachActive && <button type="button" className="is-skip" onClick={() => updateGardenTutorial({ harvestCoachPending: false, plotId: null })}>Not now</button>}
            </div>
          </motion.aside>}
        </AnimatePresence>

        <div className="garden-window-body is-streamlined">
          <section className={`bush-garden-scene ambience-${activeAmbience}`} data-ambience={activeAmbience}>
            <div className="garden-window-context-bar">
              <div className="garden-live-summary" aria-label={`${readyPlots} ready, ${growingPlots} growing, ${openPlots} open plots`}>
                <span className={readyPlots > 0 ? 'is-ready' : ''}><PackageOpen size={14}/><b>{readyPlots}</b><small>Ready</small></span>
                <span><Leaf size={14}/><b>{growingPlots}</b><small>Growing</small></span>
                <span className={thirstyPlots.length > 0 ? 'is-thirsty' : ''}><Droplets size={14}/><b>{thirstyPlots.length}</b><small>Needs water</small></span>
                <span><Sprout size={14}/><b>{openPlots}</b><small>Open</small></span>
              </div>
            </div>
            <AnimatePresence initial={false}>
              {showGardenGuidePanel && <motion.aside
                id="garden-how-to-play"
                className="garden-scene-guide"
                initial={{ opacity: 0, y: -8, scale: .98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: .98 }}
                transition={{ duration: .18 }}
                role="region"
                aria-label="Garden guide"
              >
                <div className="garden-guide-title"><span><Gamepad2 size={16}/></span><div><small>How to play</small><b>{plantedPlots === 0 ? 'Grow your first bush' : 'Garden controls'}</b></div><button type="button" onClick={() => setIsGardenGuideOpen(false)} aria-label="Close garden guide"><X size={16}/></button></div>
                <ol className="garden-guide-steps">
                  <li><span>1</span><p><b>Select an empty patch</b><small>Touch any unlocked empty patch to open its seed picker.</small></p></li>
                  <li><span>2</span><p><b>Choose a species</b><small>Pick an available seed and Florivow plants it in that patch immediately.</small></p></li>
                  <li><span>3</span><p><b>Water and collect</b><small>Use water drops to grow the plant, then collect ripe produce.</small></p></li>
                </ol>
                <button type="button" className="garden-guide-done" onClick={() => setIsGardenGuideOpen(false)}>Got it</button>
              </motion.aside>}
            </AnimatePresence>
            <div className="bush-scene-sun" aria-hidden="true"/>
            <div className="garden-sun-rays" aria-hidden="true"><i/><i/><i/></div>
            <div className="garden-weather-layer" aria-hidden="true">
              <span className="garden-rain rain-one"/><span className="garden-rain rain-two"/><span className="garden-rain rain-three"/>
              <span className="garden-rain rain-four"/><span className="garden-rain rain-five"/><span className="garden-rain rain-six"/>
              <span className="garden-drifting-leaf leaf-one"/><span className="garden-drifting-leaf leaf-two"/><span className="garden-drifting-leaf leaf-three"/>
            </div>
            <div className="bush-scene-cloud cloud-a" aria-hidden="true"/>
            <div className="bush-scene-cloud cloud-b" aria-hidden="true"/>
            <div className="bush-scene-house" aria-hidden="true"><i/><i/><i/></div>
            <div className="bush-scene-fence" aria-hidden="true">{Array.from({ length: 14 }, (_, index) => <i key={index}/>)}</div>
            <div className="bush-scene-path" aria-hidden="true"/>
            <div className="bush-scene-pond" aria-hidden="true"><i/><i/><i/></div>
            <div className="garden-ambient-life" aria-hidden="true">
              <span className="garden-bird-flock"><i/><i/></span>
              <span className="garden-butterfly butterfly-one"><i/><b/></span>
              <span className="garden-butterfly butterfly-two"><i/><b/></span>
              <span className="garden-butterfly butterfly-three"><i/><b/></span>
              <span className="garden-firefly firefly-one"/>
              <span className="garden-firefly firefly-two"/>
              <span className="garden-firefly firefly-three"/>
              <span className="garden-grass-tuft tuft-one"><i/><i/><i/></span>
              <span className="garden-grass-tuft tuft-two"><i/><i/><i/></span>
              <span className="garden-grass-tuft tuft-three"><i/><i/><i/></span>
            </div>

            <div className="bush-plot-grid" aria-label="Touch a garden bush to plant, inspect, water, or collect">
              {plots.map((plot, plotIndex) => {
                const plant = resolvePlant(plot.plant);
                const unlocked = plotIsUnlocked(plot);
                const lockedPreview = getLockedPlotPreview(plot.id);
                const remaining = getHarvestRemaining(plant);
                const rarityTone = String(plant?.rarity || '').toLowerCase();
                const stage = getPlantStage(plant);
                const nextStage = getNextPlantStage(stage);
                const pickups = pickupBursts.filter(item => item.plotId === plot.id);
                const splashes = waterSplashes.filter(item => item.plotId === plot.id);
                const growth = Math.max(0, Math.min(100, Number(plant?.growth || 0)));
                const waterCount = plant ? getWaterCount(plant) : 0;
                const maxWaterings = plant ? getMaxWaterings(plant) : MAX_WATERINGS;
                const growthPerWater = 100 / Math.max(1, maxWaterings);
                const wateringsToNextStage = stage.index >= PLANT_GROWTH_STAGES.length - 1
                  ? 0
                  : Math.max(1, Math.ceil(nextStage.minGrowth / growthPerWater) - waterCount);
                const isThirsty = Boolean(plant && growth < 100 && waterCount < maxWaterings);
                const plotArtwork = plant ? getGardenStageArtwork(plant.id, stage.index) : null;
                const lockedArtwork = getGardenStageArtwork(lockedPreview.seed.id, 4);
                const stateLabel = remaining > 0
                  ? `${remaining} ready`
                  : isThirsty ? 'Needs water'
                    : plant ? 'Growing'
                      : unlocked ? 'Open' : `Level ${lockedPreview.level}`;
                const growthStatus = remaining > 0
                  ? `${remaining} ripe item${remaining === 1 ? '' : 's'}`
                  : `${wateringsToNextStage} water${wateringsToNextStage === 1 ? '' : 's'} to ${nextStage.shortLabel.toLowerCase()}`;
                  const isTutorialPlotTarget = tutorialTargetPlotId === plot.id
                  && ['select-plot', 'water', 'harvest'].includes(activeTutorialStep);

                return <motion.article
                  layout
                  key={plot.id}
                  initial={{ opacity: 0, y: 14, scale: .97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: .42, delay: Math.min(plotIndex, 7) * .035, ease: [.16, 1, .3, 1] }}
                  data-growth-stage={plant ? stage.tone : undefined}
                  className={`bush-plot ${unlocked ? 'is-unlocked' : 'is-locked'} ${plant ? `is-planted rarity-${rarityTone}` : 'is-empty'} ${remaining ? 'is-ready' : ''} ${isThirsty ? 'is-thirsty' : ''} ${splashes.length ? 'is-watering' : ''} ${pickups.length ? 'is-collecting' : ''} ${selectedPlotId === plot.id ? 'is-selected' : ''} ${recentlyPlantedPlotId === plot.id ? 'is-newly-planted' : ''} ${isTutorialPlotTarget ? 'is-tutorial-target' : ''}`}
                  data-rarity={plant ? rarityTone : undefined}
                  data-tutorial-target={isTutorialPlotTarget ? activeTutorialStep : undefined}
                  style={{ '--bush-growth-scale': .7 + (growth / 100) * .3 }}
                >
                  <span className="bush-plot-number">{String(plot.id).padStart(2,'0')}</span>
                  <span className={`premium-plot-state is-${remaining > 0 ? 'ready' : isThirsty ? 'thirsty' : plant ? 'growing' : unlocked ? 'open' : 'locked'}`}>{stateLabel}</span>
                  <AnimatePresence>{interactionFx?.plotId === plot.id && <motion.span className={`garden-interaction-fx is-${interactionFx.type}`} initial={{opacity:0,scale:.8,y:10}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:1.08,y:-8}}><span>{interactionFx.type === 'watering' ? '💦' : '🌱'}</span><b>{interactionFx.label}</b></motion.span>}</AnimatePresence>
                  <AnimatePresence>
                    {recentlyPlantedPlotId === plot.id && <motion.span
                      className="bush-planting-confirmation"
                      initial={{ opacity: 0, scale: .65 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.15 }}
                      transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                      aria-hidden="true"
                    ><Sprout size={18}/><b>Planted</b></motion.span>}
                  </AnimatePresence>

                  {!unlocked ? <button
                    type="button"
                    className="bush-locked-touch"
                    aria-label={`Locked plot ${plot.id}. Reach garden level ${lockedPreview.level} to unlock ${lockedPreview.seed.name}.`}
                    onClick={() => showNotice('error', `Reach garden level ${lockedPreview.level} to unlock ${lockedPreview.label.toLowerCase()}.`)}
                  >
                    <span className="bush-locked-landscape" aria-hidden="true">
                      {lockedArtwork
                        ? <GardenPlotArtwork seedId={lockedPreview.seed.id} stageIndex={4} className="is-locked-preview" />
                        : <span className="bush-locked-silhouette"><SeedArtwork seed={lockedPreview.seed} variant="growing"/></span>}
                      <span className="bush-locked-fog fog-one"/><span className="bush-locked-fog fog-two"/>
                      <span className="bush-locked-fence"><i/><i/><i/><i/><i/></span>
                      <span className="bush-locked-vines"><i/><i/><i/></span>
                      <span className="bush-locked-stones"><i/><i/><i/></span>
                    </span>
                    <span className="bush-locked-sign"><span><Lock size={14}/></span><b>Level {lockedPreview.level}</b><small>{lockedPreview.seed.name}</small></span>
                  </button> : !plant ? <button
                    type="button"
                    className="bush-empty-touch"
                    onClick={() => {
                      setSelectedPlotId(plot.id);
                      if (coreTutorialActive && tutorialState.step === 'select-plot') {
                        updateGardenTutorial({ step: 'choose-seed', plotId: plot.id });
                      }
                    }}
                    aria-label={`Select empty bush plot ${plot.id} to see planting options`}
                  >
                    <img className="premium-empty-soil" src={emptySoilArtwork} alt="" draggable="false" />
                    <span className="bush-empty-canopy" aria-hidden="true"><i/><i/><i/><i/><i/></span>
                    <span className="bush-empty-plus"><Sprout size={19}/></span>
                    <b>Choose a seed</b>
                    <small>Tap to plant this patch</small>
                  </button> : <>
                    <button
                      type="button"
                      className="bush-plant-touch"
                      onClick={() => setSelectedPlotId(plot.id)}
                      aria-label={`Select ${plant.name} in plot ${plot.id}`}
                    >
                      {plotArtwork ? <motion.span
                        key={`${plant.plantedAt}-${stage.index}-premium`}
                        className={`premium-plot-artwork-shell is-${stage.tone}`}
                        initial={{ opacity: 0, y: 10, scale: .9 }}
                        animate={{ opacity: 1, y: 0, scale: .9 + (growth / 100) * .1 }}
                        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                        aria-hidden="true"
                      ><GardenPlotArtwork seedId={plant.id} stageIndex={stage.index} /></motion.span> : <motion.span
                          key={`${plant.plantedAt}-${stage.index}`}
                          className={`bush-stage-animation is-${stage.tone}`}
                          initial={{ opacity: 0, y: 8, scale: .86 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ type: 'spring', stiffness: 250, damping: 19 }}
                          aria-hidden="true"
                        >
                          {stage.index === 0 && <span className="bush-seed-stage"><i/><b/></span>}
                          {stage.index === 1 && <span className="bush-sprout-stage"><i/><b/><em/></span>}
                          {stage.index >= 2 && <>
                            <span className={`bush-canopy is-${stage.tone}`}>
                              <i className="leaf-one"/><i className="leaf-two"/><i className="leaf-three"/><i className="leaf-four"/><i className="leaf-five"/><i className="leaf-six"/>
                            </span>
                            <span className="bush-species-picture"><SeedArtwork seed={plant} variant="thumbnail"/></span>
                          </>}
                          {stage.index >= 3 && <span className="bush-bloom-layer"><i/><i/><i/><i/><i/><i/></span>}
                          {stage.index === 4 && <span className="bush-ready-sparkles"><i/><i/><i/><i/></span>}
                        </motion.span>}
                      <span className={`bush-stage-label is-${stage.tone}`}>{stage.label}</span>
                      <span className={`bush-growth-status is-${stage.tone}`}><Clock3 size={10}/>{growthStatus}</span>
                      <span className="bush-stage-steps" aria-label={`Growth stage ${stage.index + 1} of ${PLANT_GROWTH_STAGES.length}`}>
                        {PLANT_GROWTH_STAGES.map((item, index) => <i key={item.tone} className={index <= stage.index ? 'is-complete' : ''}/>) }
                      </span>
                    </button>

                    {remaining > 0 && <div className="bush-fruit-layer" aria-label={`${remaining} ripe items ready to collect`}>
                      {Array.from({ length: remaining }, (_, index) => <motion.button
                        type="button"
                        key={`${plant.plantedAt}-${remaining}-${index}`}
                        className={`bush-fruit-button ${harvestCoachActive && tutorialTargetPlotId === plot.id ? 'is-tutorial-target' : ''}`}
                        data-tutorial-target={harvestCoachActive && tutorialTargetPlotId === plot.id ? 'harvest-fruit' : undefined}
                        style={getHarvestItemStyle(index)}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1, y: [0, -3, 0] }}
                        whileHover={{ scale: 1.18 }}
                        whileTap={{ scale: .78 }}
                        transition={{ scale: { delay: index * .05 }, opacity: { delay: index * .05 }, y: { repeat: Infinity, duration: 1.7 + index * .08, ease: 'easeInOut' } }}
                        onClick={() => collectOne(plot.id, index)}
                        aria-label={`Collect one ${plant.fruit.replace(/^\S+\s*/, '')}`}
                      ><span className="bush-fruit-photo"><SeedArtwork seed={plant} variant="thumbnail"/></span></motion.button>)}
                    </div>}

                    <div className="bush-plot-info">
                      <div><b>{plant.name}</b><small>{plant.category} · {growth}%</small></div>
                      <span className={`bush-info-state is-${remaining > 0 ? 'ready' : isThirsty ? 'thirsty' : 'growing'}`}>{remaining > 0 ? 'Ready' : isThirsty ? 'Needs water' : 'Growing'}</span>
                    </div>
                    <div className="bush-growth-track"><span style={{ width: `${growth}%` }}/></div>
                  </>}

                  <AnimatePresence>
                    {unlocked && selectedPlotId === plot.id && <motion.div
                      className={`bush-context-dock ${plant ? 'is-planted' : 'is-empty'}`}
                      initial={{ opacity: 0, y: 10, scale: .94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: .96 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      role="region"
                      aria-label={`Actions for plot ${plot.id}`}
                      onClick={event => event.stopPropagation()}
                    >
                      {!plant && <button
                        type="button"
                        className={`is-plant ${coreTutorialActive && tutorialState.step === 'choose-seed' && tutorialTargetPlotId === plot.id ? 'is-tutorial-target' : ''}`}
                        data-tutorial-target={coreTutorialActive && tutorialState.step === 'choose-seed' && tutorialTargetPlotId === plot.id ? 'plant-action' : undefined}
                        onClick={() => { setSeedCategory('All'); setSeedPickerPlot(plot.id); }}
                      ><Sprout size={16}/><span>Plant seed</span></button>}
                      {plant && <button
                        type="button"
                        className={`is-water bush-water-button ${coreTutorialActive && tutorialState.step === 'water' && tutorialTargetPlotId === plot.id ? 'is-tutorial-target' : ''}`}
                        data-tutorial-target={coreTutorialActive && tutorialState.step === 'water' && tutorialTargetPlotId === plot.id ? 'water-action' : undefined}
                        disabled={Boolean(getWaterDisabledReason(plant))}
                        title={getWaterDisabledReason(plant) || `Water ${plant.name}`}
                        onClick={() => water(plot.id)}
                      ><Droplets size={16}/><span>Water</span><small>1 drop</small></button>}
                      {plant && remaining > 0 && <button
                        type="button"
                        className={`is-collect bush-collect-button ${harvestCoachActive && tutorialTargetPlotId === plot.id ? 'is-tutorial-target' : ''}`}
                        data-tutorial-target={harvestCoachActive && tutorialTargetPlotId === plot.id ? 'collect-action' : undefined}
                        onClick={() => harvestAllFromPlot(plot.id)}
                      ><PackageOpen size={16}/><span>Collect {remaining}</span></button>}
                      {plant && <button type="button" className="is-details" onClick={() => setDetailPlotId(plot.id)}><Info size={16}/><span>Details</span></button>}
                      <button type="button" className="is-close" onClick={() => setSelectedPlotId(null)} aria-label={`Close actions for plot ${plot.id}`}><X size={16}/></button>
                    </motion.div>}
                  </AnimatePresence>

                  <span className="bush-soil" aria-hidden="true"><i/><i/><i/></span>
                  {splashes.map(splash => <span
                    key={splash.id}
                    className="bush-water-splash"
                    aria-hidden="true"
                  ><i/><i/><i/><i/><b/></span>)}
                  <AnimatePresence>{pickups.map(pickup => <motion.div
                    key={pickup.id}
                    className="bush-pickup-burst"
                    style={getHarvestItemStyle(pickup.itemIndex)}
                    initial={{ opacity: 0, y: 8, scale: .7 }}
                    animate={{ opacity: 1, y: -24, scale: 1 }}
                    exit={{ opacity: 0, y: -45, scale: .8 }}
                  ><b><Sprout size={12}/> +1</b><small>+{pickup.xp} XP</small></motion.div>)}</AnimatePresence>
                </motion.article>;
              })}
            </div>
          </section>

          <aside className="garden-window-panel">
            <div className="garden-panel-card is-status">
              <div className="garden-panel-card-head">
                <small>Garden status</small>
                <div className="garden-guide-actions">
                  <button
                    type="button"
                    className="garden-tour-restart"
                    onClick={restartGardenTutorial}
                    aria-label="Start the guided garden tour"
                  ><Gamepad2 size={13}/><span>Tour</span></button>
                  {plantedPlots > 0 ? <button
                    type="button"
                    className={`garden-guide-toggle ${isGardenGuideOpen ? 'is-active' : ''}`}
                    onClick={() => setIsGardenGuideOpen(current => !current)}
                    aria-expanded={isGardenGuideOpen}
                    aria-controls="garden-how-to-play"
                    aria-label={isGardenGuideOpen ? 'Hide garden guide' : 'Show garden guide'}
                  ><Info size={13}/><span>Guide</span></button> : <span className="garden-guide-first-step"><Info size={12}/> First steps</span>}
                </div>
              </div>
              <div className="garden-status-main">
                <span><Sprout size={20}/></span>
                <b><strong>{plantedPlots}/{plots.length}</strong> bushes planted</b>
              </div>
              <div className="garden-status-progress"><span style={{ width: `${Math.min(100, (plantedPlots / Math.max(1, plots.length)) * 100)}%` }}/></div>
              <p>{readyPlots > 0 ? `${readyPlots} bush${readyPlots === 1 ? '' : 'es'} ready to collect.` : plantedPlots > 0 ? 'Water your bushes to make produce appear.' : 'Plant your first seed to begin growing the meadow.'}</p>
              <button type="button" className="garden-status-action" onClick={() => onNavigate?.('progress')}>View progress <ChevronRight size={15}/></button>
            </div>

            <div className="garden-panel-card is-unlock garden-unlock-card">
              <div className="garden-unlock-head">
                <div><small>Next unlock</small><b>{nextUnlockSeed ? nextUnlockSeed.name : 'Full collection'}</b></div>
                {nextUnlockSeed ? <span className="garden-unlock-art"><SeedArtwork seed={nextUnlockSeed} variant="thumbnail"/></span> : <span className="garden-unlock-complete"><Trophy size={22}/></span>}
              </div>
              {nextUnlockSeed ? <>
                <div className="garden-unlock-progress"><span style={{ width: `${nextUnlockProgress}%` }}/></div>
                <div className="garden-unlock-meta"><span>Level {nextUnlockSeed.requiredLevel}</span><b>{levelProgress.remaining} XP to go</b></div>
                <p>{nextUnlockSeed.description}</p>
              </> : <p>Every garden species is available. Keep growing your collection.</p>}
            </div>

          </aside>
        </div>

      </section>
    </main>

    <AnimatePresence>
      {notice && <motion.div className={`garden-toast is-${notice.type}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} role="status">
        {notice.type === 'success' ? <CircleCheck size={18}/> : <CircleAlert size={18}/>}<span>{notice.message}</span><button type="button" onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15}/></button>
      </motion.div>}
    </AnimatePresence>

    <GardenPortal>

      <AnimatePresence>
        {progressionOpen && <motion.div className="garden-modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={() => setProgressionOpen(false)}>
          <motion.section className="garden-modal garden-progression-modal" role="dialog" aria-modal="true" aria-labelledby="garden-progression-title" initial={{y:24,scale:.98}} animate={{y:0,scale:1}} exit={{y:16,scale:.98}} onClick={event => event.stopPropagation()}>
            <header><div><p className="lumora-kicker">Garden progression</p><h2 id="garden-progression-title">Level {gardenLevel} · {levelProgress.current.title}</h2><p>Grow plants, water consistently and harvest produce to unlock the full Florivow collection.</p></div><button type="button" onClick={() => setProgressionOpen(false)} aria-label="Close"><X size={19}/></button></header>
            <div className="garden-progression-hero">
              <div className="garden-level-orb"><Trophy size={24}/><b>{gardenLevel}</b><small>LEVEL</small></div>
              <div><div className="garden-progression-row"><span>{gameRef.current.xp} XP</span><b>{levelProgress.next ? `${levelProgress.remaining} XP to level ${levelProgress.next.level}` : 'Maximum level reached'}</b></div><div className="garden-progression-track"><i style={{width:`${levelProgress.percent}%`}}/></div><p><Flame size={15}/> {gameRef.current.dailyStreak}-day garden streak</p></div>
            </div>
            <section className="garden-season-card"><span>{getSeasonMeta().icon}</span><div><small>Current seasonal collection</small><b>{getSeasonMeta().name}</b><p>{getSeasonMeta().ids.map(id => SEED_CATALOG.find(seed => seed.id === id)?.name).filter(Boolean).join(' · ')}</p></div></section>
            <div className="garden-next-unlocks"><h3>Seed unlock path</h3><div>{SEED_CATALOG.filter(seed => seed.requiredLevel >= gardenLevel).slice(0,6).map(seed => <article key={seed.id} className={seed.requiredLevel <= gardenLevel ? 'is-unlocked' : ''}><SeedArtwork seed={seed} variant="thumbnail"/><span><b>{seed.name}</b><small>{seed.requiredLevel <= gardenLevel ? 'Unlocked' : `Level ${seed.requiredLevel}`}</small></span></article>)}</div></div>
            <div className="garden-achievement-grid"><h3>Achievement badges</h3><div>{GARDEN_ACHIEVEMENTS.map(item => { const unlocked = gameRef.current.unlockedAchievementIds.includes(item.id); return <article key={item.id} className={unlocked ? 'is-unlocked' : 'is-locked'}><span>{unlocked ? item.icon : '🔒'}</span><div><b>{item.title}</b><small>{item.detail}</small></div>{unlocked && <Check size={15}/>}</article>; })}</div></div>
            <button type="button" className="garden-open-album" onClick={() => { setProgressionOpen(false); onNavigate?.('collection'); }}><BookOpen size={16}/> Open collection album</button>
          </motion.section>
        </motion.div>}
      </AnimatePresence>

    <AnimatePresence>
        {seedPickerPlot && <motion.div className="garden-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSeedPickerPlot(null)}>
          <motion.section ref={seedPickerDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="seed-picker-title" className="garden-modal garden-seed-picker garden-game-picker" initial={{ y: 28, scale: .98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 18, scale: .98 }} onClick={event => event.stopPropagation()}>
            <header><div><p className="lumora-kicker">Plant in plot {String(seedPickerPlot).padStart(2, '0')}</p><h2 id="seed-picker-title">Choose a species</h2><p>Select an available species and it will be planted in this patch immediately. Purchased seeds are used before wild seeds.</p></div><button type="button" onClick={() => setSeedPickerPlot(null)} aria-label="Close"><X size={19}/></button></header>
            <div className="garden-picker-balance"><span><Star size={16}/> Garden level <b>{gardenLevel}</b></span><span><Sprout size={16}/> Wild seeds <b>{seeds}</b></span><span><Coins size={16}/> Petals <b>{coins}</b></span></div>
            <div className="garden-picker-categories" aria-label="Plant categories">{PLANT_CATEGORIES.map(category => <button type="button" className={seedCategory === category ? 'is-active' : ''} key={category} onClick={() => setSeedCategory(category)}>{category}</button>)}</div>
            <div className="garden-seed-picker-grid">
              {visiblePickerSeeds.map(seed => {
                const specific = Math.max(0, Number(seedInventory[seed.id] || 0));
                const unlocked = isSeedUnlocked(seed, gardenLevel);
                const available = specific + seeds;
                const isTutorialSeedOption = coreTutorialActive
                  && tutorialState.step === 'choose-seed'
                  && seed.id === firstAvailablePickerSeedId;
                return <button
                  type="button"
                  className={isTutorialSeedOption ? 'is-tutorial-target' : ''}
                  data-rarity={String(seed.rarity || 'common').toLowerCase()}
                  data-tutorial-target={isTutorialSeedOption ? 'seed-option' : undefined}
                  disabled={!unlocked || available <= 0}
                  onClick={() => plantSeed(seedPickerPlot, seed)}
                  aria-label={!unlocked ? `${seed.name} unlocks at garden level ${seed.requiredLevel}` : available <= 0 ? `${seed.name} is unavailable` : `Plant ${seed.name} in plot ${seedPickerPlot}`}
                  key={seed.id}
                >
                  <div className="garden-picker-art"><SeedArtwork seed={seed} variant="picker"/></div>
                  <div className="garden-picker-copy"><span>{seed.category} · {seed.rarity}{getSeasonMeta().ids.includes(seed.id) ? ` · ${getSeasonMeta().icon} Seasonal` : ''}</span><h3>{seed.name}</h3><p>{seed.description}</p><small>{!unlocked ? `Unlocks at garden level ${seed.requiredLevel}` : specific > 0 ? `${specific} purchased seed${specific === 1 ? '' : 's'}` : seeds > 0 ? 'Uses one wild seed' : 'No seed available'}</small></div>
                  {!unlocked ? <Lock size={18}/> : <span className="garden-picker-plant-action">Plant <ArrowRight size={16}/></span>}
                </button>;
              })}
            </div>
          </motion.section>
        </motion.div>}
      </AnimatePresence>
  
      <AnimatePresence>
        {detailPlant && <motion.div className="garden-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDetailPlotId(null)}>
          <motion.section ref={detailDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="garden-detail-title" className="garden-modal garden-detail-modal" initial={{ y: 24, scale: .98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 18, scale: .98 }} onClick={event => event.stopPropagation()}>
            <header><div><p className="lumora-kicker">Plot {String(detailPlot.id).padStart(2, '0')} · {detailPlant.category}</p><h2 id="garden-detail-title">{detailPlant.name}</h2><p>{detailPlant.description}</p></div><button type="button" onClick={() => setDetailPlotId(null)} aria-label="Close"><X size={19}/></button></header>
            <div className="garden-detail-showcase">
              <motion.div
                className="garden-detail-artwork"
                initial={{ opacity: 0, scale: .9, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 20 }}
              >
                <SeedArtwork seed={detailPlant} variant="catalog" className="garden-detail-seed-artwork"/>
              </motion.div>
              <span className={`garden-stage-chip is-${getPlantStage(detailPlant).tone}`}>{getPlantStage(detailPlant).label}</span>
            </div>
            <div className="garden-detail-progress"><div><span>Growth</span><b>{detailPlant.growth}%</b></div><div className="garden-growth-track"><span style={{ width: `${detailPlant.growth}%` }}/></div></div>
            <dl className="garden-detail-grid">
              <div><dt>Plant XP</dt><dd>{detailPlant.plantXp || 0} XP</dd></div>
              <div><dt>Harvest type</dt><dd>{detailPlant.perennial ? 'Regrows after collection' : 'One harvest cycle'}</dd></div>
              <div><dt>Waterings</dt><dd>{getWaterCount(detailPlant)} / {getMaxWaterings(detailPlant)}</dd></div>
              <div><dt>Items ready</dt><dd>{getHarvestRemaining(detailPlant)} / {detailPlant.yield}</dd></div>
            </dl>
            <div className="garden-detail-actions">
              <button type="button" onClick={() => water(detailPlot.id)} disabled={Boolean(getWaterDisabledReason(detailPlant))}><Droplets size={16}/> Water plant</button>
              <button type="button" className="is-harvest" onClick={() => setDetailPlotId(null)} disabled={!getHarvestRemaining(detailPlant)}><MousePointerClick size={16}/> Collect in garden</button>
            </div>
            <p className="garden-detail-note"><Info size={14}/>{getWaterDisabledReason(detailPlant) || `${getHarvestRemaining(detailPlant)} clickable item${getHarvestRemaining(detailPlant) === 1 ? '' : 's'} are ready in the garden.`}</p>
          </motion.section>
        </motion.div>}
      </AnimatePresence>
      </GardenPortal>
  </>;
}


function Heatmap({ days }) {
  return <div className="grid grid-cols-7 gap-2">{days.map(day => <div key={day.key} title={`${day.shortDate}: ${day.total} recorded action${day.total === 1 ? '' : 's'}`} className={`aspect-square rounded-md ${day.total>=4?'bg-emerald-700':day.total===3?'bg-emerald-500':day.total===2?'bg-emerald-300':day.total===1?'bg-emerald-100':'bg-black/5'}`}/>)}</div>;
}

export function EnhancedProgressPage({ habits, activities, fitnessData, plots, inventory, coins, seeds, waterDrops }) {
  const progress = useMemo(() => calculateProgressData({ habits, activities, fitnessData, plots, inventory }), [habits, activities, fitnessData, plots, inventory]);
  const fruitCount = Object.values(inventory).reduce((sum, quantity) => sum + Math.max(0, Number(quantity || 0)), 0);

  return <>
    <EnhancedTopBar title="Growth Journal" subtitle="Real progress calculated from your saved habits, mission history, verified workouts, garden, and harvests." coins={coins} seeds={seeds} waterDrops={waterDrops}/>
    <main className="lumora-page-grid mx-auto max-w-[1500px] space-y-6 p-5 md:p-10">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[
        [Flame,'Best streak',`${progress.bestStreak} days`,'Longest current ritual streak'],
        [TimerReset,'Focused today',`${progress.activeMinutesToday} min`,'Completed timed and verified missions'],
        [Footprints,'Steps today',progress.stepsToday.toLocaleString(),'Today’s dated fitness records'],
        [Trophy,'Lifetime actions',progress.lifetimeActions,'Saved mission and habit completions']
      ].map(([Icon,label,value,sub])=><Card key={label} className="p-5"><div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-100 text-emerald-700"><Icon size={20}/></span><TrendingUp size={18} className="text-emerald-500"/></div><div className="mt-5 text-3xl font-black">{value}</div><p className="mt-1 font-semibold">{label}</p><p className="mt-1 text-xs text-black/40">{sub}</p></Card>)}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_.8fr]">
        <Card className="p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-black uppercase tracking-widest text-emerald-700">Last 7 days</p><h2 className="mt-1 text-2xl font-black">Weekly consistency</h2><p className="mt-2 text-sm text-black/45">Each bar uses your actual dated actions against a five-action daily rhythm.</p></div><span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">{progress.averageConsistency}% average · {progress.activeDays}/7 active days</span></div>
          <div className="mt-8 flex h-72 items-end gap-2 sm:gap-3">{progress.weekly.map((day,index)=><div key={day.key} className="flex min-w-0 flex-1 flex-col items-center gap-2"><span className="text-xs font-black text-emerald-800">{day.count}</span><div className="relative flex h-52 w-full items-end overflow-hidden rounded-2xl bg-black/5"><motion.div initial={{height:0}} animate={{height:day.count ? `${Math.max(8,day.percent)}%` : '4px'}} transition={{delay:index*.05}} className={`w-full rounded-2xl ${day.count ? 'bg-gradient-to-t from-emerald-700 to-emerald-300' : 'bg-black/10'}`}/></div><span className="text-xs font-bold text-black/55">{day.day}</span><span className="hidden text-[10px] text-black/35 sm:block">{day.shortDate}</span></div>)}</div>
        </Card>
        <Card className="p-6"><p className="text-xs font-black uppercase tracking-widest text-emerald-700">35-day map</p><h2 className="mt-1 text-2xl font-black">Consistency heatmap</h2><p className="mt-2 text-sm text-black/45">Darker squares mean more actions saved on that date.</p><div className="mt-7"><Heatmap days={progress.heatmap}/></div><div className="mt-6 flex items-center gap-2 text-xs text-black/45"><span>Less</span>{['bg-black/5','bg-emerald-100','bg-emerald-300','bg-emerald-500','bg-emerald-700'].map(color=><span key={color} className={`h-4 w-4 rounded ${color}`}/>)}<span>More</span></div></Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2"><div className="flex items-center justify-between"><div><p className="text-xs font-black uppercase tracking-widest text-emerald-700">Habit performance</p><h2 className="mt-1 text-2xl font-black">Ritual growth</h2></div><Target className="text-emerald-700"/></div><div className="mt-7 space-y-5">{habits.map(habit=>{const completions=habit.completionHistory?.length||0;const bar=Math.min(100,Math.max(Math.round((habit.streak/30)*100),Math.round((completions/30)*100)));return <div key={habit.id}><div className="mb-2 flex items-end justify-between gap-3"><div><b>{habit.title}</b><p className="text-xs text-black/40">{completions} lifetime completion{completions===1?'':'s'}</p></div><span className="shrink-0 text-sm font-black">🔥 {habit.streak} days</span></div><div className="h-3 overflow-hidden rounded-full bg-black/5"><motion.div initial={{width:0}} animate={{width:`${bar}%`}} className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300"/></div></div>})}</div></Card>
        <div className="space-y-5">
          <Card className="p-6"><Award className="text-amber-500"/><h3 className="mt-4 text-xl font-black">Garden milestones</h3><div className="mt-5 space-y-3">{[
            [progress.plantedPlots>=4,`Plant 4 garden plots (${progress.plantedPlots}/4)`],
            [fruitCount>=10,`Harvest 10 items (${Math.min(fruitCount,10)}/10)`],
            [progress.bestStreak>=14,`Reach a 14-day streak (${Math.min(progress.bestStreak,14)}/14)`],
            [progress.verifiedWorkouts.length>=1,`Complete a verified GPS workout (${progress.verifiedWorkouts.length})`]
          ].map(([done,label])=><div key={label} className="flex items-center gap-3"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${done?'bg-emerald-600 text-white':'bg-black/5 text-black/30'}`}>{done?<Check size={15}/>:<Lock size={14}/>}</span><span className={`text-sm font-semibold ${done?'':'text-black/45'}`}>{label}</span></div>)}</div></Card>
          <Card className="p-6"><Sparkles className="text-emerald-600"/><h3 className="mt-4 text-xl font-black">Weekly insight</h3><p className="mt-2 text-sm leading-6 text-black/55">{progress.insight}</p></Card>
        </div>
      </div>
      <p className="text-center text-xs text-black/35">Older activity totals without saved dates remain included in Lifetime actions, while charts use only real dated history.</p>
    </main>
  </>;
}

const PROFILE_PROVIDERS = [
  { id: 'strava', name: 'Strava', icon: '🟠', note: 'Runs, rides and walks' },
  { id: 'fitbit', name: 'Fitbit', icon: '⌚', note: 'Steps and activity summaries' },
  { id: 'health-connect', name: 'Health Connect', icon: '❤️', note: 'Android activity bridge' },
  { id: 'apple-health', name: 'Apple Health', icon: '🍎', note: 'iPhone and Apple Watch bridge' },
];

const DEFAULT_PROFILE = {
  name: 'Garden Keeper',
  bio: 'Growing one day at a time',
  goal: 'Build a balanced daily routine',
  avatarDataUrl: '',
};

function ProfileAvatar({ profile, size = 'large', className = '' }) {
  const dimensions = size === 'small' ? 'h-11 w-11 rounded-2xl' : 'h-32 w-32 rounded-[32px]';
  return <div className={`grid shrink-0 place-items-center overflow-hidden bg-emerald-100 font-black text-emerald-800 ${dimensions} ${className}`}>
    {profile.avatarDataUrl
      ? <img src={profile.avatarDataUrl} alt={`${profile.name} profile`} className="h-full w-full object-cover"/>
      : <span className={size === 'small' ? 'text-lg' : 'text-5xl'}>{profile.name?.trim()?.charAt(0)?.toUpperCase() || 'G'}</span>}
  </div>;
}

export function EnhancedProfilePage({
  coins, seeds, waterDrops, habits, activities, fitnessData, plots, inventory,
  session, onLogout, prefs, setPrefs, fitnessConnections, setFitnessConnections, profile, setProfile,
}) {
  const [draft,setDraft] = useState(profile);
  const [editing,setEditing] = useState(false);
  const [permissionsOpen,setPermissionsOpen] = useState(false);
  const [deleteOpen,setDeleteOpen] = useState(false);
  const [deletePhrase,setDeletePhrase] = useState('');
  const [notice,setNotice] = useState(null);
  const [processingImage,setProcessingImage] = useState(false);
  const avatarInputRef = useRef(null);
  const progress = useMemo(() => calculateProgressData({ habits, activities, fitnessData, plots, inventory }), [habits, activities, fitnessData, plots, inventory]);
  const joinedTimestamp = Number(session?.accountCreatedAt || session?.signedInAt || Date.now());
  const joinedLabel = new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'}).format(new Date(joinedTimestamp));
  const connectedCount = Object.values(fitnessConnections || {}).filter(Boolean).length;
  const notificationStatus = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;

  const showNotice = (type, message) => {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(current => current?.message === message ? null : current), 4500);
  };

  const openEditor = () => {
    setDraft(profile);
    setEditing(true);
  };

  const saveProfile = () => {
    const next = {
      ...DEFAULT_PROFILE,
      ...draft,
      name: String(draft.name || '').trim() || DEFAULT_PROFILE.name,
      bio: String(draft.bio || '').trim() || DEFAULT_PROFILE.bio,
      goal: String(draft.goal || '').trim() || DEFAULT_PROFILE.goal,
    };
    setProfile(next);
    setEditing(false);
    showNotice('success','Profile changes saved.');
    if (prefs.sound) playFlorivowSound('success');
  };

  const handleAvatarFile = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setProcessingImage(true);
    try {
      const avatarDataUrl = await resizeProfileImage(file);
      setDraft(current => ({ ...current, avatarDataUrl }));
    } catch (error) {
      showNotice('error',error instanceof Error ? error.message : 'The image could not be processed.');
    } finally {
      setProcessingImage(false);
    }
  };

  const togglePreference = async key => {
    if (key === 'reminders' && !prefs.reminders) {
      if (typeof Notification === 'undefined') {
        showNotice('error','This browser does not support notifications.');
        return;
      }
      let permission = Notification.permission;
      if (permission === 'default') permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        showNotice('error','Notification permission was not granted, so reminders remain off.');
        return;
      }
    }

    const nextValue = !prefs[key];
    setPrefs(current => ({ ...current, [key]: nextValue }));
    if (key === 'sound' && nextValue) playFlorivowSound('success');
  };

  const exportData = () => {
    try {
      downloadFlorivowExport(session);
      showNotice('success','Your safe JSON backup was downloaded. Passwords and session tokens were excluded.');
      if (prefs.sound) playFlorivowSound('success');
    } catch {
      showNotice('error','The backup could not be created in this browser.');
    }
  };

  const disconnectProvider = id => {
    setFitnessConnections(current => ({ ...current, [id]: false }));
  };

  const disconnectAll = () => {
    setFitnessConnections({});
    showNotice('success','All fitness sources were disconnected. Existing history was kept.');
  };

  const deleteAllData = () => {
    if (deletePhrase !== 'DELETE') return;
    clearFlorivowStorage(session);
    window.location.reload();
  };

  return <>
    <EnhancedTopBar title="Gardener Profile" subtitle="Manage your identity, reminders, accessibility, connected fitness sources, backups, and privacy." coins={coins} seeds={seeds} waterDrops={waterDrops} action={<div className="flex flex-wrap gap-2"><button type="button" onClick={openEditor} className="inline-flex items-center gap-2 rounded-2xl bg-[#183C2C] px-4 py-3 text-sm font-black text-white"><Pencil size={16}/> Edit profile</button><button type="button" onClick={onLogout} className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 bg-white px-4 py-3 text-sm font-black text-rose-700 transition hover:bg-rose-50"><LogOut size={16}/> Log out</button></div>}/>
    <main className="mx-auto max-w-[1300px] space-y-6 p-5 md:p-10">
      {notice && <div role="status" className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${notice.type==='error'?'border-rose-200 bg-rose-50 text-rose-800':'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{notice.message}</div>}

      <Card className="overflow-hidden"><div className="h-36 bg-gradient-to-r from-emerald-800 via-emerald-600 to-amber-300"/><div className="relative px-6 pb-7 md:px-9"><div className="-mt-16 flex flex-col gap-5 md:flex-row md:items-end md:justify-between"><div className="flex flex-col gap-4 md:flex-row md:items-end"><ProfileAvatar profile={profile} className="border-8 border-[#FDFBF7] shadow-lg"/><div className="pb-2"><h2 className="text-3xl font-black">{profile.name}</h2><p className="text-black/50">{profile.bio}</p><div className="mt-3 flex flex-wrap gap-2"><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">Level {progress.level}</span><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">{progress.lifetimeActions} actions</span><span className="rounded-full bg-black/5 px-3 py-1 text-xs font-black">Joined {joinedLabel}</span><span className="rounded-full bg-black/5 px-3 py-1 text-xs font-black">{prefs.private?'Private profile':'Profile sharing allowed'}</span></div></div></div><div className="pb-2 text-left md:text-right"><p className="text-xs font-black uppercase tracking-widest text-black/35">Primary goal</p><b className="mt-1 block max-w-sm">{profile.goal}</b></div></div></div></Card>

      <div className="grid gap-5 lg:grid-cols-3"><div className="space-y-5 lg:col-span-2">
        <Card className="p-6"><div className="flex items-center gap-3"><Settings2 className="text-emerald-700"/><div><h3 className="text-xl font-black">Working preferences</h3><p className="text-sm text-black/45">These settings now change the app immediately.</p></div></div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={()=>togglePreference('reminders')} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><BellRing size={18}/></span><span className="min-w-0 flex-1"><b className="block text-sm">Gentle reminder</b><small className="text-black/40">A contextual browser check-in at your chosen time</small></span><span className={`relative h-6 w-11 rounded-full transition ${prefs.reminders?'bg-emerald-600':'bg-black/15'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${prefs.reminders?'left-6':'left-1'}`}/></span></button>
            <label className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700"><Clock3 size={18}/></span><span className="min-w-0 flex-1"><b className="block text-sm">Reminder time</b><small className="text-black/40">Permission: {notificationStatus}</small></span><input aria-label="Daily reminder time" type="time" value={prefs.reminderTime} disabled={!prefs.reminders} onChange={event=>setPrefs(current=>({...current,reminderTime:event.target.value}))} className="rounded-xl border border-black/10 bg-[#F7F3EA] px-2 py-2 text-sm font-bold disabled:opacity-40"/></label>
            <button type="button" onClick={()=>togglePreference('dailyBrief')} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700"><SunMedium size={18}/></span><span className="min-w-0 flex-1"><b className="block text-sm">Daily return card</b><small className="text-black/40">A calm plan when you open Florivow for the day</small></span><span className={`relative h-6 w-11 rounded-full transition ${prefs.dailyBrief?'bg-emerald-600':'bg-black/15'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${prefs.dailyBrief?'left-6':'left-1'}`}/></span></button>
            <button type="button" onClick={()=>togglePreference('eveningReflection')} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><MoonStar size={18}/></span><span className="min-w-0 flex-1"><b className="block text-sm">Evening reflection</b><small className="text-black/40">One optional note after you make progress</small></span><span className={`relative h-6 w-11 rounded-full transition ${prefs.eveningReflection?'bg-emerald-600':'bg-black/15'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${prefs.eveningReflection?'left-6':'left-1'}`}/></span></button>
            <button type="button" onClick={()=>togglePreference('sound')} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Volume2 size={18}/></span><span className="min-w-0 flex-1"><b className="block text-sm">Sound effects</b><small className="text-black/40">Gentle feedback on app buttons</small></span><span className={`relative h-6 w-11 rounded-full transition ${prefs.sound?'bg-emerald-600':'bg-black/15'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${prefs.sound?'left-6':'left-1'}`}/></span></button>
            <button type="button" onClick={()=>togglePreference('reducedMotion')} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><TimerReset size={18}/></span><span className="min-w-0 flex-1"><b className="block text-sm">Reduced motion</b><small className="text-black/40">Disables decorative movement and smooth scrolling</small></span><span className={`relative h-6 w-11 rounded-full transition ${prefs.reducedMotion?'bg-emerald-600':'bg-black/15'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${prefs.reducedMotion?'left-6':'left-1'}`}/></span></button>
            <button type="button" onClick={()=>togglePreference('private')} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4 text-left sm:col-span-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Lock size={18}/></span><span className="min-w-0 flex-1"><b className="block text-sm">Private profile</b><small className="text-black/40">Prevents profile details from being included in future sharing views</small></span><span className={`relative h-6 w-11 rounded-full transition ${prefs.private?'bg-emerald-600':'bg-black/15'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${prefs.private?'left-6':'left-1'}`}/></span></button>
          </div>
          <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-xs leading-5 text-amber-900"><b>Reminder note:</b> browser reminders are reliable while Florivow is open. Closed-app reminders require push delivery, so Florivow does not promise them yet.</div>
        </Card>

        <Card className="p-6"><div className="flex items-center gap-3"><ShieldCheck className="text-emerald-700"/><div><h3 className="text-xl font-black">Connected data & privacy</h3><p className="text-sm text-black/45">Every action below now performs a real operation.</p></div></div><div className="mt-6 divide-y divide-black/10 overflow-hidden rounded-2xl border border-black/10">
          <button type="button" onClick={()=>setPermissionsOpen(true)} className="flex w-full items-center justify-between bg-white p-4 text-left transition hover:bg-emerald-50"><span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Unplug size={18}/></span><span><b className="block text-sm">Fitness permissions</b><small className="text-black/40">{connectedCount} source{connectedCount===1?'':'s'} connected</small></span></span><ChevronRight size={18} className="text-black/30"/></button>
          <button type="button" onClick={exportData} className="flex w-full items-center justify-between bg-white p-4 text-left transition hover:bg-emerald-50"><span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-700"><Download size={18}/></span><span><b className="block text-sm">Export my data</b><small className="text-black/40">Download a safe JSON backup without passwords</small></span></span><ChevronRight size={18} className="text-black/30"/></button>
          <button type="button" onClick={()=>{setDeletePhrase('');setDeleteOpen(true)}} className="flex w-full items-center justify-between bg-white p-4 text-left text-rose-700 transition hover:bg-rose-50"><span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-700"><Trash2 size={18}/></span><span><b className="block text-sm">Delete local data</b><small className="text-rose-500">Remove account, progress, garden, and sessions from this device</small></span></span><ChevronRight size={18} className="text-rose-300"/></button>
        </div></Card>
      </div>

      <div className="space-y-5">
        <Card className="p-6"><div className="flex items-center gap-3"><ProfileAvatar profile={profile} size="small"/><div className="min-w-0"><p className="text-xs font-black uppercase tracking-widest text-black/35">Signed-in account</p><b className="block truncate">{profile.name || session?.name}</b></div></div><p className="mt-4 truncate text-sm text-black/50">{session?.demo ? 'Demo garden session' : session?.email}</p><p className="mt-2 text-xs font-semibold text-emerald-700">{session?.demo ? 'Ends with this browser session' : session?.remember ? 'Remembered on this device' : 'Temporary browser session'}</p><button type="button" onClick={onLogout} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-3 text-sm font-black text-rose-700"><LogOut size={16}/> Log out securely</button></Card>
        <Card className="p-6"><DatabaseBackup className="text-sky-600"/><h3 className="mt-4 text-xl font-black">Local backup</h3><p className="mt-2 text-sm leading-6 text-black/45">Cloud sync needs a backend and is not falsely represented here. Use Export my data to create a portable backup.</p><button type="button" onClick={exportData} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-50 py-3 text-sm font-black text-sky-800"><Download size={16}/> Download backup</button></Card>
        <Card className="p-6 text-center"><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-amber-100 text-4xl">🏆</div><h3 className="mt-4 text-xl font-black">Gardener level {progress.level}</h3><p className="mt-2 text-sm text-black/45">{progress.xp.toLocaleString()} total XP from actions, verified movement, and harvests.</p><div className="mt-5 h-2 overflow-hidden rounded-full bg-black/5"><motion.div initial={{width:0}} animate={{width:`${progress.xpIntoLevel}%`}} className="h-full rounded-full bg-amber-400"/></div><div className="mt-2 flex justify-between text-xs font-bold"><span>{progress.xpIntoLevel}/100 XP</span><span>{progress.xpToNext} XP to level {progress.level+1}</span></div></Card>
        <Card className="p-6"><Medal className="text-amber-500"/><h3 className="mt-4 text-xl font-black">Earned badges</h3>{progress.earnedBadges.length?<div className="mt-5 space-y-3">{progress.earnedBadges.slice(-4).reverse().map(badge=><div key={badge.id} className="flex items-center gap-3 rounded-2xl bg-black/[.03] p-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-100 text-2xl">{badge.emoji}</span><span><b className="block text-sm">{badge.title}</b><small className="text-black/40">{badge.description}</small></span></div>)}</div>:<div className="mt-5 rounded-2xl border border-dashed border-black/10 p-5 text-center"><div className="text-3xl">🌱</div><p className="mt-2 text-sm font-bold">Complete your first action to earn a badge.</p></div>}<p className="mt-4 text-xs text-black/35">{progress.earnedBadges.length}/{progress.badges.length} badges unlocked</p></Card>
      </div></div>
    </main>

    <AnimatePresence>
      {editing&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/55 p-4" onClick={()=>setEditing(false)}><motion.form initial={{y:30,scale:.97}} animate={{y:0,scale:1}} exit={{y:20,scale:.97}} onClick={event=>event.stopPropagation()} onSubmit={event=>{event.preventDefault();saveProfile()}} className="my-6 w-full max-w-lg rounded-[32px] bg-[#FDFBF7] p-6"><div className="flex items-center justify-between"><h2 className="text-2xl font-black">Edit gardener profile</h2><button type="button" aria-label="Close profile editor" onClick={()=>setEditing(false)} className="grid h-10 w-10 place-items-center rounded-full bg-black/5"><X size={18}/></button></div><div className="mt-6 flex items-center gap-4"><ProfileAvatar profile={draft}/><div><button type="button" onClick={()=>avatarInputRef.current?.click()} disabled={processingImage} className="inline-flex items-center gap-2 rounded-2xl bg-emerald-100 px-4 py-3 text-sm font-black text-emerald-800 disabled:opacity-50"><ImagePlus size={17}/>{processingImage?'Processing…':'Upload photo'}</button>{draft.avatarDataUrl&&<button type="button" onClick={()=>setDraft(current=>({...current,avatarDataUrl:''}))} className="mt-2 block text-xs font-bold text-rose-600">Remove photo</button>}<input ref={avatarInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarFile} className="hidden"/><p className="mt-2 text-xs text-black/40">PNG, JPG or WebP up to 5 MB. Saved as a compressed local image.</p></div></div><div className="mt-6 space-y-4"><label className="block"><span className="text-xs font-black uppercase tracking-widest text-black/40">Display name</span><input required maxLength="50" value={draft.name} onChange={event=>setDraft({...draft,name:event.target.value})} className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3"/></label><label className="block"><span className="text-xs font-black uppercase tracking-widest text-black/40">Bio</span><input maxLength="100" value={draft.bio} onChange={event=>setDraft({...draft,bio:event.target.value})} className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3"/></label><label className="block"><span className="text-xs font-black uppercase tracking-widest text-black/40">Main goal</span><textarea maxLength="240" value={draft.goal} onChange={event=>setDraft({...draft,goal:event.target.value})} className="mt-2 min-h-24 w-full rounded-2xl border border-black/10 bg-white px-4 py-3"/></label></div><div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={()=>setEditing(false)} className="rounded-2xl border border-black/10 bg-white py-3 font-black">Cancel</button><button type="submit" className="rounded-2xl bg-[#183C2C] py-3 font-black text-white">Save profile</button></div></motion.form></motion.div>}

      {permissionsOpen&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[95] grid place-items-center bg-black/55 p-4" onClick={()=>setPermissionsOpen(false)}><motion.div initial={{y:25,scale:.98}} animate={{y:0,scale:1}} exit={{y:15,scale:.98}} onClick={event=>event.stopPropagation()} className="w-full max-w-xl rounded-[32px] bg-[#FDFBF7] p-6"><div className="flex items-start justify-between"><div><p className="text-xs font-black uppercase tracking-widest text-emerald-700">Fitness permissions</p><h2 className="mt-1 text-2xl font-black">Connected activity sources</h2><p className="mt-2 text-sm text-black/45">Disconnecting a source stops future preview syncs. Existing activity history is preserved.</p></div><button type="button" aria-label="Close fitness permissions" onClick={()=>setPermissionsOpen(false)} className="grid h-10 w-10 place-items-center rounded-full bg-black/5"><X size={18}/></button></div><div className="mt-6 space-y-3">{PROFILE_PROVIDERS.map(provider=>{const connected=Boolean(fitnessConnections?.[provider.id]);return <div key={provider.id} className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4"><span className="text-2xl">{provider.icon}</span><span className="min-w-0 flex-1"><b className="block">{provider.name}</b><small className="text-black/40">{provider.note}</small></span>{connected?<button type="button" onClick={()=>disconnectProvider(provider.id)} className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-black text-rose-700">Disconnect</button>:<span className="rounded-full bg-black/5 px-3 py-1 text-[10px] font-black uppercase text-black/40">Not connected</span>}</div>})}</div><button type="button" onClick={disconnectAll} disabled={!connectedCount} className="mt-5 w-full rounded-2xl border border-rose-200 bg-rose-50 py-3 text-sm font-black text-rose-700 disabled:opacity-40">Disconnect all sources</button></motion.div></motion.div>}

      {deleteOpen&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4" onClick={()=>setDeleteOpen(false)}><motion.div initial={{y:25,scale:.98}} animate={{y:0,scale:1}} exit={{y:15,scale:.98}} onClick={event=>event.stopPropagation()} className="w-full max-w-lg rounded-[32px] bg-[#FDFBF7] p-6"><div className="flex items-start justify-between"><div><p className="text-xs font-black uppercase tracking-widest text-rose-600">Permanent local deletion</p><h2 className="mt-1 text-2xl font-black">Delete this Florivow account and garden?</h2></div><button type="button" aria-label="Close delete confirmation" onClick={()=>setDeleteOpen(false)} className="grid h-10 w-10 place-items-center rounded-full bg-black/5"><X size={18}/></button></div><div className="mt-5 rounded-2xl bg-rose-50 p-4 text-sm leading-6 text-rose-900">This removes the local account, session, habits, timers, plants, harvests, profile photo, preferences, fitness data, and rewards from this browser. This cannot be undone unless you exported a backup first.</div><label className="mt-5 block text-sm font-bold">Type <span className="text-rose-700">DELETE</span> to confirm<input autoComplete="off" value={deletePhrase} onChange={event=>setDeletePhrase(event.target.value)} className="mt-2 w-full rounded-2xl border border-rose-200 bg-white px-4 py-3"/></label><div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={()=>setDeleteOpen(false)} className="rounded-2xl border border-black/10 bg-white py-3 font-black">Cancel</button><button type="button" onClick={deleteAllData} disabled={deletePhrase!=='DELETE'} className="rounded-2xl bg-rose-700 py-3 font-black text-white disabled:cursor-not-allowed disabled:opacity-35">Delete everything</button></div></motion.div></motion.div>}
    </AnimatePresence>
  </>;
}
