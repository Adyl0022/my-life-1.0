export type WorkProps = { label: string; steps?: string[]; online?: boolean };
let startedAt = 0;
let cur: (WorkProps & { id: number }) | null = null;
let seq = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const watchWork = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const currentWork = () => cur;
/** A working card asks to be shown. The host shows it, in the middle of the screen. */
export const showWork = (p: WorkProps): number => { const id = ++seq; if (!cur) startedAt = Date.now(); cur = { ...p, id }; emit(); return id; };
export const updateWork = (id: number, p: WorkProps) => { if (cur && cur.id === id) { cur = { ...p, id }; emit(); } };
export const hideWork = (id: number) => { if (cur && cur.id === id) { cur = null; emit(); } };
/** Waits until the working card has been on screen long enough to be seen. Call it after the work, before showing the result or the share sheet. */
export const holdAnim = async (min = 7200) => { const d = Date.now() - startedAt; if (startedAt && cur && d < min) await new Promise((r) => setTimeout(r, min - d)); };
