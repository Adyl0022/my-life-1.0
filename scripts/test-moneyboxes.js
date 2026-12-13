// Money boxes must be the bank-style AmountField (digits enter from the right), never a plain decimal text box.
// Run: node scripts/test-moneyboxes.js
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..', 'src');
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n); } };
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
// Every <Inp .../> element in a file that takes decimal numbers AND shows a currency placeholder or money label is a plain money box.
const plainMoney = (file) => {
  const s = read(file); const out = []; let i = 0;
  while ((i = s.indexOf('<Inp', i)) >= 0) {
    const j = s.indexOf('/>', i); const el = s.slice(i, j + 2); const line = s.slice(0, i).split('\n').length;
    if (/keyboardType="decimal-pad"/.test(el) && /cu\(\)|cs\(\)|Cost \(|Amount \(|Price in|worth now/.test(el)) out.push(file + ':' + line);
    i = j;
  }
  return out;
};
['components/MaintCard.tsx', 'components/BodyCards.tsx', 'components/RecordExtras.tsx', 'app/vehicle.tsx', 'app/collection-items.tsx'].forEach((f) => {
  const bad = plainMoney(f); ok(bad.length === 0, 'plain money box left: ' + bad.join(', '));
});
// Documents: fields of type money ('m') must render with AmountField, number fields ('n') stay plain.
const d = read('components/DocCatUi.tsx');
ok(/f\.t === 'm'[^\n]*AmountField|AmountField[^\n]*f\.t === 'm'/.test(d), "DocCatUi renders money fields ('m') with AmountField");
ok(!/keyboardType=\{f\.t === 'm' \|\| f\.t === 'n'/.test(d), "DocCatUi no longer sends money fields through the plain decimal box");
ok(/currency=\{.*fx\.cur/.test(d), "DocCatUi gives a document's own currency to its money boxes");
const af = read('components/AmountField.tsx');
ok(/from '..\/lib\/amountFmt'/.test(af) && !/en-US/.test(af), 'AmountField uses the tested amountFmt module and no fixed US grouping');
// AmountField hands back plain text such as "305.20", so values saved by the old boxes keep loading.
ok(/onChangeText\(textFromDigits\(/.test(af) && /\.toFixed\(dec\)/.test(read('lib/amountFmt.ts')), 'AmountField returns plain decimal text');
console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
