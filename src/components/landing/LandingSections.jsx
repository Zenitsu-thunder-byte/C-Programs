import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Droplets,
  HelpCircle,
  Leaf,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Timer,
} from 'lucide-react';
import {
  FAQ_ITEMS,
  RETURN_WEEK,
  activateInteractiveSurface,
  features,
  releaseInteractiveSurface,
  setInteractivePointer,
  systems,
} from './landingData';

function RevealHeading({ lines, className = 'font-serif' }) {
  return (
    <h2 className={`${className} lumora-masked-heading`} data-reveal data-mask-reveal>
      {lines.map((line, index) => (
        <span className="lumora-title-line" key={index}>
          <span style={{ '--line-delay': `${index * 105}ms` }}>{line}</span>
        </span>
      ))}
    </h2>
  );
}

const DEMO_STEPS = [
  {
    label: 'Complete',
    title: 'Finish one real focus session',
    detail: 'The action is saved before any reward appears.',
  },
  {
    label: 'Earn',
    title: 'Receive one water drop',
    detail: 'A scarce reward makes the next choice meaningful.',
  },
  {
    label: 'Grow',
    title: 'Water the seed and see it change',
    detail: 'Your garden becomes a visible record of the work.',
  },
];

const SYSTEM_PRESENTATION = [
  {
    headline: 'The garden grows with real actions.',
    proof: 'Every action is verified, recorded, and protected.',
  },
  {
    headline: 'Every drop has a real receipt.',
    proof: 'Stored evidence connects each reward to completed work.',
  },
  {
    headline: 'Shortcuts never reach the garden.',
    proof: 'Clear boundaries keep progress honest and earned.',
  },
];

export default function LandingSections({ openAuth }) {
  const [demoStep, setDemoStep] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [activeWeek, setActiveWeek] = useState(4);
  const [activeSystem, setActiveSystem] = useState(0);

  const advanceDemo = () => setDemoStep(current => (current + 1) % DEMO_STEPS.length);
  const activeSystemItem = systems[activeSystem];
  const activeSystemPresentation = SYSTEM_PRESENTATION[activeSystem];

  return (
    <>
      <section id="demo" className="lumora-product-demo lumora-section" data-scroll-scene>
        <div className="lumora-shell">
          <div className="lumora-section-heading lumora-demo-heading">
            <div>
              <p className="lumora-kicker-public" data-reveal><span>01</span> Try the product loop</p>
              <RevealHeading lines={[<>One honest action.</>, <><em>One visible change.</em></>]} />
            </div>
            <p data-reveal>See the core Florivow experience before creating an account: complete a mission, earn water, and grow something that remembers the day.</p>
          </div>

          <div className="lumora-demo-layout">
            <div className="lumora-demo-copy" data-reveal>
              <div className="lumora-demo-status">
                <span><i /> Interactive preview</span>
                <b className="font-plex">0{demoStep + 1} / 03</b>
              </div>

              <div className="lumora-demo-steps" aria-label="Florivow product loop">
                {DEMO_STEPS.map((step, index) => {
                  const isActive = demoStep === index;
                  const isComplete = demoStep > index || (demoStep === 2 && index === 2);
                  return (
                    <button
                      type="button"
                      className={`lumora-demo-step ${isActive ? 'is-active' : ''} ${isComplete ? 'is-complete' : ''}`}
                      key={step.label}
                      onClick={() => setDemoStep(index)}
                      aria-pressed={isActive}
                    >
                      <span>{isComplete ? <Check size={13} strokeWidth={3} /> : `0${index + 1}`}</span>
                      <div><small>{step.label}</small><strong>{step.title}</strong><p>{step.detail}</p></div>
                    </button>
                  );
                })}
              </div>

              <button type="button" className="lumora-demo-primary" onClick={advanceDemo}>
                {demoStep === 0 && <><Timer size={17} /> Complete focus session</>}
                {demoStep === 1 && <><Droplets size={17} /> Water the wild seed</>}
                {demoStep === 2 && <><RotateCcw size={17} /> Replay the preview</>}
                <ArrowRight size={17} />
              </button>
              <p className="lumora-demo-note">Preview only. Nothing is stored until you create your garden.</p>
            </div>

            <div
              className={`lumora-app-preview stage-${demoStep}`}
              data-reveal
              onPointerEnter={activateInteractiveSurface}
              onPointerMove={setInteractivePointer}
              onPointerLeave={releaseInteractiveSurface}
            >
              <span className="lumora-preview-ambient" aria-hidden="true" />

              <header className="lumora-preview-toolbar">
                <div className="lumora-preview-brand">
                  <span><Leaf size={16} /></span>
                  <div><small>Florivow</small><strong>Today</strong></div>
                </div>
                <div className="lumora-preview-toolbar-status">
                  <i />
                  <span>{demoStep === 2 ? 'Growth recorded' : 'Garden ready'}</span>
                </div>
                <div className={`lumora-preview-water ${demoStep >= 1 ? 'has-water' : ''}`}>
                  <Droplets size={15} />
                  <span>{demoStep >= 1 ? '1 drop' : '0 drops'}</span>
                </div>
              </header>

              <div className="lumora-preview-main" aria-live="polite">
                <div className="lumora-preview-welcome">
                  <div>
                    <small>Sunday · your daily ritual</small>
                    <h3>Grow one real thing today.</h3>
                  </div>
                  <span className="lumora-preview-proof-pill"><ShieldCheck size={14} /> Verified action</span>
                </div>

                <div className={`lumora-preview-focus-card ${demoStep >= 1 ? 'is-complete' : ''}`}>
                  <div className="lumora-preview-focus-ring" aria-hidden="true">
                    <span>{demoStep >= 1 ? <Check size={18} strokeWidth={3} /> : '25'}</span>
                    <small>{demoStep >= 1 ? 'DONE' : 'MIN'}</small>
                  </div>
                  <div className="lumora-preview-focus-copy">
                    <span>Deep focus mission</span>
                    <strong>Code without distractions</strong>
                    <p>{demoStep >= 1 ? 'Session saved. Your reward is ready.' : 'One focused session unlocks one deliberate watering choice.'}</p>
                  </div>
                  <div className="lumora-preview-focus-state">
                    <i />
                    <span>{demoStep >= 1 ? 'Completed' : 'Ready'}</span>
                  </div>
                </div>

                <div className="lumora-preview-signal-row">
                  <div className={`lumora-preview-signal ${demoStep >= 1 ? 'is-earned' : ''}`}>
                    <span><Droplets size={17} /></span>
                    <div><small>Reward</small><strong>{demoStep >= 1 ? 'Water earned' : 'Locked until completion'}</strong></div>
                  </div>
                  <div className={`lumora-preview-signal ${demoStep >= 1 ? 'is-earned' : ''}`}>
                    <span><ShieldCheck size={17} /></span>
                    <div><small>Evidence</small><strong>{demoStep >= 1 ? 'Activity stored' : 'Waiting for action'}</strong></div>
                  </div>
                </div>

                <div className={`lumora-preview-garden stage-${demoStep}`}>
                  <div className="lumora-preview-garden-copy">
                    <span className="lumora-preview-plot-tag"><Sprout size={13} /> Plot 01</span>
                    <small>Your first living record</small>
                    <strong>{demoStep === 2 ? 'A new sprout remembers today.' : demoStep === 1 ? 'Your water drop is ready.' : 'A wild seed is waiting for you.'}</strong>
                    <p>{demoStep === 2 ? 'Tomorrow begins with proof that you showed up.' : demoStep === 1 ? 'Spend it on the seed that matters most.' : 'Complete the mission to wake the garden.'}</p>
                  </div>

                  <div className="lumora-preview-garden-media" aria-hidden="true">
                    <img
                      className="lumora-preview-garden-image lumora-preview-garden-image--seed"
                      src="/florivow-growth-seed-v2.webp"
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                    <img
                      className="lumora-preview-garden-image lumora-preview-garden-image--sprout"
                      src="/florivow-growth-sprout-v2.webp"
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="lumora-preview-garden-light" />
                    <span className="lumora-preview-water-ripple" />
                    <span className="lumora-preview-garden-vignette" />
                  </div>

                  <div className="lumora-preview-growth-meter">
                    <span>Growth signal</span>
                    <div><i /></div>
                    <b>{demoStep === 2 ? 'Sprouted' : demoStep === 1 ? 'Water ready' : 'Seed stage'}</b>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="lumora-return-story lumora-return-story--compact" data-scroll-scene>
        <div className="lumora-shell">
          <article className="lumora-return-card">
            <div className="lumora-return-copy">
              <p className="lumora-kicker-public" data-reveal><span>02</span> Made for imperfect weeks</p>
              <RevealHeading lines={[<>Miss a day.</>, <><em>Keep the story.</em></>]} />
              <p data-reveal>Florivow never deletes earned progress. Pause when life gets busy, then continue with one honest action.</p>
              <div className="lumora-return-chips" data-reveal><span>No streak reset</span><span>No red warnings</span><span>No shame loop</span></div>
            </div>
            <div className="lumora-return-visual" data-reveal>
              <img
                className="lumora-return-photo"
                src="/florivow-return-ugc-v2.webp"
                alt="A student returning to Florivow with a living garden on their phone"
                loading="lazy"
                decoding="async"
              />
              <div className="lumora-week-heading">
                <div><span>A real week</span><small>4 honest actions recorded</small></div>
                <b>Progress continues</b>
              </div>
              <div className="lumora-week-strip" role="list" aria-label="Interactive example week of habit consistency">
                <div className="lumora-week-line" aria-hidden="true" />
                {RETURN_WEEK.map((item, index) => (
                  <button
                    type="button"
                    className={`lumora-week-day ${item.state} ${activeWeek === index ? 'is-selected' : ''}`}
                    key={item.day}
                    aria-label={`${item.day}: ${item.label}. ${item.detail}`}
                    aria-pressed={activeWeek === index}
                    onClick={() => setActiveWeek(index)}
                  >
                    <span className="lumora-week-day-name">{item.day}</span>
                    <span className="lumora-week-marker" aria-hidden="true">
                      <i>
                        {item.state === 'done' && <Check size={12} strokeWidth={3} />}
                        {item.state === 'paused' && <span>–</span>}
                        {item.state === 'today' && <Sprout size={12} strokeWidth={2.4} />}
                      </i>
                    </span>
                    <b>{item.label}</b>
                  </button>
                ))}
              </div>
              <div className="lumora-return-outcome" aria-live="polite">
                <span className="lumora-return-sprout"><Sprout size={22} /></span>
                <div className="lumora-return-outcome-copy">
                  <small>{RETURN_WEEK[activeWeek].day} · {RETURN_WEEK[activeWeek].label}</small>
                  <strong>{RETURN_WEEK[activeWeek].detail}</strong>
                </div>
                <button type="button" className="lumora-return-cta" onClick={() => openAuth('signup')} aria-label="Start growing">
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section id="system" className="lumora-system-proof lumora-section" data-scroll-scene>
        <span id="features" className="lumora-anchor-target" aria-hidden="true" />
        <div className="lumora-shell">
          <div className="lumora-section-heading">
            <div>
              <p className="lumora-kicker-public" data-reveal><span>03</span> System and safeguards</p>
              <RevealHeading lines={[<>A simple loop.</>, <><em>Protected from fake progress.</em></>]} />
            </div>
            <p data-reveal>Each stage of the garden is connected to a clear product boundary, so rewards stay understandable and earned.</p>
          </div>

          <div className="lumora-system-proof-grid">
            <div className="lumora-system-visual" data-reveal>
              <img src={activeSystemItem.image} alt={activeSystemItem.alt} loading="lazy" decoding="async" />
              <div className="lumora-system-visual-shade" />
              <div className="lumora-system-visual-top">
                <span><Sprout size={14} /> {activeSystemItem.tag}</span>
                <b className="font-plex">{activeSystemItem.no} / 03</b>
              </div>
              <div className="lumora-system-visual-copy">
                <h3>{activeSystemPresentation.headline}</h3>
              </div>
              <div className="lumora-system-visual-proof">
                <ShieldCheck size={16} />
                <span>{activeSystemPresentation.proof}</span>
              </div>
            </div>

            <div className="lumora-system-list">
              {systems.slice(0, 3).map((item, index) => {
                const isActive = activeSystem === index;
                const guard = features[index];
                const GuardIcon = guard.Icon;
                return (
                  <button
                    type="button"
                    className={`lumora-system-row ${isActive ? 'is-active' : ''}`}
                    key={item.no}
                    data-reveal
                    data-card-reveal
                    style={{ '--reveal-delay': `${index * 90}ms` }}
                    aria-pressed={isActive}
                    onMouseEnter={() => setActiveSystem(index)}
                    onFocus={() => setActiveSystem(index)}
                    onClick={() => setActiveSystem(index)}
                  >
                    <span className="lumora-system-row-icon"><GuardIcon size={27} strokeWidth={1.8} /></span>
                    <div className="lumora-system-row-copy">
                      <span className="lumora-system-row-meta"><b className="font-plex">{item.no}</b><small>{guard.tag}</small></span>
                      <strong>{item.title}</strong>
                      <p>{item.copy}</p>
                    </div>
                    {isActive && <span className="lumora-system-active-pill"><i /> Active</span>}
                    <ArrowRight className="lumora-system-row-arrow" size={24} strokeWidth={1.8} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="lumora-faq lumora-faq--compact lumora-section" data-scroll-scene data-faq-scene>
        <div className="lumora-shell">
          <div className="lumora-section-heading lumora-faq-heading" data-faq-heading>
            <div className="lumora-faq-title-motion">
              <p className="lumora-kicker-public" data-reveal><span>04</span> Straight answers</p>
              <RevealHeading lines={[<>Before you</>, <><em>plant the first seed.</em></>]} />
            </div>
            <p data-reveal>Only the important boundaries: missed days, verified data, and where your progress is saved.</p>
          </div>

          <div className="lumora-faq-list" data-faq-list>
            {FAQ_ITEMS.slice(0, 3).map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <article
                  className={`lumora-faq-item ${isOpen ? 'is-open' : ''}`}
                  key={item.q}
                  data-faq-scroll-item
                  style={{ '--faq-index': index }}
                  onPointerEnter={activateInteractiveSurface}
                  onPointerMove={setInteractivePointer}
                  onPointerLeave={releaseInteractiveSurface}
                >
                  <button
                    type="button"
                    className="lumora-faq-trigger"
                    id={`lumora-faq-trigger-${index}`}
                    aria-expanded={isOpen}
                    aria-controls={`lumora-faq-panel-${index}`}
                    onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                  >
                    <span className="lumora-faq-icon"><HelpCircle size={18} /></span>
                    <span className="lumora-faq-question" data-question={item.q}>{item.q}</span>
                    <span className="lumora-faq-toggle" aria-hidden="true"><i />{isOpen ? '−' : '+'}</span>
                  </button>
                  <div
                    id={`lumora-faq-panel-${index}`}
                    role="region"
                    aria-labelledby={`lumora-faq-trigger-${index}`}
                    aria-hidden={!isOpen}
                    inert={isOpen ? undefined : ''}
                    className="lumora-faq-answer"
                  >
                    <div><p>{item.a}</p></div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
