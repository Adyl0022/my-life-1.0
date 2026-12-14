// Test for the iPhone web notification stand-in (notif.web.ts + pushSync.ts). Run: node scripts/test-pushweb.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const calls = []; let session = { user: { id: 'u1' } }; let rpcError = null;
const supa = { supabase: { auth: { getSession: async () => ({ data: { session } }) }, rpc: async (n, a) => { calls.push([n, a]); return { error: rpcError }; } } };
const store = {}; global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
global.Notification = { permission: 'granted' };
const origLoad = Module._load; const origResolve = Module._resolveFilename;
Module._load = function (req, ...a) { if (req === 'react-native') return { Platform: { OS: 'web' } }; if (req === './supabase') return supa; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (req === 'react-native' || req === './supabase') return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const N = require(path.join(LIB, 'notif.web.ts')); const S = require(path.join(LIB, 'pushSync.ts')); const F = require(path.join(LIB, 'pushFlag.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
(async () => {
  ok(N.canNotify() === false, 'off until push is turned on');
  F.setPushFlag(true); ok(N.canNotify() === true, 'on after the flag and permission');
  Notification.permission = 'denied'; ok(N.canNotify() === false, 'off when the phone blocks notifications'); Notification.permission = 'granted';

  const at = new Date(Date.now() + 3600e3);
  await N.scheduleNotificationAsync({ identifier: 'event-1-x', content: { title: 'Dentist', body: 'In 1 hour' }, trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at } });
  let all = await N.getAllScheduledNotificationsAsync(); ok(all.length === 1 && all[0].identifier === 'event-1-x', 'scheduled item is listed', all);
  await N.scheduleNotificationAsync({ identifier: 'event-1-x', content: { title: 'Dentist', body: 'Changed' }, trigger: { type: 'date', date: at } });
  ok((await N.getAllScheduledNotificationsAsync()).length === 1 && Object.values(S.getQueue())[0].body === 'Changed', 'same id replaces, not doubles');
  await N.scheduleNotificationAsync({ identifier: 'zikir-fajr', content: { title: 'Zikir', body: 'Time' }, trigger: { type: 'daily', hour: 21, minute: 30 } });
  ok(Object.keys(S.getQueue()).length === 1 + 14, 'a daily alert becomes its next 14 days', Object.keys(S.getQueue()).length);
  all = await N.getAllScheduledNotificationsAsync(); ok(all.length === 2, 'a repeating alert is one identifier', all);
  await N.cancelScheduledNotificationAsync('zikir-fajr'); ok(Object.keys(S.getQueue()).length === 1 && (await N.getAllScheduledNotificationsAsync()).length === 1, 'cancel removes every day of it');
  ok(JSON.parse(store['ml_pushq'])['event-1-x'].title === 'Dentist', 'the list is kept on the phone');

  ok(await S.pushFlushNow() === true && calls.length === 1 && calls[0][0] === 'push_replace' && calls[0][1].rows.length === 1 && calls[0][1].rows[0].id === 'event-1-x', 'flush sends the list', calls);
  ok(await S.pushFlushNow() === true && calls.length === 1, 'an unchanged list is not sent again');
  await N.cancelAllScheduledNotificationsAsync(); ok(await S.pushFlushNow() === true && calls.length === 2 && calls[1][1].rows.length === 0, 'an emptied list is sent (so the server clears it)');
  session = null; await N.scheduleNotificationAsync({ identifier: 'a', content: { title: 't', body: 'b' }, trigger: { type: 'date', date: at } }); ok(await S.pushFlushNow() === false && calls.length === 2, 'nothing is sent when logged out');
  session = { user: { id: 'u1' } }; rpcError = { message: 'x' }; ok(await S.pushFlushNow() === false, 'a failed send reports false'); rpcError = null; ok(await S.pushFlushNow() === true && calls.length === 4, 'and is tried again next time', calls.length);
  F.setPushFlag(false); ok(await S.pushFlushNow() === false, 'nothing is sent while push is off for this phone');
  F.setPushFlag(true);

  const p = await N.getPermissionsAsync(); ok(p.status === 'granted' && p.canAskAgain === false, 'permission status');
  Notification.permission = 'default'; ok((await N.getPermissionsAsync()).canAskAgain === true && (await N.getPermissionsAsync()).status === 'undetermined', 'permission not asked yet'); Notification.permission = 'granted';
  ok((await N.setNotificationChannelAsync('x', {})) === undefined && N.AndroidImportance.HIGH > 0, 'channel calls are accepted and ignored');
  console.log('pushweb: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
