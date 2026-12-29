import type { Real } from './assistantData';
import { keyOfDate, to12 } from './habit';
import { isActive, dueDay, amountDue, ymOf } from './debts';
import { rm } from './subs';
import { modOn } from './hidden';

// "Did I forget anything?": only what is late, unpaid, about to expire or not returned, taken from the saved data of every module.
export type Left = { c: string; n: string; s: string; to: string; w: number }; // w: the smaller, the more urgent
export function forgotten(real: Real, ms: boolean, now = new Date()): Left[] {
  const L = (en: string, bm: string) => (ms ? bm : en); const out: Left[] = []; const today = keyOfDate(now);
  const noon = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime(); };
  const off = (s: string) => Math.round((noon(s) - noon(today)) / 864e5);
  const days = (n: number) => n + L(n === 1 ? ' day' : ' days', ' hari');
  const when = (d: number) => (d < 0 ? L('Expired ' + days(-d) + ' ago', 'Tamat ' + days(-d) + ' lepas') : d === 0 ? L('Expires today', 'Tamat hari ini') : L('Expires in ' + days(d), 'Tamat dalam ' + days(d)));
  if (modOn('planner')) {
    (real.plTasks || []).forEach((t) => { if (t.status !== 'done' && /^\d{4}-\d{2}-\d{2}$/.test(t.due || '') && t.due < today) out.push({ c: '#8ea8ff', n: t.name, s: L('Task, ' + days(-off(t.due)) + ' late', 'Tugasan, lewat ' + days(-off(t.due))), to: '/planner', w: (t.prio === 'Priority' ? -40 : 0) + off(t.due) / 10 }); });
    const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    (real.plTasks || []).forEach((t) => { if (t.status !== 'done' && t.due === today && /^\d{2}:\d{2}$/.test(t.time) && t.time < hm) out.push({ c: '#8ea8ff', n: t.name, s: L('Task, was set for ' + to12(t.time), 'Tugasan, sepatutnya ' + to12(t.time)), to: '/planner', w: t.prio === 'Priority' ? -38 : -1 }); });
    (real.plEvents || []).forEach((e) => { if (!e.done && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') && e.date < today && off(e.date) >= -14) out.push({ c: '#8ea8ff', n: e.name, s: L('Event ' + days(-off(e.date)) + ' ago, not marked done', 'Acara ' + days(-off(e.date)) + ' lepas, belum ditanda siap'), to: '/planner', w: 8 }); });
    (real.noteList || []).forEach((n) => { if (n.rm && !n.rd && n.rm < now.getTime() && now.getTime() - n.rm < 14 * 864e5) out.push({ c: '#8ea8ff', n: n.t || (n.s || '').split('\n')[0].slice(0, 50) || L('Note', 'Nota'), s: L('Note reminder has passed', 'Peringatan nota dah lepas'), to: '/notes', w: 2 }); });
  }
  if (modOn('finance')) {
    const ym = ymOf(now); ((real.debts && real.debts.debts) || []).forEach((b) => {
      if (!isActive(b, ym) || ((b.paid || {})[ym] || 0) > 0 || b.skip === ym || b.goal) return; const d = now.getDate() - dueDay(b, now.getFullYear(), now.getMonth()); const a = amountDue(b, ym);
      if (d >= 0 && a > 0) out.push({ c: '#ffc46b', n: b.name + ', ' + rm(a), s: d ? L('Not marked as paid, due ' + days(d) + ' ago', 'Belum ditanda bayar, due ' + days(d) + ' lepas') : L('To pay today', 'Perlu dibayar hari ini'), to: '/finance', w: -20 - d });
    });
    (real.subs || []).forEach((s) => { if (s.trial && s.n >= 0 && s.n <= 3) out.push({ c: '#ffc46b', n: s.name, s: s.n ? L('Free trial ends in ' + days(s.n), 'Percubaan tamat dalam ' + days(s.n)) : L('Free trial ends today', 'Percubaan tamat hari ini'), to: '/subscriptions', w: -30 }); });
  }
  if (modOn('documents')) (real.docs || []).forEach((d) => { if (d.n != null && d.n <= 30) out.push({ c: '#b794ff', n: d.title || d.type, s: when(d.n), to: '/documents', w: d.n < 0 ? -10 : d.n }); });
  if (modOn('record')) {
    (real.renews || []).forEach((r) => { const d = off(r.d); if (d <= 30) out.push({ c: '#ff8fab', n: r.t + (r.v ? ', ' + r.v : ''), s: when(d), to: '/record', w: d < 0 ? -35 : d - 5 }); });
    // Repeat jobs (spray the chain, tyre pressure) and parts of every vehicle: late, due within 3 days, or nearly out of km.
    (real.jobs || []).forEach((j) => {
      const late = j.level === 2; const d = j.dueIn, k = j.kmLeft == null ? null : Math.round(j.kmLeft);
      const near = (d != null && d <= 3) || (k != null && k <= (j.part ? 300 : 100)); if (!late && !near) return;
      const t = d != null && (d < 0 || (!late && d <= 3) || k == null) ? (d < 0 ? L(days(-d) + ' late', 'Lewat ' + days(-d)) : d === 0 ? L('Due today', 'Perlu dibuat hari ini') : L('Due in ' + days(d), 'Lagi ' + days(d))) : k! < 0 ? L(-k! + ' km over', 'Lebih ' + -k! + ' km') : L(k + ' km left', k + ' km lagi');
      out.push({ c: '#ff8fab', n: j.n + ', ' + j.v, s: t, to: '/vehicle', w: late ? -9 : 5 });
    });
    (real.warr || []).forEach((x) => { const d = off(x.d); if (d >= 0 && d <= 30) out.push({ c: '#5ee7b5', n: x.n, s: L('Warranty: ' + when(d).toLowerCase(), 'Waranti: ' + when(d).toLowerCase()), to: '/collection', w: d + 3 }); });
    (real.loans || []).forEach((l) => {
      if (l.done) return; const lent = l.dir === 'lent'; const ok = /^\d{4}-\d{2}-\d{2}$/.test(l.due || ''); const d = ok ? off(l.due) : null; if (lent ? d != null && d > 0 : d == null || d > 3) return;
      const w = l.who ? (lent ? L(' from ', ' daripada ') : L(' to ', ' kepada ')) + l.who : ''; const thing = l.what === 'money' ? rm(l.left != null ? l.left : l.amount) : l.title || L('Item', 'Barang');
      out.push({ c: '#5ee7b5', n: thing + w, s: lent ? L('Not returned yet', 'Belum dipulangkan') + (d != null && d < 0 ? L(', ' + days(-d) + ' late', ', lewat ' + days(-d)) : '') : d! < 0 ? L('You have not returned it, ' + days(-d!) + ' late', 'Awak belum pulangkan, lewat ' + days(-d!)) : L('You return it ' + (d ? 'in ' + days(d) : 'today'), 'Awak perlu pulangkan ' + (d ? 'dalam ' + days(d) : 'hari ini')), to: '/loans', w: lent ? (d == null ? 25 : -3) : -15 });
    });
  }
  return out.sort((a, b) => a.w - b.w);
}
export const forgotText = (l: Left[], ms: boolean) => (l.length ? (ms ? l.length + ' perkara perlu awak tengok:\n' : l.length + (l.length === 1 ? ' thing needs a look:\n' : ' things need a look:\n')) + l.slice(0, 8).map((x) => '• ' + x.n + '. ' + x.s).join('\n') : ms ? 'Tiada apa yang tertinggal. Semuanya terkawal.' : 'All clear. You have not missed anything.');
