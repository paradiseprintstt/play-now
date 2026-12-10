// Install-to-home-screen helpers for the web app.
// Android Chrome gives us a one-tap install prompt; iPhone needs Share > Add to Home Screen.
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

type Kind = 'native' | 'installed' | 'android' | 'ios' | 'other';
const w = (typeof window !== 'undefined' ? window : undefined) as any;

const isStandalone = () => !!w && (w.matchMedia?.('(display-mode: standalone)').matches || w.navigator?.standalone === true);
const ua = () => (w?.navigator?.userAgent ?? '') as string;
export const isIOS = () => /iPhone|iPad|iPod/i.test(ua()) || (/Macintosh/.test(ua()) && (w?.navigator?.maxTouchPoints ?? 0) > 1);
const isAndroid = () => /Android/i.test(ua());

function kind(): Kind {
  if (Platform.OS !== 'web') return 'native';
  if (isStandalone()) return 'installed';
  if (isIOS()) return 'ios';
  if (isAndroid()) return 'android';
  return 'other';
}

/** Where the user is and whether a one-tap install is ready. */
export function useInstall() {
  const [, bump] = useState(0);
  useEffect(() => {
    if (!w) return;
    const on = () => bump((n) => n + 1);
    w.addEventListener('pn-install-ready', on);
    return () => w.removeEventListener('pn-install-ready', on);
  }, []);
  const k = kind();
  return { kind: k, canPrompt: !!w?.__pnInstall && k !== 'installed', justInstalled: safeGet('pn.installed') === '1' };
}

/** Shows Android's install pop-up. Returns true if the user accepted. */
export async function promptInstall(): Promise<boolean> {
  const e = w?.__pnInstall;
  if (!e) return false;
  e.prompt();
  const r = await e.userChoice.catch(() => null);
  w.__pnInstall = null;
  w.dispatchEvent(new Event('pn-install-ready'));
  return r?.outcome === 'accepted';
}

const DISMISS = 'pn.installDismissed';
export const bannerDismissed = () => { const t = Number(safeGet(DISMISS) || 0); return Date.now() - t < 5 * 864e5; };
export const dismissBanner = () => { try { localStorage.setItem(DISMISS, String(Date.now())); } catch {} };
function safeGet(k: string) { try { return typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null; } catch { return null; } }
