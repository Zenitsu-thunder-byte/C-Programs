import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  HardDrive,
  Laptop,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { checkCloudApiHealth, CLOUD_SYNC_CONFIGURED } from '../cloudConfig';
import { getCloudConflictKey } from '../cloudGarden';
import { downloadFlorivowExport } from '../profileSettings';
import { DATA_KEYS, getSessionDataScope, readScopedStorage } from '../storageScope';
import { activateFlorivowUpdate } from '../pwa';

function formatBackupDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export default function DataSafetyBanner({ session, onNavigate }) {
  const scope = getSessionDataScope(session);
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine);
  const [lastBackupAt, setLastBackupAt] = useState(() => readScopedStorage(scope, DATA_KEYS.lastBackupAt, null));
  const [open, setOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(() => typeof window === 'undefined' ? null : window.__florivowInstallPrompt || null);
  const [installed, setInstalled] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches);
  const [notice, setNotice] = useState('');
  const [cloudStatus, setCloudStatus] = useState(() => CLOUD_SYNC_CONFIGURED ? 'checking' : 'local-only');
  const [cloudSyncStatus, setCloudSyncStatus] = useState(() => session?.cloud ? (session.offlineRestored ? 'offline' : 'idle') : 'local-only');
  const [cloudSyncMessage, setCloudSyncMessage] = useState('');
  const [cloudRevision, setCloudRevision] = useState(() => session?.cloudRevision || '0');
  const [cloudConflictAvailable, setCloudConflictAvailable] = useState(false);
  const [updateReady, setUpdateReady] = useState(() => Boolean(typeof window !== 'undefined' && window.__florivowWaitingWorker));
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    if (!CLOUD_SYNC_CONFIGURED) return undefined;
    if (!online) {
      setCloudStatus('unavailable');
      return undefined;
    }
    setCloudStatus('checking');
    const controller = new AbortController();
    checkCloudApiHealth({ signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setCloudStatus(result.reachable ? 'available' : 'unavailable');
    });
    return () => controller.abort();
  }, [online]);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    const handleBackup = event => {
      if (event.detail?.scope !== scope) return;
      setLastBackupAt(event.detail.exportedAt);
      setNotice('Portable backup downloaded.');
    };
    const handleInstallPrompt = event => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstallAvailable = () => setInstallPrompt(window.__florivowInstallPrompt || null);
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    const handlePwaUpdate = () => setUpdateReady(true);
    const handleOfflineReady = () => setOfflineReady(true);
    const handleCloudSync = event => {
      if (event.detail?.scope !== scope) return;
      setCloudSyncStatus(event.detail.status || 'idle');
      setCloudSyncMessage(event.detail.message || '');
      if (event.detail.revision) setCloudRevision(event.detail.revision);
      if (event.detail.status === 'conflict') setCloudConflictAvailable(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('florivow:backup-created', handleBackup);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('florivow:install-available', handleInstallAvailable);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('florivow:installed', handleInstalled);
    window.addEventListener('florivow:pwa-update-ready', handlePwaUpdate);
    window.addEventListener('florivow:pwa-offline-ready', handleOfflineReady);
    window.addEventListener('florivow:cloud-sync-status', handleCloudSync);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('florivow:backup-created', handleBackup);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('florivow:install-available', handleInstallAvailable);
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('florivow:installed', handleInstalled);
      window.removeEventListener('florivow:pwa-update-ready', handlePwaUpdate);
      window.removeEventListener('florivow:pwa-offline-ready', handleOfflineReady);
      window.removeEventListener('florivow:cloud-sync-status', handleCloudSync);
    };
  }, [scope]);

  const backupLabel = useMemo(() => formatBackupDate(lastBackupAt), [lastBackupAt]);
  if (session?.demo) return null;

  const status = (() => {
    if (session?.cloud) {
      if (cloudSyncStatus === 'syncing') return { key: 'saving', label: 'Saving…', detail: 'Your latest changes are being sent to the cloud.', Icon: LoaderCircle };
      if (cloudSyncStatus === 'conflict') return { key: 'conflict', label: 'Action needed — sync conflict', detail: cloudSyncMessage || 'Your local copy is safe. Review both versions before continuing.', Icon: AlertTriangle };
      if (!online || cloudSyncStatus === 'offline') return { key: 'offline', label: 'Offline — changes stored safely', detail: 'Florivow will retry cloud sync when the connection returns.', Icon: WifiOff };
      if (cloudSyncStatus === 'synced') return { key: 'saved', label: 'Saved to cloud', detail: `Cloud revision ${cloudRevision || 'updated'} is current.`, Icon: CheckCircle2 };
      if (cloudStatus === 'unavailable') return { key: 'offline', label: 'Offline — changes stored safely', detail: 'The secure sync service cannot be reached. Your device copy remains safe.', Icon: WifiOff };
      return { key: 'ready', label: 'Cloud sync ready', detail: 'Changes are saved on this device and protected during cloud sync.', Icon: Cloud };
    }
    if (!online) return { key: 'offline', label: 'Offline — saved on this device', detail: 'Your garden remains available in this browser.', Icon: WifiOff };
    return { key: 'device', label: 'Saved on this device', detail: backupLabel ? `Latest portable backup: ${backupLabel}.` : 'Create a portable backup so browser clearing cannot remove your only copy.', Icon: HardDrive };
  })();

  const StatusIcon = status.Icon;

  const downloadBackup = () => {
    try {
      const payload = downloadFlorivowExport(session);
      setLastBackupAt(payload.exportedAt);
      setNotice('Portable backup downloaded.');
    } catch {
      setNotice('The backup could not be created in this browser.');
    }
  };

  const downloadConflictCopies = () => {
    try {
      const raw = window.localStorage.getItem(getCloudConflictKey(scope));
      if (!raw) throw new Error('No conflict copy is available.');
      const payload = JSON.parse(raw);
      const blob = new Blob([JSON.stringify({ format: 'florivow-cloud-conflict', exportedAt: new Date().toISOString(), ...payload }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `florivow-conflict-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setNotice('Local and cloud copies downloaded.');
    } catch {
      setNotice('No saved conflict copy could be downloaded.');
    }
  };

  const installApp = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice.catch(() => null);
      setNotice('Install request completed.');
    } catch {
      setNotice('Florivow could not open the install prompt.');
    } finally {
      setInstallPrompt(null);
      window.__florivowInstallPrompt = null;
    }
  };

  const updateApp = async () => {
    try {
      const started = await activateFlorivowUpdate();
      setNotice(started ? 'Updating Florivow…' : 'Florivow is already current.');
      if (!started) setUpdateReady(false);
    } catch {
      setNotice('The update could not be started. Reload once when your connection is stable.');
    }
  };

  return (
    <section className={`data-safety-banner is-compact-status is-${status.key}`} aria-label="Save status">
      <button type="button" className="data-save-status-chip" onClick={() => setOpen(value => !value)} aria-expanded={open}>
        <span className="data-save-status-icon" aria-hidden="true"><StatusIcon size={15}/></span>
        <b>{status.label}</b>
        <span className="data-save-status-caret" aria-hidden="true">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <aside className="data-save-status-popover" aria-label="Save and backup options">
          <header>
            <span><ShieldCheck size={18}/></span>
            <div><small>Save status</small><b>{status.label}</b></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close save status"><X size={16}/></button>
          </header>
          <p>{status.detail}</p>
          {offlineReady && <p className="data-save-status-notice">Essential screens are cached for a faster, more dependable return visit.</p>}
          {notice && <p className="data-save-status-notice" role="status" aria-live="polite">{notice}</p>}
          <div className="data-save-status-actions">
            <button type="button" onClick={downloadBackup}><Download size={15}/>{backupLabel ? 'Back up again' : 'Create backup'}</button>
            {cloudConflictAvailable && <button type="button" className="is-warning" onClick={downloadConflictCopies}><CloudOff size={15}/>Download both copies</button>}
            {updateReady && <button type="button" className="is-update" onClick={updateApp}><RefreshCw size={15}/>Update Florivow</button>}
            {installPrompt && !installed && <button type="button" onClick={installApp}><Laptop size={15}/>Install app</button>}
            <button type="button" className="is-secondary" onClick={() => { window.sessionStorage.setItem('florivow-profile-tab', 'data'); setOpen(false); onNavigate?.('profile'); }}><ShieldCheck size={15}/>Data & Privacy</button>
          </div>
          <small className="data-save-status-footnote">Technical controls, restore tools and privacy settings live in Profile.</small>
        </aside>
      )}
    </section>
  );
}
