import { LookPicker, CardPreview } from './CardWallet';
import { walletKind } from '../lib/cardLook';
import React, { useState } from 'react';
import { StillBg } from './RecordHubUi';
import { View, Modal, ScrollView, Image } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { KbScroll } from './KbScroll';
import { Inp, DateField, W } from './Ui';
import { Lab, chip } from './ColUi';
import { LineIcon } from './LineIcon';
import { Toggle } from './Toggle';
import { reliefOptions } from '../lib/taxRelief';
import { EqPills } from './TabSlide';
import { confirmDelete } from '../lib/dialog';
import { ymd } from '../lib/documents';
import { photoSyncOn } from '../lib/sync';
import { fieldProblem, fieldsFor, CUSTOM_ICONS, MAX_CUSTOM_FIELDS, type Cat, type Field, type CustomCat, type CatStore } from '../lib/docCats';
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
      {o.map((x) => (<Pressable key={x} onPress={() => { tap(); onPick(v === x ? '' : x); }} accessibilityLabel={x}><View style={{ ...chip(v === x, c), paddingVertical: 8, paddingHorizontal: 12 }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{x}</Text></View></Pressable>))}
    </View>
  );
}

/** What shows at the top of a bank card: the bank name as text, the bank name with your own logo, or your own card network logo. */
function LogoPick({ fx, set, logos, setLogo }: { fx: Record<string, string>; set: (k: string, v: string) => void; logos: { logo: string; nlogo: string }; setLogo: (k: 'logo' | 'nlogo', v: string) => void }) {
  const modes = ['Text only', 'Bank logo', 'Network logo']; const mode = fx.lmode === 'bank' ? 1 : fx.lmode === 'net' ? 2 : 0;
  const key = mode === 1 ? 'logo' : 'nlogo'; const cur = mode === 1 ? logos.logo : logos.nlogo; const [msg, setMsg] = useState('');
  const pick = async () => { setMsg(''); try { const u = await (await import('../lib/photo')).takePhoto(false, { square: true }); if (u) setLogo(key, u); } catch (e) { setMsg('Could not open the photo. Please try again.'); } };
  return (
    <View style={{ marginBottom: 12 }}>
      {lab('Top of the card')}
      <EqPills tabs={modes} index={mode} onChange={(i) => set('lmode', i === 1 ? 'bank' : i === 2 ? 'net' : '')} colors={['#7c9cff', '#b794ff']} fontSize={12.5} />
      {mode === 0 ? (<>
        {lab('Bank name style')}
        <Chips o={['Bold', 'Light', 'Capitals']} v={fx.lstyle || 'Bold'} onPick={(x) => set('lstyle', x === 'Bold' ? '' : x)} />
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>The bank name is the one you type in the Bank section below. Leave it empty to show the card name.</Text>
      </>) : (<>
        {lab(mode === 1 ? 'Your bank logo' : 'Your card network logo')}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {cur ? <Image source={{ uri: cur }} resizeMode="cover" style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.9)' }} /> : <View style={{ width: 56, height: 56, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(143,233,226,.7)' }} />}
          <Pressable onPress={pick} accessibilityLabel={cur ? 'Change logo' : 'Choose logo from photos'}><View style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(143,233,226,.5)', backgroundColor: 'rgba(143,233,226,.15)' }}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700' }}>{cur ? 'Change logo' : 'Choose from Photos'}</Text></View></Pressable>
          {cur ? <Pressable onPress={() => confirmDelete('this logo', () => setLogo(key, ''), { title: 'Remove this logo?', yes: 'Remove' })} accessibilityLabel="Remove logo"><View style={{ padding: 10 }}><Text style={{ color: '#ff9aa9', fontSize: 12.5, fontWeight: '700' }}>Remove</Text></View></Pressable> : null}
        </View>
        {msg ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 6 }}>{msg}</Text> : null}
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{photoSyncOn() ? 'The logo is saved to your account too, like your pictures. ' : 'THIS PHONE ONLY. The logo is not sent online. '}Use a logo you are allowed to use. My Life 1.0 does not supply bank or network logos.</Text>
      </>)}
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
          : f.t === 'c' ? (<><Chips o={f.k === 'relief' ? reliefOptions() : f.o || []} v={v} onPick={(x) => set(f.k, x)} /><Inp style={{ marginTop: 8 }} value={v} onChangeText={(x: string) => set(f.k, x)} placeholder="Or type your own" maxLength={40} /></>)
          : f.t === 'l' ? <Inp value={v} onChangeText={(x: string) => set(f.k, x)} placeholder={f.ph || ''} multiline maxLength={400} style={{ minHeight: 72, textAlignVertical: 'top' }} />
          : <Inp value={v} onChangeText={(x: string) => set(f.k, x)} placeholder={f.ph || ''} maxLength={f.t === 't' ? 80 : 14} keyboardType={f.t === 'm' || f.t === 'n' ? 'decimal-pad' : undefined} />}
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
      <KbScroll contentContainerStyle={{ padding: 20, paddingTop: 52, paddingBottom: 40 }}>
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

/** Choose which categories show, and in what order. */
export function ManageSheet({ rows, st, setSt, onClose }: { rows: Cat[]; st: CatStore; setSt: (x: CatStore) => void; onClose: () => void }) {
  const hidden = st.hidden || [];
  const keys = rows.map((c) => c.key);
  const toggle = (k: string) => setSt({ ...st, hidden: hidden.includes(k) ? hidden.filter((x) => x !== k) : [...hidden, k] });
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= keys.length) return; const a = keys.slice(); [a[i], a[j]] = [a[j], a[i]]; setSt({ ...st, order: a }); };
  return shell(onClose, 'Manage categories', 'Show, hide and reorder',
    <>
      <Text style={{ color: dim, fontSize: 12.5, marginTop: 14, lineHeight: 18 }}>A hidden category keeps all its papers. You can show it again any time.</Text>
      <View style={{ marginTop: 10, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', paddingHorizontal: 14 }}>
        {rows.map((c, i) => (
          <View key={c.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
            <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: c.c + '22', borderWidth: 1, borderColor: c.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={c.icon} c={c.c} size={20} /></View>
            <Text numberOfLines={1} style={{ flex: 1, color: hidden.includes(c.key) ? dim : W, fontSize: 14, fontWeight: '700' }}>{c.name}</Text>
            <Pressable onPress={() => move(i, -1)} accessibilityLabel={'Move ' + c.name + ' up'} hitSlop={6}><Text style={{ color: i ? W : 'rgba(255,255,255,.25)', fontSize: 20, paddingHorizontal: 4 }}>↑</Text></Pressable>
            <Pressable onPress={() => move(i, 1)} accessibilityLabel={'Move ' + c.name + ' down'} hitSlop={6}><Text style={{ color: i < keys.length - 1 ? W : 'rgba(255,255,255,.25)', fontSize: 20, paddingHorizontal: 4 }}>↓</Text></Pressable>
            <Pressable onPress={() => toggle(c.key)} accessibilityLabel={'Show ' + c.name}><Toggle on={!hidden.includes(c.key)} colors={['#7c9cff', '#b794ff']} /></Pressable>
          </View>
        ))}
      </View>
    </>);
}
