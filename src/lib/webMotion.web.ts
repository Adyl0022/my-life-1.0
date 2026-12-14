// The web version has no layout animation, so panels that open or close just jump (iPhone).
// This brings the slide back: when the app asks for a layout animation, remember where things are, let the screen update,
// then slide everything that moved from its old place to its new place and fade in anything that appeared.
import { LayoutAnimation } from 'react-native';
import { movers, pickDuration } from './webMotionPlan';

const MAX_SEEN = 4000;
const MAX_ADDED = 12;
let armed = false;

function calm(): boolean {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

function snapshot(): Map<Element, number> {
  const m = new Map<Element, number>();
  const vh = window.innerHeight || 800;
  const all = document.body.getElementsByTagName('*');
  for (let i = 0; i < all.length && m.size < MAX_SEEN; i++) {
    const el = all[i]; const r = el.getBoundingClientRect();
    if (r.bottom > -300 && r.top < vh + 300) m.set(el, r.top);
  }
  return m;
}

function play(before: Map<Element, number>, ms: number) {
  const els: Element[] = []; const seen = [];
  const idx = new Map<Element, number>();
  before.forEach((top, el) => {
    if (!el.isConnected) return;
    idx.set(el, els.length); els.push(el);
  });
  for (let i = 0; i < els.length; i++) {
    const el = els[i]; const p = el.parentElement;
    seen.push({ id: String(i), parent: p && idx.has(p) ? String(idx.get(p)) : 'root', before: before.get(el) as number, after: el.getBoundingClientRect().top });
  }
  const opts: any = { duration: ms, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };
  for (const mv of movers(seen)) {
    const el: any = els[Number(mv.id)];
    try { el.animate([{ translate: '0 ' + (-mv.dy) + 'px' }, { translate: '0 0' }], opts); } catch { /* old browser: no slide */ }
  }
  // Things that just appeared inside something that was already on screen fade in and rise a little.
  const added: Element[] = [];
  const all = document.body.getElementsByTagName('*');
  for (let i = 0; i < all.length && added.length <= MAX_ADDED; i++) {
    const el = all[i]; const p = el.parentElement;
    if (!before.has(el) && p && before.has(p)) added.push(el);
  }
  if (added.length <= MAX_ADDED) for (const el of added) {
    try { (el as any).animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], opts); } catch { /* old browser: no fade */ }
  }
}

function arm(ms: number) {
  if (armed || calm() || typeof MutationObserver === 'undefined') return;
  armed = true;
  const before = snapshot();
  let done = false;
  const finish = () => { if (done) return; done = true; armed = false; try { obs.disconnect(); } catch { /* nothing */ } };
  const obs = new MutationObserver(() => {
    if (done) return;
    obs.disconnect();
    requestAnimationFrame(() => { try { play(before, ms); } catch { /* never break the app for an animation */ } finish(); });
  });
  obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  setTimeout(finish, 500);
}

try {
  const LA: any = LayoutAnimation;
  const orig = LA && LA.configureNext;
  if (LA && typeof document !== 'undefined' && !LA.__mlPatched) {
    LA.configureNext = (cfg: any, cb?: any) => {
      try { arm(pickDuration(cfg && cfg.duration)); } catch { /* ignore */ }
      try { return orig && orig.call(LA, cfg, cb); } catch { /* ignore */ }
    };
    LA.__mlPatched = true;
  }
} catch { /* leave the app as it is */ }
