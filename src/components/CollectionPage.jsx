import { useMemo, useState } from 'react';
import { BookOpen, Check, LockKeyhole, Search, Sparkles, Trophy, X } from 'lucide-react';
import { SEED_CATALOG } from '../data';
import SeedArtwork from './SeedArtwork';
import { getGardenLevel } from '../gardenGame';

const FILTERS = ['All', 'Discovered', 'Locked', 'Fruit', 'Vegetable', 'Flower', 'Herb', 'Tree', 'Fantasy'];

function normalizeCategory(category = '') {
  if (category.includes('Fruit')) return 'Fruit';
  if (category.includes('Vegetable')) return 'Vegetable';
  if (category.includes('Flower')) return 'Flower';
  if (category.includes('Herb')) return 'Herb';
  if (category.includes('Tree')) return 'Tree';
  if (category.includes('Fantasy')) return 'Fantasy';
  return category;
}

function rarityClass(rarity = 'Common') {
  return `collection-rarity collection-rarity--${rarity.toLowerCase()}`;
}

export default function CollectionPage({ gardenGame, plots = [], inventory = {}, harvestHistory = [], harvestDiscoveries = [], seedInventory = {} }) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const level = getGardenLevel(gardenGame?.xp || 0).level;

  const stats = useMemo(() => {
    const discoveredIds = new Set(gardenGame?.discoveredSeedIds || []);
    const discoveredFruit = new Set(harvestDiscoveries || []);
    Object.entries(inventory || {}).forEach(([fruit, count]) => { if (Number(count) > 0) discoveredFruit.add(fruit); });
    harvestHistory.forEach(entry => { if (entry?.fruit) discoveredFruit.add(entry.fruit); });
    plots.forEach(plot => { if (plot?.plant?.id) discoveredIds.add(plot.plant.id); });

    return SEED_CATALOG.map(seed => {
      const harvests = harvestHistory.filter(entry => entry?.fruit === seed.fruit);
      const harvestedQuantity = harvests.reduce((sum, entry) => sum + Math.max(0, Number(entry?.quantity) || 0), 0);
      const discovered = discoveredIds.has(seed.id) || discoveredFruit.has(seed.fruit) || harvestedQuantity > 0;
      const ownedSeeds = Math.max(0, Number(seedInventory?.[seed.id]) || 0);
      return { seed, discovered, harvestCount: harvests.length, harvestedQuantity, ownedSeeds };
    });
  }, [gardenGame?.discoveredSeedIds, harvestDiscoveries, harvestHistory, inventory, plots, seedInventory]);

  const discoveredCount = stats.filter(item => item.discovered).length;
  const completion = Math.round((discoveredCount / SEED_CATALOG.length) * 100);
  const visible = stats.filter(item => {
    const category = normalizeCategory(item.seed.category);
    const matchesFilter = filter === 'All' || (filter === 'Discovered' && item.discovered) || (filter === 'Locked' && !item.discovered) || category === filter;
    const needle = query.trim().toLowerCase();
    return matchesFilter && (!needle || `${item.seed.name} ${item.seed.category} ${item.seed.rarity}`.toLowerCase().includes(needle));
  });

  return (
    <main className="collection-page">
      <section className="collection-hero">
        <div>
          <p className="collection-kicker"><BookOpen size={16}/> Garden encyclopedia</p>
          <h1>Your living collection</h1>
          <p>Grow, discover, and master every plant in Florivow. Each harvest permanently fills your collection book.</p>
        </div>
        <div className="collection-progress-card" aria-label={`${completion}% collection complete`}>
          <div className="collection-progress-ring" style={{ '--collection-progress': `${completion * 3.6}deg` }}><span><strong>{completion}%</strong><small>complete</small></span></div>
          <div><b>{discoveredCount} / {SEED_CATALOG.length}</b><span>plants discovered</span></div>
        </div>
      </section>

      <section className="collection-toolbar">
        <label className="collection-search"><Search size={18}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search plants"/></label>
        <div className="collection-filters" aria-label="Collection filters">{FILTERS.map(item => <button type="button" key={item} className={filter === item ? 'is-active' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div>
      </section>

      <section className="collection-grid">
        {visible.map(item => {
          const { seed, discovered, harvestCount, ownedSeeds } = item;
          return <button type="button" className={`collection-card ${discovered ? 'is-discovered' : 'is-locked'}`} key={seed.id} onClick={() => setSelected(item)}>
            <div className="collection-card-art">{discovered ? <SeedArtwork seed={seed} variant="catalog"/> : <><SeedArtwork seed={seed} variant="catalog"/><span className="collection-silhouette"/><LockKeyhole className="collection-lock" size={24}/></>}</div>
            <div className="collection-card-copy">
              <span className={rarityClass(seed.rarity)}>{seed.rarity}</span>
              <h2>{discovered ? seed.name : 'Unknown plant'}</h2>
              <p>{discovered ? `${harvestCount} harvest${harvestCount === 1 ? '' : 's'} · ${ownedSeeds} seeds owned` : `Unlock at garden level ${seed.requiredLevel}`}</p>
            </div>
            <span className="collection-card-status">{discovered ? <><Check size={15}/> Discovered</> : <><LockKeyhole size={15}/> Locked</>}</span>
          </button>;
        })}
      </section>

      {!visible.length && <section className="collection-empty"><Sparkles size={28}/><h2>No plants found</h2><p>Try another category or search term.</p></section>}

      {selected && <div className="collection-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
        <section className="collection-modal" role="dialog" aria-modal="true" aria-labelledby="collection-detail-title">
          <button type="button" className="collection-modal-close" onClick={() => setSelected(null)} aria-label="Close plant details"><X/></button>
          <div className={`collection-detail-art ${selected.discovered ? '' : 'is-locked'}`}><SeedArtwork seed={selected.seed} variant="detail"/></div>
          <div className="collection-detail-copy">
            <p className="collection-kicker">{selected.seed.category}</p>
            <h2 id="collection-detail-title">{selected.discovered ? selected.seed.name : 'Undiscovered plant'}</h2>
            <span className={rarityClass(selected.seed.rarity)}>{selected.seed.rarity}</span>
            <p>{selected.discovered ? selected.seed.description : `Reach garden level ${selected.seed.requiredLevel} and grow this plant to reveal its full entry.`}</p>
            <div className="collection-detail-stats">
              <div><span>Harvests</span><strong>{selected.harvestCount}</strong></div>
              <div><span>Produce gathered</span><strong>{selected.harvestedQuantity}</strong></div>
              <div><span>Seeds owned</span><strong>{selected.ownedSeeds}</strong></div>
              <div><span>Growth time</span><strong>{selected.seed.growthDays} days</strong></div>
            </div>
            <div className="collection-growth-line"><span>Seed</span><i/><span>Sprout</span><i/><span>Growing</span><i/><span>Bloom</span><i/><span>Harvest</span></div>
            {!selected.discovered && <div className="collection-unlock-note"><Trophy size={20}/><div><b>Unlock requirement</b><span>{level >= selected.seed.requiredLevel ? 'This seed is available in the Plant catalog now.' : `Reach garden level ${selected.seed.requiredLevel}. You are level ${level}.`}</span></div></div>}
          </div>
        </section>
      </div>}
    </main>
  );
}
