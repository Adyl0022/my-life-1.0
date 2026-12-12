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
export async function pdfTextLayer(b64: string, maxPages = 40, perPage?: string[]): Promise<string> {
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
    const startLen = out.length;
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
      // The words are put in lines by where they sit on the page (the height), not by the PDF's own commands.
      // Some programs write every word in a box of its own, so a new line must start only when the height changes.
      const re = /\/([^\s/\[\]()<>]+)\s+[-\d.]+\s+Tf|\[((?:[^\]\\]|\\.)*)\]\s*TJ|(\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>)\s*(Tj|'|")|\bBT\b|\bET\b|\bT\*|(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+Tm|(-?[\d.]+)\s+(-?[\d.]+)\s+T[dD]/g;
      let line = ''; let lineY = 0; let ty = 0; let moved = false; let m: RegExpExecArray | null;
      const flush = () => { if (line.trim()) out += line.trim() + '\n'; line = ''; };
      const put = (txt: string, down: boolean) => {
        if (!txt) return;
        if (down || (line && Math.abs(ty - lineY) > 1)) flush();
        // a capital letter on its own followed by small letters (T + otal) is a word cut by kerning, not two words
        const cutWord = /(^|\s)[B-HJ-Z]$/.test(line) && /^[a-z]/.test(txt);
        if (line && moved && !cutWord && !/\s$/.test(line) && !/^[\s,.;:!?)\]%]/.test(txt)) line += ' ';
        if (!line) lineY = ty;
        line += txt; moved = false;
      };
      while ((m = re.exec(content))) {
        const op = m[0];
        if (m[1]) { const ref = fonts[m[1]]; cur = ref ? fontOf(ref) : { cm: null, two: false }; }
        else if (m[2] !== undefined) { let t = ''; const items = m[2].match(/\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>|-?[\d.]+/g) || []; for (const it of items) { if (it[0] === '(') t += show(it.slice(1, -1), false); else if (it[0] === '<') t += show(it.slice(1, -1), true); else if (parseFloat(it) < -500) t += ' '; } put(t, false); }
        else if (m[3]) { put(m[3][0] === '(' ? show(m[3].slice(1, -1), false) : show(m[3].slice(1, -1), true), m[4] === "'" || m[4] === '"'); }
        else if (op === 'BT') { ty = 0; moved = true; }
        else if (op === 'ET') { moved = true; }
        else if (op === 'T*') { ty -= 12; moved = true; }
        else if (m[10] !== undefined) { ty = parseFloat(m[10]); moved = true; }
        else if (m[12] !== undefined) { ty += parseFloat(m[12]); moved = true; }
      }
      if (line.trim()) out += line.trim() + '\n';
      out += '\n';
    } catch (e) { /* skip this page */ }
    if (perPage) perPage.push(out.slice(startLen));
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
    for (const u of pics) { try { const x = await scanPhoto(u, undefined, true); if (x) t += x + '\n\n'; } catch (e) { /* skip */ } try { await FS.deleteAsync(u, { idempotent: true }); } catch (e) { /* ignore */ } }
    return t.trim() ? { text: t.trim().slice(0, 60000) } : { text: '', why: 'nothing' };
  } catch (e: any) { return { text: '', why: String(e && e.message) === 'pages' ? 'scan-big' : 'nothing' }; }
}


const unlatin = (s: string): Uint8Array => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
const hx = (n: number, w: number) => n.toString(16).toUpperCase().padStart(w, '0');

/** Finds the words in the text of a PDF made of text. With words to hide given, they are taken out of the PDF itself (not only covered),
 *  so they cannot be copied back. The spot is left blank. Works on the text of the pages, not on pictures. */
export async function pdfHideWords(b64: string, targets: string[] | null, maxPages = 40): Promise<{ tokens: string[]; b64?: string; hidden: number }> {
  const PL: any = await import('pdf-lib'); const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, PDFStream } = PL;
  const doc = await PDFDocument.load(b64, { ignoreEncryption: true }); const ctx = doc.context; const pages = doc.getPages().slice(0, maxPages);
  const decode = (o: any): Uint8Array | null => { try { if (o instanceof PDFRawStream) return PL.decodePDFRawStream(o).decode(); if (o instanceof PDFStream) return o.getContents(); } catch (e) { /* ignore */ } return null; };
  type F = { cm: Map<number, string> | null; two: boolean; sp: number };
  const fontCache = new Map<any, F>();
  const fontOf = (ref: any): F => {
    if (fontCache.has(ref)) return fontCache.get(ref)!;
    let cm: Map<number, string> | null = null; let two = false;
    try { const f = ctx.lookup(ref, PDFDict); const st = f.get(PDFName.of('Subtype')); two = !!st && String(st) === '/Type0'; const tu = f.get(PDFName.of('ToUnicode')); if (tu) { const d = decode(ctx.lookup(tu)); if (d) cm = parseCmap(latin(d)); } } catch (e) { /* ignore */ }
    let sp = cm ? -1 : 32; if (cm) { for (const [c, t] of cm.entries()) if (t === ' ') { sp = c; break; } }
    const r = { cm, two, sp }; fontCache.set(ref, r); return r;
  };
  const want = targets ? targets.filter((t) => t.length > 0).sort((a, b) => b.length - a.length) : null;
  const tokens: string[] = []; let hidden = 0;
  for (const page of pages) {
    try {
      const fonts: Record<string, any> = {};
      const res = page.node.Resources(); const fd = res && res.lookupMaybe(PDFName.of('Font'), PDFDict);
      if (fd) for (const [k, v] of fd.entries()) fonts[String(k).replace(/^\//, '')] = v;
      const ce = page.node.Contents(); const parts: any[] = [];
      if (ce instanceof PDFArray) { for (let i = 0; i < ce.size(); i++) parts.push(ctx.lookup(ce.get(i))); } else if (ce) parts.push(ce);
      let content = ''; for (const pt of parts) { const d = decode(pt); if (d) content += latin(d) + '\n'; }
      let cur: F = { cm: null, two: false, sp: 32 };
      type It = { num?: number; codes?: number[]; f?: F };
      type Op = { s: number; e: number; kind: 'TJ' | 'Tj'; suffix: string; items: It[] };
      const ops: Op[] = []; const atoms: { op: number; it: number; ci: number; a: number; b: number }[] = []; let text = '';
      const codesOf = (raw: string, hex: boolean, f: F): number[] => {
        const out: number[] = [];
        if (hex) { const h = raw.replace(/\s+/g, ''); const w = f.two ? 4 : 2; for (let i = 0; i < h.length; i += w) out.push(parseInt(h.slice(i, i + w).padEnd(w, '0'), 16)); }
        else { const u = unescapeLit(raw); if (f.two) { for (let i = 0; i + 1 < u.length + 1; i += 2) out.push((u.charCodeAt(i) << 8) | (u.charCodeAt(i + 1) || 0)); } else for (let i = 0; i < u.length; i++) out.push(u.charCodeAt(i)); }
        return out;
      };
      const strOf = (c: number, f: F): string => (f.cm ? (f.cm.has(c) ? f.cm.get(c)! : '') : String.fromCharCode(c));
      const addStr = (raw: string, hex: boolean, oi: number, items: It[]) => {
        const codes = codesOf(raw, hex, cur); const idx = items.length; items.push({ codes, f: cur });
        codes.forEach((c, ci) => { const t = strOf(c, cur); atoms.push({ op: oi, it: idx, ci, a: text.length, b: text.length + t.length }); text += t; });
      };
      const re = /\/([^\s/\[\]()<>]+)\s+[-\d.]+\s+Tf|\[((?:[^\]\\]|\\.)*)\]\s*TJ|(\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>)\s*(?:Tj|'|")|\bET\b|\bT\*|-?[\d.]+\s+(-?[\d.]+)\s+T[dD]/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(content))) {
        if (m[1]) { const ref = fonts[m[1]]; cur = ref ? fontOf(ref) : { cm: null, two: false, sp: 32 }; }
        else if (m[2] !== undefined) {
          const oi = ops.length; const items: It[] = []; ops.push({ s: m.index, e: m.index + m[0].length, kind: 'TJ', suffix: '', items });
          const parts2 = m[2].match(/\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>|-?[\d.]+/g) || [];
          for (const x of parts2) { if (x[0] === '(') addStr(x.slice(1, -1), false, oi, items); else if (x[0] === '<') addStr(x.slice(1, -1), true, oi, items); else { items.push({ num: parseFloat(x) }); if (parseFloat(x) < -500) text += ' '; } }
        } else if (m[3]) {
          const oi = ops.length; const items: It[] = []; ops.push({ s: m.index, e: m.index + m[3].length, kind: 'Tj', suffix: '', items });
          addStr(m[3].slice(1, -1), m[3][0] === '<', oi, items);
        } else if (m[4] !== undefined) { if (Math.abs(parseFloat(m[4])) > 0.5) text += '\n'; }
        else text += '\n';
      }
      if (!want) { text.split(/\s+/).forEach((t) => { if (t) tokens.push(t); }); continue; }
      const mark = new Uint8Array(text.length + 1);
      for (const t of want) { let i = text.indexOf(t); while (i >= 0) { for (let k = i; k < i + t.length; k++) mark[k] = 1; i = text.indexOf(t, i + t.length); } }
      const gone = new Set<string>(); let pageHidden = 0;
      for (const a of atoms) { let h = false; for (let k = a.a; k < a.b; k++) if (mark[k]) h = true; if (h) { gone.add(a.op + ':' + a.it + ':' + a.ci); pageHidden++; } }
      if (!pageHidden) continue;
      const rep: { s: number; e: number; t: string }[] = [];
      ops.forEach((op, oi) => {
        let touched = false; op.items.forEach((it, ii) => { if (it.codes) it.codes.forEach((_c, ci) => { if (gone.has(oi + ':' + ii + ':' + ci)) touched = true; }); });
        if (!touched) return;
        const strItem = (it: It, ii: number): string => { const f = it.f!; const w = f.two ? 4 : 2; let h = ''; (it.codes || []).forEach((c, ci) => { if (gone.has(oi + ':' + ii + ':' + ci)) { if (f.sp >= 0) h += hx(f.sp, w); } else h += hx(c, w); }); return '<' + h + '>'; };
        if (op.kind === 'TJ') rep.push({ s: op.s, e: op.e, t: '[' + op.items.map((it, ii) => (it.num !== undefined ? String(it.num) : strItem(it, ii))).join(' ') + '] TJ' });
        else rep.push({ s: op.s, e: op.e, t: strItem(op.items[0], 0) });
      });
      rep.sort((a, b) => b.s - a.s); let c2 = content; for (const r of rep) c2 = c2.slice(0, r.s) + r.t + c2.slice(r.e);
      const st = ctx.flateStream(unlatin(c2)); page.node.set(PDFName.of('Contents'), ctx.register(st)); hidden += pageHidden;
    } catch (e) { /* skip this page */ }
  }
  if (!want) return { tokens, hidden: 0 };
  return { tokens, hidden, b64: hidden ? await doc.saveAsBase64() : undefined };
}

export { b64ToU8 };

export type TextItem = { x: number; y: number; size: number; w: number; text: string; bold: boolean; italic: boolean };
export type PageItems = { w: number; h: number; items: TextItem[] };
/** The words of a text PDF with their place on the page, size and bold. Used to rebuild the layout in Word, Excel and PowerPoint. Nothing is sent online. */
export async function pdfTextItems(b64: string, maxPages = 60): Promise<PageItems[]> {
  const PL: any = await import('pdf-lib'); const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, PDFStream } = PL;
  const doc = await PDFDocument.load(b64, { ignoreEncryption: true }); const ctx = doc.context; const pages = doc.getPages().slice(0, maxPages);
  const decode = (o: any): Uint8Array | null => { try { if (o instanceof PDFRawStream) return PL.decodePDFRawStream(o).decode(); if (o instanceof PDFStream) return o.getContents(); } catch (e) { /* ignore */ } return null; };
  type F = { cm: Map<number, string> | null; two: boolean; bold: boolean; italic: boolean };
  const fontCache = new Map<any, F>();
  const fontOf = (ref: any): F => {
    if (fontCache.has(ref)) return fontCache.get(ref)!;
    let cm: Map<number, string> | null = null; let two = false; let bold = false; let italic = false;
    try {
      const f = ctx.lookup(ref, PDFDict); const st = f.get(PDFName.of('Subtype')); two = !!st && String(st) === '/Type0';
      const bf = f.get(PDFName.of('BaseFont')); const nm = bf ? String(bf) : ''; bold = /bold|black|heavy|semibold|demi/i.test(nm); italic = /italic|oblique/i.test(nm);
      const tu = f.get(PDFName.of('ToUnicode')); if (tu) { const d = decode(ctx.lookup(tu)); if (d) cm = parseCmap(latin(d)); }
    } catch (e) { /* ignore */ }
    const r = { cm, two, bold, italic }; fontCache.set(ref, r); return r;
  };
  const out: PageItems[] = [];
  for (const page of pages) {
    const { width, height } = page.getSize(); const P: PageItems = { w: width, h: height, items: [] }; out.push(P);
    try {
      const fonts: Record<string, any> = {};
      const res = page.node.Resources(); const fd = res && res.lookupMaybe(PDFName.of('Font'), PDFDict);
      if (fd) for (const [k, v] of fd.entries()) fonts[String(k).replace(/^\//, '')] = v;
      const ce = page.node.Contents(); let parts: any[] = [];
      if (ce instanceof PDFArray) { for (let i = 0; i < ce.size(); i++) parts.push(ctx.lookup(ce.get(i))); } else if (ce) parts = [ce];
      let content = ''; for (const p of parts) { const d = decode(p); if (d) content += latin(d) + '\n'; }
      type M = [number, number, number, number, number, number];
      const mul = (a: M, b: M): M => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
      let ctm: M = [1, 0, 0, 1, 0, 0]; const cst: M[] = []; let tm: M = [1, 0, 0, 1, 0, 0]; let tlm: M = [1, 0, 0, 1, 0, 0]; let fs = 12; let lead = 0; let cur: F = { cm: null, two: false, bold: false, italic: false };
      const show = (raw: string, hex: boolean): string => {
        if (hex) { const h = raw.replace(/\s+/g, ''); let s = ''; if (cur.two) { for (let i = 0; i < h.length; i += 4) { const n = parseInt(h.slice(i, i + 4).padEnd(4, '0'), 16); s += cur.cm && cur.cm.has(n) ? cur.cm.get(n) : ''; } } else { for (let i = 0; i < h.length; i += 2) { const n = parseInt(h.slice(i, i + 2).padEnd(2, '0'), 16); s += cur.cm && cur.cm.has(n) ? cur.cm.get(n) : String.fromCharCode(n); } } return s; }
        const u = unescapeLit(raw); let s = ''; for (let i = 0; i < u.length; i++) { const n = u.charCodeAt(i); s += cur.cm && cur.cm.has(n) ? cur.cm.get(n) : u[i]; } return s;
      };
      let acc = ''; let accStart: { x: number; y: number; size: number; sx: number } | null = null; let adv = 0;
      const flushRun = () => {
        if (accStart && acc.trim()) P.items.push({ x: accStart.x, y: accStart.y, size: accStart.size, w: adv * accStart.sx, text: acc, bold: cur.bold, italic: cur.italic });
        acc = ''; accStart = null; adv = 0;
      };
      const begin = () => { const c = mul(tm, ctm); const sx = Math.hypot(c[0], c[1]) || 1; const sy = Math.hypot(c[2], c[3]) || 1; accStart = { x: c[4], y: c[5], size: Math.abs(fs) * sy, sx }; adv = 0; };
      const addText = (s: string) => { if (!accStart) begin(); acc += s; const k = cur.bold ? 0.55 : 0.5; adv += s.length * k * Math.abs(fs); };
      const tok = /\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>|\[(?:[^\]\\()]|\\.|\((?:[^()\\]|\\.)*\))*\]|\/[^\s/\[\]()<>]+|[-+]?\d*\.?\d+|[A-Za-z'"*]+/g;
      let st: string[] = []; let m: RegExpExecArray | null;
      const nums = () => st.filter((x) => /^[-+]?\d*\.?\d+$/.test(x)).map(Number);
      while ((m = tok.exec(content))) {
        const t = m[0];
        if (!/^[A-Za-z'"*]+$/.test(t)) { st.push(t); if (st.length > 64) st.shift(); continue; }
        const n = nums();
        switch (t) {
          case 'q': cst.push(ctm.slice() as M); break;
          case 'Q': if (cst.length) ctm = cst.pop()!; break;
          case 'cm': if (n.length >= 6) ctm = mul(n.slice(-6) as M, ctm); break;
          case 'BT': flushRun(); tm = [1, 0, 0, 1, 0, 0]; tlm = [1, 0, 0, 1, 0, 0]; break;
          case 'ET': flushRun(); break;
          case 'Tf': { flushRun(); const nm = st.find((x) => x[0] === '/'); if (nm) { const ref = fonts[nm.slice(1)]; cur = ref ? fontOf(ref) : { cm: null, two: false, bold: false, italic: false }; } if (n.length) fs = n[n.length - 1]; break; }
          case 'TL': if (n.length) lead = n[n.length - 1]; break;
          case 'Td': case 'TD': if (n.length >= 2) { flushRun(); const tx = n[n.length - 2], ty = n[n.length - 1]; if (t === 'TD') lead = -ty; tlm = mul([1, 0, 0, 1, tx, ty], tlm); tm = tlm; } break;
          case 'Tm': if (n.length >= 6) { flushRun(); tlm = n.slice(-6) as M; tm = tlm; } break;
          case 'T*': flushRun(); tlm = mul([1, 0, 0, 1, 0, -lead], tlm); tm = tlm; break;
          case 'Tj': case "'": case '"': {
            if (t !== 'Tj') { flushRun(); tlm = mul([1, 0, 0, 1, 0, -lead], tlm); tm = tlm; }
            const s = st[st.length - 1]; let w = 0; if (s) { const tx = s[0] === '(' ? show(s.slice(1, -1), false) : show(s.slice(1, -1), true); addText(tx); w = tx.length * (cur.bold ? 0.55 : 0.5) * Math.abs(fs); }
            flushRun(); tm = mul([1, 0, 0, 1, w, 0], tm);
            break;
          }
          case 'TJ': {
            const arr = st[st.length - 1] || ''; const items = arr.match(/\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]*>|-?\d*\.?\d+/g) || []; let tx = 0;
            for (const it of items) {
              if (it[0] === '(') { const s = show(it.slice(1, -1), false); addText(s); tx += s.length * (cur.bold ? 0.55 : 0.5) * Math.abs(fs); }
              else if (it[0] === '<') { const s = show(it.slice(1, -1), true); addText(s); tx += s.length * (cur.bold ? 0.55 : 0.5) * Math.abs(fs); }
              else { const k = parseFloat(it); if (!isNaN(k)) { if (k < -220) { acc += ' '; adv += 0.25 * Math.abs(fs); tx += 0.25 * Math.abs(fs); } else { adv -= (k / 1000) * Math.abs(fs); tx -= (k / 1000) * Math.abs(fs); } } }
            }
            flushRun(); tm = mul([1, 0, 0, 1, tx, 0], tm); break;
          }
          default: break;
        }
        st = [];
      }
      flushRun();
    } catch (e) { /* skip this page */ }
  }
  return out;
}
