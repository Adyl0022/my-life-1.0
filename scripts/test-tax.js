// Logic tests for the Tax Centre (src/lib/tax) and the fixed legacy relief summary, with made-up records.
// Nothing is read from or written to the app. Run: node scripts/test-tax.js
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const Module = require('module');

const LIB = path.join(__dirname, '..', 'src', 'lib');
const STUB = path.join(__dirname, '.store-stub.js');
fs.writeFileSync(STUB, 'exports.useStored = () => [null, () => {}, true, true];\n');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  if (req === './store' && parent && parent.filename.endsWith('region.ts')) return STUB;
  if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) {
    const f = path.join(path.dirname(parent.filename), req + '.ts');
    if (fs.existsSync(f)) return f;
  }
  return origResolve.call(this, req, parent, ...rest);
};
require.extensions['.ts'] = (m, filename) => {
  const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } });
  m._compile(out.outputText, filename);
};
const E = require(path.join(LIB, 'tax', 'engine.ts'));
const R = require(path.join(LIB, 'tax', 'registry.ts'));
const P = require(path.join(LIB, 'tax', 'profile.ts'));
const Rep = require(path.join(LIB, 'tax', 'report.ts'));
const Cv = require(path.join(LIB, 'tax', 'currency.ts'));
const T = require(path.join(LIB, 'tax', 'types.ts'));
const Legacy = require(path.join(LIB, 'taxRelief.ts'));

let pass = 0, fail = 0; const done = [];
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log('FAIL: ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); } };
const scen = (n, t, fn) => { const f0 = fail; fn(); done.push([n, t, fail === f0]); };
let id = 1;
const rec = (fx, o = {}) => ({ id: id++, title: o.title || 'Rec', kind: 'Receipt', photos: o.nophoto ? [] : ['file:///p.jpg'], fx });
const inc = (fx, o = {}) => ({ id: id++, title: o.title || 'EA 2025', kind: o.kind || 'EA form', photos: o.nophoto ? [] : ['file:///e.jpg'], fx });
const Q = 'I checked, it qualifies', NQ = 'I checked, it does not qualify', NC = 'Not checked yet', PR = 'Needs professional review';
const MY = R.packOf('MY');

scen(1, 'Malaysia tax profile', () => {
  ok(MY.currency === 'MYR' && MY.yearOf('2025-07-01') === '2025', 'MY calendar year');
  const y = MY.year('2025'); ok(y.status === 'partial' && y.ruleVersion === 'MY-YA2025-2', 'MY YA2025 partial with version', y.status);
  ok(y.categories.find((c) => c.key === 'zakat').treatment === 'rebate', 'Zakat is a rebate');
  ok(y.categories.find((c) => c.key === 'gift_approved').treatment === 'deduction', 'Approved donation is a deduction');
  ok(y.categories.find((c) => c.key === 'lifestyle').limit === 2500, 'Lifestyle limit 2500');
});
scen(2, 'Country other than Malaysia', () => {
  const gb = R.packOf('GB'); ok(gb.currency === 'GBP' && gb.year('2025').label.includes('2025'), 'GB pack', gb.year('2025').label);
  const r = E.review([inc({ gross: '40000', pcb: '6000', payer: 'Acme', docDate: '2025-06-01', taxCc: 'GB', cur: 'GBP' }, { kind: 'P60' })], gb, '2025', 'MY');
  ok(r.totals.income === 40000 && r.totals.withheld === 6000 && r.currency === 'GBP', 'GB income totals', r.totals);
});
scen(3, 'Record management only', () => {
  const us = R.packOf('US'); const r = E.review([rec({ amount: '100', pdate: '2025-03-01', relief: 'Medical', elig: Q, taxCc: 'US', cur: 'USD' })], us, '2025', 'MY');
  ok(r.support === 'record' && r.totals.relief === 0 && r.lines.length === 0, 'No claim worked out', r.support);
  ok(r.hints.some((h) => /not worked out/.test(h)), 'Says claims are not worked out');
  const xx = R.packOf('ZZ', 'Zedland', 'ZZD'); ok(xx.year(xx.yearOf('2025-01-01')).status === 'none', 'Unknown country: not yet supported');
});
scen(4, 'Different tax years', () => {
  const d = [rec({ amount: '500', pdate: '2025-05-01', taxCat: 'lifestyle', elig: Q }), rec({ amount: '700', pdate: '2024-05-01', taxCat: 'lifestyle', elig: Q })];
  ok(E.review(d, MY, '2025', 'MY').totals.relief === 500, '2025 only');
  ok(E.review(d, MY, '2024', 'MY').receipts.length === 1, '2024 separate');
  ok(E.review([rec({ amount: '1', pdate: '2024-12-31', year: '2025', taxCat: 'lifestyle', elig: Q })], MY, '2025', 'MY').receipts.length === 1, 'Typed year wins over date');
});
scen(5, 'Tax year not January to December', () => {
  const gb = R.packOf('GB'), au = R.packOf('AU'), sg = R.packOf('SG');
  ok(gb.yearOf('2025-04-05') === '2024' && gb.yearOf('2025-04-06') === '2025', 'UK splits on 6 April');
  ok(au.yearOf('2025-06-30') === '2024' && au.yearOf('2025-07-01') === '2025', 'AU splits on 1 July');
  ok(sg.yearOf('2025-03-01') === '2026', 'SG YA is the year after income');
  const y = gb.year('2025'); ok(y.start === '2025-04-06' && y.end === '2026-04-05', 'UK year dates', [y.start, y.end]);
});
scen(6, 'Resident and non-resident', () => {
  const d = MY.residency.decide;
  ok(d({ days: 200 }).status === 'resident', '200 days resident');
  ok(d({ days: 100 }).status !== 'resident', '100 days not resident');
  ok(d({ days: 100, linked182: true }).status === 'review', 'Linked days need review');
  ok(d({}).status === 'unknown', 'No answers unknown');
  ok(d({ days: 250, dualResident: true }).status === 'resident' && /closer look/.test(d({ days: 250, dualResident: true }).note), '182+ days still resident, with a note when dual resident');
  ok(d({ days: 100, dualResident: true }).status === 'review', 'Fewer days and dual resident needs review');
  ok(d({ days: 365 }).status === 'resident' && d({ days: 365, movedThisYear: false }).status === 'resident', 'Whole year is resident');
});
scen(7, 'Income from two countries', () => {
  const d = [inc({ gross: '60000', payer: 'MY Co', docDate: '2025-12-31' }), inc({ gross: '10000', payer: 'SG Co', docDate: '2025-06-01', srcCc: 'SG', cur: 'SGD', fxRate: '3.30', fxDate: '2025-06-01', fxSrc: 'BNM' }, { kind: 'Other income document' })];
  const r = E.review(d, MY, '2025', 'MY');
  ok(r.totals.income === 93000 && r.totals.incomeForeign === 33000, 'Foreign income converted and flagged', r.totals);
  ok(r.totals.incomeByCur.SGD === 10000 && r.totals.incomeByCur.MYR === 60000, 'Original currencies kept', r.totals.incomeByCur);
  const gbR = E.review(d, R.packOf('GB'), '2025', 'MY'); ok(gbR.income.length === 0, 'Records of MY profile do not leak into GB');
});
scen(8, 'Foreign currency', () => {
  const c = Cv.convert(100, 'USD', 'MYR', {}); ok(c.converted === null && c.method === 'missing', 'No rate, no conversion', c);
  const s = Cv.convert(100, 'MYR', 'MYR', {}); ok(s.converted === 100 && s.method === 'same', 'Same currency');
});
scen(9, 'Manual exchange rate', () => {
  const c = Cv.convert(100, 'USD', 'MYR', { fxRate: '4.5', fxDate: '2025-01-02', fxSrc: 'My bank' });
  ok(c.converted === 450 && c.method === 'manual' && c.rate === 4.5 && c.rateDate === '2025-01-02' && c.rateSource === 'My bank', 'Manual rate kept with date and source', c);
});
scen(10, 'Missing exchange rate', () => {
  const r = E.review([rec({ amount: '100', cur: 'USD', pdate: '2025-02-02', taxCat: 'lifestyle', elig: Q })], MY, '2025', 'MY');
  ok(r.totals.relief === 0 && r.receipts[0].issues.includes('needs-rate') && r.totals.needsRate === 1, 'Not counted, flagged', r.receipts[0].issues);
});
scen(11, 'Eligible, unverified and ineligible receipts', () => {
  const d = [rec({ amount: '100', pdate: '2025-01-01', taxCat: 'lifestyle', elig: Q }), rec({ amount: '200', pdate: '2025-01-02', taxCat: 'lifestyle', elig: NC }), rec({ amount: '300', pdate: '2025-01-03', taxCat: 'lifestyle', elig: NQ }), rec({ amount: '400', pdate: '2025-01-04', taxCat: 'lifestyle', elig: PR }), rec({ amount: '50', pdate: '2025-01-05', taxCat: 'lifestyle' })];
  const r = E.review(d, MY, '2025', 'MY');
  ok(r.totals.relief === 100, 'Only confirmed counted', r.totals.relief);
  ok(r.totals.pending === 650, 'Unverified and review are pending', r.totals.pending);
  ok(r.totals.ineligible === 1 && r.totals.awaiting === 3, 'Counts by status', [r.totals.ineligible, r.totals.awaiting]);
});
scen(12, 'Duplicate receipt', () => {
  const a = { merchant: 'Kedai Buku', amount: '80.00', pdate: '2025-03-03', receiptNo: 'A1', taxCat: 'lifestyle', elig: Q };
  const r = E.review([rec(a), rec({ ...a }), rec({ ...a, receiptNo: 'A2' })], MY, '2025', 'MY');
  ok(r.totals.duplicates === 1 && r.totals.relief === 160, 'Counted once, other receipt number counts', r.totals);
  const r2 = E.review([rec({ ...a, elig: NQ }), rec({ ...a })], MY, '2025', 'MY');
  ok(r2.totals.duplicates === 0 && r2.totals.relief === 80, 'A not-eligible copy does not hide the confirmed one', r2.totals);
});
scen(13, 'Limits, sub-limits and combined limits', () => {
  const d = [rec({ amount: '3000', pdate: '2025-01-01', taxCat: 'lifestyle', elig: Q }), // limit 2500
    rec({ amount: '9000', pdate: '2025-02-01', taxCat: 'med_serious', elig: Q }), rec({ amount: '1500', pdate: '2025-02-02', taxCat: 'med_dental', elig: Q }), rec({ amount: '800', pdate: '2025-02-03', taxCat: 'med_check', elig: Q }),
    rec({ amount: '5000', pdate: '2025-03-01', taxCat: 'epf_mand', elig: Q }), rec({ amount: '1000', pdate: '2025-03-02', taxCat: 'life_ins', elig: Q }),
    rec({ amount: '900', pdate: '2025-04-01', taxCat: 'zakat', elig: Q })];
  const r = E.review(d, MY, '2025', 'MY'); const L = (k) => r.lines.find((l) => l.key === k) || {};
  ok(L('lifestyle').allowed === 2500 && L('lifestyle').remaining === 0, 'Lifestyle capped', L('lifestyle'));
  ok(L('med_dental').allowed === 1000, 'Dental sub-limit 1000', L('med_dental'));
  ok(L('med_serious').allowed === 10000, 'Medical parent caps itself + subs', L('med_serious'));
  const g = r.groups.find((x) => x.key === 'MED'); ok(g && g.used === 10800, 'Medical group used before cap', g);
  ok(L('epf_mand').allowed === 4000 && L('life_epf').allowed === 5000, 'EPF sub-limit and parent', [L('epf_mand').allowed, L('life_epf').allowed]);
  ok(r.totals.relief === 2500 + 10000 + 5000, 'Relief total with group cap', r.totals.relief);
  ok(r.totals.rebate === 900 && r.totals.relief !== 0, 'Zakat in rebates, not reliefs', r.totals.rebate);
  ok(L('med_check').remaining === 0, 'Shared medical limit used up, nothing left on check-ups', L('med_check'));
  const g2 = E.review([rec({ amount: '2000', pdate: '2025-01-01', taxCat: 'gift_approved', elig: Q }), inc({ gross: '10000', payer: 'X', docDate: '2025-12-31' })], MY, '2025', 'MY');
  ok(g2.totals.deduction === 2000 && g2.hints.some((h) => /10%/.test(h)), 'Donation is a deduction with 10% warning', g2.hints);
});
scen(14, 'Incomplete income records', () => {
  const r = E.review([inc({ docDate: '2025-12-31' }), rec({ pdate: '2025-02-02', taxCat: 'lifestyle', elig: Q }), rec({ amount: '10', pdate: '2025-02-02', elig: Q })], MY, '2025', 'MY');
  ok(r.income[0].issues.includes('no-amount') && r.income[0].issues.includes('no-payer'), 'Income gaps flagged');
  ok(r.totals.incomplete === 3 && r.totals.relief === 0, 'Incomplete not counted', r.totals.incomplete);
});
scen(15, 'Missing supporting documents', () => {
  const r = E.review([rec({ amount: '10', pdate: '2025-02-02', taxCat: 'lifestyle', elig: Q }, { nophoto: true }), inc({ gross: '1', payer: 'X', docDate: '2025-01-01' }, { nophoto: true })], MY, '2025', 'MY');
  ok(r.totals.missingDocs === 2 && r.totals.relief === 10, 'Flagged but still counted', r.totals);
  ok(E.review([inc({ gross: '1', payer: 'X', docDate: '2025-01-01', incCat: 'employment' }, { kind: 'Other income document' })], MY, '2025', 'MY').hints.some((h) => /EA or EC/.test(h)), 'Missing EA form hint');
});
scen(16, 'Multiple tax profiles', () => {
  let s = T.TAX_EMPTY; s = P.addProfile(s, { cc: 'MY', residence: 'MY', displayCur: 'MYR', kind: 'employee' }, 1); s = P.addProfile(s, { cc: 'sg', residence: 'SG', displayCur: 'SGD', kind: 'both' }, 2);
  ok(s.profiles.length === 2 && s.active === 'SG', 'Two profiles, newest active');
  s = P.addProfile(s, { cc: 'MY', residence: 'MY', displayCur: 'MYR', kind: 'self' }, 3); ok(s.profiles.length === 2 && s.active === 'MY', 'No duplicate profile');
  s = P.saveResidency(s, 'MY', '2025', { days: 200 }, MY); ok(s.profiles.find((p) => p.id === 'MY').res['2025'].out.status === 'resident', 'Residency saved per year');
  s = P.removeProfile(s, 'MY'); ok(s.profiles.length === 1 && s.active === 'SG', 'Remove keeps the other');
});
scen(17, 'Historical tax rules', () => {
  const y24 = MY.year('2024'); ok(y24.status === 'record' && y24.categories.every((c) => c.limit == null), 'Unloaded year has no invented limits');
  const y26 = MY.year('2026'); ok(y26.categories.every((c) => c.limit == null) && y26.ruleVersion !== MY.year('2025').ruleVersion, 'YA2026 no unverified limits, own version');
  const r = E.review([rec({ amount: '3000', pdate: '2026-01-01', taxCat: 'lifestyle', elig: Q })], MY, '2026', 'MY'); ok(r.hints.some((h) => /not confirmed/.test(h)), 'Warns limits not confirmed');
  ok(r.trace.ruleVersion === 'MY-YA2026-0' && r.trace.cc === 'MY', 'Trace carries version');
});
const big = [];
for (let i = 0; i < 3000; i++) big.push(rec({ merchant: 'Shop ' + i, amount: String(10 + (i % 50)), pdate: '2025-' + String(1 + (i % 12)).padStart(2, '0') + '-15', taxCat: i % 3 ? 'lifestyle' : 'med_check', elig: i % 4 ? Q : NC }));
const rBig = E.review(big, MY, '2025', 'MY');
scen(18, 'PDF export (HTML content)', () => {
  const h = Rep.taxSummaryHtml(rBig, { profileName: 'Malaysia profile', residency: 'Likely resident', made: '2026-12-09', retention: MY.retention.text, authority: MY.authority.t });
  ok(/Annual Tax Summary/.test(h) && h.includes('MY-YA2025-2') && h.includes('Partially supported') && /not a tax return/.test(h), 'Has title, version, status, disclaimer');
  ok(/size:A4/.test(h) && /page-break-inside:avoid/.test(h), 'A4 and rows kept whole');
  const x = Rep.taxSummaryHtml(E.review([rec({ merchant: '<script>x</script>', amount: '1', pdate: '2025-01-01', taxCat: 'lifestyle' })], MY, '2025', 'MY'), { profileName: 'a', residency: 'b', made: 'c', retention: 'd', authority: 'e' });
  ok(!x.includes('<script>'), 'Text is escaped');
});
scen(19, 'CSV export', () => {
  const kinds = Rep.CSV_KINDS.map((k) => k.k); ok(kinds.length === 6 && kinds.includes('payments'), 'Six CSV reports incl. tax payment');
  kinds.forEach((k) => { const c = Rep.taxCsv(rBig, k, 'P'); ok(c.charCodeAt(0) === 0xfeff && c.includes('Rule version') && c.split('\r\n')[0].includes('Tax year'), 'CSV ' + k + ' header'); });
  const c = Rep.taxCsv(E.review([rec({ merchant: 'A, "B"', amount: '1', pdate: '2025-01-01', taxCat: 'lifestyle', elig: Q })], MY, '2025', 'MY'), 'receipts', 'P');
  ok(c.includes('"A, ""B"""'), 'Commas and quotes quoted');
  const pc = Rep.taxCsv(E.review([inc({ gross: '5000', pcb: '300', payer: 'X', docDate: '2025-01-01' })], MY, '2025', 'MY'), 'payments', 'P');
  ok(/300\.00/.test(pc) && !/Total/.test(pc), 'Tax payment row, no total row', pc.slice(-90));
  ok(pc.split('\r\n')[0].startsWith('\ufeffTax year,Country'), 'One header row first, nothing above it');
  ok(Rep.taxCsv(E.review([rec({ merchant: '=HYPERLINK("x")', amount: '1', pdate: '2025-01-01', taxCat: 'lifestyle' })], MY, '2025', 'MY'), 'receipts', 'P').includes("'=HYPERLINK"), 'Formula text is neutralised');
});
scen(20, 'Legacy Tax Records', () => {
  const old = [rec({ amount: '500', pdate: '2025-05-05', relief: 'Lifestyle', elig: Q }), rec({ amount: '400', pdate: '2025-05-06', relief: 'Medical and health', elig: Q }), rec({ amount: '100', pdate: '2025-05-07', relief: 'Zakat', elig: Q })];
  const r = E.review(old, MY, '2025', 'MY');
  ok(r.receipts.every((x) => x.cat), 'Old group names map', r.receipts.map((x) => x.cat));
  ok(r.receipts[1].issues.includes('vague-category') && r.totals.rebate === 100, 'Vague flagged; zakat rebate');
  ok(r.receipts.every((x) => ['Not checked yet', Q, NQ].includes(E.STATUS_VALUE[x.status]) || x.status === 'review'), 'Statuses map back to saved words');
  const L = Legacy.summarise([rec({ amount: '100', pdate: '2025-01-01', relief: 'Lifestyle', elig: NC }), rec({ amount: '50', pdate: '2025-01-01', relief: 'Lifestyle', elig: Q }), rec({ amount: '70', pdate: '2025-01-01', relief: 'Lifestyle' })], '2025', {});
  ok(L.total === 50 && L.unchecked === 2 && L.uncheckedAmt === 170, 'Legacy summary counts confirmed only', L);
  ok(Object.isFrozen(old) || old[0].fx.elig === Q, 'Records not changed');
});
scen(21, 'Empty Tax Centre', () => {
  const r = E.review([], MY, '2025', 'MY'); ok(r.receipts.length === 0 && r.totals.income === 0 && r.lines.length === 0, 'Empty review works');
  ok(P.activeProfile(T.TAX_EMPTY) === null, 'No profile');
  ok(Rep.taxCsv(r, 'income', 'P').length > 10 && /Nothing recorded/.test(Rep.taxSummaryHtml(r, { profileName: 'a', residency: 'b', made: 'c', retention: 'd', authority: 'e' })), 'Empty exports work');
});
scen(22, 'No internet / OCR unavailable', () => {
  const r = E.review([rec({ merchant: 'Typed by hand', amount: '20', pdate: '2025-01-01', taxCat: 'lifestyle', elig: Q })], MY, '2025', 'MY');
  ok(r.totals.relief === 20, 'Hand-typed receipts work without OCR');
  const src = ['engine.ts', 'report.ts', 'currency.ts', 'registry.ts', 'profile.ts'].map((f) => fs.readFileSync(path.join(LIB, 'tax', f), 'utf8')).join('\n');
  ok(!/fetch\(|XMLHttpRequest|supabase|openai/i.test(src), 'Engine makes no network calls');
});
scen(23, 'User access isolation (local only)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'tax-centre.tsx'), 'utf8');
  ok(!/supabase|fetch\(/i.test(src) && src.includes("'ml_tax_profiles'") === false && src.includes('TAX_KEY'), 'Screen reads local store only');
  ok(P.TAX_KEY === 'ml_tax_profiles', 'Own storage key');
});
scen(24, 'Large numbers of receipts', () => {
  const t0 = Date.now(); const r = E.review(big, MY, '2025', 'MY'); const ms = Date.now() - t0;
  ok(r.receipts.length === 3000 && ms < 1500, '3000 receipts reviewed quickly', ms);
  ok(r.lines.find((l) => l.key === 'lifestyle').allowed === 2500, 'Cap still right');
});

scen(25, 'Search, Assistant, What\'s new, Terms and Privacy mention Tax Centre', () => {
  const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const legal = rd('src/lib/legal.ts'); const grab = (name) => { const b = legal.split('export const ' + name)[1].split('];')[0]; return [...b.matchAll(/\{ h: '((?:[^'\\]|\\.)*)', p: '((?:[^'\\]|\\.)*)' \}/g)].map((m) => [m[1], m[2]]); };
  ok(grab('PRIVACY').length === grab('PRIVACY_MS').length && grab('TERMS').length === grab('TERMS_MS').length, 'English and Malay have the same number of sections');
  ok(grab('PRIVACY').some(([h, p]) => h === 'Tax Centre' && /in your account backup/.test(p) && !/are not synced/.test(p)), 'Privacy (EN) says the profile is in the account backup');
  ok(grab('PRIVACY_MS').some(([h, p]) => h === 'Tax Centre' && /dalam sandaran akaun anda/.test(p) && !/tidak di-sync/.test(p)), 'Privacy (BM) says the same');
  ok(grab('TERMS').some(([h, p]) => /Tax Centre/.test(p) && /not a tax agent/.test(p)), 'Terms (EN) has the tax disclaimer');
  ok(grab('TERMS_MS').some(([h, p]) => /Tax Centre/.test(p) && /bukan ejen cukai/.test(p)), 'Terms (BM) has the tax disclaimer');
  ok(grab('WHATS_NEW').some(([h]) => h === 'Tax Centre'), "What's new has a Tax Centre section");
  ok(/version: ([3-9]|\d{2,}),/.test(legal), 'Policy version raised because the wording changed');
  const sync = rd('src/lib/sync.ts'); ok(/'ml_tax_profiles'/.test(sync), 'Profile key is synced');
  const lg = rd('src/lib/legal.ts'); const taxSecs = lg.split('\n').filter((l) => /h: 'Tax Centre'/.test(l) && /residency answers|jawapan residensi/.test(l));
  ok(taxSecs.length >= 2 && taxSecs.every((l) => !/are not synced|tidak di-sync|saved on this phone only|disimpan di telefon ini sahaja/.test(l.split('Laporan')[0].split('A report')[0])), 'Privacy (EN and BM) no longer says the profile stays on the phone only');
  ok(/account backup/.test(taxSecs.join('')) && /sandaran akaun/.test(taxSecs.join('')), 'Privacy says the profile is in the account backup');
  const idx = rd('src/data/searchIndex.ts'); ok(/"t": "Tax Centre"/.test(idx) && /TaxCentre\.dc\.html/.test(idx), 'Search has a Tax Centre entry');
  ok(/'TaxCentre\.dc\.html': '\/tax-centre'/.test(rd('src/lib/routes.ts')), 'Search and voice open /tax-centre');
  ok(fs.existsSync(path.join(__dirname, '..', 'src', 'app', 'tax-centre.tsx')), 'Route file exists');
  const br = rd('src/lib/assistantBrain.ts'); ok(/Open Tax Centre/.test(br) && /tax centre/.test(br) && !/standard limits of the 2026/.test(br), 'Assistant explains Tax Centre and drops the old 2026 claim');
  ok(/Tax Centre/.test(rd('public/privacy.html')), 'Website privacy page rebuilt with Tax Centre');
});

scen(26, 'Tax estimate (YA 2025 rates, rebate, PCB)', () => {
  const Es = require(path.join(LIB, 'tax', 'estimate.ts')); const rules = MY.year('2025').rates;
  ok(!!rules && MY.year('2026').rates === undefined, 'Rates only on the checked year');
  const at = (ci) => Es.taxOn(ci, rules);
  ok(at(5000) === 0 && at(20000) === 150 && at(35000) === 600 && at(50000) === 1500 && at(70000) === 3700, 'Band tops 5k-70k', [at(5000), at(20000), at(35000), at(50000), at(70000)]);
  ok(at(100000) === 9400 && at(400000) === 84400 && at(600000) === 136400 && at(2000000) === 528400, 'Band tops 100k-2m');
  ok(at(48000) === 1380 && at(2100000) === 558400, 'Between bands', [at(48000), at(2100000)]);
  ok(Es.topRate(48000, rules) === 0.06 && Es.topRate(3000, rules) === 0, 'Top rate');
  const one = (gross, pcb, extra = []) => { const docs = [inc({ year: '2025', gross: String(gross), pcb: String(pcb), incCat: 'employment', docDate: '2025-12-31' }), ...extra]; const rv = E.review(docs, MY, '2025', 'MY'); return Es.estimate(rv, rules, { resident: true }); };
  const a = one(60000, 4000);
  ok(a.ok && a.reliefTotal === 9000 && a.chargeable === 51000 && a.taxBefore === 1610 && a.rebate === 0 && a.balance === 1610 - 4000, 'RM60,000 salary: chargeable, tax, PCB balance', a);
  const b = one(44000, 0);
  ok(b.ok && b.chargeable === 35000 && b.rebate === 400 && b.taxDue === 200, 'Rebate applies at exactly RM35,000', b);
  const c = one(44001, 0);
  ok(c.ok && c.chargeable === 35001 && c.rebate === 0 && c.taxDue === 600.06, 'No rebate one ringgit over the line (a cliff)', c);
  ok(c.tips.some((t) => /rebate/.test(t)), 'Cliff tip appears when close to the line');
  const d = one(12000, 100);
  ok(d.ok && d.chargeable === 3000 && d.taxDue === 0 && d.balance === -100, 'Low income: no tax, PCB is a refund', d);
  const noRes = Es.estimate(E.review([inc({ year: '2025', gross: '60000', incCat: 'employment', docDate: '2025-12-31' })], MY, '2025', 'MY'), rules, { resident: null });
  ok(!noRes.ok, 'No estimate without residency');
  ok(!Es.estimate(E.review([], MY, '2025', 'MY'), rules, { resident: true }).ok, 'No estimate without income');
  const e0 = E.review([inc({ year: '2026', gross: '60000', incCat: 'employment', docDate: '2026-12-31' })], MY, '2026', 'MY');
  ok(!Es.estimate(e0, MY.year('2026').rates, { resident: true }).ok, 'No estimate for a year without checked rates');
  const rv = E.review([inc({ year: '2025', gross: '60000', incCat: 'employment', docDate: '2025-12-31' })], MY, '2025', 'MY');
  const sp = Es.estimate(rv, rules, { resident: true, sit: { spouseNoIncome: true, kidsUnder18: 2 } });
  ok(sp.ok && sp.reliefTotal === 9000 + 4000 + 4000 && sp.chargeable === 43000, 'Situation reliefs add up', sp.ok && sp.reliefTotal);
  const rent = Es.estimate(E.review([inc({ year: '2025', gross: '60000', incCat: 'rental', docDate: '2025-12-31' })], MY, '2025', 'MY'), rules, { resident: true });
  ok(rent.ok && rent.rough && rent.warnings.length > 0, 'Non-salary income is flagged as rough');
});

scen(27, 'Keep until, audit pack', () => {
  const K = require(path.join(LIB, 'tax', 'keep.ts')); const now = new Date(2026, 11, 11);
  const a = K.keepUntil('2025', now); ok(a && a.until === '2033-12-31' && a.ifFiledIn === null && K.keepLine(a) === 'Keep until 31 Dec 2033', 'YA 2025 filed in 2026: keep until 31 Dec 2033', a);
  const b = K.keepUntil('2026', now); ok(b && b.until === '2034-12-31' && b.ifFiledIn === 2027 && /if you file in 2027/.test(K.keepLine(b)), 'YA 2026 is conditional on the filing year', b);
  ok(K.keepUntil('', now) === null && K.keepUntil('25', now) === null, 'No line without a clear year');
  const d = [rec({ year: '2025', merchant: 'Guardian', amount: '86.40', relief: 'Medical', taxCat: 'med_check', elig: Q, pdate: '2025-11-12' }, { title: 'Guardian' }), rec({ year: '2025', merchant: 'NoPic', amount: '20.00', relief: 'Medical', taxCat: 'med_check', elig: Q, pdate: '2025-11-13' }, { title: 'NoPic', nophoto: true }), rec({ year: '2025', merchant: 'Maybe', amount: '9.00', taxCat: 'med_check', elig: NC, pdate: '2025-11-14' }, { title: 'Maybe' })];
  const rv = E.review(d, MY, '2025', 'MY'); const html = Rep.taxAuditHtml(rv, { [d[0].id]: 'data:image/jpeg;base64,AAAA' }, { profileName: 'MY', made: '2026-12-11' });
  ok(/Audit pack/.test(html) && html.includes('data:image/jpeg;base64,AAAA') && html.includes('Guardian'), 'Audit pack shows the confirmed receipt with its photo');
  ok(!html.includes('Maybe'), 'A receipt you did not confirm is not listed');
  ok(/No proof saved/.test(html) && html.includes('NoPic'), 'A confirmed receipt without a photo is listed as no proof saved');
  ok(/not a tax return/.test(html), 'Audit pack says it is not a tax return');
});

scen(28, 'Other countries: reminders and audit pack', () => {
  const Rm = require(path.join(LIB, 'tax', 'remind.ts')); const now = new Date(2026, 11, 11, 9, 0);
  const my = Rm.yearEndReminders('MY', now); const d = (x) => x.at.getFullYear() + '-' + String(x.at.getMonth() + 1).padStart(2, '0') + '-' + String(x.at.getDate()).padStart(2, '0');
  ok(my.some((x) => x.id === 'taxrem-2026-20' && d(x) === '2026-12-20') && !my.some((x) => x.id === 'taxrem-2026-1'), 'MY keeps the 20 December reminder and skips the 1 December one already past', my.map((x) => x.id + ' ' + d(x)));
  ok(my.some((x) => x.id === 'taxrem-2027-1' && /year is almost over/.test(x.body)), 'MY keeps its original words');
  const gb = Rm.yearEndReminders('GB', now); ok(gb.some((x) => d(x) === '2027-03-06') && gb.some((x) => d(x) === '2027-03-25') && !gb.some((x) => /-12-/.test(d(x))), 'GB is reminded before 5 April, not in December', gb.map(d));
  ok(gb.every((x) => /2026-27|2027-28/.test(x.title)) && /5 Apr 2027/.test(gb[0].body), 'GB words name the tax year and its end date', gb[0]);
  const au = Rm.yearEndReminders('AU', now); ok(au.some((x) => d(x) === '2027-05-31') && au.some((x) => d(x) === '2027-06-19'), 'AU is reminded before 30 June', au.map(d));
  const sg = Rm.yearEndReminders('SG', now); ok(sg.length > 0 && sg.every((x) => x.at.getTime() > now.getTime()), 'SG has only future reminders');
  ok(Rm.yearEndReminders('ZZ', now).some((x) => x.id.startsWith('taxrem-')), 'A country without a pack still gets calendar-year reminders');
  const GBp = R.packOf('GB'); const rvG = E.review([rec({ year: '2025', merchant: 'Boots', amount: '12.00', pdate: '2026-01-03', taxCc: 'GB' }, { title: 'Boots' })], GBp, '2025', 'GB');
  const html = Rep.taxAuditHtml(rvG, {}, { profileName: 'GB', made: '2026-12-11' });
  ok(/Boots/.test(html) && /no tax rules loaded/.test(html) && !/you confirmed/.test(html), 'Records-only country: receipts listed as saved, nothing claimed as checked', html.slice(0, 80));
});

scen(29, 'Bad dates, undated receipts and audit parts', () => {
  const at = Date.UTC(2025, 5, 15);
  const nodate = { ...rec({ merchant: 'No date shop', amount: '10', taxCat: 'lifestyle', elig: Q }), at };
  const typo = rec({ merchant: 'Typo date', amount: '10', pdate: '2025-13-45', taxCat: 'lifestyle', elig: Q });
  const feb30 = rec({ merchant: 'Feb thirty', amount: '10', pdate: '2025-02-30', taxCat: 'lifestyle', elig: Q });
  const good = rec({ merchant: 'Good', amount: '10', pdate: '2025-02-28', taxCat: 'lifestyle', elig: Q });
  const r = E.review([nodate, typo, feb30, good], MY, '2025', 'MY');
  const by = (m) => r.receipts.find((x) => x.title === m);
  ok(by('No date shop') && by('No date shop').issues.includes('no-date') && !by('No date shop').counted, 'A receipt with no date stays in the year it was saved and is not counted');
  ok(by('Typo date').issues.includes('no-date') && !by('Typo date').counted, 'A date such as 2025-13-45 is treated as no date');
  ok(by('Feb thirty').issues.includes('no-date') && !by('Feb thirty').counted, 'A date such as 2025-02-30 is treated as no date');
  ok(by('Good').counted && r.totals.relief === 10, 'A real date is still counted');
  ok(Legacy.docYear({ ...nodate, at }) === '2025', 'Tax Records also keeps an undated receipt in its saved year');
  const many = []; for (let i = 0; i < 5; i++) many.push(rec({ merchant: 'M' + i, amount: '1', pdate: '2025-03-0' + (i + 1), taxCat: 'lifestyle', elig: Q }));
  const rm = E.review(many, MY, '2025', 'MY'); const ids = rm.receipts.map((x) => x.id);
  const h = Rep.taxAuditHtml(rm, {}, { profileName: 'p', made: 'm', only: ids.slice(2, 4), part: { n: 2, of: 3, from: 3, to: 4, total: 5 } });
  ok(/Part 2 of 3/.test(h) && /M2/.test(h) && /M3/.test(h) && !/M0/.test(h) && !/M4/.test(h), 'An audit pack part lists only its own receipts');
});

console.log('\nScenario results:'); done.forEach(([n, t, g]) => console.log((g ? 'PASS ' : 'FAIL ') + String(n).padStart(2) + '. ' + t));
console.log('\n' + pass + ' checks passed, ' + fail + ' failed');
fs.unlinkSync(STUB);
process.exit(fail ? 1 : 0);
