// Prepares scanned words for reading aloud: tidies the text, cuts it into short sentences and finds the language of each one,
// so a paper in Malay and English is read with the right voice for each line. The sentence on screen is the one being read.
export type Unit = { t: string; lang: string };

const MS = ['yang', 'dan', 'untuk', 'dengan', 'adalah', 'tarikh', 'bayaran', 'tidak', 'pada', 'dari', 'kepada', 'oleh', 'ini', 'itu', 'daripada', 'produk', 'tenaga', 'kurang', 'lebih', 'kelulusan', 'nombor', 'penggunaan', 'jumlah', 'harga', 'tahun', 'bulan', 'sila', 'kami', 'anda', 'saya', 'ada', 'akan', 'atau', 'juga', 'telah', 'boleh', 'semua', 'dalam', 'terendah', 'bintang', 'menggunakan', 'sebagai', 'jika', 'tetapi', 'serta', 'syarikat', 'alamat', 'nama', 'resit', 'cukai', 'jabatan', 'kerajaan', 'malaysia', 'sdn', 'bhd'];
const EN = ['the', 'and', 'for', 'with', 'is', 'are', 'of', 'to', 'date', 'payment', 'this', 'that', 'from', 'by', 'product', 'energy', 'less', 'more', 'than', 'approval', 'number', 'consumption', 'price', 'total', 'year', 'month', 'please', 'we', 'you', 'your', 'in', 'on', 'or', 'not', 'will', 'all', 'low', 'star', 'uses', 'consumes', 'if', 'but', 'company', 'address', 'name', 'receipt', 'tax'];
const wordsOf = (s: string) => (s.toLowerCase().match(/[a-z]+/g) || []);

/** English or Malay for one sentence. Returns the fallback when the sentence has no clear sign. */
export function unitLang(t: string, fallback: string): string {
  if (/[぀-ヿ]/.test(t)) return 'ja'; if (/[가-힯]/.test(t)) return 'ko'; if (/[一-鿿]/.test(t)) return 'zh'; if (/[؀-ۿ]/.test(t)) return 'ar'; if (/[฀-๿]/.test(t)) return 'th'; if (/[ऀ-ॿ]/.test(t)) return 'hi';
  const w = wordsOf(t); const m = w.filter((x) => MS.includes(x)).length; const e = w.filter((x) => EN.includes(x)).length;
  if (m > e) return 'ms'; if (e > m) return 'en'; return fallback;
}

/** Fixes common mistakes of scanning: doubled signs, stray marks, numbers stuck to words, and broken lines. */
export function tidy(raw: string): string {
  let s = String(raw || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ');
  s = s.replace(/([%.,!?])\1{1,}/g, '$1').replace(/(\d)\s*%+\s*%/g, '$1%').replace(/([a-z])(\d)/gi, '$1 $2').replace(/(\d%)([A-Za-z])/g, '$1 $2').replace(/ {2,}/g, ' ');
  const lines = s.split('\n').map((l) => l.trim()).filter((l) => /[\p{L}\p{N}]/u.test(l) && (l.length > 2 || /\d/.test(l)));
  const out: string[] = [];
  for (const l of lines) {
    const prev = out[out.length - 1];
    // A line that goes on from the one before it (no full stop before, starts in lower case) belongs to the same sentence.
    if (prev && !/[.!?:;]$/.test(prev) && /^[a-z]/.test(l)) out[out.length - 1] = prev + ' ' + l; else out.push(l);
  }
  return out.join('\n');
}

/** Short sentences, each with its language. Long ones are cut at a comma or a space, never in the middle of a word. */
export function speakUnits(raw: string, docLang: string, max = 170): Unit[] {
  const text = tidy(raw); const parts: string[] = [];
  text.split('\n').forEach((line) => {
    line.replace(/([.!?]+)\s+/g, '$1\n').split('\n').forEach((x) => {
      let t = x.trim(); if (!t) return;
      while (t.length > max) { let k = t.lastIndexOf(', ', max); if (k < max * 0.4) k = t.lastIndexOf(' ', max); if (k < 20) k = max; parts.push(t.slice(0, k + 1).trim()); t = t.slice(k + 1).trim(); }
      if (t) parts.push(t);
    });
  });
  // A very short piece (a lone number or word) joins the next piece, so the voice does not stop and start.
  const merged: string[] = [];
  for (const p of parts) { const last = merged[merged.length - 1]; if (last && last.length < 14 && (last + ' ' + p).length <= max) merged[merged.length - 1] = last + ', ' + p; else merged.push(p); }
  let prev = docLang;
  return merged.map((t) => { const lang = unitLang(t, prev); prev = lang; return { t, lang }; });
}
