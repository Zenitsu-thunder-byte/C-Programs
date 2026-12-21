/* eslint-disable react-refresh/only-export-components -- route metadata and lazy components intentionally share this module */
import { lazy } from 'react';
import { BarChart3, Home, Sprout, UserRound } from 'lucide-react';

const loadOnboarding = () => import('../Onboarding');
const loadTodayDashboard = () => import('../TodayDashboard');
const loadHabitsPage = () => import('../HabitsPage');
const loadFitnessSync = () => import('../FitnessSync');
const loadRunTracker = () => import('../RunTracker');
const loadEnhancedPages = () => import('../EnhancedPages');
const loadProgressProfilePages = () => import('../ProgressProfilePages');
const loadGardenCommercePages = () => import('../GardenCommercePages');
const loadCollectionPage = () => import('../CollectionPage');

export const Onboarding = lazy(loadOnboarding);
export const TodayDashboard = lazy(loadTodayDashboard);
export const HabitsPage = lazy(loadHabitsPage);
export const FitnessSync = lazy(loadFitnessSync);
export const RunTracker = lazy(loadRunTracker);
export const EnhancedGardenPage = lazy(() => loadEnhancedPages().then(module => ({ default: module.EnhancedGardenPage })));
export const EnhancedProgressPage = lazy(() => loadProgressProfilePages().then(module => ({ default: module.EnhancedProgressPage })));
export const EnhancedProfilePage = lazy(() => loadProgressProfilePages().then(module => ({ default: module.EnhancedProfilePage })));
export const PlantPage = lazy(() => loadGardenCommercePages().then(module => ({ default: module.PlantPage })));
export const HarvestPage = lazy(() => loadGardenCommercePages().then(module => ({ default: module.HarvestPage })));
export const CollectionPage = lazy(loadCollectionPage);

const PAGE_LOADERS = {
  today: loadTodayDashboard,
  garden: loadEnhancedPages,
  habits: loadHabitsPage,
  plant: loadGardenCommercePages,
  harvest: loadGardenCommercePages,
  collection: loadCollectionPage,
  fitness: loadFitnessSync,
  progress: loadProgressProfilePages,
  profile: loadProgressProfilePages,
  'run-tracker': loadRunTracker,
};

export function preloadPage(pageId) {
  PAGE_LOADERS[pageId]?.().catch(() => {});
}

/**
 * Phase 68 keeps only four destinations in the persistent navigation.
 * The supporting workspaces remain real routes so browser history,
 * deep links, and existing user bookmarks continue to work.
 */
export const APP_NAV = [
  { id: 'today', path: '/today', Icon: Home, label: 'Today' },
  { id: 'garden', path: '/garden', Icon: Sprout, label: 'Garden' },
  { id: 'progress', path: '/progress', Icon: BarChart3, label: 'Progress' },
  { id: 'profile', path: '/profile', Icon: UserRound, label: 'Profile' },
];

const ROUTE_DEFINITIONS = [
  ...APP_NAV,
  { id: 'habits', path: '/habits', parent: 'today' },
  { id: 'fitness', path: '/fitness', parent: 'today' },
  { id: 'plant', path: '/plant', parent: 'garden' },
  { id: 'harvest', path: '/harvest', parent: 'garden' },
  { id: 'collection', path: '/collection', parent: 'garden' },
];

export const NAV_GROUPS = [
  { label: 'Your garden', ids: APP_NAV.map(item => item.id) },
];

export const PAGE_PATHS = Object.fromEntries(ROUTE_DEFINITIONS.map(item => [item.id, item.path]));
export const PATH_PAGES = Object.fromEntries(ROUTE_DEFINITIONS.map(item => [item.path, item.id]));
export const PRIMARY_PAGE_BY_ROUTE = Object.fromEntries(ROUTE_DEFINITIONS.map(item => [item.id, item.parent || item.id]));
export const PRIMARY_MOBILE_IDS = APP_NAV.map(item => item.id);
export const RUN_TRACKER_PATH = '/run';
export const AUTHENTICATED_PATHS = new Set([...Object.values(PAGE_PATHS), RUN_TRACKER_PATH]);

export function getPrimaryPage(pageId) {
  if (pageId === 'run-tracker') return 'today';
  return PRIMARY_PAGE_BY_ROUTE[pageId] || 'today';
}
