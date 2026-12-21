import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('harvest page can sell crops without erasing permanent discoveries', async () => {
  const page = await read('src/components/GardenCommercePages.jsx');
  assert.match(page, /createProduceSale/);
  assert.match(page, /createBasketSale/);
  assert.match(page, /setInventory\(nextInventory\)/);
  assert.match(page, /setCoins\(coinBalanceRef\.current\)/);
  assert.match(page, /setHarvestSales/);
  assert.match(page, /setHarvestDiscoveries\(liveDiscoveries\)/);
  assert.match(page, /Selling removes current stock only/);
});

test('market state is account-scoped and reset with onboarding data', async () => {
  const storage = await read('src/storageScope.js');
  const sessionData = await read('src/components/dashboard/sessionData.js');
  const app = await read('src/AuthenticatedApp.jsx');
  assert.match(storage, /harvestSales: 'harvest-sales-v1'/);
  assert.match(storage, /harvestDiscoveries: 'harvest-discoveries-v1'/);
  assert.match(sessionData, /\[DATA_KEYS\.harvestSales\]: \[\]/);
  assert.match(sessionData, /\[DATA_KEYS\.harvestDiscoveries\]: \[\]/);
  assert.match(app, /setHarvestSales\(\[\]\)/);
  assert.match(app, /setHarvestDiscoveries\(\[\]\)/);
  assert.match(app, /<HarvestPage[^;]+setInventory=\{setInventory\}[^;]+setCoins=\{setCoins\}/s);
});

test('harvest market has responsive controls, receipts, and confirmation UI', async () => {
  const page = await read('src/components/GardenCommercePages.jsx');
  const css = await read('src/styles/dashboard-garden-fitness.css');
  assert.match(page, /Meadow Market/);
  assert.match(page, /Sell 1/);
  assert.match(page, /Sell stack/);
  assert.match(page, /Sell entire basket/);
  assert.match(page, /className="harvest-sales-list"/);
  assert.match(page, /className="garden-modal harvest-sale-modal"/);
  assert.match(css, /PHASE 44 — HARVEST MARKET LOOP/);
  assert.match(css, /\.harvest-sell-basket[\s\S]*min-height:\s*46px/);
  assert.match(css, /\.harvest-sale-modal footer button[\s\S]*min-height:\s*44px/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*\.harvest-stock-actions/);
});
