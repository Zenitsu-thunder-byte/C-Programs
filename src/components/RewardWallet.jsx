import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Coins,
  Droplets,
  Sparkles,
  Sprout,
  WalletCards,
  X,
} from 'lucide-react';
import { getGardenLevelProgress } from '../gardenGame.js';

const REWARD_ORDER = ['water', 'seeds', 'petals', 'xp'];

function rewardEventTitle(resource, amount) {
  if (resource === 'water') return `You earned ${amount} water drop${amount === 1 ? '' : 's'}`;
  if (resource === 'seeds') return `You earned ${amount} wild seed${amount === 1 ? '' : 's'}`;
  if (resource === 'petals') return `You earned ${amount} petal${amount === 1 ? '' : 's'}`;
  return `Your garden gained ${amount} XP`;
}

export default function RewardWallet({
  coins = 0,
  seeds = 0,
  waterDrops = 0,
  gardenGame,
  seenRewards = {},
  setSeenRewards,
  onNavigate,
}) {
  const [open, setOpen] = useState(false);
  const [focusedResource, setFocusedResource] = useState(null);
  const [coach, setCoach] = useState(null);
  const [coachQueue, setCoachQueue] = useState([]);
  const previousRef = useRef({
    petals: Number(coins) || 0,
    seeds: Number(seeds) || 0,
    water: Number(waterDrops) || 0,
    xp: Number(gardenGame?.xp) || 0,
  });
  const walletButtonRef = useRef(null);
  const lastTriggerRef = useRef(null);
  const panelRef = useRef(null);

  const levelProgress = useMemo(() => getGardenLevelProgress(gardenGame?.xp || 0), [gardenGame?.xp]);
  const resources = useMemo(() => ({
    petals: {
      key: 'petals',
      label: 'Petals',
      value: Math.max(0, Number(coins) || 0),
      Icon: Coins,
      description: 'Spend petals on specific seeds and future garden upgrades.',
      action: 'Open Seed Bank',
      page: 'plant',
    },
    water: {
      key: 'water',
      label: 'Water drops',
      value: Math.max(0, Number(waterDrops) || 0),
      Icon: Droplets,
      description: 'Complete missions to earn water. Each drop moves a plant toward its next growth stage.',
      action: 'Water my plant',
      page: 'garden',
    },
    seeds: {
      key: 'seeds',
      label: 'Wild seeds',
      value: Math.max(0, Number(seeds) || 0),
      Icon: Sprout,
      description: 'A wild seed can become any unlocked common plant, even without a specific seed packet.',
      action: 'Plant a seed',
      page: 'garden',
    },
    xp: {
      key: 'xp',
      label: 'Garden XP',
      value: Math.max(0, Number(gardenGame?.xp) || 0),
      Icon: Sparkles,
      description: 'Planting, watering and harvesting raise your garden level and unlock more growing space.',
      action: 'View garden level',
      page: 'garden',
    },
  }), [coins, gardenGame?.xp, seeds, waterDrops]);

  useEffect(() => {
    const handleOpen = event => {
      const requested = event?.detail?.resource;
      setFocusedResource(resources[requested] ? requested : null);
      lastTriggerRef.current = event?.target instanceof HTMLElement ? event.target : document.activeElement;
      setOpen(true);
    };
    window.addEventListener('florivow:open-reward-wallet', handleOpen);
    return () => window.removeEventListener('florivow:open-reward-wallet', handleOpen);
  }, [resources]);

  useEffect(() => {
    const next = {
      petals: resources.petals.value,
      seeds: resources.seeds.value,
      water: resources.water.value,
      xp: resources.xp.value,
    };
    const previous = previousRef.current;
    const earned = REWARD_ORDER.filter(key => next[key] > previous[key] && !seenRewards?.[key]);
    if (earned.length) {
      setCoachQueue(current => [
        ...current,
        ...earned.map(resource => ({ resource, amount: next[resource] - previous[resource] })),
      ]);
      setSeenRewards?.(current => earned.reduce((result, resource) => ({ ...result, [resource]: true }), { ...(current || {}) }));
    }
    previousRef.current = next;
  }, [resources, seenRewards, setSeenRewards]);

  useEffect(() => {
    if (coach || !coachQueue.length) return;
    setCoach(coachQueue[0]);
    setCoachQueue(current => current.slice(1));
  }, [coach, coachQueue]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = event => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      (lastTriggerRef.current || walletButtonRef.current)?.focus?.();
    };
    window.addEventListener('keydown', handleKey);
    const focusTimer = window.setTimeout(() => panelRef.current?.focus(), 40);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const goTo = resource => {
    setOpen(false);
    setCoach(null);
    onNavigate?.(resource.page);
  };

  const focused = focusedResource ? resources[focusedResource] : null;
  const CoachIcon = coach ? resources[coach.resource].Icon : Sparkles;

  return (
    <>
      <button
        ref={walletButtonRef}
        type="button"
        className="reward-wallet-trigger"
        onClick={() => { setFocusedResource(null); setOpen(true); }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Open rewards wallet. ${resources.petals.value} petals, ${resources.water.value} water drops, ${resources.seeds.value} wild seeds.`}
      >
        <span className="reward-wallet-trigger__icon"><WalletCards size={18}/></span>
        <span className="reward-wallet-trigger__copy"><b>Rewards</b><small>{resources.petals.value} 🌸 · {resources.water.value} 💧 · {resources.seeds.value} 🌱</small></span>
      </button>

      <AnimatePresence>
        {coach && (
          <motion.aside
            className="reward-coach-toast"
            initial={{ opacity: 0, y: 18, scale: .97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: .98 }}
            role="status"
            aria-live="polite"
          >
            <span className={`reward-coach-toast__icon is-${coach.resource}`}><CoachIcon size={20}/></span>
            <div className="reward-coach-toast__copy">
              <small>Reward unlocked</small>
              <b>{rewardEventTitle(coach.resource, coach.amount)}</b>
              <p>{resources[coach.resource].description}</p>
              <button type="button" onClick={() => goTo(resources[coach.resource])}>{resources[coach.resource].action}<ArrowRight size={14}/></button>
            </div>
            <button type="button" className="reward-coach-toast__dismiss" onClick={() => setCoach(null)} aria-label="Dismiss reward explanation"><X size={15}/></button>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            className="reward-wallet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (event.target !== event.currentTarget) return;
              setOpen(false);
              (lastTriggerRef.current || walletButtonRef.current)?.focus?.();
            }}
          >
            <motion.section
              ref={panelRef}
              className="reward-wallet-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="reward-wallet-title"
              tabIndex={-1}
              initial={{ opacity: 0, x: 28, scale: .985 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: .99 }}
              transition={{ duration: .22, ease: [.16, 1, .3, 1] }}
            >
              <header className="reward-wallet-panel__header">
                <span><WalletCards size={21}/></span>
                <div><small>Your garden economy</small><h2 id="reward-wallet-title">Reward wallet</h2></div>
                <button type="button" onClick={() => { setOpen(false); walletButtonRef.current?.focus(); }} aria-label="Close reward wallet"><X size={18}/></button>
              </header>

              <section className="reward-wallet-level" aria-label={`Garden level ${levelProgress.current.level}`}>
                <div><span>Level {levelProgress.current.level}</span><b>{levelProgress.current.title}</b></div>
                <strong>{resources.xp.value} XP</strong>
                <i><em style={{ width: `${levelProgress.percent}%` }}/></i>
                <p>{levelProgress.next ? `${levelProgress.remaining} XP until ${levelProgress.next.title}` : 'Highest garden level reached'}</p>
              </section>

              <div className="reward-wallet-grid">
                {REWARD_ORDER.map(key => {
                  const resource = resources[key];
                  const Icon = resource.Icon;
                  return (
                    <article key={key} className={`reward-wallet-card is-${key} ${focusedResource === key ? 'is-focused' : ''}`}>
                      <div className="reward-wallet-card__top"><span><Icon size={18}/></span><strong>{resource.value}</strong></div>
                      <h3>{resource.label}</h3>
                      <p>{resource.description}</p>
                      <button type="button" onClick={() => goTo(resource)}>{resource.action}<ArrowRight size={14}/></button>
                    </article>
                  );
                })}
              </div>

              {focused && <p className="reward-wallet-focus-note"><Sparkles size={14}/> You opened the wallet from <b>{focused.label}</b>. Its purpose is highlighted above.</p>}
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
