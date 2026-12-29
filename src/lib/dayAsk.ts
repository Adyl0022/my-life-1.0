// "What day is tomorrow?" and "Esok hari apa?": worked out from the phone's date.
const OFFSET: { [k: string]: number } = { 'hari ini': 0, harini: 0, today: 0, esok: 1, besok: 1, tomorrow: 1, lusa: 2, semalam: -1, kelmarin: -1, yesterday: -1 };
const WORD = /\b(hari ini|harini|today|esok|besok|tomorrow|lusa|semalam|kelmarin|yesterday)\b/;
const EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const BM = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** after = the last answer was also a date, so a bare "Esok?" means the same question. '' = not a date question. */
export function dayAsked(q: string, after: boolean, ms: boolean, now = new Date()): string {
  const s = q.toLowerCase().replace(/what'?s\b/g, 'what').replace(/[?.!,']+/g, ' ').replace(/\b(ye|yer|eh|ni|nie|tu|pula|pulak|is|it|the|was|will|be|and|dan)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const m = WORD.exec(s); if (!m) return '';
  const rest = s.replace(WORD, ' ').replace(/\s+/g, ' ').trim();
  if (!(after && !rest) && !/^(hari apa|apa hari|tarikh( berapa)?|berapa (tarikh|hari bulan|haribulan)|hari bulan berapa|(what )?(day|date))$/.test(rest)) return '';
  const k = OFFSET[m[1]]; const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, 12);
  const date = d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear();
  if (ms) return (k === 0 ? 'Hari ini ' : k === 1 ? 'Esok ' : k === 2 ? 'Lusa ' : 'Semalam ') + BM[d.getDay()] + ', ' + date + '.';
  return (k === 0 ? 'Today is ' : k === 1 ? 'Tomorrow is ' : k === 2 ? 'The day after tomorrow is ' : 'Yesterday was ') + EN[d.getDay()] + ', ' + date + '.';
}
