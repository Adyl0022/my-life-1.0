// Read-only security check for the repo (version 2). Run from the repo root:
//   node scripts/security-check.js            checks the files now (tracked + new files that are not ignored)
//   node scripts/security-check.js --history  also scans every line ever added in git history (all branches); slower
// It changes nothing and sends nothing. Exit code 1 only when a FAIL is found. WARN lines need a human decision.
//
// WHAT THIS CAN AND CANNOT TELL YOU (read this before trusting a green result):
//  - It finds KNOWN secret shapes (GitHub, Google, AWS, OpenRouter, Supabase secret, private keys, service_role JWT, DB URLs with a
//    password) and password-like assignments with high-entropy values. A secret in an unknown format, split in two, encoded
//    (base64, hex) or written in a binary file will NOT be found. A green result is "no known shape found", never "no secrets".
//  - It cannot prove the dependencies are free of malware. It checks the lockfile (registry only, integrity hash, no install scripts,
//    no git/URL packages); it does not read package code. Use "npm audit" and review new packages by hand.
//  - It reads workflow text. It cannot see GitHub settings (branch rules, Actions permissions, secrets, collaborators).
//  - It cannot see the live Supabase database, so it says nothing about real RLS policies or stored data.
//  - Files over 25 MB and binary files are skipped; the skipped counts are printed so you can see what was not looked at.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const HISTORY = process.argv.includes('--history');
let fails = 0, warns = 0;
const say = (lvl, m) => { console.log(lvl.padEnd(5) + ' ' + m); if (lvl === 'FAIL') fails++; if (lvl === 'WARN') warns++; };
const ok = (c, m, lvl = 'FAIL') => say(c ? 'OK' : lvl, m);
const sh = (c) => cp.execSync(c, { encoding: 'utf8', maxBuffer: 1 << 28 });
const entropy = (s) => { const f = {}; for (const c of s) f[c] = (f[c] || 0) + 1; return -Object.values(f).reduce((a, n) => a + (n / s.length) * Math.log2(n / s.length), 0); };

// ---- 1. Lockfile and package.json ----
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')).packages || {};
const ent = Object.entries(lock).filter(([k]) => k);
const off = ent.filter(([, v]) => v.resolved && !v.resolved.startsWith('https://registry.npmjs.org/'));
const noInt = ent.filter(([, v]) => v.resolved && !v.integrity);
const scripts = ent.filter(([, v]) => v.hasInstallScript).map(([k]) => k.replace(/^.*node_modules\//, ''));
ok(off.length === 0, 'all packages come from registry.npmjs.org' + (off.length ? ': ' + off.map(([k]) => k).slice(0, 5).join(', ') : ''));
ok(noInt.length === 0, 'every package has an integrity hash');
ok(scripts.length === 0, 'no package runs an install script' + (scripts.length ? ': ' + scripts.join(', ') + ' (npm ci --ignore-scripts would skip these; check the app still builds)' : ''));
const pj = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const odd = Object.entries({ ...pj.dependencies, ...pj.devDependencies, ...pj.optionalDependencies }).filter(([, v]) => /^(git|http|file|github:|link:)|^[\w.-]+\/[\w.-]+(#.*)?$/.test(v));
ok(odd.length === 0, 'no git, URL, file or GitHub-shorthand dependencies in package.json' + (odd.length ? ': ' + odd.map(([k]) => k).join(', ') : ''));
for (const s of ['preinstall', 'install', 'postinstall', 'prepare']) if (pj.scripts && pj.scripts[s]) say('WARN', 'package.json has a "' + s + '" script of its own: ' + pj.scripts[s].slice(0, 80));

// ---- 2. Workflows ----
const wd = '.github/workflows'; const unpinned = [];
if (fs.existsSync(wd)) for (const f of fs.readdirSync(wd).filter((x) => /\.ya?ml$/.test(x))) {
  const t = fs.readFileSync(path.join(wd, f), 'utf8');
  ok(!/pull_request_target|workflow_run/.test(t), f + ': no pull_request_target / workflow_run');
  ok(!/(echo|printf|cat)[^\n]*\$\{\{\s*secrets\./.test(t), f + ': does not print a secret');
  ok(!/(curl|wget)[^\n|]*\|\s*(ba)?sh\b/.test(t), f + ': no "curl | sh"');
  ok(/^permissions:/m.test(t), f + ': has an explicit top-level permissions block', 'WARN');
  if (/^permissions:\n(\s+\S.*\n)*?\s+contents:\s*write/m.test(t)) say('WARN', f + ': top-level contents: write (should be job level)');
  if (/uses:\s*actions\/checkout/.test(t) && !/persist-credentials:\s*false/.test(t)) say('WARN', f + ': checkout keeps the token in .git/config (persist-credentials not false)');
  if (/curl[^\n]*(-o|-O)/.test(t) && !/sha256sum|distributionSha256Sum|fetch-gradle\.sh/.test(t)) say('WARN', f + ': downloads a file with curl but no SHA-256 check was found in this workflow');
  // Every step that runs gradlew must run fetch-gradle.sh (official SHA-256 check) earlier in the SAME step.
  for (const st of t.split(/^\s{6}- /m)) {
    const g = st.search(/\.\/gradlew|\bgradle\s+(assemble|bundle|build)/), c = st.indexOf('fetch-gradle.sh');
    if (g >= 0) ok(c >= 0 && c < g, f + ': Gradle runs only after the SHA-256 check (fetch-gradle.sh)' + (c < 0 ? ' [MISSING]' : c > g ? ' [AFTER gradlew]' : ''));
  }
  if (/\bpod install\b/.test(t)) say('WARN', f + ': "pod install" downloads CocoaPods packages with no committed lock file; they are not checksum-pinned by this repo');
  if (/\.\/gradlew/.test(t)) say('WARN', f + ': Gradle library downloads (Maven Central, Google, JitPack) have no dependency verification file (gradle/verification-metadata.xml)');
  for (const m of t.matchAll(/uses:\s*([^\s#]+)/g)) if (!/@[0-9a-f]{40}$/.test(m[1]) && !m[1].startsWith('./')) unpinned.push(f + ': ' + m[1]);
}
ok(unpinned.length === 0, 'every action is pinned to a full commit SHA' + (unpinned.length ? ' (' + unpinned.length + ' not pinned, e.g. ' + unpinned[0] + ')' : ''));

// ---- 3. Secrets in files (value never printed) ----
const pats = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['GitHub token', /\bgh[pousr]_[0-9A-Za-z]{30,}|github_pat_[0-9A-Za-z_]{40,}/],
  ['Google API key', /AIza[0-9A-Za-z_\-]{35}/], ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/], ['Supabase secret key', /sb_secret_[A-Za-z0-9_\-]{20,}/],
  ['OpenRouter key', /sk-or-v1-[0-9a-f]{20,}/], ['OpenAI-style key', /\bsk-[A-Za-z0-9]{32,}\b/], ['Slack token', /\bxox[baprs]-[0-9A-Za-z\-]{10,}/],
  ['Stripe live key', /\b[sr]k_live_[0-9A-Za-z]{16,}/], ['database URL with password', /postgres(?:ql)?:\/\/[^:\s\/]+:[^@\s]{3,}@/],
  ['npm token', /\bnpm_[A-Za-z0-9]{36}\b/], ['Telegram bot token', /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/],
];
const jwtRe = /eyJ[A-Za-z0-9_\-]{10,}\.(eyJ[A-Za-z0-9_\-]{10,})\.[A-Za-z0-9_\-]{10,}/g;
const assignRe = /\b(password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key|service[_-]?role)\b["']?\s*[:=]\s*["']([^"'\s]{16,})["']/gi;
const skipped = { binary: 0, big: 0 }; let hits = 0, scanned = 0;
const scanText = (label, s) => {
  for (const [n, r] of pats) if (r.test(s)) { hits++; say('FAIL', label + ' looks like: ' + n); }
  for (const m of s.matchAll(jwtRe)) {
    let role = '?'; try { role = JSON.parse(Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()).role || '?'; } catch (e) {}
    if (role === 'service_role') { hits++; say('FAIL', label + ' contains a Supabase service_role key (never allowed in the repo)'); }
    else say('WARN', label + ' contains a JWT (role: ' + role + '). Fine only if it is the public "anon" key');
  }
  for (const m of s.matchAll(assignRe)) { const v = m[2]; if (v.length >= 16 && entropy(v) > 3.6 && !/^(https?:|process\.env|\$\{|<)/.test(v) && !/[{}()\[\]]/.test(v)) say('WARN', label + ' has a high-entropy value assigned to "' + m[1] + '" (check by hand; value not shown)'); }
};
let files = [];
try { files = sh('git ls-files -co --exclude-standard').split('\n').filter(Boolean); } catch (e) { say('WARN', 'not a git repository: scanning the folder is not supported, files not checked'); }
for (const f of files) {
  let st; try { st = fs.statSync(f); } catch (e) { continue; }
  if (!st.isFile()) continue;
  if (st.size > 25e6) { skipped.big++; continue; }
  const b = fs.readFileSync(f); if (b.includes(0)) { skipped.binary++; continue; }
  scanned++; scanText(f, b.toString('utf8'));
}
ok(hits === 0, 'no known secret shape in ' + scanned + ' text files (skipped: ' + skipped.binary + ' binary, ' + skipped.big + ' over 25 MB)');
const risky = files.filter((f) => /\.(jks|keystore|p12|pfx|p8|pem|mobileprovision|gpg)$|(^|\/)\.env(\.|$)|service-account|google-services\.json|GoogleService-Info\.plist/i.test(f) && !/\.example$/.test(f));
ok(risky.length === 0, 'no signing, environment or encrypted-backup files in the repo' + (risky.length ? ': ' + risky.join(', ') : ''));

// ---- 4. History (optional) ----
if (HISTORY) {
  const p = cp.spawn('git', ['log', '--all', '-p', '-U0', '--no-color', '--format=@@C %h', '--diff-filter=AM'], { stdio: ['ignore', 'pipe', 'ignore'] });
  let buf = '', com = '', fil = '', n = 0; const seen = new Set();
  const line = (ln) => {
    if (ln.startsWith('@@C ')) { com = ln.slice(4); return; } if (ln.startsWith('+++ ')) { fil = ln.slice(6); return; }
    if (ln[0] !== '+' || ln.length > 6000) return; n++;
    for (const [nm, r] of pats) if (r.test(ln)) { const k = nm + fil; if (!seen.has(k)) { seen.add(k); say('FAIL', 'history: ' + nm + ' in ' + fil + ' (first seen in commit ' + com + ')'); hits++; } }
    for (const m of ln.matchAll(jwtRe)) { try { if (JSON.parse(Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()).role === 'service_role') { const k = 'svc' + fil; if (!seen.has(k)) { seen.add(k); say('FAIL', 'history: service_role key in ' + fil + ' (commit ' + com + ')'); hits++; } } } catch (e) {} }
  };
  p.stdout.on('data', (d) => { buf += d; const a = buf.split('\n'); buf = a.pop(); a.forEach(line); });
  p.on('close', () => { say(hits ? 'FAIL' : 'OK', 'history scan done (' + n + ' added lines). Git history only holds what was committed; a secret removed later is still in old commits and must be rotated'); finish(); });
} else { say('INFO', 'history not scanned (use --history)'); finish(); }
function finish() {
  console.log('\nResult: ' + fails + ' FAIL, ' + warns + ' WARN. A green result means "no known problem found", NOT "safe". Limits are listed at the top of this file.');
  process.exitCode = fails ? 1 : 0;
}
