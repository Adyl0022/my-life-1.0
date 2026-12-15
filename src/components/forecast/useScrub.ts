import { useContext, useEffect, useRef, useState } from 'react';
import { PanResponder } from 'react-native';
import * as Haptics from '../../lib/haptics';
import { ScrollLock } from './Screen';

// Drag along a track to pick a number (your own unit, for example days). The dot follows the finger at once; the page is told
// the new number a few times a second and once more when the finger lifts. The page stops scrolling while you drag.
// px(v) = where the dot sits for value v; val(x) = which value a touch at x means. Both are given by the chart or strip that uses this.
const EVERY = 80;

export function useScrub(o: { value: number; min: number; max: number; onChange?: (v: number) => void; px: (v: number) => number; val: (x: number) => number }) {
  const lock = useContext(ScrollLock);
  const [drag, setDrag] = useState<number | null>(null);
  const cur = useRef(o); cur.current = { ...o };
  const lk = useRef(lock); lk.current = lock;
  const st = useRef({ v0: 0, last: 0, sent: 0, at: 0, timer: null as ReturnType<typeof setTimeout> | null }).current;
  useEffect(() => () => { if (st.timer) clearTimeout(st.timer); }, []);
  const clamp = (v: number) => Math.min(cur.current.max, Math.max(cur.current.min, Math.round(v)));
  const send = (k: number, now = false) => {
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
    const go = () => { st.at = Date.now(); if (k !== st.sent) { st.sent = k; cur.current.onChange?.(k); } };
    const wait = EVERY - (Date.now() - st.at);
    if (now || wait <= 0) go(); else st.timer = setTimeout(go, wait);
  };
  const end = () => { send(st.last, true); setDrag(null); lk.current(false); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !!cur.current.onChange, onMoveShouldSetPanResponder: () => !!cur.current.onChange, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      const c = cur.current; lk.current(true);
      const near = Math.abs(e.nativeEvent.locationX - c.px(c.value)) < 30;
      st.v0 = near ? clamp(c.value) : clamp(c.val(e.nativeEvent.locationX)); st.last = st.v0; st.sent = clamp(c.value); setDrag(st.v0); if (!near) send(st.v0, true);
    },
    onPanResponderMove: (_e, g) => { const c = cur.current; const k = clamp(c.val(c.px(st.v0) + g.dx)); if (k !== st.last) { st.last = k; setDrag(k); send(k); } },
    onPanResponderRelease: end,
    onPanResponderTerminate: end,
  })).current;
  return { pan, shown: drag ?? clamp(o.value), dragging: drag !== null };
}
