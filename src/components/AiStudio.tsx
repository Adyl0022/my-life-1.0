import React, { useMemo, useRef, useState } from 'react';
import { View, Modal, ScrollView, ActivityIndicator, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { SafeImage } from './SafeImage';
import { Inp, W } from './Ui';
import { Lab } from './ColUi';
import { KbScroll } from './KbScroll';
import { LineIcon } from './LineIcon';
import { confirmDelete } from '../lib/dialog';
import { scanPages, pickPages } from '../lib/photo';
import { photoSyncOn } from '../lib/sync';
import { readPages, suggestFrom, scanBoxes, tableFrom, toCsv, SCRIPTS, type PageText } from '../lib/docAi';
import { copyText } from './DocShare';
import { findCat, type Cat } from '../lib/docCats';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const MAXP = 10;
export type AiResult = { catKey: string; photos: string[]; text: string; title: string; number: string; expiry: string };

const btn = (primary: boolean) => ({ height: primary ? 54 : 48, borderRadius: primary ? 18 : 16, alignItems: 'center' as const, justifyContent: 'center' as const, ...(primary ? {} : { borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)' }) });
const box = { marginTop: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const stateNote = (s: PageText['state']) => (s === 'off' ? Platform.OS === 'web' ? 'Reading works in the Android app. Type or paste the words below.' : 'Reading is not ready on this phone. Type the words below.' : s === 'none' ? 'No words found on this page. Try again in good light, or type them in.' : s === 'little' ? 'Very few words found. Please check them.' : '');

function Go({ label, onPress, primary = true, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  const inner = <Text style={{ color: W, fontSize: primary ? 16 : 14.5, fontWeight: '800' }}>{label}</Text>;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: primary ? 16 : 10, opacity: disabled ? 0.5 : 1 }}>
      {primary ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={btn(true)}>{inner}</LinearGradient> : <View style={btn(false)}>{inner}</View>}
    </Pressable>
  );
}

/** AI Studio, part 1: scan or upload pages, read the words on the phone, check them, then hand the result to the normal Add document form. */
export function AiStudio({ cats, onUse }: { cats: Cat[]; onUse: (r: AiResult) => void }) {
  const [open, setOpen] = useState(false); const [step, setStep] = useState<'pages' | 'words'>('pages');
  const [pages, setPages] = useState<string[]>([]); const [texts, setTexts] = useState<string[]>([]); const [states, setStates] = useState<PageText['state'][]>([]);
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [cat, setCat] = useState(''); const [exp, setExp] = useState(''); const [title, setTitle] = useState(''); const [num, setNum] = useState('');
  const stopRef = useRef(false); const [scr, setScr] = useState('auto');
  const [tb, setTb] = useState<{ k: number; st: 'busy' | 'off' | 'none' | 'ok'; rows?: string[][]; note?: string } | null>(null);
  const all = texts.join('\n');
  const sug = useMemo(() => (step === 'words' ? suggestFrom(all, cats) : null), [step, all, cats]);
  const c = cat ? findCat(cats, cat) : null; const noEnd = !!c && c.exp.mode === 'none';

  const begin = async (scan: boolean) => {
    setMsg(''); setBusy('open');
    try {
      const got = scan ? await scanPages(MAXP) : await pickPages();
      if (got.length) { setPages(got.slice(0, MAXP)); setStep('pages'); setTexts([]); setStates([]); setCat(''); setExp(''); setTitle(''); setNum(''); setOpen(true); if (got.length > MAXP) setMsg('Only the first ' + MAXP + ' pages were kept.'); }
    } catch (e: any) { setMsg(e && e.message === 'camera' ? 'Camera access is off. Allow it in Settings to scan, or upload a photo instead.' : 'Could not open the pictures. Please try again.'); }
    setBusy('');
  };
  const more = async (scan: boolean) => {
    setMsg('');
    try { const got = scan ? await scanPages(MAXP - pages.length) : await pickPages(); if (got.length) { setPages([...pages, ...got].slice(0, MAXP)); } } catch (e) { setMsg('Could not add the pictures. Please try again.'); }
  };
  const read = async () => {
    stopRef.current = false; setBusy('Reading page 1 of ' + pages.length + '…'); setMsg('');
    const r = await readPages(pages, (i) => setBusy('Reading page ' + (i + 1) + ' of ' + pages.length + '…'), () => stopRef.current, scr);
    if (stopRef.current) { setBusy(''); setMsg('Reading stopped.'); return; }
    setTexts(pages.map((_, i) => (r[i] ? r[i].text.trim() : ''))); setStates(pages.map((_, i) => (r[i] ? r[i].state : 'off'))); setStep('words'); setBusy('');
  };
  const sg = sug && !cat && sug.catKey ? sug : null;
  const usedCat = cat || (sg ? sg.catKey : '');
  const dates = (sug ? sug.dates : []).filter((d) => d.label !== 'Birth');
  const done = () => {
    if (!usedCat) { setMsg('Pick a category first.'); return; }
    const u = findCat(cats, usedCat); const e = u.exp.mode === 'none' ? '' : exp !== 'none' ? (exp || (sug ? sug.expiry : '')) : '';
    onUse({ catKey: usedCat, photos: pages, text: all.trim(), title: title.trim() || (sug ? sug.title : ''), number: num.trim() || (sug ? sug.number : ''), expiry: e });
    setOpen(false);
  };
  const close = () => { stopRef.current = true; setBusy(''); setOpen(false); };

  return (
    <>
      <Pressable onPress={() => begin(true)} disabled={!!busy} accessibilityLabel="Scan Document" style={{ marginTop: 14, opacity: busy ? 0.6 : 1 }}>
        <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={btn(true)}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><LineIcon name="camera" c="#fff" size={22} w={1.7} /><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Scan Document</Text></View></LinearGradient>
      </Pressable>
      <Pressable onPress={() => begin(false)} disabled={!!busy} accessibilityLabel="Upload File" style={{ marginTop: 10, opacity: busy ? 0.6 : 1 }}>
        <View style={btn(false)}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><LineIcon name="photo" c="#fff" size={22} /><Text style={{ color: W, fontSize: 15, fontWeight: '700' }}>Upload File</Text></View></View>
      </Pressable>
      {msg && !open ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 10, lineHeight: 18 }}>{msg}</Text> : null}
      <View style={box}>
        <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>How it works</Text>
        {['Scan pages or upload pictures', 'The words are read on this phone', 'You check the words and the details', 'Then it is saved in the category you pick'].map((t, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10, marginTop: 8, alignItems: 'center' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(142,168,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 11.5, fontWeight: '800' }}>{i + 1}</Text></View><Text style={{ flex: 1, color: dim, fontSize: 12.5, lineHeight: 18 }}>{t}</Text></View>
        ))}
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 12, lineHeight: 16 }}>Nothing is sent to any AI service. Reads Latin, Chinese, Japanese, Korean and Hindi writing. PDF tools come in a later update.</Text>
      </View>
      {open ? (
        <Modal animationType="slide" onRequestClose={close} statusBarTranslucent>
          <View style={{ flex: 1, backgroundColor: '#1b0f26' }}>
            <LinearGradient colors={['#1b0f26', '#2c1340', '#10244a']} locations={[0, 0.48, 1]} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
            <KbScroll contentContainerStyle={{ padding: 20, paddingTop: 52, paddingBottom: 60 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Pressable onPress={close} accessibilityLabel="Close"><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 24, marginTop: -3 }}>‹</Text></View></Pressable>
                <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>{step === 'pages' ? 'Check your pages' : 'Check the words'}</Text><Text style={{ color: dim, fontSize: 12 }}>{step === 'pages' ? 'Step 1 of 2' : 'Step 2 of 2'}</Text></View>
              </View>
              {step === 'pages' ? (
                <>
                  <Lab t={pages.length + (pages.length === 1 ? ' PAGE' : ' PAGES')} />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {pages.map((u, k) => (
                      <View key={u + k} style={{ width: 92 }}>
                        <SafeImage source={{ uri: u }} style={{ width: 92, height: 124, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.1)' }} resizeMode="cover" />
                        <Pressable onPress={() => confirmDelete('this page', () => setPages(pages.filter((_, j) => j !== k)), { title: 'Remove this page?', yes: 'Remove' })} accessibilityLabel={'Remove page ' + (k + 1)} style={{ position: 'absolute', right: 4, top: 4 }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,.6)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 15, marginTop: -2 }}>×</Text></View></Pressable>
                        <Text style={{ color: dim, fontSize: 11.5, textAlign: 'center', marginTop: 4 }}>Page {k + 1}</Text>
                      </View>
                    ))}
                  </View>
                  {pages.length < MAXP ? (<><Go label="Scan more pages" onPress={() => more(true)} primary={false} /><Go label="Add pictures" onPress={() => more(false)} primary={false} /></>) : <Text style={{ color: dim, fontSize: 12, marginTop: 10 }}>You can add up to {MAXP} pages.</Text>}
                  <Lab t="WRITING ON THE PAPER" />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {SCRIPTS.map((x) => (<Pressable key={x.k} onPress={() => { light(); setScr(x.k); }} accessibilityLabel={'Writing: ' + x.name}><View style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: scr === x.k ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: scr === x.k ? 'rgba(142,168,255,.35)' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{x.name}</Text></View></Pressable>))}
                  </View>
                  <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>Auto tries Latin letters first, then the others. Handwriting is a best effort and is often wrong, so check every word. Latin letters cover English, Malay, Spanish, French, German and more. Arabic, Tamil, Thai, Bengali and some other writing cannot be read by the phone, so type those words in.</Text>
                  {busy ? (
                    <View style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: 12 }}><ActivityIndicator color="#b794ff" /><Text style={{ flex: 1, color: W, fontSize: 13.5, fontWeight: '700' }}>{busy}</Text><Pressable onPress={() => { stopRef.current = true; }} accessibilityLabel="Cancel reading"><Text style={{ color: '#ffd593', fontSize: 13.5, fontWeight: '800' }}>Cancel</Text></Pressable></View>
                  ) : <Go label="Read the words" onPress={() => { light(); read(); }} disabled={!pages.length} />}
                  {msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 10 }}>{msg}</Text> : null}
                  <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>The words are read on this phone. Your pages are not sent anywhere.</Text>
                </>
              ) : (
                <>
                  {pages.map((u, k) => (
                    <View key={u + k} style={box}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <SafeImage source={{ uri: u }} style={{ width: 54, height: 72, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.1)' }} resizeMode="cover" />
                        <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Page {k + 1}</Text>{stateNote(states[k]) ? <Text style={{ color: '#ffd593', fontSize: 12, marginTop: 3, lineHeight: 17 }}>{stateNote(states[k])}</Text> : <Text style={{ color: '#5ee7b5', fontSize: 12, marginTop: 3 }}>Words found. Fix any mistakes below.</Text>}</View>
                      </View>
                      <View style={{ marginTop: 10 }}><Inp value={texts[k] || ''} onChangeText={(v: string) => setTexts(texts.map((x, j) => (j === k ? v : x)))} placeholder="Words on this page" multiline style={{ minHeight: 96, textAlignVertical: 'top' }} /></View>
                      <Pressable onPress={async () => { light(); setTb({ k, st: 'busy' }); const b = await scanBoxes(pages[k], scr); if (b == null) { setTb({ k, st: 'off' }); return; } const r = tableFrom(b); setTb(r ? { k, st: 'ok', rows: r } : { k, st: 'none' }); }} accessibilityLabel={'Find a table on page ' + (k + 1)} style={{ marginTop: 10 }}><View style={{ height: 42, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>Find a table on this page</Text></View></Pressable>
                      {tb && tb.k === k ? (
                        tb.st === 'busy' ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Looking for a table…</Text>
                        : tb.st === 'off' ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>{Platform.OS === 'web' ? 'Finding tables works in the Android app.' : 'Reading is not ready on this phone.'}</Text>
                        : tb.st === 'none' ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>No table found on this page. It needs rows and columns of words that line up.</Text>
                        : (
                          <View style={{ marginTop: 10 }}>
                            <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 }}>TABLE FOUND (A GUESS)</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator>
                              <View>{(tb.rows || []).map((r, i) => (<View key={i} style={{ flexDirection: 'row' }}>{r.map((c, j) => (<View key={j} style={{ width: 112, minHeight: 34, padding: 7, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: i === 0 ? 'rgba(142,168,255,.22)' : 'rgba(255,255,255,.05)' }}><Text style={{ color: W, fontSize: 12, fontWeight: i === 0 ? '800' : '500' }}>{c || ' '}</Text></View>))}</View>))}</View>
                            </ScrollView>
                            <Pressable onPress={async () => { light(); const ok = await copyText(toCsv(tb.rows || [])); setTb({ ...tb, note: ok ? 'Copied as CSV. It clears from the clipboard after 1 minute.' : 'Could not copy.' }); }} accessibilityLabel="Copy table as CSV" style={{ marginTop: 10 }}><View style={{ height: 42, borderRadius: 14, backgroundColor: 'rgba(142,168,255,.3)', borderWidth: 1, borderColor: '#8ea8ff', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Copy as CSV</Text></View></Pressable>
                            {tb.note ? <Text style={{ color: '#5ee7b5', fontSize: 12, marginTop: 6 }}>{tb.note}</Text> : null}
                            <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>Columns are worked out from where the words sit, so check every cell before you use it.</Text>
                          </View>
                        )
                      ) : null}
                    </View>
                  ))}
                  {scr === 'hand' ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 12, lineHeight: 18 }}>These words were read from handwriting. Expect mistakes and check every word before you save.</Text> : null}
                  <Lab t="SAVE IT IN" />
                  {sug && sug.why ? <Text style={{ color: '#8fe9e2', fontSize: 12.5, marginBottom: 8, lineHeight: 18 }}>{sug.why}. Please check it.</Text> : <Text style={{ color: dim, fontSize: 12.5, marginBottom: 8 }}>Pick the category for this paper.</Text>}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {cats.map((x) => { const on = usedCat === x.key; return (
                      <Pressable key={x.key} onPress={() => { light(); setCat(x.key); }} accessibilityLabel={x.name}><View style={{ paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: on ? x.c : 'rgba(255,255,255,.14)', backgroundColor: on ? x.c + '55' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{x.name}</Text></View></Pressable>
                    ); })}
                  </View>
                  <Lab t="TITLE (OPTIONAL)" /><Inp value={title || (sug ? sug.title : '')} onChangeText={setTitle} placeholder="Name of this document" />
                  <Lab t="NUMBER (OPTIONAL)" /><Inp value={num || (sug ? sug.number : '')} onChangeText={setNum} placeholder="Document number" />
                  {usedCat && findCat(cats, usedCat).exp.mode === 'none' ? <Text style={{ color: dim, fontSize: 12, marginTop: 14 }}>This category does not use an end date.</Text> : (
                    <>
                      <Lab t="END DATE FOUND" />
                      {dates.length ? dates.map((d, i) => { const on = (exp || (sug ? sug.expiry : '')) === d.date && exp !== 'none'; return (
                        <Pressable key={d.date + i} onPress={() => { light(); setExp(d.date); }} accessibilityLabel={'Use ' + d.date}><View style={{ ...box, marginTop: 8, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.2)', backgroundColor: on ? 'rgba(142,168,255,.2)' : 'rgba(255,255,255,.06)' }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{d.date} · {d.label}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 3 }}>Found in: “{d.line}”</Text></View></Pressable>
                      ); }) : <Text style={{ color: dim, fontSize: 12.5 }}>No date found. You can type one on the next screen.</Text>}
                      {dates.length ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>Dates like 03/04/2027 are read as day/month/year. If your paper writes month first, check the date.</Text> : null}
                      {dates.length ? <Pressable onPress={() => { light(); setExp('none'); }} accessibilityLabel="No end date"><View style={{ ...box, marginTop: 8, borderColor: exp === 'none' ? '#8ea8ff' : 'rgba(255,255,255,.2)', backgroundColor: exp === 'none' ? 'rgba(142,168,255,.2)' : 'rgba(255,255,255,.06)' }}><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>None of these</Text></View></Pressable> : null}
                    </>
                  )}
                  {msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 12 }}>{msg}</Text> : null}
                  <Go label="Continue to save" onPress={done} />
                  <Go label="Back to pages" onPress={() => setStep('pages')} primary={false} />
                  <Text style={{ color: dim, fontSize: 11.5, marginTop: 12, lineHeight: 16 }}>Nothing is saved yet. The next screen shows every box so you can check it. {photoSyncOn() ? 'Pictures are saved to your account too.' : 'Pictures stay on this phone only.'} The words stay on this phone only. Only the details you save are backed up.</Text>
                </>
              )}
            </KbScroll>
          </View>
        </Modal>
      ) : null}
    </>
  );
}
