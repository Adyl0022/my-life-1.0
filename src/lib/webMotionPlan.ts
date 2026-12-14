// Pure helpers for sliding panels on the web version (iPhone). The browser part is in webMotion.web.ts.
export type Seen = { id: string; parent: string; before: number; after: number };
export type Move = { id: string; dy: number };

const MIN_MOVE = 1;      // pixels; smaller changes are not worth animating
const MAX_MOVERS = 120;  // more than this means a whole page changed, not a small panel

/** Which elements should slide, and by how much. A child that only moves because its parent moved is skipped. */
export function movers(items: Seen[]): Move[] {
  const dyOf: Record<string, number> = {};
  for (const it of items) dyOf[it.id] = it.after - it.before;
  const out: Move[] = [];
  for (const it of items) {
    const dy = dyOf[it.id];
    const own = it.parent in dyOf ? dy - dyOf[it.parent] : dy;
    if (Math.abs(own) >= MIN_MOVE) out.push({ id: it.id, dy: own });
  }
  return out.length > MAX_MOVERS ? [] : out;
}

/** Slide time in milliseconds, kept smooth and never abrupt. */
export function pickDuration(d?: number): number {
  if (typeof d !== 'number' || !isFinite(d)) return 320;
  return Math.max(160, Math.min(700, Math.round(d)));
}
