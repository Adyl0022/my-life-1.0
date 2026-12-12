// Free crop of a photo: a rectangle (shares of the photo, 0 to 1) that the person moves and drags by its corners. Used by every place that can take or choose a photo.
/** Free crop. A rectangle on the photo, as shares (0 to 1) of the photo's width and height. */
export type Rect = { x: number; y: number; w: number; h: number };
const cl = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const MIN_SHARE = 0.08;
/** The first rectangle shown on a photo: as large as fits the card shape (85%), or the whole photo for a paper. */
export function startRect(imgW: number, imgH: number, aspect: number): Rect {
  if (!(aspect > 0) || !(imgW > 0) || !(imgH > 0)) return { x: 0.03, y: 0.03, w: 0.94, h: 0.94 };
  let w = 0.85, h = (w * imgW) / aspect / imgH; if (h > 0.85) { h = 0.85; w = (h * imgH * aspect) / imgW; }
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}
export const moveRect = (r: Rect, dx: number, dy: number): Rect => ({ ...r, x: cl(r.x + dx, 0, 1 - r.w), y: cl(r.y + dy, 0, 1 - r.h) });
/** Drags one corner (tl, tr, bl, br) by dx, dy (shares). The opposite corner stays still and the rectangle stays on the photo. */
export function dragCorner(r: Rect, corner: 'tl' | 'tr' | 'bl' | 'br', dx: number, dy: number): Rect {
  let l = r.x, t = r.y, rt = r.x + r.w, b = r.y + r.h;
  if (corner === 'tl' || corner === 'bl') l = cl(l + dx, 0, rt - MIN_SHARE); else rt = cl(rt + dx, l + MIN_SHARE, 1);
  if (corner === 'tl' || corner === 'tr') t = cl(t + dy, 0, b - MIN_SHARE); else b = cl(b + dy, t + MIN_SHARE, 1);
  return { x: l, y: t, w: rt - l, h: b - t };
}
/** The box in pixels, always inside the photo (rounding can push a box that touches the edge one pixel too far, and the phone then refuses to cut it). */
export const rectPx = (r: Rect, imgW: number, imgH: number) => {
  const x = Math.min(Math.max(0, imgW - 1), Math.max(0, Math.round(r.x * imgW))), y = Math.min(Math.max(0, imgH - 1), Math.max(0, Math.round(r.y * imgH)));
  return { x, y, w: Math.min(imgW - x, Math.max(1, Math.round(r.w * imgW))), h: Math.min(imgH - y, Math.max(1, Math.round(r.h * imgH))) };
};
export const rectAspect = (r: Rect, imgW: number, imgH: number) => { const p = rectPx(r, imgW, imgH); return p.w / p.h; };

