// Fails (exit 1) if a build here would connect to Supabase STAGING instead of production.
// Used by the production workflows (main APK, play-aab AAB) before the build:
//   node scripts/check-supabase-target.js .github/workflows/<this workflow>.yml
// It checks the environment, every .env file Expo would load for a production build (SDK 58), and the workflow file
// (any staging variable written anywhere in it, even in a later step, stops the build).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const found = [];
const look = (where, v) => { if (v != null && String(v).trim() !== '' && String(v).trim() !== 'production') found.push(where + ' = ' + String(v).trim()); };
look('environment EXPO_PUBLIC_SUPABASE_TARGET', process.env.EXPO_PUBLIC_SUPABASE_TARGET);
for (const f of ['.env.production.local', '.env.local', '.env.production', '.env']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?EXPO_PUBLIC_SUPABASE_TARGET\s*=\s*['"]?([^'"#\s]*)/);
    if (m) look(f, m[1]);
  }
}
for (const wf of process.argv.slice(2)) {
  const p = path.resolve(root, wf);
  if (!fs.existsSync(p)) { found.push('workflow file not found: ' + wf); continue; }
  fs.readFileSync(p, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (/^\s*#/.test(line)) return;
    if (/EXPO_PUBLIC_SUPABASE_TARGET|EXPO_PUBLIC_STAGING_SUPABASE_/.test(line)) found.push(wf + ' line ' + (i + 1) + ': ' + line.trim());
  });
}
if (found.length) { console.error('STOP: this build would not use Supabase production:\n  ' + found.join('\n  ')); process.exit(1); }
console.log('OK: Supabase target is production.');
