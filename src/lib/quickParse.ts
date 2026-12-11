// Quick add reads a sentence and works out the task: its name, date, time and priority. It runs on the phone, no AI service.
// Languages: English and Bahasa Melayu / Indonesia in full; Spanish, French, Arabic, Chinese, Tamil and Hindi for the main words.
// A reminder can be added too: "remind 1 hour before", "ingatkan 1 hari sebelum", "remind at the time".
// "Call the bank tomorrow at 3pm" and "Hantar laporan esok pukul 3 petang !" both work.
export type Quick = { name: string; due: string; prio: string; time: string; remind?: string; remNote?: string };

const pad = (n: number) => String(n).padStart(2, '0');
const parseD = (s: string) => { const p = (s || '').split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
const fmtD = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDays = (s: string, n: number) => { const d = parseD(s); d.setDate(d.getDate() + n); return fmtD(d); };
// A word counts when spaces (or the end, or . , ! ? ; :) are around it. This works for every script, unlike \b.
const B = (src: string) => new RegExp('(^|\\s)(?:' + src + ')(?=$|\\s|[.,!?;:])', 'i');
const PRE = '(?:(?:at|by|pada|pukul|jam|@)\\s*)?';

const WD: [string, number][] = [
  ['sunday', 0], ['monday', 1], ['tuesday', 2], ['wednesday', 3], ['thursday', 4], ['friday', 5], ['saturday', 6],
  ['ahad', 0], ['isnin', 1], ['selasa', 2], ['rabu', 3], ['khamis', 4], ['jumaat', 5], ['sabtu', 6],
  ['senin', 1], ['kamis', 4], ['jumat', 5],
  ['domingo', 0], ['lunes', 1], ['martes', 2], ['miércoles', 3], ['miercoles', 3], ['jueves', 4], ['viernes', 5], ['sábado', 6], ['sabado', 6],
  ['dimanche', 0], ['lundi', 1], ['mardi', 2], ['mercredi', 3], ['jeudi', 4], ['vendredi', 5], ['samedi', 6],
  ['الأحد', 0], ['الاحد', 0], ['الاثنين', 1], ['الإثنين', 1], ['الثلاثاء', 2], ['الأربعاء', 3], ['الاربعاء', 3], ['الخميس', 4], ['الجمعة', 5], ['السبت', 6],
];
const MO: [string, number][] = [
  ['january', 0], ['february', 1], ['march', 2], ['april', 3], ['may', 4], ['june', 5], ['july', 6], ['august', 7], ['september', 8], ['october', 9], ['november', 10], ['december', 11],
  ['jan', 0], ['feb', 1], ['mar', 2], ['apr', 3], ['jun', 5], ['jul', 6], ['aug', 7], ['sept', 8], ['sep', 8], ['oct', 9], ['nov', 10], ['dec', 11],
  ['januari', 0], ['februari', 1], ['mac', 2], ['mei', 4], ['julai', 6], ['ogos', 7], ['oktober', 9], ['disember', 11], ['agustus', 7], ['desember', 11],
  ['enero', 0], ['febrero', 1], ['marzo', 2], ['abril', 3], ['mayo', 4], ['junio', 5], ['julio', 6], ['agosto', 7], ['septiembre', 8], ['octubre', 9], ['noviembre', 10], ['diciembre', 11],
  ['janvier', 0], ['février', 1], ['fevrier', 1], ['mars', 2], ['avril', 3], ['mai', 4], ['juin', 5], ['juillet', 6], ['août', 7], ['aout', 7], ['septembre', 8], ['octobre', 9], ['novembre', 10], ['décembre', 11], ['decembre', 11],
];
const EN_MO = MO.slice(0, 24);
const alt = (l: [string, number][]) => l.map((x) => x[0]).sort((a, b) => b.length - a.length).join('|');
const idx = (l: [string, number][], w: string) => { const k = w.toLowerCase(); const f = l.find((x) => x[0] === k); return f ? f[1] : -1; };
const ZH_WD: Record<string, number> = { 日: 0, 天: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6 };

const PRIO = 'high\\s+priority|priority|urgent|important|asap|penting|segera|mustahak|darurat|keutamaan\\s+tinggi|keutamaan|urgente|importante|prioritaire|dringend|عاجل|مهم|அவசரம்|ज़रूरी|जरूरी';
const DAY2 = 'day\\s+after\\s+tomorrow|lusa|pasado\\s+mañana|pasado\\s+manana|après-demain|apres-demain|بعد\\s+غد|بعد\\s+غدا|நாளை\\s+மறுநாள்|परसों';
const TMR = 'tomorrow|tommorow|tomorow|tommorrow|tomoro|2moro|tmw|tmrw|tmr|esok|besok|mañana|manana|demain|غدا|غداً|بكرة|நாளை';
const TDY = 'today|tonight|this\\s+morning|this\\s+afternoon|this\\s+evening|hari\\s+ini|harini|malam\\s+ini|pagi\\s+ini|petang\\s+ini|sore\\s+ini|tengah\\s?hari\\s+ini|nanti\\s+malam|hoy|esta\\s+noche|aujourd\'hui|aujourd’hui|ce\\s+soir|اليوم|الليلة|இன்று|आज';
const NXW = 'next\\s+week|minggu\\s+depan|minggu\\s+hadapan|pekan\\s+depan|semaine\\s+prochaine|la\\s+semana\\s+que\\s+viene|próxima\\s+semana|proxima\\s+semana|الأسبوع\\s+القادم|الاسبوع\\s+القادم';
const NXM = 'next\\s+month|bulan\\s+depan|bulan\\s+hadapan|mois\\s+prochain|el\\s+mes\\s+que\\s+viene|próximo\\s+mes|proximo\\s+mes';
const WKE = 'this\\s+weekend|weekend|hujung\\s+minggu|akhir\\s+pekan|fin\\s+de\\s+semana|ce\\s+week-end';

export function parseQuick(text: string, today: string, fallbackDue: string, now: Date = new Date()): Quick {
  let name = ' ' + text.trim() + ' '; let due = ''; let prio = 'Normal'; let time = '';
  const cut = (re: RegExp): RegExpMatchArray | null => { const m = name.match(re); if (m) { name = name.replace(re, ' ').replace(/\s+/g, ' '); return m; } return null; };
  const setT = (h: number, m: number) => { time = pad(h) + ':' + pad(m); };
  // "3" alone is unclear, so a bare hour is read the way people usually mean it: 1 to 6 as the afternoon, 7 to 11 as the morning.
  const guess = (h: number) => (h >= 1 && h <= 6 ? h + 12 : h);

  // Priority
  if (/!\s*$/.test(name.trim())) { prio = 'High'; name = name.trim().replace(/!+$/, '') + ' '; }
  if (cut(B(PRIO)) || cut(/紧急|很重要|重要|加急/)) prio = 'High';

  // Reminder, said in many ways: "remind me 1 hour before", "add reminder before 1 hour", "1 day before reminder", "remind me the day before",
  // "ingatkan sebelum 1 jam", "peringatan 30 minit sebelum", "remind at the time", "remind on the day".
  let remind = ''; let remWant = false;
  const LEAD = '(?:(?:and|dan|plus|also|serta|with|dengan|then|\\+)\\s+)?(?:(?:add|set|put|make|create|tambah|tambahkan|letak|buat|ada)\\s+)?(?:(?:an?|the|satu)\\s+)?';
  const KEY = '(?:remind(?:er|r)?|remainder|remider|alert|notify|notification|notifikasi|ingatkan|ingat|peringatan|pemberitahuan)(?:\\s+(?:me|saya|aku))?';
  const NUM = '(\\d{1,3}|an?|one|satu|half\\s+an?|half|setengah|separuh|1/2)';
  const UNIT = '(hours?|hrs?|h|minutes?|mins?|days?|d|weeks?|wks?|jam|minit|menit|hari|minggu)';
  const BEF = '(?:before|sebelum|earlier|early|ahead|awal|prior)';
  const back = (n0: string, u0: string) => {
    const u = u0.toLowerCase(); const half = /half|setengah|separuh|1\/2/i.test(n0); const n = half || /^(an?|one|satu)$/i.test(n0) ? 1 : +n0;
    if (/^(h|hrs?|hours?|jam)$/.test(u)) return half ? 'm:30' : 'h:' + Math.max(1, Math.min(72, n));
    if (/^(m|mins?|minutes?|minit|menit)$/.test(u)) return 'm:' + Math.max(1, Math.min(120, n));
    if (/^(wks?|weeks?|minggu)$/.test(u)) return 'd:' + Math.max(1, Math.min(30, n * 7));
    return half ? 'h:12' : 'd:' + Math.max(1, Math.min(30, n));
  };
  let rm = cut(B(LEAD + KEY + '\\s+' + NUM + '\\s*' + UNIT + '\\s+' + BEF))
    || cut(B(LEAD + KEY + '\\s+' + BEF + '\\s+' + NUM + '\\s*' + UNIT))
    || cut(B(LEAD + NUM + '\\s*' + UNIT + '\\s+' + BEF + '\\s+(?:(?:the|a|an)\\s+)?' + KEY));
  if (rm) { remWant = true; remind = back(rm[2], rm[3]); }
  else if (cut(B(LEAD + KEY + '\\s+(?:the\\s+day\\s+before|a\\s+day\\s+before|one\\s+day\\s+before|sehari\\s+sebelum|hari\\s+sebelumnya|hari\\s+sebelum)'))) { remind = 'd:1'; remWant = true; }
  else if (cut(B(LEAD + KEY + '\\s+(?:at\\s+the\\s+time|on\\s+time|at\\s+start|when\\s+it\\s+starts|pada\\s+masa|tepat\\s+masa)'))) { remind = 'At the time'; remWant = true; }
  else if (cut(B(LEAD + KEY + '\\s+(?:on\\s+the\\s+day|that\\s+day|pada\\s+hari|pada\\s+hari\\s+itu)'))) { remind = 'On the day'; remWant = true; }

  // Time that is counted from now: "in 2 hours", "2 jam lagi"
  let m = cut(B('in\\s+(\\d{1,3})\\s*(hours?|hrs?|h|minutes?|mins?)')) || cut(B('(\\d{1,3})\\s*(jam|minit|menit)\\s+lagi')) || cut(B('dans\\s+(\\d{1,3})\\s*(heures?|minutes?)')) || cut(B('en\\s+(\\d{1,3})\\s*(horas?|minutos?)'));
  if (m) { const n = +m[2]; const hrs = /^(h|jam)/i.test(m[3]); const t = new Date(now.getTime() + n * (hrs ? 3600000 : 60000)); setT(t.getHours(), t.getMinutes()); due = fmtD(t); }

  // A clock time
  if (!time) {
    if ((m = cut(new RegExp('(^|\\s)' + PRE + '(1[0-2]|0?[1-9])(?:[:.]([0-5]\\d))?\\s*([ap])\\.?m\\.?(?=$|\\s|[.,!?;:])', 'i')))) { let h = +m[2] % 12; if (m[4].toLowerCase() === 'p') h += 12; setT(h, +(m[3] || 0)); }
    else if ((m = cut(new RegExp('(^|\\s)(?:(?:at|by|pada|pukul|jam|@)\\s*)?(\\d{1,2})(?:[:.]([0-5]\\d))?\\s+(pagi|tengah\\s?hari|tengahari|siang|petang|sore|malam)(?=$|\\s|[.,!?;:])', 'i')))) {
      const h0 = +m[2]; const mi = +(m[3] || 0); const w = m[4].toLowerCase().replace(/\s/g, '');
      if (h0 <= 23) { let h = h0; if (w === 'pagi') h = h0 === 12 ? 0 : h0; else if (w === 'petang' || w === 'sore') h = h0 < 12 ? h0 + 12 : h0; else if (w === 'malam') h = h0 === 12 ? 0 : h0 >= 6 && h0 < 12 ? h0 + 12 : h0; else h = h0 >= 1 && h0 <= 5 ? h0 + 12 : h0; setT(h, mi); } else { name = name + m[0]; }
    }
    else if ((m = cut(new RegExp('(?:(上午|早上|早晨|下午|晚上|中午)\\s*)?(\\d{1,2})\\s*(?:点|點|[:：])\\s*(\\d{2})?\\s*(半)?')))) {
      const h0 = +m[2]; const mi = m[4] ? 30 : +(m[3] || 0); const w = m[1] || ''; let h = h0;
      if (/下午|晚上/.test(w)) h = h0 < 12 ? h0 + 12 : h0; else if (/上午|早上|早晨/.test(w)) h = h0 === 12 ? 0 : h0; else if (w === '中午') h = h0 >= 1 && h0 <= 5 ? h0 + 12 : h0; else h = guess(h0);
      if (h <= 23) setT(h, mi);
    }
    else if ((m = cut(new RegExp('(^|\\s)(?:(?:at|by|pada|pukul|jam|@)\\s*)?(\\d{1,2}):([0-5]\\d)(?=$|\\s|[.,!?;:])', 'i')))) { const raw = m[2]; const h0 = +raw; setT(raw.length === 2 && raw[0] === '0' || h0 >= 13 || h0 === 0 ? h0 : guess(h0), +m[3]); }
    else if ((m = cut(new RegExp('(^|\\s)(?:at|by|pada|pukul|jam|@)\\s*(\\d{1,2})[.:]([0-5]\\d)(?=$|\\s|[.,!?;:])', 'i')))) { const h0 = +m[2]; setT(h0 >= 13 || h0 === 0 ? h0 : guess(h0), +m[3]); }
    else if ((m = cut(new RegExp('(^|\\s)(?:at|pada|pukul|jam|@)\\s*(\\d{1,2})(?=$|\\s|[.,!?;:])', 'i')))) { const h0 = +m[2]; if (h0 <= 23) setT(h0 >= 13 || h0 === 0 ? h0 : guess(h0), 0); else name = name + m[0]; }
    else if (cut(B('(?:at\\s+)?noon'))) setT(12, 0);
  }

  // A date
  const nw = (diff0: number, dow: number) => { const t = parseD(today); let diff = (dow - t.getDay() + 7) % 7; if (diff === 0) diff = diff0; return addDays(today, diff); };
  const place = (mo: number, d: number, y?: string) => { let x = new Date(y ? (+y < 100 ? 2000 + +y : +y) : parseD(today).getFullYear(), mo, d); if (!y && fmtD(x) < today) x = new Date(x.getFullYear() + 1, mo, d); return fmtD(x); };
  if (!due) {
    if (cut(B(DAY2))) due = addDays(today, 2);
    else if (cut(B(TMR)) || cut(/明天|明日/)) due = addDays(today, 1);
    else if (cut(/后天|後天/)) due = addDays(today, 2);
    else if (cut(B(TDY)) || cut(/今天|今日/)) due = today;
    else if ((m = cut(B('in\\s+(\\d{1,3})\\s+(days?|weeks?)')) || cut(B('(\\d{1,3})\\s+(hari|minggu)\\s+lagi')) || cut(B('dans\\s+(\\d{1,3})\\s+(jours?|semaines?)')) || cut(B('en\\s+(\\d{1,3})\\s+(d[ií]as?|semanas?)')) || cut(/(\d{1,3})\s*(天|日)[后後]/))) { const wk = /^(w|minggu|semaine|semana)/i.test(m[3] || ''); due = addDays(today, +m[2] * (wk ? 7 : 1)); }
    else if (cut(B(NXW)) || cut(/下周|下星期|下礼拜|下個星期|下个星期/)) due = addDays(today, 7);
    else if (cut(B(NXM))) { const t = parseD(today); t.setMonth(t.getMonth() + 1); due = fmtD(t); }
    else if (cut(B(WKE))) due = nw(0, 6);
    else if ((m = cut(/(\d{4})-(\d{2})-(\d{2})/))) due = m[1] + '-' + m[2] + '-' + m[3];
    else if ((m = cut(B('(\\d{1,2})/(\\d{1,2})/(\\d{2,4})'))) && +m[2] <= 31 && +m[3] <= 12) due = place(+m[3] - 1, +m[2], m[4]);
    else if ((m = cut(B('(?:on\\s+|pada\\s+|el\\s+|le\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:de\\s+)?(' + alt(MO) + ')\\.?(?:\\s+(\\d{4}))?'))) && +m[2] <= 31) due = place(idx(MO, m[3]), +m[2], m[4]);
    else if ((m = cut(B('(?:on\\s+)?(' + alt(EN_MO) + ')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?'))) && +m[3] <= 31) due = place(idx(MO, m[2]), +m[3], m[4]);
    else if ((m = cut(B('(?:(?:on|next|this|pada|hari|el|le|ce|يوم)\\s+)*(' + alt(WD) + ')(?:\\s+(?:depan|hadapan|ini|prochain|próximo|proximo|que\\s+viene))?')))) due = nw(7, idx(WD, m[2]));
    else if ((m = cut(/(?:下)?(?:星期|周|礼拜|週)([一二三四五六日天])/))) due = nw(7, ZH_WD[m[1]]);
  }

  const clean = name.replace(/\s+/g, ' ').trim()
    .replace(/^(?:untuk|pada|on|by|at|for|para|pour|le|el)\s+/i, '')
    .replace(/\s+(?:on|by|at|for|due|pada|untuk|pukul|jam|di|pd|para|pour|le|el|à|a\s+las?|and|dan|with|plus|serta|also|then)$/i, '').trim();
  const finalDue = due || (time ? today : fallbackDue);
  // A reminder by minutes or hours needs a time, and any reminder needs a day. Without them the task is added without it, and the note says why.
  let remNote = '';
  if (remWant && !finalDue) { remind = ''; remNote = 'Add a day to use a reminder.'; }
  else if (remWant && !time && /^(m:|h:|At the time)/.test(remind)) { remind = ''; remNote = 'Add a time to use that reminder.'; }
  return { name: clean, due: finalDue, prio, time, ...(remind ? { remind } : {}), ...(remNote ? { remNote } : {}) };
}
