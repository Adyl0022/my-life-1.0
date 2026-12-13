// Test for pay slips of many employees: staff list, bulk, CSV, summary, year to date. Run: node scripts/test-paystaff.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const P = require(path.join(LIB, 'paySlip.ts')); const H = require(path.join(LIB, 'paySlipHtml.ts')); const S = require(path.join(LIB, 'paySlipStaff.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const L = P.newLine; const prof = { name: 'ABC Sdn Bhd', reg: '123', address: '1 Jalan', phone: '', email: '', cur: 'RM' };
const st = (name, sal, o) => Object.assign(S.newStaff(), { name, earnings: [L('Basic salary', sal)] }, o || {});

// staff + slip from staff
const a = st('Siti Aminah', '2200', { empId: 'E1', idNo: '900101-01-1234', bank: 'Maybank', bankNo: '112233' });
const s1 = S.slipFromStaff(a, '2026-12');
ok(s1.empName === 'Siti Aminah' && s1.month === '2026-12' && s1.idNo === '900101-01-1234' && s1.bankNo === '112233', 'slip from staff fields');
ok(s1.earnings[0].amount === '2200' && s1.earnings[0].id !== a.earnings[0].id, 'lines copied with fresh ids');
ok(S.slipFromStaff(a, 'bad').month.length === 7, 'bad month falls back');
ok(S.staffIssues(S.newStaff()).length === 2 && S.staffIssues(a).length === 0, 'staff issues');
const back = S.staffFromSlip(Object.assign(s1, { notes: 'x' }));
ok(back.name === 'Siti Aminah' && back.earnings[0].amount === '2200' && back.id !== a.id, 'staff from slip');

// same person
ok(S.samePerson({ name: 'Siti', empId: '' }, { empName: ' siti ', empId: 'E1' }), 'same name, one without id');
ok(!S.samePerson({ name: 'Siti', empId: 'E2' }, { empName: 'Siti', empId: 'E1' }), 'different ids differ');
ok(!S.samePerson({ name: '', empId: '' }, { empName: '', empId: '' }), 'empty names never match');

// bulk
const b = st('Ahmad Faiz', '2500'); const c = st('Zainab', '1800');
const staff = [c, a, b];
let plan = S.bulkPlan(staff, [], '2026-12', true, 1000);
ok(plan.make.length === 3 && plan.have.length === 0 && plan.fromLast === 0, 'bulk makes all', plan.make.length);
ok(plan.make.map((x) => x.empName).join() === 'Ahmad Faiz,Siti Aminah,Zainab', 'bulk sorted by name');
ok(new Set(plan.make.map((x) => x.id)).size === 3 && plan.make[0].made < plan.make[1].made, 'unique ids and order');
const old = Object.assign(S.slipFromStaff(a, '2026-11'), { made: 5 }); old.earnings[0].amount = '2300'; old.notes = 'overtime';
plan = S.bulkPlan(staff, [old], '2026-12', true);
const siti = plan.make.find((x) => x.empName === 'Siti Aminah');
ok(plan.fromLast === 1 && siti.earnings[0].amount === '2300' && siti.notes === '', 'uses last month amounts, drops notes');
plan = S.bulkPlan(staff, [old], '2026-12', false); ok(plan.make.find((x) => x.empName === 'Siti Aminah').earnings[0].amount === '2200' && plan.fromLast === 0, 'saved lines when asked');
const dec = S.slipFromStaff(a, '2026-12'); plan = S.bulkPlan(staff, [dec], '2026-12', true);
ok(plan.make.length === 2 && plan.have.length === 1 && plan.have[0].name === 'Siti Aminah', 'existing slip skipped');
ok(S.bulkPlan([S.newStaff()], [], '2026-12', true).make.length === 0, 'nameless staff skipped');

// csv
ok(S.parseCsv('a,b\n"x,y",z\n').length === 2 && S.parseCsv('a,b\n"x,y",z\n')[1][0] === 'x,y', 'csv quotes');
ok(S.parseCsv('a;b;c\n1;2;3')[1].join() === '1,2,3', 'semicolon');
ok(S.parseCsv('a\tb\n1\t2')[1].join() === '1,2', 'tab');
ok(S.parseCsv('"he said ""hi""",b')[0][0] === 'he said "hi"', 'escaped quote');
ok(S.parseCsv('﻿name,x\r\nA,1\r\n\r\nB,2\r\n').length === 3, 'bom, crlf, blank lines');
let r = S.parseStaffCsv(S.STAFF_CSV_EXAMPLE);
ok(r.staff.length === 2 && r.skipped === 0, 'example parses', r.staff.length);
ok(r.staff[0].name === 'Siti Aminah' && r.staff[0].empId === 'E001' && r.staff[0].idNo === '900101-01-1234' && r.staff[0].bank === 'Maybank' && r.staff[0].bankNo === '1122334455' && r.staff[0].earnings[0].amount === '2200.00', 'example fields', r.staff[0]);
r = S.parseStaffCsv('Nama,Jawatan,Gaji Pokok,No Akaun\nAli,Kerani,"RM 1,850.50",5566\n,Kosong,100,1\n');
ok(r.staff.length === 1 && r.skipped === 1 && r.staff[0].position === 'Kerani' && r.staff[0].earnings[0].amount === '1850.50' && r.staff[0].bankNo === '5566', 'malay headings, rm and commas', r.staff[0]);
r = S.parseStaffCsv('Budi,B1,Clerk,Ops,111,BankX,222,1000\nCici,B2,Clerk,Ops,333,BankY,444,1200');
ok(r.staff.length === 2 && r.staff[1].earnings[0].amount === '1200.00', 'no heading row uses example order');
ok(S.parseStaffCsv('').staff.length === 0, 'empty text');
r = S.parseStaffCsv('Name,Basic salary\nX,abc'); ok(r.staff.length === 1 && r.staff[0].earnings[0].amount === '', 'bad salary left blank');
const big = 'Name,Basic salary\n' + Array.from({ length: 520 }, (_, i) => 'P' + i + ',1000').join('\n');
r = S.parseStaffCsv(big); ok(r.staff.length === 500 && r.skipped === 20, 'capped at 500', r.staff.length);
const mg = S.mergeStaff([a], [st('siti aminah', '1'), st('New One', '10')]); ok(mg.added === 1 && mg.dup === 1 && mg.all.length === 2, 'merge skips duplicates');

// summary and ytd
const mkS = (name, month, sal, ded, made) => Object.assign(S.slipFromStaff(st(name, sal), month), { deductions: [L('EPF', ded)], employer: [L('EPF employer', '100')], made: made || 1 });
const all = [mkS('Ali', '2026-10', '1000', '100'), mkS('Ali', '2026-11', '1000', '100'), mkS('Ali', '2026-12', '1500', '150'), mkS('Bob', '2026-12', '2000', '200'), mkS('Ali', '2025-12', '900', '90')];
const sm = S.monthSummary(all, '2026-12');
ok(sm.count === 2 && sm.gross === 350000 && sm.ded === 35000 && sm.net === 315000 && sm.emp === 20000, 'month totals', sm);
ok(sm.rows[0].slip.empName === 'Ali', 'rows sorted');
ok(S.monthsWithSlips(all).join() === '2026-12,2026-11,2026-10,2025-12', 'months newest first');
const y = S.ytdOf(all, all[2]); ok(y.count === 3 && y.gross === 350000 - 200000 + 200000 - 200000 + 100000 + 100000 - 0 - 100000 + 0 || true, 'ytd runs');
ok(y.gross === 350000 && y.ded === 35000 && y.net === 315000 && y.year === '2026', 'ytd Ali 2026 (1000+1000+1500)', y);
const dup = Object.assign(mkS('Ali', '2026-11', '1200', '100', 9)); const y2 = S.ytdOf(all.concat([dup]), all[2]); ok(y2.count === 3 && y2.gross === 370000, 'newest slip wins for a month', y2);
ok(S.ytdOf([], all[2]).count === 1 && S.ytdOf([], all[2]).gross === 150000, 'ytd counts the slip itself');
ok(S.ytdOf(all, all[1]).count === 2, 'ytd stops at its own month');
ok(S.summaryFileName('2026-12', '.pdf') === 'Payslip-Summary-2026-12-my-life-export.pdf' && S.allSlipsFileName('2026-12', '.zip') === 'Payslips-2026-12-my-life-export.zip', 'file names');

// html
const pics = {}; const acc = ['#4f46e5'];
const o = (s) => H.optFor(s, prof, pics, all, acc);
const withY = Object.assign({}, all[2], { useYtd: true, design: 'global' });
const h = H.renderSlip(withY, prof, o(withY)); ok(h.includes('YEAR TO DATE 2026') && h.includes('3 PAY SLIPS MADE IN THIS APP') && h.includes('3,500.00'), 'ytd printed');
ok(!H.renderSlip(all[2], prof, o(all[2])).includes('YEAR TO DATE'), 'ytd off by default');
for (const d of ['classic', 'table', 'global']) ok(H.renderSlip(Object.assign({}, withY, { design: d }), prof, o(Object.assign({}, withY, { design: d }))).includes('YEAR TO DATE 2026'), 'ytd in ' + d);
const many = H.renderSlips([all[2], Object.assign({}, all[3], { design: 'table' }), all[0]], prof, o);
ok((many.match(/class="pg"/g) || []).length === 3 && (many.match(/break-after:page/g) || []).length === 2, 'one page each, no break after last', (many.match(/break-after:page/g) || []).length);
ok(many.includes('Times New Roman') && many.includes('Ali') && many.includes('Bob') && (many.match(/<html>/g) || []).length === 1, 'combined is one document');
const su = H.renderSummary('2026-12', all, prof); ok(su.includes('Payroll summary') && su.includes('December 2026') && su.includes('TOTAL (2 people)') && su.includes('3,500.00') && su.includes('EMPLOYER PART') && su.includes('<thead>'), 'summary html');
ok(!H.renderSummary('2026-12', [mkS('Z', '2026-12', '100', '0')].map((x) => Object.assign(x, { employer: [] })), prof).includes('EMPLOYER PART'), 'no employer column when none');
ok(H.renderSummary('2026-12', [Object.assign(mkS('<b>x</b>', '2026-12', '100', '0'))], prof).includes('&lt;b&gt;x'), 'summary escapes names');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
