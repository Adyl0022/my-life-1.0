// Limits for typed numbers in AI Studio: bank account / IBAN, page numbers, page ranges, millimetres, phone.
// Run: node scripts/test-inputlimits.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, f);
const L = require(path.join(__dirname, '..', 'src', 'lib', 'inputLimits.ts'));
let pass = 0, fail = 0; const eq = (a, e, n) => { if (a === e) pass++; else { fail++; console.log('FAIL: ' + n + ' got ' + JSON.stringify(a) + ' want ' + JSON.stringify(e)); } };
// what can be typed
eq(L.cleanAccount('1234-5678 9012'), '1234-5678 9012', 'digits, dash, space kept'); eq(L.cleanAccount('GB82 WEST 1234 5698 7654 32'), 'GB82 WEST 1234 5698 7654 32', 'IBAN with spaces kept');
eq(L.cleanAccount('ab12#$/!x'), 'ab12x', 'symbols dropped'); eq(L.cleanAccount('1'.repeat(40)).length, 34, 'at most 34');
eq(L.cleanPageNo('12a34567'), '1234', 'page number: digits, 4 at most'); eq(L.cleanMm('1x234'), '123', 'millimetres: 3 digits at most');
eq(L.cleanPageRange('1-3, 5; abc 7'), '1-3, 5  7', 'page range: digits , - space only'); eq(L.cleanPageRange('1'.repeat(80)).length, 60, 'page range at most 60');
eq(L.cleanPhone('+60 12-345 6789 ext#5'), '+60 12-345 6789 5', 'phone keeps + digits space - ( )'); eq(L.cleanPhone('1'.repeat(40)).length, 24, 'phone at most 24');
// account problems (a warning for an IBAN is shown but never blocks saving)
eq(L.accountProblem(''), '', 'empty is fine (optional)'); eq(L.accountProblem('123'), 'Too short. Use at least 4 characters.', 'too short'); eq(L.accountProblem('1234'), '', '4 is enough');
eq(L.accountProblem('5140123456789012'), '', 'a long local number is not an IBAN'); eq(L.accountProblem('MY12345678901234'), '', 'Malaysia has no IBAN, so no IBAN check');
['GB82 WEST 1234 5698 7654 32', 'DE89370400440532013000', 'FR1420041010050500013M02606', 'NL91ABNA0417164300', 'ES9121000418450200051332', 'CH9300762011623852957', 'SA0380000000608010167519', 'AE070331234567890123456', 'NO9386011117947'].forEach((v) => eq(L.accountProblem(v), '', 'valid IBAN ' + v));
eq(L.accountProblem('GB82 WEST 1234 5698 7654 33'), 'IBAN check digits do not match. Please check it.', 'wrong IBAN check digits');
eq(L.accountProblem('DE8937040044053201300'), 'An IBAN from DE has 22 characters, not 21. Please check it.', 'IBAN missing one character');
eq(L.accountProblem('gb82west12345698765432'), '', 'lower case IBAN is fine');
eq(L.isIban('GB82WEST12345698765432'), true, 'isIban'); eq(L.isIban('MY12345678901234'), false, 'MY is not IBAN');
// The boxes really use these limits (so a box cannot be added later without them)
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const uses = (f, h) => new RegExp('\\b' + h + '\\(').test(src(f));
eq(['components/PaySlips.tsx', 'components/PaySlipStaff.tsx', 'components/BizDocs.tsx'].every((f) => uses(f, 'cleanAccount') && uses(f, 'accountProblem')), true, 'every bank account box uses the account rules');
eq(['components/PaySlips.tsx', 'components/Letters.tsx', 'components/Agreements.tsx', 'components/Cv.tsx', 'components/BizDocs.tsx', 'components/BizDocForm.tsx', 'components/BizCard.tsx'].every((f) => uses(f, 'cleanPhone')), true, 'every phone box uses the phone rules');
eq((src('components/PdfTools.tsx').match(/cleanPageNo\(/g) || []).length, 5, 'five PDF number boxes limited'); eq((src('components/PdfTools.tsx').match(/cleanPageRange\(/g) || []).length, 3, 'three page range boxes limited');
eq((src('components/PassportPhoto.tsx').match(/cleanMm\(/g) || []).length, 2, 'width and height limited');
console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
