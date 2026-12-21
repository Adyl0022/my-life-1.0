import { useEffect, useState } from 'react';

// iPhone: a page that opens as a full-screen Modal hides anything drawn under it, including the confirmation box (Remove, Delete...).
// So every app Modal (see AppModal) registers here, and the confirmation box is drawn inside the one that is on top.
let stack: number[] = []; let seq = 0; const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const pushModal = (): number => { const id = ++seq; stack = [...stack, id]; emit(); return id; };
export const popModal = (id: number) => { stack = stack.filter((x) => x !== id); emit(); };
/** The id of the Modal on top, or 0 when no Modal is open. */
export const topModal = () => (stack.length ? stack[stack.length - 1] : 0);
export function useTopModal(): number {
  const [t, setT] = useState(topModal());
  useEffect(() => { const f = () => setT(topModal()); subs.add(f); f(); return () => { subs.delete(f); }; }, []);
  return t;
}
