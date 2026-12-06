// Word (.docx) to PDF, done on the phone. It reads the document, lays the words out page by page and writes a PDF.
// It keeps headings, bold, italic, underline, colours, lists, tables, pictures and page breaks. Complex layouts (columns, text boxes, shapes, headers and footers) are simplified.
import { unzipSync } from 'fflate';

export const MAX_DOCX_MB = 10;
type Node = { t: string; a: Record<string, string>; c: Node[]; x?: string };

const ent = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-fA-F]+);/g, (_m, n) => String.fromCharCode(parseInt(n, 16))).replace(/&amp;/g, '&');
function parseXml(src: string): Node {
  const root: Node = { t: '#', a: {}, c: [] }; const st: Node[] = [root];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g; let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m[5] !== undefined) { const top = st[st.length - 1]; top.c.push({ t: '#text', a: {}, c: [], x: ent(m[5]) }); continue; }
    if (!m[2]) continue;
    if (m[1]) { if (st.length > 1) st.pop(); continue; }
    const a: Record<string, string> = {}; const ar = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g; let q: RegExpExecArray | null;
    while ((q = ar.exec(m[3] || ''))) a[q[1]] = ent(q[2] !== undefined ? q[2] : q[3]);
    const n: Node = { t: m[2], a, c: [] }; st[st.length - 1].c.push(n); if (!m[4]) st.push(n);
  }
  return root;
}
const kids = (n: Node | undefined, t: string) => (n ? n.c.filter((x) => x.t === t) : []);
const kid = (n: Node | undefined, t: string) => (n ? n.c.find((x) => x.t === t) : undefined);
const val = (n: Node | undefined, t: string) => { const k = kid(n, t); return k ? (k.a['w:val'] !== undefined ? k.a['w:val'] : '') : undefined; };
const on = (n: Node | undefined, t: string) => { const k = kid(n, t); if (!k) return undefined; const v = k.a['w:val']; return !(v === '0' || v === 'false' || v === 'off'); };
const deep = (n: Node, t: string, out: Node[] = []): Node[] => { for (const c of n.c) { if (c.t === t) out.push(c); deep(c, t, out); } return out; };

type RP = { b?: boolean; i?: boolean; u?: boolean; sz?: number; color?: string; font?: string; strike?: boolean; caps?: boolean };
type PP = { jc?: string; left?: number; hang?: number; first?: number; before?: number; after?: number; line?: number; keep?: boolean; pbb?: boolean; right?: number };
type Style = { based?: string; rp: RP; pp: PP };
const num = (v: string | undefined) => (v === undefined || v === '' || isNaN(+v) ? undefined : +v);
function readRp(n: Node | undefined): RP {
  const r: RP = {}; if (!n) return r;
  const b = on(n, 'w:b'); if (b !== undefined) r.b = b; const i = on(n, 'w:i'); if (i !== undefined) r.i = i; const s = on(n, 'w:strike'); if (s !== undefined) r.strike = s;
  const c = on(n, 'w:caps'); if (c !== undefined) r.caps = c;
  const u = val(n, 'w:u'); if (u !== undefined) r.u = u !== 'none';
  const sz = num(val(n, 'w:sz')); if (sz) r.sz = sz / 2;
  const co = val(n, 'w:color'); if (co && /^[0-9a-fA-F]{6}$/.test(co)) r.color = co;
  const f = kid(n, 'w:rFonts'); if (f) r.font = f.a['w:ascii'] || f.a['w:hAnsi'] || f.a['w:cs'];
  return r;
}
function readPp(n: Node | undefined): PP {
  const p: PP = {}; if (!n) return p;
  const jc = val(n, 'w:jc'); if (jc) p.jc = jc;
  const ind = kid(n, 'w:ind'); if (ind) { const l = num(ind.a['w:left'] || ind.a['w:start']); if (l !== undefined) p.left = l / 20; const h = num(ind.a['w:hanging']); if (h !== undefined) p.hang = h / 20; const f = num(ind.a['w:firstLine']); if (f !== undefined) p.first = f / 20; const r = num(ind.a['w:right'] || ind.a['w:end']); if (r !== undefined) p.right = r / 20; }
  const sp = kid(n, 'w:spacing'); if (sp) { const b = num(sp.a['w:before']); if (b !== undefined) p.before = b / 20; const a = num(sp.a['w:after']); if (a !== undefined) p.after = a / 20; const l = num(sp.a['w:line']); if (l !== undefined && (sp.a['w:lineRule'] || 'auto') === 'auto') p.line = l / 240; }
  if (on(n, 'w:pageBreakBefore')) p.pbb = true;
  return p;
}

type Run = { text: string; rp: RP; img?: { data: Uint8Array; kind: 'jpg' | 'png'; w: number; h: number }; br?: 'line' | 'page'; tab?: boolean };
type Para = { sid?: string; ctx?: boolean; runs: Run[]; pp: PP; mark?: string; markRp?: RP };
type Cell = { paras: Block[]; w: number; fill?: string; span: number };
type GItem = { t: 'img'; x: number; y: number; w: number; h: number; img: NonNullable<Run['img']> } | { t: 'path'; x: number; y: number; paths: string[]; fill: string; alpha: number } | { t: 'txt'; x: number; y: number; w: number; h: number; ins: number[]; blocks: Block[] };
type Block = { k: 'p'; p: Para } | { k: 'tbl'; rows: Cell[][]; grid: number[]; border: boolean } | { k: 'grp'; w: number; h: number; items: GItem[]; anchor?: { hrel: string; hx: number; vrel: string; vy: number } };

const WIN: Record<number, number> = { 0x20AC: 1, 0x201A: 1, 0x0192: 1, 0x201E: 1, 0x2026: 1, 0x2020: 1, 0x2021: 1, 0x02C6: 1, 0x2030: 1, 0x0160: 1, 0x2039: 1, 0x0152: 1, 0x017D: 1, 0x2018: 1, 0x2019: 1, 0x201C: 1, 0x201D: 1, 0x2022: 1, 0x2013: 1, 0x2014: 1, 0x02DC: 1, 0x2122: 1, 0x0161: 1, 0x203A: 1, 0x0153: 1, 0x017E: 1, 0x0178: 1 };
const clean = (s: string, st: { lost: number }) => {
  let o = '';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c === 0xA0 || c === 0x202F) { o += ' '; continue; } if (c === 0x2011 || c === 0x2212) { o += '-'; continue; } if (c === 0x2236) { o += ':'; continue; } if (c === 0x200B || c === 0xFEFF || c === 0xAD) continue;
    if ((c >= 32 && c < 127) || (c >= 0xA1 && c <= 0xFF) || WIN[c]) o += ch; else if (c === 9) o += ' '; else if (c > 255) { o += '?'; st.lost++; }
  }
  return o;
};

const sans = 'Helvetica', serif = 'Times', mono = 'Courier';
const famOf = (f?: string) => { const x = (f || '').toLowerCase(); if (/courier|consolas|mono|menlo|lucida console/.test(x)) return mono; if (/times|cambria|georgia|garamond|serif|book|palatino|minion|constantia/.test(x) && !/sans/.test(x)) return serif; return sans; };

/** Builds a PDF (as base64) from the bytes of a .docx file. */
export async function docxToPdfB64(file: Uint8Array): Promise<{ b64: string; pages: number; notes: string[] }> {
  let z: Record<string, Uint8Array>; try { z = unzipSync(file); } catch (e) { throw new Error('notdocx'); }
  const td = new TextDecoder('utf-8'); const txt = (n: string) => (z[n] ? td.decode(z[n]) : '');
  if (!z['word/document.xml']) throw new Error('notdocx');
  const doc = parseXml(txt('word/document.xml')); const body = deep(doc, 'w:body')[0]; if (!body) throw new Error('notdocx');
  const stylesX = z['word/styles.xml'] ? parseXml(txt('word/styles.xml')) : null; const numX = z['word/numbering.xml'] ? parseXml(txt('word/numbering.xml')) : null;
  const relX = z['word/_rels/document.xml.rels'] ? parseXml(txt('word/_rels/document.xml.rels')) : null;
  const rels: Record<string, string> = {}; if (relX) for (const r of deep(relX, 'Relationship')) rels[r.a['Id']] = r.a['Target'];

  // styles
  const styles: Record<string, Style> = {}; let defRp: RP = { sz: 11 }; let defPp: PP = { after: 8, line: 1.08 };
  if (stylesX) {
    const dd = deep(stylesX, 'w:docDefaults')[0];
    if (dd) { defRp = { ...defRp, ...readRp(kid(kid(dd, 'w:rPrDefault'), 'w:rPr')) }; defPp = { ...defPp, ...readPp(kid(kid(dd, 'w:pPrDefault'), 'w:pPr')) }; }
    for (const s of deep(stylesX, 'w:style')) { const id = s.a['w:styleId']; if (id) styles[id] = { based: val(s, 'w:basedOn'), rp: readRp(kid(s, 'w:rPr')), pp: readPp(kid(s, 'w:pPr')) }; }
  }
  const styleRp = (id?: string, d = 0): RP => { const s = id ? styles[id] : undefined; if (!s || d > 8) return {}; return { ...styleRp(s.based, d + 1), ...s.rp }; };
  const stylePp = (id?: string, d = 0): PP => { const s = id ? styles[id] : undefined; if (!s || d > 8) return {}; return { ...stylePp(s.based, d + 1), ...s.pp }; };

  // numbering
  type Lvl = { fmt: string; text: string; left?: number; hang?: number; rp: RP; start: number };
  const abs: Record<string, Record<number, Lvl>> = {}; const numMap: Record<string, string> = {};
  if (numX) {
    for (const a of deep(numX, 'w:abstractNum')) { const m: Record<number, Lvl> = {}; for (const l of kids(a, 'w:lvl')) { const il = +(l.a['w:ilvl'] || 0); const pp = readPp(kid(l, 'w:pPr')); m[il] = { fmt: val(l, 'w:numFmt') || 'decimal', text: val(l, 'w:lvlText') || '', left: pp.left, hang: pp.hang, rp: readRp(kid(l, 'w:rPr')), start: num(val(l, 'w:start')) ?? 1 }; } abs[a.a['w:abstractNumId']] = m; }
    for (const n of deep(numX, 'w:num')) { const ab = val(n, 'w:abstractNumId'); if (ab !== undefined) numMap[n.a['w:numId']] = ab; }
  }
  const counters: Record<string, number[]> = {};
  const roman = (n: number) => { const r: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]; let o = ''; for (const [v, s] of r) while (n >= v) { o += s; n -= v; } return o; };
  const letter = (n: number) => { let o = ''; while (n > 0) { n--; o = String.fromCharCode(97 + (n % 26)) + o; n = Math.floor(n / 26); } return o; };
  const fmtNum = (f: string, n: number) => f === 'lowerLetter' ? letter(n) : f === 'upperLetter' ? letter(n).toUpperCase() : f === 'lowerRoman' ? roman(n) : f === 'upperRoman' ? roman(n).toUpperCase() : String(n);

  // page
  let pw = 595.3, ph = 841.9, ml = 72, mr = 72, mt = 72, mb = 72;
  const sect = deep(body, 'w:sectPr').pop();
  if (sect) { const sz = kid(sect, 'w:pgSz'); if (sz) { const w = num(sz.a['w:w']), h = num(sz.a['w:h']); if (w && h) { pw = w / 20; ph = h / 20; if (sz.a['w:orient'] === 'landscape' && pw < ph) { const t = pw; pw = ph; ph = t; } } } const mg = kid(sect, 'w:pgMar'); if (mg) { const g = (k: string, d: number) => { const v = num(mg.a[k]); return v === undefined ? d : v / 20; }; ml = g('w:left', 72); mr = g('w:right', 72); mt = g('w:top', 72); mb = g('w:bottom', 72); } }
  if (pw - ml - mr < 150) { ml = 54; mr = 54; }
  const notes: string[] = []; const lost = { lost: 0 };
  let hasImgSkip = false;

  const imgOf = (d: Node): Run | null => {
    const blip = deep(d, 'a:blip')[0]; if (!blip) return null; const rid = blip.a['r:embed']; const tg = rid ? rels[rid] : ''; if (!tg) return null;
    const p = 'word/' + tg.replace(/^\//, '').replace(/^word\//, ''); const data = z[p] || z[tg.replace(/^\//, '')]; if (!data) return null;
    const ext = (p.split('.').pop() || '').toLowerCase(); const kind = ext === 'png' ? 'png' : ext === 'jpg' || ext === 'jpeg' ? 'jpg' : null; if (!kind) { hasImgSkip = true; return null; }
    const ex = deep(d, 'wp:extent')[0]; let w = ex ? (num(ex.a['cx']) || 0) / 12700 : 0, h = ex ? (num(ex.a['cy']) || 0) / 12700 : 0; if (!w || !h) { w = 200; h = 150; }
    return { text: '', rp: {}, img: { data, kind, w, h } };
  };

  const runsOf = (p: Node, baseRp: RP): Run[] => {
    const out: Run[] = [];
    const walk = (n: Node, inheritRp: RP) => {
      for (const c of n.c) {
        if (c.t === 'w:r') {
          const rpn = kid(c, 'w:rPr'); const cs = val(rpn, 'w:rStyle');
          const rp = { ...inheritRp, ...styleRp(cs), ...readRp(rpn) };
          for (const x of c.c) {
            if (x.t === 'w:t' || x.t === 'w:instrText') { if (x.t === 'w:t') { let tx = x.c.map((q) => q.x || '').join(''); if (/<\/?w:[A-Za-z]/.test(tx)) tx = tx.replace(/<[^>]*>?/g, '').replace(/^\s+/, ''); out.push({ text: clean(tx, lost), rp }); } }
            else if (x.t === 'w:tab') out.push({ text: '', rp, tab: true });
            else if (x.t === 'w:br') out.push({ text: '', rp, br: x.a['w:type'] === 'page' ? 'page' : 'line' });
            else if (x.t === 'w:cr') out.push({ text: '', rp, br: 'line' });
            else if (x.t === 'w:drawing') { if (deep(x, 'wpg:wgp').length) continue; const im = imgOf(x); if (im) out.push(im); }
            else if (x.t === 'w:pict' || x.t === 'mc:AlternateContent') { if (deep(x, 'wpg:wgp').length) continue; const ds = deep(x, 'w:drawing'); if (ds[0]) { const im = imgOf(ds[0]); if (im) out.push(im); } else { const bl = deep(x, 'v:imagedata')[0]; if (bl) hasImgSkip = hasImgSkip || false; } }
          }
        } else if (c.t === 'w:hyperlink' || c.t === 'w:smartTag' || c.t === 'w:sdt' || c.t === 'w:sdtContent' || c.t === 'w:ins' || c.t === 'w:fldSimple') walk(c, inheritRp);
      }
    };
    walk(p, baseRp); return out;
  };

  const paraOf = (p: Node, tpp?: PP, trp?: RP): Para => {
    const ppn = kid(p, 'w:pPr'); const sid = val(ppn, 'w:pStyle'); const direct = readPp(ppn);
    const pp: PP = { ...defPp, ...(tpp || {}), ...stylePp(sid), ...direct }; let baseRp: RP = { ...defRp, ...(trp || {}), ...styleRp(sid), ...readRp(kid(ppn, 'w:rPr')) };
    baseRp = { ...baseRp, ...readRp(undefined) };
    const para: Para = { runs: [], pp, sid, ctx: !!(on(ppn, 'w:contextualSpacing') || (sid && styles[sid] && stylesX && deep(stylesX, 'w:style').some((q) => q.a['w:styleId'] === sid && on(kid(q, 'w:pPr'), 'w:contextualSpacing')))) };
    const np = kid(ppn, 'w:numPr'); let nid = np ? val(np, 'w:numId') : undefined; let il = np ? +(val(np, 'w:ilvl') || 0) : 0;
    if (!nid && sid && stylesX) { const sn = deep(stylesX, 'w:style').find((s) => s.a['w:styleId'] === sid); const snp = sn ? kid(kid(sn, 'w:pPr'), 'w:numPr') : undefined; if (snp) { nid = val(snp, 'w:numId'); il = +(val(snp, 'w:ilvl') || 0); } }
    if (nid && nid !== '0' && numMap[nid] !== undefined && abs[numMap[nid]] && abs[numMap[nid]][il]) {
      const lv = abs[numMap[nid]][il]; const key = numMap[nid]; const cn = (counters[key] = counters[key] || []);
      for (let k = il + 1; k < cn.length; k++) cn[k] = 0; cn[il] = (cn[il] === undefined || cn[il] === 0 ? lv.start - 1 : cn[il]) + 1;
      if (lv.fmt === 'bullet') para.mark = '•'; else if (lv.fmt === 'none') para.mark = ''; else {
        let t = lv.text || '%' + (il + 1) + '.'; t = t.replace(/%(\d)/g, (_m, d) => { const lvl = +d - 1; const l2 = abs[numMap[nid!]][lvl]; return fmtNum(l2 ? l2.fmt : 'decimal', cn[lvl] || (l2 ? l2.start : 1)); }); para.mark = clean(t, lost);
      }
      para.markRp = { ...baseRp, ...lv.rp }; if (direct.left === undefined && lv.left !== undefined) pp.left = lv.left; if (direct.hang === undefined && lv.hang !== undefined) { pp.hang = lv.hang; pp.first = undefined; }
      if (para.mark === '•' && lv.rp.font && /symbol|wingdings/i.test(lv.rp.font)) para.markRp = { ...para.markRp, font: sans };
    }
    para.runs = runsOf(p, baseRp).map((r) => ({ ...r, rp: { ...baseRp, ...r.rp } }));
    return para;
  };

  const tableOf = (t: Node): Block => {
    const grid = kids(kid(t, 'w:tblGrid'), 'w:gridCol').map((g) => (num(g.a['w:w']) || 0) / 20);
    const tb = kid(kid(t, 'w:tblPr'), 'w:tblBorders'); const sty = val(kid(t, 'w:tblPr'), 'w:tblStyle') || '';
    let border = false; if (tb) border = ['w:top', 'w:left', 'w:bottom', 'w:right', 'w:insideH', 'w:insideV'].some((s) => { const v = val(tb, s); return !!v && v !== 'nil' && v !== 'none'; });
    if (!border && /grid/i.test(sty)) border = true;
    if (!border) for (const r of kids(t, 'w:tr')) for (const c of kids(r, 'w:tc')) { const cb = kid(kid(c, 'w:tcPr'), 'w:tcBorders'); if (cb && ['w:top', 'w:left', 'w:bottom', 'w:right'].some((s) => { const v = val(cb, s); return !!v && v !== 'nil' && v !== 'none'; })) border = true; }
    const rows: Cell[][] = [];
    for (const r of kids(t, 'w:tr')) {
      const cells: Cell[] = []; let gi = 0;
      for (const c of kids(r, 'w:tc')) {
        const tp = kid(c, 'w:tcPr'); const span = Math.max(1, num(val(tp, 'w:gridSpan')) || 1); let w = 0; for (let k = 0; k < span; k++) w += grid[gi + k] || 0; if (!w) w = num(kid(tp, 'w:tcW')?.a['w:w']) ? (num(kid(tp, 'w:tcW')!.a['w:w']) as number) / 20 : 80; gi += span;
        const sh = kid(tp, 'w:shd'); const fill = sh && sh.a['w:fill'] && /^[0-9a-fA-F]{6}$/.test(sh.a['w:fill']) ? sh.a['w:fill'] : undefined;
        if (val(tp, 'w:vMerge') !== undefined && val(tp, 'w:vMerge') === '') { cells.push({ paras: [], w, fill, span }); continue; }
        cells.push({ paras: blocksOf(c, stylePp(sty), styleRp(sty)), w, fill, span });
      }
      rows.push(cells);
    }
    const g2 = grid.length ? grid : rows[0] ? rows[0].map((c) => c.w) : [];
    return { k: 'tbl', rows, grid: g2, border };
  };
  let txRendered = 0;
  const emu = (v: string | undefined) => (num(v) || 0) / 12700;
  const grpsOf = (p: Node): Block[] => {
    const out: Block[] = [];
    const draws: Node[] = [];
    const find = (n: Node) => { for (const c of n.c) { if (c.t === 'w:drawing') draws.push(c); else if (c.t === 'mc:AlternateContent') { const ch = kid(c, 'mc:Choice'); if (ch) find(ch); } else if (c.t === 'w:r' || c.t === 'w:hyperlink' || c.t === 'w:sdt' || c.t === 'w:sdtContent') find(c); } };
    find(p);
    for (const d of draws) {
      const g = deep(d, 'wpg:wgp')[0]; if (!g) continue;
      const host = kid(d, 'wp:anchor') || kid(d, 'wp:inline'); const ex = host ? kid(host, 'wp:extent') : undefined; if (!ex) continue;
      const W = emu(ex.a['cx']), H = emu(ex.a['cy']); if (W < 2 || H < 2 || W > 2000 || H > 2000) continue;
      const gx = kid(kid(g, 'wpg:grpSpPr'), 'a:xfrm'); const gext = kid(gx, 'a:ext'), gch = kid(gx, 'a:chExt'), gco = kid(gx, 'a:chOff');
      const sx = gext && gch && num(gch.a['cx']) ? (num(gext.a['cx']) || 1) / (num(gch.a['cx']) as number) : 1; const sy = gext && gch && num(gch.a['cy']) ? (num(gext.a['cy']) || 1) / (num(gch.a['cy']) as number) : 1;
      const ox = gco ? num(gco.a['x']) || 0 : 0, oy = gco ? num(gco.a['y']) || 0 : 0;
      const items: GItem[] = [];
      for (const it of g.c) {
        const sp = it.t === 'pic:pic' ? kid(it, 'pic:spPr') : it.t === 'wps:wsp' ? kid(it, 'wps:spPr') : undefined; if (!sp) continue;
        const xf = kid(sp, 'a:xfrm'); const off = kid(xf, 'a:off'), ext = kid(xf, 'a:ext'); if (!off || !ext) continue;
        const X = ((num(off.a['x']) || 0) - ox) * sx / 12700, Y = ((num(off.a['y']) || 0) - oy) * sy / 12700, w = (num(ext.a['cx']) || 0) * sx / 12700, h = (num(ext.a['cy']) || 0) * sy / 12700;
        if (it.t === 'pic:pic') { const im = imgOf(it); if (im && im.img) items.push({ t: 'img', x: X, y: Y, w, h, img: im.img }); continue; }
        const tb = kid(kid(it, 'wps:txbx'), 'w:txbxContent');
        if (tb) { const bp = kid(it, 'wps:bodyPr'); const ins = ['a:lIns', 'a:tIns', 'a:rIns', 'a:bIns'].map((k, i) => (bp && num(bp.a[k.replace('a:', '')]) !== undefined ? (num(bp.a[k.replace('a:', '')]) as number) / 12700 : (i % 2 ? 3.6 : 7.2))); items.push({ t: 'txt', x: X, y: Y, w, h, ins, blocks: blocksOf(tb) }); txRendered++; continue; }
        const cg = kid(sp, 'a:custGeom'); const sf = kid(sp, 'a:solidFill'); const clr = sf ? kid(sf, 'a:srgbClr') : undefined;
        if (cg && clr && /^[0-9a-fA-F]{6}$/.test(clr.a['val'] || '')) {
          const al = kid(clr, 'a:alpha'); const alpha = al && num(al.a['val']) !== undefined ? (num(al.a['val']) as number) / 100000 : 1; const paths: string[] = [];
          for (const pa of deep(cg, 'a:path')) {
            if (pa.a['fill'] === 'none') continue; const pw0 = num(pa.a['w']) || 0, ph0 = num(pa.a['h']) || 0; if (!pw0 || !ph0) continue; const fx = w / pw0, fy = h / ph0; let d = '';
            const pt = (n: Node) => { const q = kid(n, 'a:pt'); return q ? ((num(q.a['x']) || 0) * fx).toFixed(2) + ' ' + ((num(q.a['y']) || 0) * fy).toFixed(2) : ''; };
            for (const c of pa.c) {
              if (c.t === 'a:moveTo') d += 'M' + pt(c); else if (c.t === 'a:lnTo') d += 'L' + pt(c); else if (c.t === 'a:close') d += 'Z';
              else if (c.t === 'a:cubicBezTo') d += 'C' + kids(c, 'a:pt').map((q) => ((num(q.a['x']) || 0) * fx).toFixed(2) + ' ' + ((num(q.a['y']) || 0) * fy).toFixed(2)).join(' ');
            }
            if (d) paths.push(d);
          }
          if (paths.length) items.push({ t: 'path', x: X, y: Y, paths, fill: clr.a['val'], alpha });
        }
      }
      let anchor: { hrel: string; hx: number; vrel: string; vy: number } | undefined;
      if (host && host.t === 'wp:anchor') { const ph = kid(host, 'wp:positionH'), pv = kid(host, 'wp:positionV'); anchor = { hrel: (ph && ph.a['relativeFrom']) || 'column', hx: emu(ph ? (kid(ph, 'wp:posOffset')?.c[0]?.x) : '0'), vrel: (pv && pv.a['relativeFrom']) || 'paragraph', vy: emu(pv ? (kid(pv, 'wp:posOffset')?.c[0]?.x) : '0') }; }
      out.push({ k: 'grp', w: W, h: H, items, anchor });
    }
    return out;
  };
  function blocksOf(n: Node, tpp?: PP, trp?: RP): Block[] {
    const out: Block[] = [];
    for (const c of n.c) {
      if (c.t === 'w:p') { const gs = grpsOf(c); const pr = paraOf(c, tpp, trp); out.push(...gs); if (!(gs.length && !pr.runs.some((r) => r.text.trim() || r.img))) out.push({ k: 'p', p: pr }); }
      else if (c.t === 'w:tbl') out.push(tableOf(c));
      else if (c.t === 'w:sdt') { const sc = kid(c, 'w:sdtContent'); if (sc) out.push(...blocksOf(sc, tpp, trp)); }
    }
    for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i]; if (a.k === 'p' && b.k === 'p' && a.p.ctx && b.p.ctx && a.p.sid === b.p.sid) { a.p.pp.after = 0; b.p.pp.before = 0; } }
    return out;
  }
  const blocks = blocksOf(body);

  // ---- drawing ----
  const PL: any = await import('pdf-lib'); const { PDFDocument, StandardFonts, rgb } = PL;
  const pdf = await PDFDocument.create(); pdf.setProducer('My Life 1.0'); pdf.setCreator('My Life 1.0');
  const fonts: Record<string, any> = {};
  const fontOf = async (rp: RP) => {
    const f = famOf(rp.font); const k = f + (rp.b ? 'b' : '') + (rp.i ? 'i' : '');
    if (!fonts[k]) { const N = StandardFonts; const m: Record<string, string> = { Helvetica: N.Helvetica, Helveticab: N.HelveticaBold, Helveticai: N.HelveticaOblique, Helveticabi: N.HelveticaBoldOblique, Times: N.TimesRoman, Timesb: N.TimesRomanBold, Timesi: N.TimesRomanItalic, Timesbi: N.TimesRomanBoldItalic, Courier: N.Courier, Courierb: N.CourierBold, Courieri: N.CourierOblique, Courierbi: N.CourierBoldOblique }; fonts[k] = await pdf.embedFont(m[k]); }
    return fonts[k];
  };
  const col = (h?: string) => { if (!h) return rgb(0, 0, 0); return rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255); };
  const imgCache = new Map<Uint8Array, any>();
  const embed = async (im: NonNullable<Run['img']>) => { let e = imgCache.get(im.data); if (!e) { e = im.kind === 'png' ? await pdf.embedPng(im.data) : await pdf.embedJpg(im.data); imgCache.set(im.data, e); } return e; };

  let page = pdf.addPage([pw, ph]); let y = ph - mt; let pageNo = 1; const MAXP = 150;
  const newPage = () => { if (pageNo >= MAXP) throw new Error('pages'); page = pdf.addPage([pw, ph]); y = ph - mt; pageNo++; };

  type Tok = { w: number; text: string; rp: RP; font: any; size: number; space: boolean; img?: Run['img']; brk?: 'line' | 'page' };
  const layout = async (para: Para, width: number, firstIndent: number): Promise<Tok[][]> => {
    const toks: Tok[] = [];
    for (const r of para.runs) {
      if (r.br) { toks.push({ w: 0, text: '', rp: r.rp, font: null, size: r.rp.sz || 11, space: false, brk: r.br }); continue; }
      if (r.img) { toks.push({ w: r.img.w, text: '', rp: r.rp, font: null, size: r.img.h, space: false, img: r.img }); continue; }
      const font = await fontOf(r.rp); const size = r.rp.sz || 11;
      if (r.tab) { toks.push({ w: 36, text: '', rp: r.rp, font, size, space: true }); continue; }
      const t = r.rp.caps ? r.text.toUpperCase() : r.text; const parts = t.split(/( +)/);
      for (const s of parts) { if (!s) continue; const sp = s[0] === ' '; let w = 0; try { w = font.widthOfTextAtSize(s, size); } catch (e) { w = size * 0.5 * s.length; } toks.push({ w, text: s, rp: r.rp, font, size, space: sp }); }
    }
    const lines: Tok[][] = []; let cur: Tok[] = []; let used = 0; let avail = width - firstIndent;
    const flush = () => { while (cur.length && cur[cur.length - 1].space) cur.pop(); lines.push(cur); cur = []; used = 0; avail = width; };
    for (const t of toks) {
      if (t.brk) { if (t.brk === 'page') { cur.push(t); flush(); } else flush(); continue; }
      if (t.img) { if (cur.length) flush(); const mw = width; let w = t.w, h = t.size; if (w > mw) { h = h * (mw / w); w = mw; } cur.push({ ...t, w, size: h }); flush(); continue; }
      if (t.space && !cur.length) { if (!lines.length) { } continue; }
      if (used + t.w > avail + 0.01 && cur.length && !t.space) flush();
      if (t.w > avail && !t.space && !cur.length) { // very long word: cut it
        let s = t.text; while (s.length) { let k = s.length; while (k > 1 && t.font.widthOfTextAtSize(s.slice(0, k), t.size) > avail) k--; const piece = s.slice(0, k); cur.push({ ...t, text: piece, w: t.font.widthOfTextAtSize(piece, t.size) }); s = s.slice(k); if (s.length) flush(); else used = cur[cur.length - 1].w; }
        continue;
      }
      cur.push(t); used += t.w;
    }
    if (cur.length || !lines.length) { while (cur.length && cur[cur.length - 1].space) cur.pop(); lines.push(cur); }
    return lines;
  };
  const lineH = (ln: Tok[], pp: PP) => { let h = 0; let img = 0; for (const t of ln) { if (t.img) img = Math.max(img, t.size); else h = Math.max(h, t.size); } return img ? img + 2 : (h || 11) * 1.2 * (pp.line || 1); };

  const drawLines = async (lines: Tok[][], pp: PP, x0: number, width: number, firstIndent: number, mark: { text: string; rp: RP } | null, cx: { y: number }, pg: { page: any }, breakOk: boolean) => {
    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li]; const h = lineH(ln, pp);
      if (breakOk && cx.y - h < mb) { newPage(); cx.y = y; pg.page = page; }
      cx.y -= h; const asc = h; let x = x0 + (li === 0 ? firstIndent : 0); const lw = width - (li === 0 ? firstIndent : 0);
      const tw = ln.reduce((s, t) => s + t.w, 0); const jc = pp.jc || 'left';
      let extra = 0; if ((jc === 'both' || jc === 'distribute') && li < lines.length - 1 && !ln.some((t) => t.brk)) { const sp = ln.filter((t) => t.space).length; if (sp) extra = (lw - tw) / sp; }
      if (jc === 'center') x += Math.max(0, (lw - tw) / 2); else if (jc === 'right' || jc === 'end') x += Math.max(0, lw - tw);
      if (li === 0 && mark && mark.text) { const f = await fontOf(mark.rp); const ms = mark.rp.sz || 11; let mw = 0; try { mw = f.widthOfTextAtSize(mark.text, ms); } catch (e) { } try { pg.page.drawText(mark.text, { x: Math.max(ml, x0 + firstIndent - mw - 6), y: cx.y + h * 0.22, size: ms, font: f, color: col(mark.rp.color) }); } catch (e) { } }
      for (const t of ln) {
        if (t.img) { try { const e = await embed(t.img); pg.page.drawImage(e, { x, y: cx.y, width: t.w, height: t.size }); } catch (e) { } x += t.w; continue; }
        if (!t.text) { x += t.w; continue; }
        const y0 = cx.y + h * 0.22;
        if (!t.space || t.rp.u || t.rp.strike) {
          try { if (!t.space) pg.page.drawText(t.text, { x, y: y0, size: t.size, font: t.font, color: col(t.rp.color) }); } catch (e) { }
          const ww = t.w + (t.space ? extra : 0);
          if (t.rp.u && (!t.space || true)) pg.page.drawLine({ start: { x, y: y0 - 1.4 }, end: { x: x + ww, y: y0 - 1.4 }, thickness: Math.max(0.5, t.size / 22), color: col(t.rp.color) });
          if (t.rp.strike) pg.page.drawLine({ start: { x, y: y0 + t.size * 0.3 }, end: { x: x + ww, y: y0 + t.size * 0.3 }, thickness: 0.6, color: col(t.rp.color) });
        }
        x += t.w + (t.space ? extra : 0);
      }
      void asc;
      if (ln.some((t) => t.brk === 'page') && li === lines.length - 1) { newPage(); cx.y = y; pg.page = page; }
    }
  };

  const drawPara = async (para: Para) => {
    const pp = para.pp; const left = pp.left || 0; const hang = pp.hang || 0; const first = pp.first || 0;
    const x0 = ml + left; const width = Math.max(40, pw - ml - mr - left - (pp.right || 0)); const firstIndent = hang ? -hang : first;
    if (pp.pbb && y < ph - mt - 1) newPage();
    y -= Math.min(pp.before || 0, 40);
    const lines = await layout(para, width, firstIndent > 0 ? firstIndent : 0);
    const cx = { y }; const pg = { page };
    await drawLines(lines, pp, x0, width, firstIndent > 0 ? firstIndent : 0, para.mark ? { text: para.mark, rp: para.markRp || {} } : null, cx, pg, true);
    y = cx.y - Math.min(pp.after || 0, 40);
    if (y < mb) { if (y < mb - 2) newPage(); }
  };

  const drawTable = async (t: Extract<Block, { k: 'tbl' }>) => {
    const avail = pw - ml - mr; let tot = t.grid.reduce((s, v) => s + v, 0) || 1; const sc = tot > avail ? avail / tot : 1; const PAD = 4;
    for (const row of t.rows) {
      // measure
      const measured: { cell: Cell; paras: { para: Para; lines: Tok[][] }[]; h: number; x: number; w: number }[] = []; let x = ml; let rh = 0;
      for (const cell of row) {
        const w = cell.w * sc; const cparas: { para: Para; lines: Tok[][] }[] = []; let h = PAD * 2;
        const flat = (bs: Block[]): Para[] => bs.flatMap((b) => (b.k === 'p' ? [b.p] : b.k === 'grp' ? [] : b.rows.flatMap((r) => r.flatMap((c) => flat(c.paras)))));
        for (const p of flat(cell.paras)) { const wid = Math.max(20, w - PAD * 2 - (p.pp.left || 0)); const lines = await layout(p, wid, 0); cparas.push({ para: p, lines }); h += lines.reduce((s, l) => s + lineH(l, p.pp), 0) + Math.min(p.pp.after || 0, 12) + Math.min(p.pp.before || 0, 12); }
        measured.push({ cell, paras: cparas, h, x, w }); rh = Math.max(rh, h); x += w;
      }
      rh = Math.min(rh, ph - mt - mb);
      if (y - rh < mb) newPage();
      for (const m of measured) {
        if (m.cell.fill && m.cell.fill.toLowerCase() !== 'auto' && m.cell.fill.toLowerCase() !== 'ffffff') page.drawRectangle({ x: m.x, y: y - rh, width: m.w, height: rh, color: col(m.cell.fill) });
        if (t.border) page.drawRectangle({ x: m.x, y: y - rh, width: m.w, height: rh, borderColor: rgb(0.45, 0.45, 0.45), borderWidth: 0.6 });
        const cx = { y: y - PAD }; const pg = { page };
        for (const cp of m.paras) { cx.y -= Math.min(cp.para.pp.before || 0, 12); await drawLines(cp.lines, cp.para.pp, m.x + PAD + (cp.para.pp.left || 0), Math.max(20, m.w - PAD * 2 - (cp.para.pp.left || 0)), 0, cp.para.mark ? { text: cp.para.mark, rp: cp.para.markRp || {} } : null, cx, pg, false); cx.y -= Math.min(cp.para.pp.after || 0, 12); }
      }
      y -= rh;
    }
    y -= 8;
  };

  let lastA: { top: number; x: number; vy: number } | null = null;
  const drawGrp = async (g: Extract<Block, { k: 'grp' }>) => {
    const a = g.anchor; let x0 = ml; let top = y;
    if (a) { x0 = a.hrel === 'page' ? a.hx : a.hrel === 'margin' || a.hrel === 'column' ? ml + a.hx : ml + a.hx; }
    const same = !!(a && lastA && a.vrel === 'paragraph' && Math.abs(a.vy - lastA.vy) < 6 && x0 > lastA.x);
    if (same) top = lastA!.top; else {
      const off = a ? (a.vrel === 'page' ? 0 : a.vrel === 'margin' ? 0 : a.vy) : 0;
      if (a && a.vrel === 'page') top = ph - a.vy; else if (a && a.vrel === 'margin') top = ph - mt - a.vy; else { if (y - off - g.h < mb && y < ph - mt - 1) newPage(); top = y - off; }
    }
    lastA = a && a.vrel === 'paragraph' ? { top, x: x0, vy: a.vy } : null;
    for (const it of g.items) {
      const ix = x0 + it.x, iy = top - it.y - (it.t === 'path' ? 0 : it.h);
      if (it.t === 'img') { try { const e = await embed(it.img); page.drawImage(e, { x: ix, y: iy, width: it.w, height: it.h }); } catch (e) { } }
      else if (it.t === 'path') { for (const d of it.paths) { try { page.drawSvgPath(d, { x: ix, y: top - it.y, color: col(it.fill), opacity: it.alpha, borderWidth: 0 }); } catch (e) { } } }
      else {
        const fl: Para[] = []; const flat2 = (bs: Block[]) => { for (const b of bs) { if (b.k === 'p') fl.push(b.p); else if (b.k === 'tbl') b.rows.forEach((r) => r.forEach((c) => flat2(c.paras))); } }; flat2(it.blocks);
        const cx = { y: top - it.y - it.ins[1] }; const pg = { page };
        for (const p of fl) {
          const left = p.pp.left || 0; const jc = p.pp.jc; const wid = Math.max(20, it.w - it.ins[0] - it.ins[2] - left + (!jc || jc === 'left' ? Math.max(30, Math.min(150, g.w - it.x - it.w)) : 0));
          const lines = await layout(p, wid, 0); cx.y -= Math.min(p.pp.before || 0, 12);
          await drawLines(lines, p.pp, ix + it.ins[0] + left, wid, 0, p.mark ? { text: p.mark, rp: p.markRp || {} } : null, cx, pg, false); cx.y -= Math.min(p.pp.after || 0, 12);
        }
      }
    }
    if (!same) y = Math.min(y, top - g.h - 4); else y = Math.min(y, top - g.h - 4);
  };
  for (const b of blocks) {
    if (b.k === 'grp') { await drawGrp(b); continue; }
    if (b.k === 'p') { if (lastA && !b.p.runs.some((r) => r.text.trim() || r.img)) continue; lastA = null; await drawPara(b.p); } else { lastA = null; await drawTable(b); }
  }
  if (lost.lost) notes.push('Some letters that a PDF cannot write here were shown as ?.');
  if (hasImgSkip) notes.push('Some pictures could not be placed.');
  if (deep(body, 'wps:txbx').length > txRendered || deep(body, 'w:pgNumType').length) notes.push('Text boxes were left out.');
  if (z['word/header1.xml'] || z['word/footer1.xml']) notes.push('Headers and footers were left out.');
  return { b64: await pdf.saveAsBase64(), pages: pdf.getPageCount(), notes };
}
