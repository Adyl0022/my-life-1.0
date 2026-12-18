// iPhone diagnostic entry: notes when the app's code started loading and when it finished, and keeps that note for the next start.
// If the app closes while the code is still loading, the next start says "never finished".
const g = globalThis;
const t0 = Date.now();
g.__ENTRY_T0 = t0;
try {
  const AS = require('@react-native-async-storage/async-storage').default;
  const K = 'mylife-bootdbg';
  g.__ENTRY_PREV = AS.getItem(K).catch(() => null);
  AS.setItem(K, JSON.stringify({ s: t0 })).catch(() => {});
  g.__ENTRY_SAVE_DONE = (t1) => { AS.setItem(K, JSON.stringify({ s: t0, e: t1 })).catch(() => {}); };
} catch (e) { /* notes only */ }
require('expo-router/entry');
const t1 = Date.now();
g.__ENTRY_EVAL_MS = t1 - t0;
if (g.__ENTRY_SAVE_DONE) g.__ENTRY_SAVE_DONE(t1);
