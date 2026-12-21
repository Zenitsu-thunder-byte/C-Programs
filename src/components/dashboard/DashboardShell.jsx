import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import {
  ChevronRight,
  Clock3,
  Leaf,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Sprout,
  UserPlus,
  WalletCards,
  X,
} from 'lucide-react';
import DataSafetyBanner from '../DataSafetyBanner';
import RewardWallet from '../RewardWallet';
import cherryBlossomArtwork from '../../assets/garden/cherry-blossom.webp';
import lavenderArtwork from '../../assets/garden/lavender.webp';
import roseArtwork from '../../assets/garden/rose.webp';
import sunflowerArtwork from '../../assets/garden/sunflower.webp';
import {
  APP_NAV,
  NAV_GROUPS,
  PRIMARY_MOBILE_IDS,
  getPrimaryPage,
  preloadPage,
} from './routes';


const DASHBOARD_REVEAL_SELECTOR = [
  '.daily-return-card',
  '.evening-reflection-card',
  '.today-active-timer',
  '.today-focus-card',
  '.today-metrics-panel',
  '.today-missions-section',
  '.today-section-head',
  '.today-period',
  '.today-mission-card',
  '.today-support-card',
  '.lumora-card',
  '.lumora-feature-card',
  '.garden-overview-panel',
  '.garden-metric-card',
  '.garden-scene-card',
  '.garden-plot-card',
  '.seed-bank-card',
  '.harvest-summary-grid > *',
  '.harvest-collection-panel',
  '.harvest-history-panel',
  '.harvest-panel-heading',
  '.garden-ecosystem-tabs',
  '.habits-stats-grid',
  '.habits-stat-card',
  '.habits-proof-hero',
  '.habits-timer-panel',
  '.habits-counter-panel',
  '.progress-level-panel',
  '.progress-card-heading',
  '.progress-metric-card',
  '.progress-chart-card',
  '.progress-heatmap-card',
  '.progress-category-card',
  '.progress-insight-card',
  '.progress-habits-card',
  '.progress-milestone-card',
  '.progress-badges-card',
  '.profile-identity-card',
  '.profile-card-heading',
  '.profile-section-card',
  '.profile-trust-card',
].join(',');

const DASHBOARD_TILT_SELECTOR = [
  '.today-focus-card',
  '.today-metrics-panel',
  '.today-mission-card',
  '.today-support-card',
  '.lumora-card',
  '.lumora-feature-card',
  '.garden-metric-card',
  '.garden-scene-card',
  '.garden-plot-card',
  '.seed-bank-card',
  '.progress-metric-card',
  '.progress-chart-card',
  '.progress-heatmap-card',
  '.progress-category-card',
  '.progress-insight-card',
  '.progress-milestone-card',
  '.profile-identity-card',
  '.profile-section-card',
].join(',');

function isConstrainedDashboardDevice() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const memory = Number(navigator.deviceMemory) || 0;
  const cores = Number(navigator.hardwareConcurrency) || 0;
  return Boolean(connection?.saveData)
    || (memory > 0 && memory <= 4)
    || (cores > 0 && cores <= 4)
    || window.matchMedia('(max-width: 767px), (hover: none), (pointer: coarse)').matches;
}

function DemoGardenBanner({ onCreateAccount }) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  return (
    <section className="demo-garden-banner" role="status" aria-label="Demo garden notice">
      <span className="demo-garden-banner__icon" aria-hidden="true"><Sprout size={18} /></span>
      <div className="demo-garden-banner__copy">
        <b>You’re exploring a demo garden.</b>
        <p>Try every feature freely. Create an account when you’re ready to grow and save your own garden.</p>
      </div>
      <div className="demo-garden-banner__actions">
        <button type="button" className="demo-garden-banner__primary" onClick={onCreateAccount}>
          <UserPlus size={15} /> Create account
        </button>
        <button type="button" className="demo-garden-banner__dismiss" onClick={() => setVisible(false)} aria-label="Dismiss demo garden notice">
          <X size={15} />
        </button>
      </div>
    </section>
  );
}

function useMinuteClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let intervalId = 0;
    const current = new Date();
    const delay = (60 - current.getSeconds()) * 1000 - current.getMilliseconds();
    const timeoutId = window.setTimeout(() => {
      setNow(new Date());
      intervalId = window.setInterval(() => setNow(new Date()), 60_000);
    }, Math.max(delay, 250));

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  return now;
}

function MobileNavigation({ page }) {
  const primaryPage = getPrimaryPage(page);
  const primaryItems = APP_NAV.filter(item => PRIMARY_MOBILE_IDS.includes(item.id));

  return (
    <nav aria-label="Mobile navigation" className="mobile-dock fixed bottom-0 z-[70] grid w-full px-1.5 pt-2 pb-[max(.55rem,env(safe-area-inset-bottom))] lg:hidden">
      {primaryItems.map(({ id, path, Icon, label }) => {
        const isActive = primaryPage === id;
        return (
          <NavLink
            key={id}
            to={path}
            onMouseEnter={() => preloadPage(id)}
            onFocus={() => preloadPage(id)}
            aria-current={isActive ? 'page' : undefined}
            data-nav={id}
            className={`mobile-dock-link ${isActive ? 'is-active' : ''}`}
          >
            <span className="mobile-dock-link__icon" aria-hidden="true"><Icon size={19} /></span>
            <span className="mobile-dock-link__label">{id === 'profile' ? 'You' : label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function MobileAppBar({ page, displayName, coins, onOpenRewards }) {
  const primaryPage = getPrimaryPage(page);
  const item = APP_NAV.find(navItem => navItem.id === primaryPage) || APP_NAV[0];
  const PageIcon = item?.Icon || Sprout;
  const initial = displayName?.trim()?.charAt(0)?.toUpperCase() || 'G';

  return (
    <header className="mobile-app-bar" aria-label="Florivow app header">
      <NavLink to="/today" className="mobile-app-bar__home" aria-label="Florivow Today">
        <span className="mobile-app-bar__mark" aria-hidden="true"><PageIcon size={18} /></span>
        <span className="mobile-app-bar__copy"><small>Florivow</small><b>{item?.label || 'Today'}</b></span>
      </NavLink>
      <div className="mobile-app-bar__actions">
        <button type="button" className="mobile-dock-wallet mobile-app-bar__rewards" onClick={onOpenRewards} aria-label={`Open rewards wallet. ${coins ?? 0} petals.`}>
          <WalletCards size={18}/><span>{coins ?? 0}</span>
        </button>
        <NavLink to="/profile" className={`mobile-app-bar__avatar ${primaryPage === 'profile' ? 'is-active' : ''}`} aria-label="Open your profile">{initial}</NavLink>
      </div>
    </header>
  );
}

export default function DashboardShell({
  page, children, vitality, session, displayName, onLogout, onCreateAccount,
  coins, seeds, waterDrops, gardenGame, seenRewards, setSeenRewards, onNavigate,
}) {
  const now = useMinuteClock();
  const workspaceRef = useRef(null);
  const progressRef = useRef(null);
  const previousPageRef = useRef(page);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');
  const openRewardsWallet = () => window.dispatchEvent(new CustomEvent('florivow:open-reward-wallet'));
  const pageLabel = APP_NAV.find(item => item.id === page)?.label || APP_NAV.find(item => item.id === getPrimaryPage(page))?.label || 'Florivow';
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('florivow-sidebar-collapsed') === 'true'; }
    catch { return false; }
  });

  useEffect(() => {
    document.title = `${pageLabel} · Florivow`;
    setRouteAnnouncement(`${pageLabel} page opened`);
    if (previousPageRef.current !== page) {
      const frame = window.requestAnimationFrame(() => {
        const workspace = workspaceRef.current;
        const heading = workspace?.querySelector('h1');
        if (heading instanceof HTMLElement) {
          heading.setAttribute('tabindex', '-1');
          heading.focus({ preventScroll: true });
        } else workspaceRef.current?.focus({ preventScroll: true });
      });
      previousPageRef.current = page;
      return () => window.cancelAnimationFrame(frame);
    }
    previousPageRef.current = page;
    return undefined;
  }, [page, pageLabel]);

  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const syncViewport = () => {
      const height = Math.round(viewport?.height || window.innerHeight);
      const top = Math.round(viewport?.offsetTop || 0);
      root.style.setProperty('--florivow-viewport-height', `${height}px`);
      root.style.setProperty('--florivow-viewport-top', `${top}px`);
    };
    syncViewport();
    window.addEventListener('resize', syncViewport, { passive: true });
    viewport?.addEventListener('resize', syncViewport, { passive: true });
    viewport?.addEventListener('scroll', syncViewport, { passive: true });
    return () => {
      window.removeEventListener('resize', syncViewport);
      viewport?.removeEventListener('resize', syncViewport);
      viewport?.removeEventListener('scroll', syncViewport);
      root.style.removeProperty('--florivow-viewport-height');
      root.style.removeProperty('--florivow-viewport-top');
    };
  }, []);

  useEffect(() => {
    try { localStorage.setItem('florivow-sidebar-collapsed', String(sidebarCollapsed)); }
    catch { /* storage is optional */ }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || document.documentElement.dataset.reducedMotion === 'true'
      || isConstrainedDashboardDevice();
    let revealObserver;
    let mutationObserver;
    let revealFrame = 0;

    const registerRevealItems = () => {
      const items = [...workspace.querySelectorAll(DASHBOARD_REVEAL_SELECTOR)]
        .filter(node => !node.closest('[role="dialog"], [role="alertdialog"]'));
      items.forEach((node, index) => {
        if (node.dataset.dashboardRevealBound === 'true') return;
        node.dataset.dashboardRevealBound = 'true';
        node.classList.add('dashboard-reveal-item');
        node.style.setProperty('--dashboard-reveal-index', String(index % 9));
        if (reducedMotion) node.classList.add('is-dashboard-visible');
        else revealObserver?.observe(node);
      });
    };

    if (!reducedMotion) {
      revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-dashboard-visible');
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    }

    revealFrame = window.requestAnimationFrame(registerRevealItems);
    mutationObserver = new MutationObserver(() => {
      window.cancelAnimationFrame(revealFrame);
      revealFrame = window.requestAnimationFrame(registerRevealItems);
    });
    mutationObserver.observe(workspace, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(revealFrame);
      revealObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [page]);

  useEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace) return undefined;
    let frame = 0;
    const decorativeMotion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      && document.documentElement.dataset.reducedMotion !== 'true'
      && !isConstrainedDashboardDevice();
    const updateScrollEffects = () => {
      frame = 0;
      if (document.hidden) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressRef.current?.style.setProperty('transform', `scaleX(${progress})`);
      const shift = decorativeMotion ? Math.min(window.scrollY * .055, 54) : 0;
      workspace.style.setProperty('--dashboard-scroll-progress', String(progress));
      workspace.style.setProperty('--dashboard-scroll-shift', `${shift}px`);
      workspace.style.setProperty('--dashboard-scroll-shift-reverse', `${shift * -.55}px`);
    };
    const requestUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateScrollEffects);
    };
    updateScrollEffects();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
    };
  }, [page]);

  useEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace
      || !window.matchMedia('(pointer: fine)').matches
      || isConstrainedDashboardDevice()
      || document.documentElement.dataset.reducedMotion === 'true'
      || document.documentElement.dataset.highContrast === 'true') return undefined;
    let activeCard = null;
    let frame = 0;
    let latestEvent = null;

    const clearActiveCard = () => {
      if (!activeCard) return;
      activeCard.classList.remove('is-dashboard-pointer-active');
      activeCard.style.removeProperty('--dashboard-card-x');
      activeCard.style.removeProperty('--dashboard-card-y');
      activeCard.style.removeProperty('--dashboard-tilt-x');
      activeCard.style.removeProperty('--dashboard-tilt-y');
      activeCard = null;
    };

    const paintPointer = () => {
      frame = 0;
      const event = latestEvent;
      if (!event) return;
      const workspaceRect = workspace.getBoundingClientRect();
      workspace.style.setProperty('--dashboard-pointer-x', `${event.clientX - workspaceRect.left}px`);
      workspace.style.setProperty('--dashboard-pointer-y', `${event.clientY - workspaceRect.top}px`);
      workspace.classList.add('has-dashboard-pointer');

      const target = event.target instanceof Element ? event.target.closest(DASHBOARD_TILT_SELECTOR) : null;
      if (target !== activeCard) {
        clearActiveCard();
        activeCard = target;
        activeCard?.classList.add('is-dashboard-pointer-active');
      }
      if (!activeCard) return;
      const rect = activeCard.getBoundingClientRect();
      const x = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
      const y = Math.min(rect.height, Math.max(0, event.clientY - rect.top));
      const normalizedX = x / Math.max(rect.width, 1) - .5;
      const normalizedY = y / Math.max(rect.height, 1) - .5;
      activeCard.style.setProperty('--dashboard-card-x', `${x}px`);
      activeCard.style.setProperty('--dashboard-card-y', `${y}px`);
      activeCard.style.setProperty('--dashboard-tilt-x', `${normalizedY * -3.5}deg`);
      activeCard.style.setProperty('--dashboard-tilt-y', `${normalizedX * 4.5}deg`);
    };

    const handlePointerMove = event => {
      latestEvent = event;
      if (!frame) frame = window.requestAnimationFrame(paintPointer);
    };
    const handlePointerLeave = () => {
      latestEvent = null;
      window.cancelAnimationFrame(frame);
      frame = 0;
      workspace.classList.remove('has-dashboard-pointer');
      clearActiveCard();
    };

    workspace.addEventListener('pointermove', handlePointerMove, { passive: true });
    workspace.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      workspace.removeEventListener('pointermove', handlePointerMove);
      workspace.removeEventListener('pointerleave', handlePointerLeave);
      clearActiveCard();
    };
  }, [page]);

  const timeLabel = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(now);
  const dateLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(now);

  return (
    <div className="app-shell-lumora min-h-screen text-[#102117] lg:flex" data-page={getPrimaryPage(page)}>
      <a className="skip-link" href="#dashboard-main-content">Skip to main content</a>
      <p className="route-announcer" role="status" aria-live="polite" aria-atomic="true">{routeAnnouncement}</p>
      <aside className={`lumora-sidebar ${sidebarCollapsed ? 'is-collapsed' : ''} sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden p-4 text-white lg:flex`}>
        <div className="sidebar-brand-row relative z-10">
          <NavLink to="/today" onMouseEnter={() => preloadPage('today')} onFocus={() => preloadPage('today')} className="sidebar-brand flex min-w-0 items-center gap-3 text-left" title={sidebarCollapsed ? 'Florivow home' : undefined}>
            <span className="brand-spark"><Sprout size={28} /></span>
            <div className="sidebar-brand-copy min-w-0"><b className="block text-lg font-semibold tracking-[-.035em]">Florivow</b><p className="mt-0.5 text-xs font-semibold uppercase tracking-[.14em] text-white/45"><span>Mindful</span><span>Garden OS</span><span className="sr-only">Grow one day at a time</span></p></div>
          </NavLink>
          <button type="button" className="sidebar-collapse-button" onClick={() => setSidebarCollapsed(value => !value)} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {sidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
        </div>

        <div className="sidebar-clock relative z-10 mt-5 flex items-center justify-between" title={`${timeLabel} · ${dateLabel}`}>
          <div className="sidebar-clock-label flex items-center gap-3">
            <span className="sidebar-clock-icon"><Clock3 size={20} /></span>
            <span className="sidebar-clock-copy"><span>Local time</span><b>{timeLabel}</b></span>
          </div>
          <span className="sidebar-clock-date">{dateLabel}</span>
        </div>

        <nav aria-label="Main navigation" className="relative z-10 mt-6 flex-1 overflow-y-auto overflow-x-hidden pr-1">
          {NAV_GROUPS.map(group => (
            <div key={group.label} className="sidebar-nav-group">
              <p className="sidebar-group-label">{group.label}</p>
              <div className="space-y-1">
                {group.ids.map(id => {
                  const item = APP_NAV.find(navItem => navItem.id === id);
                  if (!item) return null;
                  const { path, Icon, label } = item;
                  return (
                    <NavLink
                      key={id}
                      to={path}
                      onMouseEnter={() => preloadPage(id)}
                      onFocus={() => preloadPage(id)}
                      title={sidebarCollapsed ? label : undefined}
                      aria-current={getPrimaryPage(page) === id ? 'page' : undefined}
                      className={`sidebar-nav-link ${getPrimaryPage(page) === id ? 'is-active' : ''}`}
                    >
                      <span className="sidebar-nav-icon"><Icon size={21} /></span><span className="sidebar-nav-text">{label}</span><ChevronRight size={15} className="sidebar-nav-arrow" />
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-botanical-decor sidebar-flower-garden relative z-10" aria-hidden="true">
          <div className="sidebar-flower-garden__copy">
            <span>Meadow in bloom</span>
            <b>Four quiet companions</b>
          </div>
          <div className="sidebar-flower-garden__art">
            <img src={sunflowerArtwork} alt="" loading="lazy" decoding="async" />
            <img src={lavenderArtwork} alt="" loading="lazy" decoding="async" />
            <img src={roseArtwork} alt="" loading="lazy" decoding="async" />
            <img src={cherryBlossomArtwork} alt="" loading="lazy" decoding="async" />
          </div>
        </div>

        <div className="relative z-10 mt-3 space-y-2.5">
          <div className="sidebar-vitality-card" title={`Garden vitality ${vitality}%`}>
            <div className="flex items-center justify-between"><div className="sidebar-vitality-copy"><p className="text-xs font-semibold uppercase tracking-[.12em] text-white/45">Garden vitality</p><b className="mt-1 block text-2xl font-semibold tracking-[-.05em]">{vitality}%</b></div><span className="vitality-leaf"><Leaf size={25} /></span></div>
            <div className="sidebar-vitality-track mt-3 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Garden vitality" aria-valuemin="0" aria-valuemax="100" aria-valuenow={vitality}><motion.div animate={{ width: `${vitality}%` }} className="h-full rounded-full bg-[#a9cf84]" /></div>
            <p className="sidebar-vitality-note mt-2.5 text-xs leading-5 text-white/50">Complete rituals to restore your garden.</p>
          </div>
          <div className="sidebar-user-card flex items-center gap-3 p-2.5">
            <span className="user-monogram">{displayName?.trim()?.charAt(0)?.toUpperCase() || 'G'}</span>
            <div className="sidebar-user-copy min-w-0 flex-1"><b className="block truncate text-sm font-semibold">{displayName || session?.name || 'Garden Keeper'}</b><p className="truncate text-xs text-white/45">{session?.demo ? 'Demo garden' : session?.email}</p></div>
            <button type="button" onClick={openRewardsWallet} className="sidebar-rewards-button" aria-label="Open rewards wallet" title="Rewards"><WalletCards size={18}/><span className="sr-only">Rewards</span></button>
            <button type="button" onClick={onLogout} className="lumora-icon-button lumora-icon-button--dark" aria-label="Log out" title="Log out"><LogOut size={19} /></button>
          </div>
        </div>
      </aside>
      <MobileAppBar page={page} displayName={displayName || session?.name} coins={coins} onOpenRewards={openRewardsWallet} />
      <main ref={workspaceRef} id="dashboard-main-content" tabIndex={-1} aria-label={`${pageLabel} workspace`} className="lumora-workspace relative min-w-0 flex-1 overflow-hidden pb-28 lg:pb-0">
        <div className="dashboard-scroll-progress" aria-hidden="true"><i ref={progressRef}/></div>
        <div className="dashboard-pointer-aura" aria-hidden="true"/>
        <div className="dashboard-ambient dashboard-ambient--one" aria-hidden="true"/>
        <div className="dashboard-ambient dashboard-ambient--two" aria-hidden="true"/>
        <div className="relative z-10">
          {session?.demo && <DemoGardenBanner onCreateAccount={onCreateAccount} />}
          <DataSafetyBanner session={session} onNavigate={onNavigate} />
          {children}
          <RewardWallet
            coins={coins}
            seeds={seeds}
            waterDrops={waterDrops}
            gardenGame={gardenGame}
            seenRewards={seenRewards}
            setSeenRewards={setSeenRewards}
            onNavigate={onNavigate}
          />
        </div>
      </main>
      <MobileNavigation page={page} />
    </div>
  );
}
