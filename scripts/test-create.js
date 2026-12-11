// Test for the company stamp and the QR code maker. Run: node scripts/test-create.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const S = require(path.join(LIB, 'stamp.ts')); const Q = require(path.join(LIB, 'qr.ts'));
const B = require(path.join(LIB, 'bizDocs.ts')); const H = require(path.join(LIB, 'bizDocHtml.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
// stamp
ok(!S.stampReady(null) && !S.stampReady(S.EMPTY_STAMP) && S.stampReady({ ...S.EMPTY_STAMP, top: 'A' }), 'a stamp needs some text');
const m = S.mergeStamp({ shape: 'x', color: 'red', top: 'a'.repeat(99), mid: 5 }); ok(m.shape === 'round' && m.color === S.STAMP_COLORS[0] && m.top.length === 40 && m.mid === '5' && m.bottom === '', 'odd stored stamps are repaired', m);
ok(S.mergeStamp(null).shape === 'round' && S.mergeStamp('junk').top === '', 'wrong shapes do not crash');
const st = { shape: 'round', color: '#c62828', top: 'Kedai <Ahmad> & "Co"', mid: 'PAID', bottom: 'SSM 123' };
const svg = S.stampSvg(st, 200); const letters = [...svg.matchAll(/>([^<]*)<\/text>/g)].map((m) => m[1]).join(''); // round seal words are placed one letter at a time
ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && !/<Ahmad>/.test(svg) && /&lt;AHMAD&gt;/.test(letters) && /&amp;/.test(letters) && /&quot;CO&quot;/.test(letters), 'round stamp is escaped', letters.slice(0, 80));
ok(/#c62828/.test(svg) && !/textPath/.test(svg) && /rotate\(/.test(svg) && /PAID/.test(letters) && /SSM123/.test(letters), 'round stamp shows its text and colour, letter by letter round the edge');
const sealText = (d) => [...S.stampSvg(d, 200).matchAll(/rotate\((-?[\d.]+) 100 100\)">([^<]*)<\/text>/g)].map((m) => ({ a: +m[1], ch: m[2] }));
const top = sealText({ shape: 'round', color: '#1d3fbf', top: 'MY Life Sdn Bhd', mid: '', bottom: '' });
ok(top.length === 12 && top[0].a < 0 && top[top.length - 1].a > 0 && Math.abs(top[0].a + top[top.length - 1].a) < 8 && top.every((x, i) => !i || x.a > top[i - 1].a), 'seal name reads left to right over the top and is centred', top.map((x) => x.a));
const bot = sealText({ shape: 'round', color: '#1d3fbf', top: '', mid: '', bottom: 'SSM 330120583' });
ok(bot.length === 12 && bot[0].a > 0 && bot[bot.length - 1].a < 0 && bot.every((x, i) => !i || x.a < bot[i - 1].a), 'seal number reads left to right along the bottom', bot.map((x) => x.a));
ok(sealText({ shape: 'round', color: '#1d3fbf', top: 'A'.repeat(40), mid: '', bottom: '' }).every((x) => Math.abs(x.a) < 82), 'a long name shrinks to stay between the two stars');
ok(!/textPath/.test(S.stampSvg({ ...st, top: '', bottom: '' }, 100)), 'no edge text when none given');
const rc = S.stampSvg({ ...st, shape: 'rect', mid: 'A\nB\nC' }, 240); ok(/<rect/.test(rc) && !/textPath/.test(rc) && /KEDAI/.test(rc) && /<text/.test(rc), 'square stamp draws', rc.slice(0, 60));
ok((S.stampSvg({ ...st, color: 'url(#x)"><script>' }, 100).match(/<script/g) || []).length === 0, 'a bad colour cannot add markup');
const sg = S.stampSvg({ ...st, shape: 'sign', mid: 'SSM 1', bottom: '' }, 200), sts = S.stampSvg({ ...st, shape: 'status' }, 200);
ok(/FOR AND ON BEHALF OF/.test(sg) && /AUTHORISED SIGNATURE/.test(sg) && /&lt;AHMAD&gt;/.test(sg) && !/textPath/.test(sg), 'signature chop has its wording');
ok(/rotate\(-7/.test(sts) && />PAID</.test(sts) && /SSM 123/.test(sts), 'status stamp is tilted and shows its word');
ok(/>LULUS</.test(S.stampSvg({ ...st, shape: 'sign', bottom: 'lulus' }, 100)), 'label is upper case');
ok(/>COMMON</.test(S.stampSvg({ ...st, mid: 'Common seal' }, 100)) && />SEAL</.test(S.stampSvg({ ...st, mid: 'Common seal' }, 100)) && /<path d="M[\d. ]+L/.test(S.stampSvg({ ...st, mid: '' }, 100)), 'seal shows COMMON SEAL or a star when empty');
['round', 'rect', 'sign', 'status'].forEach((k) => { const dm = S.stampDims({ ...st, shape: k }); ok(dm.w > 0 && dm.h > 0 && S.stampSvg({ ...st, shape: k }, 100).includes('viewBox="0 0 ' + dm.w + ' ' + dm.h + '"'), k + ' size matches its drawing'); ok(S.mergeStamp({ shape: k }).shape === k, k + ' is kept when merging'); });
ok(S.stampDims({ ...st, shape: 'rect', mid: 'a\nb\nc' }).h > S.stampDims({ ...st, shape: 'rect', mid: 'a' }).h, 'a business stamp grows with its lines');
const big = S.stampSvg({ ...st, shape: 'rect', top: 'X'.repeat(40), mid: 'Y'.repeat(120), bottom: 'Z'.repeat(60) }, 100); ok(big.startsWith('<svg') && big.endsWith('</svg>'), 'very long text still draws');
ok(S.stampUri(st).startsWith('data:image/svg+xml;utf8,%3Csvg'), 'stamp as a picture address');
// stamp on documents
const prof = B.mergeProfile({ name: 'Kedai', cur: 'RM', stamp: st });
const base = (o) => Object.assign(B.newDoc('invoice', prof), { custName: 'Bob', items: [{ id: '1', desc: 'Cake', qty: '1', unit: '', price: '10' }] }, o || {});
const opt = (d) => ({ design: d, accent: '#4f46e5', pics: {}, notEInvoice: false, useSign: false });
for (const des of ['classic', 'modern', 'minimal']) {
  ok(/data:image\/svg\+xml/.test(H.renderDoc(base({ useStamp: true }), prof, opt(des))), des + ' prints the stamp when on');
  ok(!/data:image\/svg\+xml/.test(H.renderDoc(base({ useStamp: false }), prof, opt(des))) && !/data:image\/svg\+xml/.test(H.renderDoc(base(), prof, opt(des))), des + ' leaves the stamp out when off');
  ok(!/data:image\/svg\+xml/.test(H.renderDoc(base({ useStamp: true }), B.mergeProfile({ name: 'K' }), opt(des))), des + ' prints no stamp if none is made');
}
ok(B.mergeProfile(prof).stamp.top === st.top, 'the stamp survives merging the profile');
ok(B.convertDoc(base({ useStamp: true }), 'receipt', prof).useStamp === true, 'making a receipt from an invoice keeps the stamp choice', B.convertDoc(base({ useStamp: true }), 'receipt', prof).useStamp);
// QR
ok(Q.qrMatrix('') === null && Q.qrMatrix('a'.repeat(Q.QR_MAX_BYTES + 1)) === null && Q.qrMatrix('a'.repeat(Q.QR_MAX_BYTES)) !== null, 'empty and too long text give no code');
const sz = (t) => { const x = Q.qrMatrix(t); return x && x.length; };
ok(sz('a') === 21 && sz('a'.repeat(14)) === 21 && sz('a'.repeat(15)) === 25, 'version grows with the text', [sz('a'), sz('a'.repeat(14)), sz('a'.repeat(15))]);
const mx = Q.qrMatrix('https://example.com'); const f = (x, y) => [0, 1, 2, 3, 4, 5, 6].every((i) => mx[y][x + i] === (i === 0 || i === 6 ? true : mx[y][x + i]));
ok(mx[0][0] && mx[0][6] && mx[6][0] && !mx[1][1] && mx[2][2] && mx[0][mx.length - 1] && mx[mx.length - 1][0] && mx[mx.length - 8 + 1 - 1][8] !== undefined, 'finder squares are in the corners');
ok(mx[mx.length - 8][8] === true, 'the fixed dark square is there');
ok(JSON.stringify(Q.qrMatrix('hello')) === JSON.stringify(Q.qrMatrix('hello')), 'same text gives the same code');
ok(Q.utf8('a') .length === 1 && Q.utf8('é').length === 2 && Q.utf8('€').length === 3 && Q.utf8('😀').length === 4, 'text is counted in bytes');
const qp = Q.qrPath(mx); ok(qp.size === mx.length + 8 && /^M4 4h1v1h-1z/.test(qp.d), 'path has a quiet border');
const P = require(path.join(LIB, 'qrPayload.ts')); const E = P.EMPTY_QR;
ok(P.cleanLink('www.example.com') === 'https://www.example.com' && P.cleanLink(' https://a.b/c ') === 'https://a.b/c' && P.cleanLink('mailto:a@b.my') === 'mailto:a@b.my' && P.cleanLink('tel:+6012') === 'tel:+6012' && P.cleanLink('') === '' && P.cleanLink('//x.com') === 'https://x.com', 'links get https only when needed');
ok(P.qrText('link', { ...E, link: 'kedai.my' }) === 'https://kedai.my' && P.qrText('link', E) === '', 'link kind');
ok(P.qrText('wifi', E) === '' && P.qrText('wifi', { ...E, ssid: 'Home', pass: 'abc123' }) === 'WIFI:T:WPA;S:Home;P:abc123;;', 'wifi kind', P.qrText('wifi', { ...E, ssid: 'Home', pass: 'abc123' }));
{ const BS = String.fromCharCode(92); const pw = 'p' + BS + ';,'; const w = P.qrText('wifi', { ...E, ssid: 'A;B:"C"', pass: pw, hidden: true }); ok(w === 'WIFI:T:WPA;S:A' + BS + ';B' + BS + ':' + BS + '"C' + BS + '";P:p' + BS + BS + BS + ';' + BS + ',;H:true;;', 'wifi escapes odd characters', w); }
ok(P.qrText('wifi', { ...E, ssid: 'Cafe', sec: 'nopass', pass: 'ignored' }) === 'WIFI:T:nopass;S:Cafe;;', 'open wifi has no password');
const vc = P.qrText('contact', { ...E, name: 'Siti Aminah binti Ali', phone: '+60 12-345 6789', email: 'siti@x.my', org: 'Kedai, Sdn', web: 'x.my' });
ok(/^BEGIN:VCARD\nVERSION:3.0\n/.test(vc) && /\nFN:Siti Aminah binti Ali\n/.test(vc) && /\nTEL:\+60123456789\n/.test(vc) && /\nORG:Kedai\\, Sdn\n/.test(vc) && /\nURL:https:\/\/x.my\n/.test(vc) && /END:VCARD$/.test(vc) && /\nN:binti Ali;Siti Aminah;;;\n/.test(vc) === false, 'contact card', vc);
ok(P.qrText('contact', { ...E, name: 'A', org: 'X;Y' }).includes('ORG:X' + String.fromCharCode(92) + ';Y'), 'semicolons in a contact card are escaped');
ok(P.qrText('contact', E) === '' && P.qrText('contact', { ...E, phone: '012' }).includes('TEL:012'), 'contact needs something');
ok(P.qrText('text', { ...E, text: '  hi  ' }) === 'hi', 'text kind');
ok(Q.qrMatrix(vc) !== null && Q.qrMatrix(P.qrText('wifi', { ...E, ssid: 'Home', pass: 'abc123' })) !== null, 'every kind fits in a code');
require('fs').writeFileSync('/tmp/qr-kinds.json', JSON.stringify([vc, P.qrText('wifi', { ...E, ssid: 'A;B:"C"', pass: 'p\\;,', hidden: true }), P.qrText('link', { ...E, link: 'www.kedai.my/menu?a=1&b=2' })].map((t) => ({ t, m: Q.qrMatrix(t).map((r) => r.map((x) => (x ? 1 : 0)).join('')) }))));

// QR page (poster, card, simple)
{ const C = require(path.join(LIB, 'qrCard.ts')); const txt = 'https://example.com/a?b=1';
  const base = C.EMPTY_CARD;
  for (const d of ['poster', 'card', 'simple']) { const h = C.renderQrCard({ ...base, design: d, title: 'Free Wi-Fi', line: 'Join us', note: 'Ask the counter' }, txt);
    ok(h.includes('<svg') && (h.match(/<svg/g) || []).length === 1 && h.includes('Free Wi-Fi') && h.includes('Join us') && h.includes('Scan me') && h.includes('Ask the counter') && h.includes('@page{size:A4;margin:0}'), d + ' page has the code and the words'); }
  const empty = C.renderQrCard({ ...base, cta: '', design: 'simple' }, txt); ok(!empty.includes('Scan me') && !empty.includes('Ask the counter'), 'empty words are not printed');
  ok(C.renderQrCard({ ...base, title: '<b>&"x' }, txt).includes('&lt;b&gt;&amp;&quot;x') && !C.renderQrCard({ ...base, title: '<b>' }, txt).includes('<b>'), 'words are escaped');
  ok(!C.renderQrCard(base, '').includes('<svg'), 'no text means no code');
  ok(C.qrSvg(txt, '#1d3fbf', 40).includes('fill="#1d3fbf"') && C.qrSvg(txt, 'red;x', 40).includes('fill="#111111"') && C.qrSvg(txt, '#111111', 40).includes('fill="#fff"'), 'code colour is checked, background is white');
  ok(C.sizeOf(55) === 55 && C.sizeOf(7) === 40, 'size falls back to medium');
  ok(C.qrIssues('', base).length === 1 && C.qrIssues('x'.repeat(500), base).length === 1 && C.qrIssues(txt, base).length === 0, 'issues');
  ok(C.qrFileName('.pdf') === 'QR-code-my-life-export.pdf', 'file name'); }
// small receipt height follows long names and notes, so the end never falls onto a second page
{ const p2 = B.mergeProfile({ name: 'Kedai', cur: 'RM' }); const d1 = Object.assign(B.newDoc('receipt', p2), { items: [{ id: '1', desc: 'Cake', qty: '1', unit: '', price: '10' }] });
  const d2 = { ...d1, custName: 'A very long customer name '.repeat(4), notes: 'Long note. '.repeat(30), items: [{ ...d1.items[0], desc: 'Long item description '.repeat(5) }] };
  ok(H.slipHeight(d2, p2) > H.slipHeight(d1, p2) + 60, 'small receipt gets taller for long text'); }
console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
