// Web push for Play Now. Phones subscribe with the notification worker (push-worker/worker.js on Cloudflare).
// Choices are also kept on the phone so Settings can show them.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/** The notification worker's address. Empty until the worker is set up on Cloudflare. */
export const PUSH_URL = 'https://play-now-push.paradiseprintstt1.workers.dev';

export type PushGame = 'pw' | 'p2' | 'p4' | 'cp' | 'lp' | 'wl';
export const PUSH_GAMES: { key: PushGame; name: string }[] = [
  { key: 'pw', name: 'Play Whe' }, { key: 'p2', name: 'Pick 2' }, { key: 'p4', name: 'Pick 4' },
  { key: 'cp', name: 'Cash Pot' }, { key: 'lp', name: 'Lotto Plus' }, { key: 'wl', name: 'Win for Life' },
];
export type PushPrefs = { on: boolean; games: PushGame[]; results: boolean; hour: boolean; half: boolean };
export const DEFAULT_PREFS: PushPrefs = { on: false, games: ['pw'], results: true, hour: false, half: false };
const KEY = 'playnow.push';

export type PushSupport = 'ok' | 'not-ready' | 'ios-install' | 'unsupported' | 'blocked';

export function pushSupport(): PushSupport {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'unsupported';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
  if (ios && !standalone) return 'ios-install';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  if (!PUSH_URL) return 'not-ready';
  return 'ok';
}

export async function loadPrefs(): Promise<PushPrefs> {
  try { const s = await AsyncStorage.getItem(KEY); return s ? { ...DEFAULT_PREFS, ...JSON.parse(s) } : DEFAULT_PREFS; } catch { return DEFAULT_PREFS; }
}

function keyBytes(b64: string) {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** Turns notifications on (asks permission) or saves new choices. `test` sends a "Notifications are on" alert. */
export async function savePrefs(p: PushPrefs, test = false): Promise<PushPrefs> {
  const reg = await navigator.serviceWorker.ready;
  if (!p.on) {
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch(`${PUSH_URL}/unsubscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
  } else {
    if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') throw new Error('permission');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { key } = await (await fetch(`${PUSH_URL}/vapid`)).json();
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
    }
    const r = await fetch(`${PUSH_URL}/subscribe`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), games: p.games, results: p.results, hour: p.hour, half: p.half, test }),
    });
    if (!r.ok) throw new Error('server');
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(p));
  return p;
}
