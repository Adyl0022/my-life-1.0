import { LineIcon } from '../components/LineIcon';
import { SafeImage } from '../components/SafeImage';
import { photoSyncOn } from '../lib/sync';
import { cu, cs, useRegion } from '../lib/region';
import React, { useEffect, useMemo, useState } from 'react';
import { View, Image, Platform, Linking } from 'react-native';
import { Pressable } from '../components/Press';
import { HoldMenu, holdBuzz } from '../components/HoldMenu';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from '../components/Txt';
import { ColArt } from '../components/ColArt';
import { RecordPage, Intro, StillArt } from '../components/RecordHubUi';
import { Late, SkelPage } from '../components/Late';
import { SearchField } from '../components/Shine';
import { Inp, DateField, W } from '../components/Ui';
import { ItemRow, Tile, Sums, Empty, BigBtn, SheetFrame, Detail, Lab, chip, dim, PhotoStrip, GridCard, SecHead, ActionCard } from '../components/ColUi';
import { EqPills } from '../components/TabSlide';
import { useStored } from '../lib/store';
import { DEBT_EMPTY, remaining, type DebtData } from '../lib/debts';
import { confirmDelete } from '../lib/dialog';
import { tryForm, numberError } from '../lib/num';
import { takePhoto } from '../lib/photo';
import { statusOf, validDate, ymd, typeOf, EMPTY_DOCS, type DocStore } from '../lib/documents';
import { CATS, ACC, BTN, EMPTY_COL, hasWorth, kindIcon, kindEmoji, num, rm, dmy, photosOf, worthNow, worthMine, assetNow, priceQuery, warrantyBar, CONDS, type ColStore, type Item, type ItemCat } from '../lib/collection';

type Form = Omit<Item, 'id'> & { id: number; noBought: boolean; noW: boolean };
const blank = (cat: ItemCat): Form => ({ id: 0, cat, kind: CATS[cat].kinds[0][0], name: '', price: '', bought: ymd(new Date()), warranty: ymd(new Date(Date.now() + 365 * 86400000)), photo: '', photos: [], docIds: [], worth: '', cond: 'good', note: '', noBought: true, noW: true });
const wStatus = (x: Item) => (x.warranty ? statusOf({ id: 0, type: '', title: '', expiry: x.warranty, remind: 'off' }) : null);

function Sheet({ f, setF, onSave, onDelete, onClose, docs, vehs, loans }: { loans: { id: number; name: string; left: number }[]; vehs: string[]; docs: DocStore['docs']; f: Form; setF: (x: Form) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const C = CATS[f.cat]; const g = BTN; const ac = ACC[f.cat === 'gadget' ? 'gadget' : f.cat]; const [tried, setTried] = useState(false); const [msg, setMsg] = useState('');
  const set = (p: Partial<Form>) => setF({ ...f, ...p });
  const pick = async (cam: boolean) => { setMsg(''); try { const cur = f.photos || []; if (cur.length >= 5) { setMsg('You can add up to 5 photos.'); return; } const u = await takePhoto(cam); if (u) set({ photos: [...cur, u] }); } catch (e: any) { setMsg(e && e.message === 'camera' ? 'Camera access is off. Allow it in Settings, or choose a photo instead.' : 'Could not open the photo. Please try again.'); } };
  const bad = !f.noBought && !validDate(f.bought), badW = C.warranty && !f.noW && !validDate(f.warranty), badP = !!numberError(f.price), badWo = !!numberError(f.worth || '');
  const save = () => { setTried(true); tryForm('colitem'); if (!f.name.trim() || bad || badW || badP || badWo) return; onSave(); };
  const check = (on: boolean, t: string, fn: () => void) => (
    <Pressable onPress={fn} accessibilityLabel={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
      <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: 'rgba(255,255,255,.5)', backgroundColor: on ? 'rgba(94,231,223,.5)' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>✓</Text> : null}</View>
      <Text style={{ color: W, fontSize: 14, flex: 1, lineHeight: 19 }}>{t}</Text>
    </Pressable>
  );
  return (
    <SheetFrame title={(f.id ? 'Edit ' : 'Add ') + C.one} sub={C.title} onClose={onClose}>
      <Lab t="KIND" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {C.kinds.map(([k, e]) => (
          <Pressable key={k} onPress={() => set({ kind: k })} accessibilityLabel={k} style={{ width: '31.5%' }}><View style={{ ...chip(f.kind === k, ac), paddingVertical: 12 }}><LineIcon name={e} c={f.kind === k ? ac : '#e8e8f6'} size={26} /><Text numberOfLines={1} style={{ color: W, fontSize: 11.5, fontWeight: '700', marginTop: 6 }}>{k}</Text></View></Pressable>
        ))}
      </View>
      <Lab t={'PHOTOS (OPTIONAL, UP TO 5)'} />
      {(f.photos || []).length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          {(f.photos || []).map((u, i) => (
            <View key={u + i} style={{ width: 78 }}>
              <SafeImage source={{ uri: u }} style={{ width: 78, height: 78, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.1)' }} resizeMode="cover" />
              <Pressable onPress={() => confirmDelete('this photo', () => set({ photos: (f.photos || []).filter((_, k) => k !== i) }), { title: 'Remove this photo?', message: 'The photo will be removed from this phone.' })} accessibilityLabel={'Remove photo ' + (i + 1)} style={{ marginTop: 4 }}><Text style={{ color: '#ff9aa9', fontSize: 11.5, fontWeight: '700', textAlign: 'center' }}>Remove</Text></Pressable>
            </View>
          ))}
        </View>
      ) : null}
      {(f.photos || []).length < 5 ? (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Pressable onPress={() => pick(true)} accessibilityLabel="Take photo" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}><LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#0b1030', fontSize: 14, fontWeight: '800' }}>Take photo</Text></LinearGradient></Pressable>
          <Pressable onPress={() => pick(false)} accessibilityLabel="Choose a photo" style={({ pressed }) => ({ flex: 1, height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.97 : 1 }] })}><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>Choose a photo</Text></Pressable>
        </View>
      ) : <Text style={{ color: dim, fontSize: 12 }}>You have 5 photos. Remove one to add another.</Text>}
      <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>{photoSyncOn() ? "Photos are saved to your account too." : "Photos stay on this phone only and are not backed up online."} The first photo is the cover.</Text>
      {msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 8 }}>{msg}</Text> : null}
      <Lab t="DETAILS" />
      <Inp value={f.name} onChangeText={(x: string) => set({ name: x })} placeholder={'Name, e.g. ' + (f.cat === 'gadget' ? 'Samsung S24' : f.cat === 'lifestyle' ? 'Nike Air Max' : f.cat === 'vehicle' ? 'Yamaha LC135' : 'Terrace house')} maxLength={60} />
      {tried && !f.name.trim() ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>Please enter a name.</Text> : null}
      <Inp form="colitem" style={{ marginTop: 9 }} value={f.price} onChangeText={(x: string) => set({ price: x })} keyboardType="decimal-pad" placeholder={'Price in ' + cu() + ' (optional)'} />
      {hasWorth(f.cat) ? (<>
        <Lab t="CONDITION NOW" />
        <EqPills tabs={CONDS.map((c) => c.n)} index={Math.max(0, CONDS.findIndex((c) => c.k === (f.cond || 'good')))} onChange={(i) => set({ cond: CONDS[i].k })} colors={['#7c9cff', '#b794ff']} fontSize={12} />
        <Inp form="colitem" noCheck={false} zeroOk style={{ marginTop: 9 }} value={f.worth || ''} onChangeText={(x: string) => set({ worth: x })} keyboardType="decimal-pad" placeholder={'What it is worth now in ' + cu() + ' (optional)'} />
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>Know the price it sells for now? Type it. If you leave it empty, My Life 1.0 makes a guess from the price, age, kind, brand and condition.</Text>
      </>) : null}
      {f.cat === 'lifestyle' ? (<>
        <Inp form="colitem" noCheck={false} zeroOk style={{ marginTop: 9 }} value={f.worth || ''} onChangeText={(x: string) => set({ worth: x })} keyboardType="decimal-pad" placeholder={'What it is worth now in ' + cu() + ' (optional)'} />
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>Know what it sells for now? Type it, and My Accounts uses it. If you leave it empty, a slow drop of 15 percent a year is used, down to 30 percent of the price.</Text>
      </>) : null}
      {f.cat === 'property' && f.kind !== 'Rent' ? (<>
        <Inp form="colitem" noCheck={false} zeroOk style={{ marginTop: 9 }} value={f.worth || ''} onChangeText={(x: string) => set({ worth: x })} keyboardType="decimal-pad" placeholder={'What it is worth now in ' + cu() + ' (optional)'} />
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>Prices of houses and land often go up. Type what it is worth now, and My Accounts uses it. If you leave it empty, the price you paid is used.</Text>
      </>) : null}
      <Lab t="DATE BOUGHT" />
      {check(f.noBought, "I do not remember the date", () => set({ noBought: !f.noBought }))}
      {!f.noBought ? <DateField value={f.bought} onChange={(v: string) => set({ bought: v })} past /> : null}
      {hasWorth(f.cat) && f.noBought ? <Text style={{ color: '#ffd593', fontSize: 11.5, marginTop: 4, lineHeight: 16 }}>Without the date bought, My Life 1.0 cannot guess what it is worth now. Untick the box above and pick the date to get a guess.</Text> : null}
      {tried && bad ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>Please pick a valid date.</Text> : null}
      {C.warranty ? (<>
        <Lab t="WARRANTY ENDS" />
        {check(f.noW, 'No warranty', () => set({ noW: !f.noW }))}
        {!f.noW ? <DateField value={f.warranty} onChange={(v: string) => set({ warranty: v })} /> : null}
        {tried && badW ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>Please pick a valid date.</Text> : null}
        {!f.noW ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>You get a reminder 30 days before it ends.</Text> : null}
      </>) : null}
      <Lab t="NOTE (OPTIONAL)" />
      <Inp value={f.note} onChangeText={(x: string) => set({ note: x })} placeholder={f.cat === 'vehicle' ? 'e.g. Plate number, road tax end date, insurance' : f.cat === 'property' ? 'e.g. Rent ' + cs() + '1,200 a month, agent phone, what to check' : 'e.g. Serial number, shop, how it was bought'} maxLength={500} multiline style={{ minHeight: 84, textAlignVertical: 'top' }} />
      <Text style={{ color: dim, fontSize: 11.5, marginTop: 5, textAlign: 'right' }}>{f.note.length} / 500</Text>
      {f.cat === 'vehicle' && vehs.length ? (<>
        <Lab t="MY VEHICLE (OPTIONAL)" />
        <Text style={{ color: dim, fontSize: 12, marginBottom: 8, lineHeight: 17 }}>Is this the vehicle you keep records for in My Vehicle? Pick it so the two stay together. Nothing is copied or entered twice.</Text>
        {vehs.map((v) => { const on = f.veh === v; return <View key={v}>{check(on, v, () => set(on ? { veh: '' } : { veh: v, name: f.name.trim() ? f.name : v }))}</View>; })}
      </>) : null}
      {f.kind !== 'Rent' && loans.length ? (<>
        <Lab t="LOAN (OPTIONAL)" />
        <Text style={{ color: dim, fontSize: 12, marginBottom: 8, lineHeight: 17 }}>Bought with a loan or instalments? Pick it from Commitments to see what you still owe here. Leave it empty if you paid cash.</Text>
        {loans.map((l) => { const on = f.loan === l.id; return <View key={l.id}>{check(on, l.name + ' · ' + rm(l.left) + ' left', () => set({ loan: on ? undefined : l.id }))}</View>; })}
      </>) : null}
      <Lab t="LINK PAPERS (OPTIONAL)" />
      {docs.length ? (<>
        <Text style={{ color: dim, fontSize: 12, marginBottom: 8, lineHeight: 17 }}>Pick the receipt or warranty paper from Documents, so you can open it from here.</Text>
        {docs.filter((d) => ['warranty', 'insurance', 'agreement', 'certificate', 'property', 'other'].indexOf(d.type) >= 0).slice(0, 40).map((d) => { const on = (f.docIds || []).indexOf(d.id) >= 0; return <View key={d.id}>{check(on, d.title + ' · ' + typeOf(d.type).label, () => set({ docIds: on ? (f.docIds || []).filter((i) => i !== d.id) : [...(f.docIds || []), d.id] }))}</View>; })}
      </>) : <Text style={{ color: dim, fontSize: 12, lineHeight: 17 }}>Nothing to link yet. Add a receipt or warranty paper in My Record, Documents, then come back.</Text>}
      <BigBtn t="Save" onPress={save} a11y="Save item" />
      {onDelete ? <BigBtn t="Delete" outline="#ff8da1" onPress={onDelete} a11y="Delete item" /> : null}
    </SheetFrame>
  );
}

export default function Screen() {
  const { c } = useLocalSearchParams<{ c?: string }>();
  const cat: ItemCat = c === 'lifestyle' || c === 'property' || c === 'vehicle' ? c : 'gadget';
  const [st] = useStored<ColStore>('ml_collection', EMPTY_COL);
  const n = ((st && st.items) || []).filter((x) => x.cat === cat).length;
  // The light copy shows the same + button (drawn only), so nothing pops in next to the title when the real page takes over.
  const plusLook = <LinearGradient colors={BTN} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 28, fontWeight: '300', marginTop: -2 }}>+</Text></LinearGradient>;
  return <Late shell={<RecordPage title={CATS[cat].title} sub={n + (n === 1 ? ' item' : ' items')} right={plusLook} bg={<ColArt />}><SkelPage /></RecordPage>}><Inner /></Late>;
}

function Inner() {
  useRegion(); // follows the chosen currency
  const { c, n: pn, p: pp, d: pd, k: pk } = useLocalSearchParams<{ c?: string; n?: string; p?: string; d?: string; k?: string }>();
  const cat: ItemCat = c === 'lifestyle' || c === 'property' || c === 'vehicle' ? c : 'gadget';
  const C = CATS[cat]; const g = BTN; const ac = ACC[cat];
  const [st, setSt] = useStored<ColStore>('ml_collection', EMPTY_COL);
  const [dbt] = useStored<DebtData>('ml_debts', DEBT_EMPTY); const allDebts = ((dbt && dbt.debts) || []).filter((d) => !d.fixed);
  const [vrec] = useStored<{ cats: string[] }>('ml_record', { cats: [] }); const vehs = (vrec && vrec.cats) || [];
  const router = useRouter();
  const [dst] = useStored<DocStore>('ml_documents', EMPTY_DOCS); const docs = (dst && dst.docs) || [];
  const [views, setViews] = useStored<Record<string, string>>('ml_colview', {}); const grid = (views && views[cat]) === 'grid';
  const all = (st && st.items) || [];
  const [q, setQ] = useState(''); const [f, setF] = useState<Form | null>(null); const [det, setDet] = useState(0);
  const [held, setHeld] = useState(0);
  const mine = all.filter((x) => x.cat === cat);
  const list = useMemo(() => { const n = q.trim().toLowerCase(); return mine.filter((x) => !n || (x.name + ' ' + x.kind + ' ' + x.note).toLowerCase().includes(n)).sort((a, b) => b.id - a.id); }, [all, q, cat]);
  const total = mine.reduce((t, x) => t + num(x.price), 0);
  const HW = hasWorth(cat); const worth = HW ? mine.reduce((t, x) => t + (worthNow(x) != null ? (worthNow(x) as number) : num(x.price)), 0) : 0;
  const guessed = HW && mine.some((x) => worthNow(x) != null);
  const missing = HW ? mine.filter((x) => worthNow(x) == null).length : 0;
  const show = (arr: Item[]) => (grid ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {arr.map((x) => { const s = wStatus(x); return <GridCard key={x.id} a11y={'Open ' + x.name} tile={<Tile icon={kindIcon(cat, x.kind)} line={kindEmoji(cat, x.kind) as any} c={ac} />} photo={photosOf(x)[0]} label={x.kind.toUpperCase()} title={x.name} sub={x.price ? rm(num(x.price)) : undefined}
            status={C.warranty && s ? (s.n != null && s.n < 0 ? 'Warranty ended' : 'Warranty ' + s.txt) : undefined} statusCol={s ? s.col : undefined} onPress={() => setDet(x.id)} onHold={() => { holdBuzz(); setHeld(x.id); }} />; })}
        </View>
      ) : arr.map((x) => {
        const s = wStatus(x);
        return <ItemRow key={x.id} a11y={'Open ' + x.name} tile={<Tile icon={kindIcon(cat, x.kind)} line={kindEmoji(cat, x.kind) as any} c={ac} />} photo={photosOf(x)[0]} label={x.kind.toUpperCase()} title={x.name} sub={[x.bought ? 'Bought ' + dmy(x.bought) : '', x.price ? rm(num(x.price)) : ''].filter(Boolean).join(' · ') || undefined}
          status={C.warranty && s ? (s.n != null && s.n < 0 ? 'Warranty ended' : 'Warranty ' + s.txt) : undefined} statusCol={s ? s.col : undefined} onPress={() => setDet(x.id)} onHold={() => { holdBuzz(); setHeld(x.id); }} />;
      }));
  const inW = mine.filter((x) => { const s = wStatus(x); return s && s.n != null && s.n >= 0; }).length;
  const openNew = () => setF(blank(cat));
  // Coming from a paid-off commitment: the form opens already filled in, and nothing is saved until you tap Save.
  useEffect(() => { if (pn) setF({ ...blank(cat), name: String(pn), price: pp ? String(pp) : '', kind: CATS[cat].kinds.some((k) => k[0] === pk) ? String(pk) : CATS[cat].kinds[0][0], bought: pd && validDate(String(pd)) ? String(pd) : ymd(new Date()), noBought: !(pd && validDate(String(pd))) }); }, [pn]);
  const openEdit = (x: Item) => setF({ ...x, cond: x.cond || 'good', worth: x.worth || '', photos: photosOf(x), docIds: (x.docIds || []).filter((i) => docs.some((d) => d.id === i)), noBought: !x.bought, noW: !x.warranty, bought: x.bought || ymd(new Date()), warranty: x.warranty || ymd(new Date(Date.now() + 365 * 86400000)) });
  const save = () => {
    if (!f) return; const { noBought, noW, ...rest } = f; const it: Item = { ...rest, name: f.name.trim(), price: f.price.trim(), bought: noBought ? '' : f.bought, warranty: !C.warranty || noW ? '' : f.warranty, note: f.note.trim(), photos: (f.photos || []).slice(0, 5), photo: (f.photos || [])[0] || '', docIds: f.docIds || [], worth: hasWorth(f.cat) || f.cat === 'property' || f.cat === 'lifestyle' ? (f.worth || '').trim() : '', cond: hasWorth(f.cat) ? f.cond || 'good' : undefined };
    if (it.id) setSt({ ...st, items: all.map((x) => (x.id === it.id ? it : x)) });
    else setSt({ ...st, items: [...all, { ...it, id: st.next }], next: st.next + 1 });
    setF(null);
  };
  const delOf = (f: any) => { if (!f || !f.id) return; confirmDelete('this ' + C.one, () => { setSt({ ...st, items: all.filter((x) => x.id !== f.id) }); setF(null); setDet(0); }, { title: 'Delete this ' + C.one + '?', message: 'The details and the photo on this phone will be removed. This cannot be undone.' }); };
  const del = () => delOf(f);
  const plus = <Pressable onPress={openNew} accessibilityLabel={'Add ' + C.one}><LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 28, fontWeight: '300', marginTop: -2 }}>+</Text></LinearGradient></Pressable>;
  const cur = all.find((x) => x.id === det);
  const ws = cur ? wStatus(cur) : null;
  const wb = cur ? warrantyBar(cur) : null;
  const linked = cur ? docs.filter((d) => (cur.docIds || []).indexOf(d.id) >= 0) : [];
  return (
    <RecordPage title={C.title} sub={mine.length + (mine.length === 1 ? ' item' : ' items')} right={plus} bg={<ColArt />}>
      <Intro plain title={C.title} text={C.text} colors={['rgba(142,168,255,.5)', 'rgba(183,148,255,.4)']} />
      <View style={{ marginTop: 12 }}><SearchField big value={q} onChangeText={setQ} placeholder={'Search ' + C.title.toLowerCase()} /></View>
      {mine.length ? <Sums a={[HW ? 'YOU PAID' : 'VALUE', rm(total)]} b={HW ? ['WORTH NOW', guessed ? '~ ' + rm(worth) : '—'] : undefined} /> : null}
      {mine.length && C.warranty ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{inW + ' of ' + mine.length + ' still in warranty. '}{guessed ? 'Worth now uses the number you typed, or a guess from the price, age, kind, brand and condition.' + (missing ? ' ' + missing + (missing === 1 ? ' item has' : ' items have') + ' no date bought, so ' + (missing === 1 ? 'it is' : 'they are') + ' counted at the price you paid.' : ' A guess can be different from real prices.') : 'To see what your gadgets are worth now, add the price and the date bought to each one, or type the worth yourself.'}</Text> : null}
      {mine.length && HW && !C.warranty ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{guessed ? 'Worth now uses the number you typed, or a guess from the price, age, kind and condition.' + (missing ? ' ' + missing + (missing === 1 ? ' vehicle has' : ' vehicles have') + ' no date bought, so ' + (missing === 1 ? 'it is' : 'they are') + ' counted at the price you paid.' : ' A guess can be different from real prices.') : 'To see what your vehicles are worth now, add the price and the date bought to each one, or type the worth yourself.'}</Text> : null}
      {mine.length ? <View style={{ marginTop: 12 }}><EqPills tabs={['List', 'Grid']} index={grid ? 1 : 0} onChange={(i) => setViews({ ...(views || {}), [cat]: i ? 'grid' : 'list' })} colors={['#7c9cff', '#b794ff']} fontSize={13} width={190} /></View> : null}
      {list.length ? (() => {
        // Different kinds are kept apart, each under its own small title.
        const names = Array.from(new Set(list.map((x) => x.kind))).sort((a, b) => { const ia = C.kinds.findIndex((k) => k[0] === a), ib = C.kinds.findIndex((k) => k[0] === b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
        if (names.length < 2) return show(list);
        return names.map((nm) => { const g = list.filter((x) => x.kind === nm); return (<View key={nm}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 16, marginBottom: 2 }}>{nm.toUpperCase() + ' · ' + g.length}</Text>{show(g)}</View>); });
      })() : <Empty e={q.trim() ? 'search' : C.e} t={q.trim() ? 'Nothing found' : 'Nothing here yet'} s={q.trim() ? 'Try another word.' : 'Tap + to add your first ' + C.one + '.'} />}
      {cur && !f ? (
        <Detail still art={<StillArt />} hero={(hasWorth(cur.cat) || cur.cat === 'lifestyle' || cur.cat === 'property') && cur.kind !== 'Rent' && assetNow(cur) > 0 ? { label: 'WORTH NOW', value: rm(assetNow(cur)), sub: hasWorth(cur.cat) && worthMine(cur) <= 0 && worthNow(cur) != null ? 'A guess from the price, age, kind, brand and condition.' : num(cur.worth || '') > 0 ? 'The number you typed.' : cur.cat === 'lifestyle' ? 'A slow drop each year from the price you paid.' : 'Counted at the price you paid.', c: '#8fe9e2' } : undefined} label={cur.kind.toUpperCase()} title={cur.name} tile={<Tile icon={kindIcon(cat, cur.kind)} line={kindEmoji(cat, cur.kind) as any} c={ac} size={84} />} photo={photosOf(cur)[0]}
          lines={[...(cur.price ? [['Price', rm(num(cur.price))] as [string, string]] : []), ...(cur.bought ? [['Bought', dmy(cur.bought)] as [string, string]] : []), ...(C.warranty ? [['Warranty ends', cur.warranty ? dmy(cur.warranty) : 'No warranty'] as [string, string]] : []), ...(cur.note ? [['Note', cur.note] as [string, string]] : [])]}
          status={C.warranty && ws ? (ws.n != null && ws.n < 0 ? 'Warranty ended' : 'Warranty ' + ws.txt) : undefined} statusCol={ws ? ws.col : undefined} hot={!!(ws && ws.hot)} onClose={() => setDet(0)}>
          <PhotoStrip photos={photosOf(cur)} />
          {C.warranty && wb ? (
            <View style={{ marginTop: 16, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' }}>
              <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>WARRANTY</Text>
              <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginTop: 4 }}>{wb.left < 0 ? 'Ended ' + (-wb.left) + (wb.left === -1 ? ' day ago' : ' days ago') : wb.left === 0 ? 'Ends today' : wb.left + (wb.left === 1 ? ' day left' : ' days left')}</Text>
              <View style={{ height: 8, borderRadius: 8, backgroundColor: 'rgba(255,255,255,.12)', marginTop: 10, overflow: 'hidden' }}><View style={{ width: Math.round(wb.used * 100) + '%', height: 8, borderRadius: 8, backgroundColor: wb.left < 0 ? '#ff9aa9' : wb.left <= 30 ? '#ffd593' : '#5ee7b5' }} /></View>
              <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>{wb.left >= 0 ? 'You get a reminder 30 days before it ends.' : 'The warranty has ended.'}</Text>
            </View>
          ) : null}
          {linked.length ? (
            <View style={{ marginTop: 22 }}>
              <SecHead t="PAPERS" />
              {linked.map((d) => <ActionCard key={d.id} icon="photo" c="#8fe9e2" title={d.title} sub={typeOf(d.type).label + (d.expiry ? ' · ends ' + dmy(d.expiry) : '')} onPress={() => { setDet(0); router.push('/documents' as any); }} a11y={'Open ' + d.title} />)}
            </View>
          ) : null}
          {cur.loan && cur.kind !== 'Rent' ? (() => { const ld = allDebts.find((d) => d.id === cur.loan); if (!ld) return null; const left = remaining(ld); if (!(left > 0)) return null; const wv = assetNow(cur); return (
            <View style={{ marginTop: 22 }}>
              <SecHead t="LOAN" c="#ffc46b" />
              <View style={{ borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }}>
                <LinearGradient colors={['rgba(255,255,255,.13)', 'rgba(255,255,255,.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                <View style={{ padding: 16 }}>
                  <Text numberOfLines={1} style={{ color: dim, fontSize: 12 }}>{ld.name + ' · from Commitments'}</Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}><Text style={{ color: dim, fontSize: 13.5 }}>Loan left</Text><Text style={{ color: '#ffc46b', fontSize: 18, fontWeight: '800' }}>{rm(left)}</Text></View>
                  {wv > 0 ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}><Text style={{ color: dim, fontSize: 13.5 }}>Worth minus loan</Text><Text style={{ color: wv - left < 0 ? '#ff8fab' : '#8fe9e2', fontSize: 18, fontWeight: '800' }}>{(wv - left < 0 ? '-' : '') + rm(Math.abs(wv - left))}</Text></View> : null}
                  <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Pay your instalments in Commitments. This number follows it.</Text>
                </View>
              </View>
            </View>); })() : null}
          {cur.kind !== 'Rent' || cur.veh ? (
            <View style={{ marginTop: 22 }}>
              <SecHead t="MORE" c="#b9a6ff" />
              {cur.kind !== 'Rent' ? <ActionCard icon="search" c="#b9a6ff" title="Check price online" sub="Opens a search in your browser. Then type the price you find as the worth now." go="Search" onPress={() => { try { Linking.openURL('https://www.google.com/search?q=' + encodeURIComponent(priceQuery(cur))); } catch (e) {} }} a11y="Check price online" /> : null}
              {cur.veh ? (vehs.indexOf(cur.veh) >= 0
                ? <ActionCard icon="motorcycle" c="#ffb86b" title={cur.veh} sub="My Vehicle: mileage, fuel, servicing and parts" onPress={() => { setDet(0); router.push(('/vehicle?v=' + encodeURIComponent(cur.veh as string)) as any); }} a11y={'Open ' + cur.veh + ' in My Vehicle'} />
                : <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 10 }}>The linked vehicle was removed from My Vehicle. Edit this item to link another.</Text>) : null}
            </View>
          ) : null}
          <BigBtn t="Edit" onPress={() => { setDet(0); openEdit(cur); }} a11y="Edit item" />
        </Detail>
      ) : null}
      {held && all.find((y) => y.id === held) ? (() => { const x = all.find((y) => y.id === held)!; return <HoldMenu head={String(x.name)} sub={String(x.kind)} what="this item" onOpen={() => { setDet(x.id); }} onDelete={() => delOf(x)} asks onClose={() => setHeld(0)} />; })() : null}
      {f ? <Sheet loans={allDebts.filter((d) => remaining(d) > 0 || (f && f.loan === d.id)).map((d) => ({ id: d.id, name: d.name, left: remaining(d) }))} vehs={vehs} docs={docs} f={f} setF={setF} onSave={save} onDelete={f.id ? del : undefined} onClose={() => setF(null)} /> : null}
    </RecordPage>
  );
}
