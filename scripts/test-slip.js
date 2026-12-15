// Test for the "If I slip" sums (src/lib/slip.ts). Run: node scripts/test-slip.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, f);

const S = require(path.join(__dirname, '..', 'src', 'lib', 'slip.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const near = (a, b, e = 0.01) => Math.abs(a - b) <= e;
const T = (o) => Object.assign({}, S.NO_TERMS, o);

// typed numbers
ok(S.termNum('7.5') === 7.5 && S.termNum('7,5') === 7.5 && S.termNum('') === 0 && S.termNum('abc') === 0 && S.termNum('-3') === 0, 'typed numbers');
ok(S.termNum('900') === 100 && S.termNum('900', 5000) === 900 && S.termNum(undefined) === 0 && S.termNum(null) === 0, 'typed numbers are limited');

// no terms: only the delay counts
let c = S.slipCompare(4800, 400, 6, S.NO_TERMS);
ok(c.plan.end === 12 && c.slip.end === 18 && c.late === 6 && c.extra === 0, 'no terms: 6 months later, no extra money', [c.plan.end, c.slip.end, c.extra]);
ok(c.plan.bal[0] === 4800 && c.plan.bal[12] === 0 && c.slip.bal[6] === 4800 && c.slip.bal[18] === 0, 'balance path without terms');
ok(near(c.plan.paid, 4800) && near(c.slip.paid, 4800), 'everything owed is paid in the end');
ok(!S.hasTerms(S.NO_TERMS) && !S.hasTerms(T({ lt: 'pct', lp: 0 })) && !S.hasTerms(T({ up: true, ir2: 0 })), 'empty terms are not counted');
ok(S.hasTerms(T({ ir: 5 })) && S.hasTerms(T({ lt: 'fixed', fix: 5 })) && S.hasTerms(T({ lt: 'pct', lp: 1 })) && S.hasTerms(T({ up: true, ir2: 9 })), 'any real term is counted');

// fixed fee for each missed payment
c = S.slipCompare(4800, 400, 6, T({ lt: 'fixed', fix: 10 }));
ok(near(c.slip.bal[6], 4860) && near(c.extra, 60), 'fixed fee x 6 months adds 60', [c.slip.bal[6], c.extra]);
ok(c.slip.end === 19, 'fixed fee: 4,860 left is 13 payments, so month 19', c.slip.end);

// percent: a yearly percent of what you owe, charged each missed month (1% a year of 4,800 is 4 a month)
c = S.slipCompare(4800, 400, 1, T({ lt: 'pct', lp: 1, basis: 'owed', per: 'year' }));
ok(near(c.slip.bal[1], 4804), 'yearly 1% of owed, one month', c.slip.bal[1]);
// a monthly percent
c = S.slipCompare(4800, 400, 1, T({ lt: 'pct', lp: 1, basis: 'owed', per: 'month' }));
ok(near(c.slip.bal[1], 4848), 'monthly 1% of owed, one month', c.slip.bal[1]);
// percent of the missed payments grows with each missed month: month 1 = 400, month 2 = 800
c = S.slipCompare(4800, 400, 2, T({ lt: 'pct', lp: 1, basis: 'missed', per: 'month' }));
ok(near(c.slip.bal[1], 4804) && near(c.slip.bal[2], 4812), 'percent of missed payments grows each month', c.slip.bal.slice(0, 3));
// smallest and largest fee
c = S.slipCompare(4800, 400, 1, T({ lt: 'pct', lp: 1, basis: 'owed', per: 'year', mn: 10 }));
ok(near(c.slip.bal[1], 4810), 'smallest fee lifts a small charge', c.slip.bal[1]);
c = S.slipCompare(4800, 400, 1, T({ lt: 'pct', lp: 5, basis: 'owed', per: 'month', mx: 100 }));
ok(near(c.slip.bal[1], 4900), 'largest fee caps a big charge', c.slip.bal[1]);
ok(near(S.slipCompare(4800, 400, 1, T({ lt: 'pct', lp: 0, mn: 25 })).slip.bal[1], 4825), 'a smallest fee alone still counts');
// the min and max do not touch a fixed fee or no charge
ok(near(S.slipCompare(4800, 400, 1, T({ lt: 'fixed', fix: 7, mn: 50, mx: 1 })).slip.bal[1], 4807), 'limits are ignored for a fixed fee');
ok(near(S.slipCompare(4800, 400, 1, T({ lt: 'none', lp: 9, fix: 9, mn: 9 })).slip.bal[1], 4800), 'no late charge means none, whatever else is typed');

// interest
c = S.slipCompare(1200, 100, 3, T({ ir: 12 }));
ok(near(c.slip.bal[3], 1200 * 1.01 ** 3, 0.01), 'interest grows the balance while skipping', c.slip.bal[3]);
ok(c.extra > 0 && c.late >= 3, 'interest: you pay more and finish later', [c.extra, c.late]);
// a higher rate after a missed payment
const lo = S.slipCompare(3000, 300, 6, T({ ir: 15 })), hi = S.slipCompare(3000, 300, 6, T({ ir: 15, up: true, ir2: 18 }));
ok(hi.extra > lo.extra && hi.slip.bal[6] > lo.slip.bal[6], 'a higher rate after a missed payment costs more');
ok(near(S.slipCompare(3000, 300, 6, T({ ir: 15, up: false, ir2: 99 })).slip.bal[6], lo.slip.bal[6]), 'rate after a miss is ignored when the box is off');
// keeping paying never grows the balance when the payment beats the interest
const keep = S.slipRun(3000, 300, 0, T({ ir: 15 }));
ok(keep.bal.every((v, i) => i === 0 || v < keep.bal[i - 1] + 0.0001) && keep.end < 14, 'paying keeps it falling', keep.end);

// more skipped months never cost less
let prev = -1, mono = true; for (let s = 1; s <= 12; s++) { const e = S.slipCompare(3000, 300, s, T({ ir: 18, lt: 'pct', lp: 1, basis: 'owed', per: 'month', mn: 10, mx: 100 })).extra; if (e < prev) mono = false; prev = e; }
ok(mono, 'skipping longer never costs less');

// the way back
let back = S.backOnTime(4800, 400, 6, S.NO_TERMS);
ok(back === 800, 'back on time with no terms: 4,800 over the 6 months left is 800', back);
const r1 = S.slipRun(4800, 400, 6, S.NO_TERMS, back), r0 = S.slipRun(4800, 400, 6, S.NO_TERMS, back - 1);
ok(r1.end <= 12 && r0.end > 12, 'that payment is the smallest that works', [r1.end, r0.end]);
back = S.backOnTime(3000, 300, 6, T({ ir: 15, up: true, ir2: 18, lt: 'pct', lp: 1, basis: 'owed', per: 'month', mn: 10, mx: 100 }));
ok(back !== null && S.slipRun(3000, 300, 6, T({ ir: 15, up: true, ir2: 18, lt: 'pct', lp: 1, basis: 'owed', per: 'month', mn: 10, mx: 100 }), back).end <= S.slipRun(3000, 300, 0, T({ ir: 15, up: true, ir2: 18, lt: 'pct', lp: 1, basis: 'owed', per: 'month', mn: 10, mx: 100 })).end, 'back on time works with terms', back);
ok(S.backOnTime(4800, 400, 12, S.NO_TERMS) === null, 'no way back on time when the skipped months are all the months left');
ok(S.backOnTime(4800, 400, 13, S.NO_TERMS) === null, 'also none when the skip is longer than the plan');
ok(S.slipRun(4800, 400, 6, S.NO_TERMS, 600).end < S.slipRun(4800, 400, 6, S.NO_TERMS).end, 'a bigger payment finishes sooner');

// a payment that does not beat the interest never ends
const st = S.slipRun(10000, 50, 0, T({ ir: 24 }));
ok(st.capped && st.end === S.SLIP_MAX, 'payment below the interest is shown as not ending', st.end);
ok(S.backOnTime(10000, 50, 3, T({ ir: 24 })) === null, 'no way back when even the plan does not end');

// edges
ok(S.slipRun(0, 400, 3, S.NO_TERMS).end === 0 && S.slipRun(-5, 400, 3, S.NO_TERMS).bal[0] === 0, 'nothing owed is nothing to do');
ok(S.slipRun(100, 400, 0, S.NO_TERMS).end === 1 && near(S.slipRun(100, 400, 0, S.NO_TERMS).paid, 100), 'last payment is only what is left');
ok(S.slipRun(100, 400, 2, S.NO_TERMS, 0).end === 3, 'a zero payment falls back to the usual one');
c = S.slipCompare(4800, 400, 12, S.NO_TERMS);
ok(c.slip.end === 24 && c.late === 12, 'a full year skipped is 12 months later');

console.log('slip: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
