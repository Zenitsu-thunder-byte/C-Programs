import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PRODUCE_DETAILS, getProduceDetails } from '../src/produceDetails.js';

test('every catalog plant has a complete produce details record', async () => {
  const source = await readFile(new URL('../src/data.js', import.meta.url), 'utf8');
  const ids = [...source.matchAll(/\{id:'([^']+)',name:/g)].map(match => match[1]);

  assert.equal(ids.length, 22);
  for (const id of ids) {
    const details = PRODUCE_DETAILS[id];
    assert.ok(details, `missing details for ${id}`);
    assert.ok(details.kind.length > 2);
    assert.ok(details.flavour.length > 2);
    assert.ok(details.season.length > 2);
    assert.ok(Array.isArray(details.uses) && details.uses.length >= 3);
    assert.ok(Array.isArray(details.highlights) && details.highlights.length >= 3);
    assert.ok(details.storage.length > 8);
    assert.ok(details.note.length > 8);
  }
});

test('unknown crops receive a safe fallback record', () => {
  const details = getProduceDetails({ id: 'unknown-crop' });
  assert.equal(details.kind, 'Garden produce');
  assert.ok(details.uses.includes('Collection'));
});

test('harvest UI exposes details controls and an accessible dialog', async () => {
  const source = await readFile(new URL('../src/components/GardenCommercePages.jsx', import.meta.url), 'utf8');
  assert.match(source, /harvest-details-button/);
  assert.match(source, /harvest-produce-modal/);
  assert.match(source, /aria-labelledby="harvest-produce-title"/);
  assert.match(source, /getProduceDetails\(seed\)/);
  assert.match(source, /Select any icon to read its details/);
});
