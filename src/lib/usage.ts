// Anonymous usage count: once a day the app tells the notification server "a device opened Play Now".
// It sends a random id made on this phone (no name, number or email), the phone type, whether the app is
// installed, and which game is open. People can turn it off in Settings.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { PUSH_URL } from '@/lib/push';
import { ttNow } from '@/lib/playwhe';

const KEY = 'playnow.usage';
type Usage = { id: string; off?: boolean; sent?: string };

async function load(): Promise<Usage> {
  try { const s = await AsyncStorage.getItem(KEY); if (s) return JSON.parse(s); } catch {}
  const id = 'd' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36);
  const u = { id };
  await AsyncStorage.setItem(KEY, JSON.stringify(u)).catch(() => {});
  return u;
}

export async function usageOn() { return !(await load()).off; }
export async function setUsageOn(on: boolean) { const u = await load(); await AsyncStorage.setItem(KEY, JSON.stringify({ ...u, off: !on })); }

export async function countVisit(game: string, version: string) {
  if (Platform.OS !== 'web' || !PUSH_URL) return;
  const u = await load();
  const day = ttNow().date;
  if (u.off || u.sent === day) return;
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Windows|Macintosh|Linux/i.test(ua) ? 'desktop' : 'other';
  const installed = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone || false;
  try {
    const r = await fetch(`${PUSH_URL}/hit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: u.id, os, installed, game, v: version }) });
    if (r.ok) await AsyncStorage.setItem(KEY, JSON.stringify({ ...u, sent: day }));
  } catch {}
}
