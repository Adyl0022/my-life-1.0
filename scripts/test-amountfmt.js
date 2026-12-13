// Bank-style money box maths: decimals per currency, digits -> text, text -> minor units, grouping by the phone's language.
// Run: node scripts/test-amountfmt.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
const Module = require('module'); const origLoad = Module._load;
Module._load = function (req, ...a) { if (req === './region') return { curCode: () => 'MYR', regionCC: () => 'MY' }; return origLoad.call(this, req, ...a); };
const origResolve = Module._resolveFilename; Module._resolveFilename = function (req, parent, ...rest) { if (req === './region') return req; return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, f);
const F = require(path.join(__dirname, '..', 'src', 'lib', 'amountFmt.ts'));
let pass = 0, fail = 0; const eq = (a, e, n) => { if (a === e) pass++; else { fail++; console.log('FAIL: ' + n + ' got ' + JSON.stringify(a) + ' want ' + JSON.stringify(e)); } };
// decimals
eq(F.decimalsFor('MYR'), 2, 'MYR'); eq(F.decimalsFor('usd'), 2, 'usd lower case'); eq(F.decimalsFor('JPY'), 0, 'JPY'); eq(F.decimalsFor('KRW'), 0, 'KRW'); eq(F.decimalsFor('IDR'), 0, 'IDR');
eq(F.decimalsFor('KWD'), 3, 'KWD'); eq(F.decimalsFor('BHD'), 3, 'BHD'); eq(F.decimalsFor(''), 2, 'empty'); eq(F.decimalsFor(undefined), 2, 'undefined'); eq(F.decimalsFor('XYZ'), 2, 'unknown');
// digits typed -> plain text the app stores
eq(F.textFromDigits('30520', 2), '305.20', '30520'); eq(F.textFromDigits('5', 2), '0.05', 'one digit'); eq(F.textFromDigits('', 2), '', 'empty'); eq(F.textFromDigits('0', 2), '0.00', 'zero');
eq(F.textFromDigits('1500', 0), '1500', 'yen'); eq(F.textFromDigits('1234', 3), '1.234', 'dinar'); eq(F.textFromDigits('abc12', 2), '0.12', 'non digits dropped'); eq(F.textFromDigits('123456789012345', 2), '123456789.01', 'cap at 11 digits');
// stored text -> minor units (must read what older boxes saved)
eq(F.minorFromText('305.20', 2), 30520, 'plain'); eq(F.minorFromText('12.5', 2), 1250, 'one decimal'); eq(F.minorFromText('1,200.50', 2), 120050, 'old comma thousands');
eq(F.minorFromText('12,5', 2), 1250, 'decimal comma'); eq(F.minorFromText('1500', 0), 1500, 'yen'); eq(F.minorFromText('1.234', 3), 1234, 'dinar'); eq(F.minorFromText('', 2), 0, 'empty'); eq(F.minorFromText('abc', 2), 0, 'junk'); eq(F.minorFromText('-5', 2), 0, 'negative');
eq(F.minorFromText('12.00', 0), 12, 'value saved with cents then shown without');
// grouping follows the language of the phone
eq(F.formatMinor(123456, 2, 'en-US'), '1,234.56', 'en-US'); eq(F.formatMinor(123456, 2, 'de-DE'), '1.234,56', 'de-DE');
eq(F.formatMinor(1234567889, 2, 'en-IN'), '1,23,45,678.89', 'en-IN lakh grouping'); eq(F.formatMinor(150000, 0, 'ja-JP'), '150,000', 'yen no decimals'); eq(F.formatMinor(1234, 3, 'en-US'), '1.234', 'dinar');
eq(F.formatMinor(5, 2, 'en-US'), '0.05', 'small'); eq(F.formatMinor(0, 2, 'en-US'), '0.00', 'zero');
eq(F.formatMinor(123456, 2, 'not-a-locale-xx-yy-zz'), '1,234.56', 'bad locale falls back to en-US');
eq(typeof F.deviceLocale(), 'string', 'device locale is text');
// Malaysia always reads like it always did, whatever language the phone is in
eq(F.localeFor('MY'), 'en-MY', 'Malaysia locale'); eq(F.formatMinor(123456, 2, F.localeFor('MY')), '1,234.56', 'Malaysia grouping'); eq(F.formatMinor(123456789, 2, F.localeFor('MY')), '1,234,567.89', 'Malaysia millions');
eq(F.localeFor('DE'), F.deviceLocale(), 'other countries follow the phone'); eq(F.localeFor(''), F.deviceLocale(), 'no country follows the phone');
console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
