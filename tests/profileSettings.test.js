import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFlorivowExport, inspectFlorivowBackup, restoreFlorivowBackup } from '../src/profileSettings.js';
import { DATA_KEYS, getSessionDataScope, readScopedStorage, writeScopedStorage } from '../src/storageScope.js';
import { installBrowserStorage, uninstallBrowserStorage } from './helpers/browserStorage.js';

const session = {
  accountId: 'account-1',
  name: 'Swaraj',
  email: 'swaraj@example.com',
  signedInAt: 1_900_000_000_000,
  demo: false,
};

function setup(t) {
  installBrowserStorage();
  t.after(uninstallBrowserStorage);
  return getSessionDataScope(session);
}

test('portable exports exclude runtime-only and backup metadata', t => {
  const scope = setup(t);
  writeScopedStorage(scope, DATA_KEYS.habits, [{ id: 'focus' }]);
  writeScopedStorage(scope, DATA_KEYS.gardenGame, { xp: 125, discoveredSeedIds: ['rose'] });
  writeScopedStorage(scope, DATA_KEYS.activeMissionTimer, { activityId: 'focus' });
  writeScopedStorage(scope, DATA_KEYS.activeGpsRun, { startedAt: 123 });
  writeScopedStorage(scope, DATA_KEYS.lastBackupAt, '2026-08-02T06:30:00.000Z');

  const payload = buildFlorivowExport(session);
  assert.deepEqual(payload.data[DATA_KEYS.habits], [{ id: 'focus' }]);
  assert.deepEqual(payload.data[DATA_KEYS.gardenGame], { xp: 125, discoveredSeedIds: ['rose'] });
  assert.equal(payload.data[DATA_KEYS.activeMissionTimer], undefined);
  assert.equal(payload.data[DATA_KEYS.activeGpsRun], undefined);
  assert.equal(payload.data[DATA_KEYS.lastBackupAt], undefined);
});

test('backup inspection keeps restorable data and reports its summary', t => {
  setup(t);
  const payload = {
    product: 'Florivow',
    formatVersion: 2,
    exportedAt: '2026-08-02T06:30:00.000Z',
    account: { name: 'Swaraj', email: 'swaraj@example.com' },
    data: {
      [DATA_KEYS.habits]: [{ id: 'focus' }],
      [DATA_KEYS.activities]: [],
      [DATA_KEYS.plots]: [{ plant: { id: 'sunflower' } }],
      [DATA_KEYS.inventory]: { apple: 2 },
      [DATA_KEYS.coins]: 12,
      [DATA_KEYS.waterDrops]: 3,
      [DATA_KEYS.gardenGame]: { xp: 125, totalCollected: 4 },
    },
  };

  const inspection = inspectFlorivowBackup(payload);
  assert.equal(inspection.sourceName, 'Swaraj');
  assert.equal(inspection.summary.habits, 1);
  assert.equal(inspection.summary.plantedPlots, 1);
  assert.equal(inspection.summary.fruit, 2);
  assert.deepEqual(inspection.data[DATA_KEYS.gardenGame], { xp: 125, totalCollected: 4 });
  assert.equal(inspection.summary.petals, 12);
});


test('restoration replaces stale and runtime-only local state', t => {
  const scope = setup(t);
  writeScopedStorage(scope, DATA_KEYS.habits, [{ id: 'old' }]);
  writeScopedStorage(scope, DATA_KEYS.activeMissionTimer, { activityId: 'old' });
  writeScopedStorage(scope, DATA_KEYS.lastBackupAt, '2026-08-02T06:30:00.000Z');

  restoreFlorivowBackup({
    product: 'Florivow',
    formatVersion: 2,
    exportedAt: '2026-08-02T06:35:00.000Z',
    data: {
      [DATA_KEYS.habits]: [{ id: 'restored' }],
      [DATA_KEYS.plots]: [],
    },
  }, session);

  assert.deepEqual(readScopedStorage(scope, DATA_KEYS.habits, []), [{ id: 'restored' }]);
  assert.equal(readScopedStorage(scope, DATA_KEYS.activeMissionTimer, null), null);
  assert.equal(readScopedStorage(scope, DATA_KEYS.lastBackupAt, null), '2026-08-02T06:30:00.000Z');
});
