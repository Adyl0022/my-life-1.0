// Reads a business card from its scanned words and makes a contact file (vCard). The reading can be wrong, so the person checks it.
export type Card = { name: string; title: string; company: string; phone: string; email: string; web: string };
export const EMPTY_CARD: Card = { name: '', title: '', company: '', phone: '', email: '', web: '' };

const CO = /\b(sdn|bhd|berhad|ltd|limited|inc|llc|corp|corporation|pte|plc|gmbh|group|enterprise|enterprises|trading|solutions|services|holdings|company|co\.|industries|studio|agency|bank|clinic|hospital|university)\b/i;
const JOB = /\b(manager|director|engineer|executive|officer|ceo|cfo|cto|founder|co-founder|consultant|sales|specialist|developer|designer|president|head|supervisor|technician|owner|partner|agent|advisor|adviser|lead|analyst|architect|doctor|lawyer|accountant|coordinator|administrator|assistant|senior|junior|chief)\b/i;

export function readCard(text: string): Card {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const c: Card = { ...EMPTY_CARD }; const used = new Set<number>();
  lines.forEach((l, i) => {
    if (!c.email) { const m = l.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/); if (m) { c.email = m[0]; used.add(i); } }
    if (!c.web && !/@/.test(l)) { const m = l.match(/(?:https?:\/\/)?(?:www\.)[A-Za-z0-9.-]+\.[A-Za-z]{2,}[^\s]*|https?:\/\/[^\s]+/i); if (m) { c.web = m[0]; used.add(i); } }
  });
  // Phone: a number of 8 to 15 digits. A line marked mobile is preferred.
  const phones: { n: string; mob: boolean; i: number }[] = [];
  lines.forEach((l, i) => { if (used.has(i) && /@|www/i.test(l)) return; const m = l.match(/\+?\d[\d\s().-]{6,18}\d/g); (m || []).forEach((x) => { const d = x.replace(/\D/g, ''); if (d.length >= 8 && d.length <= 15) phones.push({ n: x.replace(/\s{2,}/g, ' ').trim(), mob: /mob|hp|h\/p|cell|handphone|\bm\b/i.test(l), i }); }); });
  const ph = phones.find((p) => p.mob) || phones[0]; if (ph) { c.phone = ph.n; used.add(ph.i); }
  lines.forEach((l, i) => { if (used.has(i)) return; if (!c.title && JOB.test(l) && !CO.test(l) && l.length <= 50) { c.title = l; used.add(i); } });
  lines.forEach((l, i) => { if (used.has(i)) return; if (!c.company && CO.test(l) && l.length <= 60) { c.company = l; used.add(i); } });
  lines.forEach((l, i) => { if (used.has(i) || c.name) return; if (/\d|@/.test(l)) return; const w = l.split(/\s+/); if (w.length >= 2 && w.length <= 5 && /^[\p{L}][\p{L}.'’-]*$/u.test(w[0]) && w.every((x) => /^[\p{L}.'’-]+$/u.test(x))) { c.name = l; used.add(i); } });
  if (!c.company) { const k = lines.findIndex((l, i) => !used.has(i) && !/\d|@/.test(l) && l.length >= 3 && l.length <= 40); if (k >= 0) c.company = lines[k]; }
  return c;
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, ' ');
export function toVcard(c: Card): string {
  const w = c.name.trim().split(/\s+/); const last = w.length > 1 ? w[w.length - 1] : ''; const first = w.length > 1 ? w.slice(0, -1).join(' ') : w[0] || '';
  const L = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + esc(last) + ';' + esc(first) + ';;;', 'FN:' + esc(c.name.trim())];
  if (c.company.trim()) L.push('ORG:' + esc(c.company.trim())); if (c.title.trim()) L.push('TITLE:' + esc(c.title.trim()));
  if (c.phone.trim()) L.push('TEL;TYPE=CELL:' + esc(c.phone.trim())); if (c.email.trim()) L.push('EMAIL;TYPE=INTERNET:' + esc(c.email.trim())); if (c.web.trim()) L.push('URL:' + esc(c.web.trim()));
  L.push('END:VCARD'); return L.join('\r\n');
}
export const emailOk = (v: string) => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const phoneOk = (v: string) => { const t = v.trim(); if (!t) return true; const d = t.replace(/\D/g, ''); return /^[+\d\s().-]+$/.test(t) && d.length >= 7 && d.length <= 15; };
