// Logic tests for guessing the kind of paper from scanned words (src/lib/documents.ts). Made-up samples only.
// Run: node scripts/test-detect.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const origResolve = Module._resolveFilename;
const RN = path.join(__dirname, '.rn-stub.js'); fs.writeFileSync(RN, "const f = () => new Proxy(function () {}, { get: (_t, k) => (k === 'OS' ? 'android' : k === '__esModule' ? false : f()), apply: () => f() }); module.exports = f();\n");
process.on('exit', () => { try { fs.unlinkSync(RN); } catch (e) { /* ignore */ } });
Module._resolveFilename = function (req, parent, ...rest) {
  if (parent && parent.filename && parent.filename.includes(path.join('src', 'lib')) && !req.startsWith('.') && !req.startsWith('/')) return RN;
  if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; }
  return origResolve.call(this, req, parent, ...rest);
};
require.extensions['.ts'] = (m, filename) => { m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename); };
const D = require(path.join(LIB, 'documents.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const t = (s) => (D.guessType(s) || {}).type || null;

const EA = ['BORANG EA', 'PENYATA SARAAN DARIPADA PENGGAJIAN', 'BAGI TAHUN BERAKHIR 31 DISEMBER 2025', 'No. Majikan E 1234567890', 'Nama Pekerja: ALI BIN ABU', 'No. Kad Pengenalan: 900101-14-5678', 'No. Pasport:', 'Warganegara: Malaysia', 'No. Cukai Pendapatan: SG 12345678090', 'Gaji kasar 84,000.00', 'Potongan Cukai Bulanan (PCB) 6,420.00', 'KWSP 9,240.00', 'PERKESO 350.00'].join('\n');
ok(t(EA) === null, 'EA form is not a passport, IC or card', t(EA));
const SLIP = ['SLIP GAJI Mac 2026', 'Nama: ALI BIN ABU', 'No. KP: 900101-14-5678', 'Gaji pokok 7,000.00', 'KWSP 770.00', 'SOCSO 29.75', 'PCB 535.00'].join('\n');
ok(t(SLIP) === null, 'payslip is not an ID', t(SLIP));
const RC = ['GUARDIAN PHARMACY', 'MEMBER 1234', 'Panadol 12.00', 'TOTAL 86.40', 'VISA ************1111', 'CHANGE 0.00'].join('\n');
ok(t(RC) === null, 'receipt is not a member or bank card', t(RC));
const MRZ = ['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122F1204159ZE184226B<<<<<10'].join('\n');
const g = D.guessType(MRZ); ok(g && g.type === 'passport' && g.sure === true, 'real passport lines are still found', g);
const IC = ['KAD PENGENALAN', 'MALAYSIA', '900101-14-5678', 'ALI BIN ABU', 'WARGANEGARA', 'LELAKI'].join('\n');
const gi = D.guessType(IC); ok(gi && gi.type === 'mykad' && gi.sure === true, 'short IC card is still found', gi);
const BK = ['MAYBANK', 'VISA', '4111 1111 1111 1111', 'ALI BIN ABU', '12/29'].join('\n');
const gb = D.guessType(BK); ok(gb && gb.type === 'bank' && gb.sure === true, 'short bank card is still found', gb);
const WR = ['WARRANTY CARD', 'Model X200', 'Serial 12345'].join('\n');
ok(t(WR) === 'warranty', 'warranty still found', t(WR));
const LONGIC = Array.from({ length: 40 }, (_, i) => 'line ' + i).join('\n') + '\n900101-14-5678\nKAD PENGENALAN';
ok(t(LONGIC) === null, 'a long paper with an IC number is not an ID card', t(LONGIC));
const noDate = D.readPaper('INVOICE 12/03/2026\nDue 30/03/2026'); ok(noDate === null, 'a paper with only plain dates gets no guessed end date', noDate);
const lab = D.readPaper('Valid until 31/12/2028'); ok(lab && lab.expiry === '2028-12-31', 'a labelled end date is still read', lab);
const cardExp = D.readPaper('MAYBANK\n4111 1111 1111 1111\n12/29'); ok(cardExp && cardExp.expiry === '2029-12-31', 'card MM/YY is still read', cardExp);
const fakeIc = D.guessType('KAD SAYA\n123456-78-9012\nAli'); ok(!fakeIc || fakeIc.type !== 'mykad', 'a number that is not a real birth date is not an IC', fakeIc);

// ---- more papers: none of these may be turned into a different kind of document ----
const BILL = ['TENAGA NASIONAL BERHAD', 'BIL ELEKTRIK', 'No. Akaun 2200 1234 5678', 'Alamat: 12 Jalan Mawar, 40000 Shah Alam', 'Tarikh bil 05/12/2026', 'Caj semasa RM 120.50', 'Jumlah perlu dibayar RM 120.50', 'Sila bayar sebelum 25/12/2026', 'Caj sewa meter RM 0.00'].join('\n');
ok(t(BILL) === null, 'utility bill gets no type', t(BILL));
const STMT = ['MAYBANK', 'PENYATA AKAUN / ACCOUNT STATEMENT', 'No. Akaun 1140 1234 5678', 'Tarikh 01/11/2026 - 30/11/2026', 'Premium insurans 250.00 DR', 'Baki akhir 4,320.10'].join('\n');
ok(t(STMT) === null, 'bank statement is not a bank card or insurance', t(STMT));
const TEN = ['PERJANJIAN SEWA / TENANCY AGREEMENT', 'Antara Tuan Rumah dan Penyewa', 'Tempoh sewa 2 tahun', 'Sewa bulanan RM 1,500.00', 'Sehingga 31/12/2028'].join('\n');
ok(t(TEN) === 'agreement', 'tenancy agreement is found', t(TEN));
const LIC = ['LESEN MEMANDU MALAYSIA', 'DRIVING LICENCE', 'ALI BIN ABU', '900101-14-5678', 'Kelas B2 D', 'Sah sehingga 31/12/2030'].join('\n');
ok(t(LIC) !== 'mykad' && t(LIC) !== 'passport' && t(LIC) !== 'bank', 'driving licence is not an IC, passport or bank card', t(LIC));
const POL = ['ETIQA INSURANCE', 'POLICY NO P-1234567', 'Policy schedule', 'Insured: ALI BIN ABU', 'Period of insurance 01/01/2026 to 31/12/2026'].join('\n');
ok(t(POL) === 'insurance', 'insurance policy is found', t(POL));
const MED = ['KLINIK ABC', 'SURAT CUTI SAKIT / MEDICAL CERTIFICATE', 'Pesakit: ALI BIN ABU', 'No. KP 900101-14-5678', 'Cuti 2 hari'].join('\n');
ok(t(MED) !== 'mykad' && t(MED) !== 'certificate' && t(MED) !== 'passport', 'medical leave letter is not an IC or a certificate', t(MED));
const INVI = ['ABC SDN BHD', 'INVOICE 1234', 'Warranty 1 year on parts', 'Total 250.00'].join('\n');
ok(t(INVI) === null, 'an invoice that mentions warranty stays a plain paper', t(INVI));
const RECI = ['AEON WELLNESS', 'Member Points 120', 'Vitamin C 25.00', 'TOTAL 25.00', 'CASH 30.00', 'CHANGE 5.00'].join('\n');
ok(t(RECI) === null, 'a receipt with member points is not a member card', t(RECI));
const CERT = ['SIJIL PELAJARAN MALAYSIA', 'Diberikan kepada ALI BIN ABU', 'Tahun 2012'].join('\n');
ok(t(CERT) === 'certificate', 'certificate is found', t(CERT));
const CERT2 = ['SIJIL AKUAN PENGESAHAN BAYARAN', 'Jumlah 50.00', 'Resit no 123'].join('\n');
ok(t(CERT2) === null, 'a certificate word on a receipt is ignored', t(CERT2));
const TAXR = ['LEMBAGA HASIL DALAM NEGERI', 'RESIT PEMBAYARAN CUKAI PENDAPATAN', 'No. Rujukan SG 1234', 'Jumlah dibayar RM 500.00', 'Permit'].join('\n');
ok(t(TAXR) === null, 'a tax payment receipt is not a permit', t(TAXR));
const DA = require(path.join(LIB, 'docAi.ts'));
const kb = DA.kindByWords(EA); ok(kb && kb.key === 'tax', 'AI Studio suggests Tax for an EA form, not Employment', kb);
const kp = DA.kindByWords(SLIP); ok(kp && kp.key === 'employment', 'a payslip is still Employment', kp);
const EAR = require(path.join(LIB, 'eaRead.ts'));
const e1 = EAR.readEA(EA); ok(e1 && e1.year === '2025' && e1.gross === '84000.00' && e1.pcb === '6420.00', 'EA numbers are read when labelled', e1);
ok(EAR.readEA(SLIP) === null, 'a payslip is not read as an EA form');
const EA2 = ['BORANG EA', 'Gaji kasar 84,000.00', 'Gaji kasar 70,000.00', 'PCB 6,420.00'].join('\n');
const e2 = EAR.readEA(EA2); ok(e2 && e2.gross === '' && e2.pcb === '6420.00', 'two different amounts for one label are left empty', e2);
const EA3 = ['BORANG EA', 'Nama Majikan: ABC SDN BHD', 'Potongan Cukai Bulanan (PCB)', '5,100.00'].join('\n');
const e3 = EAR.readEA(EA3); ok(e3 && e3.payer === 'ABC SDN BHD' && e3.pcb === '5100.00', 'employer name and next-line amount are read', e3);
ok((DA.kindByWords(BILL) || {}).key === 'address', 'AI Studio suggests Address proof for a utility bill', DA.kindByWords(BILL));
const kk = (x) => (DA.kindByWords(x) || {}).key || null;
console.log('AI Studio kindByWords:', JSON.stringify({ bill: kk(BILL), statement: kk(STMT), tenancy: kk(TEN), licence: kk(LIC), policy: kk(POL), medical: kk(MED), invoice: kk(INVI), receipt: kk(RECI), cert: kk(CERT), taxReceipt: kk(TAXR) }));
console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
