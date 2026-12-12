// The plain words of files that are not plain text: web pages, RTF and OpenDocument files (odt, ods, odp). No packages needed; used by Ask Documents.
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', copy: '©', bull: '•' };
const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => { if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; } return ENT[e.toLowerCase()] !== undefined ? ENT[e.toLowerCase()] : m; });
const tidy = (s: string) => s.replace(/[ \t ]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

/** A web page or XML file as words: scripts and styles are dropped, blocks become lines, table cells are kept apart. */
export function htmlToText(src: string): string {
  let s = src.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|head|svg)[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<\/?(b|i|u|em|strong|span|a|font|small|sup|sub|mark|code|abbr)(\s[^>]*)?>/gi, '');
  s = s.replace(/<(br|hr)\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr|h[1-6]|section|article|table|ul|ol|blockquote|pre|header|footer)>/gi, '\n').replace(/<\/(td|th)>/gi, ' | ').replace(/<li[^>]*>/gi, '• ');
  s = s.replace(/<[^>]+>/g, ' ');
  return tidy(decode(s)).replace(/ \|(?=\n|$)/g, '');
}

const CP1252: Record<number, string> = { 0x80: '€', 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—', 0x99: '™' };
const RTF_SKIP = /^(fonttbl|colortbl|stylesheet|info|pict|header|footer|footnote|object|themedata|colorschememapping|latentstyles|datastore|generator|listtable|listoverridetable|rsidtbl|xmlnstbl|fldinst|\*)/;
const RTF_WORD: Record<string, string> = { par: '\n', line: '\n', tab: '\t', emdash: '—', endash: '–', bullet: '•', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', page: '\n' };
/** An RTF file as words. */
export function rtfToText(src: string): string {
  let out = ''; const stack: boolean[] = []; let skip = false; let i = 0; const n = src.length; let uc = 1;
  while (i < n) {
    const c = src[i];
    if (c === '{') { stack.push(skip); i++; const m = /^\\\*|^\\([a-z]+)/i.exec(src.slice(i, i + 24)); if (m && RTF_SKIP.test(m[1] || '*')) skip = true; continue; }
    if (c === '}') { skip = stack.length ? (stack.pop() as boolean) : false; i++; continue; }
    if (c === '\\') {
      const d = src[i + 1];
      if (d === '\\' || d === '{' || d === '}') { if (!skip) out += d; i += 2; continue; }
      if (d === "'") { const h = parseInt(src.slice(i + 2, i + 4), 16); if (!skip && !isNaN(h)) out += CP1252[h] || String.fromCharCode(h); i += 4; continue; }
      if (d === '~') { if (!skip) out += ' '; i += 2; continue; }
      if (d === '-' || d === '_' || d === '|' || d === ':') { i += 2; continue; }
      const m = /^\\([a-z]+)(-?\d+)? ?/i.exec(src.slice(i, i + 40));
      if (!m) { i++; continue; }
      i += m[0].length; const w = m[1].toLowerCase();
      if (w === 'uc' && m[2]) uc = Math.max(0, parseInt(m[2], 10)); else if (w === 'u' && m[2]) { if (!skip) { const v = parseInt(m[2], 10); out += String.fromCharCode(v < 0 ? v + 65536 : v); } for (let k = 0; k < uc; k++) { if (src[i] === '\\' && src[i + 1] === "'") i += 4; else if (src[i] && src[i] !== '\\' && src[i] !== '{' && src[i] !== '}') i++; } }
      else if (!skip && RTF_WORD[w] !== undefined) out += RTF_WORD[w];
      continue;
    }
    if (!skip && c !== '\r' && c !== '\n') out += c; i++;
  }
  return tidy(out);
}

/** The content.xml of an OpenDocument file (odt, odp, ods) as words. */
export function odfToText(xml: string): string {
  const s = xml.replace(/<\/text:p>\s*<\/table:table-cell>/g, ' | ').replace(/<text:line-break\s*\/>/g, '\n').replace(/<text:tab\s*\/>/g, '\t').replace(/<text:s(?: text:c="(\d+)")?\s*\/>/g, (_m, k: string) => ' '.repeat(Math.min(20, Number(k || 1))))
    .replace(/<\/text:(p|h)>/g, '\n').replace(/<\/table:table-cell>/g, ' | ').replace(/<\/table:table-row>/g, '\n').replace(/<\/draw:page>/g, '\n\n').replace(/<[^>]+>/g, '');
  return tidy(decode(s)).replace(/ \|(?=\n|$)/g, '');
}
