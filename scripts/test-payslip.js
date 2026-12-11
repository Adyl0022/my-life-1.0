// Test for pay slips. Run: node scripts/test-payslip.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const P = require(path.join(LIB, 'paySlip.ts')); const H = require(path.join(LIB, 'paySlipHtml.ts')); const B = require(path.join(LIB, 'bizDocs.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const mk = (o) => Object.assign(P.newSlip(), { empName: 'Siti Aminah', month: '2026-12' }, o || {});
const L = P.newLine;
ok(P.periodText('2026-12') === 'December 2026' && P.periodText('2026-01') === 'January 2026' && P.periodText('x') === 'x' && P.periodText('') === '', 'period text');
ok(P.shiftMonth('2026-12', 1) === '2027-01' && P.shiftMonth('2026-01', -1) === '2025-12' && P.shiftMonth('2026-05', 1) === '2026-06' && /^\d{4}-\d{2}$/.test(P.shiftMonth('bad', 1)), 'month shifting');
ok(P.validMonth('2026-12') && !P.validMonth('2026-13') && !P.validMonth('2026-00') && !P.validMonth('') && !P.validMonth('26-12'), 'month check');
const s0 = P.newSlip(); ok(s0.earnings.length === 1 && s0.earnings[0].label === 'Basic salary' && s0.deductions.length === 4 && s0.employer.length === 3, 'a new slip has the usual lines');
ok(new Set([...s0.earnings, ...s0.deductions, ...s0.employer].map((l) => l.id)).size === 8, 'every line has its own id');
ok(P.calcSlip(s0).gross === 0 && P.calcSlip(s0).net === 0, 'empty slip is zero');
const a = mk({ earnings: [L('Basic salary', '3,000.00'), L('Allowance', '250.50')], deductions: [L('EPF (employee)', '', '11'), L('SOCSO (employee)', '14.75'), L('EIS (employee)', '5.90')], employer: [L('EPF (employer)', '', '13')] });
const t = P.calcSlip(a); ok(t.gross === 325050, 'gross', t); ok(t.ded === Math.round(325050 * 0.11) + 1475 + 590, 'deductions use the typed percent', t); ok(t.net === t.gross - t.ded && t.emp === Math.round(325050 * 0.13), 'net and employer');
ok(P.lineCents(L('x', '10', '5'), 100000) === 5000 && P.lineCents(L('x', '10', ''), 100000) === 1000 && P.lineCents(L('x', '', '0'), 100000) === 0 && P.lineCents(L('x', 'abc'), 100) === 0, 'line value: percent wins, else amount');
ok(P.lineCents(L('x', '', '8.5'), 333333) === Math.round(333333 * 0.085), 'half percent rounds', P.lineCents(L('x', '', '8.5'), 333333));
ok(P.usedLines([L('A', '0'), L('', '5'), L('C', '')], 0).length === 1 && P.usedLines([L('', '5')], 0)[0].label === 'Other', 'only lines with money are used');
ok(P.usedLines([L('Basic', '100', '50')], 10000, false)[0].c === 10000, 'earnings ignore a percent');
ok(P.slipIssues(mk({ empName: ' ' })).length >= 1 && P.slipIssues(mk({ earnings: [L('Basic salary', '1000')] })).length === 0, 'issues: needs a name and some pay');
ok(P.slipIssues(mk({ earnings: [L('B', '100')], deductions: [L('x', '200')] })).some((x) => /more than/.test(x)) && P.slipIssues(mk({ month: '2026-13', earnings: [L('B', '1')] })).some((x) => /month/.test(x)), 'issues: negative net and bad month');
ok(P.slipIssues(mk({ earnings: [L('B', '1')], payDate: '2026-02-30' })).some((x) => /pay date/.test(x)), 'issues: bad pay date');
const nx = P.nextSlip(a); ok(nx.month === '2027-01' && nx.id !== a.id && nx.payDate === '' && nx.earnings[1].amount === '250.50' && nx.deductions[0].pct === '11' && nx.earnings[0].id !== a.earnings[0].id && P.calcSlip(nx).net === P.calcSlip(a).net, 'next month copies lines');
const rp = P.recentPeople([mk({ empName: 'Ali', made: 1 }), mk({ empName: 'ali ', made: 5 }), mk({ empName: 'Bob', made: 3 }), mk({ empName: '', made: 9 })]); ok(rp.length === 2 && rp[0].made === 5 && rp[1].empName === 'Bob', 'recent people are unique, newest first');
ok(P.searchSlips([a, mk({ empName: 'Bob', empId: 'E7', month: '2026-11' })], 'nov').length === 1 && P.searchSlips([a], 'siti').length === 1 && P.searchSlips([a], '').length === 1 && P.searchSlips([a], 'zzz').length === 0, 'search by name, id or month');
ok(P.slipFileName(mk({ empName: 'Siti A/B <x>' }), '.pdf') === 'Payslip-Siti-A-B-x-2026-12-my-life-export.pdf' && P.slipFileName(mk({ empName: '' }), '.png') === 'Payslip-employee-2026-12-my-life-export.png', 'file name');
// render
const prof = B.mergeProfile({ name: 'Kedai <Ahmad> & Co', reg: '202001012345', cur: 'RM', address: '12 Jalan', stamp: { shape: 'round', color: '#1d3fbf', top: 'K', mid: '', bottom: '' } });
for (const des of ['classic', 'table', 'global']) {
  const h = H.renderSlip(mk({ empId: 'E<1>', notes: 'Thanks\nline2', earnings: a.earnings, deductions: a.deductions, employer: a.employer, payDate: '2026-12-28', useStamp: true }), prof, { design: des, accent: '#4f46e5', pics: {}, useSign: false, useStamp: true });
  ok(/payslip/i.test(h) && /December 2026/.test(h) && /NETT? PAY/.test(h) && /3,250.50/.test(h) && /Kedai &lt;Ahmad&gt; &amp; Co/.test(h) && !/<Ahmad>/.test(h) && /E&lt;1&gt;/.test(h), des + ' renders safely with the right numbers');
  ok(/EPF \(employee\)/.test(h) && /11%/.test(h) && /EPF \(employer\)/.test(h) && /Thanks<br>line2/.test(h) && /28 Dec 2026/.test(h), des + ' shows lines, percent, employer part, notes, pay date');
  ok(/data:image\/svg\+xml/.test(h) && !/data:image\/svg\+xml/.test(H.renderSlip(mk({ earnings: a.earnings }), prof, { design: des, accent: '#4f46e5', pics: {}, useSign: false, useStamp: false })), des + ' prints the stamp only when on');
  ok(!/EMPLOYER CONTRIBUTIONS/.test(H.renderSlip(mk({ earnings: a.earnings }), prof, { design: des, accent: '#4f46e5', pics: {}, useSign: false, useStamp: false })) && /EMPLOYER CONTRIBUTIONS/.test(h), des + ' hides an empty employer part');
}
const bare = H.renderSlip(mk({ earnings: [L('Basic salary', '1000')] }), B.mergeProfile({ name: 'Solo' }), { design: 'classic', accent: '#4f46e5', pics: {}, useSign: false, useStamp: false });
ok(!/EMPLOYER CONTRIBUTIONS/.test(bare) && !/EMPLOYEE ID|Employee ID/.test(bare) && /1,000.00/.test(bare), 'blank fields are not printed');
ok(/background:#?[0-9a-f]+/i.test(H.renderSlip(a, prof, { design: 'global', accent: 'red;"><script>', pics: {}, useSign: false, useStamp: false })) && !/<script>/.test(H.renderSlip(a, prof, { design: 'global', accent: 'red;"><script>', pics: {}, useSign: false, useStamp: false })), 'bad accent colour cannot add markup');
ok(P.designOf('modern') === 'global' && P.designOf('table') === 'table' && P.designOf('global') === 'global' && P.designOf('classic') === 'classic' && P.designOf(undefined) === 'classic' && P.designOf('zzz') === 'classic', 'old modern slips open as Global');
ok(JSON.stringify(P.monthEnds('2026-12')) === JSON.stringify({ from: '2026-12-01', to: '2026-12-31' }) && P.monthEnds('2024-02').to === '2024-02-29' && P.monthEnds('2026-02').to === '2026-02-28' && P.monthEnds('x') === null, 'first and last day of a month');
const full2 = mk({ idNo: '900101-14-5566', bank: 'Maybank', bankNo: '5123 4567', empId: 'E-1', dept: 'Ops', position: 'Cashier', payDate: '2026-12-28', earnings: a.earnings, deductions: a.deductions });
for (const des of ['classic', 'table', 'global']) { const h = H.renderSlip(full2, prof, { design: des, accent: '#4f46e5', pics: {}, useSign: false, useStamp: false }); ok(/900101-14-5566/.test(h) && /Maybank/.test(h) && /5123 4567/.test(h) && /Cashier/.test(h), des + ' prints IC, bank, account and position'); }
const tb = H.renderSlip(full2, prof, { design: 'table', accent: '#4f46e5', pics: {}, useSign: false, useStamp: false });
ok(/DESCRIPTION/.test(tb) && /EARNINGS/.test(tb) && /DEDUCTIONS/.test(tb) && /TOTAL EARNINGS/.test(tb) && /TOTAL DEDUCTIONS/.test(tb) && /NETT PAY/.test(tb) && /Payslip For/.test(tb) && /Times New Roman/.test(tb), 'table design has its headings and serif font');
ok(/padding:9px 14px;padding-top:12px;padding-bottom:12px;border-bottom:1px solid #000/.test(tb), 'table heading row has room above its line');
const gl = H.renderSlip(full2, prof, { design: 'global', accent: '#4f46e5', pics: {}, useSign: false, useStamp: false });
ok(/GROSS PAY/.test(gl) && /TOTAL DEDUCTIONS/.test(gl) && /NET PAY/.test(gl) && /1 Dec 2026 \u2013 31 Dec 2026/.test(gl) && /AMOUNT \(RM\)/.test(gl), 'global design has its summary, period range and currency heading');

// the stamp placed anywhere on the first page
{ const a0 = mk({ earnings: [{ id: 'e1', label: 'Basic', amount: '3000' }], useStamp: true }); const fo = (more) => ({ design: 'classic', accent: '#4f46e5', pics: {}, useSign: false, useStamp: true }, Object.assign({ design: 'classic', accent: '#4f46e5', pics: {}, useSign: false, useStamp: true }, more || {}));
  const hf = H.renderSlip(a0, prof, fo({ stampAt: { x: 0.1, y: 0.3 }, stampW: 14 })); const hb = H.renderSlip(a0, prof, fo());
  ok(hf.includes('<body style="position:relative"><img') && hf.includes('left:calc(0.1 * 210mm - 14mm)') && hf.includes('width:29.4mm') && (hf.match(/data:image\/svg\+xml/g) || []).length === 1 && (hb.match(/data:image\/svg\+xml/g) || []).length === 1 && hb.includes('right:2px;bottom:4px'), 'pay slip: stamp placed or in the box');
  const many = H.renderSlips([a0, a0], prof, () => fo({ stampAt: { x: 0.1, y: 0.3 } })); ok(!many.includes('calc(0.1 * 210mm') && (many.match(/data:image\/svg\+xml/g) || []).length === 2, 'many slips in one PDF keep the box place'); }

// the signature placed anywhere on the first page
{ const a0 = mk({ earnings: [{ id: 'e1', label: 'Basic', amount: '3000' }] }); const fo = (more) => Object.assign({ design: 'classic', accent: '#4f46e5', pics: { sign: 'data:image/png;base64,SIGN' }, useSign: true, useStamp: false }, more || {});
  const hf = H.renderSlip(a0, prof, fo({ signAt: { x: 0.15, y: 0.7 }, signW: 15 })); const hb = H.renderSlip(a0, prof, fo());
  ok(hf.includes('left:calc(0.15 * 210mm - 14mm)') && hf.includes('width:31.5mm') && (hf.match(/base64,SIGN/g) || []).length === 1 && (hb.match(/base64,SIGN/g) || []).length === 1 && !hb.includes('calc(0.15 * 210mm'), 'free signature on a pay slip');
  const many = H.renderSlips([a0, a0], prof, () => fo({ signAt: { x: 0.15, y: 0.7 } })); ok(!many.includes('calc(0.15 * 210mm') && (many.match(/base64,SIGN/g) || []).length === 2, 'many slips keep the signature in the box'); }

console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
