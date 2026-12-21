import { DEFAULT_DAILY_ACTIVITIES } from '../../dailyActivities';
import { INITIAL_HABITS, getSeedById } from '../../data';
import { DEFAULT_PROFILE_PREFS } from '../../profileSettings';
import { DATA_KEYS, ensureSessionDataInitialized } from '../../storageScope';
import { GARDEN_PLOT_COUNT } from '../../productConfig.js';
import { DEFAULT_GARDEN_GAME_STATE } from '../../gardenGame.js';
import { DEFAULT_DAILY_RETURN_STATE } from '../../dailyReturn.js';

export const starterPlots = Array.from({ length: GARDEN_PLOT_COUNT }, (_, index) => ({ id: index + 1, plant: null }));
export const EMPTY_FITNESS_DATA = {
  steps: 0,
  distanceKm: 0,
  activeMinutes: 0,
  calories: 0,
  restingHeartRate: 0,
  workouts: [],
};

function buildDemoGardenPlots() {
  const now = Date.now();
  const plants = [
    { id: 'strawberry', growth: 100, water: 5, harvestRemaining: 4, plantXp: 45 },
    { id: 'sunflower', growth: 75, water: 3, harvestRemaining: null, plantXp: 27 },
    { id: 'mint', growth: 25, water: 1, harvestRemaining: null, plantXp: 9 },
  ];
  return starterPlots.map((plot, index) => {
    const demo = plants[index];
    if (!demo) return plot;
    const seed = getSeedById(demo.id);
    return {
      ...plot,
      plant: {
        ...seed,
        ...demo,
        harvestCycles: index === 0 ? 1 : 0,
        plantedAt: now - (index + 1) * 86_400_000,
        lastWatered: now - (index + 1) * 3_600_000,
      },
    };
  });
}

export const DEFAULT_PROFILE = {
  name: 'Garden Keeper',
  bio: 'Growing one day at a time',
  goal: 'Build a balanced daily routine',
  avatarDataUrl: '',
};

export function buildSessionDefaults(session) {
  const isDemo = Boolean(session?.demo);
  return {
    [DATA_KEYS.habits]: isDemo ? INITIAL_HABITS : [],
    [DATA_KEYS.plots]: isDemo ? buildDemoGardenPlots() : starterPlots,
    [DATA_KEYS.inventory]: {},
    [DATA_KEYS.harvestHistory]: [],
    [DATA_KEYS.harvestSales]: [],
    [DATA_KEYS.harvestDiscoveries]: [],
    [DATA_KEYS.coins]: isDemo ? 120 : 0,
    [DATA_KEYS.seeds]: isDemo ? 3 : 1,
    [DATA_KEYS.waterDrops]: isDemo ? 3 : 0,
    [DATA_KEYS.seedInventory]: {},
    [DATA_KEYS.activities]: DEFAULT_DAILY_ACTIVITIES,
    [DATA_KEYS.dailyChallengeRewardDate]: null,
    [DATA_KEYS.fitnessConnections]: {},
    [DATA_KEYS.fitnessData]: EMPTY_FITNESS_DATA,
    [DATA_KEYS.profilePrefs]: DEFAULT_PROFILE_PREFS,
    [DATA_KEYS.profile]: { ...DEFAULT_PROFILE, name: session?.name || DEFAULT_PROFILE.name },
    [DATA_KEYS.onboardingCompleted]: isDemo,
    [DATA_KEYS.activeMissionTimer]: null,
    [DATA_KEYS.activeGpsRun]: null,
    [DATA_KEYS.gpsRunRewardDate]: null,
    [DATA_KEYS.gardenGame]: isDemo ? { ...DEFAULT_GARDEN_GAME_STATE, xp: 90, totalWaterings: 5, discoveredSeedIds: ['strawberry', 'sunflower'] } : DEFAULT_GARDEN_GAME_STATE,
    [DATA_KEYS.rewardGuideSeen]: {},
    [DATA_KEYS.dailyReturn]: DEFAULT_DAILY_RETURN_STATE,
  };
}

export function prepareSessionData(session) {
  if (session) ensureSessionDataInitialized(session, buildSessionDefaults(session));
}
