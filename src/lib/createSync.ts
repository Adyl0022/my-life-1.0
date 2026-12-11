// CREATE (CV, letters, receipts, invoices, agreements, pay slips) follows the account, for the owner account only
// (the same one that has photo and file sync). It reuses the normal sync of sync.ts (one row per key in user_data, the newest edit wins).
// This file only handles the pictures inside those records (photo, logo, signature, QR): they go to the private bucket "my-files"
// and come back to the phone on a new phone. A picture that cannot be sent or fetched now is kept as it is and tried again at the next sync.
import { upFile, downFile } from './filesSync';

/** The saved records of CREATE that follow the owner account. */
export const CREATE_KEYS = ['ml_cvs', 'ml_letters', 'ml_letterme', 'ml_bizdocs', 'ml_bizcos', 'ml_bizprofile', 'ml_mysign', 'ml_agreements', 'ml_payslips', 'ml_staff'];
const IMG = /\.(jpe?g|png|webp|gif)(\?.*)?$/i;
const onPhone = (s: string) => /^(file:|\/)/.test(s) && IMG.test(s);

async function walk(v: any, fn: (s: string, path: string) => Promise<string>, path: string): Promise<any> {
  if (typeof v === 'string') return (onPhone(v) || v.startsWith('sb:')) ? fn(v, path) : v;
  if (Array.isArray(v)) return Promise.all(v.map((x, i) => walk(x, fn, path + '/' + i)));
  if (!v || typeof v !== 'object') return v;
  const out: any = {};
  for (const k of Object.keys(v)) out[k] = await walk(v[k], fn, path + '/' + k);
  return out;
}
/** Phone to cloud: every picture on the phone is sent once and replaced by its cloud name. One that cannot be read is left as it was. */
export function packCreate(uid: string, key: string, v: any): Promise<any> {
  return walk(v, async (s, p) => { if (s.startsWith('sb:')) return s; const r = await upFile(uid, key + p + '|' + s, s, /\.png/i.test(s) ? 'image/png' : /\.webp/i.test(s) ? 'image/webp' : 'image/jpeg', 'create'); return r || s; }, '');
}
/** Cloud to phone: every cloud name is downloaded into the app's storage. One that cannot be fetched now stays as a cloud name until the next sync. */
export function unpackCreate(v: any): Promise<any> {
  return walk(v, async (s) => (s.startsWith('sb:') ? ((await downFile(s)) || s) : s), '');
}
