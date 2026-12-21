import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { Apple, ArrowUpDown, Award, Carrot, Clock3, Coins, Droplets, Flower2, History, Info, LayoutGrid, Leaf, Lock, PackageOpen, ReceiptText, Search, Sparkles, Sprout, Store, X } from 'lucide-react';
import SeedArtwork from './SeedArtwork';
import { DashboardTopBar, EmptyState, GardenEcosystemTabs, MetricCard, ResponsiveDrawer, SectionCard, WorkspacePage } from './DashboardUI';
import { SEED_CATALOG, getSeedByFruit } from '../data';
import { useAccessibleDialog } from '../hooks';
import { GARDEN_XP, getGardenLevel, getGardenLevelProgress, isSeedUnlocked } from '../gardenGame.js';
import { createBasketSale, createProduceSale, getInventoryMarketValue, getProduceUnitValue, PRODUCE_VALUE_BY_RARITY } from '../harvestCommerce.js';
import { getProduceDetails } from '../produceDetails.js';

function TopBar(props) { return <DashboardTopBar {...props}/>; }
function Card({children,className=''}) { return <SectionCard className={className} as="div">{children}</SectionCard>; }
function DashboardPortal({children}) { return typeof document==='undefined'?null:createPortal(children,document.body); }

function formatHarvestAmount(seed) {
 const count=Math.max(0,Number(seed?.yield||0));
 const label=String(seed?.fruit||'produce').replace(/^\S+\s*/,'').trim();
 if(count===1)return `1 ${label}`;
 if(/leaf$/i.test(label))return `${count} ${label.replace(/leaf$/i,'leaves')}`;
 if(/berry$/i.test(label))return `${count} ${label.replace(/berry$/i,'berries')}`;
 if(/tomato$/i.test(label))return `${count} ${label.replace(/tomato$/i,'tomatoes')}`;
 if(/s$/i.test(label)||/(?:corn|bamboo|aloe)$/i.test(label))return `${count} ${label}`;
 return `${count} ${label}s`;
}

function getSeedDifficulty(seed) {
 const days=Math.max(1,Number(seed?.growthDays||1));
 if(days<=5)return 'Easy';
 if(days<=7)return 'Steady';
 return 'Expert';
}

function getSeedCycleXp(seed) {
 return GARDEN_XP.plant+(Math.max(1,Number(seed?.growthDays||1))*GARDEN_XP.water)+(Math.max(1,Number(seed?.yield||1))*GARDEN_XP.collect)+GARDEN_XP.finishHarvest;
}

const SEED_CATEGORY_FILTERS=[
 {id:'all',label:'All',icon:LayoutGrid,test:()=>true},
 {id:'fruits',label:'Fruits',icon:Apple,test:seed=>String(seed.category).toLowerCase().includes('fruit')},
 {id:'vegetables',label:'Vegetables',icon:Carrot,test:seed=>String(seed.category).toLowerCase().includes('vegetable')},
 {id:'flowers',label:'Flowers',icon:Flower2,test:seed=>String(seed.category).toLowerCase().includes('flower')},
 {id:'herbs',label:'Herbs',icon:Leaf,test:seed=>String(seed.category).toLowerCase().includes('herb')},
 {id:'rare',label:'Rare+',icon:Sparkles,test:seed=>!['common','uncommon'].includes(String(seed.rarity).toLowerCase())},
];

export function PlantPage({ seeds, coins, setCoins, waterDrops, seedInventory, setSeedInventory, gardenGame }) {
 const coinBalanceRef=useRef(coins);
 const [filter,setFilter]=useState('all');
 const [category,setCategory]=useState('all');
 const [sort,setSort]=useState('price-low');
 const [query,setQuery]=useState('');
 const [selectedSeed,setSelectedSeed]=useState(null);
 const seedDialogRef=useRef(null);
 const [notice,setNotice]=useState(null);
 coinBalanceRef.current=coins;
 const gardenLevel=getGardenLevel(gardenGame?.xp||0).level;
 const levelProgress=getGardenLevelProgress(gardenGame?.xp||0);
 useAccessibleDialog({active:Boolean(selectedSeed),containerRef:seedDialogRef,onClose:()=>setSelectedSeed(null)});

 useEffect(()=>{
  document.documentElement.classList.add('seed-bank-active');
  document.body.classList.add('seed-bank-active');
  return ()=>{
   document.documentElement.classList.remove('seed-bank-active');
   document.body.classList.remove('seed-bank-active');
  };
 },[]);

 const showNotice=(message,type='success')=>{
  setNotice({message,type});
  window.setTimeout(()=>setNotice(current=>current?.message===message?null:current),3400);
 };

 const buySeed=seed=>{
  if(!isSeedUnlocked(seed,gardenLevel)){showNotice(`${seed.name} unlocks at garden level ${seed.requiredLevel}.`,'error');return;}
  if(coinBalanceRef.current<seed.price){showNotice(`You need ${seed.price-coinBalanceRef.current} more petals to buy ${seed.name}.`,'error');return;}
  coinBalanceRef.current-=seed.price;
  setCoins(coinBalanceRef.current);
  setSeedInventory(current=>({...current,[seed.id]:(current[seed.id]||0)+1}));
  showNotice(`${seed.name} was added to your seed inventory.`);
 };

 const visibleSeeds=useMemo(()=>{
  const normalized=query.trim().toLowerCase();
  const categoryFilter=SEED_CATEGORY_FILTERS.find(item=>item.id===category)||SEED_CATEGORY_FILTERS[0];
  const list=SEED_CATALOG.filter(seed=>{
   const owned=Number(seedInventory[seed.id]||0);
   const matchesFilter=filter==='all'||(filter==='owned'&&owned>0)||(filter==='unowned'&&owned===0);
   const matchesQuery=!normalized||`${seed.name} ${seed.category} ${seed.fruit} ${seed.rarity} ${seed.description}`.toLowerCase().includes(normalized);
   return matchesFilter&&matchesQuery&&categoryFilter.test(seed);
  });
  return [...list].sort((a,b)=>{
   if(sort==='price-high')return b.price-a.price;
   if(sort==='yield')return b.yield-a.yield;
   if(sort==='name')return a.name.localeCompare(b.name);
   return a.price-b.price;
  });
 },[category,filter,query,seedInventory,sort]);

 const ownedVarieties=SEED_CATALOG.filter(seed=>(seedInventory[seed.id]||0)>0).length;
 const totalPurchased=Object.values(seedInventory).reduce((total,value)=>total+Math.max(0,Number(value||0)),0);
 const unlockedVarieties=SEED_CATALOG.filter(seed=>isSeedUnlocked(seed,gardenLevel)).length;
 const collectionPercent=Math.round((ownedVarieties/SEED_CATALOG.length)*100);
 const hasActiveFilters=Boolean(query.trim())||filter!=='all'||category!=='all';

 return <>
  <TopBar eyebrow="Garden ecosystem" title="Seed Bank" subtitle="Collect exact plant varieties, compare their growth cycles, and choose what your next empty plot should become." coins={coins} seeds={seeds} waterDrops={waterDrops}/>
  <WorkspacePage className="seed-bank-page lumora-page-grid space-y-6 p-5 md:p-10">
   <GardenEcosystemTabs active="seed-bank"/>

   <SectionCard className="seed-bank-overview-v2" as="section">
    <div className="seed-bank-overview-copy"><p className="lumora-kicker">Living seed collection</p><h2>Choose what grows next.</h2><p>Compare every variety at a glance, collect exact seeds, and build a garden that rewards the way you like to play.</p><div className="seed-bank-progress" aria-label={`${collectionPercent}% of seed varieties owned`}><span><i style={{width:`${collectionPercent}%`}}/></span><small>{collectionPercent}% collection complete</small></div></div>
    <div className="seed-bank-overview-metrics">
     <div><span><Sprout size={20}/></span><p><b>{ownedVarieties}/{SEED_CATALOG.length}</b><small>varieties owned</small></p></div>
     <div><span><Award size={20}/></span><p><b>Level {gardenLevel}</b><small>{levelProgress.next?`${levelProgress.remaining} XP to ${levelProgress.next.title}`:'Maximum garden level'}</small></p></div>
     <div><span><Coins size={20}/></span><p><b>{coins}</b><small>petals available</small></p></div>
    </div>
   </SectionCard>

   {totalPurchased === 0 && ownedVarieties === 0 && <SectionCard className="seed-bank-starter">
    <span><Sprout size={22}/></span>
    <div><p className="lumora-kicker">First exact variety</p><h2>Choose one seed for your next empty plot.</h2><p>Wild seeds stay flexible. Purchased seeds guarantee the exact plant you choose here.</p></div>
    <div><b>{seeds}</b><small>wild seed{seeds === 1 ? '' : 's'} ready</small></div>
   </SectionCard>}

   <Card className="seed-bank-controls seed-bank-discovery">
    <div className="seed-bank-discovery-main">
     <label className="seed-search"><Search size={18}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search plants, categories, harvests, or rarity" aria-label="Search seed varieties"/>{query&&<button type="button" onClick={()=>setQuery('')} aria-label="Clear seed search"><X size={15}/></button>}</label>
     <div className="seed-filter-group" aria-label="Filter seed collection">{[['all','All seeds'],['owned','Owned'],['unowned','Not owned']].map(([id,label])=><button type="button" key={id} className={filter===id?'is-active':''} onClick={()=>setFilter(id)}>{label}</button>)}</div>
     <label className="seed-sort"><ArrowUpDown size={16}/><select value={sort} onChange={event=>setSort(event.target.value)} aria-label="Sort seeds"><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="yield">Highest yield</option><option value="name">Name</option></select></label>
    </div>
    <div className="seed-category-filter" aria-label="Filter seeds by plant type">{SEED_CATEGORY_FILTERS.map(item=>{const Icon=item.icon;return <button type="button" key={item.id} className={category===item.id?'is-active':''} aria-pressed={category===item.id} onClick={()=>setCategory(item.id)}><Icon size={16}/>{item.label}</button>})}</div>
    <div className="seed-bank-results"><p><b>{visibleSeeds.length}</b> of {SEED_CATALOG.length} varieties <span>· {unlockedVarieties} unlocked at level {gardenLevel}</span></p>{hasActiveFilters&&<button type="button" onClick={()=>{setQuery('');setFilter('all');setCategory('all');}}>Clear filters</button>}</div>
   </Card>

   {visibleSeeds.length?<section className="seed-bank-grid">{visibleSeeds.map(seed=>{
    const owned=Number(seedInventory[seed.id]||0);
    const unlocked=isSeedUnlocked(seed,gardenLevel);
    const canBuy=unlocked&&coins>=seed.price;
    return <Card key={seed.id} className={`seed-bank-card rarity-${String(seed.rarity || '').toLowerCase()} ${unlocked?'is-unlocked':'is-locked'}`}>
     <button type="button" className="seed-bank-visual" onClick={()=>setSelectedSeed(seed)} aria-label={`View ${seed.name} details`}>
      <div className="seed-bank-badge-row" aria-hidden="true">
       <span className="seed-bank-category-badge">{seed.category}</span>
       <span className="seed-bank-rarity-badge" data-rarity={String(seed.rarity || '').toLowerCase()}>{seed.rarity}</span>
      </div>
      <SeedArtwork seed={seed} variant="catalog"/>
      {owned>0&&<span className="seed-bank-owned-badge"><Sprout size={13}/>{owned} owned</span>}
      {!unlocked&&<span className="seed-bank-lock-badge"><Lock size={13}/> Level {seed.requiredLevel}</span>}
     </button>
     <div className="seed-bank-card-copy">
      <div className="seed-bank-title"><div><small>{unlocked?'Ready to plant':`Unlocks at level ${seed.requiredLevel}`}</small><h3>{seed.name}</h3></div><strong className="seed-bank-price">{seed.price}<span>petals</span></strong></div>
      <p>{seed.description}</p>
      <div className="seed-bank-facts"><span><Clock3 size={15}/><small>Growth</small><b>{seed.growthDays} waters</b></span><span><PackageOpen size={15}/><small>Harvest</small><b>Yield {seed.yield}</b></span><span><Award size={15}/><small>Cycle XP</small><b>+{getSeedCycleXp(seed)} XP</b></span><span><Droplets size={15}/><small>Difficulty</small><b>{getSeedDifficulty(seed)}</b></span></div>
      <div className="seed-bank-harvest-pattern"><Leaf size={14}/>{seed.perennial?'Regrows':'One harvest'}</div>
      <div className="seed-bank-actions"><button type="button" onClick={()=>setSelectedSeed(seed)}>View details</button><button type="button" className="is-primary" disabled={!canBuy} title={!unlocked?`Unlocks at garden level ${seed.requiredLevel}`:canBuy?`Buy ${seed.name}`:`You need ${seed.price-coins} more petals`} onClick={()=>buySeed(seed)}>{!unlocked?<><Lock size={14}/> Level {seed.requiredLevel}</>:canBuy?(owned>0?'Buy another':'Buy seed'):`Need ${seed.price-coins} more`}</button></div>
     </div>
    </Card>;
   })}</section>:<SectionCard className="seed-bank-empty" as="div"><EmptyState icon={Search} title="No seeds match this view" description="Clear the search or change the collection filter." actionLabel="Show every seed" onAction={()=>{setQuery('');setFilter('all');setCategory('all');}} /></SectionCard>}
  </WorkspacePage>

  <AnimatePresence>{notice&&<motion.div className={`garden-toast is-${notice.type}`} initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} exit={{opacity:0,y:10}} role="status"><span>{notice.message}</span><button type="button" onClick={()=>setNotice(null)} aria-label="Dismiss"><X size={15}/></button></motion.div>}</AnimatePresence>

  <DashboardPortal><AnimatePresence>{selectedSeed&&<motion.div className="garden-modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setSelectedSeed(null)}><motion.section ref={seedDialogRef} tabIndex={-1} className="garden-modal seed-detail-modal" role="dialog" aria-modal="true" aria-labelledby="seed-detail-title" initial={{y:24,scale:.98}} animate={{y:0,scale:1}} exit={{y:16,scale:.98}} onClick={event=>event.stopPropagation()}>
   <header><div><p className="lumora-kicker">{selectedSeed.category} · {selectedSeed.rarity}</p><h2 id="seed-detail-title">{selectedSeed.name}</h2><p>{selectedSeed.description}</p></div><button type="button" onClick={()=>setSelectedSeed(null)} aria-label="Close"><X size={19}/></button></header>
   <div className="seed-detail-layout"><div className="seed-detail-art" data-rarity={String(selectedSeed.rarity||'').toLowerCase()}><SeedArtwork seed={selectedSeed} variant="detail" className="seed-detail-artwork"/><span>{selectedSeed.perennial?'Regrows after every harvest':'One complete harvest cycle'}</span></div><div className="seed-detail-data"><div><small>Growth cycle</small><b>{selectedSeed.growthDays} waterings</b></div><div><small>Expected harvest</small><b>{formatHarvestAmount(selectedSeed)}</b></div><div><small>Cycle reward</small><b>+{getSeedCycleXp(selectedSeed)} XP</b></div><div><small>Difficulty</small><b>{getSeedDifficulty(selectedSeed)}</b></div><div><small>Owned now</small><b>{seedInventory[selectedSeed.id]||0} seed{(seedInventory[selectedSeed.id]||0)===1?'':'s'}</b></div><div><small>Unlock level</small><b>Garden level {selectedSeed.requiredLevel}</b></div><div><small>Price</small><b>{selectedSeed.price} petals</b></div><div><small>Your balance</small><b>{coins} petals</b></div></div></div>
   <div className="seed-detail-footer"><p>After purchase, open an empty Garden plot. The Plant seed action will appear beside that selected plot.</p><button type="button" disabled={!isSeedUnlocked(selectedSeed,gardenLevel)||coins<selectedSeed.price} onClick={()=>buySeed(selectedSeed)}>{!isSeedUnlocked(selectedSeed,gardenLevel)?`Unlock at level ${selectedSeed.requiredLevel}`:coins>=selectedSeed.price?`${seedInventory[selectedSeed.id]>0?'Buy another':'Buy'} ${selectedSeed.name}`:`Need ${selectedSeed.price-coins} more petals`}</button></div>
  </motion.section></motion.div>}</AnimatePresence></DashboardPortal>
 </>;
}

export function HarvestPage({
 inventory,
 setInventory,
 harvestHistory=[],
 harvestSales=[],
 setHarvestSales,
 harvestDiscoveries=[],
 setHarvestDiscoveries,
 coins,
 setCoins,
 seeds,
 waterDrops,
 onNavigate,
}) {
 const [query,setQuery]=useState('');
 const [sort,setSort]=useState('quantity');
 const [notice,setNotice]=useState(null);
 const [pendingSale,setPendingSale]=useState(null);
 const [selectedProduce,setSelectedProduce]=useState(null);
 const saleDialogRef=useRef(null);
 const produceDialogRef=useRef(null);
 const inventoryRef=useRef(inventory);
 const coinBalanceRef=useRef(coins);
 const saleNonceRef=useRef(0);
 inventoryRef.current=inventory;
 coinBalanceRef.current=coins;
 useAccessibleDialog({active:Boolean(pendingSale),containerRef:saleDialogRef,onClose:()=>setPendingSale(null)});
 useAccessibleDialog({active:Boolean(selectedProduce),containerRef:produceDialogRef,onClose:()=>setSelectedProduce(null)});

 const liveDiscoveries=useMemo(()=>{
  const discovered=new Set(Array.isArray(harvestDiscoveries)?harvestDiscoveries:[]);
  Object.entries(inventory).forEach(([fruit,quantity])=>{if(Number(quantity)>0)discovered.add(fruit);});
  harvestHistory.forEach(item=>{if(item?.fruit)discovered.add(item.fruit);});
  harvestSales.forEach(sale=>(sale?.lines||[]).forEach(line=>{if(line?.fruit)discovered.add(line.fruit);}));
  return [...discovered].filter(Boolean);
 },[harvestDiscoveries,harvestHistory,harvestSales,inventory]);

 useEffect(()=>{
  if(typeof setHarvestDiscoveries!=='function')return;
  const current=Array.isArray(harvestDiscoveries)?harvestDiscoveries:[];
  if(current.length===liveDiscoveries.length&&current.every(fruit=>liveDiscoveries.includes(fruit)))return;
  setHarvestDiscoveries(liveDiscoveries);
 },[harvestDiscoveries,liveDiscoveries,setHarvestDiscoveries]);

 const total=Object.values(inventory).reduce((sum,value)=>sum+Math.max(0,Number(value||0)),0);
 const stockVarieties=Object.values(inventory).filter(value=>Number(value)>0).length;
 const knownDiscoveries=liveDiscoveries.filter(fruit=>Boolean(getSeedByFruit(fruit)));
 const collectedVarieties=knownDiscoveries.length;
 const completion=Math.min(100,Math.round((collectedVarieties/SEED_CATALOG.length)*100));
 const marketPetals=harvestSales.reduce((sum,item)=>sum+Math.max(0,Number(item?.petalsEarned||0)),0);
 const latestSale=harvestSales[0]||null;
 const basketValue=getInventoryMarketValue(inventory,getSeedByFruit);
 const hasHarvestData=total>0||harvestHistory.length>0||harvestSales.length>0||collectedVarieties>0;
 const items=useMemo(()=>Object.entries(inventory)
  .filter(([,quantity])=>Number(quantity)>0)
  .map(([fruit,quantity])=>{
   const seed=getSeedByFruit(fruit);
   return {fruit,quantity:Number(quantity),seed,unitValue:getProduceUnitValue(seed)};
  })
  .filter(item=>!query.trim()||`${item.fruit} ${item.seed?.name||''} ${item.seed?.rarity||''}`.toLowerCase().includes(query.trim().toLowerCase()))
  .sort((a,b)=>{
   if(sort==='name')return (a.seed?.name||a.fruit).localeCompare(b.seed?.name||b.fruit);
   if(sort==='value')return (b.quantity*b.unitValue)-(a.quantity*a.unitValue);
   if(sort==='unit-value')return b.unitValue-a.unitValue;
   return b.quantity-a.quantity;
  }),[inventory,query,sort]);
 const formatDate=value=>value?new Intl.DateTimeFormat('en',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value)):'No harvest yet';
 const formatDateTime=value=>value?new Intl.DateTimeFormat('en',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date(value)):'No sale yet';

 const showNotice=(message,type='success')=>{
  setNotice({message,type});
  window.setTimeout(()=>setNotice(current=>current?.message===message?null:current),3400);
 };
 const nextSaleId=prefix=>`${prefix}-${Date.now()}-${++saleNonceRef.current}`;
 const recordSale=sale=>{
  if(!sale)return;
  if(typeof setHarvestSales==='function')setHarvestSales(current=>[sale,...(Array.isArray(current)?current:[])].slice(0,60));
 };
 const sellItem=(fruit,requestedQuantity)=>{
  const available=Math.max(0,Math.floor(Number(inventoryRef.current?.[fruit]||0)));
  const quantity=Math.min(available,Math.max(0,Math.floor(Number(requestedQuantity||0))));
  if(quantity<1){showNotice('That crop is no longer available to sell.','error');return null;}
  const seed=getSeedByFruit(fruit);
  const sale=createProduceSale({fruit,seed,quantity,id:nextSaleId('market-item')});
  const nextInventory={...inventoryRef.current};
  const remaining=available-quantity;
  if(remaining>0)nextInventory[fruit]=remaining;
  else delete nextInventory[fruit];
  inventoryRef.current=nextInventory;
  setInventory(nextInventory);
  coinBalanceRef.current+=sale.petalsEarned;
  setCoins(coinBalanceRef.current);
  recordSale(sale);
  const label=seed?.name||fruit.replace(/^\S+\s*/,'');
  showNotice(`Sold ${quantity} ${label}${quantity===1?'':' items'} for ${sale.petalsEarned} petals.`);
  return sale;
 };
 const sellBasket=()=>{
  const sale=createBasketSale({inventory:inventoryRef.current,seedLookup:getSeedByFruit,id:nextSaleId('market-basket')});
  if(!sale){showNotice('Your basket is empty.','error');return null;}
  inventoryRef.current={};
  setInventory({});
  coinBalanceRef.current+=sale.petalsEarned;
  setCoins(coinBalanceRef.current);
  recordSale(sale);
  showNotice(`Sold ${sale.quantity} crops for ${sale.petalsEarned} petals.`);
  return sale;
 };
 const openStackSale=item=>{
  const available=Math.max(0,Math.floor(Number(inventoryRef.current?.[item.fruit]||0)));
  const preview=createProduceSale({fruit:item.fruit,seed:item.seed,quantity:available,id:'preview'});
  if(!preview)return;
  setPendingSale({mode:'item',fruit:item.fruit,quantity:available,preview});
 };
 const openBasketSale=()=>{
  const preview=createBasketSale({inventory:inventoryRef.current,seedLookup:getSeedByFruit,id:'preview'});
  if(!preview)return;
  setPendingSale({mode:'basket',preview});
 };
 const confirmSale=()=>{
  if(!pendingSale)return;
  if(pendingSale.mode==='basket')sellBasket();
  else sellItem(pendingSale.fruit,pendingSale.quantity);
  setPendingSale(null);
 };
 const pendingTitle=pendingSale?.mode==='basket'?'Sell the entire basket?':`Sell all ${pendingSale?.preview?.lines?.[0]?.plantName||'produce'}?`;

 return <>
  <TopBar eyebrow="Garden ecosystem" title="Harvest" subtitle="Keep a permanent collection record, then trade spare produce at the Meadow Market for petals." coins={coins} seeds={seeds} waterDrops={waterDrops}/>
  <WorkspacePage className="harvest-page lumora-page-grid space-y-6 p-5 md:p-10">
   <GardenEcosystemTabs active="harvest"/>

   {!hasHarvestData ? <SectionCard className="harvest-first-empty" as="section">
    <EmptyState icon={PackageOpen} title="Your basket is ready for its first harvest" description="Grow a plant to 100%, collect the ripe produce, and it will appear here for keeping or trading." actionLabel="Go to Garden" onAction={()=>onNavigate?.('garden')} />
   </SectionCard> : <>
   <section className="harvest-summary-grid">
    <MetricCard icon={PackageOpen} value={total} label="Items ready to trade" note="Current stock across every harvested crop" />
    <MetricCard icon={Leaf} value={`${collectedVarieties}/${SEED_CATALOG.length}`} label="Varieties discovered" note={`${completion}% collection complete · never lost after selling`} />
    <MetricCard icon={Coins} value={marketPetals} label="Recent market petals" note={latestSale?`Across saved receipts · last sale ${formatDateTime(latestSale.soldAt)}`:'Make your first market sale'} />
   </section>

   <div className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
    <Card className="harvest-collection-panel">
     <div className="harvest-panel-heading"><div><p className="lumora-kicker">Current basket</p><h2>Freshly picked</h2><p>Keep special crops for your collection or exchange spare stock for petals.</p></div><div className="harvest-controls"><label><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search collection" aria-label="Search harvested produce"/></label><select value={sort} onChange={event=>setSort(event.target.value)} aria-label="Sort harvested produce"><option value="quantity">Highest quantity</option><option value="value">Highest stack value</option><option value="unit-value">Highest unit value</option><option value="name">Name</option></select></div></div>
     {items.length?<div className="harvest-inventory-grid">{items.map(item=>{
      const label=item.fruit.replace(/^\S+\s*/,'');
      return <article key={item.fruit}><button type="button" className="harvest-art harvest-art-button" onClick={()=>setSelectedProduce(item)} aria-label={`View ${label} details`}>{item.seed?<SeedArtwork seed={item.seed} variant="harvest"/>:<span>{item.fruit.split(' ')[0]}</span>}</button><div className="harvest-item-copy"><small>{item.seed?.category||'Produce'} · {item.seed?.rarity||'Collected crop'}</small><h3>{label}</h3><p>{item.seed?.description||'Harvested from your garden.'}</p><span className="harvest-unit-value"><Coins size={13}/>{item.unitValue} petals each</span></div><div className="harvest-stock-actions"><strong>×{item.quantity}</strong><small>{item.quantity*item.unitValue} petals total</small><div><button type="button" className="harvest-details-button" onClick={()=>setSelectedProduce(item)}><Info size={14}/> Details</button><button type="button" onClick={()=>sellItem(item.fruit,1)}>Sell 1</button><button type="button" className="is-primary" onClick={()=>openStackSale(item)}>Sell stack</button></div></div></article>;
     })}</div>:<EmptyState className="harvest-empty" icon={PackageOpen} title={total?'No item matches your search':'Your basket is empty'} description={total?'Try another plant, rarity, or item name.':'Grow a plant to 100%, then collect it from the Garden. Your discoveries remain recorded after selling.'} />}
    </Card>

    <div className="space-y-6">
     {total>0&&<ResponsiveDrawer title="Meadow Market" eyebrow="Harvest tools" triggerLabel="Open Meadow Market" icon={Store} className="harvest-market-drawer"><Card className="harvest-market-card"><div className="harvest-market-heading"><span><Store size={20}/></span><div><p className="lumora-kicker">Meadow Market</p><h2>Trade spare produce</h2></div></div><div className="harvest-market-value"><small>Current basket value</small><b>{basketValue}<span> petals</span></b><p>{total} crop{total===1?'':'s'} ready across {stockVarieties} stack{stockVarieties===1?'':'s'}.</p></div><button type="button" className="harvest-sell-basket" disabled={!total} onClick={openBasketSale}><Coins size={16}/>{total?`Sell entire basket for ${basketValue}`:'Basket is empty'}</button><div className="harvest-price-guide"><small>Market values by rarity</small><div>{Object.entries(PRODUCE_VALUE_BY_RARITY).map(([rarity,value])=><span key={rarity} data-rarity={rarity.toLowerCase()}><b>{rarity}</b>{value}</span>)}</div></div><p className="harvest-market-note">Selling removes current stock only. Collection discoveries and harvest history remain permanent.</p></Card></ResponsiveDrawer>}
     <Card className="harvest-collection-progress"><p className="lumora-kicker">Collection progress</p><div className="harvest-progress-ring" style={{'--harvest-progress':`${completion*3.6}deg`}}><span><b>{completion}%</b><small>discovered</small></span></div><p>Harvest an item from all {SEED_CATALOG.length} plant varieties to complete the current garden collection. Select any icon to read its details.</p><div>{SEED_CATALOG.map(seed=>{const owned=knownDiscoveries.includes(seed.fruit);return <button type="button" key={seed.id} className={owned?'is-owned':''} title={`${seed.name}: ${owned?'collected':'not collected'}`} aria-label={`View ${seed.name} details${owned?'':' — not collected yet'}`} onClick={()=>setSelectedProduce({seed,fruit:seed.fruit,quantity:Number(inventory[seed.fruit]||0),unitValue:getProduceUnitValue(seed),discovered:owned})}><SeedArtwork seed={seed} variant="thumbnail"/></button>})}</div></Card>
    </div>
   </div>

   {(harvestHistory.length>0||harvestSales.length>0)&&<section className="harvest-ledger-grid">
    <Card className="harvest-history-panel">
     <div className="harvest-panel-heading"><div><p className="lumora-kicker">Recent history</p><h2>Harvest timeline</h2><p>Every finished growth cycle records its crop and gathering bonus.</p></div><History size={22}/></div>
     {harvestHistory.length?<div className="harvest-history-list">{harvestHistory.slice(0,10).map(item=>{const seed=getSeedByFruit(item.fruit);return <article key={item.id}><span>{seed?<SeedArtwork seed={seed} variant="thumbnail"/>:<PackageOpen size={18}/>}</span><div><b>{item.plantName||item.fruit.replace(/^\S+\s*/,'')}</b><p>Plot {item.plotId} · {formatDate(item.harvestedAt)}</p></div><strong>+{item.quantity} crop</strong><em>+{item.petalReward||0} bonus</em></article>})}</div>:<EmptyState compact className="harvest-history-empty" icon={History} title="No harvests yet" description="Your next harvest will appear here with its date, quantity, plot, and gathering bonus." />}
    </Card>

    <Card className="harvest-sales-panel">
     <div className="harvest-panel-heading"><div><p className="lumora-kicker">Market receipts</p><h2>Sales ledger</h2><p>Track how much produce you traded and how many petals it returned.</p></div><ReceiptText size={22}/></div>
     {harvestSales.length?<div className="harvest-sales-list">{harvestSales.slice(0,10).map(sale=><article key={sale.id}><span><Store size={17}/></span><div><b>{sale.type==='basket'?`Market basket · ${sale.lines.length} varieties`:sale.lines[0]?.plantName||'Produce sale'}</b><p>{formatDateTime(sale.soldAt)} · {sale.quantity} crop{sale.quantity===1?'':'s'}</p></div><strong>+{sale.petalsEarned} petals</strong></article>)}</div>:<EmptyState compact className="harvest-history-empty" icon={ReceiptText} title="No market receipts yet" description="Your first produce sale will create a receipt here." />}
    </Card>
   </section>}
   </>}
  </WorkspacePage>

  <AnimatePresence>{notice&&<motion.div className={`garden-toast is-${notice.type}`} initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} exit={{opacity:0,y:10}} role="status"><span>{notice.message}</span><button type="button" onClick={()=>setNotice(null)} aria-label="Dismiss"><X size={15}/></button></motion.div>}</AnimatePresence>


  <DashboardPortal><AnimatePresence>{selectedProduce&&(()=>{const seed=selectedProduce.seed||getSeedByFruit(selectedProduce.fruit);const details=getProduceDetails(seed);const label=seed?.name||selectedProduce.fruit?.replace(/^\S+\s*/,'')||'Garden produce';const stock=Math.max(0,Number(inventory[selectedProduce.fruit]||selectedProduce.quantity||0));const discovered=selectedProduce.discovered??liveDiscoveries.includes(selectedProduce.fruit);return <motion.div className="garden-modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setSelectedProduce(null)}><motion.section ref={produceDialogRef} tabIndex={-1} className="garden-modal harvest-produce-modal" role="dialog" aria-modal="true" aria-labelledby="harvest-produce-title" initial={{y:24,scale:.98}} animate={{y:0,scale:1}} exit={{y:16,scale:.98}} onClick={event=>event.stopPropagation()}>
   <header><div><p className="lumora-kicker">{seed?.category||'Garden produce'} · {seed?.rarity||'Collected crop'}</p><h2 id="harvest-produce-title">{label}</h2><p>{seed?.description||'A crop collected from your Florivow garden.'}</p></div><button type="button" onClick={()=>setSelectedProduce(null)} aria-label="Close produce details"><X size={19}/></button></header>
   <div className="harvest-produce-hero"><div className="harvest-produce-art">{seed?<SeedArtwork seed={seed} variant="catalog"/>:<span>{selectedProduce.fruit?.split(' ')[0]||'🌿'}</span>}</div><div className="harvest-produce-status"><span className={discovered?'is-discovered':'is-undiscovered'}>{discovered?'Discovered':'Not discovered yet'}</span><div><small>Current stock</small><b>×{stock}</b></div><div><small>Market value</small><b>{selectedProduce.unitValue||getProduceUnitValue(seed)} petals each</b></div></div></div>
   <div className="harvest-produce-facts"><div><small>Produce type</small><b>{details.kind}</b></div><div><small>Flavour / character</small><b>{details.flavour}</b></div><div><small>Typical season</small><b>{details.season}</b></div><div><small>Growth cycle</small><b>{seed?.growthDays||'—'} waterings</b></div><div><small>Expected yield</small><b>{seed?.yield||'—'} per harvest</b></div><div><small>Harvest pattern</small><b>{seed?.perennial?'Regrows after harvest':'One harvest cycle'}</b></div></div>
   <div className="harvest-produce-sections"><section><h3>Common uses</h3><div className="harvest-produce-tags">{details.uses.map(item=><span key={item}>{item}</span>)}</div></section><section><h3>{seed?.category==='Fantasy'?'Garden traits':'Nutrient & garden highlights'}</h3><div className="harvest-produce-tags is-highlight">{details.highlights.map(item=><span key={item}>{item}</span>)}</div></section><section className="harvest-produce-note"><h3>Storage</h3><p>{details.storage}</p></section><section className="harvest-produce-note"><h3>Florivow note</h3><p>{details.note}</p></section></div>
   <footer><p>Food details are a general reference; fantasy crops are part of the game world.</p><div><button type="button" onClick={()=>setSelectedProduce(null)}>Close</button><button type="button" className="is-primary" disabled={!stock} onClick={()=>{const sale=sellItem(selectedProduce.fruit,1);if(sale)setSelectedProduce(null);}}><Coins size={16}/>{stock?'Sell 1':'No stock to sell'}</button></div></footer>
  </motion.section></motion.div>})()}</AnimatePresence></DashboardPortal>
  <DashboardPortal><AnimatePresence>{pendingSale&&<motion.div className="garden-modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setPendingSale(null)}><motion.section ref={saleDialogRef} tabIndex={-1} className="garden-modal harvest-sale-modal" role="dialog" aria-modal="true" aria-labelledby="harvest-sale-title" initial={{y:24,scale:.98}} animate={{y:0,scale:1}} exit={{y:16,scale:.98}} onClick={event=>event.stopPropagation()}>
   <header><div><p className="lumora-kicker">Meadow Market confirmation</p><h2 id="harvest-sale-title">{pendingTitle}</h2><p>This exchange cannot be undone, but your discovery record will remain.</p></div><button type="button" onClick={()=>setPendingSale(null)} aria-label="Close"><X size={19}/></button></header>
   <div className="harvest-sale-preview"><span><Store size={23}/></span><div><small>Produce leaving your basket</small><b>{pendingSale.preview.quantity} crop{pendingSale.preview.quantity===1?'':'s'} · {pendingSale.preview.lines.length} variet{pendingSale.preview.lines.length===1?'y':'ies'}</b></div><strong>+{pendingSale.preview.petalsEarned}<small>petals</small></strong></div>
   <div className="harvest-sale-lines">{pendingSale.preview.lines.slice(0,6).map(line=><div key={line.fruit}><span>{line.fruit.split(' ')[0]}</span><p><b>{line.plantName}</b><small>{line.quantity} × {line.unitValue} petals</small></p><strong>{line.petalsEarned}</strong></div>)}{pendingSale.preview.lines.length>6&&<p>+{pendingSale.preview.lines.length-6} more varieties</p>}</div>
   <footer><button type="button" onClick={()=>setPendingSale(null)}>Keep produce</button><button type="button" className="is-primary" onClick={confirmSale}><Coins size={16}/>Confirm sale</button></footer>
  </motion.section></motion.div>}</AnimatePresence></DashboardPortal>
 </>;
}
