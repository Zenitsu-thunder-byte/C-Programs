import { isNativeRuntime } from './appMode.js';

const trim = value => String(value || '').trim().replace(/\/+$/, '');
const publicSite = trim(import.meta.env?.VITE_PUBLIC_SITE_URL);

export const LEGAL_LINKS = Object.freeze({
  privacy: trim(import.meta.env?.VITE_PRIVACY_POLICY_URL) || (publicSite ? `${publicSite}/privacy.html` : '/privacy.html'),
  deletion: trim(import.meta.env?.VITE_ACCOUNT_DELETION_URL) || (publicSite ? `${publicSite}/account-deletion.html` : '/account-deletion.html'),
  terms: trim(import.meta.env?.VITE_TERMS_URL) || (publicSite ? `${publicSite}/terms.html` : '/terms.html'),
});

export async function openExternalUrl(url) {
  const target = String(url || '').trim();
  if (!target || typeof window === 'undefined') return false;
  if (isNativeRuntime() && /^https:\/\//i.test(target)) {
    try {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url: target });
      return true;
    } catch {
      // Fall through to the browser-safe path.
    }
  }
  window.open(target, '_blank', 'noopener,noreferrer');
  return true;
}

export function openLegalDocument(kind) {
  return openExternalUrl(LEGAL_LINKS[kind]);
}
