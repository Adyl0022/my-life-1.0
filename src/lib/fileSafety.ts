// Reads any file on the phone: what is inside it (pictures, Office files, ZIPs, text), what it gives away about you, and whether it shows
// warning signs of malware. Nothing here uses the network. Pure code on bytes, so it is easy to test.
//
// What "warning signs" means, honestly: this finds the standard antivirus test file (EICAR), programs hiding inside documents and pictures,
// macros, scripts that start by themselves, files whose name lies about what they are, and dangerous ZIPs. It is NOT a full antivirus:
// it has no list of every known virus, so a file with no warnings can still be harmful.
import { unzipSync, zipSync, unzlibSync } from 'fflate';

export type Level = 'danger' | 'caution' | 'note';
export type Finding = { level: Level; kind: 'risk' | 'privacy'; title: string; why: string };
export type Row = [string, string];
export type Group = { title: string; rows: Row[] };
export type Verdict = 'danger' | 'caution' | 'clear';
export type FileType = 'pdf' | 'jpeg' | 'png' | 'gif' | 'webp' | 'heic' | 'zip' | 'ole' | 'exe' | 'elf' | 'macho' | 'rar' | '7z' | 'gzip' | 'text' | 'unknown';
export type Scan = {
  type: FileType; label: string; ext: string; size: number;
  groups: Group[]; findings: Finding[];
  open: Verdict;                    // is it safe to open?
  share: 'ready' | 'clean' | 'stop';  // is it safe to hand to someone else?
  canClean: boolean;                // a copy without the personal details can be made
  cleanWhat: string;
};

export const MAX_MB = 25;
const NO = 'Not in this file';
const dec = (u: Uint8Array, a = 0, b = u.length) => { const parts: string[] = []; for (let i = a; i < b; i += 8192) parts.push(String.fromCharCode.apply(null, u.subarray(i, Math.min(b, i + 8192)) as any)); return parts.join(''); };       // latin1, one byte per letter
const utf8 = (u: Uint8Array) => { try { return new TextDecoder('utf-8', { fatal: false }).decode(u); } catch (e) { return dec(u); } };
export const extOf = (n: string) => { const m = /\.([A-Za-z0-9]{1,8})$/.exec(n || ''); return m ? m[1].toLowerCase() : ''; };
const mb = (v: number) => (v >= 1048576 ? (v / 1048576).toFixed(1) + ' MB' : v >= 1024 ? Math.max(1, Math.round(v / 1024)) + ' KB' : v + ' bytes');
const at = (u: Uint8Array, s: string, off = 0) => { for (let i = 0; i < s.length; i++) if (u[off + i] !== s.charCodeAt(i)) return false; return true; };
const find = (hay: string, needle: string, from = 0) => hay.indexOf(needle, from);
const has = (hay: string, re: RegExp) => re.test(hay);

// ---- What kind of file is it, judged by its first bytes and not by its name ----
export function sniff(u: Uint8Array): FileType {
  if (u.length < 4) return 'unknown';
  if (at(u, '%PDF')) return 'pdf';
  if (u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff) return 'jpeg';
  if (u[0] === 0x89 && at(u, 'PNG', 1)) return 'png';
  if (at(u, 'GIF8')) return 'gif';
  if (at(u, 'RIFF') && at(u, 'WEBP', 8)) return 'webp';
  if (at(u, 'ftyp', 4)) { const b = dec(u, 8, 12); if (/^(heic|heix|hevc|mif1|msf1|avif)/.test(b)) return 'heic'; }
  if (at(u, 'PK') && (u[2] === 3 || u[2] === 5)) return 'zip';
  if (u[0] === 0xd0 && u[1] === 0xcf && u[2] === 0x11 && u[3] === 0xe0) return 'ole';
  if (u[0] === 0x4d && u[1] === 0x5a) return 'exe';
  if (u[0] === 0x7f && at(u, 'ELF', 1)) return 'elf';
  if ((u[0] === 0xcf || u[0] === 0xce) && u[1] === 0xfa && u[2] === 0xed && u[3] === 0xfe) return 'macho';
  if (at(u, 'Rar!')) return 'rar';
  if (at(u, '7z')) return '7z';
  if (u[0] === 0x1f && u[1] === 0x8b) return 'gzip';
  // text: no control bytes in the first 4 KB
  const n = Math.min(u.length, 4096); let bad = 0; for (let i = 0; i < n; i++) { const c = u[i]; if (c < 9 || (c > 13 && c < 32)) bad++; }
  return bad === 0 ? 'text' : 'unknown';
}
const LABEL: Record<FileType, string> = { pdf: 'PDF document', jpeg: 'JPEG picture', png: 'PNG picture', gif: 'GIF picture', webp: 'WebP picture', heic: 'HEIC picture', zip: 'ZIP archive', ole: 'Old Office file', exe: 'Windows program', elf: 'Program', macho: 'Program', rar: 'RAR archive', '7z': '7-Zip archive', gzip: 'Compressed file', text: 'Text file', unknown: 'File' };
const OFFICE = ['docx', 'docm', 'dotx', 'dotm', 'xlsx', 'xlsm', 'xltx', 'xltm', 'pptx', 'pptm', 'potx', 'ppsx', 'ppsm', 'odt', 'ods', 'odp'];
const MACRO_EXT = ['docm', 'dotm', 'xlsm', 'xltm', 'pptm', 'ppsm', 'xlam'];
const PROGRAM_EXT = ['exe', 'scr', 'com', 'bat', 'cmd', 'msi', 'dll', 'vbs', 'vbe', 'js', 'jse', 'wsf', 'wsh', 'ps1', 'psm1', 'hta', 'reg', 'jar', 'lnk', 'cpl', 'pif', 'sh', 'apk', 'xapk', 'appx', 'msix'];
const SAFE_EXT_FOR: Record<string, FileType[]> = { pdf: ['pdf'], jpg: ['jpeg'], jpeg: ['jpeg'], png: ['png'], gif: ['gif'], webp: ['webp'], heic: ['heic'], heif: ['heic'], zip: ['zip'], doc: ['ole'], xls: ['ole'], ppt: ['ole'], rar: ['rar'], '7z': ['7z'], gz: ['gzip'], txt: ['text'], csv: ['text'], json: ['text'], xml: ['text'], md: ['text'], log: ['text'], html: ['text'], htm: ['text'], svg: ['text'], docx: ['zip'], xlsx: ['zip'], pptx: ['zip'], docm: ['zip'], xlsm: ['zip'], pptm: ['zip'], odt: ['zip'], ods: ['zip'], odp: ['zip'] };

// ---- Pictures ----
const TYPES = [0, 1, 1, 3, 4, 5, 1, 1, 2, 4, 8, 8, 4, 8];       // bytes of each TIFF type: BYTE, ASCII, SHORT, LONG, RATIONAL, SBYTE, UNDEFINED, SSHORT, SLONG, SRATIONAL, FLOAT, DOUBLE
type Tags = Record<number, string | number | number[]>;
function readIfd(u: Uint8Array, base: number, off: number, le: boolean, want: (t: number) => boolean, out: Tags): number[] {
  const g16 = (o: number) => (le ? u[o] | (u[o + 1] << 8) : (u[o] << 8) | u[o + 1]);
  const g32 = (o: number) => (le ? (u[o] | (u[o + 1] << 8) | (u[o + 2] << 16) | (u[o + 3] << 24)) >>> 0 : ((u[o] << 24) | (u[o + 1] << 16) | (u[o + 2] << 8) | u[o + 3]) >>> 0);
  const ptrs: number[] = [];
  try {
    const n = g16(base + off); if (n > 200) return ptrs;
    for (let i = 0; i < n; i++) {
      const e = base + off + 2 + i * 12; const tag = g16(e); const typ = g16(e + 2); const cnt = g32(e + 4);
      if (!want(tag) || !TYPES[typ] || cnt > 5000) continue;
      const sz = TYPES[typ] * cnt; const vo = sz <= 4 ? e + 8 : base + g32(e + 8);
      if (vo + sz > u.length) continue;
      if (tag === 0x8769 || tag === 0x8825) { ptrs.push(tag, g32(e + 8)); continue; }
      if (typ === 2) out[tag] = dec(u, vo, vo + Math.max(0, cnt - 1)).replace(/\0.*$/, '').trim();
      else if (typ === 3) out[tag] = g16(vo);
      else if (typ === 4) out[tag] = g32(vo);
      else if (typ === 5) { const a: number[] = []; for (let k = 0; k < cnt; k++) { const d = g32(vo + k * 8 + 4); a.push(d ? g32(vo + k * 8) / d : 0); } out[tag] = a; }
    }
  } catch (e) { /* a damaged tag list: keep what was read */ }
  return ptrs;
}
export type Exif = { make?: string; model?: string; software?: string; taken?: string; artist?: string; copyright?: string; gps?: { lat: number; lon: number }; w?: number; h?: number };
export function readExif(u: Uint8Array): Exif {
  const r: Exif = {};
  try {
    let p = 2;
    while (p + 4 < u.length) {
      if (u[p] !== 0xff) break; const m = u[p + 1]; const len = (u[p + 2] << 8) | u[p + 3];
      if (m === 0xda || m === 0xd9) break;
      if ((m >= 0xc0 && m <= 0xc3) || (m >= 0xc5 && m <= 0xc7) || (m >= 0xc9 && m <= 0xcb)) { r.h = (u[p + 5] << 8) | u[p + 6]; r.w = (u[p + 7] << 8) | u[p + 8]; }
      if (m === 0xe1 && at(u, 'Exif\0\0', p + 4)) {
        const base = p + 10; const le = u[base] === 0x49; const g32 = (o: number) => (le ? (u[o] | (u[o + 1] << 8) | (u[o + 2] << 16) | (u[o + 3] << 24)) >>> 0 : ((u[o] << 24) | (u[o + 1] << 16) | (u[o + 2] << 8) | u[o + 3]) >>> 0);
        const t: Tags = {}; const ptrs = readIfd(u, base, g32(base + 4), le, (x) => [0x10f, 0x110, 0x131, 0x132, 0x13b, 0x8298, 0x8769, 0x8825].indexOf(x) >= 0, t);
        const ex: Tags = {}; const gp: Tags = {};
        for (let i = 0; i < ptrs.length; i += 2) {
          if (ptrs[i] === 0x8769) readIfd(u, base, ptrs[i + 1], le, (x) => x === 0x9003 || x === 0xa002 || x === 0xa003, ex);
          if (ptrs[i] === 0x8825) readIfd(u, base, ptrs[i + 1], le, (x) => x >= 1 && x <= 4, gp);
        }
        r.make = t[0x10f] as string; r.model = t[0x110] as string; r.software = t[0x131] as string; r.artist = t[0x13b] as string; r.copyright = t[0x8298] as string;
        r.taken = (ex[0x9003] as string) || (t[0x132] as string);
        if (!r.w && ex[0xa002]) r.w = ex[0xa002] as number; if (!r.h && ex[0xa003]) r.h = ex[0xa003] as number;
        const la = gp[2] as number[]; const lo = gp[4] as number[];
        if (la && lo && la.length === 3 && lo.length === 3) {
          let lat = la[0] + la[1] / 60 + la[2] / 3600; let lon = lo[0] + lo[1] / 60 + lo[2] / 3600;
          if (gp[1] === 'S') lat = -lat; if (gp[3] === 'W') lon = -lon;
          if (isFinite(lat) && isFinite(lon) && (lat !== 0 || lon !== 0)) r.gps = { lat, lon };
        }
      }
      p += 2 + len;
    }
  } catch (e) { /* damaged picture: keep what was read */ }
  return r;
}
function pngInfo(u: Uint8Array) {
  const o: { w: number; h: number; texts: string[]; trailing: number; hasExif: boolean } = { w: 0, h: 0, texts: [], trailing: 0, hasExif: false };
  let p = 8;
  while (p + 8 <= u.length) {
    const len = ((u[p] << 24) | (u[p + 1] << 16) | (u[p + 2] << 8) | u[p + 3]) >>> 0; const t = dec(u, p + 4, p + 8);
    if (t === 'IHDR') { o.w = ((u[p + 8] << 24) | (u[p + 9] << 16) | (u[p + 10] << 8) | u[p + 11]) >>> 0; o.h = ((u[p + 12] << 24) | (u[p + 13] << 16) | (u[p + 14] << 8) | u[p + 15]) >>> 0; }
    if (t === 'tEXt' || t === 'iTXt' || t === 'zTXt') o.texts.push(dec(u, p + 8, p + 8 + Math.min(len, 40)).split('\0')[0]);
    if (t === 'eXIf') o.hasExif = true;
    if (t === 'IEND') { o.trailing = Math.max(0, u.length - (p + 12 + len)); break; }
    p += 12 + len;
  }
  return o;
}
function jpegTrailing(u: Uint8Array) { // bytes after the last end-of-picture mark
  for (let i = u.length - 2; i > 2 && i > u.length - 4000000; i--) if (u[i] === 0xff && u[i + 1] === 0xd9) return u.length - (i + 2);
  return 0;
}
/** A copy of a picture without camera, date, place and text details. The picture itself is not touched or recompressed. */
export function cleanImage(u: Uint8Array, t: FileType): Uint8Array | null {
  if (t === 'jpeg') {
    const out: Uint8Array[] = [u.subarray(0, 2)]; let p = 2;
    while (p + 4 <= u.length) {
      if (u[p] !== 0xff) break; const m = u[p + 1]; const len = (u[p + 2] << 8) | u[p + 3];
      if (m === 0xda) { out.push(u.subarray(p)); p = u.length; break; }
      const drop = m === 0xe1 || m === 0xed || m === 0xfe || (m >= 0xe3 && m <= 0xef);   // EXIF/XMP, Photoshop, comments, other app data. Colour profile (APP2) is kept.
      if (!drop) out.push(u.subarray(p, p + 2 + len));
      p += 2 + len;
    }
    return cat(out);
  }
  if (t === 'png') {
    const out: Uint8Array[] = [u.subarray(0, 8)]; let p = 8;
    while (p + 8 <= u.length) {
      const len = ((u[p] << 24) | (u[p + 1] << 16) | (u[p + 2] << 8) | u[p + 3]) >>> 0; const ty = dec(u, p + 4, p + 8);
      if (!['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(ty)) out.push(u.subarray(p, p + 12 + len));
      p += 12 + len; if (ty === 'IEND') break;
    }
    return cat(out);
  }
  return null;
}
const cat = (parts: Uint8Array[]) => { let n = 0; parts.forEach((x) => { n += x.length; }); const o = new Uint8Array(n); let k = 0; parts.forEach((x) => { o.set(x, k); k += x.length; }); return o; };

// ---- Office files (they are ZIPs of XML) ----
const tag = (x: string, name: string) => { const m = new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>').exec(x); return m ? m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").trim() : ''; };
const count = (x: string, re: RegExp) => { const m = x.match(re); return m ? m.length : 0; };
type Entry = { name: string; size: number; orig: number };
function zipEntries(u: Uint8Array): Entry[] {
  const e: Entry[] = [];
  unzipSync(u, { filter: (f: any) => { e.push({ name: f.name, size: f.size, orig: f.originalSize }); return false; } });
  return e;
}
const readEntries = (u: Uint8Array, want: (n: string, size: number) => boolean): Record<string, Uint8Array> => unzipSync(u, { filter: (f: any) => want(f.name, f.originalSize) });
export function cleanOffice(u: Uint8Array): Uint8Array | null {
  try {
    const all = unzipSync(u); const out: Record<string, Uint8Array> = {};
    Object.keys(all).forEach((n) => {
      let d = all[n];
      if (n === 'docProps/core.xml') { let x = utf8(d); x = x.replace(/(<dc:creator[^>]*>)[\s\S]*?(<\/dc:creator>)/, '$1$2').replace(/(<cp:lastModifiedBy[^>]*>)[\s\S]*?(<\/cp:lastModifiedBy>)/, '$1$2').replace(/(<cp:lastPrinted[^>]*>)[\s\S]*?(<\/cp:lastPrinted>)/, '$1$2'); d = new TextEncoder().encode(x); }
      if (n === 'docProps/app.xml') { let x = utf8(d); x = x.replace(/(<Company[^>]*>)[\s\S]*?(<\/Company>)/, '$1$2').replace(/(<Manager[^>]*>)[\s\S]*?(<\/Manager>)/, '$1$2'); d = new TextEncoder().encode(x); }
      out[n] = d;
    });
    return zipSync(out, { level: 6 });
  } catch (e) { return null; }
}

// ---- The warning signs ----
const EICAR = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
const AUTO = /(AutoOpen|Auto_Open|AutoExec|AutoClose|Document_Open|Workbook_Open|Document_Close)/;
const NASTY = /(CreateObject|WScript\.Shell|Shell\s*\(|powershell|cmd\.exe|URLDownloadToFile|XMLHTTP|ADODB\.Stream|Environ\s*\()/i;
const add = (f: Finding[], level: Level, kind: 'risk' | 'privacy', title: string, why: string) => { f.push({ level, kind, title, why }); };

function pdfFlags(u: Uint8Array, f: Finding[], rows: Row[]) {
  let raw = dec(u);
  // Objects can be packed in compressed streams: open those that may hold the hidden names and scripts.
  let extra = ''; let opened = 0;
  const re = /<<([^>]{0,400}?)>>\s*stream\r?\n/g; let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) && opened < 400) {
    const d = m[1]; if (!/FlateDecode/.test(d) || !/(ObjStm|\/JS|JavaScript)/.test(d)) continue;
    const s0 = m.index + m[0].length; const e0 = raw.indexOf('endstream', s0); if (e0 < 0 || e0 - s0 > 6000000) continue;
    try { extra += ' ' + dec(unzlibSync(u.subarray(s0, e0)).subarray(0, 4000000)); opened++; } catch (e) { /* not a plain stream */ }
  }
  // Compressed picture and font data is random bytes: leave it out when looking for names, or chance alone would flag big files.
  const skel: string[] = []; { let p = 0; for (;;) { const a = raw.indexOf('stream', p); if (a < 0) { skel.push(raw.slice(p)); break; } skel.push(raw.slice(p, a + 6)); const b = raw.indexOf('endstream', a + 6); if (b < 0) { skel.push(raw.slice(a + 6)); break; } p = b; } }
  const all = skel.join('') + ' ' + extra;
  const norm = all.replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));     // /J#61vaScript is /JavaScript
  if (norm !== all && /\/(JavaScript|JS|Launch|OpenAction)/.test(norm) && !/\/(JavaScript|JS|Launch|OpenAction)/.test(all)) add(f, 'danger', 'risk', 'Hidden tricks in the file', 'Some names in this PDF are written in disguise to hide what the file does. Honest files do not do this.');
  if (/\/Launch\b/.test(norm)) add(f, 'danger', 'risk', 'Can start another program', 'This PDF asks the viewer to launch a program or file when something is clicked. Do not open it unless you fully trust the sender.');
  if (/\/(JavaScript|JS)\b/.test(norm)) {
    add(f, 'caution', 'risk', 'Contains JavaScript', 'A PDF can carry small programs. Normal documents rarely need them; forms sometimes do.');
    if (/(eval\s*\(|unescape\s*\(|String\.fromCharCode|app\.launchURL|this\.exportDataObject|util\.printf)/.test(norm)) add(f, 'danger', 'risk', 'The script looks like it hides its work', 'It uses tricks that malicious PDFs use to hide what they do (such as eval or unescape).');
  }
  if (/\/(OpenAction|AA)\b/.test(norm) && /\/(JavaScript|JS|Launch|URI|GoToR|SubmitForm)/.test(norm)) add(f, 'caution', 'risk', 'Does something when opened', 'This PDF has an action that runs as soon as it is opened.');
  if (/\/EmbeddedFile\b/.test(norm)) add(f, 'caution', 'risk', 'Has another file hidden inside', 'A file is attached inside this PDF. Look at what it is before you open it.');
  if (/\/(RichMedia|Flash|SWF|3D)\b/.test(norm)) add(f, 'caution', 'risk', 'Has video, Flash or 3D content', 'Old PDF viewers had security problems with this kind of content.');
  if (/\/(SubmitForm|ImportData|GoToR)\b/.test(norm)) add(f, 'note', 'risk', 'Can send form data or open other files', 'A form in this PDF can send what you type to an address.');
  const uris = count(norm, /\/URI\s*\(/g);
  if (/\/Encrypt\b/.test(all)) add(f, 'note', 'risk', 'The file is locked', 'Its insides cannot be read, so some warning signs may be missed.');
  // privacy: the usual details
  const meta = (k: string) => { const r2 = new RegExp('/' + k + '\\s*\\(([^)]{1,120})\\)').exec(all); return r2 ? r2[1] : ''; };
  const author = meta('Author'), creator = meta('Creator'), producer = meta('Producer');
  if (author.trim()) add(f, 'caution', 'privacy', 'Author name is stored in the file', 'The author field says "' + author.replace(/[^\x20-\x7e]/g, '').slice(0, 40) + '". Anyone you share it with can read this.');
  rows.push(['Author', author.trim() ? author.replace(/[^\x20-\x7e]/g, '').slice(0, 60) : NO], ['Made with', (creator || producer) ? (creator || producer).replace(/[^\x20-\x7e]/g, '').slice(0, 60) : NO], ['Web links', uris ? String(uris) : 'None found'], ['JavaScript', /\/(JavaScript|JS)\b/.test(norm) ? 'Yes' : 'None found'], ['Files hidden inside', /\/EmbeddedFile\b/.test(norm) ? 'Yes' : 'None found']);
}

function zipFlags(name: string, u: Uint8Array, f: Finding[], rows: Row[], groups: Group[], isOffice: boolean) {
  let ents: Entry[] = [];
  try { ents = zipEntries(u); } catch (e) { add(f, 'caution', 'risk', 'The archive looks damaged', 'It could not be read properly. Damaged archives can be a sign of a file made to confuse scanners.'); return; }
  const total = ents.reduce((a, e) => a + e.orig, 0);
  const files = ents.filter((e) => !/\/$/.test(e.name));
  rows.push(['Files inside', String(files.length)], ['Size when opened', mb(total)]);
  if (u.length > 0 && total / Math.max(1, u.length) > 200 && total > 300 * 1048576) add(f, 'caution', 'risk', 'Could be a "zip bomb"', 'It is tiny but opens into ' + mb(total) + '. Opening it can fill up the phone.');
  if (ents.some((e) => /(^|\/)\.\.(\/|$)/.test(e.name) || /^\//.test(e.name))) add(f, 'danger', 'risk', 'Tries to write outside its own folder', 'Some file names inside point outside the folder they should open into. That is a known way to damage other files.');
  const prog = files.filter((e) => PROGRAM_EXT.includes(extOf(e.name)));
  if (prog.length) add(f, isOffice ? 'danger' : 'caution', 'risk', prog.length + (prog.length === 1 ? ' program or script inside' : ' programs or scripts inside'), (isOffice ? 'A normal Office file never holds programs. ' : 'Archives often hide programs. ') + 'Names: ' + prog.slice(0, 4).map((e) => e.name.split('/').pop()).join(', ') + (prog.length > 4 ? ' and more.' : '.'));
  const nested = files.filter((e) => /\.(zip|rar|7z|gz)$/i.test(e.name)).length; if (nested > 3 && !isOffice) add(f, 'note', 'risk', 'Many archives inside archives', nested + ' more archives are packed inside this one.');
  if (!isOffice) {
    const top = files.slice(0, 12).map((e) => [e.name.length > 38 ? '…' + e.name.slice(-36) : e.name, mb(e.orig)] as Row);
    groups.push({ title: 'INSIDE THE ARCHIVE', rows: top.concat(files.length > 12 ? [['And more', String(files.length - 12) + ' more']] : []) });
    // look inside small files for the antivirus test string
    try { const small = readEntries(u, (n, s) => s > 0 && s < 600000 && !/\/$/.test(n)); for (const k of Object.keys(small)) if (find(dec(small[k]), EICAR) >= 0) { add(f, 'danger', 'risk', 'Antivirus test file inside', k.split('/').pop() + ' is the standard EICAR test file that every antivirus flags.'); break; } } catch (e) { /* skip */ }
  }
}

function officeFlags(name: string, ext: string, u: Uint8Array, f: Finding[], groups: Group[], rows: Row[]) {
  let ents: Entry[] = []; try { ents = zipEntries(u); } catch (e) { return; }
  const names = ents.map((e) => e.name);
  const small = readEntries(u, (n, s) => s < 3000000 && (n === 'docProps/core.xml' || n === 'docProps/app.xml' || n === 'word/document.xml' || n === 'word/comments.xml' || n === 'xl/workbook.xml' || /^ppt\/slides\/slide\d+\.xml$/.test(n) || /_rels\/.*\.rels$/.test(n) || n === 'ppt/presentation.xml'));
  const T = (n: string) => (small[n] ? utf8(small[n]) : '');
  const core = T('docProps/core.xml'); const app = T('docProps/app.xml');
  const title = tag(core, 'dc:title'), creator = tag(core, 'dc:creator'), last = tag(core, 'cp:lastModifiedBy'), made = tag(core, 'dcterms:created'), mod = tag(core, 'dcterms:modified'), subj = tag(core, 'dc:subject'), kw = tag(core, 'cp:keywords');
  const application = tag(app, 'Application'), company = tag(app, 'Company'), pages = tag(app, 'Pages'), slides = tag(app, 'Slides'), words = tag(app, 'Words'), mins = tag(app, 'TotalTime');
  const d = (s: string) => { const t = Date.parse(s); return t ? new Date(t).toDateString() : s; };
  const info: Row[] = [['Title', title || NO], ['Subject', subj || NO], ['Keywords', kw || NO], ['Author', creator || NO], ['Last saved by', last || NO], ['Company', company || NO], ['Made', made ? d(made) : NO], ['Last changed', mod ? d(mod) : NO], ['Made with', application || NO]];
  if (/^(docx|docm|dotx|dotm|odt)$/.test(ext)) info.push(['Pages', pages || NO], ['Words', words || NO]);
  if (/^(pptx|pptm|potx|ppsx|ppsm|odp)$/.test(ext)) info.push(['Slides', slides || NO]);
  info.push(['Time spent editing', mins && +mins > 0 ? mins + ' minutes' : NO]);
  groups.push({ title: 'ABOUT THE DOCUMENT', rows: info });
  const names2 = [creator, last].filter((x, i, a) => x && a.indexOf(x) === i);
  if (names2.length) add(f, 'caution', 'privacy', 'Your name is stored in the file', 'It says "' + names2.join('" and "') + '". Anyone you share it with can read this.');
  if (company) add(f, 'caution', 'privacy', 'Company name is stored in the file', 'The company field says "' + company + '".');
  // what is inside
  const wdoc = T('word/document.xml'); const com = T('word/comments.xml');
  const ins = count(wdoc, /<w:ins\s/g), del = count(wdoc, /<w:del\s/g), nCom = count(com, /<w:comment\s/g);
  if (nCom) add(f, 'caution', 'privacy', nCom + (nCom === 1 ? ' comment inside' : ' comments inside'), 'Comments you may have forgotten about are still in the file, with the names of the people who wrote them.');
  if (ins + del) add(f, 'caution', 'privacy', 'Tracked changes are still in the file', (ins + del) + ' edits are recorded. Anyone can see what was removed or rewritten.');
  const wb = T('xl/workbook.xml'); const hid = count(wb, /state="(hidden|veryHidden)"/g); const sheets = count(wb, /<sheet\s/g);
  if (sheets) rows.push(['Sheets', String(sheets)]);
  if (hid) add(f, 'caution', 'privacy', hid + (hid === 1 ? ' hidden sheet' : ' hidden sheets'), 'A sheet you cannot see is still in the file, and anyone can unhide it.');
  const nNotes = names.filter((n) => /^ppt\/notesSlides\//.test(n)).length; if (nNotes) add(f, 'note', 'privacy', 'Speaker notes are inside', 'Your notes for ' + nNotes + (nNotes === 1 ? ' slide' : ' slides') + ' are stored in the file.');
  // risk: macros, outside links
  const macro = names.some((n) => /vbaProject\.bin$/i.test(n));
  if (macro) {
    const plain = !MACRO_EXT.includes(ext);
    add(f, plain ? 'danger' : 'caution', 'risk', plain ? 'A macro is hidden in a file that should have none' : 'Contains macros', plain ? 'The name says ".' + ext + '", a type that cannot hold macros, but a macro is inside. This is a classic malware trick.' : 'Macros are small programs inside the document. They are the most common way Office files carry malware. Only enable them if you wrote them or fully trust the sender.');
    try { const vb = readEntries(u, (n) => /vbaProject\.bin$/i.test(n)); const k = Object.keys(vb)[0]; if (k) { const t = dec(vb[k]) + ' ' + dec(vb[k]).replace(/\0/g, ''); if (AUTO.test(t)) add(f, 'danger', 'risk', 'The macro starts by itself', 'It is set to run as soon as the file opens.'); if (NASTY.test(t)) add(f, 'danger', 'risk', 'The macro can run commands or download files', 'It refers to things like PowerShell, Shell or file downloads.'); } } catch (e) { /* skip */ }
  }
  let ext2 = 0; let remoteTpl = false;
  Object.keys(small).forEach((n) => { if (!/\.rels$/.test(n)) return; const x = utf8(small[n]); const ms = x.match(/<Relationship\b[^>]*TargetMode="External"[^>]*>/g) || []; ms.forEach((r) => { if (/attachedTemplate/i.test(r) && /Target="https?:/i.test(r)) remoteTpl = true; else if (/oleObject|package|frame/i.test(r)) ext2++; }); });
  if (remoteTpl) add(f, 'danger', 'risk', 'Loads a template from the internet', 'This document fetches a file from a website when opened. Attackers use this to run code without a macro in the file.');
  if (ext2) add(f, 'caution', 'risk', 'Links to objects outside the file', ext2 + ' linked items point to other places. They can pull in content from elsewhere.');
  if (names.some((n) => /^(word|xl|ppt)\/(embeddings|activeX)\//i.test(n))) add(f, 'caution', 'risk', 'Has embedded objects', 'Other files or controls are packed inside this document.');
  const hidRows: Row[] = [['Macros', macro ? 'Yes' : 'None found'], ['Comments', nCom ? String(nCom) : 'None found'], ['Tracked changes', ins + del ? String(ins + del) : 'None found']];
  if (/^(xlsx|xlsm|xltx|xltm|ods|xlam)$/.test(ext)) hidRows.push(['Hidden sheets', hid ? String(hid) : 'None found']);
  if (/^(pptx|pptm|potx|ppsx|ppsm|odp)$/.test(ext)) hidRows.push(['Speaker notes', nNotes ? 'On ' + nNotes + (nNotes === 1 ? ' slide' : ' slides') : 'None found']);
  hidRows.push(['Embedded objects', names.some((n) => /^(word|xl|ppt)\/(embeddings|activeX)\//i.test(n)) ? 'Yes' : 'None found'], ['Links to the internet', remoteTpl || ext2 ? String((remoteTpl ? 1 : 0) + ext2) : 'None found']);
  groups.push({ title: 'WHAT IS HIDDEN INSIDE', rows: hidRows });
  const prog = names.filter((n) => PROGRAM_EXT.includes(extOf(n)) && !/\.xml$/i.test(n));
  if (prog.length) add(f, 'danger', 'risk', 'A program is packed inside', 'Names: ' + prog.slice(0, 3).join(', ') + '. A normal Office file never holds programs.');
}

function oleFlags(u: Uint8Array, f: Finding[], groups: Group[]) {
  const a = dec(u); const w = a.replace(/\0/g, '');       // pieces of text are stored two bytes per letter
  const macro = /(_VBA_PROJECT|VBA\/|Macros\/|\bVBA\b)/.test(w);
  if (macro) {
    add(f, 'caution', 'risk', 'Contains macros', 'Macros are small programs inside the document. They are the most common way old Office files carry malware. Only enable them if you wrote them or fully trust the sender.');
    if (AUTO.test(w)) add(f, 'danger', 'risk', 'A macro starts by itself', 'It is set to run as soon as the file opens.');
    if (NASTY.test(w)) add(f, 'danger', 'risk', 'A macro can run commands or download files', 'It refers to things like PowerShell, Shell or file downloads.');
  }
  const author = /(\u0005SummaryInformation)/.test(w);
  if (author) add(f, 'note', 'privacy', 'Old Office files store author details', 'Open the file and use Save As, or convert it, to remove names from it.');
  groups.push({ title: 'ABOUT THE FILE', rows: [['Format', 'Old Word, Excel or PowerPoint file'], ['Macros', macro ? 'Yes' : 'None found'], ['Author, company and dates', 'This app cannot read them in old Office files']] });
}

function textFlags(name: string, ext: string, txt: string, f: Finding[], groups: Group[]) {
  const lines = txt.split(/\r\n|\r|\n/); const nonEmpty = lines.filter((l) => l.trim()).length;
  const words = (txt.match(/\S+/g) || []).length;
  const rows: Row[] = [['Lines', String(lines.length)], ['Words', String(words)], ['Characters', String(txt.length)]];
  if (ext === 'csv' || ext === 'tsv') {
    const sep = ext === 'tsv' ? '\t' : (lines[0] || '').split(';').length > (lines[0] || '').split(',').length ? ';' : ',';
    const cols = (lines[0] || '').split(sep).length; rows.push(['Columns', String(cols)], ['Rows (without the heading)', String(Math.max(0, nonEmpty - 1))]);
  }
  groups.push({ title: 'ABOUT THE TEXT', rows });
  const sample = txt.slice(0, 600000);
  const scripty = ['js', 'jse', 'vbs', 'vbe', 'ps1', 'bat', 'cmd', 'sh', 'hta', 'html', 'htm', 'svg', 'wsf', 'reg', 'txt', 'xml', 'php'].includes(ext) || /^#!/.test(sample);
  if (/powershell(\.exe)?\s+.*(-enc|-encodedcommand|-w\s+hidden|-nop|bypass)/i.test(sample) || /FromBase64String/i.test(sample)) add(f, 'danger', 'risk', 'Runs hidden commands', 'It uses PowerShell tricks that malware uses to hide its work.');
  if (/(WScript\.Shell|ActiveXObject|Scripting\.FileSystemObject|CreateObject\s*\(\s*["']WScript)/i.test(sample)) add(f, 'danger', 'risk', 'Can control Windows', 'It uses Windows scripting objects that can run programs and change files.');
  if (/(eval\s*\(\s*(atob|unescape|String\.fromCharCode)|document\.write\s*\(\s*unescape|\bunescape\s*\(\s*["']%u)/i.test(sample)) add(f, 'danger', 'risk', 'Hides its own code', 'It decodes a hidden block and runs it. Honest pages do not need to do this.');
  if (/(curl|wget)[^\n|]{0,200}\|\s*(ba)?sh\b|rm\s+-rf\s+\/|chmod\s+\+x\s+\S+\s*&&/i.test(sample)) add(f, 'danger', 'risk', 'Downloads and runs a program', 'The commands fetch something from the internet and run it at once.');
  if ((ext === 'svg' || ext === 'html' || ext === 'htm') && /<script[\s>]/i.test(sample)) add(f, 'caution', 'risk', 'Contains a script', 'It runs code when opened in a browser. Only open it if you trust where it came from.');
  if (ext === 'svg' || ext === 'html' || ext === 'htm') if (/<iframe[^>]+(width\s*=\s*["']?0|height\s*=\s*["']?0|display\s*:\s*none)/i.test(sample)) add(f, 'danger', 'risk', 'A hidden frame loads another page', 'It silently pulls in another website. This is a common way to spread malware.');

}

/** The whole check. `name` is the file name the person sees. */
export function scanBytes(name: string, u: Uint8Array): Scan {
  const ext = extOf(name); const type = sniff(u);
  const findings: Finding[] = []; const groups: Group[] = []; const basic: Row[] = [];
  let canClean = false; let cleanWhat = '';
  // 1. the standard antivirus test string, in any file
  if (find(dec(u, 0, Math.min(u.length, 2000000)), EICAR) >= 0) add(findings, 'danger', 'risk', 'Antivirus test file found', 'This is the standard EICAR test string that every antivirus program flags. It is harmless on its own, and proves this check works.');
  // 2. the name and the real type
  if (/[‮‭]/.test(name)) add(findings, 'danger', 'risk', 'The file name is disguised', 'It contains a hidden "right-to-left" character that makes the real ending look different. This is used to trick people.');
  const dbl = /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|gif|txt|zip|mp3|mp4|csv)\.(exe|scr|bat|cmd|com|js|jse|vbs|vbe|ps1|apk|jar|msi|lnk|hta|pif|cpl)$/i.exec(name);
  if (dbl) add(findings, 'danger', 'risk', 'Two endings in the file name', 'It looks like a "' + dbl[1] + '" file, but it is really a program or script (".' + dbl[2] + '").');
  if (PROGRAM_EXT.includes(ext) && !dbl) add(findings, ext === 'apk' || ext === 'xapk' ? 'caution' : 'caution', 'risk', ext === 'apk' || ext === 'xapk' ? 'This is an Android app installer' : 'This is a program or script', ext === 'apk' || ext === 'xapk' ? 'Only install apps from Google Play or a developer you trust. Apps from other places are the main way phones get malware.' : 'A program or script can run commands on the device that opens it.');
  if (type === 'exe' || type === 'elf' || type === 'macho') { if (!PROGRAM_EXT.includes(ext)) add(findings, 'danger', 'risk', 'It is a program, not what the name says', 'The name says ".' + (ext || 'none') + '", but the inside of the file is a program. Do not open it.'); else add(findings, 'caution', 'risk', 'Contains program code', 'This is an executable program. Run it only if you know where it came from.'); }
  const expect = SAFE_EXT_FOR[ext];
  if (expect && type !== 'unknown' && !expect.includes(type) && !(type === 'text' && ['svg', 'html', 'htm', 'xml', 'json', 'csv', 'txt', 'md', 'log'].includes(ext)) && type !== 'exe' && type !== 'elf' && type !== 'macho') add(findings, 'caution', 'risk', 'The file is not what its name says', 'The name says ".' + ext + '" but the inside looks like a ' + LABEL[type].toLowerCase() + '. Files like this are sometimes made to get past filters.');
  // 3. by type
  basic.push(['Name', name], ['Type', LABEL[type] + (ext ? ' (.' + ext + ')' : '')], ['Size', mb(u.length)]);
  if (type === 'jpeg') {
    const x = readExif(u); const rows: Row[] = [];
    rows.push(['Size in pixels', x.w && x.h ? x.w + ' × ' + x.h : 'Could not be read']);
    rows.push(['Camera', [x.make, x.model].filter(Boolean).join(' ') || NO], ['Taken', x.taken ? x.taken.replace(/^(\d{4}):(\d\d):(\d\d)/, '$1-$2-$3') : NO]);
    rows.push(['Edited with', x.software || NO], ['Artist', x.artist || NO], ['Copyright', x.copyright || NO]);
    rows.push(['Place', x.gps ? x.gps.lat.toFixed(5) + ', ' + x.gps.lon.toFixed(5) : NO + ' (no location saved)']);
    groups.push({ title: 'ABOUT THE PICTURE', rows });
    if (x.gps) add(findings, 'caution', 'privacy', 'Shows where the picture was taken', 'The exact place is stored (' + x.gps.lat.toFixed(4) + ', ' + x.gps.lon.toFixed(4) + '). If it was taken at home, anyone you send it to can find your address.');
    const who = [x.make, x.model].filter(Boolean).join(' '); if (who) add(findings, 'note', 'privacy', 'Shows what phone or camera was used', who + '.');
    if (x.taken) add(findings, 'note', 'privacy', 'Shows when it was taken', 'The date and time are stored in the picture.');
    if (x.artist) add(findings, 'caution', 'privacy', 'Shows the artist name', '"' + x.artist + '" is stored in the picture.');
    const tr = jpegTrailing(u); if (tr > 32) add(findings, 'caution', 'risk', 'Extra data after the picture', tr + ' bytes follow the end of the picture. Something may be hidden there.');
    canClean = true; cleanWhat = 'camera, date and place';
  } else if (type === 'png') {
    const p = pngInfo(u); groups.push({ title: 'ABOUT THE PICTURE', rows: [['Size in pixels', p.w + ' × ' + p.h], ['Text notes inside', p.texts.length ? p.texts.join(', ') : 'None found'], ['Camera, date and place', p.hasExif ? 'Stored in the picture' : NO]] });
    if (p.hasExif) add(findings, 'caution', 'privacy', 'Camera details are stored', 'This picture carries camera data, which can include date and place.');
    if (p.texts.length) add(findings, 'note', 'privacy', 'Text notes are stored', 'Notes such as ' + p.texts.slice(0, 3).join(', ') + ' are inside the picture.');
    if (p.trailing > 32) add(findings, 'caution', 'risk', 'Extra data after the picture', p.trailing + ' bytes follow the end of the picture. Something may be hidden there.');
    canClean = p.hasExif || p.texts.length > 0; cleanWhat = 'notes and camera details';
  } else if (type === 'gif' || type === 'webp') {
    const w = type === 'gif' ? u[6] | (u[7] << 8) : 0, h = type === 'gif' ? u[8] | (u[9] << 8) : 0; groups.push({ title: 'ABOUT THE PICTURE', rows: [['Size in pixels', w ? w + ' × ' + h : 'This app cannot read it for WebP'], ['Camera, date and place', 'This app cannot read them in this kind of picture']] });
  } else if (type === 'heic') {
    groups.push({ title: 'ABOUT THE PICTURE', rows: [['Format', 'HEIC (iPhone and new Android phones)'], ['Size in pixels', 'This app cannot read it for HEIC'], ['Camera, date and place', 'This app cannot read them in HEIC']] });
    add(findings, 'note', 'privacy', 'May store the place and time', 'HEIC pictures usually keep date and place. This app cannot clean HEIC yet: share it as a JPEG from your gallery, with "location" turned off.');
  } else if (type === 'pdf') {
    const rows: Row[] = []; pdfFlags(u, findings, rows); groups.push({ title: 'ABOUT THE PDF', rows });
  } else if (type === 'zip') {
    const isOffice = OFFICE.includes(ext) || (() => { try { return zipEntries(u).some((e) => e.name === '[Content_Types].xml'); } catch (e) { return false; } })();
    const rows: Row[] = []; zipFlags(name, u, findings, rows, groups, isOffice);
    if (isOffice) { officeFlags(name, ext, u, findings, groups, rows); if (!groups.some((g) => g.title === 'ABOUT THE FILE')) groups.push({ title: 'ABOUT THE FILE', rows }); canClean = findings.some((x) => x.kind === 'privacy' && /name|company/i.test(x.title)); cleanWhat = 'author names and company'; }
    else groups.unshift({ title: 'ABOUT THE ARCHIVE', rows });
  } else if (type === 'ole') {
    oleFlags(u, findings, groups);
  } else if (type === 'text') {
    textFlags(name, ext, utf8(u), findings, groups);
  } else if (type === 'rar' || type === '7z' || type === 'gzip') {
    groups.push({ title: 'ABOUT THE ARCHIVE', rows: [['Format', LABEL[type]], ['What is inside', 'This app cannot look inside this kind of archive']] });
    add(findings, 'note', 'risk', 'Cannot look inside this kind of archive', 'This app can only open ZIP archives to check them. Open it with a trusted app and scan what is inside.');
  } else if (type === 'unknown') {
    groups.push({ title: 'ABOUT THE FILE', rows: [['Details', 'This app does not know this kind of file, so it can show only its name and size']] });
    add(findings, 'note', 'risk', 'Unknown kind of file', 'The inside of this file is not one this app knows, so it could only check the name and a few known tricks.');
  }
  // 4. hidden programs inside things that should never hold one
  if (['pdf', 'jpeg', 'png', 'gif', 'webp', 'text'].includes(type) && u.length > 4096) {
    const body = dec(u, 64, Math.min(u.length, 12000000));
    if (find(body, 'This program cannot be run in DOS mode') >= 0) add(findings, 'danger', 'risk', 'A Windows program is hidden inside', 'The file holds the signature of a Windows program in its middle. A ' + LABEL[type].toLowerCase() + ' should never contain one.');
  }
  const order: Record<Level, number> = { danger: 0, caution: 1, note: 2 };
  findings.sort((a, b) => order[a.level] - order[b.level]);
  const risk = findings.filter((x) => x.kind === 'risk'); const priv = findings.filter((x) => x.kind === 'privacy');
  const open: Verdict = risk.some((x) => x.level === 'danger') ? 'danger' : risk.some((x) => x.level === 'caution') ? 'caution' : 'clear';
  const share: Scan['share'] = open === 'danger' ? 'stop' : priv.some((x) => x.level === 'caution') ? 'clean' : 'ready';
  const full = groups.filter((g) => g.rows.length > 0);   // a box is never shown empty
  groups.length = 0; full.forEach((g) => groups.push(g));
  groups.unshift({ title: 'THE FILE', rows: basic });
  return { type, label: LABEL[type], ext, size: u.length, groups, findings, open, share, canClean, cleanWhat };
}
