import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, CircleDot, Menu, Sprout, X } from 'lucide-react';
import LogoMark from './LogoMark';
import { MENU_ITEMS } from './landingData';

export function OpeningLoader({ leaving }) {
  return (
    <div className={`lumora-page-loader ${leaving ? 'is-leaving' : ''}`} role="status" aria-label="Opening Florivow">
      <div className="lumora-loader-center">
        <div className="lumora-loader-brand"><LogoMark size={30} /><span>Florivow</span></div>
        <p>Small actions, grown with quiet intention.</p>
        <div className="lumora-loader-progress" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}

export function PublicHeader({ dateText, menuButtonRef, menuOpen, openAuth, openMenu, scrollToId, timeText }) {
  return (
    <header className="lumora-public-header">
      <div className="lumora-shell lumora-public-header-inner">
        <button type="button" className="lumora-public-brand" onClick={() => scrollToId('home')}><span><LogoMark size={20} /></span><b>Florivow</b></button>
        <nav className="lumora-public-nav" aria-label="Landing navigation">
          <button type="button" onClick={() => scrollToId('home')}>Home</button>
          <button type="button" onClick={() => scrollToId('demo')}>Live demo</button>
          <button type="button" onClick={() => scrollToId('system')}>System</button>
          <button type="button" onClick={() => scrollToId('faq')}>FAQ</button>
          <button type="button" onClick={() => openAuth('signin')}>Sign in</button>
        </nav>
        <div className="lumora-public-actions">
          <div className="lumora-clock-chip"><span>Local time</span><b className="font-plex">{timeText}</b><i>•</i><em>{dateText}</em></div>
          <button className="lumora-header-cta" type="button" onClick={() => openAuth('signup')}><Sprout size={15} />Start free</button>
          <button ref={menuButtonRef} type="button" className="lumora-menu-button" onClick={openMenu} aria-label="Open menu" aria-expanded={menuOpen} aria-controls="florivow-navigation-dialog"><Menu size={16} /><span>Menu</span></button>
        </div>
      </div>
    </header>
  );
}

export function MobileStartBar({ authOpen, openAuth }) {
  return (
    <div className="lumora-mobile-cta" aria-hidden={authOpen}>
      <div><small>Begin with one action</small><strong>Plant your first seed</strong></div>
      <button type="button" onClick={() => openAuth('signup')}>Start free</button>
    </div>
  );
}

export function LandingFooter({ openAuth, scrollToId }) {
  return (
    <footer className="lumora-public-footer" data-scroll-scene data-finale-scene>
      <div className="lumora-shell">
        <div className="lumora-footer-cta" data-finale-heading>
          <div>
            <p className="lumora-kicker-public" data-reveal>Begin with one honest action</p>
            <h2 className="font-serif lumora-masked-heading" data-reveal data-mask-reveal>
              <span className="lumora-title-line"><span style={{ '--line-delay': '0ms' }}>Plant one seed today.</span></span>
              <span className="lumora-title-line"><span style={{ '--line-delay': '105ms' }}>See your life bloom.</span></span>
            </h2>
          </div>
          <div data-reveal><p>No streak guilt. No fake progress. Just a garden that reflects the days you truly showed up.</p><button type="button" className="lumora-pill lumora-footer-button" onClick={() => openAuth('signup')}><Sprout size={18} /> Start your garden <ArrowRight size={16} /></button></div>
        </div>
        <div className="lumora-footer-links">
          <div className="lumora-footer-brand"><LogoMark /><b>Florivow</b></div>
          <div><span>Explore</span><button type="button" onClick={() => scrollToId('home')}>Home</button><button type="button" onClick={() => scrollToId('demo')}>Live demo</button><button type="button" onClick={() => scrollToId('system')}>System</button><button type="button" onClick={() => scrollToId('faq')}>FAQ</button></div>
          <div><span>Inside the app</span><button type="button" onClick={() => openAuth('signin')}>Today</button><button type="button" onClick={() => openAuth('signin')}>Garden</button><button type="button" onClick={() => openAuth('signin')}>Progress</button></div>
          <div><span>Start</span><button type="button" onClick={() => openAuth('signup')}>Create a garden</button><a href="/privacy.html">Privacy</a><a href="/account-deletion.html">Delete account</a><a href="/terms.html">Terms</a><a href="mailto:hello@florivow.app">hello@florivow.app</a></div>
        </div>
        <div className="lumora-footer-bottom"><span>© {new Date().getFullYear()} Florivow</span><span>Grow with intention</span><span>Small actions · Living growth</span></div>
      </div>
      <div className="lumora-footer-watermark" data-finale-watermark aria-hidden="true">FLORIVOW</div>
    </footer>
  );
}

export function NavigationOverlay({
  activeMenu,
  firstNavItemRef,
  menuOpen,
  navDialogRef,
  onActiveMenuChange,
  onClose,
  openAuth,
  reduceMotion,
  scrollToId,
  timeText,
}) {
  const activeItem = MENU_ITEMS[activeMenu];

  return (
    <div
      ref={navDialogRef}
      id="florivow-navigation-dialog"
      tabIndex={-1}
      inert={menuOpen ? undefined : ''}
      className={`lumora-nav-overlay ${menuOpen ? 'open' : ''}`}
      aria-hidden={!menuOpen}
      role="dialog"
      aria-modal="true"
      aria-label="Florivow navigation"
    >
      <div className="lumora-overlay-header">
        <div className="lumora-footer-brand"><LogoMark /><b>Florivow</b></div>
        <div className="lumora-overlay-header-note"><span>Explore</span><i aria-hidden="true" /><b>Grow with intention</b></div>
        <button type="button" onClick={onClose} aria-label="Close menu"><X /></button>
      </div>

      <div className="lumora-shell lumora-overlay-content">
        <div className="lumora-overlay-main">
          <div className="lumora-overlay-navigation">
            <p className="lumora-overlay-eyebrow"><span>Menu</span> Choose a chapter</p>
            <nav aria-label="Primary navigation">
              {MENU_ITEMS.map((item, index) => (
                <button
                  key={item.id}
                  ref={index === 0 ? firstNavItemRef : undefined}
                  type="button"
                  className={activeMenu === index ? 'is-active' : ''}
                  onPointerEnter={() => onActiveMenuChange(index)}
                  onFocus={() => onActiveMenuChange(index)}
                  onClick={() => scrollToId(item.id)}
                >
                  <b className="font-plex">{item.number}</b><span>{item.label}</span><small>{item.eyebrow}</small><ArrowUpRight size={20} />
                </button>
              ))}
            </nav>
          </div>

          <aside className="lumora-overlay-preview" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeItem.id}
                className="lumora-overlay-preview-media"
                initial={{ opacity: 0, scale: 1.025 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: .99 }}
                transition={{ duration: reduceMotion ? 0 : .35, ease: [0.16, 1, 0.3, 1] }}
              >
                <img src={activeItem.image} alt={activeItem.alt} decoding="async" />
                <div className="lumora-overlay-preview-shade" />
              </motion.div>
            </AnimatePresence>
            <div className="lumora-overlay-preview-top"><span>{activeItem.number} / 04</span><span>Florivow</span></div>
            <div className="lumora-overlay-preview-copy"><small>{activeItem.eyebrow}</small><h2>{activeItem.label}</h2><p>{activeItem.copy}</p></div>
          </aside>
        </div>

        <div className="lumora-overlay-footer">
          <div className="lumora-overlay-status"><CircleDot size={15} /><span>Garden ready</span><b>{timeText}</b></div>
          <p>One honest action is enough to begin.</p>
          <div className="lumora-overlay-actions">
            <button type="button" className="lumora-overlay-signin" onClick={() => openAuth('signin')}>Sign in</button>
            <button type="button" className="lumora-overlay-primary" onClick={() => openAuth('signup')}>Create my garden <ArrowRight size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
