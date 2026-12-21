import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Coins, Droplets, Menu, Sprout, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const RESOURCE_ICONS = {
  Petals: Coins,
  Water: Droplets,
  'Wild seeds': Sprout,
  Seeds: Sprout,
};

export function ResourceChip({ value, label, icon: Icon, emoji, onClick }) {
  const ResourceIcon = Icon || RESOURCE_ICONS[label];
  const resourceKey = label === 'Petals' ? 'petals' : label === 'Water' ? 'water' : 'seeds';
  const handleClick = () => {
    if (onClick) {
      onClick();
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('florivow:open-reward-wallet', { detail: { resource: resourceKey } }));
    }
  };

  return (
    <button type="button" className="resource-chip workspace-resource-chip" data-resource={resourceKey} aria-label={`${label}: ${value}. Open reward wallet.`} onClick={handleClick}>
      <span className="resource-emoji" aria-hidden="true">
        {ResourceIcon ? <ResourceIcon size={16} strokeWidth={2} /> : emoji}
      </span>
      <div>
        <motion.b
          key={`${label}-${value}`}
          className="resource-value font-plex"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 430, damping: 28 }}
        >{value}</motion.b>
        <p className="resource-label">{label}</p>
      </div>
    </button>
  );
}

export function ResourceBar({ coins, seeds, waterDrops, action, children, className = '' }) {
  const hasResources = coins !== undefined || seeds !== undefined || waterDrops !== undefined || children;
  if (!action && !hasResources) return null;

  return (
    <div className={`resource-row workspace-resource-bar ${className}`.trim()}>
      {action}
      {coins !== undefined && <ResourceChip value={coins} label="Petals" />}
      {waterDrops !== undefined && <ResourceChip value={waterDrops} label="Water" />}
      {seeds !== undefined && <ResourceChip value={seeds} label="Wild seeds" />}
      {children}
    </div>
  );
}

export function WorkspaceHeader({
  eyebrow = 'Virtual garden',
  title,
  subtitle,
  coins,
  seeds,
  waterDrops,
  action,
  maxWidth = 'dashboard-content-width',
  className = '',
}) {
  return (
    <header className={`lumora-topbar workspace-header ${className}`.trim()}>
      <div className={`lumora-topbar-inner workspace-header-inner ${maxWidth}`}>
        <div className="dashboard-heading-block workspace-heading-block">
          <p className="lumora-kicker">{eyebrow}</p>
          <h1 className="lumora-page-title" aria-label={typeof title === 'string' ? title : undefined}>
            {typeof title === 'string' ? title.trim().split(/\s+/).map((word, index) => (
              <span className="dashboard-title-word" style={{ '--dashboard-word-index': index }} aria-hidden="true" key={`${word}-${index}`}>
                <span>{word}</span>
              </span>
            )) : title}
          </h1>
          {subtitle && <p className="lumora-page-subtitle">{subtitle}</p>}
        </div>
        <ResourceBar coins={coins} seeds={seeds} waterDrops={waterDrops} action={action} />
      </div>
    </header>
  );
}

export function WorkspaceTabs({ links, active, label, compact = false, className = '' }) {
  return (
    <nav className={`garden-ecosystem-tabs workspace-section-tabs ${compact ? 'is-compact' : ''} ${className}`.trim()} aria-label={label}>
      {links.map(item => {
        const Icon = item.Icon;
        const isActive = active === item.id;
        const visibleLabel = compact && item.compactLabel ? item.compactLabel : item.label;
        return (
          <NavLink key={item.id} to={item.to} data-space={item.id} className={`garden-ecosystem-tab workspace-section-tab ${isActive ? 'is-active' : ''}`} aria-current={isActive ? 'page' : undefined}>
            <span><Icon size={17} strokeWidth={2.1} /></span>
            <div><b>{visibleLabel}</b>{item.note && <small>{item.note}</small>}</div>
          </NavLink>
        );
      })}
    </nav>
  );
}

export function WorkspacePage({ children, className = '', as: Component = 'main' }) {
  return <Component className={`workspace-page ${className}`.trim()}>{children}</Component>;
}

export function SectionCard({ children, className = '', as: Component = 'section' }) {
  return <Component className={`lumora-card workspace-section-card ${className}`.trim()}>{children}</Component>;
}

export function MetricCard({
  icon: Icon,
  value,
  label,
  note,
  badge,
  className = '',
  iconClassName = '',
}) {
  return (
    <SectionCard className={`workspace-metric-card ${className}`.trim()}>
      <div className="workspace-metric-card__top progress-metric-top">
        {Icon && <span className={iconClassName}><Icon size={19} /></span>}
        {badge}
      </div>
      <strong>{value}</strong>
      <b>{label}</b>
      {note && <p>{note}</p>}
    </SectionCard>
  );
}

export function EmptyState({
  icon: Icon,
  emoji,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
  compact = false,
}) {
  return (
    <div className={`workspace-empty-state ${compact ? 'is-compact' : ''} ${className}`.trim()}>
      <span className="workspace-empty-state__icon" aria-hidden="true">{Icon ? <Icon size={24} /> : emoji}</span>
      <div className="workspace-empty-state__copy">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {actionLabel && onAction && <button type="button" onClick={onAction}>{actionLabel}</button>}
    </div>
  );
}

export function ResponsiveDrawer({
  title,
  eyebrow,
  triggerLabel = 'Open details',
  icon: Icon = Menu,
  children,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const panelId = `${titleId}-panel`;
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    // Keep the opening element stable for cleanup; this is the safe equivalent of triggerRef.current?.focus().
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusableItems = () => [...(panelRef.current?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || [])];
    const frame = window.requestAnimationFrame(() => (focusableItems()[0] || panelRef.current)?.focus());
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusableItems();
      if (!items.length) {
        event.preventDefault();
        panelRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [open]);

  return (
    <>
      <div className={`workspace-responsive-drawer__inline ${className}`.trim()}>{children}</div>
      <button ref={triggerRef} type="button" className={`workspace-responsive-drawer__trigger ${className ? `${className}__trigger` : ''}`.trim()} aria-haspopup="dialog" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(true)}>
        <Icon size={17} />
        <span>{triggerLabel}</span>
      </button>
      {open && typeof document !== 'undefined' && createPortal(
        <div className="workspace-responsive-drawer__backdrop" role="presentation" onMouseDown={() => setOpen(false)}>
          <section ref={panelRef} id={panelId} tabIndex={-1} className="workspace-responsive-drawer__panel" role="dialog" aria-modal="true" aria-labelledby={titleId} onMouseDown={event => event.stopPropagation()}>
            <header>
              <div>{eyebrow && <small>{eyebrow}</small>}<h2 id={titleId}>{title}</h2></div>
              <button type="button" onClick={() => setOpen(false)} aria-label={`Close ${title}`}><X size={18} /></button>
            </header>
            <div className="workspace-responsive-drawer__content">{children}</div>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}
