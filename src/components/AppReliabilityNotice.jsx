import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudOff, RefreshCw, Wifi, X } from 'lucide-react';
import { activateFlorivowUpdate } from '../pwa';

const OFFLINE_READY_SEEN_KEY = 'florivow-offline-ready-seen-v77';

function safelyRead(key) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

function safelyWrite(key, value) {
  try { window.localStorage.setItem(key, value); } catch { /* Storage is optional. */ }
}

export default function AppReliabilityNotice() {
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine);
  const [reconnected, setReconnected] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [updateReady, setUpdateReady] = useState(() => Boolean(typeof window !== 'undefined' && window.__florivowWaitingWorker));
  const [dismissedUpdate, setDismissedUpdate] = useState(false);
  const reconnectTimerRef = useRef(0);
  const readyTimerRef = useRef(0);

  useEffect(() => {
    const handleOffline = () => {
      window.clearTimeout(reconnectTimerRef.current);
      setReconnected(false);
      setOnline(false);
    };
    const handleOnline = () => {
      setOnline(true);
      setReconnected(true);
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = window.setTimeout(() => setReconnected(false), 4500);
    };
    const handleUpdate = () => {
      setDismissedUpdate(false);
      setUpdateReady(true);
    };
    const handleOfflineReady = () => {
      if (safelyRead(OFFLINE_READY_SEEN_KEY)) return;
      safelyWrite(OFFLINE_READY_SEEN_KEY, 'true');
      setOfflineReady(true);
      window.clearTimeout(readyTimerRef.current);
      readyTimerRef.current = window.setTimeout(() => setOfflineReady(false), 5200);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener('florivow:pwa-update-ready', handleUpdate);
    window.addEventListener('florivow:pwa-offline-ready', handleOfflineReady);
    return () => {
      window.clearTimeout(reconnectTimerRef.current);
      window.clearTimeout(readyTimerRef.current);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('florivow:pwa-update-ready', handleUpdate);
      window.removeEventListener('florivow:pwa-offline-ready', handleOfflineReady);
    };
  }, []);

  const applyUpdate = async () => {
    const started = await activateFlorivowUpdate();
    if (!started) setUpdateReady(false);
  };

  let content = null;
  if (updateReady && !dismissedUpdate) {
    content = {
      key: 'update',
      Icon: RefreshCw,
      title: 'A fresh Florivow update is ready.',
      text: 'Your progress is already saved. Refresh once to use the newest version.',
      action: <button type="button" onClick={applyUpdate}>Update now</button>,
      dismiss: () => setDismissedUpdate(true),
    };
  } else if (!online) {
    content = {
      key: 'offline',
      Icon: CloudOff,
      title: 'You’re offline, but your saved garden still works.',
      text: 'Keep using Florivow. Cloud changes will retry safely when the connection returns.',
    };
  } else if (reconnected) {
    content = {
      key: 'online',
      Icon: Wifi,
      title: 'Back online.',
      text: 'Florivow is reconnecting and will sync any saved changes.',
    };
  } else if (offlineReady) {
    content = {
      key: 'ready',
      Icon: CheckCircle2,
      title: 'Florivow is ready for unreliable connections.',
      text: 'The app shell and essential garden artwork are now available after the network drops.',
    };
  }

  if (!content) return null;
  const Icon = content.Icon;

  return (
    <aside className={`app-reliability-notice is-${content.key}`} role="status" aria-live="polite">
      <span className="app-reliability-notice__icon" aria-hidden="true"><Icon size={18}/></span>
      <div className="app-reliability-notice__copy"><b>{content.title}</b><p>{content.text}</p></div>
      {content.action && <div className="app-reliability-notice__action">{content.action}</div>}
      {content.dismiss && <button type="button" className="app-reliability-notice__dismiss" onClick={content.dismiss} aria-label="Dismiss update notice"><X size={16}/></button>}
    </aside>
  );
}
