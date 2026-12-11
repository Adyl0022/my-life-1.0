// Turning a photo before it is cut: quarter turns (left or right) and a small tilt to straighten a photo that was taken crooked.
// The turned picture is drawn on a bigger canvas that holds the whole photo, so nothing is lost; the crop screen then cuts from that canvas.
import type { Rect } from './cropFree';

export type Turned = { uri: string; w: number; h: number };
const rad = (a: number) => (a * Math.PI) / 180;
/** The turn in degrees, kept between 0 and 360. */
export const wrapTurn = (a: number) => { const n = Math.round(a * 10) / 10 % 360; return n < 0 ? n + 360 : n; };
export const TILT_MAX = 45;
/** The size of the canvas that holds a w x h photo turned by a degrees. */
export function turnedBox(w: number, h: number, a: number): { w: number; h: number } {
  const t = rad(a), s = Math.abs(Math.sin(t)), c = Math.abs(Math.cos(t)); return { w: w * c + h * s, h: w * s + h * c };
}
/** The largest upright rectangle that fits inside a w x h photo turned by a degrees (no empty corners), in pixels. */
export function insideSize(w: number, h: number, a: number): { w: number; h: number } {
  const t = rad(a), s = Math.abs(Math.sin(t)), c = Math.abs(Math.cos(t));
  if (s < 1e-6) return { w, h }; if (c < 1e-6) return { w: h, h: w };
  const long = Math.max(w, h), short = Math.min(w, h);
  if (short <= 2 * s * c * long || Math.abs(s - c) < 1e-9) { const x = 0.5 * short; return w >= h ? { w: x / s, h: x / c } : { w: x / c, h: x / s }; }
  const c2 = c * c - s * s; return { w: (w * c - h * s) / c2, h: (h * c - w * s) / c2 };
}
/** That rectangle as shares of the turned canvas, in the middle of it. */
export function insideRect(w: number, h: number, a: number): Rect {
  const b = turnedBox(w, h, a); const i = insideSize(w, h, a); const rw = Math.min(1, i.w / b.w), rh = Math.min(1, i.h / b.h);
  return { x: (1 - rw) / 2, y: (1 - rh) / 2, w: rw, h: rh };
}
/** Makes a new picture turned by a degrees (clockwise). `trim` cuts away the empty corners of a tilted photo. `max` shrinks the long side first, for speed. */
export async function turnPic(uri: string, w: number, h: number, a: number, o: { trim?: boolean; max?: number } = {}): Promise<Turned> {
  const deg = wrapTurn(a); const big = o.max && Math.max(w, h) > o.max;
  if (!deg && !big) return { uri, w, h };
  const M = await import('expo-image-manipulator'); let ctx = M.ImageManipulator.manipulate(uri); let sw = w, sh = h;
  if (big) { const k = (o.max as number) / Math.max(w, h); sw = Math.round(w * k); sh = Math.round(h * k); ctx = w >= h ? ctx.resize({ width: sw }) : ctx.resize({ height: sh }); }
  if (deg) ctx = ctx.rotate(deg);
  const ref = await ctx.renderAsync(); const out = await ref.saveAsync({ format: M.SaveFormat.JPEG, compress: 0.95 });
  if (o.trim && deg % 90 !== 0) {
    const r = insideRect(sw, sh, deg); const x = Math.round(r.x * out.width), y = Math.round(r.y * out.height), cw = Math.max(1, Math.round(r.w * out.width) - 1), ch = Math.max(1, Math.round(r.h * out.height) - 1);
    const c2 = await M.ImageManipulator.manipulate(out.uri).crop({ originX: x, originY: y, width: Math.min(cw, out.width - x), height: Math.min(ch, out.height - y) }).renderAsync(); const o2 = await c2.saveAsync({ format: M.SaveFormat.JPEG, compress: 0.95 });
    return { uri: o2.uri, w: o2.width, h: o2.height };
  }
  return { uri: out.uri, w: out.width, h: out.height };
}
