import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Image } from 'react-native';
import { Modal } from './AppModal';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp } from './Ui';
import { LineIcon } from './LineIcon';
import { CardLogo } from './CardLogo';
import { LOGO_GROUPS, searchLogos, isLib, libId, toLib, type LogoGroup } from '../lib/cardLogos';

const dim = 'rgba(255,255,255,.62)';
type Props = {
  visible: boolean;
  /** 'logo' is the bank logo, 'nlogo' is the card network logo. It only decides which tab opens first. */
  kind: 'logo' | 'nlogo';
  /** What is on the card now: '' , "lib:<id>" or a picture from Photos. */
  current: string;
  onClose: () => void;
  onPick: (value: string) => void;
  /** Opens Photos with a square crop. Returns the picture, or null if the person cancelled. */
  onGallery: () => Promise<string | null>;
  /** Shown in the note under My Gallery. */
  galleryNote: string;
};

/** The sheet that opens from "Choose logo": built-in badges by group, a search box and My Gallery. */
export function LogoPicker({ visible, kind, current, onClose, onPick, onGallery, galleryNote }: Props) {
  const gal = 4;
  const first = current && !isLib(current) ? gal : kind === 'logo' ? 0 : 3;
  const [tab, setTab] = useState<number>(first);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { if (visible) { setTab(first); setQ(''); setMsg(''); } }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const searching = q.trim().length > 0;
  const items = useMemo(() => (searching ? searchLogos(q) : tab < gal ? searchLogos('', LOGO_GROUPS[tab].k as LogoGroup) : []), [q, tab, searching]);
  const pickGallery = async () => { setMsg(''); try { const u = await onGallery(); if (u) { onPick(u); onClose(); } } catch (e) { setMsg('Could not open the photo. Please try again.'); } };
  const sel = isLib(current) ? libId(current) : '';
  const title = kind === 'logo' ? 'Choose bank logo' : 'Choose network logo';
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(5,8,20,.6)' }}><View style={{ flex: 1 }} /></Pressable>
        <View style={{ margin: 12, maxHeight: '86%', borderRadius: 26, borderWidth: 1, borderColor: 'rgba(154,168,255,.28)', backgroundColor: '#1c2458', padding: 14, paddingBottom: 8, overflow: 'hidden' }}>
          <LinearGradient colors={['#3d3290', '#2b3580', '#1b4d6c']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(124,156,255,.15)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="bank" c="#a9b8ff" size={22} /></View>
            <Text style={{ flex: 1, color: '#fff', fontSize: 17, fontWeight: '700' }}>{title}</Text>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#cfd3ff', fontSize: 14 }}>✕</Text></View></Pressable>
          </View>
          <Inp value={q} onChangeText={setQ} placeholder="Search banks and networks" maxLength={40} autoCorrect={false} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, minHeight: 38, maxHeight: 38, marginTop: 10, marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[...LOGO_GROUPS.map((g) => g.n), 'My Gallery'].map((n, i) => {
                const on = !searching && tab === i;
                return (<Pressable key={n} onPress={() => { setQ(''); setTab(i); }} accessibilityLabel={n}><View style={{ height: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: on ? '#7c9cff' : 'rgba(255,255,255,.1)', backgroundColor: on ? '#6f86ff' : 'rgba(255,255,255,.05)' }}><Text numberOfLines={1} style={{ color: on ? '#fff' : '#b8bde6', fontSize: 12, lineHeight: 16, fontWeight: on ? '700' : '500' }}>{n}</Text></View></Pressable>);
              })}
            </View>
          </ScrollView>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }}>
            {!searching && tab === gal ? (
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(124,156,255,.5)', borderRadius: 16, padding: 12 }}>
                  {current && !isLib(current) ? <Image source={{ uri: current }} resizeMode="cover" style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.9)' }} /> : <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: 'rgba(124,156,255,.16)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#b5c2ff', fontSize: 24 }}>+</Text></View>}
                  <Pressable onPress={pickGallery} accessibilityLabel="Choose from Photos" style={{ flex: 1 }}><View><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>{current && !isLib(current) ? 'Change from Photos' : 'Choose from Photos'}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>Crop to a square.</Text></View></Pressable>
                </View>
                {msg ? <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 8 }}>{msg}</Text> : null}
                <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>{galleryNote}</Text>
              </View>
            ) : (
              <View>
                <Pressable onPress={() => { onPick(''); onClose(); }} accessibilityLabel="No logo"><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 9, borderRadius: 14, borderWidth: 1, borderColor: !current ? '#9fb2ff' : 'rgba(255,255,255,.09)', backgroundColor: 'rgba(255,255,255,.05)', marginBottom: 9 }}><View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="bank" c="#cfd6ff" size={22} /></View><Text style={{ color: '#dfe3ff', fontSize: 13 }}>Default card icon (no logo)</Text></View></Pressable>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
                  {items.map((x) => {
                    const on = sel === x.id;
                    return (
                      <Pressable key={x.id} onPress={() => { onPick(toLib(x.id)); onClose(); }} accessibilityLabel={x.n} style={{ width: '31.2%' }}>
                        <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 8, paddingHorizontal: 4, borderRadius: 16, borderWidth: on ? 1.5 : 1, borderColor: on ? '#9fb2ff' : 'rgba(255,255,255,.09)', backgroundColor: on ? 'rgba(124,156,255,.16)' : 'rgba(255,255,255,.04)', minHeight: 92 }}>
                          <CardLogo value={toLib(x.id)} size={46} />
                          <Text numberOfLines={2} style={{ color: '#dfe3ff', fontSize: 11.5, textAlign: 'center', marginTop: 7 }}>{x.n}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
                {searching && !items.length ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Nothing found. You can add your own picture in My Gallery.</Text> : null}
                <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 12, marginBottom: 6 }}>These badges are drawn by My Life 1.0 in each name's main colour. They are not official logos. Want the real logo? Add your own from My Gallery.</Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
