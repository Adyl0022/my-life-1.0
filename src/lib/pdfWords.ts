// The words of a PDF, read on this phone. Nothing is sent online.
// A PDF made by an app or a word processor keeps its words as text, and they are copied out here.
// A scanned PDF is only pictures, so its pages are read with the text reader of the phone instead.
import { Platform } from 'react-native';

const b64ToU8 = (b: string): Uint8Array => { const s = atob(b.replace(/[^A-Za-z0-9+/]/g, '')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const latin = (u: Uint8Array): string => { let s = ''; const c = 0x8000; for (let i = 0; i < u.length; i += c) s += String.fromCharCode.apply(null, Array.from(u.subarray(i, i + c))); return s; };
const hexU = (h: string): string => { let s = ''; for (let i = 0; i + 3 < h.length + 1; i += 4) { const n = parseInt(h.slice(i, i + 4), 16); if (!isNaN(n)) s += String.fromCharCode(n); } return s; };

/** Reads a ToUnicode map: which letters each code of a font stands for. */
function parseCmap(t: string): Map<number, string> {
  const m = new Map<number, string>();
  t.replace(/beginbfchar([\s\S]*?)endbfchar/g, (_a, body: string) => { body.replace(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g, (_b, c: string, u: string) => { m.set(parseInt(c, 16), hexU(u)); return ''; }); return ''; });
  t.replace(/beginbfrange([\s\S]*?)endbfrange/g, (_a, body: string) => {
    body.replace(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(\[[^\]]*\]|<[0-9A-Fa-f]+>)/g, (_b, a: string, b: string, d: string) => {
      const lo = parseInt(a, 16), hi = parseInt(b, 16); if (hi - lo > 70000) return '';
      if (d[0] === '[') { const items = d.match(/<([0-9A-Fa-f]+)>/g) || []; items.forEach((x, i) => m.set(lo + i, hexU(x.slice(1, -1)))); }
      else { const base = d.slice(1, -1); const first = parseInt(base.slice(-4), 16); const pre = hexU(base.slice(0, -4)); for (let c = lo; c <= hi; c++) m.set(c, pre + String.fromCharCode(first + (c - lo))); }
      return '';
    }); return '';
  });
  return m;
}
function unescapeLit(s: string): string {
  return s.replace(/\\([nrtbf()\\]|[0-7]{1,3}|\r?\n)/g, (_m, c: string) => { if (c === 'n') return '\n'; if (c === 'r') return '\r'; if (c === 't') return '\t'; if (c === 'b' || c === 'f') return ''; if (/^[0-7]+$/.test(c)) return String.fromCharCode(parseInt(c, 8)); if (c === '(' || c === ')' || c === '\\') return c; return ''; });
}

/** The words saved as text inside the PDF (empty when the PDF is only pictures). */
export async function pdfTextLayer(b64: string, maxPages = 40): Promise<string> {
  const PL: any = await import('pdf-lib'); const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, PDFStream } = PL;
  const doc = await PDFDocument.load(b64, { ignoreEncryption: true }); const ctx = doc.context; const pages = doc.getPages().slice(0, maxPages);
  const decode = (o: any): Uint8Array | null => { try { if (o instanceof PDFRawStream) return PL.decodePDFRawStream(o).decode(); if (o instanceof PDFStream) return o.getContents(); } catch (e) { /* ignore */ } return null; };
  const fontCache = new Map<any, { cm: Map<number, string> | null; two: boolean }>();
  const fontOf = (ref: any) => {
    if (fontCache.has(ref)) return fontCache.get(ref)!;
    let cm: Map<number, string> | null = null; let two = false;
    try {
      const f = ctx.lookup(ref, PDFDict); const st = f.get(PDFName.of('Subtype')); two = !!st && String(st) === '/Type0';
      const tu = f.get(PDFName.of('ToUnicode')); if (tu) { const d = decode(ctx.lookup(tu)); if (d) cm = parseCmap(latin(d)); }
    } catch (e) { /* ignore */ }
    const r = { cm, two }; fontCache.set(ref, r); return r;
  };
  let out = '';
  for (const page of pages) {
    try {
      const fonts: Record<string, any> = {};
      const res = page.node.Resources(); const fd = res && res.lookupMaybe(PDFName.of('Font'), PDFDict);
      if (fd) for (const [k, v] of fd.entries()) fonts[String(k).replace(/^\//, '')] = v;
      const ce = page.node.Contents(); let parts: any[] = [];
      if (ce instanceof PDFArray) { for (let i = 0; i < ce.size(); i++) parts.push(ctx.lookup(ce.get(i))); } else if (ce) parts = [ce];
      let content = ''; for (const p of parts) { const d = decode(p); if (d) content += latin(d) + '\n'; }
      let cur = { cm: null as Map<number, string> | null, two: false };
      const show = (raw: string, hex: boolean): string => {
        if (hex) {
          const h = raw.replace(/\s+/g, ''); let s = '';
          if (cur.two) { for (let i = 0; i < h.length; i += 4) { const n = parseInt(h.slice(i, i + 4).padEnd(4, '0'), 16); s += cur.cm && cur.cm.has(n) ? cur.cm.get(n) : ''; } }
          else { for (let i = 0; i < h.length; i += 2) { const n = parseInt(h.slice(i, i + 2).padEnd(2, '0'), 16); s += cur.cm && cur.cm.has(n) ? cur.cm.get(n) : String.fromCharCode(n); } }
          return s;
        }
        const u = unescapeLit(raw); let s = '';
        for (let i = 0; i < u.length; i++) { const n = u.charCodeAt(i); s += cur.cm && cur.cm.has(n) ? cur.cm.get(n) : u[i]; }
        return s;
      };
      const re = /\/([^\s/\[\]()<>]+)\s+[-\d.]+\s+Tf|\[((?:[^\]\\]|\\.)*)\]\s*TJ|(\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>)\s*(?:Tj|'|")|\bET\b|\bT\*|-?[\d.]+\s+(-?[\d.]+)\s+T[dD]/g;
      let line = ''; let m: RegExpExecArray | null;
      while ((m = re.exec(content))) {
        if (m[1]) { const ref = fonts[m[1]]; cur = ref ? fontOf(ref) : { cm: null, two: false }; }
        else if (m[2] !== undefined) { const items = m[2].match(/\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>|-?[\d.]+/g) || []; for (const it of items) { if (it[0] === '(') line += show(it.slice(1, -1), false); else if (it[0] === '<') line += show(it.slice(1, -1), true); else if (parseFloat(it) < -500) line += ' '; } }
        else if (m[3]) { line += m[3][0] === '(' ? show(m[3].slice(1, -1), false) : show(m[3].slice(1, -1), true); }
        else if (m[4] !== undefined) { if (Math.abs(parseFloat(m[4])) > 0.5) { out += line.trim() + '\n'; line = ''; } }
        else { if (line.trim()) out += line.trim() + '\n'; line = ''; }
      }
      if (line.trim()) out += line.trim() + '\n';
      out += '\n';
    } catch (e) { /* skip this page */ }
  }
  return out.replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

/** All the words of a PDF. why tells what went wrong when nothing was found. */
export async function pdfWords(b64: string): Promise<{ text: string; why?: 'scan-big' | 'nothing' | 'web' }> {
  if (Platform.OS === 'web') return { text: '', why: 'web' };
  try { const t = await pdfTextLayer(b64); if (t.replace(/\s/g, '').length >= 12) return { text: t.slice(0, 60000) }; } catch (e) { /* try the pictures next */ }
  try {
    const { pagePictures } = await import('./pdfOcr'); const { scanPhoto } = await import('./documents'); const FS: any = await import('expo-file-system/legacy');
    const pics = await pagePictures(b64, 10); let t = '';
    for (const u of pics) { try { const x = await scanPhoto(u); if (x) t += x + '\n\n'; } catch (e) { /* skip */ } try { await FS.deleteAsync(u, { idempotent: true }); } catch (e) { /* ignore */ } }
    return t.trim() ? { text: t.trim().slice(0, 60000) } : { text: '', why: 'nothing' };
  } catch (e: any) { return { text: '', why: String(e && e.message) === 'pages' ? 'scan-big' : 'nothing' }; }
}

export { b64ToU8 };
