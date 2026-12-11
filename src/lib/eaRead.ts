// Reads a few numbers from the words found on an employer's year-end statement (the Malaysian EA form, or a similar paper).
// It is cautious: it fills a value only when a clear label is next to exactly one amount. Anything unclear is left empty.
// Form layouts differ by employer, so every value is a suggestion the person checks before saving.
export type EaRead = { year: string; payer: string; gross: string; pcb: string; found: string[] };

const AMT = /\d{1,3}(?:,\d{3})+\.\d{2}|\d+\.\d{2}/g;
const toNum = (s: string) => parseFloat(s.replace(/,/g, ''));
const isEa = (T: string) => /BORANG\s+(EA|BE)\b|\bEA\s+FORM\b|PENYATA\s+SARAAN\s+DARIPADA\s+PENGGAJIAN|STATEMENT\s+OF\s+REMUNERATION|\bCP8A\b/.test(T);

/** The amounts that sit on the label's line (after the label), else on the next line. Returns [] when none. */
function after(lines: string[], i: number, label: RegExp): number[] {
  const m = lines[i].match(label); if (!m) return [];
  const rest = lines[i].slice((m.index || 0) + m[0].length);
  let a = (rest.match(AMT) || []).map(toNum); if (a.length) return a;
  const nx = lines[i + 1] || ''; if (/[A-Za-z]{4,}/.test(nx.replace(AMT, ''))) return [];
  return (nx.match(AMT) || []).map(toNum);
}
function pickOne(lines: string[], label: RegExp): string {
  const seen: number[] = [];
  for (let i = 0; i < lines.length; i++) { const a = after(lines, i, label); if (a.length === 1) seen.push(a[0]); else if (a.length > 1) return ''; }
  const u = Array.from(new Set(seen)); return u.length === 1 ? u[0].toFixed(2) : '';
}

export function readEA(text: string): EaRead | null {
  const T = String(text || '').toUpperCase(); if (!isEa(T)) return null;
  const lines = String(text).split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).map((l) => l.toUpperCase());
  const gross = pickOne(lines, /GAJI\s+KASAR|GROSS\s+(?:SALARY|INCOME|REMUNERATION)|JUMLAH\s+(?:PENDAPATAN|SARAAN)\s+(?:KASAR|PENGGAJIAN)|TOTAL\s+GROSS/);
  const pcb = pickOne(lines, /POTONGAN\s+CUKAI\s+BULANAN(?:\s*\(?(?:PCB|MTD)\)?)?|\bPCB\b|\bMTD\b|TAX\s+DEDUCTED/);
  let year = ''; const ym = T.match(/(?:TAHUN\s+BERAKHIR|YEAR\s+ENDED?|BAGI\s+TAHUN|FOR\s+THE\s+YEAR)\s*(?:BERAKHIR\s*)?(?:\d{1,2}\s+[A-Z]+\s+)?(20\d{2})/); if (ym) year = ym[1];
  let payer = ''; for (let i = 0; i < lines.length; i++) { const m = lines[i].match(/(?:NAMA\s+MAJIKAN|EMPLOYER'?S?\s+NAME)\s*[:.]?\s*(.*)$/); if (m) { const v = (m[1] || lines[i + 1] || '').trim(); if (v.length >= 3 && v.length <= 60 && !/\d{6,}/.test(v) && !/NO\.|NAMA|ALAMAT/.test(v)) { payer = v; break; } } }
  const found = [year && 'year', payer && 'employer', gross && 'gross income', pcb && 'tax deducted'].filter(Boolean) as string[];
  return { year, payer, gross, pcb, found };
}
