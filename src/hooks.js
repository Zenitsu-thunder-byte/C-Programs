import { useCallback, useEffect, useRef, useState } from 'react';
import { getScopedStorageKey } from './storageScope';
import { getLocalDateKey } from './utils';

function resolveInitialValue(initialValue) {
  return typeof initialValue === 'function' ? initialValue() : initialValue;
}

function readLocalValue(key, initialValue) {
  try {
    const savedValue = window.localStorage.getItem(key);
    return savedValue ? JSON.parse(savedValue) : resolveInitialValue(initialValue);
  } catch {
    return resolveInitialValue(initialValue);
  }
}

export function useLocalStorage(key, initialValue) {
  const initialValueRef = useRef(initialValue);
  initialValueRef.current = initialValue;
  const [state, setState] = useState(() => ({ key, value: readLocalValue(key, initialValueRef.current) }));

  // Account changes swap the complete storage key. Reset synchronously so data
  // from the previous account is never written into the next account's scope.
  if (state.key !== key) {
    setState({ key, value: readLocalValue(key, initialValueRef.current) });
  }

  const value = state.key === key ? state.value : readLocalValue(key, initialValueRef.current);
  const setValue = useCallback(nextValue => {
    setState(current => {
      const currentValue = current.key === key
        ? current.value
        : readLocalValue(key, initialValueRef.current);
      const resolvedValue = typeof nextValue === 'function' ? nextValue(currentValue) : nextValue;
      if (current.key === key && Object.is(resolvedValue, currentValue)) return current;
      return { key, value: resolvedValue };
    });
  }, [key]);

  useEffect(() => {
    if (state.key !== key) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(state.value));
    } catch {
      // The app remains usable when storage is unavailable.
    }
  }, [key, state]);

  return [value, setValue];
}

export function useScopedLocalStorage(scope, key, initialValue) {
  return useLocalStorage(getScopedStorageKey(scope, key), initialValue);
}

export function useCurrentDateKey() {
  const [dateKey, setDateKey] = useState(() => getLocalDateKey());

  useEffect(() => {
    let midnightTimer;

    const refreshDate = () => {
      const nextDateKey = getLocalDateKey();
      setDateKey(currentDateKey => currentDateKey === nextDateKey ? currentDateKey : nextDateKey);
    };

    const scheduleMidnightRefresh = () => {
      window.clearTimeout(midnightTimer);
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const delay = Math.max(1000, nextMidnight.getTime() - now.getTime() + 250);
      midnightTimer = window.setTimeout(() => {
        refreshDate();
        scheduleMidnightRefresh();
      }, delay);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refreshDate();
        scheduleMidnightRefresh();
      }
    };

    window.addEventListener('focus', refreshDate);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    scheduleMidnightRefresh();

    return () => {
      window.clearTimeout(midnightTimer);
      window.removeEventListener('focus', refreshDate);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return dateKey;
}

const DIALOG_FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function getVisibleFocusableElements(container) {
  if (!container) return [];
  return [...container.querySelectorAll(DIALOG_FOCUSABLE_SELECTOR)].filter(element => {
    if (!(element instanceof HTMLElement)) return false;
    const style = window.getComputedStyle(element);
    return !element.hasAttribute('hidden')
      && element.getAttribute('aria-hidden') !== 'true'
      && style.display !== 'none'
      && style.visibility !== 'hidden';
  });
}

/**
 * Shared keyboard and focus behaviour for modal dialogs and navigation sheets.
 * The hook traps Tab, closes on Escape, locks background scrolling, and restores
 * focus to the control that opened the dialog.
 */
export function useAccessibleDialog({
  active = true,
  containerRef,
  onClose,
  initialFocusRef,
  returnFocusRef,
  closeOnEscape = true,
  lockScroll = true,
} = {}) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return undefined;
    const container = containerRef?.current;
    if (!container) return undefined;

    const previousFocus = returnFocusRef?.current || document.activeElement;
    const previousOverflow = document.body.style.overflow;
    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const focusables = getVisibleFocusableElements(container);
        const requestedTarget = initialFocusRef?.current || container.querySelector('[data-dialog-autofocus]');
        const target = requestedTarget || focusables[0] || container;
        target?.focus?.({ preventScroll: true });
      });
    });

    const handleKeyDown = event => {
      if (closeOnEscape && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusables = getVisibleFocusableElements(container);
      if (!focusables.length) {
        event.preventDefault();
        container.focus?.({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const activeElement = document.activeElement;
      if (event.shiftKey && (activeElement === first || !container.contains(activeElement))) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    if (lockScroll) document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown, true);
    const returnFocusTarget = returnFocusRef?.current;

    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
      document.removeEventListener('keydown', handleKeyDown, true);
      if (lockScroll) document.body.style.overflow = previousOverflow;
      window.requestAnimationFrame(() => {
        const target = returnFocusTarget?.isConnected
          ? returnFocusTarget
          : previousFocus instanceof HTMLElement && previousFocus.isConnected
            ? previousFocus
            : null;
        target?.focus?.({ preventScroll: true });
      });
    };
  }, [active, closeOnEscape, containerRef, initialFocusRef, lockScroll, returnFocusRef]);
}
