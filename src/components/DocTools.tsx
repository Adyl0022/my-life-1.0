import React, { useMemo, useState } from 'react';
import { View, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import { Inp } from './Ui';
import { Lab } from './ColUi';
import { KbScroll } from './KbScroll';
import { SearchField } from './Shine';
import { LineIcon } from './LineIcon';
import { Chevron } from './Chevron';
import { findCat, catKeyOf, maskNum, type Cat } from '../lib/docCats';
import { askText, keyDetails, diffText, snippetFor } from '../lib/docAi';
import type { Doc } from '../lib/documents';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const box = { marginTop: 10, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

function Shell({ title, sub, onClose, children }: { title: string; sub: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#1b0f26' }}>
        <LinearGradient colors={['#1b0f26', '#2c1340', '#10244a']} locations={[0, 0.48, 1]} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <KbScroll contentContainerStyle={{ padding: 20, paddingTop: 52, paddingBottom: 60 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 24, marginTop: -3 }}>‹</Text></View></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>{title}</Text><Text style={{ color: dim, fontSize: 12 }}>{sub}</Text></View>
          </View>
          {children}
        </KbScroll>
      </View>
    </Modal>
  );
}

function Go({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 14, opacity: disabled ? 0.5 : 1 }}>
      <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{label}</Text></LinearGradient>
    </Pressable>
  );
}

/** A list of papers to choose from. `max` is how many can be chosen at once. */
function Pick({ docs, cats, otx, sel, setSel, max }: { docs: Doc[]; cats: Cat[]; otx: Record<string, string>; sel: number[]; setSel: (x: number[]) => void; max: number }) {
  if (!docs.length) return <Text style={{ color: dim, fontSize: 13, marginTop: 14, lineHeight: 19 }}>You have no papers yet. Add one in Documents first.</Text>;
  return (
    <View style={{ marginTop: 6 }}>
      {docs.map((d) => {
        const on = sel.includes(d.id); const c = findCat(cats, catKeyOf(d)); const has = !!(otx && otx[String(d.id)]);
        return (
          <Pressable key={d.id} onPress={() => { light(); setSel(on ? sel.filter((x) => x !== d.id) : max === 1 ? [d.id] : sel.length >= max ? [...sel.slice(1), d.id] : [...sel, d.id]); }} accessibilityLabel={d.title}>
            <View style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.2)', backgroundColor: on ? 'rgba(142,168,255,.2)' : 'rgba(255,255,255,.06)' }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.c + '22', borderWidth: 1, borderColor: c.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={c.icon} c={c.c} size={21} /></View>
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{d.title}</Text><Text style={{ color: has ? '#5ee7b5' : dim, fontSize: 11.5, marginTop: 2 }}>{c.name} · {has ? 'Words saved' : 'No words saved'}</Text></View>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.35)', backgroundColor: on ? '#8ea8ff' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>✓</Text> : null}</View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const Row = ({ k, v, warn }: { k: string; v: string; warn?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}><Text style={{ width: 104, color: dim, fontSize: 12.5 }}>{k}</Text><Text style={{ flex: 1, color: warn ? '#ffd593' : W, fontSize: 13.5, fontWeight: '700' }}>{v}</Text></View>
);

type Tool = '' | 'search' | 'details' | 'ask' | 'compare';
const TOOLS: { k: Tool; name: string; sub: string; icon: string; c: string }[] = [
  { k: 'search', name: 'Search inside papers', sub: 'Find a word in the words you saved', icon: 'search', c: '#5ee7df' },
  { k: 'details', name: 'Key details', sub: 'Dates, amounts and contacts found in a paper', icon: 'permit', c: '#ffd24a' },
  { k: 'ask', name: 'Ask a paper', sub: 'Finds and quotes the matching lines', icon: 'spark', c: '#b794ff' },
  { k: 'compare', name: 'Compare two papers', sub: 'See what is the same and what is different', icon: 'cal', c: '#ff9aa9' },
];

/** AI Studio, part 2: tools that work on the papers you already saved. Plain rules on this phone, no chat AI and nothing sent online. */
export function DocTools({ docs, cats, otx, onOpen }: { docs: Doc[]; cats: Cat[]; otx: Record<string, string>; onOpen: (d: Doc) => void }) {
  const [tool, setTool] = useState<Tool>(''); const [q, setQ] = useState(''); const [sel, setSel] = useState<number[]>([]); const [ans, setAns] = useState<null | ReturnType<typeof askText>>(null);
  const [asked, setAsked] = useState(''); const [cmp, setCmp] = useState(false);
  const words = (d: Doc) => (otx && otx[String(d.id)]) || '';
  const open = (t: Tool) => { light(); setTool(t); setQ(''); setSel([]); setAns(null); setAsked(''); setCmp(false); };
  const close = () => setTool('');
  const found = useMemo(() => {
    const n = q.trim().toLowerCase(); if (!n) return [];
    return docs.map((d) => ({ d, inWords: snippetFor(words(d), q), inTitle: (d.title + ' ' + (d.number || '')).toLowerCase().includes(n) })).filter((x) => x.inWords || x.inTitle);
  }, [docs, q, otx]);
  const one = docs.find((d) => d.id === sel[0]); const two = docs.find((d) => d.id === sel[1]);
  const diff = cmp && one && two && words(one) && words(two) ? diffText(words(one), words(two)) : null;
  const field = (d: Doc) => { const c = findCat(cats, catKeyOf(d)); return { Category: c.name, Title: d.title, Number: d.number ? maskNum(d.number) : '—', 'End date': d.expiry || '—' }; };
  const wcount = docs.filter((d) => words(d)).length;

  return (
    <>
      <Lab t="TOOLS FOR YOUR PAPERS" />
      {TOOLS.map((t) => (
        <Pressable key={t.k} onPress={() => open(t.k)} accessibilityLabel={t.name}>
          <View style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: t.c + '55' }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: t.c + '22', borderWidth: 1, borderColor: t.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={t.icon as any} c={t.c} size={22} /></View>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{t.name}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>{t.sub}</Text></View>
            <Chevron dir="right" size={20} />
          </View>
        </Pressable>
      ))}
      <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{wcount ? wcount + (wcount === 1 ? ' paper has' : ' papers have') + ' words saved on this phone.' : 'No words saved yet. Scan or upload a paper above and its words are kept on this phone only.'}</Text>

      {tool === 'search' ? (
        <Shell title="Search inside papers" sub="Names, numbers and saved words" onClose={close}>
          <View style={{ marginTop: 16 }}><SearchField value={q} onChangeText={setQ} placeholder="Search words in your papers…" /></View>
          {q.trim() && !found.length ? <Text style={{ color: dim, fontSize: 13.5, marginTop: 16 }}>Nothing found for “{q.trim()}”.</Text> : null}
          {found.map(({ d, inWords, inTitle }) => (
            <Pressable key={d.id} onPress={() => { close(); onOpen(d); }} accessibilityLabel={'Open ' + d.title}>
              <View style={box}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{d.title}</Text><Text style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 2 }}>{findCat(cats, catKeyOf(d)).name}{inTitle ? ' · in the title' : ''}</Text>{inWords ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>“{inWords}”</Text> : null}</View>
            </Pressable>
          ))}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>Only papers scanned in AI Studio have words to search. The search stays on this phone.</Text>
        </Shell>
      ) : null}

      {tool === 'details' ? (
        <Shell title="Key details" sub="Found by simple rules, not by AI" onClose={close}>
          <Lab t="CHOOSE A PAPER" />
          <Pick docs={docs} cats={cats} otx={otx} sel={sel} setSel={setSel} max={1} />
          {one ? (
            <View style={{ ...box, marginTop: 16 }}>
              <Text style={{ color: W, fontSize: 16, fontWeight: '800', marginBottom: 6 }}>{one.title}</Text>
              <Row k="Category" v={findCat(cats, catKeyOf(one)).name} />
              {one.number ? <Row k="Number" v={maskNum(one.number)} /> : null}
              {one.expiry ? <Row k="End date" v={one.expiry} /> : null}
              {words(one) ? keyDetails(words(one)).map((x, i) => <Row key={i} k={x.label} v={x.value} />) : <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>No words are saved for this paper, so only the details you typed are shown. Scan it in AI Studio to find more.</Text>}
            </View>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>These are not a written summary. They are dates, amounts, emails and phone numbers picked out of the words. Please check them against the paper. A written summary needs a language model and comes in a later update.</Text>
        </Shell>
      ) : null}

      {tool === 'ask' ? (
        <Shell title="Ask a paper" sub="Search that quotes the paper, not a chat AI" onClose={close}>
          <Lab t="CHOOSE A PAPER" />
          <Pick docs={docs} cats={cats} otx={otx} sel={sel} setSel={(x) => { setSel(x); setAns(null); }} max={1} />
          <Lab t="YOUR QUESTION" />
          <Inp value={q} onChangeText={(v: string) => { setQ(v); setAns(null); }} placeholder="e.g. When does it end?" />
          <Go label="Find it" disabled={!one || !q.trim()} onPress={() => { light(); setAsked(q.trim()); setAns(one && words(one) ? askText(words(one), q) : []); }} />
          {ans && one ? (
            !words(one) ? <Text style={{ color: '#ffd593', fontSize: 13, marginTop: 14, lineHeight: 19 }}>No words are saved for this paper. Scan it in AI Studio first.</Text>
            : ans.length ? (
              <View style={{ marginTop: 6 }}><Lab t={'FOUND IN ' + one.title.toUpperCase()} />{ans.map((p, i) => (<View key={i} style={box}><Text style={{ color: W, fontSize: 14, lineHeight: 20 }}>“{p.text}”</Text><Text style={{ color: dim, fontSize: 11, marginTop: 6 }}>Matches {p.hits} of your words</Text></View>))}</View>
            ) : <View style={box}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>I could not find that in this paper.</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>No line mentions “{asked}”. Try other words, or check that the words were read correctly.</Text></View>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>This looks for your words in the saved text and shows the lines it finds. It does not understand the paper or make up answers.</Text>
        </Shell>
      ) : null}

      {tool === 'compare' ? (
        <Shell title="Compare two papers" sub="Choose two papers" onClose={close}>
          <Lab t="CHOOSE TWO PAPERS" />
          <Pick docs={docs} cats={cats} otx={otx} sel={sel} setSel={(x) => { setSel(x); setCmp(false); }} max={2} />
          <Go label="Compare" disabled={sel.length < 2} onPress={() => { light(); setCmp(true); }} />
          {cmp && one && two ? (
            <>
              <Lab t="DETAILS" />
              <View style={box}>
                {(Object.keys(field(one)) as (keyof ReturnType<typeof field>)[]).map((k) => { const a = field(one)[k], b = field(two)[k]; const same = a === b; return (
                  <View key={k} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: dim, fontSize: 11.5 }}>{k}{same ? ' · same' : ' · different'}</Text><Text style={{ color: same ? W : '#ffd593', fontSize: 13.5, fontWeight: '700', marginTop: 2 }}>{a}</Text>{same ? null : <Text style={{ color: '#5ee7df', fontSize: 13.5, fontWeight: '700', marginTop: 2 }}>{b}</Text>}</View>
                ); })}
              </View>
              <Lab t="WORDS" />
              {diff ? (
                <View style={box}>
                  <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{diff.pct}% of the lines are the same</Text>
                  <Text style={{ color: dim, fontSize: 12.5, marginTop: 3 }}>{diff.same} lines match · {diff.onlyA.length} only in the first · {diff.onlyB.length} only in the second</Text>
                  {diff.onlyA.slice(0, 12).map((l, i) => <Text key={'a' + i} style={{ color: '#ffd593', fontSize: 12.5, marginTop: 8, lineHeight: 18 }}>First only: {l}</Text>)}
                  {diff.onlyB.slice(0, 12).map((l, i) => <Text key={'b' + i} style={{ color: '#5ee7df', fontSize: 12.5, marginTop: 8, lineHeight: 18 }}>Second only: {l}</Text>)}
                  {diff.onlyA.length > 12 || diff.onlyB.length > 12 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>Only the first 12 lines of each are shown.</Text> : null}
                </View>
              ) : <Text style={{ color: '#ffd593', fontSize: 12.5, lineHeight: 18 }}>Words are not saved for both papers, so only the details are compared. Scan both in AI Studio to compare the words too.</Text>}
            </>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>Lines are compared as written, so a small reading mistake counts as a difference. Numbers stay hidden.</Text>
        </Shell>
      ) : null}
    </>
  );
}
