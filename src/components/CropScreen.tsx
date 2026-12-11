// The crop screen used everywhere a photo can be cut by hand: the whole photo, with a box moved or dragged by its white corner dots.
import React, { useMemo, useRef, useState } from 'react';
import { View, Modal, Image, PanResponder } from 'react-native';
import { Text } from './Txt';
import { RecordPage } from './RecordHubUi';
import { Act } from './PaySlipUi';
import { moveRect, dragCorner, type Rect } from '../lib/cropFree';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export type CropPic = { uri: string; w: number; h: number; r: Rect };

/** The crop screen: the whole photo from the camera or gallery, with a box the person drags by its corners or moves as a whole. */
export function CropScreen({ pic, onDone, onCancel }: { pic: CropPic; onDone: (r: Rect) => void; onCancel: () => void }) {
  const BW = 300; const BH = Math.min(430, Math.round((BW * pic.h) / pic.w)); const DW = Math.min(BW, Math.round((BH * pic.w) / pic.h)); const DH = Math.round((DW * pic.h) / pic.w);
  const [r, setR] = useState<Rect>(pic.r); const cur = useRef(r); cur.current = r; const start = useRef(r);
  const mk = (kind: 'move' | 'tl' | 'tr' | 'bl' | 'br') => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { start.current = cur.current; },
    onPanResponderMove: (_e, g) => { const dx = g.dx / DW, dy = g.dy / DH; setR(kind === 'move' ? moveRect(start.current, dx, dy) : dragCorner(start.current, kind, dx, dy)); },
  });
  const hs = useMemo(() => ({ move: mk('move'), tl: mk('tl'), tr: mk('tr'), bl: mk('bl'), br: mk('br') }), []);
  const L = r.x * DW, T = r.y * DH, RW = r.w * DW, RH = r.h * DH; const shade = { position: 'absolute' as const, backgroundColor: 'rgba(0,0,0,.55)' };
  const knob = (k: 'tl' | 'tr' | 'bl' | 'br', x: number, y: number) => (
    <View key={k} {...hs[k].panHandlers} accessibilityLabel={'Crop corner ' + k} style={{ position: 'absolute', left: x - 24, top: y - 24, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', borderWidth: 3, borderColor: '#2dd4bf' }} />
    </View>);
  return (
    <Modal animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <RecordPage title="Crop" sub="Keep only what you need" onBack={onCancel} still>
        <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 12 }}>This is the whole photo. Drag the white dots to the corners of your card, or drag inside the box to move it.</Text>
        <View style={{ alignItems: 'center', marginTop: 14 }}>
          <View style={{ width: DW, height: DH, backgroundColor: '#000' }}>
            <Image source={{ uri: pic.uri }} style={{ width: DW, height: DH }} resizeMode="stretch" />
            <View pointerEvents="none" style={{ ...shade, left: 0, top: 0, width: DW, height: T }} /><View pointerEvents="none" style={{ ...shade, left: 0, top: T + RH, width: DW, height: DH - T - RH }} />
            <View pointerEvents="none" style={{ ...shade, left: 0, top: T, width: L, height: RH }} /><View pointerEvents="none" style={{ ...shade, left: L + RW, top: T, width: DW - L - RW, height: RH }} />
            <View {...hs.move.panHandlers} accessibilityLabel="Crop box. Drag to move." style={{ position: 'absolute', left: L, top: T, width: RW, height: RH, borderWidth: 2, borderColor: '#fff' }} />
            {knob('tl', L, T)}{knob('tr', L + RW, T)}{knob('bl', L, T + RH)}{knob('br', L + RW, T + RH)}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}><Act label="Use this crop" primary onPress={() => onDone(r)} busy={false} /><Act label="Whole photo" onPress={() => { hap(); setR({ x: 0, y: 0, w: 1, h: 1 }); }} busy={false} /></View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Your original photo is not changed. Only the page you make uses the cut part.</Text>
      </RecordPage>
    </Modal>
  );
}

