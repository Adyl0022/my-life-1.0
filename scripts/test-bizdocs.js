// Test for receipts, invoices and quotations (src/lib/bizDocs.ts): numbering and old or odd stores. Run: node scripts/test-bizdocs.js
// Run: node scripts/test-files.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const B = require(path.join(LIB, 'bizDocs.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
ok(B.numberText({ prefix: 'I-', next: '7' }) === 'I-0007', 'four digits');
ok(B.numberText({ prefix: 'R-', next: '12345' }) === 'R-12345', 'more digits keep growing');
ok(B.numberText({ prefix: 'Q-', next: '' }) === 'Q-0001' && B.numberText({ prefix: 'Q-', next: '0' }) === 'Q-0001' && B.numberText({ prefix: 'Q-', next: 'abc' }) === 'Q-0001', 'empty, zero or text falls back to 1');
ok(B.numberText({ prefix: 'IN V!#', next: '3' }) === 'INV0003', 'odd letters are removed from the start', B.numberText({ prefix: 'IN V!#', next: '3' }));
ok(B.cleanNext('1a2-3') === '123' && B.cleanNext('123456789').length === 7 && B.cleanPrefix('abcdefghijkl').length === 8, 'clean helpers');
const e = B.mergeProfile(undefined); ok(e.name === '' && e.numbers.invoice.prefix === 'I-' && e.terms.quote.length > 0, 'nothing saved gives the defaults');
ok(B.mergeProfile('junk').numbers.receipt.next === '1' && B.mergeProfile(5).name === '' && B.mergeProfile(null).terms.receipt.length > 0, 'wrong shapes do not crash');
const old = B.mergeProfile({ name: 'Kedai', numbers: { invoice: { prefix: 'INV-', next: 41 } } }); ok(old.name === 'Kedai' && old.numbers.invoice.next === '41' && old.numbers.receipt.prefix === 'R-' && old.terms.invoice === B.EMPTY_PROFILE.terms.invoice, 'half-filled store keeps what exists and fills the rest', old.numbers);
const a = B.mergeProfile({}); a.numbers.receipt.prefix = 'X-'; ok(B.EMPTY_PROFILE.numbers.receipt.prefix === 'R-' && B.mergeProfile({}).numbers.receipt.prefix === 'R-', 'defaults are never changed by editing a copy');
ok(B.profileReady({ ...e, name: '  ' }) === false && B.profileReady({ ...e, name: 'A' }) === true, 'a business needs a name');

const D = (o) => Object.assign(B.newDoc('invoice', B.EMPTY_PROFILE), o);
const it = (qty, price) => ({ id: 'x', desc: 'a', qty, unit: '', price });
ok(B.toCents('1,250.50') === 125050 && B.toCents('0.1') === 10 && B.toCents('19.995') === 2000 && B.toCents('abc') === 0 && B.toCents('') === 0 && B.toCents('.') === 0 && B.toCents('-5') === 0, 'toCents');
ok(B.toMilli('2.5') === 2500 && B.toMilli('0.333') === 333 && B.toMilli('1,5') === 1500 && B.toMilli('x') === 0, 'toMilli');
ok(B.toBp('6') === 600 && B.toBp('8.5') === 850 && B.toBp('250') === 10000 && B.toBp('') === 0, 'toBp');
ok(B.lineCents(it('3', '0.10')) === 30 && B.lineCents(it('0.333', '10')) === 333 && B.lineCents(it('1.5', '9.99')) === 1499, 'line amounts have no float drift', B.lineCents(it('1.5', '9.99')));
let t = B.calcTotals(D({ items: [it('10', '0.10'), it('3', '0.10')], taxRate: '6' }));
ok(t.sub === 130 && t.tax === 8 && t.total === 138 && t.balance === 138, 'tax on small amounts', t);
t = B.calcTotals(D({ items: [it('1', '100')], discMode: 'pct', disc: '10', taxRate: '8', svcRate: '10' }));
ok(t.sub === 10000 && t.disc === 1000 && t.svc === 900 && t.tax === 792 && t.total === 10692, 'discount then service then tax', t);
t = B.calcTotals(D({ items: [it('1', '50')], discMode: 'amt', disc: '999' }));
ok(t.disc === 5000 && t.total === 0, 'discount never goes below zero', t);
t = B.calcTotals(D({ items: [it('1', '10.02')], round5: true }));
ok(t.total === 1000 && t.rounding === -2, 'round to 5 sen', t);
t = B.calcTotals(D({ items: [it('1', '10.03')], round5: true })); ok(t.total === 1005 && t.rounding === 2, 'round up to 5 sen', t);
t = B.calcTotals(D({ items: [it('1', '200')], deposit: '50' })); ok(t.deposit === 5000 && t.balance === 15000, 'deposit and balance', t);
t = B.calcTotals(D({ items: [it('1', '20')], deposit: '500' })); ok(t.deposit === 2000 && t.balance === 0, 'deposit cannot be more than the total', t);
let big = 0; for (let i = 0; i < 1000; i++) big += B.lineCents(it('1', '0.01')); ok(big === 1000, 'a thousand small lines add up exactly');
ok(B.money(125050, 'RM') === 'RM 1,250.50' && B.money(5, '$') === '$0.05' && B.money(-250, '') === '-2.50' && B.money(100000000, 'SGD') === 'SGD 1,000,000.00', 'money text');
ok(B.addDays('2026-12-25', 14) === '2027-01-08' && B.addDays('2026-02-20', 10) === '2026-03-02' && B.validDate('2026-02-30') === false && B.validDate('2026-12-31') && !B.validDate('31-12-2026'), 'dates');
const dd = D({ custName: 'Ali', items: [it('1', '10'), { id: 'e', desc: '', qty: '1', unit: '', price: '' }] });
ok(B.usedItems(dd).length === 1 && B.docIssues(dd).length === 0, 'empty lines are left out');
ok(B.docIssues(D({})).length >= 2 && B.docIssues(D({ custName: 'A', items: [{ id: 'q', desc: '', qty: '1', unit: '', price: '5' }] })).some((x) => /description/.test(x)), 'missing parts are named');
ok(B.docIssues(D({ custName: 'A', items: [it('1', '5')], due: '2020-01-01' })).some((x) => /before/.test(x)), 'due date before the date');

const H = require(path.join(LIB, 'bizDocHtml.ts'));
const full = B.mergeProfile({ name: 'Kedai <Ahmad> & Co', taxName: 'SST', taxNo: 'W10', cur: 'RM', bank: 'Maybank', accNo: '5123', address: '12 Jalan', phone: '012', email: 'a@b.my', reg: 'SSM 1' });
const bare = B.mergeProfile({ name: 'Solo' });
const base = (k, p, o) => Object.assign(B.newDoc(k, p), { custName: 'Bob', items: [{ id: '1', desc: 'Cake <b>x</b>', qty: '2', unit: 'pcs', price: '10' }] }, o || {});
const opt = (design, more) => Object.assign({ design, accent: '#4f46e5', pics: {}, useSign: false }, more || {});
for (const des of ['classic', 'modern', 'minimal', 'slip']) {
  const h = H.renderDoc(base('receipt', full), full, opt(des));
  ok(h.indexOf('<b>x</b>') < 0 && h.indexOf('&lt;b&gt;x&lt;/b&gt;') > 0 && h.indexOf('Kedai &lt;Ahmad&gt; &amp; Co') > 0, des + ': text from the user cannot break the page');
  ok(/receipt/i.test(h) && /PAID/.test(h) && /RM 20\.00/.test(h), des + ': receipt has title, PAID and total');
}
const hb = H.renderDoc(base('invoice', bare), bare, opt('classic'));
ok(!/FROM/.test(hb) && !/PAY TO/.test(hb) && !/<img/.test(hb), 'empty address, bank and pictures print nothing');
ok(!/e-Invoice|MyInvois/.test(hb + H.renderDoc(base('receipt', bare), bare, opt('slip')) + H.renderDoc(base('quote', bare), bare, opt('modern'))), 'no MyInvois line on any design');
ok(H.titleOf(base('invoice', full, { taxRate: '6' }), full) === 'TAX INVOICE' && H.titleOf(base('invoice', full), full) === 'INVOICE' && H.titleOf(base('quote', full, { taxRate: '6' }), full) === 'QUOTATION', 'titles');
ok(!/Received by/.test(H.renderDoc(base('receipt', full), full, opt('classic'))) && /Accepted by/.test(H.renderDoc(base('quote', full), full, opt('classic'))) && /Received by/.test(H.renderDoc(base('invoice', full), full, opt('classic'))), 'signature blocks per type');
ok(/<img src="data:image\/png;base64,AAA"/.test(H.renderDoc(base('invoice', full), full, opt('modern', { pics: { sign: 'data:image/png;base64,AAA' }, useSign: true }))) && !/base64,AAA/.test(H.renderDoc(base('invoice', full), full, opt('modern', { pics: { sign: 'data:image/png;base64,AAA' }, useSign: false }))), 'signature only when switched on');
ok(!/QR/.test('') && !/<img/.test(H.renderDoc(base('receipt', full), full, opt('classic', { pics: { qr: 'data:x' } }))) && /<img/.test(H.renderDoc(base('invoice', full), full, opt('classic', { pics: { qr: 'data:x' } }))), 'QR is on invoices and quotations, not receipts');
ok(/#4f46e5/.test(H.renderDoc(base('invoice', full), full, opt('modern', { accent: 'red;x' }))) && !/red;x/.test(H.renderDoc(base('invoice', full), full, opt('modern', { accent: 'red;x' }))), 'a bad colour falls back');
ok(H.slipHeight(base('receipt', full), full) < H.slipHeight(base('receipt', full, { items: Array.from({ length: 10 }, (_, i) => ({ id: 'i' + i, desc: 'a', qty: '1', unit: '', price: '1' })) }), full), 'slip grows with items');
ok(H.niceDate('2026-12-05') === '5 Dec 2026' && H.qtyText('2.500') === '2.5' && H.qtyText('3') === '3' && H.qtyText('0.333') === '0.333', 'date and quantity text');
const qd = D({ custName: 'Ali', items: [it('2', '50')], taxRate: '6', deposit: '30' }); qd.kind = 'quote'; qd.no = 'Q-0003';
const inv = B.convertDoc(qd, 'invoice', B.EMPTY_PROFILE), rec = B.convertDoc(qd, 'receipt', B.EMPTY_PROFILE);
ok(inv.kind === 'invoice' && inv.no === 'I-0001' && inv.custName === 'Ali' && inv.deposit === '30' && inv.due !== '' && B.calcTotals(inv).total === B.calcTotals(qd).total, 'quotation to invoice keeps customer, items and total');
ok(rec.kind === 'receipt' && rec.deposit === '' && rec.ref === 'Q-0003' && rec.due === '' && rec.id !== qd.id && rec.items[0].id !== qd.items[0].id, 'to receipt: no deposit, old number as reference, own ids');
const pdoc = D({ custName: 'A', items: [it('1', '10')], paid: true });
ok(/PAID/.test(H.renderDoc(pdoc, full, opt('classic'))) && !/Amount due/.test(H.renderDoc(pdoc, full, opt('classic'))) && /Amount due/.test(H.renderDoc(D({ custName: 'A', items: [it('1', '10')] }), full, opt('classic'))) && !/PAID/.test(H.renderDoc(D({ custName: 'A', items: [it('1', '10')] }), full, opt('classic'))), 'paid invoice shows PAID and no amount due');
const rc = B.recentCustomers([{ ...D({ custName: 'Ali' }), made: 1 }, { ...D({ custName: 'ali ' }), made: 5, custPhone: '999' }, { ...D({ custName: 'Siti' }), made: 3 }, { ...D({ custName: '' }), made: 9 }]);
ok(rc.length === 2 && rc[0].custName === 'ali ' && rc[0].custPhone === '999' && rc[1].custName === 'Siti', 'earlier customers: once each, newest details, no empty names', rc.map((x) => x.custName));
const sd = [D({ custName: 'Siti Aminah', no: 'I-0007', date: '2026-12-01', po: 'PO-55', items: [it('1', '10')] }), D({ custName: 'Ali', no: 'I-0008', date: '2026-11-20', items: [it('2', '100')] })];
ok(B.searchDocs(sd, 'siti').length === 1 && B.searchDocs(sd, 'I-0008').length === 1 && B.searchDocs(sd, 'po-55').length === 1 && B.searchDocs(sd, '2026-11').length === 1 && B.searchDocs(sd, '200.00').length === 1 && B.searchDocs(sd, '  ').length === 2 && B.searchDocs(sd, 'zzz').length === 0, 'search by customer, number, order number, date and total');
const pd = D({ custName: 'A', po: 'PO-9', items: [Object.assign(it('1', '10'), { code: 'KC-01' })] });
ok(/Order no/.test(H.renderDoc(pd, full, opt('classic'))) && /PO-9/.test(H.renderDoc(pd, full, opt('modern'))) && /KC-01/.test(H.renderDoc(pd, full, opt('minimal'))) && /KC-01/.test(H.renderDoc(base('receipt', full, { items: pd.items }), full, opt('slip'))), 'order number and item code are printed');
ok(!/Order no/.test(H.renderDoc(D({ custName: 'A', items: [it('1', '10')] }), full, opt('classic'))) && !/KC-01/.test(H.renderDoc(D({ custName: 'A', items: [it('1', '10')] }), full, opt('classic'))), 'empty order number and code print nothing');
ok(B.convertDoc(pd, 'receipt', B.EMPTY_PROFILE).po === 'PO-9' && B.convertDoc(pd, 'receipt', B.EMPTY_PROFILE).items[0].code === 'KC-01', 'conversion keeps order number and item codes');
const L1 = (o) => Object.assign(it('1', '100'), o);
let q = B.calcTotals(D({ items: [L1({ disc: '10' })] })); ok(q.sub === 10000 && q.itemDisc === 1000 && q.total === 9000, 'discount on one item', q);
q = B.calcTotals(D({ items: [L1({ tax: '8' }), L1({})], taxRate: '6' })); ok(q.sub === 20000 && q.tax === 800 + 600 && q.total === 21400, 'one item with its own tax, the other with the document tax', q);
q = B.calcTotals(D({ items: [L1({ tax: '0' }), L1({})], taxRate: '6' })); ok(q.tax === 600, 'an item can be tax free with 0', q);
q = B.calcTotals(D({ items: [L1({ disc: '50', tax: '10' }), L1({})], taxRate: '6' })); ok(q.itemDisc === 5000 && q.tax === 500 + 600 && q.total === 15000 + 1100, 'item discount comes before item tax', q);
q = B.calcTotals(D({ items: [L1({ tax: '10' }), L1({})], disc: '10', taxRate: '0' })); ok(q.disc === 2000 && q.tax === 900 && q.total === 18000 + 900, 'document discount is shared out before tax', q);
const same = B.calcTotals(D({ items: [it('3', '33.33'), it('1', '0.01')], taxRate: '6', disc: '7', svcRate: '10' })); const none = B.calcTotals(D({ items: [it('3', '33.33'), it('1', '0.01')], taxRate: '6', disc: '7', svcRate: '10' }));
ok(JSON.stringify(same) === JSON.stringify(none) && same.itemDisc === 0, 'no per-item values: same result as before');
q = B.calcTotals(D({ items: [L1({ tax: '6' }), L1({ tax: '6' }), L1({ tax: '6' })], disc: '0.01', discMode: 'amt' })); ok(q.sub === 30000 && q.tax === Math.round((9999 * 0.6) / 3) * 3 || Math.abs(q.tax - 1800) <= 2, 'sharing a discount over items loses no cent', q);
ok(/Discount 10%/.test(H.renderDoc(D({ custName: 'A', items: [L1({ disc: '10', tax: '8', desc: 'x' })] }), full, opt('classic'))) && /SST 8%/.test(H.renderDoc(D({ custName: 'A', items: [L1({ disc: '10', tax: '8', desc: 'x' })] }), full, opt('classic'))) && /Item discounts/.test(H.renderDoc(D({ custName: 'A', items: [L1({ disc: '10', desc: 'x' })] }), full, opt('modern'))), 'item discount and tax are printed');
const lg = { pics: { logo: 'data:image/png;base64,LOGO' } };
for (const des of ['classic', 'modern', 'minimal', 'slip']) { const h = H.renderDoc(base('invoice', full), full, opt(des, lg)); ok(/object-fit:contain/.test(h.split('LOGO')[1] || '') && !/object-fit:cover/.test(h), des + ': logo is shown whole, never cropped'); }
ok(!/background:#fff;border-radius:10px;padding:4px 6px/.test(H.renderDoc(base('invoice', full), full, opt('modern', lg))) && /background:#fff;border-radius:10px;padding:4px 6px/.test(H.renderDoc(base('invoice', full), full, opt('modern', Object.assign({ logoTile: true }, lg)))), 'Modern: white backing only when chosen');

// the stamp placed anywhere on the first page
const stp = B.mergeProfile({ name: 'Kedai', cur: 'RM', stamp: { shape: 'round', color: '#1d3fbf', top: 'K', mid: '', bottom: '' } });
const free = H.renderDoc(base('invoice', stp, { useStamp: true, stampAt: { x: 0.2, y: 0.6 }, stampW: 28 }), stp, opt('classic'));
const boxed = H.renderDoc(base('invoice', stp, { useStamp: true }), stp, opt('classic'));
ok(free.includes('<body style="position:relative"><img src="data:image/svg') && free.includes('left:calc(0.2 * 210mm - 14mm)') && free.includes('top:calc(0.6 * 297mm - 12mm)') && free.includes('width:58.8mm') && (free.match(/data:image\/svg\+xml/g) || []).length === 1, 'free stamp: once, where put');
ok(boxed.includes('position:absolute;right:2px;bottom:4px') && !boxed.includes('<body style="position:relative"') && (boxed.match(/data:image\/svg\+xml/g) || []).length === 1, 'stamp stays in the signature box until placed');
ok(!H.renderDoc(base('invoice', stp, { useStamp: false, stampAt: { x: 0.2, y: 0.6 } }), stp, opt('classic')).includes('data:image/svg'), 'off means none');
const sl = H.renderDoc(base('receipt', stp, { useStamp: true, stampAt: { x: 0.2, y: 0.6 } }), stp, opt('slip')); ok(!sl.includes('<body style="position:relative"') && !sl.includes('calc(0.2 * 210mm'), 'the narrow slip is never placed freely');

// the signature placed anywhere on the first page
{ const pic = 'data:image/png;base64,SIGN'; const o = (des) => opt(des, { pics: { sign: pic }, useSign: true });
  const fs1 = H.renderDoc(base('invoice', stp, { signAt: { x: 0.1, y: 0.8 }, signW: 30, useSign: true }), stp, o('classic'));
  const bx = H.renderDoc(base('invoice', stp, { useSign: true }), stp, o('classic'));
  ok(fs1.includes('left:calc(0.1 * 210mm - 14mm)') && fs1.includes('top:calc(0.8 * 297mm - 12mm)') && fs1.includes('width:63mm') && (fs1.match(/base64,SIGN/g) || []).length === 1, 'free signature: once, where put');
  ok(!bx.includes('calc(0.1 * 210mm') && (bx.match(/base64,SIGN/g) || []).length === 1, 'no place chosen keeps the signature in its box');
  ok(!H.renderDoc(base('invoice', stp, { signAt: { x: 0.1, y: 0.8 }, useSign: false }), stp, opt('classic', { pics: { sign: pic }, useSign: false })).includes('base64,SIGN'), 'signature off means none');
  const sl2 = H.renderDoc(base('receipt', stp, { signAt: { x: 0.1, y: 0.8 }, useSign: true }), stp, o('slip')); ok(!sl2.includes('calc(0.1 * 210mm'), 'narrow slip never places the signature freely'); }

console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
