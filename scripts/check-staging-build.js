// Used only by the staging test workflow (.github/workflows/staging-test.yml). Never by production builds.
//   node scripts/check-staging-build.js              before the build: the settings must point to staging only
//   node scripts/check-staging-build.js --apk <file>  after the build: the APK must carry the staging address and be
//                                                     signed with the standard Android DEBUG key (checked with apksigner)
// Exits with 1 and a clear message on any problem, so the workflow stops and no test APK is made.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const problems = [];
const stop = () => { console.error('STOP: staging test build is not safe:\n  ' + problems.join('\n  ')); process.exit(1); };

// Production values are read from the app's own file, so they are never copied here.
const src = fs.readFileSync(path.join(root, 'src/lib/supabase.ts'), 'utf8');
const PROD_URL = (src.match(/const PROD_URL = '([^']+)'/) || [])[1];
const PROD_KEY = (src.match(/const PROD_KEY = '([^']+)'/) || [])[1];
if (!PROD_URL || !PROD_KEY) { problems.push('could not read PROD_URL / PROD_KEY from src/lib/supabase.ts'); stop(); }

// Certificate fingerprints (SHA-256 of the signing certificate). These are public: anyone can read them from an APK.
// DEBUG: the standard React Native / Expo debug.keystore (CN=Android Debug) that prebuild puts in android/app.
// PRODUCTION: the My Life 1.0 release key (CN=My Life 1.0, O=My Life, C=MY), read from the published MyLife.apk.
const DEBUG_CERT = 'fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c';
const PROD_CERT = '3d06768e50ed6b9a51acee72645bacba210419f17d84575f8e5e4b06790b78a5';

// apksigner from the Android SDK on the runner (newest build-tools), or the APKSIGNER variable.
function findApksigner() {
  if (process.env.APKSIGNER) return process.env.APKSIGNER;
  for (const sdk of [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT]) {
    if (!sdk) continue;
    const bt = path.join(sdk, 'build-tools');
    if (!fs.existsSync(bt)) continue;
    const vers = fs.readdirSync(bt).filter((v) => fs.existsSync(path.join(bt, v, 'apksigner')))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    if (vers.length) return path.join(bt, vers[0], 'apksigner');
  }
  return null;
}
// The test APK must be a separate app: its own package and name, never the production package.
function checkIdentity(apk) {
  const tool = findApksigner();
  const aapt2 = tool ? path.join(path.dirname(tool), 'aapt2') : null;
  if (!aapt2 || !fs.existsSync(aapt2)) { problems.push('aapt2 not found next to apksigner, so the package name cannot be checked.'); return; }
  let out;
  try { out = execFileSync(aapt2, ['dump', 'badging', apk], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { problems.push('aapt2 could not read the APK.'); return; }
  const pkg = (out.match(/^package: name='([^']+)'/m) || [])[1];
  const label = (out.match(/^application-label:'([^']*)'/m) || [])[1];
  if (pkg !== 'com.adyl0022.mylife.staging') problems.push('the APK package is "' + pkg + '", not com.adyl0022.mylife.staging.');
  if (label !== 'My Life STAGING') problems.push('the app name is "' + label + '", not My Life STAGING.');
  if (!problems.length) console.log('OK: separate test app ' + pkg + ' named "' + label + '".');
}
function checkSignature(apk) {
  const tool = findApksigner();
  if (!tool) { problems.push('apksigner not found (ANDROID_HOME build-tools), so the signature cannot be checked.'); return; }
  let out;
  try { out = execFileSync(tool, ['verify', '--print-certs', '--verbose', apk], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }); }
  catch (e) { problems.push('apksigner says the APK signature is NOT valid: ' + String(e.stderr || e.message).trim().split('\n')[0]); return; }
  // Show what apksigner printed, so the log can always be checked by eye (certificates are public information).
  console.log('apksigner output:\n' + out.split('\n').map((l) => '  | ' + l).join('\n'));
  // Signer lines come in several shapes depending on the apksigner version and signing scheme
  // (the GitHub runner printed "V2 Signer: certificate SHA-256 digest: ..." on 2026-12-08):
  //   "Signer #1 certificate SHA-256 digest: ..."  and  "Signer (minSdkVersion=24, maxSdkVersion=...) certificate SHA-256 digest: ..."
  // The same certificate may be listed more than once, so unique certificates are counted.
  const digests = [...new Set([...out.matchAll(/^\s*(?:V\d+(?:\.\d+)?\s+)?Signer\b[^\n]*?certificate SHA-256 digest:\s*([0-9a-fA-F:]+)\s*$/gim)].map((m) => m[1].replace(/:/g, '').toLowerCase()))];
  const dns = [...out.matchAll(/^\s*(?:V\d+(?:\.\d+)?\s+)?Signer\b[^\n]*?certificate DN:\s*(.+)$/gim)].map((m) => m[1].trim());
  if (!/^\s*Verifies\s*$/m.test(out)) problems.push('apksigner did not report "Verifies".');
  if (digests.length !== 1) problems.push('expected exactly 1 signing certificate, apksigner output shows ' + digests.length + ' (see the output above).');
  for (const d of digests) {
    if (d === PROD_CERT) problems.push('the APK is signed with the PRODUCTION release key.');
    else if (d !== DEBUG_CERT) problems.push('the APK is signed with an unknown key ' + d + ', not the debug key.');
  }
  if (!dns.length) problems.push('apksigner output shows no certificate DN.');
  else if (!dns.every((n) => /CN=Android Debug/.test(n))) problems.push('signer is not "CN=Android Debug": ' + dns.join(' | '));
  if (!problems.length) console.log('OK: apksigner verifies the APK; 1 signing certificate, the debug certificate (' + DEBUG_CERT.slice(0, 16) + '...), not production.');
}

const isSecret = (v) => {
  v = String(v || '').trim();
  if (v.startsWith('sb_secret_')) return true;
  const p = v.split('.');
  if (p.length !== 3) return false;
  try { return JSON.parse(Buffer.from(p[1], 'base64url').toString()).role === 'service_role'; } catch (e) { return false; }
};
const isPublic = (v) => {
  if (v.startsWith('sb_publishable_')) return true;
  const p = v.split('.');
  if (p.length !== 3) return false;
  try { return JSON.parse(Buffer.from(p[1], 'base64url').toString()).role === 'anon'; } catch (e) { return false; }
};

const target = (process.env.EXPO_PUBLIC_SUPABASE_TARGET || '').trim();
const url = (process.env.EXPO_PUBLIC_STAGING_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const key = (process.env.EXPO_PUBLIC_STAGING_SUPABASE_KEY || '').trim();
const apkAt = process.argv.indexOf('--apk');

if (target !== 'staging') problems.push('EXPO_PUBLIC_SUPABASE_TARGET must be "staging" (it is "' + target + '").');
if (!url) problems.push('EXPO_PUBLIC_STAGING_SUPABASE_URL is empty (GitHub secret STAGING_SUPABASE_URL in the "staging" environment).');
if (!key) problems.push('EXPO_PUBLIC_STAGING_SUPABASE_KEY is empty (GitHub secret STAGING_SUPABASE_KEY in the "staging" environment).');
if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) problems.push('the staging URL must look like https://<project>.supabase.co.');
if (url && url === PROD_URL) problems.push('the staging URL is the PRODUCTION project.');
if (key && key === PROD_KEY) problems.push('the staging key is the PRODUCTION key.');
if (key && !isPublic(key)) problems.push('the staging key must be a publishable (anon) key.');
// Every EXPO_PUBLIC_ value is built into the app, so none may be a secret or service role key.
for (const [k, v] of Object.entries(process.env)) if (k.startsWith('EXPO_PUBLIC_') && isSecret(v)) problems.push(k + ' holds a secret or service role key. It must never be in the app.');
// A test APK must not be signed with the release key (then it could replace the real app).
if (process.env.MYLIFE_KEYSTORE_FILE) problems.push('MYLIFE_KEYSTORE_FILE is set: a test APK must use the debug key, not the release key.');
if (problems.length) stop();

if (apkAt > 0) {
  const apk = process.argv[apkAt + 1];
  if (!apk || !fs.existsSync(apk)) { problems.push('APK not found: ' + apk); stop(); }
  let bundle;
  try { bundle = execFileSync('unzip', ['-p', apk, 'assets/index.android.bundle'], { maxBuffer: 512 * 1024 * 1024 }); } catch (e) { problems.push('could not read assets/index.android.bundle from the APK.'); stop(); }
  if (!bundle.length) problems.push('the APK has an empty JavaScript bundle.');
  else if (!bundle.includes(Buffer.from(url))) problems.push('the staging address is NOT inside the APK, so it was not built as a staging build.');
  // The word "sb_secret_" is in the app's own check, and the compiled bundle packs its words together, so a normal word can sit right after it.
  // A real key is random: 24 or more letters and digits with at least one capital letter, one small letter and one digit. Only that counts.
  const hit = [...bundle.toString('latin1').matchAll(/sb_secret_([A-Za-z0-9_-]{24,})/g)].find((m) => /[A-Z]/.test(m[1].slice(0, 24)) && /[a-z]/.test(m[1].slice(0, 24)) && /[0-9]/.test(m[1].slice(0, 24)));
  if (hit) problems.push('the APK contains what looks like a secret key (sb_secret_' + hit[1].slice(0, 4) + '..., hidden). It must never be in the app.');
  checkSignature(apk);
  checkIdentity(apk);
  if (problems.length) stop();
  console.log('OK: the APK carries the staging address ' + url + ' and no secret key.');
} else {
  console.log('OK: settings point to staging ' + url + ' with a publishable key, debug signing.');
}
