import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleAlert,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sprout,
  Trash2,
  UserRound,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  createPasswordCredential,
  createRecoveryCredential,
  createRecoveryKey,
  createSession,
  normalizeRecoveryKey,
  readLocalAccount,
  registerLocalAccount,
  resetLocalPassword,
  updateStoredSession,
  verifyLocalAccount,
} from '../../auth';
import { clearFlorivowStorage } from '../../profileSettings';
import { checkCloudApiHealth, CLOUD_SYNC_CONFIGURED } from '../../cloudConfig';
import {
  loginCloudAccount,
  recoverCloudAccount,
  registerCloudAccount,
} from '../../cloudAuth';
import { CloudApiError } from '../../cloudApi';
import { hydrateCloudGarden } from '../../cloudGarden';
import { openLegalDocument } from '../../legalLinks.js';
import LogoMark from './LogoMark';
import '../../styles/auth.css';

function getAuthFieldErrors(form, isSignIn) {
  const errors = {};
  const name = form.name.trim();
  const email = form.email.trim();
  const password = form.password;

  if (!isSignIn) {
    if (!name) errors.name = 'Enter the name you want shown in your garden.';
    else if (name.length < 2) errors.name = 'Use at least 2 characters for your name.';
  }

  if (!email) errors.email = 'Enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';

  if (!password) errors.password = 'Enter your password.';
  else if (isSignIn && password.length < 6) errors.password = 'Your password must contain at least 6 characters.';
  else if (!isSignIn) {
    if (password.length < 8) errors.password = 'Use at least 8 characters.';
    else if (!/[A-Z]/.test(password)) errors.password = 'Add at least one uppercase letter.';
    else if (!/\d/.test(password)) errors.password = 'Add at least one number.';
  }

  return errors;
}

function passwordIsStrong(value) {
  return value.length >= 8 && /[A-Z]/.test(value) && /\d/.test(value);
}

function downloadRecoveryKey(key, email) {
  const content = [
    'Florivow recovery key',
    '',
    `Account: ${email}`,
    `Recovery key: ${key}`,
    '',
    'Keep this file private. Anyone with this key and your email can reset your Florivow password.',
    'Creating a new recovery key immediately invalidates the previous one.',
  ].join('\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'florivow-recovery-key.txt';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

function RecoveryKeyCard({ recoveryKey, email, confirmed, onConfirmedChange, onContinue, continueLabel, notice, onNotice }) {
  return (
    <div className="lumora-auth-recovery-key-card">
      <div className="lumora-auth-recovery-key-icon"><KeyRound size={22} /></div>
      <p className="lumora-kicker">One-time security step</p>
      <h3>Save your recovery key.</h3>
      <p>This key is the only password-reset method in this self-hosted build. Florivow stores only a protected fingerprint, never this readable key.</p>
      <code>{recoveryKey}</code>
      <div className="lumora-auth-key-actions">
        <button type="button" onClick={async () => {
          try {
            await copyText(recoveryKey);
            onNotice('Recovery key copied.');
          } catch {
            onNotice('Copy failed. Download the key instead.');
          }
        }} data-auth-initial-focus><Copy size={15} /> Copy</button>
        <button type="button" onClick={() => {
          downloadRecoveryKey(recoveryKey, email);
          onNotice('Recovery key downloaded.');
        }}><Download size={15} /> Download</button>
      </div>
      {notice && <p className="lumora-auth-key-notice" role="status"><Check size={14} />{notice}</p>}
      <label className="lumora-auth-key-confirm">
        <input type="checkbox" checked={confirmed} onChange={event => onConfirmedChange(event.target.checked)} />
        <span><b>I saved this key somewhere private.</b><small>A screenshot, password manager, or downloaded text file works.</small></span>
      </label>
      <button type="button" className="lumora-auth-primary" disabled={!confirmed} onClick={onContinue}>
        <span>{continueLabel}</span><ArrowRight size={17} />
      </button>
    </div>
  );
}

const LEGAL_COPY = {
  terms: {
    title: 'Terms of use',
    intro: 'Florivow is designed to support routines, not replace professional medical, fitness, or mental-health advice.',
    sections: [
      ['Your account', 'Keep your password and recovery key private. You are responsible for activity performed through your account or device.'],
      ['Garden rewards', 'Petals, seeds, water, XP, streaks, and harvest items are in-app progress markers with no cash value.'],
      ['Fair use', 'Do not attempt to disrupt the service, bypass security controls, or access another person’s account or garden.'],
      ['Availability', 'This project may change as it develops. Export a backup before relying on a self-hosted installation for long-term storage.'],
    ],
  },
  privacy: {
    title: 'Privacy overview',
    intro: 'Florivow keeps account and garden data limited to what is needed for sign-in, syncing, progress, and settings.',
    sections: [
      ['Cloud mode', 'The included API stores your name, email, protected password record, protected recovery-key fingerprint, sessions, and synced garden in SQLite.'],
      ['Local-only mode', 'Account and garden data remain in this browser. Clearing browser storage removes that local data.'],
      ['Sensitive values', 'Readable passwords, session-cookie tokens, and readable recovery keys are not stored in audit logs or garden backups.'],
      ['Your controls', 'Profile provides export, restore, password change, privacy preferences, and permanent account deletion.'],
    ],
  },
};

export default function AuthModal({ mode, onModeChange, onClose, onSuccess, returnFocusRef, fallbackFocusRef }) {
  const isSignIn = mode === 'signin';
  const reduceMotion = useReducedMotion();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState('');
  const [remember, setRemember] = useState(true);
  const [screen, setScreen] = useState('form');
  const [legalDocument, setLegalDocument] = useState('privacy');
  const [serviceState, setServiceState] = useState(CLOUD_SYNC_CONFIGURED ? 'checking' : 'local');
  const [dataPanelOpen, setDataPanelOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetPhrase, setResetPhrase] = useState('');
  const [dataNotice, setDataNotice] = useState('');
  const [localAccount, setLocalAccount] = useState(() => readLocalAccount());
  const [transitioning, setTransitioning] = useState(false);
  const [pendingAccount, setPendingAccount] = useState(null);
  const [keyConfirmed, setKeyConfirmed] = useState(false);
  const [keyNotice, setKeyNotice] = useState('');
  const [recoveryForm, setRecoveryForm] = useState({ email: '', recoveryKey: '', nextPassword: '', confirmPassword: '' });
  const [recoveryResult, setRecoveryResult] = useState(null);
  const [recoverySubmitting, setRecoverySubmitting] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const shouldRestoreFocusRef = useRef(true);
  const initialModeRef = useRef(mode);
  const transitionTimerRef = useRef(0);

  useEffect(() => () => window.clearTimeout(transitionTimerRef.current), []);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const refreshServiceState = async () => {
    if (!CLOUD_SYNC_CONFIGURED) {
      setServiceState('local');
      return;
    }
    setServiceState('checking');
    const result = await checkCloudApiHealth();
    setServiceState(result.reachable ? 'available' : 'unavailable');
  };

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    if (!CLOUD_SYNC_CONFIGURED) return undefined;
    checkCloudApiHealth({ signal: controller.signal }).then(result => {
      if (active) setServiceState(result.reachable ? 'available' : 'unavailable');
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const returnTarget = returnFocusRef?.current;
    const fallbackTarget = fallbackFocusRef?.current;
    const focusableSelector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ].join(',');
    const getFocusableElements = () => [...dialog.querySelectorAll(focusableSelector)].filter(element => {
      const style = window.getComputedStyle(element);
      return element.tabIndex >= 0 && !element.hasAttribute('hidden') && style.display !== 'none' && style.visibility !== 'hidden';
    });
    const backgroundNodes = [...document.querySelectorAll('.lumora-landing > :not(.lumora-auth-overlay)')];
    const previousBackgroundState = backgroundNodes.map(node => ({ node, inert: node.inert, ariaHidden: node.getAttribute('aria-hidden') }));
    backgroundNodes.forEach(node => {
      node.inert = true;
      node.setAttribute('aria-hidden', 'true');
    });

    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const initialFieldId = initialModeRef.current === 'signin' ? 'lumora-auth-email' : 'lumora-auth-name';
        const target = dialog.querySelector('[data-auth-initial-focus]') || document.getElementById(initialFieldId) || getFocusableElements()[0] || dialog;
        target.focus({ preventScroll: true });
      });
    });

    const handleDialogKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (pendingAccount || recoveryResult) {
          setKeyNotice('Save the new recovery key before leaving this screen.');
          return;
        }
        shouldRestoreFocusRef.current = true;
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusableElements();
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', handleDialogKeyDown, true);
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
      document.removeEventListener('keydown', handleDialogKeyDown, true);
      previousBackgroundState.forEach(({ node, inert, ariaHidden }) => {
        node.inert = inert;
        if (ariaHidden === null) node.removeAttribute('aria-hidden');
        else node.setAttribute('aria-hidden', ariaHidden);
      });
      if (shouldRestoreFocusRef.current) {
        window.requestAnimationFrame(() => {
          const target = returnTarget?.isConnected ? returnTarget : fallbackTarget?.isConnected ? fallbackTarget : null;
          target?.focus?.({ preventScroll: true });
        });
      }
    };
  }, [fallbackFocusRef, pendingAccount, recoveryResult, returnFocusRef, screen]);

  const passwordRules = {
    length: form.password.length >= 8,
    uppercase: /[A-Z]/.test(form.password),
    number: /\d/.test(form.password),
  };
  const passwordScore = Object.values(passwordRules).filter(Boolean).length;

  const update = event => {
    const { name, value } = event.target;
    const nextForm = { ...form, [name]: value };
    setError('');
    setForm(nextForm);
    if (touched[name]) {
      const nextErrors = getAuthFieldErrors(nextForm, isSignIn);
      setFieldErrors(current => ({ ...current, [name]: nextErrors[name] || '' }));
    }
  };

  const blurField = event => {
    const { name } = event.target;
    setTouched(current => ({ ...current, [name]: true }));
    const nextErrors = getAuthFieldErrors(form, isSignIn);
    setFieldErrors(current => ({ ...current, [name]: nextErrors[name] || '' }));
  };

  const beginGardenTransition = session => {
    if (transitioning) return;
    shouldRestoreFocusRef.current = false;
    setTransitioning(true);
    window.clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = window.setTimeout(() => onSuccess(session), 1180);
  };

  const finishSession = (account, options = {}) => {
    shouldRestoreFocusRef.current = false;
    const session = createSession(account, {
      remember: options.demo ? false : remember,
      demo: Boolean(options.demo),
    });
    beginGardenTransition(session);
  };

  const finishCloudSession = async session => {
    setSubmitStage('Loading your latest garden…');
    const hydration = await hydrateCloudGarden(session);
    const hydratedSession = updateStoredSession({
      ...session,
      cloudRevision: hydration.revision || session.cloudRevision || '0',
    });
    beginGardenTransition(hydratedSession);
  };

  const prepareCloudAccount = async cloudSession => {
    const recoveryKey = cloudSession.recoveryKey;
    setSubmitStage('Preparing your first garden…');
    const hydration = await hydrateCloudGarden(cloudSession);
    const hydratedSession = updateStoredSession({
      ...cloudSession,
      recoveryKey: undefined,
      cloudRevision: hydration.revision || cloudSession.cloudRevision || '0',
    });
    setPendingAccount({ session: hydratedSession, recoveryKey, email: cloudSession.email });
    setKeyConfirmed(false);
    setKeyNotice('');
    setScreen('key');
  };

  const prepareLocalAccount = async ({ name, email, password }) => {
    const recoveryKey = createRecoveryKey();
    const [passwordCredential, recoveryCredential] = await Promise.all([
      createPasswordCredential(password),
      createRecoveryCredential(recoveryKey),
    ]);
    const account = registerLocalAccount({ name, email, passwordCredential, recoveryCredential });
    const session = createSession(account, { remember, demo: false });
    setLocalAccount(account);
    setPendingAccount({ session, recoveryKey, email: account.email });
    setKeyConfirmed(false);
    setKeyNotice('');
    setScreen('key');
  };

  const submit = async event => {
    event.preventDefault();
    setError('');
    setDataNotice('');
    setSubmitting(true);
    setSubmitStage(isSignIn ? 'Checking your account…' : 'Creating your secure account…');

    try {
      const validationErrors = getAuthFieldErrors(form, isSignIn);
      if (Object.keys(validationErrors).length) {
        setTouched({ name: true, email: true, password: true });
        setFieldErrors(validationErrors);
        const firstInvalidField = ['name', 'email', 'password'].find(field => validationErrors[field]);
        window.requestAnimationFrame(() => document.getElementById(`lumora-auth-${firstInvalidField}`)?.focus());
        return;
      }

      const email = form.email.trim().toLowerCase();
      const password = form.password;

      if (CLOUD_SYNC_CONFIGURED) {
        const cloudSession = isSignIn
          ? await loginCloudAccount({ email, password, remember })
          : await registerCloudAccount({ name: form.name.trim(), email, password, remember });
        setServiceState('available');
        if (isSignIn) await finishCloudSession(cloudSession);
        else await prepareCloudAccount(cloudSession);
        return;
      }

      if (isSignIn) {
        const account = await verifyLocalAccount({ email, password });
        if (!account) {
          const saved = readLocalAccount();
          setError(saved
            ? 'The email or password is incorrect. Check the account saved on this device.'
            : 'No local account exists on this device yet. Create an account first.');
          return;
        }
        finishSession(account);
        return;
      }

      await prepareLocalAccount({ name: form.name.trim(), email, password });
    } catch (authError) {
      if (authError?.code === 'EMAIL_EXISTS') {
        setError('An account with this email already exists. Use Sign in instead.');
      } else if (authError?.code === 'DEVICE_ACCOUNT_EXISTS') {
        setError(`This device already has a local account for ${authError.existingEmail}. Sign in with that account instead.`);
      } else if (authError?.code === 'INVALID_CREDENTIALS') {
        setError('The email or password is incorrect.');
      } else if (authError?.code === 'RATE_LIMITED') {
        setError('Too many attempts. Please wait before trying again.');
      } else if (authError?.code === 'SECURE_CRYPTO_UNAVAILABLE' || authError?.code === 'SECURE_RANDOM_UNAVAILABLE') {
        setError('Secure browser cryptography is unavailable. Open Florivow through HTTPS or localhost, then try again.');
      } else if (authError?.code === 'CLOUD_UNREACHABLE') {
        setServiceState('unavailable');
        setError('Secure sync is unavailable right now. Check your connection, retry the server, or continue with the Demo Garden.');
      } else if (authError instanceof CloudApiError) {
        setError(authError.message || 'The secure account request could not be completed.');
      } else {
        setError(CLOUD_SYNC_CONFIGURED
          ? 'Florivow could not complete the secure account request. Please try again.'
          : 'The browser could not save your account. Please try again.');
      }
    } finally {
      setSubmitting(false);
      setSubmitStage('');
    }
  };

  const useDemo = () => finishSession({ id: 'demo', name: 'Garden Keeper', email: 'demo@florivow.local' }, { demo: true });

  const requestClose = () => {
    if (transitioning) return;
    if (pendingAccount || recoveryResult) {
      setKeyNotice('Save the new recovery key before leaving this screen.');
      return;
    }
    shouldRestoreFocusRef.current = true;
    onCloseRef.current();
  };

  const switchAuthMode = nextMode => {
    if (nextMode === mode && screen === 'form') return;
    setScreen('form');
    setError('');
    setDataNotice('');
    setFieldErrors({});
    setTouched({});
    setSubmitting(false);
    setShowPassword(false);
    setResetOpen(false);
    setResetPhrase('');
    setRecoveryError('');
    setRecoveryResult(null);
    onModeChange(nextMode);
  };

  const openRecovery = () => {
    setRecoveryForm({
      email: form.email || localAccount?.email || '',
      recoveryKey: '',
      nextPassword: '',
      confirmPassword: '',
    });
    setRecoveryError('');
    setRecoveryResult(null);
    setScreen('recovery');
  };

  const submitRecovery = async event => {
    event.preventDefault();
    setRecoveryError('');
    const email = recoveryForm.email.trim().toLowerCase();
    const recoveryKey = normalizeRecoveryKey(recoveryForm.recoveryKey);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setRecoveryError('Enter the email used for your Florivow account.');
      return;
    }
    if (recoveryKey.length !== 20) {
      setRecoveryError('Enter all 20 characters from your recovery key. Dashes are optional.');
      return;
    }
    if (!passwordIsStrong(recoveryForm.nextPassword)) {
      setRecoveryError('Use at least 8 characters with one uppercase letter and one number.');
      return;
    }
    if (recoveryForm.nextPassword !== recoveryForm.confirmPassword) {
      setRecoveryError('The new passwords do not match.');
      return;
    }

    setRecoverySubmitting(true);
    try {
      let nextRecoveryKey = '';
      if (CLOUD_SYNC_CONFIGURED) {
        const result = await recoverCloudAccount({ email, recoveryKey, nextPassword: recoveryForm.nextPassword });
        nextRecoveryKey = result.recoveryKey;
        setServiceState('available');
      } else {
        nextRecoveryKey = createRecoveryKey();
        await resetLocalPassword({
          email,
          recoveryKey,
          nextPassword: recoveryForm.nextPassword,
          nextRecoveryKey,
        });
        setLocalAccount(readLocalAccount());
      }
      setRecoveryResult({ email, recoveryKey: nextRecoveryKey });
      setKeyConfirmed(false);
      setKeyNotice('Password reset complete. The previous recovery key no longer works.');
      setScreen('recovery-success');
    } catch (recoveryFailure) {
      if (recoveryFailure?.code === 'RECOVERY_UNAVAILABLE') {
        setRecoveryError('This older local account has no recovery key. Use the local-data reset option to start again, or sign in if you remember the password.');
      } else if (recoveryFailure?.code === 'RECOVERY_INVALID') {
        setRecoveryError('The email or recovery key is incorrect.');
      } else if (recoveryFailure?.code === 'RATE_LIMITED') {
        setRecoveryError('Too many recovery attempts. Please wait before trying again.');
      } else if (recoveryFailure?.code === 'SECURE_CRYPTO_UNAVAILABLE' || recoveryFailure?.code === 'SECURE_RANDOM_UNAVAILABLE') {
        setRecoveryError('Secure browser cryptography is unavailable. Open Florivow through HTTPS or localhost, then retry.');
      } else if (recoveryFailure?.code === 'CLOUD_UNREACHABLE') {
        setServiceState('unavailable');
        setRecoveryError('Secure sync is unavailable, so the password cannot be reset right now. Retry when the server is online.');
      } else {
        setRecoveryError(recoveryFailure?.message || 'The password could not be reset.');
      }
    } finally {
      setRecoverySubmitting(false);
    }
  };

  const resetPhraseMatches = resetPhrase.trim().toUpperCase() === 'RESET';
  const resetLocalAccount = () => {
    if (!localAccount || !resetPhraseMatches) return;
    clearFlorivowStorage({ accountId: localAccount.id, email: localAccount.email, demo: false });
    setLocalAccount(null);
    setForm({ name: '', email: '', password: '' });
    setFieldErrors({});
    setTouched({});
    setError('');
    setShowPassword(false);
    setResetOpen(false);
    setResetPhrase('');
    setDataPanelOpen(false);
    setDataNotice('The local account and its garden data were removed from this browser. You can now create a new account.');
    setRecoveryError('');
    setScreen('form');
    if (mode !== 'signup') onModeChange('signup');
  };

  const handleAuthTabKeyDown = event => {
    let nextMode = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') nextMode = isSignIn ? 'signup' : 'signin';
    if (event.key === 'Home') nextMode = 'signin';
    if (event.key === 'End') nextMode = 'signup';
    if (!nextMode) return;
    event.preventDefault();
    switchAuthMode(nextMode);
    window.requestAnimationFrame(() => document.getElementById(`lumora-auth-tab-${nextMode}`)?.focus());
  };

  const serviceCopy = serviceState === 'available'
    ? { Icon: Wifi, label: 'Secure sync online', tone: 'online' }
    : serviceState === 'unavailable'
      ? { Icon: WifiOff, label: 'Secure sync unavailable', tone: 'offline' }
      : serviceState === 'checking'
        ? { Icon: LoaderCircle, label: 'Checking secure sync', tone: 'checking' }
        : { Icon: Database, label: 'Local-only account', tone: 'local' };

  const legal = LEGAL_COPY[legalDocument];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`lumora-auth-overlay lumora-auth-overlay--${mode} ${transitioning ? 'is-entering-garden' : ''}`}
      onClick={requestClose}
      role="presentation"
    >
      <div className="lumora-auth-aurora" aria-hidden="true">
        <div className="lumora-auth-scene-layer lumora-auth-mountains" />
        <div className="lumora-auth-scene-layer lumora-auth-trees" />
        <div className="lumora-auth-sun-core" />
        <div className="lumora-auth-gate"><span className="lumora-auth-gate-arch"><b>Florivow</b></span><span className="lumora-auth-gate-door lumora-auth-gate-door-left" /><span className="lumora-auth-gate-door lumora-auth-gate-door-right" /></div>
        <div className="lumora-auth-scene-layer lumora-auth-foreground" />
        <div className="lumora-auth-ground-mist mist-a" /><div className="lumora-auth-ground-mist mist-b" />
        <span className="lumora-auth-foreground-leaf leaf-a" /><span className="lumora-auth-foreground-leaf leaf-b" /><span className="lumora-auth-foreground-leaf leaf-c" />
        <span className="lumora-auth-butterfly butterfly-a" /><span className="lumora-auth-butterfly butterfly-b" />
        <span className="lumora-auth-particle p1" /><span className="lumora-auth-particle p2" /><span className="lumora-auth-particle p3" /><span className="lumora-auth-particle p4" />
        <span className="lumora-auth-dust d1" /><span className="lumora-auth-dust d2" /><span className="lumora-auth-dust d3" /><span className="lumora-auth-dust d4" />
      </div>

      {screen === 'form' && !pendingAccount && (
        <motion.button
          type="button"
          className="lumora-auth-switch-prompt"
          onClick={event => { event.stopPropagation(); switchAuthMode(isSignIn ? 'signup' : 'signin'); }}
          initial={reduceMotion ? false : { opacity: 0, scale: .9, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={reduceMotion ? { duration: 0 } : { delay: .16, type: 'spring', stiffness: 300, damping: 24 }}
        >
          <span><LockKeyhole size={15} /></span>
          <span><b>{isSignIn ? 'New to Florivow?' : 'Already growing?'}</b><small>{isSignIn ? 'Create your garden' : 'Return to your garden'}</small></span>
          <ArrowRight size={15} />
        </motion.button>
      )}

      <motion.div
        initial={reduceMotion ? false : { y: 20, opacity: 0, scale: .985 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={reduceMotion ? { opacity: 0 } : { y: 14, opacity: 0, scale: .99 }}
        transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 28 }}
        ref={dialogRef}
        className={`lumora-auth-shell lumora-auth-shell--${mode} is-screen-${screen}`}
        onClick={event => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lumora-auth-title"
        aria-describedby="lumora-auth-description"
        tabIndex={-1}
      >
        <aside className="lumora-auth-story" aria-hidden="true">
          <img src="/growth-reveal-garden.jpg" alt="" decoding="async" />
          <div className="lumora-auth-story-shade" />
          <div className="lumora-auth-story-content">
            <div className="lumora-auth-brand"><span><LogoMark size={17} /></span><b>Florivow</b></div>
            <span className="lumora-auth-story-tag"><Sprout size={14} /> Living habit garden</span>
            <div className="lumora-auth-story-copy"><p>{isSignIn ? 'Welcome back to what you planted.' : 'Give your habits somewhere to grow.'}</p><small>Small actions become visible growth, one return at a time.</small></div>
            <div className="lumora-auth-story-meta"><span><b>01</b><small>Action earns one drop</small></span><span><b>{CLOUD_SYNC_CONFIGURED ? 'Cloud' : 'Local'}</b><small>{CLOUD_SYNC_CONFIGURED ? 'Protected account sync' : 'Private to this device'}</small></span></div>
          </div>
        </aside>

        <section className="lumora-auth-form-pane">
          <button type="button" onClick={requestClose} disabled={transitioning || Boolean(pendingAccount) || Boolean(recoveryResult)} className="lumora-auth-close" aria-label="Close authentication dialog"><X size={18} /></button>
          <div className="lumora-auth-form-scroll">
            {screen === 'form' && (
              <>
                <div className="lumora-auth-tabs" role="tablist" aria-label="Choose account access mode">
                  {[{ id: 'signin', label: 'Sign in' }, { id: 'signup', label: 'Create account' }].map(tab => {
                    const isActive = mode === tab.id;
                    return <button key={tab.id} id={`lumora-auth-tab-${tab.id}`} type="button" role="tab" aria-selected={isActive} aria-controls="lumora-auth-panel" tabIndex={isActive ? 0 : -1} className={isActive ? 'is-active' : ''} onClick={() => switchAuthMode(tab.id)} onKeyDown={handleAuthTabKeyDown}>{isActive && <motion.span layoutId="lumora-auth-active-tab" className="lumora-auth-tab-indicator" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<span className="lumora-auth-tab-label">{tab.label}</span></button>;
                  })}
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={mode} id="lumora-auth-panel" role="tabpanel" aria-labelledby={`lumora-auth-tab-${mode}`} className="lumora-auth-mode-content" initial={reduceMotion ? false : { opacity: 0, y: 7, scale: .988 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -5, scale: .992 }} transition={reduceMotion ? { duration: 0 } : { duration: .22, ease: [0.22, 1, 0.36, 1] }}>
                    <motion.div className="lumora-auth-garden-seal" aria-hidden="true" initial={reduceMotion ? false : { opacity: 0, scale: .82, rotate: isSignIn ? -8 : 8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 25 }}>
                      <span>{isSignIn ? <LockKeyhole size={20} /> : <Sprout size={21} />}</span>
                    </motion.div>
                    <div className="lumora-auth-heading">
                      <div className={`lumora-auth-service-chip is-${serviceCopy.tone}`} role="status"><serviceCopy.Icon size={13} className={serviceState === 'checking' ? 'is-spinning' : ''} /><span>{serviceCopy.label}</span></div>
                      <p>Florivow Garden Gate</p>
                      <h2 id="lumora-auth-title">{isSignIn ? 'Welcome back.' : 'Plant your first seed.'}</h2>
                      <span id="lumora-auth-description">{isSignIn
                        ? CLOUD_SYNC_CONFIGURED ? 'Restore your protected account and continue from the latest synced garden.' : 'Continue growing the garden saved on this device.'
                        : CLOUD_SYNC_CONFIGURED ? 'Create a protected account, save a recovery key, and keep an offline garden cache.' : 'Create a private local account and save a recovery key.'}</span>
                    </div>

                    {serviceState === 'unavailable' && (
                      <div className="lumora-auth-service-alert" role="alert"><WifiOff size={17} /><div><b>Secure sync cannot be reached.</b><p>Your form is still here. Retry the service or explore the Demo Garden while it is offline.</p></div><button type="button" onClick={refreshServiceState}><RefreshCw size={14} /> Retry</button></div>
                    )}

                    <form onSubmit={submit} className="lumora-auth-form" noValidate aria-busy={submitting}>
                      {!isSignIn && <label className={`lumora-auth-field ${fieldErrors.name ? 'has-error' : touched.name && form.name.trim().length >= 2 ? 'is-valid' : ''}`}><span>Gardener name</span><span className="lumora-auth-input-wrap"><UserRound size={18} /><input id="lumora-auth-name" name="name" value={form.name} onChange={update} onBlur={blurField} autoComplete="name" placeholder="Your name" aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'lumora-auth-name-error' : undefined} />{touched.name && !fieldErrors.name && form.name.trim().length >= 2 && <Check className="lumora-auth-valid-icon" size={17} strokeWidth={2.8} />}</span>{fieldErrors.name && <small id="lumora-auth-name-error" className="lumora-auth-field-error"><CircleAlert size={14} />{fieldErrors.name}</small>}</label>}

                      <label className={`lumora-auth-field ${fieldErrors.email ? 'has-error' : touched.email && form.email && !getAuthFieldErrors(form, isSignIn).email ? 'is-valid' : ''}`}><span>Email</span><span className="lumora-auth-input-wrap"><Mail size={18} /><input id="lumora-auth-email" name="email" type="email" value={form.email} onChange={update} onBlur={blurField} autoComplete="email" placeholder="you@example.com" aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? 'lumora-auth-email-error' : undefined} />{touched.email && !fieldErrors.email && form.email && <Check className="lumora-auth-valid-icon" size={17} strokeWidth={2.8} />}</span>{fieldErrors.email && <small id="lumora-auth-email-error" className="lumora-auth-field-error"><CircleAlert size={14} />{fieldErrors.email}</small>}</label>

                      <label className={`lumora-auth-field ${fieldErrors.password ? 'has-error' : touched.password && form.password && !getAuthFieldErrors(form, isSignIn).password ? 'is-valid' : ''}`}><span className="lumora-auth-password-label"><span>Password</span>{isSignIn && <button type="button" onClick={openRecovery}>Forgot password?</button>}</span><span className="lumora-auth-input-wrap"><LockKeyhole size={18} /><input id="lumora-auth-password" name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={update} onBlur={blurField} autoComplete={isSignIn ? 'current-password' : 'new-password'} placeholder={isSignIn ? 'Your password' : '8+ characters, uppercase and number'} aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? 'lumora-auth-password-error' : !isSignIn ? 'lumora-password-rules' : undefined} /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span>{fieldErrors.password && <small id="lumora-auth-password-error" className="lumora-auth-field-error"><CircleAlert size={14} />{fieldErrors.password}</small>}</label>

                      {!isSignIn && <div id="lumora-password-rules" className={`lumora-password-strength strength-${passwordScore}`} aria-live="polite"><div className="lumora-password-meter" aria-hidden="true"><i /><i /><i /></div><div className="lumora-password-strength-head"><span>Password strength</span><b>{passwordScore === 0 ? 'Start typing' : passwordScore === 1 ? 'Weak' : passwordScore === 2 ? 'Almost there' : 'Strong'}</b></div><ul><li className={passwordRules.length ? 'is-met' : ''}><span>{passwordRules.length ? <Check size={13} /> : null}</span>8 or more characters</li><li className={passwordRules.uppercase ? 'is-met' : ''}><span>{passwordRules.uppercase ? <Check size={13} /> : null}</span>One uppercase letter</li><li className={passwordRules.number ? 'is-met' : ''}><span>{passwordRules.number ? <Check size={13} /> : null}</span>One number</li></ul></div>}

                      {!isSignIn && <p className="lumora-auth-terms">By creating an account, you agree to Florivow&apos;s <button type="button" onClick={() => { setLegalDocument('terms'); setScreen('legal'); }}>Terms</button> and <button type="button" onClick={() => { setLegalDocument('privacy'); setScreen('legal'); }}>Privacy overview</button>.</p>}

                      {isSignIn && <label className="lumora-auth-session-row"><span className="lumora-auth-session-copy"><b>Remember me</b><small>{remember ? 'Session restored for up to 30 days.' : 'Session ends when this browser closes.'}</small></span><span className={`lumora-auth-toggle ${remember ? 'is-on' : ''}`} aria-hidden="true"><span /></span><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} role="switch" aria-checked={remember} aria-label="Remember me on this device" /></label>}

                      {error && <p className="lumora-auth-error" role="alert"><CircleAlert size={15} />{error}</p>}
                      {submitting && <p className="lumora-auth-progress" role="status"><LoaderCircle size={15} />{submitStage}</p>}

                      <button type="submit" disabled={submitting || transitioning} className="lumora-auth-primary"><i className="lumora-auth-transition-seed" aria-hidden="true" /><span>{submitting ? submitStage || 'Please wait…' : isSignIn ? 'Sign in to my garden' : 'Create secure account'}</span>{submitting ? <LoaderCircle className="is-spinning" size={17} /> : <ArrowRight size={17} />}</button>

                      <div className="lumora-auth-explore"><div className="lumora-auth-explore-divider" aria-hidden="true"><span>or explore first</span></div><button type="button" onClick={useDemo} className="lumora-auth-demo"><span>Continue with demo garden</span><Sprout size={15} /></button><small>Preview the experience without saving an account or session.</small></div>

                      <div className="lumora-auth-data-area">
                        <button type="button" className="lumora-auth-data-trigger" aria-expanded={dataPanelOpen} aria-controls="lumora-auth-data-panel" onClick={() => { setDataPanelOpen(value => !value); setResetOpen(false); setResetPhrase(''); }}><span className="lumora-auth-data-icon">{CLOUD_SYNC_CONFIGURED ? <Cloud size={16} /> : <Database size={16} />}</span><span className="lumora-auth-data-trigger-copy"><b>{CLOUD_SYNC_CONFIGURED ? 'Account protection details' : 'Stored locally in this browser'}</b><small>{CLOUD_SYNC_CONFIGURED ? 'Password, session, recovery-key, and sync safeguards.' : localAccount ? 'A Florivow account already exists on this device.' : 'No Florivow account is saved on this device yet.'}</small></span><ChevronDown className={dataPanelOpen ? 'is-open' : ''} size={17} /></button>
                        <AnimatePresence initial={false}>{dataPanelOpen && <motion.div id="lumora-auth-data-panel" className="lumora-auth-data-panel" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}><div className="lumora-auth-data-panel-inner"><ul>{CLOUD_SYNC_CONFIGURED ? <><li><Cloud size={15} /><span><b>SQLite cloud account</b>Your account and synced garden are stored by the included API.</span></li><li><LockKeyhole size={15} /><span><b>Protected credentials</b>Passwords use salted scrypt. Recovery keys are stored only as fingerprints.</span></li><li><ShieldCheck size={15} /><span><b>Protected session</b>HttpOnly SameSite cookies and CSRF tokens protect account changes.</span></li><li><Database size={15} /><span><b>Offline cache</b>A scoped browser copy keeps the garden responsive.</span></li></> : <><li><Database size={15} /><span><b>Browser storage</b>Account, garden, activity, and preference data stay in this browser.</span></li><li><CloudOff size={15} /><span><b>Local-only mode</b>This build does not upload your account or garden.</span></li><li><KeyRound size={15} /><span><b>Recovery key</b>New local accounts can reset their password without exposing the stored credential.</span></li><li><ShieldCheck size={15} /><span><b>Keep a backup</b>Clearing site data removes local progress.</span></li></> }</ul>{!CLOUD_SYNC_CONFIGURED && localAccount && <div className={`lumora-auth-reset ${resetOpen ? 'is-open' : ''}`}>{!resetOpen ? <button type="button" onClick={() => setResetOpen(true)} className="lumora-auth-reset-open"><Trash2 size={14} /> Reset local account and garden</button> : <div className="lumora-auth-reset-confirm"><p><CircleAlert size={14} /> This permanently removes the saved account and its Florivow garden from this browser.</p><label><span>Type <b>RESET</b> to confirm</span><input value={resetPhrase} onChange={event => setResetPhrase(event.target.value)} autoComplete="off" spellCheck="false" placeholder="RESET" /></label><div><button type="button" onClick={() => { setResetOpen(false); setResetPhrase(''); }}>Cancel</button><button type="button" disabled={!resetPhraseMatches} onClick={resetLocalAccount}>Delete local data</button></div></div>}</div>}</div></motion.div>}</AnimatePresence>
                        {dataNotice && <p className="lumora-auth-data-notice" role="status"><Check size={14} />{dataNotice}</p>}
                      </div>
                    </form>
                  </motion.div>
                </AnimatePresence>
              </>
            )}

            {screen === 'key' && pendingAccount && <div className="lumora-auth-special-screen"><RecoveryKeyCard recoveryKey={pendingAccount.recoveryKey} email={pendingAccount.email} confirmed={keyConfirmed} onConfirmedChange={setKeyConfirmed} notice={keyNotice} onNotice={setKeyNotice} continueLabel="Enter my garden" onContinue={() => beginGardenTransition(pendingAccount.session)} /></div>}

            {screen === 'recovery' && (
              <div className="lumora-auth-special-screen">
                <button type="button" className="lumora-auth-back" onClick={() => { setScreen('form'); setRecoveryError(''); setResetOpen(false); setResetPhrase(''); }}>
                  <ArrowLeft size={15} /> Back to sign in
                </button>
                <div className="lumora-auth-heading">
                  <div className="lumora-auth-recovery-icon"><KeyRound size={20} /></div>
                  <p>Account recovery</p>
                  <h2 id="lumora-auth-title">Reset your password.</h2>
                  <span id="lumora-auth-description">Use the recovery key you saved when the account was created. A successful reset gives you a new key and signs out other sessions.</span>
                </div>
                <form className="lumora-auth-form lumora-auth-recovery-form" onSubmit={submitRecovery} aria-busy={recoverySubmitting}>
                  <label className="lumora-auth-field"><span>Email</span><span className="lumora-auth-input-wrap"><Mail size={18} /><input id="lumora-recovery-email" data-auth-initial-focus required type="email" autoComplete="email" value={recoveryForm.email} onChange={event => setRecoveryForm(current => ({ ...current, email: event.target.value }))} placeholder="you@example.com" /></span></label>
                  <label className="lumora-auth-field"><span>Recovery key</span><span className="lumora-auth-input-wrap"><KeyRound size={18} /><input required inputMode="text" autoComplete="off" spellCheck="false" value={recoveryForm.recoveryKey} onChange={event => setRecoveryForm(current => ({ ...current, recoveryKey: event.target.value.toUpperCase() }))} placeholder="ABCD-EFGH-JKLM-NPQR-STUV" /></span></label>
                  <label className="lumora-auth-field"><span>New password</span><span className="lumora-auth-input-wrap"><LockKeyhole size={18} /><input required type="password" autoComplete="new-password" value={recoveryForm.nextPassword} onChange={event => setRecoveryForm(current => ({ ...current, nextPassword: event.target.value }))} placeholder="8+ characters, uppercase and number" /></span></label>
                  <label className="lumora-auth-field"><span>Confirm new password</span><span className="lumora-auth-input-wrap"><LockKeyhole size={18} /><input required type="password" autoComplete="new-password" value={recoveryForm.confirmPassword} onChange={event => setRecoveryForm(current => ({ ...current, confirmPassword: event.target.value }))} placeholder="Repeat the new password" /></span></label>
                  {recoveryError && <p className="lumora-auth-error" role="alert"><CircleAlert size={15} />{recoveryError}</p>}
                  <button type="submit" className="lumora-auth-primary" disabled={recoverySubmitting}><span>{recoverySubmitting ? 'Resetting password…' : 'Reset password securely'}</span>{recoverySubmitting ? <LoaderCircle className="is-spinning" size={17} /> : <ArrowRight size={17} />}</button>
                  <p className="lumora-auth-recovery-note"><ShieldCheck size={15} />Florivow cannot display or resend a lost recovery key. It stores only a protected fingerprint.</p>
                </form>
                {!CLOUD_SYNC_CONFIGURED && localAccount && (
                  <div className="lumora-auth-local-reset">
                    {!resetOpen ? (
                      <button type="button" onClick={() => { setResetOpen(true); setResetPhrase(''); }}><Trash2 size={14} /> I lost both my password and key</button>
                    ) : (
                      <div className="lumora-auth-reset-confirm">
                        <p><CircleAlert size={14} /> Local-only accounts cannot be recovered without the key. This permanently deletes the account and garden from this browser.</p>
                        <label><span>Type <b>RESET</b> to start over</span><input value={resetPhrase} onChange={event => setResetPhrase(event.target.value)} autoComplete="off" spellCheck="false" placeholder="RESET" /></label>
                        <div><button type="button" onClick={() => { setResetOpen(false); setResetPhrase(''); }}>Cancel</button><button type="button" disabled={!resetPhraseMatches} onClick={resetLocalAccount}>Delete local data</button></div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {screen === 'recovery-success' && recoveryResult && <div className="lumora-auth-special-screen"><RecoveryKeyCard recoveryKey={recoveryResult.recoveryKey} email={recoveryResult.email} confirmed={keyConfirmed} onConfirmedChange={setKeyConfirmed} notice={keyNotice} onNotice={setKeyNotice} continueLabel="Return to sign in" onContinue={() => { setForm({ name: '', email: recoveryResult.email, password: '' }); setRecoveryResult(null); setKeyConfirmed(false); setKeyNotice(''); setScreen('form'); onModeChange('signin'); }} /></div>}

            {screen === 'legal' && <div className="lumora-auth-special-screen lumora-auth-legal"><button type="button" data-auth-initial-focus className="lumora-auth-back" onClick={() => setScreen('form')}><ArrowLeft size={15} /> Back to account form</button><div className="lumora-auth-legal-tabs"><button type="button" className={legalDocument === 'terms' ? 'is-active' : ''} onClick={() => setLegalDocument('terms')}>Terms</button><button type="button" className={legalDocument === 'privacy' ? 'is-active' : ''} onClick={() => setLegalDocument('privacy')}>Privacy</button></div><div className="lumora-auth-heading"><p>Florivow</p><h2 id="lumora-auth-title">{legal.title}</h2><span id="lumora-auth-description">{legal.intro}</span></div><div className="lumora-auth-legal-copy">{legal.sections.map(([title, copy]) => <section key={title}><h3>{title}</h3><p>{copy}</p></section>)}</div><button type="button" className="lumora-auth-secondary" onClick={() => openLegalDocument(legalDocument === 'terms' ? 'terms' : 'privacy')}><span>Read the full {legalDocument === 'terms' ? 'Terms of Use' : 'Privacy Policy'}</span></button><button type="button" className="lumora-auth-primary" onClick={() => setScreen('form')}><span>I understand</span><Check size={17} /></button></div>}
          </div>
        </section>
      </motion.div>
    </motion.div>
  );
}
