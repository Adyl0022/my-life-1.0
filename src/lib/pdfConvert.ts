// PDF to Word, Excel and PowerPoint, made on the phone. Nothing is sent online.
// It reads the words of a text PDF with their place on the page, finds lines, paragraphs, headings and tables, and writes a new file.
// A PDF that is only a picture of a page (a scan) is read by the phone like a photo (ML Kit), so check the words in the new file.
import { zipSync, strToU8 } from 'fflate';
import { pdfTextItems, type PageItems, type TextItem } from './pdfWords';

export const MAX_PHONE_PDF_MB = 12;
type Cell = { x: number; text: string; w: number };
type Line = { y: number; x0: number; x1: number; size: number; bold: boolean; cells: Cell[]; text: string };
type Table = { rows: string[][]; y0: number; y1: number; x0: number };
type Block = { k: 'p'; text: string; size: number; bold: boolean; x0: number; center: boolean; head: 0 | 1 | 2 | 3; y: number } | { k: 'tbl'; t: Table };
export type PageOut = { w: number; h: number; blocks: Block[]; minX: number; lines: Line[] };

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const median = (a: number[]) => { if (!a.length) return 11; const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };

function linesOf(items: TextItem[]): Line[] {
  const its = items.filter((i) => i.text.trim()).sort((a, b) => b.y - a.y || a.x - b.x); const lines: Line[] = [];
  let grp: TextItem[] = []; let gy = 0; let gs = 0;
  const done = () => {
    if (!grp.length) return; grp.sort((a, b) => a.x - b.x); const cells: Cell[] = [];
    for (const it of grp) {
      const last = cells[cells.length - 1]; const gap = last ? it.x - (last.x + last.w) : 0; const sz = it.size || 11;
      if (last && gap < 1.15 * sz) { last.text += (gap > 0.18 * sz && !/\s$/.test(last.text) && !/^\s/.test(it.text) ? ' ' : '') + it.text; last.w = it.x + it.w - last.x; }
      else cells.push({ x: it.x, text: it.text, w: it.w });
    }
    for (const c of cells) c.text = c.text.replace(/\uf0b7|\uf0a7|\uf076|\uf0d8/g, '\u2022').replace(/[\ue000-\uf8ff]/g, '').replace(/\s+/g, ' ').trim();
    const text = cells.map((c) => c.text).join(' ');
    lines.push({ y: gy, x0: cells[0].x, x1: cells[cells.length - 1].x + cells[cells.length - 1].w, size: Math.max(...grp.map((g) => g.size)), bold: grp.every((g) => g.bold), cells, text });
    grp = [];
  };
  for (const it of its) { if (grp.length && Math.abs(it.y - gy) > Math.max(2, 0.45 * Math.min(gs, it.size || gs))) done(); if (!grp.length) { gy = it.y; gs = it.size; } grp.push(it); }
  done(); return lines;
}

function tablesOf(lines: Line[], pageH: number): { tables: Table[]; used: Set<number> } {
  const tables: Table[] = []; const used = new Set<number>(); let i = 0;
  while (i < lines.length) {
    if (lines[i].cells.length < 2) { i++; continue; }
    let j = i; while (j + 1 < lines.length && lines[j + 1].cells.length >= 2 && lines[j].y - lines[j + 1].y < Math.max(lines[j].size * 3, pageH * 0.06)) j++;
    if (j - i + 1 >= 2) {
      const rowsL = lines.slice(i, j + 1); const sz = median(rowsL.map((l) => l.size)); const tol = Math.max(6, 0.7 * sz);
      const xs = rowsL.flatMap((l) => l.cells.map((c) => c.x)).sort((a, b) => a - b); const cols: number[] = [];
      for (const x of xs) { if (!cols.length || x - cols[cols.length - 1] > tol) cols.push(x); }
      const rows: string[][] = rowsL.map((l) => { const r = new Array(cols.length).fill(''); for (const c of l.cells) { let k = 0; for (let q = 0; q < cols.length; q++) if (c.x >= cols[q] - tol) k = q; r[k] = r[k] ? r[k] + ' ' + c.text : c.text; } return r; });
      const filled = rows.filter((r) => r.filter(Boolean).length >= 2).length;
      if (cols.length >= 2 && cols.length <= 20 && filled >= Math.ceil(rows.length * 0.6)) { tables.push({ rows, y0: rowsL[0].y, y1: rowsL[rowsL.length - 1].y, x0: cols[0] }); for (let q = i; q <= j; q++) used.add(q); }
    }
    i = j + 1;
  }
  return { tables, used };
}

/** Reads a PDF into pages of paragraphs, headings and tables. */
export async function readLayout(b64: string, maxPages = 60): Promise<PageOut[]> { return layoutOf(await pdfTextItems(b64, maxPages)); }
export function layoutOf(pages: PageItems[]): PageOut[] {
  const sizes: number[] = [];
  for (const p of pages) for (const it of p.items) for (let k = 0; k < Math.min(it.text.length, 40); k++) sizes.push(Math.round(it.size * 2) / 2);
  const body = median(sizes) || 11; const out: PageOut[] = [];
  for (const p of pages) {
    const lines = linesOf(p.items); const { tables, used } = tablesOf(lines, p.h); const minX = lines.length ? Math.min(...lines.map((l) => l.x0)) : 56; const maxX = lines.length ? Math.max(...lines.map((l) => l.x1)) : p.w - 56;
    const blocks: Block[] = []; let para: { text: string; size: number; bold: boolean; x0: number; center: boolean; y: number; last: Line } | null = null; let ti = 0;
    const flush = () => { if (para) { const r = para.size / body; blocks.push({ k: 'p', text: para.text, size: para.size, bold: para.bold, x0: para.x0, center: para.center, head: r >= 1.75 ? 1 : r >= 1.35 ? 2 : r >= 1.15 || (para.bold && para.text.length < 90 && r >= 1) ? 3 : 0, y: para.y }); para = null; } };
    lines.forEach((l, idx) => {
      if (used.has(idx)) { flush(); const t = tables[ti]; if (t && Math.abs(l.y - t.y0) < 0.5) { blocks.push({ k: 'tbl', t }); ti++; } return; }
      const bullet = /^([••·▪■◦●○\-–*]|\d{1,3}[.)]|\(?[a-zA-Z][.)])\s/.test(l.text);
      const center = Math.abs((l.x0 + l.x1) / 2 - p.w / 2) < 14 && l.x0 > minX + 30;
      if (para) {
        const gap = para.last.y - l.y; const sameSize = Math.abs(l.size - para.size) <= para.size * 0.12; const shortPrev = para.last.x1 < minX + (maxX - minX) * 0.72;
        if (!bullet && sameSize && !center && !para.center && gap < para.size * 1.75 && !shortPrev && Math.abs(l.x0 - para.last.x0) < 40 && l.bold === para.bold) { para.text += (/-$/.test(para.text) && /^[a-z]/.test(l.text) ? '' : ' ') + l.text; para.last = l; return; }
        flush();
      }
      para = { text: l.text, size: l.size, bold: l.bold, x0: l.x0, center, y: l.y, last: l };
    });
    flush(); out.push({ w: p.w, h: p.h, blocks, minX, lines });
  }
  return out;
}
export const hasWords = (pages: PageOut[]) => pages.some((p) => p.blocks.some((b) => (b.k === 'p' ? b.text.replace(/\s/g, '').length > 3 : true)));

const u8b64 = (u: Uint8Array) => { let s = ''; const c = 0x8000; for (let i = 0; i < u.length; i += c) s += String.fromCharCode.apply(null, Array.from(u.subarray(i, i + c))); return btoa(s); };

/** A Word file (.docx) made from the pages. */
export function toDocx(pages: PageOut[]): string {
  const p0 = pages[0] || { w: 595, h: 842, minX: 56 }; const W = Math.round(p0.w * 20), H = Math.round(p0.h * 20); const mar = Math.round(Math.max(36, Math.min(100, p0.minX)) * 20);
  const cw = W - 2 * mar; let body = '';
  const run = (t: string, sz: number, b: boolean) => '<w:r><w:rPr>' + (b ? '<w:b/>' : '') + '<w:sz w:val="' + Math.max(8, Math.min(144, Math.round(sz * 2))) + '"/></w:rPr><w:t xml:space="preserve">' + esc(t) + '</w:t></w:r>';
  pages.forEach((pg, pi) => {
    let first = true;
    for (const b of pg.blocks) {
      if (b.k === 'p') {
        const ind = Math.max(0, Math.round((b.x0 - p0.minX) * 20)); const pb = first && pi > 0 ? '<w:pageBreakBefore/>' : '';
        const heading = b.head ? '<w:keepNext/>' : ''; const jc = b.center ? '<w:jc w:val="center"/>' : '';
        body += '<w:p><w:pPr>' + heading + pb + '<w:spacing w:before="' + (b.head ? 160 : 0) + '" w:after="' + (b.head ? 100 : 120) + '"/>' + (ind > 240 && !b.center ? '<w:ind w:left="' + Math.min(ind, cw / 2) + '"/>' : '') + jc + '</w:pPr>' + run(b.text, b.size, b.bold || b.head > 0 && b.head < 3) + '</w:p>';
      } else {
        const cols = b.t.rows[0].length; const wcol = Math.floor(cw / cols);
        if (first && pi > 0) body += '<w:p><w:pPr><w:pageBreakBefore/></w:pPr></w:p>';
        body += '<w:tbl><w:tblPr><w:tblW w:w="' + cw + '" w:type="dxa"/><w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="999999"/>').join('') + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + new Array(cols).fill('<w:gridCol w:w="' + wcol + '"/>').join('') + '</w:tblGrid>' +
          b.t.rows.map((r) => '<w:tr>' + r.map((c) => '<w:tc><w:tcPr><w:tcW w:w="' + wcol + '" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:after="0"/></w:pPr>' + (c ? run(c, 10, false) : '') + '</w:p></w:tc>').join('') + '</w:tr>').join('') + '</w:tbl><w:p><w:pPr><w:spacing w:after="120"/></w:pPr></w:p>';
      }
      first = false;
    }
  });
  if (!body) body = '<w:p/>';
  const doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '<w:sectPr><w:pgSz w:w="' + W + '" w:h="' + H + '"/><w:pgMar w:top="' + mar + '" w:right="' + mar + '" w:bottom="' + mar + '" w:left="' + mar + '" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>';
  const z = zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/_rels/document.xml.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'),
    'word/document.xml': strToU8(doc), 'word/styles.xml': strToU8(styles),
  });
  return u8b64(z);
}

const numLike = /^-?\d{1,3}(,\d{3})+(\.\d+)?$|^-?\d+(\.\d+)?$/;
/** An Excel file (.xlsx): one sheet for each page. Tables go into cells; other lines go into column A. */
export async function toXlsx(pages: PageOut[]): Promise<string> {
  const X: any = await import('xlsx'); const wb = X.utils.book_new(); let n = 0;
  pages.forEach((pg, pi) => {
    const rows: (string | number)[][] = []; const blocks = pg.blocks;
    for (const b of blocks) {
      if (b.k === 'p') rows.push([b.text]);
      else for (const r of b.t.rows) rows.push(r.map((c) => (numLike.test(c.trim()) ? Number(c.replace(/,/g, '')) : c)));
    }
    if (!rows.length) return; const ws = X.utils.aoa_to_sheet(rows); const w = Math.max(...rows.map((r) => r.length));
    ws['!cols'] = Array.from({ length: w }, (_v, c) => ({ wch: Math.min(60, Math.max(8, ...rows.slice(0, 60).map((r) => String(r[c] ?? '').length + 2))) }));
    X.utils.book_append_sheet(wb, ws, 'Page ' + (pi + 1)); n++;
  });
  if (!n) X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['']]), 'Page 1');
  return X.write(wb, { type: 'base64', bookType: 'xlsx' });
}

const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const HDR = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
/** A PowerPoint file (.pptx): each page is one slide. The biggest words become the title and the rest become points. */
export function toPptx(pages: PageOut[]): string {
  const slides = pages.map((pg) => {
    const ps = pg.blocks.filter((b): b is Extract<Block, { k: 'p' }> => b.k === 'p'); const tbls = pg.blocks.filter((b): b is Extract<Block, { k: 'tbl' }> => b.k === 'tbl');
    let title = ''; let ti = -1; const big = ps.reduce((m, b, i) => (b.size > (ps[m] ? ps[m].size : 0) ? i : m), 0);
    if (ps.length && (ps[big].head > 0 || ps[big].text.length < 90)) { title = ps[big].text; ti = big; } else if (ps.length) { title = ps[0].text.slice(0, 80); ti = ps[0].text.length < 90 ? 0 : -1; }
    const pts: string[] = ps.filter((_b, i) => i !== ti).map((b) => b.text); for (const t of tbls) for (const r of t.t.rows) pts.push(r.filter(Boolean).join('  |  '));
    return { title, pts };
  }).filter((s) => s.title || s.pts.length);
  if (!slides.length) slides.push({ title: '', pts: [''] });
  const sp = (id: number, name: string, x: number, y: number, w: number, h: number, paras: string) => '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + name + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr wrap="square"><a:normAutofit/></a:bodyPr><a:lstStyle/>' + paras + '</p:txBody></p:sp>';
  const slideXml = (s: { title: string; pts: string[] }) => {
    const chars = s.pts.reduce((a, b) => a + b.length, 0); const fsz = chars < 450 ? 2000 : chars < 900 ? 1600 : chars < 1600 ? 1300 : 1000;
    const tp = '<a:p><a:r><a:rPr lang="en-US" sz="3200" b="1"><a:solidFill><a:srgbClr val="1F2A44"/></a:solidFill></a:rPr><a:t>' + esc(s.title) + '</a:t></a:r></a:p>';
    const bp = s.pts.map((t) => '<a:p><a:pPr marL="285750" indent="-285750"><a:buChar char="&#8226;"/></a:pPr><a:r><a:rPr lang="en-US" sz="' + fsz + '"><a:solidFill><a:srgbClr val="222222"/></a:solidFill></a:rPr><a:t>' + esc(t) + '</a:t></a:r></a:p>').join('');
    return HDR + '<p:sld ' + NS + '><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>' + (s.title ? sp(2, 'Title', 457200, 274320, 11277600, 914400, tp) : '') + sp(3, 'Content', 457200, s.title ? 1280160 : 457200, 11277600, s.title ? 5303520 : 6126480, bp || '<a:p/>') + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
  };
  const files: Record<string, Uint8Array> = {};
  const ct = HDR + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' + slides.map((_s, i) => '<Override PartName="/ppt/slides/slide' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>').join('') + '</Types>';
  files['[Content_Types].xml'] = strToU8(ct);
  files['_rels/.rels'] = strToU8(HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>');
  files['ppt/presentation.xml'] = strToU8(HDR + '<p:presentation ' + NS + '><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>' + slides.map((_s, i) => '<p:sldId id="' + (256 + i) + '" r:id="rId' + (i + 2) + '"/>').join('') + '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>');
  files['ppt/_rels/presentation.xml.rels'] = strToU8(HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>' + slides.map((_s, i) => '<Relationship Id="rId' + (i + 2) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + (i + 1) + '.xml"/>').join('') + '</Relationships>');
  files['ppt/slideMasters/slideMaster1.xml'] = strToU8(HDR + '<p:sldMaster ' + NS + '><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>');
  files['ppt/slideMasters/_rels/slideMaster1.xml.rels'] = strToU8(HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>');
  files['ppt/slideLayouts/slideLayout1.xml'] = strToU8(HDR + '<p:sldLayout ' + NS + ' type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>');
  files['ppt/slideLayouts/_rels/slideLayout1.xml.rels'] = strToU8(HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>');
  const clr = (n: string, v: string) => '<a:' + n + '><a:srgbClr val="' + v + '"/></a:' + n + '>';
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'; const ln = '<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>';
  files['ppt/theme/theme1.xml'] = strToU8(HDR + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="My Life 1.0"><a:themeElements><a:clrScheme name="ML"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>' + clr('dk2', '1F2A44') + clr('lt2', 'EEF1F8') + clr('accent1', '4F7BFF') + clr('accent2', '8B5CF6') + clr('accent3', '14B8A6') + clr('accent4', 'F59E0B') + clr('accent5', 'EF4444') + clr('accent6', '22C55E') + clr('hlink', '2563EB') + clr('folHlink', '7C3AED') + '</a:clrScheme><a:fontScheme name="ML"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="ML"><a:fillStyleLst>' + fill + fill + fill + '</a:fillStyleLst><a:lnStyleLst>' + ln + ln + ln + '</a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst>' + fill + fill + fill + '</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>');
  slides.forEach((s, i) => { files['ppt/slides/slide' + (i + 1) + '.xml'] = strToU8(slideXml(s)); files['ppt/slides/_rels/slide' + (i + 1) + '.xml.rels'] = strToU8(HDR + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/></Relationships>'); });
  return u8b64(zipSync(files));
}

export type PhoneTo = 'docx' | 'xlsx' | 'pptx';
/** Makes a Word, Excel or PowerPoint file from a text PDF, on this phone. Gives the file as base64. */
export async function convertOnPhone(b64: string, to: PhoneTo, onProgress?: (done: number, total: number) => void): Promise<{ b64: string; pages: number; mime: string; ext: string; scanned?: number }> {
  let raw: PageItems[] = await pdfTextItems(b64, 60); let scanned = 0;
  // A scan keeps one picture for each page and, at most, a few stamped words. A page with almost no words of its own is read by the phone like a photo.
  const few = raw.map((p, i) => ({ i, n: p.items.reduce((a, t) => a + t.text.replace(/\s/g, '').length, 0) })).filter((x) => x.n < 40).map((x) => x.i);
  if (few.length && few.length >= raw.length * 0.5) {
    try { const { scanItems } = await import('./pdfOcr'); const got = await scanItems(b64, few, onProgress); raw = raw.map((p, i) => { const g = got[i]; if (few.includes(i) && g && g.items.length >= 3) { scanned++; return g as PageItems; } return p; }); }
    catch (e: any) { if (e && e.message === 'pages') throw e; }
  }
  const pages = layoutOf(raw); if (!hasWords(pages)) throw new Error('nowords');
  if (to === 'docx') return { b64: toDocx(pages), pages: pages.length, scanned, mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ext: '.docx' };
  if (to === 'xlsx') return { b64: await toXlsx(pages), pages: pages.length, mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ext: '.xlsx' };
  return { b64: toPptx(pages), pages: pages.length, mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', ext: '.pptx' };
}
