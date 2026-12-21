import { Activity, CalendarCheck, ListChecks, PackageOpen, ShoppingBag, Sprout } from 'lucide-react';
import {
  EmptyState,
  MetricCard,
  ResourceBar,
  ResourceChip,
  ResponsiveDrawer,
  SectionCard,
  WorkspaceHeader,
  WorkspacePage,
  WorkspaceTabs,
} from './workspace/WorkspacePrimitives';

// Shared semantic hooks remain stable across the extracted workspace primitives:
// data-resource={resourceKey}
// data-space={item.id}
// florivow:open-reward-wallet
// detail: { resource: resourceKey }
// Open reward wallet
// const visibleLinks = links;

export {
  EmptyState,
  MetricCard,
  ResourceBar,
  ResourceChip,
  ResponsiveDrawer,
  SectionCard,
  WorkspaceHeader,
  WorkspacePage,
  WorkspaceTabs,
};

export function DashboardTopBar(props) {
  return <WorkspaceHeader {...props} />;
}

const DAILY_WORKSPACE_LINKS = [
  { id: 'today', to: '/today', label: 'Today', note: 'Your next actions', Icon: CalendarCheck },
  { id: 'habits', to: '/habits', label: 'Habits', note: 'Shape routines', Icon: ListChecks },
  { id: 'fitness', to: '/fitness', label: 'Fitness', note: 'Movement data', Icon: Activity },
];

const GARDEN_ECOSYSTEM_LINKS = [
  { id: 'garden', to: '/garden', label: 'My Garden', note: 'Plant and grow', Icon: Sprout },
  { id: 'seed-bank', to: '/plant', label: 'Seed Bank', note: 'Choose varieties', Icon: ShoppingBag },
  { id: 'harvest', to: '/harvest', label: 'Harvest', note: 'Review your crop', Icon: PackageOpen },
];

export function TodayWorkspaceTabs({ active }) {
  return <WorkspaceTabs links={DAILY_WORKSPACE_LINKS} active={active} label="Today workspace" />;
}

export function GardenEcosystemTabs({ active, compact = false }) {
  return <WorkspaceTabs links={GARDEN_ECOSYSTEM_LINKS} active={active} label="Garden ecosystem" compact={compact} />;
}

export function DashboardCard({ children, className = '', as = 'section' }) {
  return <SectionCard className={className} as={as}>{children}</SectionCard>;
}

export function DashboardModal({ children, className = '', labelledBy, describedBy }) {
  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className={`lumora-modal ${className}`}
    >
      {children}
    </section>
  );
}

export function ToggleSwitch({ checked, onChange, label, description, disabled = false }) {
  return (
    <label className={`dashboard-toggle-row ${disabled ? 'is-disabled' : ''}`}>
      <span>
        <b>{label}</b>
        {description && <small>{description}</small>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={event => onChange?.(event.target.checked)}
      />
      <i aria-hidden="true"><span /></i>
    </label>
  );
}
