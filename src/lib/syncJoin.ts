// Joins the phone's copy of a health or faith record with the account's online copy, the first time this phone is
// allowed to sync them (after "Allow sync"). The online copy wins wherever both have a value; anything only the phone
// has (for example steps counted before the answer) is kept. Nothing from either side is dropped.
// Pure functions, no app imports: tested by scripts/test-syncjoin.js.

const isObj = (v: any): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const empty = (v: any) => v === undefined || v === null || v === '' || v === -1 || (Array.isArray(v) && v.length === 0);
const sameJson = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);

// Lists: items with an id (or a day `d` for weight) are matched; the online item wins. Plain values are merged as a set.
function joinList(r: any[], l: any[], key?: (x: any) => string | undefined): any[] {
  const kOf = key || ((x: any) => (isObj(x) && x.id != null ? String(x.id) : undefined));
  if (r.every((x) => !isObj(x)) && l.every((x) => !isObj(x))) { const out = [...r]; l.forEach((x) => { if (!out.some((y) => sameJson(x, y))) out.push(x); }); return out; }
  const seen = new Set<string>(); r.forEach((x) => { const k = kOf(x); if (k !== undefined) seen.add(k); });
  const out = [...r];
  l.forEach((x) => { const k = kOf(x); if (k === undefined) { if (!r.some((y) => sameJson(x, y))) out.push(x); } else if (!seen.has(k)) { seen.add(k); out.push(x); } });
  return out;
}

// Any other health or faith record: online wins per field, one level deep; phone-only fields and entries are kept.
export function joinGeneric(r: any, l: any): any {
  if (l === undefined || l === null) return r;
  if (r === undefined || r === null) return l;
  if (Array.isArray(r) && Array.isArray(l)) return joinList(r, l);
  if (!isObj(r) || !isObj(l)) return r;
  const out: Record<string, any> = { ...l, ...r };
  Object.keys(r).forEach((k) => {
    if (!(k in l)) return;
    const a = r[k], b = l[k];
    if (isObj(a) && isObj(b)) out[k] = { ...b, ...a };
    else if (Array.isArray(a) && Array.isArray(b)) out[k] = joinList(a, b);
    else if (empty(a) && !empty(b)) out[k] = b;
  });
  return out;
}

// One day of Habit & Health. Counters (steps, glasses) keep the higher number; other fields keep the online value
// unless it is empty (0 counts as not logged, except mood and energy where 0 is a real answer).
function joinDay(r: any, l: any): any {
  if (!isObj(l)) return r; if (!isObj(r)) return l;
  const out: Record<string, any> = { ...l, ...r };
  Object.keys(l).forEach((k) => {
    const a = r[k], b = l[k];
    if ((k === 'steps' || k === 'cups') && typeof a === 'number' && typeof b === 'number') out[k] = Math.max(a, b);
    else if (Array.isArray(a) && Array.isArray(b)) out[k] = joinList(a, b, (x) => (isObj(x) ? String(x.k) + '@' + String(x.at) : undefined));
    else if ((empty(a) || (a === 0 && k !== 'mood' && k !== 'en')) && !empty(b) && b !== 0) out[k] = b;
  });
  return out;
}

// Habit & Health (ml_habit).
export function joinHabit(r: any, l: any): any {
  if (!isObj(l)) return r; if (!isObj(r)) return l;
  const out: Record<string, any> = { ...l, ...r };
  const rd = isObj(r.days) ? r.days : {}, ld = isObj(l.days) ? l.days : {};
  const days: Record<string, any> = { ...ld, ...rd };
  Object.keys(ld).forEach((d) => { if (d in rd) days[d] = joinDay(rd[d], ld[d]); });
  out.days = days;
  // Habits: matched by id; the ticked days of both copies are kept.
  if (Array.isArray(r.habits) && Array.isArray(l.habits)) {
    const lm = new Map<string, any>(); l.habits.forEach((x: any) => { if (isObj(x) && x.id != null) lm.set(String(x.id), x); });
    const hs = r.habits.map((x: any) => { const y = isObj(x) ? lm.get(String(x.id)) : undefined; if (!y) return x; const dn = Array.from(new Set([...(x.dn || []), ...(y.dn || [])])).sort(); return { ...x, dn }; });
    out.habits = joinList(hs, l.habits);
  } else if (!Array.isArray(r.habits) && Array.isArray(l.habits)) out.habits = l.habits;
  ['wk', 'heart', 'exps'].forEach((k) => { if (Array.isArray(r[k]) && Array.isArray(l[k])) out[k] = joinList(r[k], l[k]); });
  if (Array.isArray(r.kg) && Array.isArray(l.kg)) out.kg = joinList(r.kg, l.kg, (x) => (isObj(x) ? String(x.d) : undefined)).sort((a: any, b: any) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  ['hrDel', 'px'].forEach((k) => { if (Array.isArray(r[k]) && Array.isArray(l[k])) out[k] = joinList(r[k], l[k]); });
  // A heart reading deleted on either side stays deleted.
  if (Array.isArray(out.heart) && Array.isArray(out.hrDel) && out.hrDel.length) { const del = new Set(out.hrDel.map(String)); out.heart = out.heart.filter((x: any) => !(isObj(x) && del.has(String(x.id)))); }
  return out;
}

export function joinSensitive(key: string, remote: any, local: any): any {
  return key === 'ml_habit' ? joinHabit(remote, local) : joinGeneric(remote, local);
}
