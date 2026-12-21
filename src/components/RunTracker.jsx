import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft, CheckCircle2, Circle, Crosshair, Footprints, Gauge, LocateFixed,
  Map, MapPin, Pause, Play, Radio, RotateCcw, ShieldCheck, Smartphone,
  Square, TimerReset, Wifi, X
} from 'lucide-react';
import { DashboardTopBar, WorkspacePage } from './DashboardUI';
import { useAccessibleDialog } from '../hooks';

const toRad = value => value * Math.PI / 180;
const distanceMeters = (a, b) => {
  const earth = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return earth * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

const formatTime = seconds => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((value, index) => index === 0 ? String(value) : String(value).padStart(2, '0')).join(':');
};

function readSnapshot(storageKey) {
  if (!storageKey) return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey) || 'null');
    if (!parsed || parsed.version !== 1 || !['running', 'paused'].includes(parsed.status)) return null;
    return parsed;
  } catch { return null; }
}

function Metric({ icon: Icon, label, value, note }) {
  return <div className="lumora-card p-5">
    <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Icon size={19}/></span>
    <div className="mt-4 text-3xl font-semibold tracking-[-.04em]">{value}</div><div className="mt-1 text-sm font-semibold">{label}</div><div className="mt-1 text-[13px] leading-5 text-black/45">{note}</div>
  </div>;
}

function getGpsQuality(gpsState, accuracy, lastGpsAt) {
  if (gpsState === 'unsupported') return { label: 'Unsupported', tone: 'rose', detail: 'This browser has no location API.' };
  if (gpsState === 'denied') return { label: 'Permission needed', tone: 'rose', detail: 'Precise location is blocked.' };
  if (gpsState === 'requesting') return { label: 'Finding signal', tone: 'amber', detail: 'Move outdoors and keep the phone still.' };
  if (gpsState !== 'connected' || !Number.isFinite(accuracy)) return { label: 'Waiting', tone: 'neutral', detail: 'No location sample received yet.' };
  const stale = !lastGpsAt || Date.now() - lastGpsAt > 15000;
  if (stale) return { label: 'Signal stale', tone: 'amber', detail: 'No recent GPS update.' };
  if (accuracy <= 12) return { label: 'Excellent', tone: 'emerald', detail: `Accurate to about ${Math.round(accuracy)} m.` };
  if (accuracy <= 25) return { label: 'Good', tone: 'emerald', detail: `Accurate to about ${Math.round(accuracy)} m.` };
  if (accuracy <= 45) return { label: 'Fair', tone: 'amber', detail: `Accurate to about ${Math.round(accuracy)} m.` };
  return { label: 'Poor', tone: 'rose', detail: `Accuracy is about ${Math.round(accuracy)} m; samples are filtered.` };
}

function RouteTrace({ points }) {
  const route = useMemo(() => {
    if (points.length < 2) return '';
    const width = 600;
    const height = 210;
    const pad = 22;
    const lats = points.map(point => point.latitude);
    const lons = points.map(point => point.longitude);
    const minLat = Math.min(...lats); const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons); const maxLon = Math.max(...lons);
    const latRange = Math.max(maxLat - minLat, 0.00001);
    const lonRange = Math.max(maxLon - minLon, 0.00001);
    return points.map(point => {
      const x = pad + ((point.longitude - minLon) / lonRange) * (width - pad * 2);
      const y = height - pad - ((point.latitude - minLat) / latRange) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }, [points]);

  return <div className="lumora-card overflow-hidden p-5 md:p-6">
    <div className="flex items-start justify-between gap-4"><div><p className="lumora-kicker">Local route trace</p><h2 className="mt-1 text-xl font-semibold tracking-[-.025em]">Movement shape</h2><p className="mt-1 text-[13px] leading-5 text-black/45">A privacy-friendly trace drawn from accepted GPS samples. No map service receives your coordinates.</p></div><Map size={21} className="text-emerald-700"/></div>
    <div className="mt-5 grid h-52 place-items-center overflow-hidden rounded-2xl bg-[#0c1710]">
      {route ? <svg viewBox="0 0 600 210" className="h-full w-full" role="img" aria-label={`Route trace from ${points.length} accepted points`}><defs><pattern id="routeGrid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="rgba(255,255,255,.045)" strokeWidth="1"/></pattern></defs><rect width="600" height="210" fill="url(#routeGrid)"/><polyline points={route} fill="none" stroke="#cde9a8" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><circle cx={route.split(' ')[0].split(',')[0]} cy={route.split(' ')[0].split(',')[1]} r="7" fill="#ffffff"/><circle cx={route.split(' ').at(-1).split(',')[0]} cy={route.split(' ').at(-1).split(',')[1]} r="9" fill="#74b96a" stroke="#dff2c6" strokeWidth="4"/></svg> : <div className="max-w-xs px-6 text-center"><Crosshair className="mx-auto text-white/30" size={28}/><p className="mt-3 text-sm font-semibold text-white/65">Your route appears after two accurate movement samples.</p><p className="mt-1 text-[13px] text-white/35">Move outdoors for the best result.</p></div>}
    </div>
  </div>;
}

export default function RunTracker({ onBack, onVerifiedComplete, onSaveRun, storageKey }) {
  const initialSnapshotRef = useRef(undefined);
  if (initialSnapshotRef.current === undefined) initialSnapshotRef.current = readSnapshot(storageKey);
  const snapshot = initialSnapshotRef.current;

  const [status, setStatus] = useState(snapshot ? 'paused' : 'idle');
  const [elapsed, setElapsed] = useState(snapshot?.elapsed || 0);
  const [movingSeconds, setMovingSeconds] = useState(snapshot?.movingSeconds || 0);
  const [distance, setDistance] = useState(snapshot?.distance || 0);
  const [points, setPoints] = useState(Array.isArray(snapshot?.points) ? snapshot.points : []);
  const [gpsState, setGpsState] = useState('waiting');
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [startedAt, setStartedAt] = useState(snapshot?.startedAt || null);
  const [latestAccuracy, setLatestAccuracy] = useState(Number.isFinite(snapshot?.latestAccuracy) ? snapshot.latestAccuracy : null);
  const [lastGpsAt, setLastGpsAt] = useState(snapshot?.lastGpsAt || null);
  const [acceptedPoints, setAcceptedPoints] = useState(snapshot?.acceptedPoints || 0);
  const [rejectedPoints, setRejectedPoints] = useState(snapshot?.rejectedPoints || 0);
  const [restoredNotice, setRestoredNotice] = useState(Boolean(snapshot));
  const [countdown, setCountdown] = useState(null);
  const [finishConfirm, setFinishConfirm] = useState(false);
  const finishDialogRef = useRef(null);
  const [wakeLockState, setWakeLockState] = useState('inactive');

  useAccessibleDialog({
    active: finishConfirm,
    containerRef: finishDialogRef,
    onClose: () => setFinishConfirm(false),
  });
  const watchId = useRef(null);
  const wakeLockRef = useRef(null);
  const statusRef = useRef(status);
  const previousPoint = useRef(null);
  const lastTick = useRef(Date.now());

  useEffect(() => { statusRef.current = status; }, [status]);

  const releaseWakeLock = useCallback(async () => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (lock) {
      try { await lock.release(); } catch { /* Already released. */ }
    }
    setWakeLockState('inactive');
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!('wakeLock' in navigator)) { setWakeLockState('unsupported'); return; }
    if (document.visibilityState !== 'visible' || wakeLockRef.current) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      wakeLockRef.current = lock;
      setWakeLockState('active');
      lock.addEventListener('release', () => {
        if (wakeLockRef.current === lock) wakeLockRef.current = null;
        setWakeLockState('inactive');
      }, { once: true });
    } catch { setWakeLockState('blocked'); }
  }, []);

  const clearGpsWatch = useCallback(() => {
    if (watchId.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    previousPoint.current = null;
  }, []);

  const startGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsState('unsupported');
      setError('This browser does not provide GPS access. Use Chrome or Safari on a phone for live route tracking.');
      return;
    }
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    setGpsState('requesting');
    watchId.current = navigator.geolocation.watchPosition(position => {
      const point = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        speed: position.coords.speed,
        timestamp: position.timestamp,
      };
      setGpsState('connected');
      setLatestAccuracy(point.accuracy);
      setLastGpsAt(Date.now());
      setError('');
      const previous = previousPoint.current;
      if (!previous) {
        if (point.accuracy <= 45 && statusRef.current === 'running') {
          setPoints(value => [...value.slice(-399), point]);
          setAcceptedPoints(value => value + 1);
        }
        previousPoint.current = point;
        return;
      }
      if (statusRef.current === 'running') {
        const segment = distanceMeters(previous, point);
        const seconds = Math.max(1, (point.timestamp - previous.timestamp) / 1000);
        const calculatedSpeed = segment / seconds;
        const accurateEnough = point.accuracy <= 45;
        const plausible = segment >= 1.5 && segment <= 120 && calculatedSpeed <= 8.5;
        if (accurateEnough && plausible) {
          setDistance(value => value + segment);
          if (calculatedSpeed >= 0.5) setMovingSeconds(value => value + Math.round(seconds));
          setPoints(value => [...value.slice(-399), point]);
          setAcceptedPoints(value => value + 1);
        } else {
          setRejectedPoints(value => value + 1);
        }
      }
      previousPoint.current = point;
    }, geolocationError => {
      setGpsState(geolocationError.code === 1 ? 'denied' : 'requesting');
      setError(geolocationError.code === 1 ? 'Location permission was denied. Allow precise location to verify the run.' : 'GPS signal is unavailable. Move outdoors, disable battery saver, and try again.');
    }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 });
  }, []);

  useEffect(() => {
    if (status === 'running') requestWakeLock();
    else releaseWakeLock();
  }, [releaseWakeLock, requestWakeLock, status]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && statusRef.current === 'running') requestWakeLock();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [requestWakeLock]);

  useEffect(() => {
    if (status !== 'running') return undefined;
    lastTick.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.max(1, Math.round((now - lastTick.current) / 1000));
      lastTick.current = now;
      setElapsed(value => value + delta);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (!storageKey) return;
    if (!['running', 'paused'].includes(status)) {
      window.localStorage.removeItem(storageKey);
      return;
    }
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        version: 1, status, elapsed, movingSeconds, distance,
        points: points.slice(-160), startedAt, latestAccuracy, lastGpsAt,
        acceptedPoints, rejectedPoints, savedAt: Date.now(),
      }));
    } catch { /* Tracking remains usable if storage is unavailable. */ }
  }, [acceptedPoints, distance, elapsed, lastGpsAt, latestAccuracy, movingSeconds, points, rejectedPoints, startedAt, status, storageKey]);

  useEffect(() => {
    if (countdown === null) return undefined;
    if (countdown === 0) {
      setCountdown(null);
      setRestoredNotice(false);
      setSummary(null);
      setStartedAt(new Date().toISOString());
      setStatus('running');
      startGps();
      return undefined;
    }
    const timer = window.setTimeout(() => setCountdown(value => value - 1), 850);
    return () => window.clearTimeout(timer);
  }, [countdown, startGps]);

  useEffect(() => () => {
    if (watchId.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId.current);
    releaseWakeLock();
  }, [releaseWakeLock]);

  const start = () => {
    if (countdown !== null) return;
    reset(false);
    setCountdown(3);
  };
  const pause = () => setStatus('paused');
  const resume = () => {
    lastTick.current = Date.now();
    if (gpsState !== 'connected' || watchId.current === null) startGps();
    setStatus('running');
    setRestoredNotice(false);
  };
  const reset = (clearSummary = true) => {
    clearGpsWatch();
    setStatus('idle'); setElapsed(0); setMovingSeconds(0); setDistance(0); setPoints([]);
    setGpsState('waiting'); setError(''); setStartedAt(null); setLatestAccuracy(null); setLastGpsAt(null);
    setAcceptedPoints(0); setRejectedPoints(0); setRestoredNotice(false); setCountdown(null); setFinishConfirm(false);
    if (clearSummary) setSummary(null);
    if (storageKey) window.localStorage.removeItem(storageKey);
  };

  const distanceKm = distance / 1000;
  const steps = Math.round(distance / 0.78);
  const pace = distanceKm > 0.05 ? elapsed / 60 / distanceKm : 0;
  const movingRatio = elapsed ? movingSeconds / elapsed : 0;
  const recentSignal = Boolean(lastGpsAt && Date.now() - lastGpsAt <= 15000);
  const verified = elapsed >= 30 * 60 && distanceKm >= 2 && movingRatio >= 0.6 && gpsState === 'connected' && recentSignal;
  const gpsQuality = getGpsQuality(gpsState, latestAccuracy, lastGpsAt);

  const finalizeStop = () => {
    setFinishConfirm(false);
    setStatus('finished');
    clearGpsWatch();
    const result = {
      id: `run-${Date.now()}`,
      type: 'Run',
      startedAt: startedAt || new Date(Date.now() - elapsed * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      durationMinutes: Math.round(elapsed / 60),
      movingMinutes: Math.round(movingSeconds / 60),
      distanceKm: Number(distanceKm.toFixed(2)),
      steps,
      averagePace: pace ? Number(pace.toFixed(2)) : null,
      source: 'Florivow GPS',
      verified,
      routePoints: points.length,
      acceptedPoints,
      rejectedPoints,
      finalAccuracyMeters: Number.isFinite(latestAccuracy) ? Math.round(latestAccuracy) : null,
      rewardEligible: verified,
    };
    const completion = verified ? onVerifiedComplete(result) : (onSaveRun?.(result), null);
    setSummary({ ...result, rewardGranted: Boolean(completion?.rewardGranted) });
    if (storageKey) window.localStorage.removeItem(storageKey);
  };

  const requestStop = () => {
    if (verified) finalizeStop();
    else setFinishConfirm(true);
  };

  const goalProgress = Math.min(100, Math.round((elapsed / 1800) * 100));
  const paceLabel = pace ? `${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, '0')} /km` : '—';
  const lastUpdateLabel = lastGpsAt ? `${Math.max(0, Math.round((Date.now() - lastGpsAt) / 1000))}s ago` : 'No sample';
  const toneClass = gpsQuality.tone === 'emerald' ? 'bg-emerald-400/15 text-emerald-200' : gpsQuality.tone === 'amber' ? 'bg-amber-300/15 text-amber-200' : gpsQuality.tone === 'rose' ? 'bg-rose-400/15 text-rose-200' : 'bg-white/[.08] text-white/65';

  return <div className="app-shell-lumora run-tracker-page min-h-screen">
    <DashboardTopBar
      eyebrow="Verified activity"
      title="30-minute run"
      subtitle="Your active run is checkpointed locally. Live GPS, movement quality, distance, and recent signal all contribute to verification."
      action={<button type="button" onClick={onBack} className="lumora-secondary-button"><ArrowLeft size={17}/> Today</button>}
    />

    <WorkspacePage className="lumora-page-grid run-tracker-workspace max-w-7xl space-y-6 p-5 md:p-10">
      {restoredNotice && <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900"><b>Run restored in paused state.</b> Time while this page was closed was not counted. Reconnect GPS and resume when ready.</div>}

      <section className="lumora-feature-card run-tracker-hero relative overflow-hidden p-7 md:p-10">
        {countdown !== null && <div className="absolute inset-0 z-20 grid place-items-center bg-[#07100a]/90 backdrop-blur-sm"><div className="text-center"><p className="text-sm font-semibold uppercase tracking-[.2em] text-white/45">Run starts in</p><div className="mt-3 text-8xl font-semibold tracking-[-.07em] text-[#d6edb3]">{countdown}</div><button type="button" onClick={() => setCountdown(null)} className="mt-5 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-white">Cancel</button></div></div>}
        <div className="run-tracker-hero-grid relative grid gap-8 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
          <div>
            <div className="run-tracker-badges flex flex-wrap gap-2"><span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${toneClass}`}><LocateFixed size={14}/>{gpsQuality.label}</span><span className="run-tracker-wake-badge inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold"><Smartphone size={14}/>{wakeLockState === 'active' ? 'Screen awake' : wakeLockState === 'unsupported' ? 'Wake Lock unavailable' : 'Screen lock may pause GPS'}</span></div>
            <p className="run-tracker-timer-label mt-7 text-sm font-semibold uppercase tracking-[.16em]">Elapsed time</p><div className="run-tracker-timer mt-2 font-mono text-6xl font-semibold tracking-[-.06em] sm:text-8xl">{formatTime(elapsed)}</div>
            <div className="run-tracker-progress mt-7 h-2.5 overflow-hidden rounded-full"><motion.div animate={{ width: `${goalProgress}%` }} className="h-full rounded-full"/></div><div className="run-tracker-progress-copy mt-2 flex justify-between text-[13px]"><span>30-minute target</span><span>{goalProgress}%</span></div>
          </div>
          <div className="run-tracker-requirements rounded-2xl p-6"><p className="text-sm font-semibold">Verification requirements</p><div className="mt-4 space-y-3 text-sm">{[[elapsed >= 1800, 'At least 30 minutes'], [distanceKm >= 2, 'At least 2 km'], [movingRatio >= .6, 'Movement detected for 60%'], [gpsState === 'connected' && recentSignal, 'Recent live GPS signal']].map(([ok, label]) => <div key={label} className={ok ? 'is-complete flex items-center gap-2' : 'flex items-center gap-2'}>{ok ? <CheckCircle2 size={16}/> : <Circle size={16}/>}<span>{label}</span></div>)}</div></div>
        </div>
      </section>

      {error && <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-950">{error}</div>}

      <section className="lumora-card run-tracker-controls p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {status === 'idle' && <button type="button" onClick={start} className="lumora-primary-button min-w-52 justify-center"><Play size={19} fill="currentColor"/> Start run</button>}
          {status === 'running' && <><button type="button" onClick={pause} className="inline-flex min-h-11 min-w-40 items-center justify-center gap-2 rounded-full bg-amber-300 px-6 py-3 font-semibold text-[#183C2C]"><Pause size={19}/> Pause</button><button type="button" onClick={requestStop} className="inline-flex min-h-11 min-w-40 items-center justify-center gap-2 rounded-full bg-rose-600 px-6 py-3 font-semibold text-white"><Square size={17} fill="currentColor"/> Finish</button></>}
          {status === 'paused' && <><button type="button" onClick={resume} className="lumora-primary-button min-w-40 justify-center"><Play size={19} fill="currentColor"/> Resume</button><button type="button" onClick={requestStop} className="inline-flex min-h-11 min-w-40 items-center justify-center gap-2 rounded-full bg-rose-600 px-6 py-3 font-semibold text-white"><Square size={17} fill="currentColor"/> Finish</button></>}
          {status === 'finished' && <button type="button" onClick={() => reset(true)} className="lumora-secondary-button min-w-48 justify-center"><RotateCcw size={19}/> Start another</button>}
        </div><p className="mt-4 text-center text-[13px] leading-5 text-black/45">The active run is saved locally every second. Closing the page restores it paused; time away is never counted.</p>
      </section>

      <section className="run-tracker-metrics grid grid-cols-2 gap-3 lg:grid-cols-4"><Metric icon={MapPin} label="Distance" value={`${distanceKm.toFixed(2)} km`} note="Accepted, plausible GPS segments"/><Metric icon={Footprints} label="Estimated steps" value={steps.toLocaleString()} note="Calculated from filtered distance"/><Metric icon={Gauge} label="Average pace" value={paceLabel} note="Elapsed pace across accepted distance"/><Metric icon={ShieldCheck} label="Verification" value={verified ? 'Ready' : 'Pending'} note={verified ? 'All four requirements met' : 'Finish requirements before stopping'}/></section>

      <div className="run-tracker-detail-grid grid gap-4 lg:grid-cols-[1fr_.7fr]">
        <RouteTrace points={points}/>
        <section className="lumora-card run-tracker-gps-card p-5 md:p-6">
          <div className="flex items-start justify-between gap-4"><div><p className="lumora-kicker">GPS quality</p><h2 className="mt-1 text-xl font-semibold tracking-[-.025em]">Live signal health</h2></div><Wifi size={21} className={gpsQuality.tone === 'emerald' ? 'text-emerald-700' : gpsQuality.tone === 'rose' ? 'text-rose-600' : 'text-amber-600'}/></div>
          <div className="mt-5 rounded-2xl bg-[#f5f5f7] p-4"><div className="flex items-center justify-between gap-4"><div><b className="text-lg font-semibold">{gpsQuality.label}</b><p className="mt-1 text-[13px] leading-5 text-black/45">{gpsQuality.detail}</p></div><Radio size={24} className="shrink-0 text-emerald-700"/></div></div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl border border-black/[.07] p-3"><dt className="text-[12px] text-black/40">Accuracy</dt><dd className="mt-1 font-semibold">{Number.isFinite(latestAccuracy) ? `${Math.round(latestAccuracy)} m` : '—'}</dd></div><div className="rounded-xl border border-black/[.07] p-3"><dt className="text-[12px] text-black/40">Last update</dt><dd className="mt-1 font-semibold">{lastUpdateLabel}</dd></div><div className="rounded-xl border border-black/[.07] p-3"><dt className="text-[12px] text-black/40">Accepted</dt><dd className="mt-1 font-semibold">{acceptedPoints} samples</dd></div><div className="rounded-xl border border-black/[.07] p-3"><dt className="text-[12px] text-black/40">Filtered out</dt><dd className="mt-1 font-semibold">{rejectedPoints} samples</dd></div></dl>
        </section>
      </div>

      {summary && <section className={`rounded-2xl border p-7 ${summary.verified ? 'border-emerald-300 bg-emerald-50' : 'border-amber-300 bg-amber-50'}`}><div className="flex items-start gap-4"><CheckCircle2 className={summary.verified ? 'text-emerald-600' : 'text-amber-600'} size={32}/><div><h2 className="text-2xl font-semibold tracking-[-.03em]">{summary.verified ? 'Run verified' : 'Run saved without verification'}</h2><p className="mt-2 text-sm leading-6 text-black/55">{summary.verified ? (summary.rewardGranted ? 'The Today mission was completed and 25 petals, 1 wild seed, and 1 water drop were added.' : 'The run was verified, but today’s GPS reward was already claimed, so no extra rewards were added.') : 'The activity was kept in your local progress, but it did not meet every verification requirement and received no protected rewards.'}</p><div className="mt-5 grid gap-2 text-sm sm:grid-cols-3"><b>{summary.durationMinutes} min duration</b><b>{summary.distanceKm} km distance</b><b>{summary.steps.toLocaleString()} steps</b></div></div></div></section>}
    </WorkspacePage>

    {finishConfirm && <div className="dashboard-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setFinishConfirm(false)}><section ref={finishDialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="finish-run-title" className="lumora-modal w-full max-w-lg p-6 md:p-8"><div className="flex items-start justify-between gap-5"><div><p className="lumora-kicker">Unverified finish</p><h2 id="finish-run-title" className="mt-1 text-3xl font-semibold tracking-[-.045em]">Save this run anyway?</h2></div><button type="button" onClick={() => setFinishConfirm(false)} className="lumora-icon-button" aria-label="Close"><X size={18}/></button></div><p className="mt-4 text-sm leading-6 text-black/55">This activity has not met all duration, distance, movement, and recent-GPS requirements. It can be saved as an unverified activity, but it will not complete the protected mission or grant rewards.</p><div className="mt-5 grid grid-cols-2 gap-2">{[[elapsed >= 1800, '30 minutes'], [distanceKm >= 2, '2 km'], [movingRatio >= .6, 'Movement'], [gpsState === 'connected' && recentSignal, 'Live GPS']].map(([ok, label]) => <div key={label} className={`rounded-xl p-3 text-sm font-semibold ${ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>{ok ? '✓' : '○'} {label}</div>)}</div><div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button type="button" onClick={() => setFinishConfirm(false)} className="lumora-secondary-button">Keep tracking</button><button type="button" onClick={finalizeStop} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-rose-600 px-5 py-3 font-semibold text-white"><TimerReset size={17}/> Save unverified</button></div></section></div>}
  </div>;
}
