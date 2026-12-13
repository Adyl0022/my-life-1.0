// Tests for papers whose saved words were misread (slides, scans): noise is dropped and slides give an outline. Run: node scripts/test-askslides.js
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
const D = require(path.join(LIB, 'docAi.ts')); const B = require(path.join(LIB, 'askAnswer.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };

// lines read from a real slide PDF with a poor saved text layer
const BAD = ['Engin*ring des{:n ,n tlrc wera}l design fraau$&k.', 'DJJ4O T 73 ENGINEER.ING DESIGN', 'k="z/?4^<-ffi', 'HWB fccftoolDgy Eto[doll', 'RFEMI.x FYgl,HTilgN['];
const GOOD = ['Design concept and idea through innovative and creative thinking.', 'ENGINEERING DESIGN PROCESS', 'A process of devising a system, component or process to meet desired needs.', 'Bil. 2 Tahun 2025 menetapkan syarat baharu.', 'Hubungi support@myapp.test atau 03-1234 5678.', 'Jumlah bayaran: RM 1,250.00 sebelum 11 Dis 2026', 'Cost', 'Safety'];
BAD.forEach((l) => ok(D.noisyLine(l), 'noisy: ' + l));
GOOD.forEach((l) => ok(!D.noisyLine(l), 'clean: ' + l));
ok(D.textQuality('The design process starts with a need and ends with a tested prototype.') > 0.95, 'good sentence quality');
ok(D.textQuality(BAD.join('\n')) < 0.5, 'bad text quality', D.textQuality(BAD.join('\n')));
ok(D.denoise(BAD.concat(GOOD).join('\n')).split('\n').length === GOOD.length, 'denoise keeps only good lines');

const SLIDES = ['DESIGN', 'A plan or convention for the construction of an object or a system.', 'Is the human power to conceive, plan, and realize products', '', 'HISTORY OF DESIGN', 'People have been designing things for a long time', 'Trial and error', '', 'WHY DO WE DESIGN?', 'Safety', 'Cost', '', 'DESIGN CATEGORIES', 'Redesign: small changes in size, shape or material', 'Development: using existing design in a new place', '', 'ENGINEERING DESIGN PROCESS', '1. RECOGNITION OF NEEDS', 'The need to solve a problem or improve the situation', '', 'ENGINEERING DESIGN PROCESS', '2. PROBLEM STATEMENT', 'Gather information and do research to solve the problem', 'Engin*ring des{:n ,n tlrc wera}l design fraau$&k.'].join('\n');
const o = D.slideOutline(SLIDES, 10);
ok(o.length >= 6, 'slides give an outline', o.map((x) => x.head));
ok(o.some((x) => x.head === 'WHY DO WE DESIGN'), 'a heading with a question mark is kept');
ok(o.filter((x) => /^ENGINEERING DESIGN PROCESS$/.test(x.head)).length === 1, 'a repeated heading is listed once');
ok(!JSON.stringify(o).includes('fraau'), 'misread lines are not in the outline');
ok(D.slideOutline('Dear Mr Tan,\nThank you for your letter of 3 March. We have reviewed it and agree to the terms that you proposed, which are set out below.\nYours sincerely,\nLim', 10).length === 0, 'a letter is not slides');
const sum = B.buildSummary([{ name: 'slides.pdf', raw: SLIDES, text: SLIDES }], false);
ok(/Topics it covers/.test(sum) && /History of design/.test(sum) && !/fraau|des\{/.test(sum), 'summary of slides', sum);
const ex = B.buildExplain([{ name: 'slides.pdf', raw: SLIDES, text: SLIDES }], false);
ok(/Part by part/.test(ex) && !/fraau|des\{/.test(ex), 'explain slides', ex);
if (fs.existsSync('/tmp/slides.txt')) { const real = fs.readFileSync('/tmp/slides.txt', 'utf8').replace(/\f/g, '\n\n'); const s2 = B.buildSummary([{ name: 'ch1.pdf', raw: real, text: real }], false); ok(!/Engin\*ring|des\{|fraau/.test(s2), 'real slide text: no rubbish in summary'); console.log('--- real summary ---\n' + s2); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
