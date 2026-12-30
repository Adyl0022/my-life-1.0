import { topPad } from './SafeArea';
import { MoveBtn } from './MoveBtn';
import Svg, { Path } from 'react-native-svg';
import { LookPicker, CardPreview } from './CardWallet';
import { walletKind } from '../lib/cardLook';
import React, { useState } from 'react';
import { StillBg } from './RecordHubUi';
import { View, ScrollView, Image } from 'react-native';
import { Modal } from './AppModal';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { KbScroll } from './KbScroll';
import { Inp, DateField, W } from './Ui';
import { AmountField } from './AmountField';
import { Lab, chip } from './ColUi';
import { LineIcon } from './LineIcon';
import { Toggle } from './Toggle';
import { reliefOptions } from '../lib/taxRelief';
import { taxCatOptions, incomeOptions } from '../lib/tax/options';
import { EqPills } from './TabSlide';
import { confirmDelete } from '../lib/dialog';
import { ymd } from '../lib/documents';
import { photoSyncOn } from '../lib/sync';
import { CardLogo } from './CardLogo';
import { LogoPicker } from './LogoPicker';
import { isLib } from '../lib/cardLogos';
import { fieldProblem, fieldsFor, CUSTOM_ICONS, MAX_CUSTOM_FIELDS, HOME_DEFAULT, CATS, isCustomKey, SECTIONS, sectionOf, type Cat, type Field, type CustomCat, type CatStore } from '../lib/docCats';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const lab = (x: string) => <Text style={{ color: dim, fontSize: 12, marginTop: 12, marginBottom: 6 }}>{x}</Text>;
const err = (x: string) => <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>{x}</Text>;
const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

/** A date that may stay empty. */
export function OptDate({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  if (!value) {
    return <Pressable onPress={() => onChange(ymd(new Date()))} accessibilityLabel="Add a date"><View style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(0,0,0,.2)' }}><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 14, fontWeight: '700' }}>+ Add a date</Text></View></Pressable>;
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}><DateField value={value} onChange={onChange} /></View>
      <Pressable onPress={() => onChange('')} accessibilityLabel="Clear the date"><View style={{ paddingVertical: 11, paddingHorizontal: 13, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>Clear</Text></View></Pressable>
    </View>
  );
}

function Chips({ o, v, onPick, c = '#8ea8ff' }: { o: string[]; v: string; onPick: (x: string) => void; c?: string }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {o.map((x) => (<Pressable key={x} onPress={() => { tap(); onPick(v === x ? '' : x); }} accessibilityLabel={x} style={{ maxWidth: '100%' }}><View style={{ ...chip(v === x, c), paddingVertical: 8, paddingHorizontal: 12 }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{x}</Text></View></Pressable>))}
    </View>
  );
}

/** What shows on a bank card: the bank name as text, your own bank logo, your own card network logo, or both logos together. */
function LogoPick({ fx, set, logos, setLogo }: { fx: Record<string, string>; set: (k: string, v: string) => void; logos: { logo: string; nlogo: string }; setLogo: (k: 'logo' | 'nlogo', v: string) => void }) {
  const modes = ['Text only', 'Bank logo', 'Network', 'Both']; const mode = fx.lmode === 'bank' ? 1 : fx.lmode === 'net' ? 2 : fx.lmode === 'both' ? 3 : 0;
  const [msg, setMsg] = useState(''); const [open, setOpen] = useState<'' | 'logo' | 'nlogo'>('');
  const gallery = async (): Promise<string | null> => (await import('../lib/photo')).takePhoto(false, { square: true });
  const one = (key: 'logo' | 'nlogo', title: string) => { const cur = key === 'logo' ? logos.logo : logos.nlogo; return (
    <View key={key}>
      {lab(title)}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {cur && isLib(cur) ? <CardLogo value={cur} size={56} /> : cur ? <Image source={{ uri: cur }} resizeMode="cover" style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.9)' }} /> : <View style={{ width: 56, height: 56, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(143,233,226,.7)' }} />}
        <Pressable onPress={() => setOpen(key)} accessibilityLabel={(cur ? 'Change ' : 'Choose ') + (key === 'logo' ? 'bank logo' : 'network logo')}><View style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(143,233,226,.5)', backgroundColor: 'rgba(143,233,226,.15)' }}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700' }}>{cur ? 'Change logo' : 'Choose logo'}</Text></View></Pressable>
        {cur ? <Pressable onPress={() => confirmDelete('this logo', () => setLogo(key, ''), { title: 'Remove this logo?', yes: 'Remove' })} accessibilityLabel={key === 'logo' ? 'Remove bank logo' : 'Remove network logo'}><View style={{ padding: 10 }}><Text style={{ color: '#ff9aa9', fontSize: 12.5, fontWeight: '700' }}>Remove</Text></View></Pressable> : null}
      </View>
    </View>
  ); };
  return (
    <View style={{ marginBottom: 12 }}>
      {lab('Top of the card')}
      <EqPills tabs={modes} index={mode} onChange={(i) => set('lmode', i === 1 ? 'bank' : i === 2 ? 'net' : i === 3 ? 'both' : '')} colors={['#7c9cff', '#b794ff']} fontSize={12.5} />
      {mode === 0 ? (<>
        {lab('Bank name style')}
        <Chips o={['Bold', 'Light', 'Capitals']} v={fx.lstyle || 'Bold'} onPick={(x) => set('lstyle', x === 'Bold' ? '' : x)} />
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>The bank name is the one you type in the Bank section below. Leave it empty to show the card name.</Text>
      </>) : (<>
        {mode === 3 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>The bank logo sits at the top next to the bank name, and the network logo at the bottom corner.</Text> : null}
        {mode === 1 || mode === 3 ? one('logo', 'Your bank logo') : null}
        {mode === 2 || mode === 3 ? one('nlogo', 'Your card network logo') : null}
        {msg ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 6 }}>{msg}</Text> : null}
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>Pick a built-in badge, or use your own picture from Photos. The badges are drawn by My Life 1.0 and are not official logos. Use a picture you are allowed to use.</Text>
      </>)}
      <LogoPicker visible={!!open} kind={open === 'nlogo' ? 'nlogo' : 'logo'} current={open === 'nlogo' ? logos.nlogo : logos.logo} onClose={() => setOpen('')} onPick={(v) => { if (open) setLogo(open, v); }} onGallery={gallery}
        galleryNote={(photoSyncOn() ? 'A picture from Photos is saved to your account too, like your pictures. ' : 'A picture from Photos stays on THIS PHONE ONLY. It is not sent online. ') + 'Use a picture you are allowed to use.'} />
    </View>
  );
}

/** The boxes that belong to this category and record type. Nothing else is shown. */
export function CatFields({ cat, kind, fx, setFx, tried, preview, logos, setLogo }: { cat: Cat; kind: string; fx: Record<string, string>; setFx: (x: Record<string, string>) => void; tried: boolean; preview?: any; logos?: { logo: string; nlogo: string }; setLogo?: (k: 'logo' | 'nlogo', v: string) => void }) {
  const set = (k: string, v: string) => setFx({ ...fx, [k]: v });
  const one = (f: Field) => {
    const v = fx[f.k] || ''; const p = v || tried ? fieldProblem(f, v) : '';
    return (
      <View key={f.k}>
        {lab(f.l)}
        {f.t === 'd' ? <OptDate value={v} onChange={(x) => set(f.k, x)} />
          : f.t === 's' ? <Chips o={f.o || []} v={v} onPick={(x) => set(f.k, x)} />
          : f.t === 'c' ? (<><Chips o={f.k === 'relief' ? reliefOptions() : f.k === 'taxCat' ? taxCatOptions((fx && fx.taxCc) || '', (fx && (fx.year || (fx.pdate || '').slice(0, 4))) || '') : f.k === 'incCat' ? incomeOptions((fx && fx.taxCc) || '') : f.o || []} v={v} onPick={(x) => set(f.k, x)} /><Inp style={{ marginTop: 8 }} value={v} onChangeText={(x: string) => set(f.k, x)} placeholder="Or type your own" maxLength={40} /></>)
          : f.t === 'l' ? <Inp value={v} onChangeText={(x: string) => set(f.k, x)} placeholder={f.ph || ''} multiline maxLength={400} style={{ minHeight: 72, textAlignVertical: 'top' }} />
          : f.t === 'm' ? <AmountField zeroOk value={v.replace(/,/g, '')} onChangeText={(x: string) => set(f.k, x)} currency={/^[A-Z]{3}$/.test(fx.cur || '') ? fx.cur : undefined} />
          : <Inp value={v} onChangeText={(x: string) => set(f.k, x)} placeholder={f.ph || ''} maxLength={f.t === 't' ? 80 : 14} keyboardType={f.t === 'n' ? 'decimal-pad' : undefined} />}
        {p ? err(p) : null}
      </View>
    );
  };
  return (
    <>
      {walletKind(cat.key, kind) ? (<><Lab t="CARD LOOK" />{preview ? <CardPreview d={preview} wk={walletKind(cat.key, kind) as any} /> : null}{walletKind(cat.key, kind) === 'bank' && logos && setLogo ? <LogoPick fx={fx} set={set} logos={logos} setLogo={setLogo} /> : null}{lab('Pick how this card looks in your wallet')}<LookPicker wk={walletKind(cat.key, kind) as any} cat={cat.key} fx={fx} kind={kind} setFx={setFx} /></>) : null}
      {fieldsFor(cat, kind).map((s) => (<React.Fragment key={s.h}><Lab t={s.h} />{s.fs.map(one)}</React.Fragment>))}
      <Lab t="BELONGS TO AND TAGS" />
      {lab('Belongs to (name)')}
      <Inp value={fx.owner || ''} onChangeText={(x: string) => set('owner', x)} placeholder="e.g. Me, or a family member" maxLength={60} />
      {lab('Tags (optional)')}
      <Inp value={fx.tags || ''} onChangeText={(x: string) => set('tags', x)} placeholder="Separate with commas" maxLength={80} />
    </>
  );
}
export const fxProblem = (cat: Cat, kind: string, fx: Record<string, string>): boolean => fieldsFor(cat, kind).some((s) => s.fs.some((f) => !!fieldProblem(f, fx[f.k] || '')));

const shell = (onClose: () => void, title: string, sub: string, children: React.ReactNode) => (
  <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
    <View style={{ flex: 1, backgroundColor: '#0f1a33' }}>
      <StillBg />
      <KbScroll contentContainerStyle={{ padding: 20, paddingTop: topPad(52), paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 24, marginTop: -3 }}>‹</Text></View></Pressable>
          <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>{title}</Text><Text style={{ color: dim, fontSize: 12 }}>{sub}</Text></View>
        </View>
        {children}
      </KbScroll>
    </View>
  </Modal>
);
const btn = (t: string, onPress: () => void, a11y: string, danger?: boolean) => (
  <Pressable onPress={onPress} accessibilityLabel={a11y} style={{ marginTop: danger ? 12 : 26 }}>
    {danger ? <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,107,129,.5)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ff9aa9', fontSize: 14, fontWeight: '700' }}>{t}</Text></View>
      : <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{t}</Text></LinearGradient>}
  </Pressable>
);

/** Make or change your own category. */
export function CustomCatSheet({ cat, count, onSave, onDelete, onClose }: { cat: CustomCat | null; count: number; onSave: (c: Omit<CustomCat, 'id'>) => void; onDelete?: () => void; onClose: () => void }) {
  const [name, setName] = useState(cat ? cat.name : ''); const [icon, setIcon] = useState(cat ? cat.icon : 'other'); const [desc, setDesc] = useState(cat ? cat.desc : '');
  const [fs, setFs] = useState(cat ? cat.fields : []); const [tried, setTried] = useState(false); const [nl, setNl] = useState(''); const [nt, setNt] = useState(0);
  const TY: ('t' | 'd' | 'm')[] = ['t', 'd', 'm'];
  const addField = () => { const l = nl.trim(); if (!l || fs.length >= MAX_CUSTOM_FIELDS) return; if (fs.some((x) => x.l.toLowerCase() === l.toLowerCase())) return; setFs([...fs, { k: 'x' + Date.now().toString(36), l: l.charAt(0).toUpperCase() + l.slice(1), t: TY[nt] }]); setNl(''); };
  const save = () => { setTried(true); if (!name.trim()) return; onSave({ name: name.trim(), icon, desc: desc.trim(), fields: fs }); };
  return shell(onClose, cat ? 'Edit category' : 'New category', 'Your own place for papers',
    <>
      <Lab t="NAME" />
      <Inp value={name} onChangeText={setName} placeholder="e.g. Pet papers" maxLength={30} />
      {tried && !name.trim() ? err('Please enter a name.') : null}
      <Lab t="ICON" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CUSTOM_ICONS.map((i) => (<Pressable key={i} onPress={() => { tap(); setIcon(i); }} accessibilityLabel={'Icon ' + i}><View style={{ ...chip(icon === i), width: 52, height: 52, paddingVertical: 0, justifyContent: 'center' }}><LineIcon name={i} c={icon === i ? '#fff' : '#e8e8f6'} size={26} /></View></Pressable>))}
      </View>
      <Lab t="DESCRIPTION (OPTIONAL)" />
      <Inp value={desc} onChangeText={setDesc} placeholder="What goes in here" maxLength={80} />
      <Lab t="YOUR OWN BOXES (OPTIONAL)" />
      {fs.map((f) => (
        <View key={f.k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.1)' }}>
          <Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700' }}>{f.l}</Text><Text style={{ color: dim, fontSize: 12 }}>{f.t === 'd' ? 'Date' : f.t === 'm' ? 'Number' : 'Text'}</Text>
          <Pressable onPress={() => confirmDelete('this box', () => setFs(fs.filter((x) => x.k !== f.k)), { title: 'Remove this box?', yes: 'Remove', message: 'Answers already saved in it will no longer be shown.' })} accessibilityLabel={'Remove ' + f.l}><Text style={{ color: '#ff9aa9', fontSize: 13, fontWeight: '700' }}>Remove</Text></Pressable>
        </View>
      ))}
      {fs.length < MAX_CUSTOM_FIELDS ? (
        <View style={{ marginTop: 10 }}>
          <Inp value={nl} onChangeText={setNl} placeholder="Box name, e.g. Vet name" maxLength={30} />
          <View style={{ marginTop: 8 }}><EqPills tabs={['Text', 'Date', 'Number']} index={nt} onChange={setNt} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View>
          <Pressable onPress={addField} accessibilityLabel="Add box" style={{ marginTop: 8 }}><View style={{ height: 42, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>Add box</Text></View></Pressable>
        </View>
      ) : <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>That is the most boxes for one category ({MAX_CUSTOM_FIELDS}).</Text>}
      <Text style={{ color: dim, fontSize: 11.5, marginTop: 12, lineHeight: 16 }}>Every category also has a name, reference number, end date, reminder, pictures and notes. The details are saved to your account. Pictures stay on this phone.</Text>
      {btn('Save', save, 'Save category')}
      {onDelete ? btn('Delete category', () => confirmDelete('this category', onDelete, { title: 'Delete this category?', message: count ? count + (count === 1 ? ' paper' : ' papers') + ' inside will not be deleted. They move to Other Papers.' : 'It has no papers inside.', yes: 'Delete' }), 'Delete category', true) : null}
    </>);
}

/** Choose which categories show, in what order, and what they are called. */
export function ManageSheet({ rows, st, setSt, counts, onNew, onEditOwn, onClose }: { rows: Cat[]; st: CatStore; setSt: (x: CatStore) => void; counts: Record<string, number>; onNew: () => void; onEditOwn: (key: string) => void; onClose: () => void }) {
  const hidden = st.hidden || [];
  const home = st.home || HOME_DEFAULT;
  const [rn, setRn] = useState(''); const [rname, setRname] = useState(''); const [ricon, setRicon] = useState(''); const [tried, setTried] = useState(false); const [full, setFull] = useState(false);
  const toggle = (k: string) => setSt({ ...st, hidden: hidden.includes(k) ? hidden.filter((x) => x !== k) : [...hidden, k] });
  const secs = [...SECTIONS.map((x) => ({ k: x.k, n: x.n })), { k: 'own', n: 'MY OWN' }].map((x) => ({ ...x, rows: rows.filter((c) => sectionOf(c.key) === x.k) })).filter((x) => x.rows.length);
  const [shut, setShut] = useState<string[]>([]); const [openK, setOpenK] = useState('');
  // Move a category up or down inside its own section. The order is saved section by section.
  const move = (sk: string, i: number, d: number) => {
    const sec = secs.map((x) => ({ k: x.k, a: x.rows.map((c) => c.key) })); const t = sec.find((x) => x.k === sk); if (!t) return; const j = i + d; if (j < 0 || j >= t.a.length) return;
    [t.a[i], t.a[j]] = [t.a[j], t.a[i]]; setSt({ ...st, order: sec.flatMap((x) => x.a) });
  };
  const pin = (k: string) => { if (home.includes(k)) { setFull(false); setSt({ ...st, home: home.filter((x) => x !== k) }); } else if (home.length >= 3) setFull(true); else { setFull(false); setSt({ ...st, home: [...home, k] }); } };
  const base = CATS.find((c) => c.key === rn); const cur = rows.find((c) => c.key === rn);
  const openRn = (c: Cat) => { setRn(c.key); setRname(c.name); setRicon(c.icon); setTried(false); };
  const saveRn = () => { setTried(true); if (!rname.trim() || !base) return; const r = { ...(st.ren || {}) }; const name = rname.trim(); const o: { name?: string; icon?: string } = {}; if (name !== base.name) o.name = name; if (ricon !== base.icon) o.icon = ricon; if (o.name || o.icon) r[rn] = o; else delete r[rn]; setSt({ ...st, ren: r }); setRn(''); };
  const resetRn = () => { const r = { ...(st.ren || {}) }; delete r[rn]; setSt({ ...st, ren: r }); setRn(''); };
  const pill = (t: string, on: boolean, f: () => void, a11y: string) => (
    <Pressable onPress={f} accessibilityLabel={a11y} hitSlop={6}><View style={{ paddingHorizontal: 14, height: 32, borderRadius: 11, borderWidth: 1, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.25)', backgroundColor: on ? 'rgba(143,233,226,.16)' : 'rgba(255,255,255,.06)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: on ? '#8fe9e2' : dim, fontSize: 13, fontWeight: '800' }}>{t}</Text></View></Pressable>
  );
  if (rn && base && cur) {
    return shell(() => setRn(''), 'Rename category', 'Name and icon only',
      <>
        <Lab t="NAME" />
        <Inp value={rname} onChangeText={setRname} placeholder={base.name} maxLength={30} />
        {tried && !rname.trim() ? err('Please enter a name.') : null}
        <Lab t="ICON" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[base.icon, ...CUSTOM_ICONS.filter((i) => i !== base.icon)].map((i) => (<Pressable key={i} onPress={() => { tap(); setRicon(i); }} accessibilityLabel={'Icon ' + i}><View style={{ ...chip(ricon === i), width: 52, height: 52, paddingVertical: 0, justifyContent: 'center' }}><LineIcon name={i} c={W} size={24} /></View></Pressable>))}
        </View>
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 12, lineHeight: 16 }}>The boxes inside this category stay the same. The new name is saved with your other category settings.</Text>
        {btn('Save', saveRn, 'Save name')}
        {st.ren && st.ren[rn] ? btn('Use the original name', resetRn, 'Reset name', true) : null}
      </>);
  }
  const reset = () => setSt({ ...st, hidden: [], order: [], home: undefined });
  return shell(onClose, 'Manage categories', 'Show, hide, rename and reorder',
    <>
      <Text style={{ color: dim, fontSize: 12.5, marginTop: 14, lineHeight: 18 }}>Tap a category to move, pin or rename it. A hidden one keeps its papers.</Text>
      <Pressable onPress={() => { tap(); onNew(); }} accessibilityLabel="New category" style={{ marginTop: 12 }}>
        <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>+  New category</Text></LinearGradient>
      </Pressable>
      <View style={{ marginTop: 4 }}>
        {secs.map((x) => (
          <View key={x.k} style={{ marginTop: 12, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', paddingHorizontal: 14 }}>
            <Pressable onPress={() => { tap(); setShut(shut.includes(x.k) ? shut.filter((y) => y !== x.k) : [...shut, x.k]); }} accessibilityLabel={(shut.includes(x.k) ? 'Open ' : 'Close ') + x.n}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 56 }}>
                <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: '#8fe9e2' }} />
                <Text style={{ flex: 1, color: W, fontSize: 15, fontWeight: '800', letterSpacing: 0.3 }}>{x.n.charAt(0) + x.n.slice(1).toLowerCase()}</Text>
                <View style={{ minWidth: 26, height: 24, paddingHorizontal: 8, borderRadius: 12, backgroundColor: 'rgba(143,233,226,.16)', borderWidth: 1, borderColor: 'rgba(143,233,226,.4)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>{x.rows.length}</Text></View>
                <Svg width={18} height={18} viewBox="0 0 24 24" style={{ transform: [{ rotate: shut.includes(x.k) ? '0deg' : '90deg' }] }}><Path d="M9 5l7 7-7 7" stroke={dim} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
              </View>
            </Pressable>
            {shut.includes(x.k) ? null : x.rows.map((c, i) => {
              const op = openK === c.key; const pn = home.includes(c.key); const n = counts[c.key] || 0;
              return (
                <View key={c.key} style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
                    <Pressable onPress={() => { tap(); setOpenK(op ? '' : c.key); }} accessibilityLabel={(op ? 'Close options of ' : 'Options of ') + c.name} style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.c + '22', borderWidth: 1, borderColor: c.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={c.icon} c={c.c} size={21} /></View>
                        <View style={{ flex: 1 }}>
                          <Text numberOfLines={1} style={{ color: hidden.includes(c.key) ? dim : W, fontSize: 15, fontWeight: '700' }}>{c.name}</Text>
                          <Text style={{ color: pn ? '#8fe9e2' : dim, fontSize: 12, marginTop: 1 }}>{n + (n === 1 ? ' paper' : ' papers') + (pn ? '  ·  Pinned' : '')}</Text>
                        </View>
                      </View>
                    </Pressable>
                    <Pressable onPress={() => toggle(c.key)} accessibilityLabel={'Show ' + c.name}><Toggle on={!hidden.includes(c.key)} colors={['#7c9cff', '#b794ff']} /></Pressable>
                  </View>
                  {op ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 14, paddingLeft: 50 }}>
                      <MoveBtn dir="up" on={i > 0} onPress={() => move(x.k, i, -1)} label={'Move ' + c.name + ' up'} />
                      <MoveBtn dir="down" on={i < x.rows.length - 1} onPress={() => move(x.k, i, 1)} label={'Move ' + c.name + ' down'} />
                      {pill(pn ? 'Unpin' : 'Pin', pn, () => pin(c.key), (pn ? 'Unpin ' : 'Pin ') + c.name)}
                      {isCustomKey(c.key) ? pill('Edit', false, () => onEditOwn(c.key), 'Edit ' + c.name) : pill('Rename', !!(st.ren && st.ren[c.key]), () => openRn(c), 'Rename ' + c.name)}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
      {full ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>You can pin 3 categories. Unpin one first.</Text> : null}
      <Pressable onPress={() => confirmDelete('the order', reset, { title: 'Back to the original order?', yes: 'Reset', message: 'All categories show again, in the original order, with the original pins. Names you changed stay.' })} accessibilityLabel="Reset order" style={{ marginTop: 14 }}>
        <View style={{ height: 46, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Back to the original order</Text></View>
      </Pressable>
    </>);
}
