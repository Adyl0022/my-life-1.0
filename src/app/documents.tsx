import { BackIcon } from '../components/BackIcon';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PlainWork } from '../components/LiveWork';
import { SafeImage } from '../components/SafeImage';
import { photoSyncOn } from '../lib/sync';
import { KbScroll } from '../components/KbScroll';
import { View, Animated, Easing, Modal, ScrollView, Image, Platform, KeyboardAvoidingView, BackHandler, Alert } from 'react-native';
import { Pressable } from '../components/Press';
import { HoldMenu, holdBuzz } from '../components/HoldMenu';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from '../components/Txt';
import { RecordPage, Intro, StillBg } from '../components/RecordHubUi';
import { DocArt } from '../components/DocArt';
import { SearchField } from '../components/Shine';
import { Inp, DateField, TimeField, W } from '../components/Ui';
import { PrivateNote, Sections, Lab, Tile } from '../components/ColUi';
import { useStored } from '../lib/store';
import { confirmDelete, showAlert } from '../lib/dialog';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { tryForm } from '../lib/num';
import { takePhoto, scanDocument, docFromGallery, SCAN_Q, type ScanQ } from '../lib/photo';
import { askPaper, allowLockingPaper, usePaperLock } from '../lib/paperLock';
import { EMPTY_FILES, live as liveFiles, bytesText, kindMeta, setTrashDays, type FileStore } from '../lib/files';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { packOf } from '../lib/tax/registry';
import { regionCountry } from '../lib/region';
import { LineIcon, type LineName } from '../components/LineIcon';
import { Toggle } from '../components/Toggle';
import { EqPills } from '../components/TabSlide';
import { DocPacks } from '../components/DocPacks';
import { CopyRow, ShareSheet, exportPdf } from '../components/DocShare';
import { RenewGuideSheet } from '../components/RenewGuideSheet';
import { DocTools } from '../components/DocTools';
import { AiStudioHow } from '../components/AiStudioHow';
import { useDocLock, setDocLock, askUnlock } from '../lib/docLock';
import * as Haptics from '../lib/haptics';
import { CATS, EMPTY_CATS, allCats, catKeyOf, findCat, kindOf, legacyKindLabel, fieldsFor, numberProblem, maskNum, isCustomKey, type Cat, type CatStore, type CustomCat } from '../lib/docCats';
import { Chevron } from '../components/Chevron';
import { CardWallet, CardHero } from '../components/CardWallet';
import { walletKind } from '../lib/cardLook';
import { TaxRelief } from '../components/TaxRelief';
import { DocBackup } from '../components/DocBackup';
import { Late, Reveal, Stage, SlowArt, useLateShown } from '../components/Late';
import { readReceipt, suggestGroup } from '../lib/taxRelief';
import { readEA } from '../lib/eaRead';
import { keepUntil, keepLine } from '../lib/tax/keep';
import { readWithAi, aiReadNote, askAiNotice } from '../lib/aiRead';
import { onlineOn } from '../lib/onlineAi';
import { syncTaxReminder } from '../lib/taxRemind';
import { FilterSheet, HomePick, AddSheet, useStorageUsed, NO_FILTER, filterOn, passes, sorter, type DocFilter } from '../components/DocHome';
import { HOME_DEFAULT } from '../lib/docCats';
import { CatFields, fxProblem, CustomCatSheet, ManageSheet } from '../components/DocCatUi';
import { DOC_TYPES, TABS, REMINDS, EMPTY_DOCS, DOCREM_DEFAULT, REM_DAYS, type DocRem, typeOf, statusOf, bySoon, validDate, readText, guessType, scanPhoto, ymd, type Doc, type DocStore, type DocTab, type Remind, type Read } from '../lib/documents';

const MED_NOTICE = 'med_doc_notice_v1';
const dim = 'rgba(255,255,255,.62)';
// Eases a page in when it opens, so moving between categories is gentle.
// The moving background art is heavy to draw, so it comes in after the page has opened and fades in. The page itself opens at once, without lag.
function LateArt({ children }: { children: React.ReactNode }) {
  return <SlowArt>{children}</SlowArt>;
}
function FadeIn({ children }: { children: React.ReactNode }) {
  // On the page's first opening (still under its light copy) the cards have their own entrance, so this fade is only for tab changes later.
  const go = useLateShown(); const opening = useRef(!go).current;
  const v = useRef(new Animated.Value(opening ? 1 : 0)).current; const [moving, setMoving] = useState(!opening);
  useEffect(() => { if (!go || opening) return; const a = Animated.timing(v, { toValue: 1, duration: 720, easing: Easing.out(Easing.cubic), useNativeDriver: true }); a.start(() => setMoving(false)); return () => a.stop(); }, [go]); // eslint-disable-line react-hooks/exhaustive-deps
  // Drawn as one picture while it fades, so card shadows never show through as dark boxes on Android (the 14 px margin keeps them inside).
  return <Animated.View needsOffscreenAlphaCompositing={moving} style={{ margin: -14, padding: 14, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>{children}</Animated.View>;
}
function Ring({ s }: { s: ReturnType<typeof statusOf> }) {
  const r = 20, C = 2 * Math.PI * r;
  if (s.ring == null) return <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 22, fontWeight: '700' }}>∞</Text></View>;
  return (
    <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={46} height={46} viewBox="0 0 46 46" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={23} cy={23} r={r} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth={4.5} />
        <Circle cx={23} cy={23} r={r} fill="none" stroke={s.col} strokeWidth={4.5} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0.04, s.ring))} />
      </Svg>
      <Text style={{ color: W, fontSize: 10.5, fontWeight: '800' }}>{s.val}</Text>
    </View>
  );
}
/** The "keep until" line of a Malaysian tax receipt. Other countries have their own rules, so they get no line. */
function keepOf(d: Doc, cat: Cat): string {
  if (cat.key !== 'tax' || (d.cat ? kindOf(d, cat) : '') !== 'Receipt') return '';
  const fx = d.fx || {}; if ((fx.taxCc || regionCountry().cc).toUpperCase() !== 'MY') return '';
  const y = /^\d{4}$/.test((fx.year || '').trim()) ? fx.year.trim() : (fx.pdate || '').slice(0, 4);
  const k = keepUntil(y); return k ? keepLine(k) : '';
}
function Row({ d, cat, onPress, onHold, extra }: { d: Doc; cat: Cat; onPress: () => void; onHold?: () => void; extra?: string }) {
  const t = { c: cat.c, key: cat.icon, lab: (d.cat ? kindOf(d, cat) : legacyKindLabel(d)).toUpperCase() }, s = statusOf(d);
  return (
    <Pressable onPress={onPress} onLongPress={onHold} accessibilityLabel={'Open ' + d.title} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: s.n != null && s.n < 0 ? 'rgba(255,107,129,.6)' : s.n != null && s.n <= 30 ? 'rgba(255,210,74,.5)' : 'rgba(255,255,255,.2)', backgroundColor: s.n != null && s.n < 0 ? 'rgba(255,107,129,.16)' : s.n != null && s.n <= 30 ? 'rgba(255,210,74,.1)' : 'rgba(255,255,255,.07)' }}>
        <LinearGradient colors={s.n != null && s.n < 0 ? ['rgba(255,107,129,.3)', 'rgba(255,107,129,.08)'] : s.n != null && s.n <= 30 ? ['rgba(255,210,74,.26)', 'rgba(255,210,74,.04)'] : ['rgba(255,255,255,.12)', 'rgba(255,255,255,.03)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14 }}>
          <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: (s.hot ? '#ff6b81' : t.c) + '22', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: (s.hot ? '#ff6b81' : t.c) + '88' }}><LineIcon name={t.key} c={s.hot ? '#ff8a9b' : t.c} size={24} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: '#8fe9e2', fontSize: 9.5, fontWeight: '800', letterSpacing: 1.1 }}>{t.lab}</Text>
            <Text numberOfLines={1} style={{ color: W, fontSize: 16, fontWeight: '800', marginTop: 2 }}>{d.title}</Text>
            <Text numberOfLines={1} style={{ color: s.col, fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>{s.txt}</Text>
            {extra ? <Text numberOfLines={1} style={{ color: '#8fe9e2', fontSize: 11.5, fontWeight: '700', marginTop: 2 }}>{extra}</Text> : null}
          </View>
          <Ring s={s} />
        </View>
      </View>
    </Pressable>
  );
}

function Detail({ d, cat, onEdit, onAddPhoto, onClose, onRemind }: { d: Doc; cat: Cat; onEdit: () => void; onAddPhoto: (a: 'scan' | 'upload') => void; onClose: () => void; onRemind: (r: Remind) => void }) {
  const t = { lab: (d.cat ? kindOf(d, cat) : legacyKindLabel(d)).toUpperCase() }, s = statusOf(d); const [rv, setRv] = useState(false); const kd = d.cat ? kindOf(d, cat) : legacyKindLabel(d); const fx = d.fx || {}; const [big, setBig] = useState(false); const [bi, setBi] = useState(0); const [rn, setRn] = useState(false); const [sh, setSh] = useState(false); const [pm, setPm] = useState('');
  const pages = [d.photo, ...(d.photos || [])].filter(Boolean) as string[];
  const sug = cat.key === 'passport' || d.type === 'passport' ? '6m' : d.type === 'bank' || d.type === 'warranty' || d.type === 'insurance' ? '1m' : '3m'; const sugN = (REMINDS.find((x) => x.k === sug) as any).n;
  const rem = REMINDS.find((x) => x.k === d.remind); const router = useRouter();
  const line = (k: string, v: string) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
      <Text style={{ color: dim, fontSize: 13 }}>{k}</Text><Text style={{ color: W, fontSize: 14, fontWeight: '700', flexShrink: 1, textAlign: 'right' }} selectable>{v}</Text>
    </View>
  );
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#0f1a33' }}>
        <StillBg animate={false} />
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 52, paddingBottom: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><BackIcon c={W} /></View></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{t.lab}</Text><Text numberOfLines={2} style={{ color: W, fontSize: 22, fontWeight: '800' }}>{d.title}</Text></View>
          </View>
          {!d.lock && walletKind(cat.key, kd) ? <CardHero d={d} wk={walletKind(cat.key, kd) as any} /> : null}
          {d.photo ? (
            <Pressable onPress={() => { setBi(0); setBig(true); }} accessibilityLabel="View photo" style={{ marginTop: 20 }}>
              <View style={{ borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.06)' }}>
                <SafeImage source={{ uri: d.photo }} style={{ width: '100%', aspectRatio: 1.58 }} resizeMode="contain" />
              </View>
              <Text style={{ color: dim, fontSize: 11.5, textAlign: 'center', marginTop: 8 }}>Tap the photo to see it full screen</Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => Alert.alert('Add a photo', 'Take a photo of the real card or paper, then crop it. Or choose a photo from your gallery.', [{ text: 'Take a photo', onPress: () => onAddPhoto('scan') }, { text: 'Choose from gallery', onPress: () => onAddPhoto('upload') }, { text: 'Cancel', style: 'cancel' }])} accessibilityLabel="Add a photo" style={{ marginTop: 20, height: 150, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,.3)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.05)' }}>
              <LineIcon name="photo" c="rgba(255,255,255,.8)" size={32} /><Text style={{ color: W, fontSize: 14, fontWeight: '700', marginTop: 8 }}>No photo yet</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>Tap to take a photo or choose one</Text>
            </Pressable>
          )}
          <View style={{ marginTop: 18, borderRadius: 20, borderWidth: 1, borderColor: s.hot ? 'rgba(255,107,129,.5)' : 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', paddingHorizontal: 16, paddingVertical: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 13 }}><Text style={{ color: dim, fontSize: 13 }}>Status</Text><Text style={{ color: s.col, fontSize: 14, fontWeight: '800' }}>{s.txt}</Text></View>
            {d.number ? (cat.num ? !!cat.num.secret : true) ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 14, paddingVertical: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
                <Text style={{ color: dim, fontSize: 13 }}>{cat.num ? cat.num.l.replace(/ \(.*\)$/, '') : 'Number'}</Text>
                <Pressable onPress={() => setRv(!rv)} accessibilityLabel={rv ? 'Hide number' : 'Show number'} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
                  <Text style={{ color: W, fontSize: 14, fontWeight: '700', flexShrink: 1, textAlign: 'right' }} selectable={rv}>{rv ? d.number : maskNum(d.number)}</Text>
                  <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: '#8fe9e2', fontSize: 11.5, fontWeight: '800' }}>{rv ? 'Hide' : 'Show'}</Text></View>
                </Pressable>
              </View>
            ) : line(cat.num ? cat.num.l.replace(/ \(.*\)$/, '') : 'Number', d.number) : null}
            {d.cat ? line('Type', kd) : null}
            {d.expiry ? line(cat.exp.label || (d.type === 'warranty' ? 'Warranty ends' : 'Expires'), d.expiry.split('-').reverse().join('/')) : cat.exp.mode === 'none' ? null : line(cat.exp.label || 'Expiry', 'No expiry')}
            {fieldsFor(cat, kd).flatMap((sc) => sc.fs).filter((f) => fx[f.k]).map((f) => line(f.l, f.t === 'd' ? fx[f.k].split('-').reverse().join('/') : fx[f.k]))}
            {fx.owner ? line('Belongs to', fx.owner) : null}
            {fx.tags ? line('Tags', fx.tags) : null}
            {d.expiry ? line('Reminder', rem && rem.k !== 'off' ? rem.n : 'None') : null}
            {d.note ? line('Note', d.note) : null}
          </View>
          {pages.length > 1 ? (
            <View style={{ marginTop: 14 }}>
              <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginBottom: 8 }}>PAGES · {pages.length}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
                {pages.map((u, k) => (<Pressable key={k} onPress={() => { setBi(k); setBig(true); }} accessibilityLabel={'Page ' + (k + 1)}><View style={{ alignItems: 'center' }}><SafeImage source={{ uri: u }} style={{ width: 64, height: 84, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)' }} /><Text numberOfLines={1} style={{ color: dim, fontSize: 10.5, marginTop: 4, maxWidth: 70 }}>{(cat.pages && cat.pages[k]) || 'Page ' + (k + 1)}</Text></View></Pressable>))}
              </ScrollView>
            </View>
          ) : null}
          <CopyRow number={d.number} name={d.title} />
          {cat.key === 'driving' || cat.key === 'insurance' ? (
            <Pressable onPress={() => router.push('/vehicle')} accessibilityLabel="Open My Vehicle" style={({ pressed }) => ({ marginTop: 14, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.07)' }}>
                <View style={{ width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(125,240,198,.18)', borderWidth: 1, borderColor: 'rgba(125,240,198,.5)' }}><LineIcon name="car" c="#7df0c6" size={22} /></View>
                <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Open My Vehicle</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 1 }}>Road tax, insurance and service dates of your vehicle</Text></View>
                <Text style={{ color: '#fff', fontSize: 22 }}>›</Text>
              </View>
            </Pressable>
          ) : null}
          <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setRn(true); }} accessibilityLabel="How to renew" style={({ pressed }) => ({ marginTop: 16, transform: [{ scale: pressed ? 0.985 : 1 }], borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' })}>
            <LinearGradient colors={['rgba(124,156,255,.4)', 'rgba(183,148,255,.3)', 'rgba(255,180,94,.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}><LineIcon name="repeat" c="#fff" size={20} w={1.7} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '800' }}>How to renew</Text><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, marginTop: 2 }}>Steps and what to bring</Text></View>
              <Text style={{ color: '#fff', fontSize: 22 }}>›</Text>
            </LinearGradient>
          </Pressable>
          {pages.length ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <Pressable onPress={() => setSh(true)} accessibilityLabel="Share with a note" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}><View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Share with a note</Text></View></Pressable>
              {pages.length > 1 ? <Pressable onPress={async () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setPm('Making the PDF…'); const r = await exportPdf(pages, d.title, undefined, undefined, () => setPm('')); setPm(r === 'ok' ? '' : r === 'web' ? 'Making a PDF works in the Android app.' : 'Could not make the PDF. Please try again.'); }} accessibilityLabel="Export as one PDF" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}><View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Export as one PDF</Text></View></Pressable> : null}
            </View>
          ) : null}
          {pm ? (/^Making/.test(pm) ? <PlainWork label={pm} /> : <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 10 }}>{pm}</Text>) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{photoSyncOn() ? "Pictures are saved to your account too." : "Pictures stay on this phone only."} Sharing and the PDF are made on the phone.</Text>
          <Pressable onPress={onEdit} accessibilityLabel="Edit document" style={{ marginTop: 20 }}><LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Edit</Text></LinearGradient></Pressable>
        </ScrollView>
        {big && pages[bi] ? (
          <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={() => setBig(false)}>
            <Pressable onPress={() => setBig(false)} style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.94)', padding: 16, justifyContent: 'center' }}><SafeImage source={{ uri: pages[bi] }} style={{ width: '100%', height: '85%' }} resizeMode="contain" /></Pressable>
          </Modal>
        ) : null}
        {rn ? <RenewGuideSheet type={d.type} title={d.title} country={d.country} onClose={() => setRn(false)} suggestLabel={d.expiry && d.remind !== sug ? 'Set my reminder for ' + sugN : undefined} onRemind={() => { onRemind(sug as Remind); setRn(false); }} /> : null}
        {sh && pages.length ? <ShareSheet pages={pages} title={d.title} onClose={() => setSh(false)} /> : null}
      </View>
    </Modal>
  );
}

type Form = { id: number; cat: string; kind: string; fx: Record<string, string>; type: string; title: string; number: string; expiry: string; noExp: boolean; remind: Remind; lock?: boolean; photo: string; photos: string[]; logo?: string; nlogo?: string; note: string; country: 'MY' | 'other'; ocr?: string };
const blank = (c: Cat): Form => ({ id: 0, cat: c.key, kind: c.kinds[0], fx: {}, type: c.legacy, title: '', number: '', expiry: ymd(new Date(Date.now() + 365 * 86400000)), noExp: c.exp.mode !== 'req', remind: c.remind as Remind, photo: '', photos: [], note: '', country: 'MY' });

function Sheet({ f, setF, cats, auto, shoot, onSave, onDelete, onClose }: { f: Form; setF: (x: Form) => void; cats: Cat[]; auto?: '' | 'scan' | 'upload'; shoot?: number; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [view, setView] = useState(false); const [tried, setTried] = useState(false); const [lkMsg, setLkMsg] = useState(''); const [pg, setPg] = useState(-1); const [pmsg, setPmsg] = useState('');
  const set = (p: Partial<Form>) => setF({ ...f, ...p });
  const t = typeOf(f.type); const cat = findCat(cats, f.cat); const mode = cat.exp.mode;
  const fill = (base: Form, r: Read): Form => {
    const t = typeOf(base.type);
    const nm = r.name ? r.name.replace(/\b([A-Z])([A-Z]+)\b/g, (_m, x, y) => x + y.toLowerCase()) : '';
    return { ...base, title: base.title.trim() ? base.title : (nm ? t.label + ' · ' + nm : base.title), number: r.number || base.number, expiry: r.expiry || base.expiry, noExp: r.expiry ? false : base.noExp };
  };
  // Tax receipt: the person taps this when the reader on the phone missed something. The photo goes to Online AI only after the person agrees.
  const aiReceipt = async () => {
    if (busy || !f.photo) return;
    if (!onlineOn()) { setMsg(aiReadNote('off')); return; }
    if (!(await askAiNotice())) return;
    setBusy(true); setMsg('');
    try {
      const r = await readWithAi(f.photo);
      if (!('text' in r)) { setMsg(aiReadNote(r.why, (r as any).dbg)); setBusy(false); return; }
      const rc = readReceipt(r.text); const got = rc.merchant || rc.pdate || rc.amount; const fx0 = f.fx || {};
      const sg0 = fx0.relief ? '' : suggestGroup(rc.merchant, r.text);
      const fx1 = { ...fx0, ...(sg0 ? { relief: sg0 } : {}), ...(rc.merchant && !fx0.merchant ? { merchant: rc.merchant } : {}), ...(rc.pdate && !fx0.pdate ? { pdate: rc.pdate } : {}), ...(rc.amount && !fx0.amount ? { amount: rc.amount } : {}) };
      setF({ ...f, title: f.title.trim() ? f.title : rc.merchant || f.title, fx: fx1 });
      setMsg(got ? 'Online AI filled in what was still empty: ' + [rc.merchant && !fx0.merchant ? 'shop' : '', rc.pdate && !fx0.pdate ? 'date' : '', rc.amount && !fx0.amount ? 'amount' : ''].filter(Boolean).join(', ') + '. Reading can be wrong, so please check each one before you save. What you typed was not changed.' : 'Online AI could not find a shop, date or amount. Type them in.');
    } catch (e) { setMsg('Could not reach Online AI. Check your internet and try again.'); }
    setBusy(false);
  };
  const pick = async (camera: boolean) => {
    setBusy(true); setMsg('');
    try {
      const uri = camera ? await scanDocument() : await docFromGallery();
      if (uri) {
        const text = Platform.OS === 'web' ? null : await scanPhoto(uri);
        if (text != null && cat.key === 'tax' && f.kind !== 'Receipt') {
          // Employer year-end statement (EA form): suggest the labelled numbers. The person checks them on this screen before saving.
          const ea = readEA(text);
          if (ea) {
            const fx0 = f.fx || {};
            const fx1 = { ...fx0, ...(ea.gross && !fx0.gross ? { gross: ea.gross } : {}), ...(ea.pcb && !fx0.pcb ? { pcb: ea.pcb } : {}), ...(ea.payer && !fx0.payer ? { payer: ea.payer } : {}), ...(ea.year && !fx0.year ? { year: ea.year } : {}) };
            setF({ ...f, photo: uri, fx: fx1 });
            const names: Record<string, string> = { year: 'tax year', employer: 'employer', 'gross income': 'gross income', 'tax deducted': 'tax deducted' };
            setMsg(ea.found.length ? 'This looks like an EA form. I suggested: ' + ea.found.map((x) => names[x] || x).join(', ') + '. Forms look different from one employer to another, so compare each number with your paper before you save. Anything I was not sure of is left empty.' : 'This looks like an EA form, but I could not read the numbers safely. Please type them in from your paper.');
            setBusy(false); return;
          }
        }
        if (text != null && cat.key === 'tax' && f.kind === 'Receipt') {
          const rc = readReceipt(text); const got = rc.merchant || rc.pdate || rc.amount; const fx0 = f.fx || {};
          const sg0 = fx0.relief ? '' : suggestGroup(rc.merchant, text); const fx1 = { ...fx0, ...(sg0 ? { relief: sg0 } : {}), ...(rc.merchant && !fx0.merchant ? { merchant: rc.merchant } : {}), ...(rc.pdate && !fx0.pdate ? { pdate: rc.pdate } : {}), ...(rc.amount && !fx0.amount ? { amount: rc.amount } : {}) };
          setF({ ...f, photo: uri, title: f.title.trim() ? f.title : rc.merchant || f.title, fx: fx1 });
          setMsg(got ? 'I filled in what I could read: ' + [rc.merchant ? 'shop' : '', rc.pdate ? 'date' : '', rc.amount ? 'amount' : ''].filter(Boolean).join(', ') + (sg0 ? '. I also picked the group ' + sg0 + ' as a guess' : '') + '. Reading can be wrong, so please check each one before you save.' : 'Could not read this receipt. Try again in good light, or type it in.');
          setBusy(false); return;
        }
        const fresh = !f.id && !f.title.trim() && !f.number.trim();
        const g0 = text && fresh ? guessType(text) : null; const gk = g0 ? catKeyOf({ type: g0.type } as Doc) : ''; const sw = g0 && g0.sure && cat.key !== 'tax' && gk !== f.cat && cats.some((c) => c.key === gk) ? gk : '';
        const g = g0 && !sw && (!gk || gk === f.cat) ? g0 : null; const pre = sw ? 'This looks like a ' + typeOf(g0!.type).label.toLowerCase() + ', so it moved to ' + findCat(cats, sw).name + '. ' : ''; const ty = sw ? g0!.type : f.type;
        const r = text ? (readText(ty, text) || (ty !== f.type ? readText(f.type, text) : null)) : null; const base = sw ? { ...f, type: ty, photo: uri, cat: sw, kind: findCat(cats, sw).kinds[0], fx: {}, noExp: findCat(cats, sw).exp.mode !== 'req', remind: findCat(cats, sw).remind as Remind } : { ...f, photo: uri };
        if (text == null) { setF(base); setMsg(Platform.OS === 'web' ? 'Scanning works in the Android app. You can still type the details in.' : 'Scanning is not ready on this phone. You can still type the details in.'); }
        else if (!r) { setF(base); setMsg(pre + 'Could not read this photo. Try again in good light, hold the camera steady, or type it in.'); }
        else { setF(fill(base, r)); const sg = g && g.type !== f.type ? 'Looks like a ' + typeOf(g.type).label.toLowerCase() + (g.sure ? '. ' : ', but I am not sure. Check the record type above. ') : ''; setMsg(pre + sg + (r.sure ? '✓ The two code lines matched. Please still check each box.' : 'Read some details from the photo. Please check each box before you save.')); }
      }
    } catch (e: any) { setMsg(e && e.message === 'camera' ? 'Camera access is off. Allow it in Settings to scan, or choose a photo instead.' : 'Could not open the photo. Please try again.'); }
    setBusy(false);
  };
  useEffect(() => { if (auto) pick(auto === 'scan'); }, []);
  // "Take a photo now" from the no-photo question when saving a tax receipt.
  useEffect(() => { if (shoot) pick(true); }, [shoot]);
  const badDate = mode !== 'none' && !f.noExp && !validDate(f.expiry); const np = cat.num ? numberProblem(cat, f.number, f.kind) : '';
  const save = () => { setTried(true); tryForm('doc'); if (!f.title.trim() || badDate || np || fxProblem(cat, f.kind, f.fx)) return; onSave(); };
  const chip = (on: boolean, c = '#8ea8ff') => ({ paddingVertical: 10, paddingHorizontal: 4, borderRadius: 14, alignItems: 'center' as const, backgroundColor: on ? c + '55' : 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: on ? c : 'rgba(255,255,255,.14)' });
  const lab = (x: string) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 18, marginBottom: 8 }}>{x}</Text>;
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#0f1a33' }}>
        <StillBg animate={false} />
        <KbScroll contentContainerStyle={{ padding: 20, paddingTop: 52, paddingBottom: 40 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><BackIcon c={W} /></View></Pressable>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>{f.id ? 'Edit document' : 'Add document'}</Text><Text style={{ color: dim, fontSize: 12 }}>Scan it or type it in</Text></View>
            </View>
            <PrivateNote />
            <Sections>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: cat.c + '22', borderWidth: 1, borderColor: cat.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={cat.icon} c={cat.c} size={22} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>CATEGORY</Text><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{cat.name}</Text></View>
            </View>
            {cat.kinds.length > 1 ? (<>
              <Lab t={'RECORD TYPE'} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {cat.kinds.map((x) => (
                  <Pressable key={x} onPress={() => set({ kind: x, type: x === 'CIDB Green Card' ? 'cidb' : cat.legacy })} accessibilityLabel={x} style={{ width: '48.5%' }}>
                    <View style={{ ...chip(f.kind === x, cat.c), minHeight: 46, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700', textAlign: 'center', lineHeight: 17 }}>{x}</Text></View>
                  </Pressable>
                ))}
              </View>
            </>) : null}
            {cat.sensitive ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{cat.sensitive}</Text> : null}
            <Lab t={'FILL IT IN FOR YOU'} />
            <Pressable onPress={() => pick(true)} disabled={busy}><LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{busy ? null : <LineIcon name="camera" c="#fff" size={22} w={1.7} />}<Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{busy ? 'Reading…' : 'Scan with camera'}</Text></View></LinearGradient></Pressable>
            <Pressable onPress={() => pick(false)} disabled={busy} style={{ marginTop: 10, height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><LineIcon name="photo" c="#fff" size={22} /><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>Choose a photo</Text></View></Pressable>
            {msg ? <Text style={{ color: msg.startsWith('✓') ? '#5ee7b5' : '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 10, lineHeight: 18 }}>{msg}</Text> : null}
            {cat.key === 'tax' && f.kind === 'Receipt' && f.photo && Platform.OS !== 'web' ? (
              <View>
                <Pressable onPress={aiReceipt} disabled={busy} accessibilityLabel="Read with AI" style={{ marginTop: 10, height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(143,233,226,.5)', backgroundColor: 'rgba(143,233,226,.1)', alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Read with AI</Text></Pressable>
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>Missed something? This sends the photo over the internet to Google Gemini, through our server. You are asked first. It only fills what is still empty.</Text>
              </View>
            ) : null}
            <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>Add a photo of the real card or paper here. Take one with the camera and crop it to the edges, or choose one from your gallery. The words are read on this phone. The photo is not sent anywhere and is not backed up online. Only the details are.</Text>
            {f.photo ? (
              <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Pressable onPress={() => setView(true)}><SafeImage source={{ uri: f.photo }} style={{ width: 96, height: 64, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.1)' }} resizeMode="cover" /></Pressable>
                <Pressable onPress={() => confirmDelete('this photo', () => set({ photo: '' }), { title: 'Remove this photo?', yes: 'Remove' })} accessibilityLabel="Remove photo"><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>Remove photo</Text></View></Pressable>
              </View>
            ) : null}
            {f.photo ? (
              <>
                <Lab t="MORE PAGES (OPTIONAL)" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
                  {f.photos.map((u, k) => (<Pressable key={k} onPress={() => setPg(pg === k ? -1 : k)} accessibilityLabel={'Page ' + (k + 2)}><SafeImage source={{ uri: u }} style={{ width: 64, height: 84, borderRadius: 10, borderWidth: 2, borderColor: pg === k ? '#8ea8ff' : 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)' }} /></Pressable>))}
                </ScrollView>
                {pg >= 0 && f.photos[pg] ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    {[['‹ Earlier', -1], ['Later ›', 1]].map(([n, dd]) => (<Pressable key={n as string} onPress={() => { const j = pg + (dd as number); if (j < 0 || j >= f.photos.length) return; const a = f.photos.slice(); [a[pg], a[j]] = [a[j], a[pg]]; set({ photos: a }); setPg(j); }} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}><View style={{ height: 38, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{n as string}</Text></View></Pressable>))}
                    <Pressable onPress={() => confirmDelete('this page', () => { set({ photos: f.photos.filter((_, k) => k !== pg) }); setPg(-1); }, { title: 'Remove this page?', yes: 'Remove' })} accessibilityLabel="Remove page" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}><View style={{ height: 38, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,107,129,.5)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ff9aa9', fontSize: 12.5, fontWeight: '700' }}>Remove</Text></View></Pressable>
                  </View>
                ) : null}
                {f.photos.length < 9 ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    {[['Add page: camera', true], ['Add page: gallery', false]].map(([n, cam]) => (<Pressable key={n as string} onPress={async () => { setPmsg(''); try { const u = cam ? await scanDocument() : await docFromGallery(); if (u) set({ photos: [...f.photos, u] }); } catch (e: any) { setPmsg(e && e.message === 'camera' ? 'Camera access is off. Allow it in Settings, or choose a photo instead.' : 'Could not open the photo. Please try again.'); } }} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}><View style={{ height: 40, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{n as string}</Text></View></Pressable>))}
                  </View>
                ) : <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>That is the most pages for one paper (10).</Text>}
                {pmsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{pmsg}</Text> : null}
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>For papers with more than one side or page. Only the first page is read for details. {photoSyncOn() ? "All pages are saved to your account too." : "All pages stay on this phone only."}</Text>
              </>
            ) : null}
            <Lab t={'DETAILS'} />
            <Inp value={f.title} onChangeText={(x: string) => set({ title: x })} placeholder={'Name, e.g. ' + (cat.key === 'passport' ? 'My passport' : cat.key === 'financial' ? 'Maybank Visa' : cat.key === 'warranty' ? 'Samsung TV' : 'My ' + f.kind.toLowerCase())} maxLength={60} />
            {(tried || false) && !f.title.trim() ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>Please enter a name.</Text> : null}
            {cat.num ? <Inp style={{ marginTop: 9 }} value={f.number} onChangeText={(x: string) => set({ number: x })} placeholder={cat.num.l} maxLength={cat.num.max || 40} autoCapitalize="characters" /> : null}
            {np ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>{np}</Text> : null}
            {['passport', 'bank', 'idother', 'permit'].includes(f.type) ? (<>
              <Text style={{ color: dim, fontSize: 11.5, marginTop: 12, marginBottom: 7 }}>Issued in</Text>
              <EqPills tabs={['Malaysia', 'Another country']} index={f.country === 'other' ? 1 : 0} onChange={(i) => set({ country: i ? 'other' : 'MY' })} colors={['#7c9cff', '#b794ff']} fontSize={12.5} />
              <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>The How to renew steps match the country, so you only see what fits your paper.</Text>
            </>) : null}
            <CatFields cat={cat} kind={f.kind} fx={f.fx} setFx={(x) => set({ fx: x })} tried={tried} logos={{ logo: f.logo || '', nlogo: f.nlogo || '' }} setLogo={(k, v) => set({ [k]: v } as any)} preview={{ logo: f.logo, nlogo: f.nlogo, id: f.id, type: f.type, title: f.title.trim() || 'Card name', number: f.number, expiry: f.noExp ? '' : f.expiry, remind: f.remind, cat: f.cat, kind: f.kind, fx: f.fx }} />
            {mode !== 'none' ? (<>
            <Lab t={cat.exp.label.toUpperCase()} />
            {mode === 'optional' ? <Pressable onPress={() => set({ noExp: !f.noExp })} accessibilityLabel="No expiry" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: f.noExp ? '#8fe9e2' : 'rgba(255,255,255,.4)', backgroundColor: f.noExp ? 'rgba(143,233,226,.35)' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{f.noExp ? <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>✓</Text> : null}</View>
              <Text style={{ color: W, fontSize: 14, fontWeight: '600' }}>No date</Text>
            </Pressable> : null}
            {!f.noExp ? <DateField value={f.expiry} onChange={(x: string) => set({ expiry: x })} /> : null}
            {tried && badDate ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>Please pick a valid date.</Text> : null}
            <Lab t={'REMIND ME BEFORE'} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, opacity: f.noExp ? 0.4 : 1 }}>
              {REMINDS.map((x) => (<Pressable key={x.k} disabled={f.noExp} onPress={() => set({ remind: x.k })} style={{ width: '31.5%' }}><View style={chip(f.remind === x.k && !f.noExp, '#8fe9e2')}><Text numberOfLines={1} style={{ color: W, fontSize: 13, fontWeight: '700', textAlign: 'center' }}>{x.n}</Text></View></Pressable>))}
            </View>
            {f.noExp ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>No reminder is needed when there is no date.</Text> : null}
            </>) : null}
            <Lab t="LOCK THIS PAPER" />
            <Pressable onPress={async () => { setLkMsg(''); if (f.lock) { set({ lock: false }); return; } const r = await allowLockingPaper(); if (r === 'ok') set({ lock: true }); else if (r === 'nolock') setLkMsg('Set a fingerprint, face or screen lock on your phone first, then try again.'); }} accessibilityLabel="Lock this paper" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Ask for my lock to open it</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2, lineHeight: 17 }}>Uses your phone's fingerprint, face or PIN. Its picture is also hidden in File Manager until you open it.</Text></View>
              <Toggle on={!!f.lock} colors={['#7c9cff', '#b794ff']} />
            </Pressable>
            {lkMsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{lkMsg}</Text> : null}
            </Sections>
            <Pressable onPress={save} style={{ marginTop: 26 }} accessibilityLabel="Save document"><LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Save</Text></LinearGradient></Pressable>
            {onDelete ? <Pressable onPress={onDelete} style={{ marginTop: 12, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,107,129,.2)', borderWidth: 1, borderColor: 'rgba(255,120,140,.5)', alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Delete document"><Text style={{ color: '#ffb3bf', fontSize: 16, fontWeight: '800' }}>Delete document</Text></Pressable> : null}
        </KbScroll>
        {view && f.photo ? (
          <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={() => setView(false)}>
            <Pressable onPress={() => setView(false)} style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.94)', padding: 16, justifyContent: 'center' }}><SafeImage source={{ uri: f.photo }} style={{ width: '100%', height: '80%' }} resizeMode="contain" /><Text style={{ color: dim, fontSize: 12, textAlign: 'center', marginTop: 10 }}>Tap anywhere to close</Text></Pressable>
          </Modal>
        ) : null}
      </View>
    </Modal>
  );
}

const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const niceD = (v: string) => { const p = v.split('-'); return p.length === 3 ? +p[2] + ' ' + MON3[+p[1] - 1] + ' ' + p[0] : v; };
const SOON = { red: '#ff6b81', yel: '#ffd24a', blue: '#5ee7b5' }; // the same red, yellow and green the Planner uses

// Opens in two steps so the screen slides in at once: soft placeholders first, the real content a moment later.
export default function Documents() {
  // The light copy shows the same + button (drawn only), so nothing pops in next to the title when the real page takes over.
  const plusLook = <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 26, fontWeight: '300', marginTop: -2 }}>+</Text></LinearGradient>;
  // The search bar and the tab bar are drawn in the light copy too (look only), so they are there from the first frame instead of rising in under the title.
  const frameLook = (
    <View pointerEvents="none">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
        <View style={{ flex: 1 }}><SearchField value="" onChangeText={() => {}} placeholder="Search documents…" /></View>
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="filter" c="#fff" size={22} /></View>
      </View>
      <View style={{ marginTop: 12 }}><EqPills tabs={['Home', 'AI Studio', 'Packs', 'Settings']} index={0} onChange={() => {}} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
    </View>
  );
  return <Late shell={<RecordPage title="Documents" sub="Your Personal Document Vault" right={plusLook} lead={1}>{frameLook}</RecordPage>}><DocumentsInner /></Late>;
}

function DocumentsInner() {
  const [st, setSt] = useStored<DocStore>('ml_documents', EMPTY_DOCS);
  const [cs0, setCs] = useStored<CatStore>('ml_doccats', EMPTY_CATS);
  const cs: CatStore = { ...EMPTY_CATS, ...(cs0 || {}) };
  // The words read from a scan stay on this phone only. They are never part of the synced documents.
  const [otx, setOtx] = useStored<Record<string, string>>('ml_doctext', {});
  const docs = (st && st.docs) || [];
  const cats = allCats(cs);
  const lk = useDocLock(); const [lmsg, setLmsg] = useState('');
  usePaperLock();
  const router = useRouter();
  const [ct, setCt] = useStored<{ on: boolean }>('ml_cardtilt', { on: true });
  const [trm, setTrm] = useStored<{ on: boolean; ea?: boolean; file?: boolean }>('ml_tax_remind', { on: false });
  useEffect(() => { syncTaxReminder(!!(trm && trm.on), !!(trm && trm.ea), !!(trm && trm.file)); }, [trm && trm.on, trm && trm.ea, trm && trm.file]);
  const [drm0, setDrm] = useStored<DocRem>('ml_docrem', DOCREM_DEFAULT); const drm: DocRem = { ...DOCREM_DEFAULT, ...(drm0 || {}) };
  const [qk, setQk] = useStored<ScanQ>('ml_scan_q', 'hd');
  const [fl] = useStored<FileStore>('ml_files', EMPTY_FILES);
  useEffect(() => { if (lk.loaded && lk.locked) askUnlock(); }, [lk.loaded, lk.locked]);
  const [tab, setTab] = useState(0); const [all, setAll] = useState(false); const [exp, setExp] = useState(false);
  const [catKey, setCatKey] = useState(''); const [back, setBack] = useState<'home' | 'all'>('home');
  const [q, setQ] = useState(''); const [tf, setTf] = useState(0); const [flt, setFlt] = useState<DocFilter>(NO_FILTER); const [fs, setFs] = useState(false);
  const [f, setF] = useState<Form | null>(null); const [auto, setAuto] = useState<'' | 'scan' | 'upload'>(''); const [shoot, setShoot] = useState(0); const nudgeOff = useRef(false); const [det, setDet] = useState(0);
  const [held, setHeld] = useState(0);
  const [cc, setCc] = useState<'' | 'new' | 'edit'>(''); const [mg, setMg] = useState(false); const [hp, setHp] = useState(false); const [addS, setAddS] = useState(false); const [pend, setPend] = useState<'' | 'scan' | 'upload'>(''); const [pickCat, setPickCat] = useState(false);
  const storage = useStorageUsed(docs);
  const countOf = (k: string) => docs.filter((d) => catKeyOf(d) === k).length;
  const hidden = cs.hidden || [];
  // Own categories always show; the two catch-all ones only when an older paper needs them.
  const present = cats.filter((c) => c.group !== 'extra' || isCustomKey(c.key) || countOf(c.key) > 0);
  const ordered = (() => { const o = cs.order || []; const rank = (k: string) => { const i = o.indexOf(k); return i < 0 ? 999 : i; }; return present.map((c, i) => ({ c, i })).sort((a, b) => rank(a.c.key) - rank(b.c.key) || a.i - b.i).map((x) => x.c); })();
  const shown = ordered.filter((c) => !hidden.includes(c.key));
  const homeKeys = (cs.home || HOME_DEFAULT).filter((k) => shown.some((c) => c.key === k)).slice(0, 3);
  const cat = catKey ? findCat(cats, catKey) : null;
  const catFor = (d: Doc) => findCat(cats, catKeyOf(d));
  const openDet = async (id: number) => { const d = docs.find((x) => x.id === id); if (d && d.lock && !(await askPaper(d.id, 'Open ' + d.title))) return; setDet(id); };
  const openCat = (k: string, from: 'home' | 'all') => { setCatKey(k); setBack(from); setQ(''); };
  const goTab = (i: number) => { setTab(i); setCatKey(''); setAll(false); setExp(false); setQ(''); };
  // Settings, Packs and AI Studio go back to Home first. Only Home leaves to My Record.
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => { if (tab !== 0) { goTab(0); return true; } return false; });
    return () => h.remove();
  }, [tab]);
  const searching = !!q.trim() || filterOn(flt);
  const results = useMemo(() => {
    const n = q.trim().toLowerCase();
    return docs.filter((d) => passes(d, catKeyOf(d), flt) && (!n || (d.lock ? d.title : d.title + ' ' + (d.number || '') + ' ' + (d.kind || '') + ' ' + legacyKindLabel(d) + ' ' + Object.values(d.fx || {}).join(' ') + ' ' + ((otx && otx[String(d.id)]) || '')).toLowerCase().includes(n))).sort(sorter(flt.sort));
  }, [docs, q, flt, otx]);
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    const tc = catKey === 'tax' ? findCat(cats, 'tax') : null;
    return docs.filter((d) => catKeyOf(d) === catKey && (!tc || tf === 2 || ((kindOf(d, tc) === 'Receipt') === (tf === 0))) && (!n || (d.lock ? d.title : d.title + ' ' + (d.number || '') + ' ' + (d.kind || '') + ' ' + legacyKindLabel(d) + ' ' + Object.values(d.fx || {}).join(' ') + (tc ? ' ' + ((otx && otx[String(d.id)]) || '') : '')).toLowerCase().includes(n))).sort(bySoon);
  }, [docs, catKey, q, tf, cats, otx]);
  // Tax Records search: how many receipts were found and what they add up to (only when they share one currency).
  const taxFound = useMemo(() => {
    if (catKey !== 'tax' || !q.trim() || tf === 1) return null;
    const tc = findCat(cats, 'tax'); const rc = list.filter((d) => kindOf(d, tc) === 'Receipt'); if (!rc.length) return null;
    const cur = new Set(rc.map((d) => ((d.fx || {}).cur || regionCountry().cur).toUpperCase())); let t = 0;
    rc.forEach((d) => { const a = parseFloat(String((d.fx || {}).amount || '').replace(/,/g, '')); if (isFinite(a) && a > 0) t += a; });
    const yrs = rc.map((d) => ((d.fx || {}).year || (d.fx || {}).pdate || '').slice(0, 4)).filter((y) => /^\d{4}$/.test(y)).sort();
    return { n: rc.length, total: cur.size === 1 ? t : null, cur: Array.from(cur)[0], from: yrs[0] || '', to: yrs[yrs.length - 1] || '' };
  }, [list, catKey, q, tf, cats]);
  const openNew = (c: Cat, a: '' | 'scan' | 'upload' = '') => { setAuto(a); setF(blank(c)); };
  // Tax Centre opens this screen with a record type ready: /documents?taxNew=Receipt&taxCc=MY&year=2025
  const rp = useLocalSearchParams<{ taxNew?: string; taxCc?: string; year?: string; openDoc?: string; from?: string }>(); const [rpDone, setRpDone] = useState(''); const fromTax = useRef(false);
  useEffect(() => { const id = parseInt(String(rp.openDoc || ''), 10); if (!id || rpDone === 'o' + id || !st || !st.docs.some((d) => d.id === id)) return; setRpDone('o' + id); openCat('tax', 'home'); openDet(id); }, [rp.openDoc, st]);
  useEffect(() => {
    const k = String(rp.taxNew || ''); const key = k + '|' + (rp.taxCc || '') + '|' + (rp.year || ''); if (!k || rpDone === key || !st) return;
    const c = findCat(cats, 'tax'); if (!c.kinds.includes(k) && k !== 'Receipt') return;
    setRpDone(key); fromTax.current = rp.from === 'tax-centre'; openCat('tax', 'home'); const b = blank(c); const fx0: Record<string, string> = {};
    if (rp.taxCc && String(rp.taxCc).toUpperCase() !== regionCountry().cc) fx0.taxCc = String(rp.taxCc).toUpperCase();
    if (rp.year && /^\d{4}$/.test(String(rp.year))) fx0.year = String(rp.year);
    setAuto(''); setF({ ...b, kind: c.kinds.includes(k) ? k : 'Receipt', fx: fx0 });
  }, [rp.taxNew, rp.taxCc, rp.year, st]);
  const openEdit = (d: Doc, a: '' | 'scan' | 'upload' = '') => { const c = catFor(d); setAuto(a); setF({ id: d.id, cat: c.key, kind: kindOf(d, c), fx: d.fx || {}, type: d.type, title: d.title, number: d.number || '', expiry: d.expiry || ymd(new Date(Date.now() + 365 * 86400000)), noExp: !d.expiry, remind: d.remind, lock: !!d.lock, photo: d.photo || '', photos: d.photos || [], logo: d.logo || '', nlogo: d.nlogo || '', note: d.note || '', country: d.country === 'other' ? 'other' : 'MY' }); };
  // Medical & Health papers are health details. Before the first one is saved on this phone, the person is told plainly that it goes to
  // their online copy like every other document, and saves it only if they agree. Nothing is stripped from sync (that would lose data
  // on their other phones, because the newest copy of all documents wins).
  const save = () => {
    if (!f) return;
    // A tax receipt with no photo: ask once, softly. Shop receipts are often thermal paper and the print can fade over time.
    if (findCat(cats, f.cat).key === 'tax' && f.kind === 'Receipt' && !f.photo && !(f.photos && f.photos.length) && !nudgeOff.current) {
      showAlert('No photo saved yet', 'Shop receipts are often printed on thermal paper, and the print can fade over time. A photo now helps you keep the proof you may need for 7 years.', [
        { text: 'Take a photo now', onPress: () => setShoot((n) => n + 1) },
        { text: 'Save without a photo', style: 'cancel', onPress: () => { nudgeOff.current = true; saveNow(); } },
      ], { stack: true });
      return;
    }
    nudgeOff.current = false;
    if (findCat(cats, f.cat).key !== 'medical') { saveNow(); return; }
    AsyncStorage.getItem(MED_NOTICE).then((v) => {
      if (v === '1') { saveNow(); return; }
      showAlert('Before you save a medical paper', 'Medical papers hold health details. Like your other documents, this paper is saved on this phone and, while you are signed in, in your online copy on our server (Supabase, in Singapore), so it comes back on your other phones.\n\nIf you do not want it online, go back and do not save it here.', [
        { text: 'Go back', style: 'cancel' },
        { text: 'I understand, save', onPress: () => { AsyncStorage.setItem(MED_NOTICE, '1').catch(() => {}); saveNow(); } },
      ], { stack: true });
    }).catch(() => saveNow());
  };
  const saveNow = () => {
    if (!f) return;
    const c = findCat(cats, f.cat);
    const fxv: Record<string, string> = {}; Object.keys(f.fx).forEach((k) => { const v = (f.fx[k] || '').trim(); if (v) fxv[k] = v; });
    // The tax year comes from that country's own year rule (Malaysia: the calendar year, as before; UK from 6 April; Australia from 1 July).
    if (c.key === 'tax' && !fxv.year && (fxv.pdate || fxv.docDate)) { const y = packOf((fxv.taxCc || regionCountry().cc).toUpperCase()).yearOf(fxv.pdate || fxv.docDate); if (y) fxv.year = y; }
    const noExp = c.exp.mode === 'none' || f.noExp; const old = f.id ? docs.find((d) => d.id === f.id) : undefined; const now = Date.now();
    const doc: Doc = { id: f.id || (st && st.next) || 1, type: f.type, cat: f.cat, kind: f.kind, fx: Object.keys(fxv).length ? fxv : undefined, title: f.title.trim(), number: f.number.trim() || undefined, expiry: noExp ? undefined : f.expiry, remind: noExp ? 'off' : f.remind, lock: f.lock || undefined, photo: f.photo || undefined, photos: f.photos.length ? f.photos : undefined, logo: (f.fx.lmode === 'bank' || f.fx.lmode === 'both') && f.logo ? f.logo : undefined, nlogo: (f.fx.lmode === 'net' || f.fx.lmode === 'both') && f.nlogo ? f.nlogo : undefined, note: f.note || undefined, country: f.country === 'other' ? 'other' : undefined, at: old && old.at ? old.at : now, up: now };
    const next = f.id ? docs.map((d) => (d.id === f.id ? doc : d)) : [doc, ...docs];
    setSt({ docs: next, next: Math.max((st && st.next) || 1, doc.id + 1) });
    if (f.ocr) setOtx({ ...(otx || {}), [String(doc.id)]: f.ocr });
    // A record added from the Tax Centre goes straight back there, so the next step is in view. The form stays on screen while this page slides away,
    // so the Documents home is not shown for a moment in between.
    if (fromTax.current && c.key === 'tax' && !f.id) { fromTax.current = false; router.back(); return; }
    setTab(0); setAll(false); setExp(false); setCatKey(f.cat); setBack('home'); setF(null);
  };
  const delOf = (f: any) => { if (!f || !f.id) return; const c = findCat(cats, f.cat); confirmDelete('this document', () => { setSt({ ...st, docs: docs.filter((d) => d.id !== f.id) }); if (otx && otx[String(f.id)] != null) { const o = { ...otx }; delete o[String(f.id)]; setOtx(o); } setF(null); }, { title: 'Delete this document?', message: (c.protect ? 'This is a legal paper, so keep the original somewhere safe. ' : '') + 'The details and the photo on this phone will be removed. This cannot be undone.' }); };
  const del = () => delOf(f);
  const plus = (
    <Pressable onPress={() => setAddS(true)} accessibilityLabel="Add document"><LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 26, fontWeight: '300', marginTop: -2 }}>+</Text></LinearGradient></Pressable>
  );
  const startAdd = (m: 'scan' | 'upload') => { setAddS(false); if (cat) openNew(cat, m); else { setPend(m); setPickCat(true); } };
  const saveCustom = (v: Omit<CustomCat, 'id'>) => {
    if (cc === 'edit' && cat && isCustomKey(cat.key)) { const id = +cat.key.slice(1); setCs({ ...cs, custom: cs.custom.map((x) => (x.id === id ? { ...x, ...v } : x)) }); }
    else { const id = cs.next; setCs({ ...cs, custom: [...cs.custom, { id, ...v }], next: id + 1 }); setCc(''); setAll(true); openCat('c' + id, 'all'); return; }
    setCc('');
  };
  const delCustom = () => {
    if (!cat || !isCustomKey(cat.key)) return; const id = +cat.key.slice(1);
    setSt({ ...st, docs: docs.map((d) => (d.cat === cat.key ? { ...d, cat: 'otherpapers', kind: 'Paper', fx: undefined } : d)) });
    setCs({ ...cs, custom: cs.custom.filter((x) => x.id !== id), hidden: hidden.filter((x) => x !== cat.key), order: (cs.order || []).filter((x) => x !== cat.key), home: (cs.home || HOME_DEFAULT).filter((x) => x !== cat.key) });
    setCc(''); setCatKey('');
  };
  // Home, AI Studio, Packs and Settings sit in one long sliding bar near the top, the same style as the tabs in Habit & Health.
  const tabsBar = <EqPills tabs={['Home', 'AI Studio', 'Packs', 'Settings']} index={tab} onChange={goTab} colors={['#7c9cff', '#b794ff']} fontSize={13} />;
  if (lk.locked) {
    return (
      <RecordPage title="Documents" sub="Locked" bg={<LateArt><DocArt /></LateArt>}>
        <View style={{ marginTop: 26, padding: 26, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', alignItems: 'center' }}>
          <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="idother" c="#fff" size={34} w={1.6} /></View>
          <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 14 }}>Documents are locked</Text>
          <Text style={{ color: dim, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>Use your fingerprint, face or phone lock to open them.</Text>
          <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); askUnlock(); }} accessibilityLabel="Unlock Documents" style={({ pressed }) => ({ marginTop: 18, alignSelf: 'stretch', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
            <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#1a1030', fontSize: 15, fontWeight: '800' }}>Unlock</Text></LinearGradient>
          </Pressable>
        </View>
      </RecordPage>
    );
  }
  const detDoc = det ? docs.find((x) => x.id === det) : undefined;
  const dayTxt = (n: number) => (n < 0 ? 'Expired' : n === 0 ? 'Today' : n + (n === 1 ? ' day left' : ' days left'));
  const expRows = docs.filter((d) => d.expiry && validDate(d.expiry)).map((d) => ({ d, n: statusOf(d).n as number })).filter((x) => x.n <= 90).sort((a, b) => a.n - b.n);
  const expRow = ({ d, n }: { d: Doc; n: number }, k: number) => {
    const cc = n < 0 ? SOON.red : n <= 30 ? SOON.yel : SOON.blue; const c = catFor(d);
    const tx = n < 0 ? (n === -1 ? 'Expired 1 day ago' : 'Expired ' + -n + ' days ago') : n === 0 ? 'Ends today' : n === 1 ? 'Ends tomorrow' : n + ' days left';
    return (
      <Pressable key={d.id} onPress={() => openDet(d.id)} onLongPress={() => { holdBuzz(); setHeld(d.id); }} accessibilityLabel={'Open ' + d.title} style={({ pressed }) => ({ marginTop: k ? 10 : 12, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
        <View style={{ paddingVertical: 14, paddingLeft: 14, paddingRight: 12, borderRadius: 26, overflow: 'hidden', backgroundColor: 'rgba(28,38,92,.55)', borderWidth: 1, borderColor: n < 0 ? 'rgba(255,107,129,.55)' : cc + '55' }}>
          <LinearGradient colors={['rgba(255,255,255,.18)', 'rgba(255,255,255,.03)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <LinearGradient colors={[cc + '3d', cc + '00']} start={{ x: 0, y: 0.5 }} end={{ x: 0.85, y: 0.5 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: cc, backgroundColor: cc + '1f', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={c.icon} c={cc} size={21} /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={2} style={{ color: W, fontSize: 16, fontWeight: '800' }}>{d.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 9 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 999, backgroundColor: cc + '33', borderWidth: 1, borderColor: cc + '88' }}>
                  <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={cc} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round"><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></Svg>
                  <Text style={{ color: cc, fontSize: 11, fontWeight: '800' }}>{tx}</Text>
                </View>
                <Text numberOfLines={1} style={{ color: dim, fontSize: 11.5 }}>{catFor(d).name} · {niceD(d.expiry as string)}</Text>
              </View>
            </View>
            <Chevron dir="right" size={22} />
          </View>
        </View>
      </Pressable>
    );
  };
  const head = (t: string, ic: string, right?: string, onRight?: () => void) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22 }}>
      <LineIcon name={ic} c="#c9b8ff" size={24} /><Text style={{ flex: 1, color: W, fontSize: 18, fontWeight: '800' }}>{t}</Text>
      {right ? <Pressable onPress={onRight} accessibilityLabel={right} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>{right}</Text><Chevron dir="right" size={24} /></Pressable> : null}
    </View>
  );
  // The same card as in Personal Collection: soft glass, a colour wash, and an icon tile that breathes slowly.
  const tileBox = (c: string, key: string, from: string, icon: LineName | React.ReactNode, title: string, sub: string, onPress: () => void) => (
    <Pressable key={key} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPress(); }} accessibilityLabel={from} style={({ pressed }) => ({ width: '48.5%', transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ height: 126, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 7, shadowOffset: { width: 0, height: 5 } }}>
        <LinearGradient colors={['rgba(255,255,255,.13)', 'rgba(255,255,255,.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <LinearGradient colors={[c + '59', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
          {typeof icon === 'string' ? <Tile icon={'gadget' as any} line={icon as LineName} c={c} size={46} breathe /> : <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c, backgroundColor: 'rgba(255,255,255,.08)' }}>{icon}</View>}
          <View><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: W, fontSize: 16.5, fontWeight: '800' }}>{title}</Text><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 1 }}>{sub}</Text></View>
        </View>
      </View>
    </Pressable>
  );
  const catTile = (c: Cat, from: 'home' | 'all') => { const n = countOf(c.key); return tileBox(c.c, c.key, 'Open ' + c.name, c.icon, c.name, n ? n + (n === 1 ? ' document' : ' documents') : 'Empty', () => openCat(c.key, from)); };
  const viewAllTile = tileBox('#b794ff', 'viewall', 'View all categories', <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 24, gap: 3 }}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 10.5, height: 10.5, borderRadius: 3, backgroundColor: '#fff' }} />)}</View>, 'View All Categories', shown.length + ' categories', () => setAll(true));
  const grid = (rows: Cat[], from: 'home' | 'all') => <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>{rows.map((c) => catTile(c, from))}</View>;
  const crumb = (t: string, onPress: () => void) => <Pressable onPress={onPress} accessibilityLabel={t} style={{ alignSelf: 'flex-start', marginTop: 18, marginBottom: 6 }}><View style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round"><Path d="M15 5l-7 7 7 7" /></Svg><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{t}</Text></View></View></Pressable>;
  const empty = (isSearch: boolean, ic?: string) => (
    <View style={{ marginTop: 28, alignItems: 'center', paddingHorizontal: 20 }}>
      <LineIcon name={isSearch ? 'search' : ic || 'search'} c="rgba(255,255,255,.85)" size={44} w={1.4} />
      <Text style={{ color: W, fontSize: 16, fontWeight: '800', marginTop: 10 }}>{isSearch ? 'Nothing found' : 'Nothing here yet'}</Text>
      <Text style={{ color: dim, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>{isSearch ? 'Try another word or change the filter.' : 'Tap + to add one. You can scan it with the camera.'}</Text>
    </View>
  );
  const soft = (t: string, s: string) => (
    <View style={{ marginTop: 14, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(40,34,92,.82)', alignItems: 'center' }}>
      <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{t}</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 4, textAlign: 'center', lineHeight: 18 }}>{s}</Text>
    </View>
  );
  const searchBar = (ph: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
      <View style={{ flex: 1 }}><SearchField value={q} onChangeText={setQ} placeholder={ph} /></View>
      <Pressable onPress={() => setFs(true)} accessibilityLabel="Filter and sort"><View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: filterOn(flt) ? 'rgba(124,156,255,.4)' : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: filterOn(flt) ? '#8ea8ff' : 'rgba(255,255,255,.25)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="filter" c="#fff" size={22} /></View></Pressable>
    </View>
  );
  const sheets = (
    <>
      {detDoc && !f ? <Detail d={detDoc} cat={catFor(detDoc)} onEdit={() => { setDet(0); openEdit(detDoc); }} onAddPhoto={(a) => { setDet(0); openEdit(detDoc, a); }} onClose={() => setDet(0)} onRemind={(r) => setSt({ ...st, docs: docs.map((x) => (x.id === det ? { ...x, remind: r, up: Date.now() } : x)) })} /> : null}
      {held && docs.find((y) => y.id === held) ? (() => { const x = docs.find((y) => y.id === held)!; return <HoldMenu head={String(x.title)} sub={String(catFor(x).name)} what="this document" onOpen={() => { openDet(x.id); }} onDelete={() => delOf(x)} asks onClose={() => setHeld(0)} />; })() : null}
      {f ? <Sheet f={f} setF={setF} cats={cats} auto={auto} shoot={shoot} onSave={save} onDelete={f.id ? del : undefined} onClose={() => { if (fromTax.current && f && !f.id && f.cat === 'tax') { fromTax.current = false; router.back(); return; } setF(null); }} /> : null}
      {cc ? <CustomCatSheet cat={cc === 'edit' && cat && isCustomKey(cat.key) ? (cs.custom.find((x) => 'c' + x.id === cat.key) || null) : null} count={cat ? countOf(cat.key) : 0} onSave={saveCustom} onDelete={cc === 'edit' ? delCustom : undefined} onClose={() => setCc('')} /> : null}
      {mg ? <ManageSheet rows={ordered} st={cs} setSt={setCs} counts={Object.fromEntries(ordered.map((c) => [c.key, countOf(c.key)]))} onNew={() => { setMg(false); setCc('new'); }} onEditOwn={(k) => { setMg(false); openCat(k, 'all'); setCc('edit'); }} onClose={() => setMg(false)} /> : null}
      {hp ? <HomePick cats={shown} home={homeKeys} setHome={(x) => setCs({ ...cs, home: x })} onClose={() => setHp(false)} /> : null}
      {fs ? <FilterSheet f={flt} setF={setFlt} cats={shown} onClose={() => setFs(false)} /> : null}
      {addS ? <AddSheet onScan={() => startAdd('scan')} onUpload={() => startAdd('upload')} onClose={() => setAddS(false)} /> : null}
      {pickCat ? (
        <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={() => setPickCat(false)}>
          <Pressable onPress={() => setPickCat(false)} style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.7)', justifyContent: 'flex-end' }}>
            <View style={{ maxHeight: '75%', backgroundColor: '#1c2458', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', padding: 18, paddingBottom: 30, overflow: 'hidden' }}>
              <LinearGradient colors={['#3d3290', '#2b3580', '#1b4d6c']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
              <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginBottom: 4 }}>Save it in which category?</Text>
              <ScrollView>
                {shown.map((c) => (
                  <Pressable key={c.key} onPress={() => { setPickCat(false); openNew(c, pend); }} accessibilityLabel={'Add to ' + c.name} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, opacity: pressed ? 0.7 : 1 })}>
                    <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.c + '22', borderWidth: 1, borderColor: c.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={c.icon} c={c.c} size={21} /></View>
                    <Text style={{ flex: 1, color: W, fontSize: 15, fontWeight: '700' }}>{c.name}</Text><Text style={{ color: dim, fontSize: 18 }}>›</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </>
  );
  // A document's page or form covers this page completely, so everything moving behind it stops while it is open.
  const covered = !!detDoc || !!f;
  const page = (sub: string, body: React.ReactNode, inline?: boolean) => <RecordPage pause={covered} title="Documents" sub={sub} noBack={tab !== 0} lead={inline ? 1 : 2} right={tab === 1 || tab === 2 || tab === 3 ? undefined : plus} still={sub === 'AI Studio' || sub === 'Packs' || sub === 'File Manager' || sub === 'All categories'} bg={sub === 'AI Studio' || sub === 'Packs' || sub === 'File Manager' || sub === 'All categories' ? undefined : <LateArt><DocArt /></LateArt>}>{inline ? null : <View style={{ marginTop: 14 }}>{tabsBar}</View>}{body}{sheets}</RecordPage>;

  // ---- Category page ----
  if (tab === 0 && cat) {
    return page(cat.name + ' · ' + countOf(cat.key), (
      <FadeIn key={cat.key}>
        {crumb(back === 'all' ? 'All categories' : 'Home', () => setCatKey(''))}
        <Intro plain title={cat.name} text={cat.desc} colors={[cat.c + '80', 'rgba(183,148,255,.4)']} />
        {cat.key === 'tax' ? <TaxRelief receipts={docs.filter((d) => catKeyOf(d) === 'tax' && kindOf(d, cat) === 'Receipt')} onOpen={(d) => openDet(d.id)} /> : null}
        {cat.key === 'tax' ? <View style={{ marginTop: 12 }}><EqPills tabs={['Receipts', 'Income papers', 'All records']} index={tf} onChange={setTf} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View> : null}
        <View style={{ marginTop: 12 }}><SearchField value={q} onChangeText={setQ} placeholder={'Search ' + cat.name.toLowerCase()} /></View>
        {taxFound ? <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>{taxFound.n + (taxFound.n === 1 ? ' receipt' : ' receipts') + (taxFound.total != null ? ' · ' + taxFound.cur + ' ' + taxFound.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' in total' : '') + (taxFound.from ? ' · ' + (taxFound.from === taxFound.to ? taxFound.from : taxFound.from + ' to ' + taxFound.to) : '')}</Text> : null}
        {(() => {
          const wkOf = (d: Doc) => (d.lock ? null : walletKind(cat.key, kindOf(d, cat)));
          const cards = list.filter((d) => wkOf(d)), rest = list.filter((d) => !wkOf(d));
          return (<>
            {cards.length ? <CardWallet docs={cards} kindOf={(d) => wkOf(d) as any} quiet={covered} onOpen={(d) => openDet(d.id)} /> : null}
            {cards.length && rest.length ? <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14 }}>OTHER PAPERS</Text> : null}
            {(() => {
              if (!rest.length) return cards.length ? null : empty(!!q.trim(), cat.icon);
              // Papers of different record types are kept apart, part by part, each under its own small title.
              const kd = (d: Doc) => (d.cat ? kindOf(d, cat) : legacyKindLabel(d));
              const key = (d: Doc) => (cat.key === 'tax' ? (kd(d) === 'Receipt' ? 'Receipts' : 'Income papers') : kd(d));
              const order = cat.key === 'tax' ? ['Receipts', 'Income papers'] : [...cat.kinds, ...Array.from(new Set(rest.map(kd))).filter((k) => !cat.kinds.includes(k))];
              const names = Array.from(new Set(rest.map(key))).sort((x, y) => (order.indexOf(x) < 0 ? 99 : order.indexOf(x)) - (order.indexOf(y) < 0 ? 99 : order.indexOf(y)));
              if (names.length < 2) return rest.map((d) => <Row key={d.id} d={d} cat={cat} extra={keepOf(d, cat)} onPress={() => openDet(d.id)} onHold={() => { holdBuzz(); setHeld(d.id); }} />);
              return names.map((nm) => {
                const g = rest.filter((d) => key(d) === nm);
                return (<View key={nm}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 16 }}>{nm.toUpperCase() + ' · ' + g.length}</Text>{g.map((d) => <Row key={d.id} d={d} cat={cat} extra={keepOf(d, cat)} onPress={() => openDet(d.id)} onHold={() => { holdBuzz(); setHeld(d.id); }} />)}</View>);
              });
            })()}
          </>);
        })()}
        <Pressable onPress={() => openNew(cat)} accessibilityLabel={'Add to ' + cat.name} style={{ marginTop: 16 }}><LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Add to {cat.name}</Text></LinearGradient></Pressable>
        {isCustomKey(cat.key) ? <Pressable onPress={() => setCc('edit')} accessibilityLabel="Edit category" style={{ marginTop: 10, height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>Edit category</Text></Pressable> : null}
      </FadeIn>
    ));
  }
  // ---- AI Studio ----
  if (tab === 1) {
    return page('AI Studio', (
      <FadeIn key="ai">
        <Intro plain title="AI Studio" text="Pick a tool, then scan or upload" colors={['rgba(142,168,255,.5)', 'rgba(183,148,255,.4)']} />
        <DocTools docs={docs} cats={shown} otx={otx || {}} onOpen={(d) => openDet(d.id)} howto={<AiStudioHow />} />
      </FadeIn>
    ));
  }
  // ---- Settings ----
  if (tab === 2) {
    return page('Packs', (
      <FadeIn key="packs"><DocPacks docs={docs} /></FadeIn>
    ));
  }
  if (tab === 3) {
    const grp = (t: string, s: string, soonTag?: boolean, extra?: React.ReactNode) => (
      <View style={{ marginTop: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ flex: 1, color: W, fontSize: 15, fontWeight: '800' }}>{t}</Text>{soonTag ? <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: dim, fontSize: 11, fontWeight: '800' }}>Coming soon</Text></View> : null}</View>
        <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>{s}</Text>{extra}
      </View>
    );
    const sbox = { marginTop: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' } as const;
    return page('Settings', (
      <FadeIn key="set">
        <Intro plain title="Settings" text="Lock, scanning, reminders and storage" colors={['rgba(142,168,255,.5)', 'rgba(183,148,255,.4)']} />
        <View style={{ marginTop: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.045)' }}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginBottom: 8 }}>Document Lock</Text>
          <Pressable onPress={async () => { setLmsg(''); const ok = await setDocLock(!lk.on); if (!ok && !lk.on) setLmsg('Set a fingerprint, face or screen lock on your phone first, then try again.'); }} accessibilityLabel="Lock Documents" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Lock Documents</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2, lineHeight: 17 }}>Ask for your fingerprint, face or phone lock each time you open them.</Text></View>
            <Toggle on={lk.on} colors={['#7c9cff', '#b794ff']} />
          </Pressable>
          {lmsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{lmsg}</Text> : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>This uses your phone's own lock and stays on this phone only. It does not change your account.</Text>
        </View>
        <View style={sbox}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Scan Preferences</Text>
          <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>The quality every new scan starts with. You can still change it before you save a scan.</Text>
          <View style={{ marginTop: 12 }}><EqPills tabs={SCAN_Q.map((x) => x.n)} index={Math.max(0, SCAN_Q.findIndex((x) => x.k === qk))} onChange={(i) => setQk(SCAN_Q[i].k)} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View>
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{SCAN_Q[Math.max(0, SCAN_Q.findIndex((x) => x.k === qk))].note + '. The long side of each page is ' + SCAN_Q[Math.max(0, SCAN_Q.findIndex((x) => x.k === qk))].px + ' pixels.'}</Text>
        </View>

        <View style={sbox}>
          <Pressable onPress={() => setCt({ on: !ct.on })} accessibilityLabel="Card tilt" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Card Tilt</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Your cards tilt and shine when you move your phone. It also turns off by itself when your phone is set to reduce motion.</Text></View>
            <Toggle on={ct.on} colors={['#7c9cff', '#b794ff']} />
          </Pressable>
        </View>

        <DocBackup st={st} setSt={setSt} cs={cs} box={sbox} />

        <View style={sbox}>
          <Pressable onPress={() => setTrm({ ...(trm || { on: false }), on: !(trm && trm.on) })} accessibilityLabel="Tax receipt reminder" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Tax receipt reminder</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Two reminders at the end of each year to add your tax receipts. Planned on this phone only.</Text></View>
            <Toggle on={!!(trm && trm.on)} colors={['#7c9cff', '#b794ff']} />
          </Pressable>
        </View>

        {regionCountry().cc === 'MY' ? (
          <View style={sbox}>
            <Pressable onPress={() => setTrm({ ...(trm || { on: false }), ea: !(trm && trm.ea) })} accessibilityLabel="EA form reminder" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>EA form reminder</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Late February: asks if your employer has given you the EA form, so you can add it.</Text></View>
              <Toggle on={!!(trm && trm.ea)} colors={['#7c9cff', '#b794ff']} />
            </Pressable>
            <Pressable onPress={() => setTrm({ ...(trm || { on: false }), file: !(trm && trm.file) })} accessibilityLabel="Tax filing reminder" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Tax filing reminder</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Early April. Filing for employment income usually closes on 30 April. HASiL sets the dates each year, so check its schedule.</Text></View>
              <Toggle on={!!(trm && trm.file)} colors={['#7c9cff', '#b794ff']} />
            </Pressable>
          </View>
        ) : null}

        <View style={sbox}>
          <Pressable onPress={() => setDrm({ ...drm, on: !drm.on })} accessibilityLabel="Expiry reminders" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Expiry Reminders</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Get a reminder before a paper with an expiry date ends.</Text></View>
            <Toggle on={drm.on} colors={['#7c9cff', '#b794ff']} />
          </Pressable>
          {drm.on ? (
            <View>
              <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 16, marginBottom: 8 }}>REMIND ME</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {REM_DAYS.map((n) => { const on = drm.days.includes(n); return (
                  <Pressable key={n} onPress={() => setDrm({ ...drm, days: on ? drm.days.filter((x) => x !== n) : [...drm.days, n].sort((a, b) => b - a) })} accessibilityLabel={n + ' days before'}><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.25)', backgroundColor: on ? 'rgba(143,233,226,.25)' : 'rgba(255,255,255,.07)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{n + ' days before'}</Text></View></Pressable>
                ); })}
                <Pressable onPress={() => setDrm({ ...drm, day0: !drm.day0 })} accessibilityLabel="On the day"><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: drm.day0 ? '#8fe9e2' : 'rgba(255,255,255,.25)', backgroundColor: drm.day0 ? 'rgba(143,233,226,.25)' : 'rgba(255,255,255,.07)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>On the day</Text></View></Pressable>
              </View>
              {!drm.days.length && !drm.day0 ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>Not valid. Pick at least one day, or turn the reminders off.</Text> : null}
              <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 16, marginBottom: 8 }}>REMINDER TIME</Text>
              <TimeField required value={drm.time} onChange={(v: string) => setDrm({ ...drm, time: v || '09:00' })} />
            </View>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 12, lineHeight: 16 }}>Reminders are made on this phone. A paper set to None in its own form gets no reminder, and a locked paper keeps its name out of the message.</Text>
        </View>
      </FadeIn>
    ));
  }
  // ---- Expiry & Reminders ----
  if (exp) {
    const g = (t: string, rows: typeof expRows) => rows.length ? <View key={t}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 18 }}>{t}</Text>{rows.map(expRow)}</View> : null;
    return page('Expiry & Reminders', (
      <FadeIn key="exp">
        {crumb('Home', () => setExp(false))}
        {expRows.length ? <>{g('EXPIRED', expRows.filter((x) => x.n < 0))}{g('EXPIRING IN 1 TO 30 DAYS', expRows.filter((x) => x.n >= 0 && x.n <= 30))}{g('EXPIRING IN 31 TO 90 DAYS', expRows.filter((x) => x.n > 30))}</> : soft('Nothing is expiring', 'All your papers are fine for the next 90 days.')}
      </FadeIn>
    ));
  }
  // ---- All categories ----
  if (all) {
    const g1 = shown.filter((c) => c.group === 'default'), g2 = shown.filter((c) => c.group === 'special'), g3 = shown.filter((c) => c.group === 'extra');
    return page('All categories', (
      <FadeIn key="all">
        {crumb('Home', () => setAll(false))}
        {g1.length ? <><Lab t="MAIN" />{grid(g1, 'all')}</> : null}
        {g2.length ? <><Lab t="SPECIAL COLLECTIONS" />{grid(g2, 'all')}</> : null}
        {g3.length ? <><Lab t="MINE AND OLDER PAPERS" />{grid(g3, 'all')}</> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <Pressable onPress={() => setCc('new')} accessibilityLabel="New category" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}><View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>+ New category</Text></View></Pressable>
          <Pressable onPress={() => setMg(true)} accessibilityLabel="Show, hide and order categories" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}><View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Show and order</Text></View></Pressable>
        </View>
      </FadeIn>
    ));
  }
  // ---- Home ----
  const now = Date.now(); const monthAgo = new Date(); monthAgo.setDate(1); monthAgo.setHours(0, 0, 0, 0);
  const addedMonth = docs.filter((d) => (d.at || 0) >= monthAgo.getTime()).length;
    return page('Your Personal Document Vault', (
    <FadeIn key="home"><Stage><Reveal lead={2}>
      {searchBar('Search documents…')}
      <View style={{ marginTop: 12 }}>{tabsBar}</View>
      {searching ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}><Text style={{ flex: 1, color: dim, fontSize: 12.5 }}>{results.length} {results.length === 1 ? 'result' : 'results'}</Text>{filterOn(flt) ? <Pressable onPress={() => setFlt(NO_FILTER)} accessibilityLabel="Clear filters"><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '700' }}>Clear filters</Text></Pressable> : null}</View>
          {results.length ? results.map((d) => <Row key={d.id} d={d} cat={catFor(d)} onPress={() => openDet(d.id)} onHold={() => { holdBuzz(); setHeld(d.id); }} />) : empty(true)}
        </>
      ) : (
        <>
          <View style={{ marginTop: 16, borderRadius: 28 }}>
          <View style={{ padding: 14, borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,.26)', backgroundColor: 'rgba(255,255,255,.07)' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}><LineIcon name="chart" c="#c9b8ff" size={22} /><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Document Overview</Text></View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {([['permit', '#b794ff', String(docs.length), 'Total Documents'], ['cloud', '#5ee7df', storage, 'Storage Used'], ['cal', '#ffd24a', String(addedMonth), 'Added This Month']] as [string, string, string, string][]).map(([ic, col, v, l]) => (
                <View key={l} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6, borderRadius: 20, borderWidth: 1, borderColor: col + '55', backgroundColor: 'rgba(255,255,255,.05)' }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: col + '2e', borderWidth: 1, borderColor: col + '88', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={ic} c={col} size={19} /></View>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: W, fontSize: 22, fontWeight: '800', marginTop: 8 }}>{v}</Text>
                  <Text style={{ color: dim, fontSize: 11, textAlign: 'center', marginTop: 2, height: 28, lineHeight: 14 }}>{l}</Text>
                </View>
              ))}
            </View>
          </View>
          </View>
          {(() => {
            const wkOf = (d: Doc) => { if (d.lock) return null; const c = findCat(cats, catKeyOf(d)); return walletKind(c.key, kindOf(d, c)); };
            const ws = docs.filter((d) => wkOf(d));
            return ws.length ? <CardWallet title="MY ID & CARDS" quiet={covered} docs={ws} kindOf={(d) => wkOf(d) as any} onOpen={(d) => openDet(d.id)} /> : null;
          })()}
          {head('My Categories', 'other', 'Manage', () => setHp(true))}
          <View style={{ marginTop: 10 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>{homeKeys.map((k) => catTile(findCat(cats, k), 'home'))}{viewAllTile}</View>
          </View>
          {head('Expiry & Reminders', 'cal', 'View all', () => setExp(true))}
          {expRows.length ? expRows.slice(0, 3).map(expRow) : soft('Nothing is expiring soon', 'All your papers are fine for the next 90 days.')}
        </>
      )}
    </Reveal></Stage></FadeIn>
  ), true);
}
