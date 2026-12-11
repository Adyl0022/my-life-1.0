// "Move it anywhere": the company stamp or the signature is dragged over the real page of a receipt, invoice, quotation, pay slip or letter.
// Until the person chooses to place it, it stays in its usual place (the signature box). Used by Receipts & Invoices, Pay slip and Letters.
import React, { useEffect, useRef, useState } from 'react';
import { View, Platform } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import { EqPills } from './TabSlide';
import { DragPad, type At } from './DragPlace';
import { dim, hap } from './PaySlipUi';
import { makePdf, pageOne, imageOk } from '../lib/bizDocOut';
import { stampDims, stampSvg, type StampDef } from '../lib/stamp';
import { Image } from 'react-native';

export const PLACE_SIZES: { w: number; n: string }[] = [{ w: 14, n: 'Small' }, { w: 20, n: 'Medium' }, { w: 28, n: 'Large' }];
export const SIGN_SIZES: { w: number; n: string }[] = [{ w: 15, n: 'Small' }, { w: 22, n: 'Medium' }, { w: 30, n: 'Large' }];
export const placeW = (w?: number) => (PLACE_SIZES.some((x) => x.w === w) ? (w as number) : 20);
export const signW = (w?: number) => (SIGN_SIZES.some((x) => x.w === w) ? (w as number) : 22);
const keep = (a: At, fw: number, fh: number): At => ({ x: Math.min(Math.max(0, a.x), Math.max(0, 1 - fw)), y: Math.min(Math.max(0, a.y), Math.max(0, 1 - fh)) });

type PlaceProps = { at?: At; w?: number; onChange: (x: { at?: At; w?: number }) => void; plainHtml: () => Promise<string>; name: string };
function Placer({ at, w, onChange, plainHtml, name, aspect, sizes, wOf, node, what, start }: PlaceProps & { aspect: number; sizes: { w: number; n: string }[]; wOf: (w?: number) => number; node: React.ReactNode; what: string; start: At }) {
  const web = Platform.OS === 'web'; const sw = wOf(w); const fw = sw / 100; const fh = (fw * 210) / 297 / aspect;
  const [local, setLocal] = useState<At>(at || start); const [plain, setPlain] = useState('');
  useEffect(() => { if (at) setLocal((x) => keep(x, fw, fh)); }, [sw, aspect]);
  // The place is saved a moment after the finger stops, so the document is not saved and drawn again on every move.
  useEffect(() => { if (!at) return; const t = setTimeout(() => { const c = keep(local, fw, fh); if (Math.abs(c.x - at.x) > 0.002 || Math.abs(c.y - at.y) > 0.002) onChange({ at: c, w: sw }); }, 600); return () => clearTimeout(t); }, [local.x, local.y]);
  const on = !!at;
  useEffect(() => {
    if (!on || web || !imageOk()) { setPlain(''); return; } let dead = false;
    (async () => { try { const h = await plainHtml(); const pdf = await makePdf(h, { width: 595, height: 842 }, name + '-plain.pdf'); const r = await pageOne(pdf, 700, name + '-plain-' + Date.now() + '.png'); if (!dead) setPlain(r.uri); } catch (e) { if (!dead) setPlain(''); } })();
    return () => { dead = true; };
  }, [on]);
  if (!on) return (
    <View style={{ marginTop: 12 }}>
      <Pressable onPress={() => { hap(); setLocal(start); onChange({ at: start, w: sw }); }} accessibilityLabel={'Move the ' + what + ' anywhere'}>
        <View style={{ height: 42, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{'Move the ' + what + ' anywhere'}</Text></View>
      </Pressable>
      <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>{'Now the ' + what + ' is in its usual place. Tap here to put it on any place of the first page.'}</Text>
    </View>
  );
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={{ color: dim, fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>{'HOLD THE ' + what.toUpperCase() + ' AND MOVE IT ANYWHERE ON THE PAGE'}</Text>
      <View style={{ marginTop: 8 }}><DragPad bg={plain || null} aspect={595 / 842} at={local} fw={fw} fh={fh} onAt={setLocal} label="Page 1">{node}</DragPad></View>
      <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{plain ? 'This is your page. Move it where you need it. It is printed on the first page.' : 'The white box is the page. It is printed on the first page, in the same place.'}</Text>
      <Text style={{ color: dim, fontSize: 11, fontWeight: '800', letterSpacing: 1, marginTop: 10 }}>SIZE</Text>
      <View style={{ marginTop: 6 }}><EqPills tabs={sizes.map((x) => x.n)} index={Math.max(0, sizes.findIndex((x) => x.w === sw))} onChange={(i) => onChange({ at: keep(local, sizes[i].w / 100, ((sizes[i].w / 100) * 210) / 297 / aspect), w: sizes[i].w })} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
      <Pressable onPress={() => { hap(); onChange({ at: undefined, w: undefined }); }} accessibilityLabel="Back to the usual place" style={{ height: 44, justifyContent: 'center' }}><Text style={{ color: dim, fontSize: 13.5, fontWeight: '700' }}>Back to the usual place</Text></Pressable>
    </View>
  );
}

export function StampPlacer({ def, at, w, onChange, plainHtml, name }: { def: StampDef; at?: At; w?: number; onChange: (x: { stampAt?: At; stampW?: number }) => void; plainHtml: () => Promise<string>; name: string }) {
  const dm = stampDims(def);
  return <Placer what="stamp" at={at} w={w} aspect={dm.w / dm.h} sizes={PLACE_SIZES} wOf={placeW} start={{ x: 0.62, y: 0.45 }} name={name} plainHtml={plainHtml} onChange={(x) => onChange({ stampAt: x.at, stampW: x.w })} node={<SvgXml xml={stampSvg(def, 160)} width="100%" height="100%" />} />;
}
export function SignPlacer({ uri, at, w, onChange, plainHtml, name }: { uri: string; at?: At; w?: number; onChange: (x: { signAt?: At; signW?: number }) => void; plainHtml: () => Promise<string>; name: string }) {
  const [asp, setAsp] = useState(2.2);
  useEffect(() => { if (uri) Image.getSize(uri, (a, b) => { if (a > 0 && b > 0) setAsp(a / b); }, () => {}); }, [uri]);
  return <Placer what="signature" at={at} w={w} aspect={asp} sizes={SIGN_SIZES} wOf={signW} start={{ x: 0.1, y: 0.78 }} name={name} plainHtml={plainHtml} onChange={(x) => onChange({ signAt: x.at, signW: x.w })} node={<Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />} />;
}
