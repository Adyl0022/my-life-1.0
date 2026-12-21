// The crop screen used everywhere a photo can be cut by hand: the whole photo, with a box moved or dragged by its white corner dots.
import React, { useMemo, useRef, useState } from 'react';
import { View, Image, PanResponder } from 'react-native';
import { Modal } from './AppModal';
import { Text } from './Txt';
import { RecordPage } from './RecordHubUi';
import { Act } from './PaySlipUi';
import { TurnIcon } from './TurnIcon';
import { moveRect, dragCorner, type Rect } from '../lib/cropFree';
import { turnedBox, insideRect, wrapTurn } from '../lib/cropTurn';
import { autoTrim, turnRect } from '../lib/edgeTrim';
import { TiltSlider } from './TiltSlider';
import * as Haptics from '../lib/haptics';

/** The biggest square that fits in the rectangle f (shares of a canvas w x h pixels), in its middle. */
export function bigSquare(f: Rect, w: number, h: number): Rect {
  const s = Math.min(f.w * w, f.h * h); const sw = s / w, sh = s / h; return { x: f.x + (f.w - sw) / 2, y: f.y + (f.h - sh) / 2, w: sw, h: sh };
}
/** Drags a corner of a square box: the opposite corner stays still, and the box stays square (in pixels) and on the photo. */
export function squareCorner(r: Rect, corner: 'tl' | 'tr' | 'bl' | 'br', dx: number, dy: number, w: number, h: number): Rect {
  const left = corner === 'tl' || corner === 'bl', top = corner === 'tl' || corner === 'tr';
  const ax = left ? r.x + r.w : r.x, ay = top ? r.y + r.h : r.y; // the corner that stays
  const nw = (r.w + (left ? -dx : dx)) * w, nh = (r.h + (top ? -dy : dy)) * h;
  const room = Math.min(left ? ax * w : (1 - ax) * w, top ? ay * h : (1 - ay) * h);
  const s = Math.max(Math.min(w, h) * 0.1, Math.min(Math.max(nw, nh), room)); const sw = s / w, sh = s / h;
  return { x: left ? ax - sw : ax, y: top ? ay - sh : ay, w: sw, h: sh };
}

const dim = 'rgba(255,255,255,.62)';
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export type CropPic = { uri: string; w: number; h: number; r: Rect };

/** The crop screen: the whole photo from the camera or gallery, with a box the person drags by its corners or moves as a whole.
 *  The photo can be turned a quarter turn either way and straightened a little, for a picture that was taken crooked. onDone gives the box
 *  (as shares of the turned canvas) and the total turn in degrees; turnPic() makes the turned picture the box belongs to. */
// square: the box stays a square and a round guide shows what a round frame will keep (for a profile photo, as in the CV).
export function CropScreen({ pic, onDone, onCancel, square }: { pic: CropPic; onDone: (r: Rect, turn: number) => void; onCancel: () => void; square?: boolean }) {
  const [base, setBase] = useState(0); const [tilt, setTilt] = useState(0); const turn = base + tilt; const [msg, setMsg] = useState(''); const [seek, setSeek] = useState(false);
  const bx = turnedBox(pic.w, pic.h, turn); const MW = 300, MH = 430; const k = Math.min(MW / bx.w, MH / bx.h); const DW = Math.round(bx.w * k), DH = Math.round(bx.h * k);
  const sqRef = useRef({ square: !!square, w: bx.w, h: bx.h }); sqRef.current = { square: !!square, w: bx.w, h: bx.h };
  const [r, setR] = useState<Rect>(pic.r); const cur = useRef(r); cur.current = r; const start = useRef(r); const sz = useRef({ DW, DH }); sz.current = { DW, DH };
  const mk = (kind: 'move' | 'tl' | 'tr' | 'bl' | 'br') => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { start.current = cur.current; },
    onPanResponderMove: (_e, g) => { const d = sz.current; const dx = g.dx / d.DW, dy = g.dy / d.DH; const q = sqRef.current; setR(kind === 'move' ? moveRect(start.current, dx, dy) : q.square ? squareCorner(start.current, kind, dx, dy, q.w, q.h) : dragCorner(start.current, kind, dx, dy)); },
  });
  const hs = useMemo(() => ({ move: mk('move'), tl: mk('tl'), tr: mk('tr'), bl: mk('bl'), br: mk('br') }), []);
  // Turning the photo puts the box back on the biggest part that has no empty corners.
  const fit = (t: number) => { const b = turnedBox(pic.w, pic.h, t); const f = Math.abs(t % 90) < 0.01 ? { x: 0, y: 0, w: 1, h: 1 } : insideRect(pic.w, pic.h, t); setR(square ? bigSquare(f, b.w, b.h) : f); };
  const quarter = (d: number) => { hap(); const nb = base + d; setBase(nb); fit(nb + tilt); };
  // Looks for the card or paper in the photo and puts the box right on its edges.
  const trim = async () => {
    hap(); setMsg(''); if (Math.abs(tilt) > 0.01) { setMsg('Set the photo level first (Straighten in the middle), then trim.'); return; }
    setSeek(true); const f = await autoTrim(pic.uri, pic.w, pic.h); setSeek(false);
    if (!f) { setMsg('No clear edge was found. Drag the white dots to the edges yourself.'); return; }
    setR(turnRect(f, ((Math.round(base / 90) % 4) + 4) % 4));
  };
  const L = r.x * DW, T = r.y * DH, RW = r.w * DW, RH = r.h * DH; const shade = { position: 'absolute' as const, backgroundColor: 'rgba(0,0,0,.55)' };
  const iw = pic.w * k, ih = pic.h * k;
  const knob = (c: 'tl' | 'tr' | 'bl' | 'br', x: number, y: number) => (
    <View key={c} {...hs[c].panHandlers} accessibilityLabel={'Crop corner ' + c} style={{ position: 'absolute', left: x - 24, top: y - 24, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', borderWidth: 3, borderColor: '#2dd4bf' }} />
    </View>);
  return (
    <Modal animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <RecordPage title="Crop" sub="Keep only what you need" onBack={onCancel} still>
        <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 12 }}>This is the whole photo. {square ? 'Drag the white dots to size the square, or drag inside it to move it. The thin circle shows what the round frame keeps. Turn or straighten the photo first if it is crooked.' : 'Drag the white dots to the corners of what you want to keep, or drag inside the box to move it. Turn or straighten the photo first if it is crooked.'}</Text>
        <View style={{ alignItems: 'center', marginTop: 14 }}>
          <View style={{ width: DW, height: DH }}>
            <View style={{ position: 'absolute', left: 0, top: 0, width: DW, height: DH, backgroundColor: '#000', overflow: 'hidden' }}>
              <Image source={{ uri: pic.uri }} resizeMode="stretch" style={{ position: 'absolute', left: (DW - iw) / 2, top: (DH - ih) / 2, width: iw, height: ih, transform: [{ rotate: turn + 'deg' }] }} />
              <View pointerEvents="none" style={{ ...shade, left: 0, top: 0, width: DW, height: T }} /><View pointerEvents="none" style={{ ...shade, left: 0, top: T + RH, width: DW, height: Math.max(0, DH - T - RH) }} />
              <View pointerEvents="none" style={{ ...shade, left: 0, top: T, width: L, height: RH }} /><View pointerEvents="none" style={{ ...shade, left: L + RW, top: T, width: Math.max(0, DW - L - RW), height: RH }} />
              <View {...hs.move.panHandlers} accessibilityLabel="Crop box. Drag to move." style={{ position: 'absolute', left: L, top: T, width: RW, height: RH, borderWidth: 2, borderColor: '#fff' }} />
              {square ? <View pointerEvents="none" style={{ position: 'absolute', left: L, top: T, width: RW, height: RH, borderRadius: RW / 2, borderWidth: 1.5, borderColor: 'rgba(255,255,255,.75)' }} /> : null}
            </View>
            {knob('tl', L, T)}{knob('tr', L + RW, T)}{knob('bl', L, T + RH)}{knob('br', L + RW, T + RH)}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Turn left" icon={<TurnIcon dir="left" />} onPress={() => quarter(-90)} busy={false} /><Act label="Turn right" iconAfter icon={<TurnIcon dir="right" />} onPress={() => quarter(90)} busy={false} /></View>
        <View style={{ marginTop: 6 }}><TiltSlider value={tilt} onChange={(v) => { setTilt(v); fit(base + v); }} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label={square ? 'Save photo' : 'Use this crop'} primary onPress={() => onDone(r, wrapTurn(turn))} busy={false} /><Act label={square ? 'Biggest square' : 'Whole photo'} onPress={() => { hap(); setR(square ? bigSquare({ x: 0, y: 0, w: 1, h: 1 }, bx.w, bx.h) : { x: 0, y: 0, w: 1, h: 1 }); setMsg(''); }} busy={false} /></View>
        {square ? null : <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label={seek ? 'Looking for the edges...' : 'Trim to the card'} onPress={trim} busy={seek} /></View>}
        {msg ? <Text style={{ color: '#ffd37e', fontSize: 12.5, lineHeight: 18, marginTop: 8 }}>{msg}</Text> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Your original photo is not changed. Only the page you make uses the cut part.</Text>
      </RecordPage>
    </Modal>
  );
}
