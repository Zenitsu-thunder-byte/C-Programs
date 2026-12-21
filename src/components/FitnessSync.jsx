import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Apple, ArrowRight, Bike, Check, CloudDownload, Database, Download, Eye,
  FileJson, Flame, Footprints, HeartPulse, Info, Link2, MapPin, PersonStanding,
  RefreshCw, Route, ShieldAlert, ShieldCheck, Smartphone, Upload, Watch, X, Zap
} from 'lucide-react';
import { getLocalDateKey } from '../utils';
import { FITNESS_IMPORT_MAX_BYTES, validateFitnessImport } from '../fitnessValidation';
import { DashboardTopBar, EmptyState, SectionCard, TodayWorkspaceTabs, WorkspacePage } from './DashboardUI';
import { PROTECTED_RUN_REQUIRES_GPS, WATER_DROPS_PER_COMPLETION } from '../productConfig.js';

const providers = [
  {
    id: 'strava', name: 'Strava', Icon: Route, group: 'web', type: 'Web provider preview',
    description: 'Runs, rides, walks and workout duration. A production connection requires OAuth and a backend callback.',
    capabilities: ['Runs and walks', 'Duration and distance', 'Workout history'],
  },
  {
    id: 'fitbit', name: 'Fitbit', Icon: Watch, group: 'web', type: 'Web provider preview',
    description: 'Steps, distance, active minutes and heart-rate summaries. A production connection requires OAuth and secure token storage.',
    capabilities: ['Daily steps', 'Active minutes', 'Heart-rate summary'],
  },
  {
    id: 'health-connect', name: 'Health Connect', Icon: HeartPulse, group: 'mobile', type: 'Android app bridge',
    description: 'Android steps, exercise sessions, calories and sleep. Browsers cannot read Health Connect directly.',
    capabilities: ['Android activity', 'Exercise sessions', 'Health permissions'],
  },
  {
    id: 'apple-health', name: 'Apple Health', Icon: Apple, group: 'mobile', type: 'iPhone app bridge',
    description: 'Apple Watch and iPhone activity through HealthKit. This requires a native iOS application.',
    capabilities: ['Apple Watch workouts', 'Daily activity', 'HealthKit permissions'],
  },
];

const GPS_VERIFIED_ONLY_IDS = new Set(PROTECTED_RUN_REQUIRES_GPS ? ['run-30'] : []);

const createDemoSummary = today => ({
  date: today,
  steps: 7642,
  distanceKm: 5.8,
  activeMinutes: 47,
  calories: 418,
  restingHeartRate: 68,
  workouts: [
    { id: 'demo-run', type: 'Run', title: 'Morning easy run', duration: 32, distanceKm: 4.7, source: 'Demo Strava', time: '7:18 AM', date: today, verified: false, rewardEligible: false },
    { id: 'demo-walk', type: 'Walk', title: 'Campus walk', duration: 18, distanceKm: 1.1, source: 'Demo Fitbit', time: '1:42 PM', date: today, verified: false, rewardEligible: false },
  ],
  lastSyncedAt: new Date().toISOString(),
  verification: 'demo',
  dataTrust: 'preview-only',
  rewardEligible: false,
});

function Metric({ icon: Icon, value, label, note, source }) {
  return <div className="lumora-card p-5">
    <div className="flex items-start justify-between gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Icon size={19}/></span>
      {source && <span className="rounded-full bg-black/[.045] px-2.5 py-1 text-[11px] font-semibold text-black/45">{source}</span>}
    </div>
    <div className="mt-4 text-3xl font-semibold tracking-[-.04em]">{value}</div>
    <div className="mt-1 text-sm font-semibold">{label}</div>
    <div className="mt-1 text-[13px] leading-5 text-black/45">{note}</div>
  </div>;
}

function ProviderSetupModal({ provider, enabled, onToggle, onClose }) {
  const modalRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const focusFrame = window.requestAnimationFrame(() => modalRef.current?.querySelector('button')?.focus());
    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...(modalRef.current?.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') || [])];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [onClose]);

  const mobileOnly = provider.group === 'mobile';
  const ProviderIcon = provider.Icon;
  return <div className="dashboard-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="provider-modal-title" className="lumora-modal w-full max-w-xl p-6 md:p-8">
      <div className="flex items-start justify-between gap-5">
        <div className="flex items-start gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-black/[.045] text-emerald-800"><ProviderIcon size={25}/></span>
          <div><p className="lumora-kicker">Connection details</p><h2 id="provider-modal-title" className="mt-1 text-3xl font-semibold tracking-[-.045em]">{provider.name}</h2><p className="mt-2 text-sm leading-6 text-black/50">{provider.type}</p></div>
        </div>
        <button type="button" onClick={onClose} className="lumora-icon-button" aria-label="Close setup"><X size={18}/></button>
      </div>

      <div className={`mt-6 rounded-2xl p-4 ${mobileOnly ? 'bg-amber-50 text-amber-950' : 'bg-sky-50 text-sky-950'}`}>
        <div className="flex gap-3"><Info size={19} className="mt-0.5 shrink-0"/><div><b className="text-sm">{mobileOnly ? 'Native application required' : 'Prototype preview—not a live account connection'}</b><p className="mt-1 text-[13px] leading-5 opacity-75">{provider.description}</p></div></div>
      </div>

      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-[.12em] text-black/35">Data this integration could provide</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">{provider.capabilities.map(item => <div key={item} className="rounded-xl bg-black/[.035] px-3 py-3 text-[13px] font-semibold text-black/60"><Check size={15} className="mb-2 text-emerald-700"/>{item}</div>)}</div>
      </div>

      <div className="mt-6 rounded-2xl border border-black/10 p-4">
        <div className="flex items-start gap-3"><ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-700"/><div><b className="text-sm">Rewards stay protected</b><p className="mt-1 text-[13px] leading-5 text-black/50">Only a signed, backend-verified provider response can complete missions. Preview connections, demo syncs, and imported files never award petals, seeds, or water.</p></div></div>
      </div>

      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className="lumora-secondary-button">Close</button>
        {!mobileOnly && <button type="button" onClick={() => { onToggle(); onClose(); }} className={enabled ? 'lumora-secondary-button' : 'lumora-primary-button'}>{enabled ? 'Disable preview' : 'Enable prototype preview'}<ArrowRight size={16}/></button>}
      </div>
    </section>
  </div>;
}

export default function FitnessSync({ connections, setConnections, fitnessData, setFitnessData, activities, setActivities, setCoins, setWaterDrops }) {
  const [syncing, setSyncing] = useState(false);
  const [importNotice, setImportNotice] = useState(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const fileRef = useRef(null);
  const activitiesRef = useRef(activities);
  const autoCompletionLocksRef = useRef(new Set());
  activitiesRef.current = activities;
  const today = getLocalDateKey();
  const previewEnabledCount = providers.filter(provider => provider.group === 'web' && Boolean(connections[provider.id])).length;
  const webProviders = providers.filter(provider => provider.group === 'web');
  const mobileProviders = providers.filter(provider => provider.group === 'mobile');
  const hasFitnessData = Boolean(fitnessData?.lastSyncedAt || Number(fitnessData?.steps || 0) > 0 || fitnessData?.workouts?.length);

  const autoCompleted = useMemo(() => activities.filter(activity => activity.syncSource && activity.completedDate === today).length, [activities, today]);
  const trustLabel = fitnessData?.verification === 'provider-verified' && fitnessData?.rewardEligible ? 'Verified provider' : fitnessData?.verification === 'unverified-import' ? 'Imported preview' : fitnessData?.verification === 'demo' ? 'Demo preview' : 'No data';

  const toggleProviderPreview = provider => {
    if (provider.group !== 'web') return;
    setConnections(current => ({ ...current, [provider.id]: !current[provider.id] }));
    setImportNotice({
      type: 'info',
      text: connections[provider.id]
        ? `${provider.name} prototype preview disabled.`
        : `${provider.name} prototype preview enabled. No real account was connected and no OAuth token was created.`,
    });
  };

  const applyAutoCompletion = summary => {
    if (summary?.verification !== 'provider-verified' || summary?.rewardEligible !== true || summary?.date !== today) return false;
    let rewardTotal = 0;
    let waterEarned = 0;
    let changed = false;
    const nextActivities = activitiesRef.current.map(activity => {
      if (activity.completedDate === today || GPS_VERIFIED_ONLY_IDS.has(activity.id)) return activity;
      const completionKey = `${activity.id}:${today}`;
      if (autoCompletionLocksRef.current.has(completionKey)) return activity;
      const title = activity.title.toLowerCase();
      let matched = false;
      let source = null;
      if (title.includes('run') && summary.workouts.some(workout => workout.type === 'Run' && workout.duration >= Math.max(20, activity.duration || 0))) {
        matched = true; source = 'Strava';
      } else if (title.includes('walk') && (summary.steps >= 5000 || summary.workouts.some(workout => workout.type === 'Walk'))) {
        matched = true; source = 'Fitbit';
      } else if ((title.includes('strength') || title.includes('workout')) && summary.workouts.some(workout => workout.duration >= 20)) {
        matched = true; source = 'Fitness sync';
      }
      if (!matched) return activity;
      autoCompletionLocksRef.current.add(completionKey);
      rewardTotal += Math.max(4, Math.round((activity.reward || 10) / 2));
      waterEarned += WATER_DROPS_PER_COMPLETION;
      changed = true;
      return { ...activity, completedDate: today, completionHistory: [...new Set([...(activity.completionHistory || []), today])], syncSource: source, totalCompletions: (activity.totalCompletions || 0) + 1 };
    });

    if (!changed) return false;
    activitiesRef.current = nextActivities;
    setActivities(nextActivities);
    if (rewardTotal > 0) setCoins(value => value + rewardTotal);
    if (waterEarned > 0) setWaterDrops(value => value + waterEarned);
    return true;
  };

  const syncNow = () => {
    if (!previewEnabledCount) {
      setImportNotice({ type: 'error', text: 'Enable a Strava or Fitbit prototype preview before loading demo sync data.' });
      return;
    }
    setSyncing(true);
    window.setTimeout(() => {
      const summary = createDemoSummary(today);
      setFitnessData(summary);
      applyAutoCompletion(summary);
      setImportNotice({ type: 'info', text: 'Demo provider data loaded for preview. It cannot complete missions or award rewards.' });
      setSyncing(false);
    }, 750);
  };

  const importJson = event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const looksLikeJson = file.type === 'application/json' || file.name.toLowerCase().endsWith('.json');
    if (!looksLikeJson) { setImportNotice({ type: 'error', text: 'Choose a .json file.' }); return; }
    if (file.size > FITNESS_IMPORT_MAX_BYTES) { setImportNotice({ type: 'error', text: 'The JSON file is too large. Maximum size: 256 KB.' }); return; }

    const reader = new FileReader();
    reader.onerror = () => setImportNotice({ type: 'error', text: 'The file could not be read.' });
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const summary = validateFitnessImport(parsed, today);
        setPendingImport({ summary, fileName: file.name, fileSize: file.size });
        setImportNotice({ type: 'info', text: 'File validated. Review the summary below before loading it into the dashboard.' });
      } catch (error) {
        setPendingImport(null);
        setImportNotice({ type: 'error', text: error instanceof Error ? error.message : 'That file is not valid fitness JSON.' });
      }
    };
    reader.readAsText(file);
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    setFitnessData(pendingImport.summary);
    applyAutoCompletion(pendingImport.summary);
    setImportNotice({ type: 'success', text: `Loaded ${pendingImport.summary.workouts.length} validated workout${pendingImport.summary.workouts.length === 1 ? '' : 's'} as preview data. Manual imports never award rewards.` });
    setPendingImport(null);
  };

  const downloadExample = () => {
    const example = {
      date: today,
      steps: 6400,
      distanceKm: 4.6,
      activeMinutes: 38,
      calories: 320,
      restingHeartRate: 67,
      workouts: [{ id: 'sample-walk-1', type: 'Walk', title: 'Evening walk', duration: 28, distanceKm: 2.4, date: today, source: 'Sample export', time: '6:15 PM' }],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(example, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'florivow-fitness-import-example.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const lastSync = fitnessData?.lastSyncedAt
    ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric' }).format(new Date(fitnessData.lastSyncedAt))
    : 'Never';

  return <>
    <DashboardTopBar
      eyebrow="Fitness sync center"
      title="Let movement water the garden."
      subtitle="Preview movement data clearly. Demo connections and imports never award protected rewards."
      action={<button type="button" onClick={syncNow} disabled={syncing || previewEnabledCount === 0} className="lumora-primary-button disabled:cursor-not-allowed disabled:opacity-40"><RefreshCw size={18} className={syncing ? 'animate-spin' : ''}/>{syncing ? 'Loading preview…' : 'Load demo sync'}</button>}
    />

    <WorkspacePage as="section" className="fitness-page lumora-page-grid max-w-7xl space-y-8 p-5 md:p-10">
      <TodayWorkspaceTabs active="fitness" />
      <section className="fitness-provider-section">
        <div className="fitness-section-heading"><div><p className="lumora-kicker">Connection paths</p><h2>Choose a preview source</h2><p>Web previews can load sample data. Mobile health sources remain clearly labelled as future app bridges.</p></div></div>
        <div className="fitness-provider-groups">
          {[{ id: 'web', label: 'Available in this preview', note: 'Review a provider, enable its prototype, then load sample activity.', items: webProviders }, { id: 'mobile', label: 'Requires a mobile app', note: 'These sources cannot be read securely by a normal browser.', items: mobileProviders }].map(group => <section key={group.id} className={`fitness-provider-group is-${group.id}`}>
            <header><div><b>{group.label}</b><p>{group.note}</p></div><span>{group.items.length}</span></header>
            <div>{group.items.map(provider => {
              const enabled = provider.group === 'web' && Boolean(connections[provider.id]);
              const ProviderIcon = provider.Icon;
              return <motion.article whileHover={{ y: -2 }} key={provider.id} className="lumora-card fitness-provider-card">
                <div className="fitness-provider-card__top"><span><ProviderIcon size={23}/></span><em className={enabled ? 'is-enabled' : provider.group === 'mobile' ? 'is-mobile' : ''}>{enabled ? 'Preview enabled' : provider.group === 'mobile' ? 'Mobile app needed' : 'Prototype only'}</em></div>
                <div><small>{provider.type}</small><h3>{provider.name}</h3><p>{provider.description}</p></div>
                <button type="button" onClick={() => setSelectedProvider(provider)} className="lumora-secondary-button">{provider.group === 'mobile' ? <Smartphone size={17}/> : enabled ? <Eye size={17}/> : <Link2 size={17}/>} {provider.group === 'mobile' ? 'Requirements' : enabled ? 'Manage preview' : 'Review setup'}</button>
              </motion.article>;
            })}</div>
          </section>)}
        </div>
      </section>

      {hasFitnessData ? <>
      <div className="grid gap-4 lg:grid-cols-[1.55fr_.8fr]">
        <div className="lumora-feature-card p-7 text-white md:p-9">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#cbe9a8]">Today from your devices</p><h2 className="mt-2 text-3xl font-semibold tracking-[-.045em]">Activity snapshot</h2><p className="mt-2 text-sm text-white/55">Last loaded: {lastSync}</p></div><div className="space-y-2 text-sm sm:text-right"><div className="rounded-xl bg-white/[.07] px-4 py-3"><b>{autoCompleted}</b> verified activities auto-completed</div><div className="inline-flex rounded-full bg-white/[.08] px-3 py-1 text-[11px] font-semibold text-white/70">{trustLabel}</div></div></div>
          <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[[Footprints, fitnessData.steps || 0, 'Steps'], [MapPin, `${fitnessData.distanceKm || 0} km`, 'Distance'], [Zap, `${fitnessData.activeMinutes || 0} min`, 'Active'], [Flame, fitnessData.calories || 0, 'Calories']].map(([MetricIcon, value, label]) => <div key={label} className="rounded-2xl bg-white/[.07] p-4"><span className="text-[#d7edb3]"><MetricIcon size={23}/></span><div className="mt-3 text-2xl font-semibold">{value}</div><div className="text-[13px] text-white/45">{label} · {trustLabel}</div></div>)}
          </div>
          <div className="mt-7 space-y-3">{fitnessData.workouts?.length ? fitnessData.workouts.map(workout => { const WorkoutIcon = workout.type === 'Ride' ? Bike : workout.type === 'Run' ? Footprints : PersonStanding; return <div key={workout.id} className="flex items-center gap-4 rounded-2xl bg-white/[.07] p-4"><span className="grid h-12 w-12 place-items-center rounded-xl bg-[#d7edb3] text-[#183C2C]"><WorkoutIcon size={22}/></span><div className="min-w-0 flex-1"><b className="block truncate font-semibold">{workout.title || workout.type}</b><span className="text-[13px] text-white/45">{workout.source || 'Fitness data'} · {workout.time || 'Today'} · preview</span></div><div className="text-right"><b className="font-semibold">{workout.duration ?? workout.durationMinutes ?? 0} min</b><p className="text-[13px] text-white/45">{workout.distanceKm || 0} km</p></div></div>; }) : <div className="rounded-2xl border border-dashed border-white/15 py-12 text-center text-sm text-white/45">Enable a preview or import a file to inspect activity data.</div>}</div>
        </div>

        <div className="space-y-4">
          <Metric icon={Footprints} value={(fitnessData.steps || 0).toLocaleString()} label="Daily steps" note="A real integration would label the exact provider and sync time." source={trustLabel}/>
          <Metric icon={HeartPulse} value={fitnessData.restingHeartRate ? `${fitnessData.restingHeartRate} bpm` : '—'} label="Resting heart rate" note="Informational summary only—not medical advice." source={trustLabel}/>
          <div className="lumora-card p-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-700"><Zap size={19}/></span><div><b className="font-semibold">Trust rules</b><p className="text-[13px] text-black/40">What may complete a mission</p></div></div><div className="mt-4 space-y-2 text-sm leading-6 text-black/55"><p className="flex items-center gap-2"><MapPin size={15}/> GPS-protected runs → Florivow tracker only</p><p className="flex items-center gap-2"><Eye size={15}/> Demo and imported data → preview only</p><p className="flex items-center gap-2"><Check size={15}/> Signed backend response → automation eligible</p></div></div>
        </div>
      </div>

      </> : <SectionCard className="fitness-first-preview">
        <EmptyState icon={Footprints} title="No activity preview loaded" description="Enable a web preview or import a JSON sample when you want to inspect how movement data would appear. Preview data never earns protected rewards." actionLabel="Review Strava setup" onAction={()=>setSelectedProvider(webProviders[0])} />
      </SectionCard>}

      <div className="lumora-card p-6 md:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"><div><div className="flex items-center gap-3"><Upload className="text-emerald-700"/><h2 className="text-2xl font-semibold tracking-[-.035em]">Import activity data</h2></div><p className="mt-2 max-w-2xl text-sm leading-6 text-black/50">Choose a JSON export, validate it, and review the summary before loading it. Imported data is always labelled as preview-only.</p><p className="mt-3 flex max-w-2xl items-start gap-2 rounded-xl bg-amber-50 p-3 text-[13px] font-semibold leading-5 text-amber-950"><ShieldAlert size={16} className="mt-0.5 shrink-0"/>A manually editable file cannot prove authenticity, so it can never grant petals, seeds, water, or mission completion.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={downloadExample} className="lumora-secondary-button"><Download size={17}/> Example JSON</button><button type="button" onClick={() => fileRef.current?.click()} className="lumora-primary-button"><CloudDownload size={17}/> Choose JSON</button><input ref={fileRef} onChange={importJson} type="file" accept="application/json,.json" className="hidden"/></div></div>
        {importNotice && <div className={`mt-5 rounded-xl border p-4 text-sm font-semibold ${importNotice.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : importNotice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-sky-200 bg-sky-50 text-sky-800'}`}>{importNotice.text}</div>}

        {pendingImport && <section className="mt-5 rounded-2xl border border-black/10 bg-[#f7f7f8] p-5" aria-label="Import preview">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex items-start gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-emerald-700"><FileJson size={21}/></span><div><p className="text-sm font-semibold">{pendingImport.fileName}</p><p className="mt-1 text-[13px] text-black/45">{Math.max(1, Math.round(pendingImport.fileSize / 1024))} KB · validated locally</p></div></div><span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-800">Preview only</span></div>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">{[[pendingImport.summary.steps, 'Steps'], [`${pendingImport.summary.distanceKm} km`, 'Distance'], [`${pendingImport.summary.activeMinutes} min`, 'Active'], [pendingImport.summary.workouts.length, 'Workouts']].map(([value, label]) => <div key={label} className="rounded-xl bg-white p-3"><b className="text-lg font-semibold">{value}</b><p className="mt-1 text-[12px] text-black/40">{label}</p></div>)}</div>
          <div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" onClick={() => setPendingImport(null)} className="lumora-secondary-button">Cancel</button><button type="button" onClick={confirmImport} className="lumora-primary-button"><Database size={16}/> Load preview</button></div>
        </section>}
      </div>
    </WorkspacePage>

    {selectedProvider && <ProviderSetupModal provider={selectedProvider} enabled={Boolean(connections[selectedProvider.id])} onToggle={() => toggleProviderPreview(selectedProvider)} onClose={() => setSelectedProvider(null)}/>} 
  </>;
}
