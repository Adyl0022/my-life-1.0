// Test for letters (templates in English and Malay, layout). Run: node scripts/test-letter.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const Lt = require(path.join(LIB, 'letter.ts')); const LH = require(path.join(LIB, 'letterHtml.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const F = (x) => (x === 'ms' || x === 'my' ? 'my' : 'intl');
const mk = (kind, lang0, f, o) => Object.assign(Lt.newLetter(kind, F(lang0)), { name: 'Siti Aminah', idNo: '900101-01-1234', address: '12 Jalan Maju\n50000 Kuala Lumpur', phone: '012-345 6789', email: 's@mail.com', date: '2026-12-11', toName: 'Encik Tan', toTitle: 'HR Manager', toOrg: 'ABC Sdn Bhd', toAddr: '1 Jalan Kerja' }, o || {}, { f: Object.assign({}, Lt.newLetter(kind, F(lang0)).f, f) });
const bad = (s) => /undefined|null|NaN|\[object|\$\{/.test(s);

// dates
ok(Lt.dateText('2026-12-11', 'en') === '11 December 2026' && Lt.dateText('2026-12-11', 'ms') === '11 Disember 2026' && Lt.dateText('2026-03-01', 'ms') === '1 Mac 2026', 'date text');
ok(Lt.dateText('bad', 'en') === 'bad' && Lt.dateText('', 'en') === '', 'bad date left alone');
ok(Lt.daysBetween('2026-12-01', '2026-12-03') === 3 && Lt.daysBetween('2026-12-01', '') === 1 && Lt.daysBetween('2026-12-01', '2026-12-01') === 1 && Lt.daysBetween('2026-12-05', '2026-12-01') === 0 && Lt.daysBetween('', '2026-12-01') === 0, 'days between');
ok(Lt.daysBetween('2026-12-30', '2027-01-02') === 4 && Lt.daysBetween('2028-02-28', '2028-03-01') === 3, 'days across month, year and leap day');

// every kind, both languages: filled, no placeholders left, subject in capitals
const facts = {
  resign: { position: 'Sales Executive', lastDay: '2027-01-31', reason: 'to continue my studies.' },
  leave: { type: 'Sick leave', from: '2026-12-15', to: '2026-12-17', reason: 'fever', mc: 'MC attached', contact: '012-345 6789' },
  complaint: { about: 'late delivery of order 12345', when: '2026-12-01', details: 'My parcel came 10 days late.\n\nNobody answered my calls.', tried: 'called customer service on 3 December', want: 'refund the delivery fee' },
  refund: { item: 'wireless headphones', bought: '2026-11-20', orderNo: 'INV-889', amount: 'RM 129.00', why: 'The left side does not work.', method: 'my Maybank account' },
  cancel: { service: 'fibre internet plan', accNo: 'AC-555', from: '2027-01-01', why: 'I am moving house' },
  job: { position: 'Sales Executive', source: 'JobStreet', exp: 'Three years in retail sales.\n\nGood with customers.', why: 'I want to grow in a bigger team', start: '2027-02-01' },
  reference: { person: 'Ali Bin Abu', role: 'Sales Executive', rel: 'my team member', period: 'January 2021 to June 2024', strengths: 'He is reliable and learns fast.', level: 'Highly recommend', myRole: 'Sales Manager, ABC Sdn Bhd' },
  verify: { emp: 'Ali Bin Abu', empId: '880808-08-8888', position: 'Sales Executive', since: '2021-01-04', status: 'Currently employed', salary: 'RM 3,500', purpose: 'a bank loan application' },
  notice: { role: 'The tenant', action: 'End the tenancy', property: '5 Jalan Sewa, 50000 Kuala Lumpur', date: '2027-03-31', deposit: 'Ask for my deposit back' },
  residence: { person: 'Ali Bin Abu', personId: '880808-08-8888', resAddr: '5 Jalan Sewa\n50000 Kuala Lumpur', since: '2022-05-01', rel: 'my tenant', purpose: 'opening a bank account' },
  payment: { tone: 'Friendly reminder', for: 'invoice INV-123 for web design work', amount: 'RM 1,500.00', due: '2026-11-30', payBy: '2026-12-20', method: 'bank transfer to the account on the invoice' },
  quote: { item: '20 office chairs', details: 'Black, with arms.', needBy: '2027-01-15' },
  permission: { person: 'Ali Bin Abu', personId: '880808-08-8888', what: 'collect my parcel from the post office', on: '2026-12-14', reason: 'I am at work' },
  appeal: { about: 'the scholarship decision', refNo: 'SCH/22/1', decided: '2026-11-30', situation: 'My family income changed this year.', want: 'look at my application again' },
  invite: { guest: 'John Smith', passport: 'X1234567', rel: 'my friend', purpose: 'Family visit', place: 'Kuala Lumpur', from: '2027-02-01', to: '2027-02-14', stay: 'at my home', costs: 'I will pay for their stay' },
};
const KS = Object.keys(facts); const alt = { notice: { role: 'The landlord', action: 'Renew the tenancy', term: '12 months', rent: 'RM 1,200' }, payment: { tone: 'Final reminder' }, verify: { status: 'No longer employed', until: '2026-10-31' }, invite: { costs: 'We share the costs' }, reference: { level: 'Recommend' } };
for (const k of KS.concat(Object.keys(alt).map((x) => x + '#2'))) for (const lang of ['en', 'ms']) {
  const l = k.endsWith('#2') ? mk(k.slice(0, -2), lang, Object.assign({}, facts[k.slice(0, -2)], alt[k.slice(0, -2)])) : mk(k, lang, facts[k]); const all = [Lt.subjectOf(l), Lt.salutation(l), Lt.closing(l)].concat(Lt.bodyOf(l)).join('\n');
  ok(!bad(all), l.kind + ' ' + lang + ' no placeholders', all.match(/.{20}(undefined|null|NaN).{10}/));
  ok(Lt.subjectOf(l) === Lt.subjectOf(l).toUpperCase() && Lt.subjectOf(l).length > 12, l.kind + ' ' + lang + ' subject', Lt.subjectOf(l));
  ok(Lt.bodyOf(l).length >= 3 && Lt.bodyOf(l).every((p) => p.trim()), l.kind + ' ' + lang + ' paragraphs');
  ok(!/\.\./.test(all.replace(/…/g, '')) && !/ \./.test(all) && !/, ,/.test(all), l.kind + ' ' + lang + ' tidy punctuation', all.match(/.{15}(\.\.| \.|, ,).{5}/));
  ok(Lt.letterIssues(l).length === 0, l.kind + ' ' + lang + ' ready', Lt.letterIssues(l));
}
// language really switches
ok(Lt.bodyOf(mk('resign', 'ms', facts.resign)).join(' ').includes('meletakkan jawatan') && Lt.bodyOf(mk('resign', 'en', facts.resign)).join(' ').includes('resign from my position'), 'resign wording by language');
ok(Lt.bodyOf(mk('resign', 'ms', facts.resign))[0].startsWith('Dengan segala hormatnya saya merujuk') && Lt.closing(mk('resign', 'ms', facts.resign)) === 'Yang benar,' && Lt.salutation(mk('resign', 'ms', {})) === 'Tuan/Puan,', 'malay closing and greeting');
ok(Lt.salutation(mk('resign', 'en', {})) === 'Dear Encik Tan,' && Lt.closing(mk('resign', 'en', {})) === 'Yours sincerely,', 'english greeting with a name');
const anon = mk('resign', 'en', facts.resign, { toName: '' }); ok(Lt.salutation(anon) === 'Dear Sir or Madam,' && Lt.closing(anon) === 'Yours faithfully,', 'english greeting with no name');
// details
const r = Lt.bodyOf(mk('resign', 'en', facts.resign)); ok(r[0].includes('Sales Executive') && r[0].includes('ABC Sdn Bhd') && r[0].includes('31 January 2027'), 'resign facts');
ok(r.some((p) => p.includes('The reason for my decision is to continue my studies.')), 'reason trailing dot not doubled');
ok(!Lt.bodyOf(mk('resign', 'en', { position: 'Clerk' })).join(' ').includes('reason'), 'no reason, no sentence');
const lv = Lt.bodyOf(mk('leave', 'en', facts.leave)); ok(lv[0].includes('sick leave from 15 December 2026 to 17 December 2026 (3 days)'), 'leave range and days', lv[0]);
ok(lv.some((p) => p.includes('medical certificate')) && lv.some((p) => p.includes('012-345 6789')), 'leave mc and phone');
ok(Lt.bodyOf(mk('leave', 'en', { type: 'Annual leave', from: '2026-12-15' }))[0] === 'I would like to apply for annual leave on 15 December 2026 (1 day).', 'one day leave', Lt.bodyOf(mk('leave', 'en', { type: 'Annual leave', from: '2026-12-15' }))[0]);
ok(Lt.bodyOf(mk('leave', 'en', { type: 'Annual leave', from: '2026-12-15', to: '2026-12-19', days: '3' }))[0].includes('(3 days)'), 'typed days win over counted');
ok(!Lt.bodyOf(mk('leave', 'en', { type: 'Annual leave', from: '2026-12-15' })).some((p) => p.includes('medical')), 'no mc on annual leave');
ok(Lt.bodyOf(mk('leave', 'ms', { type: 'Annual leave', from: '2026-12-15', to: '2026-12-16' }))[1] === 'Saya ingin memohon cuti tahunan dari 15 Disember 2026 hingga 16 Disember 2026 (2 hari).', 'malay leave', Lt.bodyOf(mk('leave', 'ms', { type: 'Annual leave', from: '2026-12-15', to: '2026-12-16' }))[1]);
ok(Lt.subjectOf(mk('leave', 'en', { type: 'Other', typeOther: 'Compassionate leave', from: '2026-12-15' })) === 'APPLICATION FOR COMPASSIONATE LEAVE' && Lt.subjectOf(mk('leave', 'ms', { type: 'Annual leave', from: '2026-12-15' })) === 'PERMOHONAN CUTI TAHUNAN', 'leave subjects');
const cp = Lt.bodyOf(mk('complaint', 'en', facts.complaint)); ok(cp.includes('My parcel came 10 days late.') && cp.includes('Nobody answered my calls.'), 'complaint details kept paragraph by paragraph');
ok(cp.some((p) => p === 'To settle this matter, I ask that you refund the delivery fee.'), 'complaint ask');
const rf = Lt.bodyOf(mk('refund', 'en', facts.refund)); ok(rf[0].includes('INV-889') && rf[0].includes('RM 129.00') && rf[0].includes('20 November 2026') && rf.some((p) => p.startsWith('The reason is: The left side')), 'refund facts');
ok(Lt.bodyOf(mk('refund', 'en', { item: 'a lamp', why: 'broken' })).some((p) => p.includes('the way I paid')) && rf.some((p) => p.includes('my Maybank account')), 'refund method');
ok(Lt.bodyOf(mk('cancel', 'en', facts.cancel))[0] === 'I would like to cancel my fibre internet plan (account or reference number AC-555), from 1 January 2027.', 'cancel first line', Lt.bodyOf(mk('cancel', 'en', facts.cancel))[0]);
ok(Lt.subjectOf(mk('complaint', 'en', { about: 'x'.repeat(200) })).length < 105, 'long subject cut');

// custom text, issues, copy, search, names
const c = mk('resign', 'en', facts.resign); ok(Lt.textOf(c).join() === Lt.bodyOf(c).join() && Lt.templateText(c).includes('\n\n'), 'template text by default');
c.custom = 'My own first paragraph.\n\nMy second one.'; ok(Lt.textOf(c).length === 2 && Lt.textOf(c)[0] === 'My own first paragraph.', 'own wording wins');
const none = Lt.newLetter('resign'); const is = Lt.letterIssues(none); ok(is.length >= 3 && is.some((x) => x.includes('name')) && is.some((x) => x.includes('who the letter is for')) && is.some((x) => x.includes('position')), 'issues of an empty letter', is);
ok(Lt.letterIssues(mk('leave', 'en', { type: 'Annual leave', from: '2026-12-20', to: '2026-12-10' })).some((x) => x.includes('before')), 'leave dates the wrong way');
ok(Lt.letterIssues(mk('leave', 'en', { type: 'Other', from: '2026-12-20' })).some((x) => x.includes('name of the leave')), 'other leave needs a name');
ok(!Lt.visible(mk('leave', 'en', { type: 'Annual leave' })).some((d) => d.k === 'mc' || d.k === 'typeOther') && Lt.visible(mk('leave', 'en', { type: 'Sick leave' })).some((d) => d.k === 'mc'), 'fields shown by leave type');
const cp2 = Lt.copyLetter(c); ok(cp2.id !== c.id && cp2.custom === c.custom && cp2.f !== c.f && cp2.f.position === 'Sales Executive', 'copy');
ok(Lt.searchLetters([c], 'resign').length === 1 && Lt.searchLetters([c], 'zzz').length === 0, 'search');
ok(Lt.letterFileName(c, '.pdf') === 'Letter-Resignation-Siti-Aminah-2026-12-11-my-life-export.pdf' && Lt.letterFileName(mk('cancel', 'en', {}, { name: '' }), '.pdf').startsWith('Letter-Cancel-a-service-me-'), 'file names', Lt.letterFileName(c, '.pdf'));
ok(Lt.formatOf('intl') === 'intl' && Lt.formatOf('x') === 'my' && Lt.formatOf() === 'my' && Lt.langOf({ format: 'intl' }) === 'en' && Lt.langOf({ format: 'my' }) === 'ms' && Lt.FORMATS.length === 2, 'format names');

// html
const h = LH.renderLetter(mk('resign', 'en', facts.resign), { useSign: false });
ok(h.includes('Siti Aminah') && h.includes('11 December 2026') && h.includes('Encik Tan') && h.includes('HR Manager') && h.includes('ABC Sdn Bhd') && h.includes('Dear Encik Tan,') && h.includes('RESIGNATION FROM THE POSITION OF SALES EXECUTIVE') && h.includes('Yours sincerely,') && h.includes('IC / Passport No.: 900101-01-1234'), 'formal html');
const SGN = 'data:image/png;base64,SIGN';
const hb2 = LH.renderLetter(mk('resign', 'en', facts.resign, { layout: 'block' }), { useSign: false });
ok(h.includes('Times New Roman') && !h.includes('Rujukan') && !h.includes('Kepada') && h.includes('Yours sincerely,') && !hb2.includes('text-align:justify'), 'international block is full block, serif, English only');
ok(h.includes('>1.</div>') && h.includes('Date: ') && !h.includes('Tarikh') && !h.includes('Sekian'), 'English Standard has numbered paragraphs like the Malay one');
ok(Lt.layoutsFor('intl').map((x) => x.k).join() === 'std,block,semi', 'English offers all three layouts');
const hs = LH.renderLetter(mk('resign', 'en', facts.resign), { useSign: true, sign: SGN });
ok(/width:55mm;border-bottom:1px solid #000/.test(hs) && !/width:55mm;border-bottom/.test(h), 'a short line under the signature only when a signature is used');
for (const lo of ['std', 'block', 'semi']) for (const lg of ['en', 'ms']) ok(/width:55mm;border-bottom/.test(LH.renderLetter(mk('resign', lg, facts.resign, { layout: lo }), { useSign: true, sign: SGN })), 'signature line in ' + lg + ' ' + lo);
const hm = LH.renderLetter(mk('resign', 'ms', facts.resign, { ref: 'HR/2026/1', encl: 'Surat sokongan', cc: 'Jabatan Kewangan' }), { useSign: false });
ok(hm.includes('Rujukan Kami : HR/2026/1') && hm.includes('Tarikh : 11 Disember 2026') && hm.includes('Tuan/Puan,') && hm.includes('Sekian, terima kasih.') && hm.includes('Yang benar,') && hm.includes('>1.<') && hm.includes('>2.<') && hm.includes('Lampiran:') && hm.includes('Salinan kepada:') && hm.includes('11 Disember 2026') && hm.includes('No. K/P atau Pasport:'), 'surat rasmi html');
ok(LH.renderLetter(mk('resign', 'en', facts.resign), { useSign: true, sign: 'data:image/png;base64,AAA' }).includes('data:image/png;base64,AAA'), 'signature printed when on');
ok(!LH.renderLetter(mk('resign', 'en', facts.resign), { useSign: true }).includes('<img'), 'no picture when none');
ok(LH.renderLetter(mk('complaint', 'en', { about: '<script>x</script>', details: 'a & b', want: 'y' }, { name: '<b>Me</b>' }), { useSign: false }).includes('&lt;script&gt;') && !LH.renderLetter(mk('complaint', 'en', { about: '<script>x</script>', details: 'a', want: 'y' }), { useSign: false }).includes('<script>'), 'escapes text');

// the list of kinds
ok(Lt.KINDS.length === 15 && new Set(Lt.KINDS.map((x) => x.k)).size === 15 && Lt.KINDS.every((x) => Lt.GROUPS.includes(x.grp)) && Lt.GROUPS.every((g) => Lt.KINDS.some((x) => x.grp === g)), 'kinds are unique and grouped');
ok(Lt.KINDS.every((x) => new Set(x.fields.map((d) => d.k)).size === x.fields.length && x.fields.some((d) => d.need)), 'field keys unique, each kind has a needed field');
ok(Lt.newLetter('notice').f.role === 'The tenant' && Lt.newLetter('notice').f.action === 'End the tenancy' && Lt.newLetter('leave').f.type === 'Annual leave' && Lt.newLetter('leave').f.mc === undefined && Lt.newLetter('payment').f.tone === 'Friendly reminder', 'pick defaults');
const any = mk('reference', 'en', facts.reference, { toName: '', toTitle: '', toOrg: '', toAddr: '' });
ok(Lt.isAnyone(any) && Lt.salutation(any) === 'To whom it may concern,' && Lt.closing(any) === 'Yours faithfully,' && Lt.letterIssues(any).length === 0, 'to whom it may concern');
ok(LH.renderLetter(Object.assign({}, any, { format: 'my' }), { useSign: false }).includes('Kepada Sesiapa Yang Berkenaan') && LH.renderLetter(any, { useSign: false }).includes('Sales Manager, ABC Sdn Bhd'), 'anyone and sender role in html');
ok(!Lt.isAnyone(mk('complaint', 'en', facts.complaint, { toName: '', toTitle: '', toOrg: '' })) && Lt.letterIssues(mk('complaint', 'en', facts.complaint, { toName: '', toTitle: '', toOrg: '', toAddr: '' })).some((x) => x.includes('who the letter is for')), 'other kinds still need a recipient');
ok(Lt.subjectOf(mk('notice', 'ms', alt.notice)).startsWith('NOTIS PEMBAHARUAN') && Lt.subjectOf(mk('payment', 'ms', Object.assign({}, facts.payment, alt.payment))).startsWith('PERINGATAN AKHIR BAYARAN'), 'subjects follow the choice');
ok(Lt.bodyOf(mk('payment', 'en', Object.assign({}, facts.payment, alt.payment))).join(' ').includes('final reminder') && !Lt.bodyOf(mk('payment', 'en', facts.payment)).join(' ').includes('further steps'), 'final reminder wording only when chosen');
ok(!Lt.bodyOf(mk('notice', 'en', facts.notice)).join(' ').includes('Please return my deposit') === false && !Lt.bodyOf(mk('notice', 'en', Object.assign({}, facts.notice, { deposit: 'Do not mention the deposit' }))).join(' ').includes('deposit'), 'deposit line only when asked');

// company stamp on a letter: dragged anywhere on the page
const stl = mk('verify', 'en', facts.verify); const noSt = LH.renderLetter(stl, { useSign: false });
const stA = LH.renderLetter(stl, { useSign: false, stamp: 'data:image/svg+xml;utf8,X', stampAt: { x: 0.1, y: 0.5 }, stampW: 28 });
ok(!noSt.includes('data:image/svg') && stA.includes('data:image/svg+xml;utf8,X') && stA.includes('left:calc(0.1 * 210mm - 25.4mm)') && stA.includes('top:calc(0.5 * 297mm - 25.4mm)') && stA.includes('width:58.8mm') && stA.includes('position:relative'), 'stamp printed where it was put, none by default');
ok(LH.renderLetter(mk('verify', 'ms', facts.verify), { useSign: false, stamp: 'data:image/svg+xml;utf8,X' }).includes('width:42mm'), 'default stamp place and size');
ok(Lt.copyLetter(Object.assign({}, stl, { stampCo: 'c1', stampAt: { x: 0.2, y: 0.3 } })).stampAt.y === 0.3, 'copy keeps the stamp place');

// signature on a letter: dragged anywhere
{ const SG = 'data:image/png;base64,SIGN'; const a = LH.renderLetter(stl, { useSign: true, sign: SG, signAt: { x: 0.2, y: 0.7 }, signW: 30 }); const b = LH.renderLetter(stl, { useSign: true, sign: SG });
  ok(a.includes('left:calc(0.2 * 210mm - 25.4mm)') && a.includes('top:calc(0.7 * 297mm - 25.4mm)') && a.includes('width:63mm') && (a.match(/base64,SIGN/g) || []).length === 1 && (b.match(/base64,SIGN/g) || []).length === 1 && !b.includes('calc(0.2 * 210mm'), 'free signature on a letter');
  ok(!LH.renderLetter(stl, { useSign: false, sign: SG, signAt: { x: 0.2, y: 0.7 } }).includes('base64,SIGN'), 'signature off means none'); }

// layouts (templates)
ok(Lt.LAYOUTS.length === 3 && Lt.layoutOf() === 'std' && Lt.layoutOf('x') === 'std' && Lt.layoutOf('block') === 'block' && Lt.layoutOf('semi') === 'semi', 'layout names');
const lay = (lang, layout) => LH.renderLetter(mk('resign', lang, facts.resign, { layout, ref: 'HR/1', encl: 'Doc', cc: 'Boss' }), { useSign: false });
ok(lay('en', undefined) === lay('en', 'std') && lay('ms', undefined) === lay('ms', 'std'), 'standard is what it always was');
const bm = lay('ms', 'block'), bs = lay('ms', 'semi'), be = lay('en', 'block'), es = lay('en', 'semi');
ok(!bm.includes('>1.<') && bm.includes('Tarikh : 11 Disember 2026') && bm.includes('Rujukan Kami : HR/1') && bm.includes('Sekian, terima kasih.') && bm.includes('Yang benar,') && !bm.includes('text-indent'), 'Malay block: no numbers, same wording');
ok(!bs.includes('text-indent') && (bs.match(/margin-left:50%/g) || []).length === 2 && bs.includes('text-decoration:underline') && bs.includes('Sekian, terima kasih.'), 'Malay semi-block: sender and date on the right, the rest on the left');
ok(be === lay('en', 'std') || (be.includes('Yours sincerely,') && !be.includes('text-indent') && !be.includes('margin-left:50%')), 'English block is the full block letter');
ok(es.includes('text-indent:12mm') && es.includes('margin-left:50%') && es.includes('Yours sincerely,') && es.includes('11 December 2026'), 'English semi-block');
ok([bm, bs, be, es].every((x) => x.includes('Siti Aminah') && x.includes('Encik Tan') && x.includes('Enclosure') || x.includes('Lampiran')), 'every layout keeps the names and the enclosure line');

console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
