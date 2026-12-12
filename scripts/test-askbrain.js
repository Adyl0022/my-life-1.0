// Tests for the smarter Ask Documents: typos, small talk, off-topic questions, and the written answers. Run: node scripts/test-askbrain.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = {
  'react-native': { Platform: { OS: 'android' } },
  './documents': { scanPhoto: async () => null, guessType: () => '', readText: async () => '', validDate: (s) => !isNaN(new Date(s).getTime()), ymd: (d) => d, typeOf: () => '' },
  './docCats': { catKeyOf: () => '', findCat: () => null },
};
const origLoad = Module._load; const origResolve = Module._resolveFilename;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const A = require(path.join(LIB, 'askDocs.ts')); const B = require(path.join(LIB, 'askAnswer.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const kind = (q) => { const i = A.readIntent(q); return i.type === 'act' ? 'act:' + i.steps.map((s) => s.act).join('+') : i.type + (i.kind ? ':' + i.kind : ''); };

// typos
ok(A.fixTypos('Summmarize this document') === 'summarize this document'.replace('summarize', 'summarize') || A.fixTypos('Summmarize this document').toLowerCase().startsWith('summarize'), 'summmarize', A.fixTypos('Summmarize this document'));
['Summmarize this document', 'sumarize the document', 'summarise dis document', 'sumary of this paper', 'explan this document', 'explian this', 'ringkaskn dokumen ni', 'bandingkn dua dokumen', 'comapre these papers', 'extrct text', 'compres this file'].forEach((q) => {
  const k = kind(q); ok(/^(ask:(summary|explain|compare)|act:)/.test(k), 'typo understood: ' + q, k);
});
ok(kind('Summmarize this document') === 'ask:summary', 'summmarize is a summary', kind('Summmarize this document'));
ok(kind('explan this document') === 'ask:explain', 'explan is explain', kind('explan this document'));
ok(A.fixTypos('hello world') === 'hello world' && A.fixTypos('deposit') === 'deposit', 'normal words are left alone');
// small talk
ok(kind('hi') === 'chat:hello' && kind('Assalamualaikum') === 'chat:hello' && kind('terima kasih') === 'chat:thanks' && kind('what can you do') === 'chat:help' && kind('siapa awak') === 'chat:who' && kind('boleh buat apa') === 'chat:help', 'small talk');
// not about papers
['kesihatan saya macam mana', 'how is my health', 'what is the weather today', 'bagi resepi nasi goreng', 'waktu solat hari ini', 'berapa belanja saya hari ini'].forEach((q) => ok(kind(q) === 'general', 'general: ' + q, kind(q)));
['ringkaskan laporan kesihatan ini', 'summarise this health report', 'cari ubat dalam dokumen ini', 'what is the rent in the agreement'].forEach((q) => ok(kind(q) !== 'general', 'not general: ' + q, kind(q)));
// ideas all do something different
ok(A.IDEAS.length === 21, '21 ideas', A.IDEAS.length);
const ik = A.IDEAS.map((x) => kind(x.say)); console.log('ideas ->', ik.join(' | '));
ok(new Set(ik).size === 18 && ik.filter((k) => k === 'ask:ask').length === 4, 'every idea is a different function (the four quick answers share the question path)', ik);
ok(!ik.some((k) => k === 'unknown' || k === 'general'), 'every idea is understood', ik);
// find query cleaning
ok(A.cleanQuery('Find information in my PDF') === '' && A.cleanQuery('find the deposit') === 'deposit' && A.cleanQuery('cari tarikh tamat dalam dokumen ni') === 'tarikh tamat', 'cleanQuery', [A.cleanQuery('Find information in my PDF'), A.cleanQuery('find the deposit'), A.cleanQuery('cari tarikh tamat dalam dokumen ni')]);

// answers
const doc = { name: 'Tenancy.pdf', text: [
  'TENANCY AGREEMENT', 'This agreement is made on 1 January 2026 between Ali bin Abu (the landlord) and Siti binti Ahmad (the tenant).',
  'The rent is RM 1,200 per month, payable on the first day of each month.', 'The tenant pays a security deposit of RM 2,400.', 'This agreement ends on 31 December 2026.',
  'The tenant must keep the house clean and report damage within seven days.', 'Contact the landlord at ali@example.com or +60123456789 for any problem.' ].join('\n') };
const sum = B.buildSummary([doc], false); const exp = B.buildExplain([doc], false);
ok(sum !== exp && /Main points/.test(sum) && /In simple words/.test(exp) && /What it says, in order/.test(exp), 'summary and explain are different', [sum.slice(0, 60), exp.slice(0, 60)]);
ok(/Key facts/.test(sum) && /RM/.test(sum), 'summary has facts', sum);
const f1 = B.buildFind([doc], 'Find information in my PDF', false); ok(/What do you want to find/.test(f1), 'generic find asks what to find', f1);
const f2 = B.buildFind([doc], 'find the deposit', false); ok(/Found "deposit"/.test(f2) && /Line 4/.test(f2), 'find shows the line', f2);
const f3 = B.buildFind([doc], 'cari gajah', true); ok(/Tiada "gajah"/.test(f3), 'find none (Malay)', f3);
const d1 = B.buildDirect([doc], 'when does it end?', false); ok(d1 && /31/.test(d1.text) || d1 && /2026-12-31/.test(d1.text), 'when -> end date', d1);
const d2 = B.buildDirect([doc], 'how much is the deposit', false); ok(d2 && /RM/.test(d2.text), 'money', d2);
const d3 = B.buildDirect([doc], 'siapa nak dihubungi', true); ok(d3 && /ali@example.com/.test(d3.text) && /Emel/.test(d3.text), 'contact (Malay)', d3);
const d4 = B.buildDirect([doc], 'what kind of document is this', false); ok(d4 && /legal paper/.test(d4.text), 'type', d4);
ok(B.buildDirect([doc], 'tell me about the garden', false) === null, 'no direct answer when not a fact question');
ok(/My Life Assistant/.test(B.outOfScope(false)) && /My Life Assistant/.test(B.outOfScope(true)), 'redirect text');

// a checklist (numbered checks, OK / Not OK boxes, names to sign) is told as a checklist, not as odd lines, and one stray word does not name it
const CL = ['CITY COUNCIL', '', 'PLAN PREVENTIVE MAINTENANCE (WATER PUMP)', 'Location :', 'Date :', 'Time :', 'OK Not OK REMARKS', 'A. ELECTRICAL PANEL', '1', 'Visual checking for any abnormality', '2', 'To de-dust and wipe clean the panel', '3', 'Check timer', 'B. COLD WATER PUMP', '1', 'Check the nozzle', '2', 'Check the pump suction and discharge', '3', 'Check the mechanical seal', '4', 'To check the Bearing', 'Checked By : Verified By :', 'AHMAD BIN ALI', 'Supervisor', 'DATE :'].join('\n');
const cdoc = { name: 'pump.pdf', text: CL };
const cs = B.buildSummary([cdoc], false);
ok(/checklist/.test(cs) && /About 7 checks in 2 parts/.test(cs) && /A\. ELECTRICAL PANEL \(3\)/.test(cs) && /B\. COLD WATER PUMP \(4\)/.test(cs), 'checklist summary', cs);
ok(!/medical/.test(cs) && /Checked By/.test(cs) && /AHMAD BIN ALI/.test(cs) && /Location/.test(cs), 'checklist is not medical; sign-off and fields shown', cs);
ok(/CITY COUNCIL · PLAN PREVENTIVE MAINTENANCE/.test(cs), 'the title joins the first capital lines', cs);
ok(/checklist form/.test(B.buildExplain([cdoc], false)) && /OK or Not OK/.test(B.buildExplain([cdoc], false)), 'checklist explain');
const cc = B.buildDirect([cdoc], 'how many items are there?', false); ok(cc && /About 7 checks in 2 parts/.test(cc.text), 'count question', cc);
const cw = B.buildDirect([cdoc], 'who signed it?', false); ok(cw && /AHMAD BIN ALI/.test(cw.text) && /Checked By/.test(cw.text), 'who question', cw);
const cn = B.buildDirect([cdoc], 'when does it end?', false); ok(cn && /did not find an end date/.test(cn.text), 'no dates: a plain answer, not the Assistant redirect', cn);
ok(B.typeOf('Water pump suction and discharge. ' + 'x '.repeat(600), false) === '', 'one stray word in a long paper does not name its type');
ok(A.readIntent('export to txt').steps[0].act === 'text' && A.readIntent('save as text file').steps[0].act === 'text' && A.readIntent('ke txt').steps[0].act === 'text', 'export to text is understood');
ok(A.readIntent('make a powerpoint').steps[0].act === 'toppt' && A.readIntent('make a word document').steps[0].act === 'toword' && A.readIntent('make an excel file').steps[0].act === 'toexcel', 'make a Word / PowerPoint / Excel file is understood');
ok(A.readIntent('find a word').steps === undefined, 'find a word stays a find');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
