// ID copy: photos of the front and back of an IC (or another card or paper) on one A4 page, with a "for this use only" band across each one.
// Nothing is saved by this tool and nothing is sent anywhere.
export type IdKind = { k: string; n: string; sub: string; aspect: number; sides: number; w: number; bigW: number };
// aspect 0 means the photo is kept whole (no cut), for papers of any shape.
export const ID_KINDS: IdKind[] = [
  { k: 'ic', n: 'IC', sub: 'MyKad, front and back', aspect: 85.6 / 54, sides: 2, w: 85.6, bigW: 120 },
  { k: 'licence', n: 'Licence', sub: 'Driving licence, front and back', aspect: 85.6 / 54, sides: 2, w: 85.6, bigW: 120 },
  { k: 'card', n: 'Other card', sub: 'Bank, work or student card', aspect: 85.6 / 54, sides: 2, w: 85.6, bigW: 120 },
  { k: 'passport', n: 'Passport', sub: 'The page with your photo', aspect: 125 / 88, sides: 1, w: 125, bigW: 165 },
  { k: 'paper', n: 'Paper', sub: 'Any paper or certificate', aspect: 0, sides: 1, w: 150, bigW: 180 },
];
export const kindOfId = (k: string) => ID_KINDS.find((x) => x.k === k) || ID_KINDS[0];
export const PAGE = { w: 210, h: 297 };
export type Slot = { x: number; y: number; w: number; h: number };
export * from './cropFree';
import type { Rect } from './cropFree';
/** Where each picture sits on the A4 page, in millimetres. Each picture keeps the shape the person cut. Front on top, back below, both in the middle. */
export function idSlots(kind: string, aspects: number[], big: boolean): Slot[] {
  const K = kindOfId(kind); const n = K.sides === 1 ? 1 : Math.min(2, Math.max(1, aspects.length || 1)); const gap = 24;
  const hMax = n === 2 ? (big ? 100 : 80) : (big ? 190 : 150); const out: Slot[] = []; const dims: { w: number; h: number }[] = [];
  for (let i = 0; i < n; i++) {
    const asp = aspects[i] > 0 ? aspects[i] : K.aspect > 0 ? K.aspect : 1.4; let w = Math.min(190, big ? K.bigW : K.w); let h = w / asp; if (h > hMax) { h = hMax; w = h * asp; }
    dims.push({ w: Math.round(w * 100) / 100, h: Math.round(h * 100) / 100 });
  }
  const total = dims.reduce((a, d) => a + d.h, 0) + (n - 1) * gap; const top = Math.max(16, Math.round(Math.min(40, (PAGE.h - total) / 3) * 100) / 100); let y = top;
  dims.forEach((d) => { out.push({ x: Math.round(((PAGE.w - d.w) / 2) * 100) / 100, y: Math.round(y * 100) / 100, w: d.w, h: d.h }); y += d.h + gap; });
  return out;
}
export type Mark = { on: boolean; text: string; color: string; strength: number; place: 'middle' | 'corner' | 'low' };
export const MARK_COLORS = ['#111111', '#c0392b', '#1f3fa8', '#6b6b6b'];
export const MARK_PLACES: { k: Mark['place']; n: string }[] = [{ k: 'middle', n: 'Middle' }, { k: 'corner', n: 'Corner' }, { k: 'low', n: 'Lower' }];
export const MARK_STRENGTH = [{ n: 'Light', v: 0.45 }, { n: 'Normal', v: 0.7 }, { n: 'Strong', v: 0.95 }];
export const DEFAULT_MARK: Mark = { on: true, text: 'FOR PRIVATE USE ONLY', color: '#111111', strength: 0.7, place: 'corner' };
export const markText = (t: string) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 60);
export const idIssues = (m: Mark): string[] => (m.on && !markText(m.text) ? ['Type the words for the band, or turn it off.'] : []);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const centre = (p: Mark['place']) => (p === 'corner' ? { x: 0.14, y: 0.24 } : p === 'low' ? { x: 0.5, y: 0.78 } : { x: 0.5, y: 0.5 });
const safeSrc = (s: string) => (/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s) || /^file:\/\/[^"'<>\s]+$/.test(s) ? s : '');
export const BAND_ANGLE = -35;
/** The band: two thin lines with the words between them, turned across the picture. It runs past the edges of the card, like a stamp across a copy. */
export type BandGeo = { left: number; top: number; len: number; bh: number; fs: number; col: string; op: number; text: string; low: boolean };
/** Where the band sits on one picture, in millimetres (shared by the printed page and the quick preview drawn in the app). */
export function bandGeo(m: Mark, slot: Slot): BandGeo | null {
  const t = markText(m.text); if (!m.on || !t) return null;
  const c = centre(m.place); let fs = Math.max(2.6, Math.min(4.2, (slot.w * 0.85) / Math.max(10, t.length) / 0.62));
  // The band is as long as its words need, but never much longer than the card is wide. Long words get smaller letters so they stay inside the band.
  const rad = (Math.abs(BAND_ANGLE) * Math.PI) / 180; const low = m.place === 'low';
  // Lower: the whole band stays on the card (no lines out on the white paper), so it is kept short enough to fit the card's height.
  const maxLen = Math.min(Math.hypot(slot.w, slot.h) * 0.9, slot.w * 1.0, low ? (slot.h * 0.9) / Math.sin(rad) : Infinity); const need = (f: number) => t.length * (f * 0.68 + 0.25) + 10;
  if (need(fs) > maxLen) fs = Math.max(1.6, ((maxLen - 10) / t.length - 0.25) / 0.68);
  const bh = Math.round(fs * 1.9 * 100) / 100;
  const len = Math.round(Math.min(maxLen, need(fs)) * 100) / 100; // just longer than the words, so it only slips a little past the card
  // A long band is moved in from the corner or the edge so most of it stays on the card (a short one keeps its place and may slip a little past it).
  const ang = (Math.abs(BAND_ANGLE) * Math.PI) / 180; const cx = Math.max(c.x * slot.w, (len * Math.cos(ang)) / 2 - 0.22 * slot.w); const cy = Math.max(c.y * slot.h, (len * Math.sin(ang)) / 2 - 0.2 * slot.h);
  let cxx = cx; let cyy = cy;
  if (low) {
    const hx = (len * Math.cos(rad)) / 2 + (bh * Math.sin(rad)) / 2; const hy = (len * Math.sin(rad)) / 2 + (bh * Math.cos(rad)) / 2;
    cxx = Math.min(Math.max(0.5 * slot.w, hx), Math.max(hx, slot.w - hx)); cyy = Math.min(Math.max(c.y * slot.h, hy), Math.max(hy, slot.h - hy));
  }
  const col = MARK_COLORS.includes(m.color) ? m.color : MARK_COLORS[0]; const op = Math.min(1, Math.max(0.3, m.strength));
  return { left: Math.round((cxx - len / 2) * 100) / 100, top: Math.round((cyy - bh / 2) * 100) / 100, len, bh, fs, col, op, text: t, low };
}
export function bandHtml(m: Mark, slot: Slot): string {
  const g = bandGeo(m, slot); if (!g) return '';
  const band = '<div style="position:absolute;left:' + g.left + 'mm;top:' + g.top + 'mm;width:' + g.len + 'mm;height:' + g.bh + 'mm;transform:rotate(' + BAND_ANGLE + 'deg);border-top:.35mm solid ' + g.col + ';border-bottom:.35mm solid ' + g.col + ';background:rgba(255,255,255,.35);color:' + g.col + ';opacity:' + g.op + ';font:700 ' + g.fs + 'mm/' + g.bh + 'mm Arial,Helvetica,sans-serif;text-align:center;letter-spacing:.25mm;white-space:nowrap">' + esc(g.text) + '</div>';
  return g.low ? '<div style="position:absolute;left:0;top:0;width:' + slot.w + 'mm;height:' + slot.h + 'mm;overflow:hidden">' + band + '</div>' : band;
}
export function renderIdCopy(imgs: string[], slots: Slot[], m: Mark): string {
  const css = '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:210mm 297mm;margin:0}html,body{margin:0;padding:0;background:#fff}body{width:210mm;height:296.5mm;position:relative;overflow:hidden}.s{position:absolute}.s img{display:block;width:100%;height:100%}';
  const body = slots.map((s, i) => { const src = safeSrc(imgs[i] || ''); return '<div class="s" style="left:' + s.x + 'mm;top:' + s.y + 'mm;width:' + s.w + 'mm;height:' + s.h + 'mm">' + (src ? '<img src="' + src + '">' + bandHtml(m, s) : '') + '</div>'; }).join('');
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + css + '</style></head><body>' + body + '</body></html>';
}
export const idFileName = (ext: string) => 'ID-copy-my-life-export' + ext;
