export type WorkProps = { label: string; steps?: string[]; online?: boolean; fail?: { at: number; msg: string } };
let startedAt = 0;
let cur: (WorkProps & { id: number }) | null = null;
let seq = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
let calm = false;
export const isCalm = () => calm;
/** While the phone draws a long PDF the card stands still, so the animation does not slow the drawing down. */
export const calmWhile = async <T,>(f: () => Promise<T>): Promise<T> => { calm = true; emit(); try { return await f(); } finally { calm = false; emit(); } };
export const watchWork = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const currentWork = () => cur;
/** A working card asks to be shown. The host shows it, in the middle of the screen. */
export const showWork = (p: WorkProps): number => { const id = ++seq; if (!cur) startedAt = Date.now(); cur = { ...p, id }; emit(); return id; };
export const updateWork = (id: number, p: WorkProps) => { if (cur && cur.id === id) { cur = { ...p, id }; emit(); } };
export const hideWork = (id: number) => { if (cur && cur.id === id) { cur = null; emit(); } };
/** Waits until the working card has been on screen long enough to be seen. Call it after the work, before showing the result or the share sheet. */
export const holdAnim = async (min = 7200) => { const d = Date.now() - startedAt; if (startedAt && cur && d < min) await new Promise((r) => setTimeout(r, min - d)); };
/** The work could not go on (for example a wrong password). The card stops at that step, turns red and says why, stays long enough to read, and the caller then hides it. */
export const failWork = async (at: number, msg: string, hold = 2600) => { if (!cur) return; cur = { ...cur, fail: { at, msg } }; emit(); await new Promise((r) => setTimeout(r, hold)); };
