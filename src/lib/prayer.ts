import { useHidden } from './hidden';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStored, getItem } from './store';
import { syncPrayerAlerts as _syncPrayerAlerts, clearPrayerAlerts, Alert, TG_DEFAULT, Toggles } from './adhan';
import { timed } from './bootlog';
import { coalesced, shared } from './coalesce';
import { calcMonth, inMalaysiaArea } from './prayerCalc';
const syncPrayerAlerts = timed('syncPrayerAlerts', coalesced(_syncPrayerAlerts, 'syncPrayerAlerts'));
import { Platform, AppState } from 'react-native';
import { withNavBar } from './permNav';

export const ZONES: { code: string; name: string; lat: number; lon: number }[] = [
  { code: 'WLY01', name: 'Kuala Lumpur & Putrajaya', lat: 3.139, lon: 101.687 },
  { code: 'SGR03', name: 'Petaling, Selangor (Shah Alam, Petaling Jaya, Subang Jaya)', lat: 3.0738, lon: 101.5183 },
  { code: 'SGR02', name: 'Gombak, Selangor (Selayang, Rawang, Batu Caves)', lat: 3.243, lon: 101.655 },
  { code: 'SGR04', name: 'Hulu Langat, Selangor (Kajang, Bangi, Ampang)', lat: 2.993, lon: 101.787 },
  { code: 'SGR05', name: 'Sepang, Selangor (Cyberjaya, Dengkil, KLIA)', lat: 2.815, lon: 101.745 },
  { code: 'SGR08', name: 'Klang, Selangor (Klang, Port Klang, Kapar)', lat: 3.043, lon: 101.449 },
  { code: 'SGR09', name: 'Kuala Langat, Selangor (Banting, Jenjarom, Morib)', lat: 2.816, lon: 101.502 },
  { code: 'SGR07', name: 'Kuala Selangor, Selangor (Puncak Alam, Tanjong Karang)', lat: 3.34, lon: 101.25 },
  { code: 'SGR06', name: 'Sabak Bernam, Selangor (Sungai Besar, Sekinchan)', lat: 3.77, lon: 100.985 },
  { code: 'SGR01', name: 'Hulu Selangor, Selangor (Kuala Kubu Bharu, Batang Kali)', lat: 3.565, lon: 101.655 },
  { code: 'JHR02', name: 'Johor Bahru', lat: 1.4927, lon: 103.7414 },
  { code: 'PNG01', name: 'Pulau Pinang', lat: 5.4141, lon: 100.3288 },
  { code: 'PRK02', name: 'Ipoh, Perak', lat: 4.5975, lon: 101.0901 },
  { code: 'KDH01', name: 'Alor Setar, Kedah', lat: 6.1248, lon: 100.3678 },
  { code: 'MLK01', name: 'Melaka', lat: 2.1896, lon: 102.2501 },
  { code: 'NGS01', name: 'Seremban, Negeri Sembilan', lat: 2.7258, lon: 101.9424 },
  { code: 'PHG02', name: 'Kuantan, Pahang', lat: 3.8077, lon: 103.326 },
  { code: 'TRG01', name: 'Kuala Terengganu', lat: 5.3296, lon: 103.137 },
  { code: 'KTN03', name: 'Kota Bharu, Kelantan', lat: 6.1254, lon: 102.2381 },
  { code: 'PLS01', name: 'Kangar, Perlis', lat: 6.4414, lon: 100.1986 },
  { code: 'SBH07', name: 'Kota Kinabalu, Sabah', lat: 5.9804, lon: 116.0735 },
  { code: 'SWK12', name: 'Kuching, Sarawak (Bau, Lundu, Sematan, Siburan, Padawan)', lat: 1.5535, lon: 110.3593 },
  { code: 'SWK11', name: 'Samarahan, Sarawak (Serian, Simunjan, Asajaya, Tebedu)', lat: 1.46, lon: 110.5 },
  { code: 'SWK10', name: 'Sri Aman, Sarawak (Betong, Saratok, Lubok Antu, Kabong)', lat: 1.24, lon: 111.463 },
  { code: 'SWK09', name: 'Sarikei, Sarawak (Bintangor, Daro, Matu, Julau, Tanjung Manis)', lat: 2.127, lon: 111.521 },
  { code: 'SWK08', name: 'Sibu, Sarawak (Mukah, Dalat, Kanowit, Selangau, Balingian)', lat: 2.287, lon: 111.83 },
  { code: 'SWK07', name: 'Kapit, Sarawak (Song, Nanga Merit, Bukit Mabong)', lat: 2.017, lon: 112.933 },
  { code: 'SWK06', name: 'Bintulu, Sarawak (Tatau, Sebauh, Pandan)', lat: 3.171, lon: 113.042 },
  { code: 'SWK05', name: 'Miri, Sarawak (Marudi, Niah, Bekenu, Mulu, Long Lama)', lat: 4.399, lon: 113.991 },
  { code: 'SWK04', name: 'Belaga, Sarawak (Sungai Asap, Long Murum, Long Busang)', lat: 2.707, lon: 113.783 },
  { code: 'SWK03', name: 'Limbang, Sarawak (Lawas, Sundar, Trusan, Nanga Medamit)', lat: 4.75, lon: 115.008 },
  { code: 'SWK02', name: 'Merapok, Sarawak', lat: 4.93, lon: 115.52 },
  { code: 'SWK01', name: 'Bario, Sarawak (Ba\'kelalan)', lat: 3.735, lon: 115.479 },
];
export const qiblaBearing = (lat: number, lon: number) => {
  const r = Math.PI / 180, kl = 21.4225 * r, p = lat * r, d = (39.8262 - lon) * r;
  const y = Math.sin(d) * Math.cos(kl), x = Math.cos(p) * Math.sin(kl) - Math.sin(p) * Math.cos(kl) * Math.cos(d);
  return Math.round(((Math.atan2(y, x) / r) + 360) % 360);
};
export type PT = { key: string; name: string; h: number; m: number; time12: string };
const NAMES: [string, string][] = [['fajr', 'Subuh'], ['syuruk', 'Syuruk'], ['dhuhr', 'Zohor'], ['asr', 'Asar'], ['maghrib', 'Maghrib'], ['isha', 'Isyak']];
export const f12 = (h: number, m: number) => ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const myNow = () => new Date(Date.now() + 8 * 3600 * 1000); // wall clock in Malaysia (UTC+8) read via getUTC*
const mk = (key: string, name: string, h: number, m: number): PT => ({ key, name, h, m, time12: f12(h, m) });

export type Place = { zone: string; lat: number; lon: number; auto: boolean; off?: number; method?: string }; // off: clock offset in seconds (28800 for Malaysian sources)
type Month = { zone: string; prayers: any[]; src: 'waktusolat' | 'jakim' | 'calc'; method?: string };
const DEV_OFF = () => -new Date().getTimezoneOffset() * 60; // this phone's own clock offset in seconds
const devNow = () => new Date(Date.now() + DEV_OFF() * 1000); // wall clock of the phone, read via getUTC*
// Clock offset (seconds) used for the given day of a month: Malaysian time for the online sources, the phone's clock for calculated places.
function dayOff(m: Month, d: Date): number { if (m.src !== 'calc') return 8 * 3600; const row = m.prayers.find((x) => x.day === d.getUTCDate()); return row ? row.off : DEV_OFF(); }
const HOSTS = ['https://api.waktusolat.app/v2', 'https://api.waktusolat.app/api/v2'];

// A server that does not answer is given up after 12 seconds, so the next one is tried.
async function getJson(url: string) {
  const c = new AbortController(); const k = setTimeout(() => c.abort(), 12000);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(k); }
}
/** True when the saved or received month really is the month asked for. */
function covers(m: Month, y: number, mo: number): boolean {
  if (!m || !Array.isArray(m.prayers) || !m.prayers.length) return false;
  if (m.src !== 'jakim') return true;
  return m.prayers.some((x) => String(x.date).toLowerCase() === ('01-' + MON[mo - 1] + '-' + y).toLowerCase());
}
/** One month for a zone. In Selangor and Sarawak JAKIM is asked first, because it has all the new zones. */
async function monthByZone(zone: string, y: number, mo: number): Promise<Month> {
  const jk = async () => { const m = await monthJakim(zone, y, mo); if (!covers(m, y, mo)) throw new Error('other month'); return m; };
  const ws = () => monthByZoneWs(zone, y, mo);
  const [a, b] = /^(SGR|SWK)/.test(zone) ? [jk, ws] : [ws, jk];
  try { return await a(); } catch (e) { return b(); }
}
async function monthByGps(lat: number, lon: number, y: number, mo: number): Promise<Month> {
  let err: any;
  for (const h of HOSTS) {
    try {
      const j = await getJson(`${h}/solat/gps/${lat.toFixed(4)}/${lon.toFixed(4)}?year=${y}&month=${mo}`);
      if (j && j.zone && Array.isArray(j.prayers) && j.prayers.length) return { zone: j.zone, prayers: j.prayers, src: 'waktusolat' };
    } catch (e) { err = e; }
  }
  throw err || new Error('gps failed');
}
async function monthByZoneWs(zone: string, y: number, mo: number): Promise<Month> {
  let err: any;
  for (const h of HOSTS) {
    try { const j = await getJson(`${h}/solat/${zone}?year=${y}&month=${mo}`); if (j && Array.isArray(j.prayers) && j.prayers.length) return { zone, prayers: j.prayers, src: 'waktusolat' }; } catch (e) { err = e; }
  }
  throw err || new Error('zone failed');
}
async function monthJakim(zone: string, y?: number, mo?: number): Promise<Month> {
  const j = await getJson('https://www.e-solat.gov.my/index.php?r=esolatApi/TakwimSolat&period=month&zone=' + zone + (y && mo ? '&year=' + y + '&month=' + mo : ''));
  if (!j || !Array.isArray(j.prayerTime) || !j.prayerTime.length) throw new Error('empty');
  return { zone, prayers: j.prayerTime, src: 'jakim' };
}
function dayFrom(m: Month, d: Date): PT[] | null {
  if (m.src === 'calc') {
    const row = m.prayers.find((x) => x.day === d.getUTCDate()); if (!row) return null;
    return NAMES.map(([k, n]) => { const s = ((row[k] + row.off) % 86400 + 86400) % 86400; return mk(k, n, Math.floor(s / 3600), Math.floor((s % 3600) / 60)); });
  }
  if (m.src === 'waktusolat') {
    const row = m.prayers.find((x) => x.day === d.getUTCDate()); if (!row) return null;
    return NAMES.map(([k, n]) => { const s = ((row[k] + 8 * 3600) % 86400 + 86400) % 86400; return mk(k, n, Math.floor(s / 3600), Math.floor((s % 3600) / 60)); });
  }
  const want = String(d.getUTCDate()).padStart(2, '0') + '-' + MON[d.getUTCMonth()] + '-' + d.getUTCFullYear();
  const row = m.prayers.find((x) => String(x.date).toLowerCase() === want.toLowerCase()); if (!row) return null;
  const f: any = { fajr: 'fajr', syuruk: 'syuruk', dhuhr: 'dhuhr', asr: 'asr', maghrib: 'maghrib', isha: 'isha' };
  return NAMES.map(([k, n]) => { const p = String(row[f[k]]).split(':'); return mk(k, n, +p[0], +p[1]); });
}
function cached<T>(key: string, load: () => Promise<T>): Promise<T> { return shared('c:' + key, () => _cached(key, load)); }
async function _cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  try { const c = await AsyncStorage.getItem(key); if (c) return JSON.parse(c); } catch (e) {}
  const v = await load();
  try { await AsyncStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  return v;
}
// ask = false (the Dashboard card and the assistant): never opens the permission popup, only uses a location you already allowed.
const whereAmI = timed('whereAmI', (fresh = false, ask = true) => shared('loc:' + fresh + ':' + ask, () => _whereAmI(fresh, ask), fresh ? 0 : 60000));
async function _whereAmI(fresh = false, ask = true): Promise<{ lat: number; lon: number }> {
  const perm = ask ? await withNavBar(() => Location.requestForegroundPermissionsAsync()) : await Location.getForegroundPermissionsAsync();
  if (perm.status !== 'granted') throw new Error('denied');
  const last = fresh ? null : await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 }).catch(() => null);
  const pos = last || (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  return { lat: pos.coords.latitude, lon: pos.coords.longitude };
}

// Rough Malaysia box (Peninsular, Sabah, Sarawak). Used only to warn people who are clearly somewhere else.
export const inMalaysia = (lat: number, lon: number) => inMalaysiaArea(lat, lon);
const calcOf = (lat: number, lon: number, yy: number, mm: number) => ({ zone: 'CALC', src: 'calc', ...calcMonth(lat, lon, yy, mm) } as Month);

export type Mode = { auto: boolean; zone: string; v?: number }; // v 3: picked from the 2027 list (2: before Sarawak was updated)
// From 1 January 2027 Selangor has nine prayer time zones, one for each district, and the old codes SGR01 to SGR03 now mean other places.
// The online service can still answer a location in Selangor with an old area, so the district is worked out here from the nearest town.
const SGR_TOWNS: Record<string, [number, number][]> = {
  SGR01: [[3.565, 101.655], [3.467, 101.64], [3.363, 101.61], [3.425, 101.563], [3.636, 101.566], [3.5, 101.634], [3.6, 101.4]],
  SGR02: [[3.321, 101.576], [3.243, 101.655], [3.237, 101.684], [3.225, 101.725], [3.285, 101.515], [3.258, 101.552], [3.205, 101.76], [3.215, 101.578]],
  SGR03: [[3.074, 101.518], [3.107, 101.607], [3.05, 101.585], [3.025, 101.617], [3.022, 101.705], [2.995, 101.71], [3.193, 101.592], [3.15, 101.59], [3.105, 101.455], [3.13, 101.55], [2.98, 101.615], [3.19, 101.52]],
  SGR04: [[2.993, 101.787], [2.92, 101.785], [2.952, 101.843], [3.045, 101.77], [3.113, 101.815], [3.15, 101.765], [2.875, 101.872], [3.17, 101.9]],
  SGR05: [[2.922, 101.655], [2.815, 101.745], [2.86, 101.68], [2.69, 101.75], [2.745, 101.707], [2.6, 101.69], [2.64, 101.715], [2.945, 101.615], [2.83, 101.7]],
  SGR06: [[3.77, 100.985], [3.675, 100.985], [3.505, 101.105], [3.65, 101.1], [3.78, 100.87], [3.55, 101.15]],
  SGR07: [[3.34, 101.25], [3.424, 101.18], [3.31, 101.41], [3.38, 101.41], [3.225, 101.307], [3.23, 101.43], [3.46, 101.14], [3.42, 101.35]],
  SGR08: [[3.043, 101.449], [3.0, 101.392], [3.14, 101.375], [3.137, 101.443], [2.995, 101.54], [3.02, 101.255], [2.99, 101.44]],
  SGR09: [[2.816, 101.502], [2.905, 101.467], [2.885, 101.5], [2.75, 101.443], [2.658, 101.562], [2.87, 101.37], [2.945, 101.58], [2.93, 101.545]],
};
// Sarawak went from nine zones to twelve on the same day, and every number moved (Kuching was SWK08 and is SWK12; SWK08 is Sibu now).
const SWK_TOWNS: Record<string, [number, number][]> = {
  SWK01: [[3.735, 115.479], [3.974, 115.618]],
  SWK03: [[4.75, 115.008], [4.855, 115.405], [4.89, 115.21], [4.79, 115.27], [4.53, 114.93]],
  SWK04: [[2.707, 113.783], [3.07, 113.93], [2.65, 114.37], [2.2, 114.5]],
  SWK05: [[4.399, 113.991], [4.06, 113.845], [4.18, 114.32], [4.05, 114.81], [3.8, 113.76], [3.7, 113.62], [3.93, 114.06], [3.766, 114.39], [3.7, 114.15], [3.86, 114.71], [3.3, 114.78]],
  SWK06: [[3.171, 113.042], [2.876, 112.853], [3.112, 113.25], [3.16, 113.69]],
  SWK07: [[2.017, 112.933], [2.01, 112.55], [2.27, 113.08], [1.8, 113.6]],
  SWK08: [[2.287, 111.83], [2.898, 112.09], [2.74, 111.94], [2.86, 111.88], [2.82, 111.71], [2.525, 112.33], [2.1, 112.153], [2.92, 112.53]],
  SWK09: [[2.127, 111.521], [2.17, 111.63], [2.52, 111.43], [2.68, 111.53], [2.02, 111.91], [1.88, 111.68], [2.15, 111.35], [2.23, 111.2], [2.15, 111.25]],
  SWK10: [[1.41, 111.53], [1.74, 111.34], [1.8, 111.12], [1.79, 111.42], [1.57, 111.42], [1.47, 111.46], [1.6, 111.27], [1.24, 111.463], [1.36, 111.17], [1.13, 111.12], [1.13, 111.67], [1.04, 111.83], [1.7, 111.5]],
  SWK11: [[1.46, 110.5], [1.58, 110.6], [1.55, 110.73], [1.39, 110.75], [1.52, 110.93], [1.65, 111.02], [1.25, 110.68], [1.166, 110.565], [1.02, 110.36], [1.04, 110.75]],
  SWK12: [[1.5535, 110.3593], [1.55, 110.42], [1.485, 110.347], [1.36, 110.4], [1.25, 110.28], [1.417, 110.15], [1.67, 109.85], [1.8, 109.77], [1.73, 110.32], [1.7, 110.45]],
};
/** States whose zone codes changed meaning on 1 January 2027. Their zone is always worked out here, never taken from the service. */
const MOVED = /^(SGR|SWK)/;
const apart = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, b - d);
/** The right zone for a place the service puts in Selangor or Sarawak. Merapok, the small area by the Sabah border, was SWK09 and is SWK02. */
export function movedZone(code: string, lat: number, lon: number): string {
  if (/^SWK0[29]$/.test(code) && lat > 4.8 && lon > 115.3) return 'SWK02';
  let best = code, bd = Infinity;
  Object.entries(/^SWK/.test(code) ? SWK_TOWNS : SGR_TOWNS).forEach(([k, l]) => l.forEach(([a, b]) => { const d = apart(a, b, lat, lon); if (d < bd) { bd = d; best = k; } }));
  return best;
}
/** The closest zone, used only when the online service cannot place the location. */
function nearestZone(lat: number, lon: number): string {
  const l: [string, number][] = ZONES.map((z) => [z.code, apart(z.lat, z.lon, lat, lon)]);
  l.push(['WLY01', apart(2.926, 101.696, lat, lon)]); // Putrajaya
  Object.entries({ ...SGR_TOWNS, ...SWK_TOWNS }).forEach(([k, t]) => t.forEach(([a, b]) => l.push([k, apart(a, b, lat, lon)])));
  return l.sort((a, b) => a[1] - b[1])[0][0];
}
/** A zone picked by hand before the change: SGR01 was "Shah Alam, Petaling, Gombak", which is Petaling now, and SWK08 was Kuching. */
const zoneOf = (m: Mode) => (m.zone === 'SGR01' && !m.v ? 'SGR03' : m.zone === 'SWK08' && (m.v || 0) < 3 ? 'SWK12' : m.zone);
const gpsKey = (lat: number, lon: number, y: number, mo: number) => `ml_pt_g3_${lat.toFixed(2)}_${lon.toFixed(2)}_${y}-${mo}`;
const zoneKey = (code: string, y: number, mo: number) => `ml_pt_z3_${code}_${y}-${mo}`;
/** Months saved by an older version are still good, except in Selangor and Sarawak. */
async function older(key: string, y: number, mo: number): Promise<Month | null> {
  try { const c = await AsyncStorage.getItem(key); const m: Month | null = c ? JSON.parse(c) : null; return m && !MOVED.test(m.zone) && covers(m, y, mo) ? m : null; } catch (e) { return null; }
}
// Today's and tomorrow's times (Syuruk left out) from the month already saved on the phone. No location, no network and no screen logic, so it is safe to call
// from a background timer (used by Siri on the iPhone). Gives null when no month is saved yet.
export async function savedPrayerTimes(): Promise<{ today: PT[]; tomorrow: PT[] } | null> {
  try {
    const mode = await getItem<Mode>('ml_prayer_mode', { auto: true, zone: 'WLY01' });
    const last = await getItem<{ lat: number; lon: number; zone: string } | null>('ml_prayer_last', null);
    const away = mode.auto && !!last && !inMalaysia(last.lat, last.lon);
    const nd = away ? devNow() : myNow(); const td = new Date(nd.getTime() + 86400000);
    const keyOf = (d: Date) => { const y = d.getUTCFullYear(), mo = d.getUTCMonth() + 1; return mode.auto ? (last ? gpsKey(last.lat, last.lon, y, mo) : '') : zoneKey((ZONES.find((x) => x.code === zoneOf(mode)) || ZONES[0]).code, y, mo); };
    const read = async (d: Date): Promise<PT[] | null> => { if (away) return dayFrom(calcOf(last!.lat, last!.lon, d.getUTCFullYear(), d.getUTCMonth() + 1), d); const k = keyOf(d); if (!k) return null; const raw = await AsyncStorage.getItem(k); const m: Month | null = raw ? JSON.parse(raw) : null; return m ? dayFrom(m, d) : null; };
    const today = await read(nd); if (!today) return null;
    const tomorrow = (await read(td)) || [];
    return { today: today.filter((t) => t.key !== 'syuruk'), tomorrow: tomorrow.filter((t) => t.key !== 'syuruk') };
  } catch (e) { return null; }
}

export function usePrayer(passive = false) {
  const [mode, setMode] = useStored<Mode>('ml_prayer_mode', { auto: true, zone: 'WLY01' });
  const [lastPlace, setLastPlace] = useStored<{ lat: number; lon: number; zone: string } | null>('ml_prayer_last', null);
  const [times, setTimes] = useState<PT[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading');
  const [place, setPlace] = useState<Place | null>(null);
  const [tick, setTick] = useState(0);
  const [month, setMonth] = useState<Month | null>(null);
  const [month2, setMonth2] = useState<Month | null>(null);
  const [locName, setLocName] = useState('');
  const [updAt, setUpdAt] = useStored<number>('ml_prayer_upd', 0);
  const freshRef = useRef(false);
  const readyRef = useRef(false);
  const [lead] = useStored<number>('ml_prayer_lead', 0);
  const [tgRaw] = useStored<Partial<Toggles>>('ml_toggles', {});
  const tgs = { ...TG_DEFAULT, ...tgRaw };
  const [alarms] = useStored<Record<string, boolean>>('ml_prayer_alerts', { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true });
  const hid = useHidden();
  const [clock, setClock] = useState(0);
  const dayId = new Date(Date.now() + (place ? place.off ?? 28800 : 28800) * 1000).toISOString().slice(0, 10);
  // Re-check the location when the app comes back after being away for 5+ minutes (never on permission dialogs, which only blink the app).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let left = 0;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') left = Date.now();
      else if (st === 'active' && left && Date.now() - left > 5 * 60 * 1000) { left = 0; setTick((x) => x + 1); }
    });
    return () => sub.remove();
  }, []);
  useEffect(() => { const t = setInterval(() => setClock((c) => c + 1), 30000); return () => clearInterval(t); }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      setStatus((x) => (x === 'ready' ? x : 'loading'));
      let nd = myNow(); let y = nd.getUTCFullYear(), mo = nd.getUTCMonth() + 1; let intl = false;
      try {
        let m: Month; let lat: number, lon: number; let auto = mode.auto;
        let get: (yy: number, mm: number) => Promise<Month>;
        if (mode.auto) {
          let c: { lat: number; lon: number };
          const fr = freshRef.current; freshRef.current = false;
          try { c = await whereAmI(fr, !passive); } catch (e: any) {
            if (lastPlace) c = { lat: lastPlace.lat, lon: lastPlace.lon };
            else { if (alive) setStatus(e && e.message === 'denied' ? 'denied' : 'error'); return; }
          }
          lat = c.lat; lon = c.lon;
          // Outside Malaysia: work the times out on the phone, on the phone's own clock. Nothing is sent online.
          intl = !inMalaysia(lat, lon);
          if (intl) { nd = devNow(); y = nd.getUTCFullYear(); mo = nd.getUTCMonth() + 1; }
          get = intl ? (yy, mm) => Promise.resolve(calcOf(lat, lon, yy, mm)) : (yy, mm) => cached(gpsKey(lat, lon, yy, mm), async () => {
            const old = await older(`ml_pt_gps_${lat.toFixed(2)}_${lon.toFixed(2)}_${yy}-${mm}`, yy, mm); if (old) return old;
            let m: Month;
            try { m = await monthByGps(lat, lon, yy, mm); } catch (e) { return monthByZone(nearestZone(lat, lon), yy, mm); }
            return MOVED.test(m.zone) ? monthByZone(movedZone(m.zone, lat, lon), yy, mm) : m;
          });
          m = await get(y, mo);
          if (alive) setLastPlace({ lat, lon, zone: m.zone });
          if (Platform.OS !== 'web') shared('geo:' + lat.toFixed(3) + ',' + lon.toFixed(3), () => Location.reverseGeocodeAsync({ latitude: lat, longitude: lon }), 600000).then((r) => { const a: any = r && r[0]; if (a && alive) setLocName([a.district || a.subregion || a.city, a.region].filter(Boolean).join(', ')); }).catch(() => {});
        } else {
          const z = ZONES.find((x) => x.code === zoneOf(mode)) || ZONES[0]; lat = z.lat; lon = z.lon; auto = false;
          get = (yy, mm) => cached(zoneKey(z.code, yy, mm), async () => (await older(`ml_pt_${z.code}_${yy}-${mm}`, yy, mm)) || monthByZone(z.code, yy, mm));
          m = await get(y, mo);
          if (alive) setLocName('');
        }
        const t = dayFrom(m, nd); if (!t) throw new Error('nodate');
        if (alive) { readyRef.current = true; setMonth(m); setTimes(t); setPlace({ zone: m.zone, lat, lon, auto, off: dayOff(m, nd), method: m.method }); setStatus('ready'); setUpdAt(Date.now()); }
        // Next month too, when the alert window (12 days) crosses the month end.
        const dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
        if (nd.getUTCDate() + 12 > dim) { try { const m2 = await get(mo === 12 ? y + 1 : y, mo === 12 ? 1 : mo + 1); if (alive) setMonth2(m2); } catch (e) { if (alive) setMonth2(null); } } else if (alive) setMonth2(null);
      } catch (e) { if (alive) setStatus('error'); }
    })();
    return () => { alive = false; };
  }, [mode.auto, mode.zone, tick, dayId]);

  // iPhone only: show the times at once from the last place and the month already saved on the phone, while the real location is still being found (about 1.5 s or more).
  // The normal check above still runs and replaces this as soon as it has the answer; this never changes what is saved or planned.
  useEffect(() => {
    if (Platform.OS !== 'ios' || !mode.auto || !lastPlace || readyRef.current) return;
    let alive = true;
    (async () => {
      try {
        const away = !inMalaysia(lastPlace.lat, lastPlace.lon);
        const nd = away ? devNow() : myNow(); const y = nd.getUTCFullYear(), mo = nd.getUTCMonth() + 1;
        const raw = away ? null : await AsyncStorage.getItem(gpsKey(lastPlace.lat, lastPlace.lon, y, mo));
        const qm: Month | null = away ? calcOf(lastPlace.lat, lastPlace.lon, y, mo) : raw ? JSON.parse(raw) : null;
        const qt = qm ? dayFrom(qm, nd) : null;
        if (alive && !readyRef.current && qm && qt) { setMonth(qm); setTimes(qt); setPlace({ zone: qm.zone, lat: lastPlace.lat, lon: lastPlace.lon, auto: true, off: dayOff(qm, nd), method: qm.method }); setStatus('ready'); }
      } catch (e) { /* the normal check carries on */ }
    })();
    return () => { alive = false; };
  }, [mode.auto, lastPlace ? lastPlace.lat : 0, lastPlace ? lastPlace.lon : 0, dayId]);

  useEffect(() => {
    // iPhone: prayer notifications are not planned here (the phone uses another app for the call to prayer). The times are only shown.
    if (passive || Platform.OS === 'web' || Platform.OS === 'ios' || !month || !place || !hid.ready) return;
    if (!hid.on('islamic')) { clearPrayerAlerts(); return; } // Islamic Hub is off: no prayer alerts
    const list: Alert[] = [];
    for (let i = 0; i < 12; i++) {
      const offMs = (place.off ?? 28800) * 1000;
      const d = new Date(Date.now() + offMs + i * 86400000);
      const src = d.getUTCMonth() === new Date(Date.now() + offMs).getUTCMonth() ? month : month2;
      if (!src) break;
      const day = dayFrom(src, d); if (!day) continue;
      day.filter((p) => p.key !== 'syuruk' && alarms[p.key]).forEach((p) => list.push({ key: p.key, name: p.name, at: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), p.h, p.m) - dayOff(src, d) * 1000) }));
    }
    const zn = place.zone === 'CALC' ? 'your location' : ZONES.find((x) => x.code === place.zone)?.name.split(' (')[0] || place.zone;
    if (list.length) syncPrayerAlerts(list, zn); else clearPrayerAlerts();
  }, [month, month2, place, JSON.stringify(alarms), tgs.pr, tgs.qh, lead, hid.ready, hid.on('islamic')]);

  const nd = new Date(Date.now() + (place ? place.off ?? 28800 : 28800) * 1000); const mins = nd.getUTCHours() * 60 + nd.getUTCMinutes();
  const pick = (list: PT[]) => { let i = list.findIndex((p) => p.h * 60 + p.m > mins); const tomorrow = i < 0 && list.length > 0; if (tomorrow) i = 0; return list.length ? { ...list[i], tomorrow, idx: i, diff: list[i].h * 60 + list[i].m - mins + (tomorrow ? 1440 : 0) } : null; };
  const next = pick(times);
  const solat = times.filter((t) => t.key !== 'syuruk');
  const nextSolat = pick(solat);
  // Tomorrow's prayers, for the Today line of people whose day runs past midnight.
  const tmD = new Date(nd.getTime() + 86400000); const tmSrc = tmD.getUTCMonth() === nd.getUTCMonth() ? month : month2; const tomorrow = (tmSrc ? dayFrom(tmSrc, tmD) : null) || [];
  return { times, tomorrow, next, nextSolat, status, place, mode: { ...mode, zone: zoneOf(mode) }, setMode, retry: () => setTick((x) => x + 1), refreshLoc: () => { freshRef.current = true; setTick((x) => x + 1); }, locName, updAt, clock };
}
