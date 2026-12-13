// Shared pieces of the Pay slip screens: buttons, chips and the editor for a group of lines.
import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { AmountField } from './AmountField';
import { confirmDelete } from '../lib/dialog';
import { money } from '../lib/bizDocs';
import { newLine, lineCents, pctError, type PayLine } from '../lib/paySlip';
import * as Haptics from '../lib/haptics';

export const dim = 'rgba(255,255,255,.62)';
export const box = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', marginTop: 12 } as const;
export const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export const Lab = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginTop: 14, marginBottom: 6 }}>{t}</Text>;
/** Delete / remove button: the same shape as Save changes, in the red of the delete popup. */
export const DelBtn = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={() => { hap(); onPress(); }} accessibilityLabel={label} style={({ pressed }) => ({ marginTop: 12, opacity: pressed ? 0.72 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
    <View style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,107,129,.2)', borderWidth: 1, borderColor: 'rgba(255,120,140,.5)' }}><Text style={{ color: '#ffb3bf', fontSize: 16, fontWeight: '800' }}>{label}</Text></View>
  </Pressable>
);
export const Btn = ({ label, onPress, primary = true, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) => (
  <Pressable onPress={() => { hap(); onPress(); }} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 12, opacity: disabled ? 0.45 : 1 }}>
    {primary ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{label}</Text></LinearGradient>
      : <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{label}</Text></View>}
  </Pressable>
);
export const Act = ({ label, onPress, busy, primary, icon, iconAfter }: { label: string; onPress: () => void; busy: boolean; primary?: boolean; icon?: React.ReactNode; iconAfter?: boolean }) => (
  <Pressable onPress={() => { hap(); onPress(); }} disabled={busy} accessibilityLabel={label} style={{ flex: 1, opacity: busy ? 0.5 : 1 }}>
    <View style={{ height: 48, borderRadius: 16, borderWidth: 1, borderColor: primary ? '#8ea8ff' : 'rgba(255,255,255,.25)', backgroundColor: primary ? 'rgba(142,168,255,.32)' : 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center', flexDirection: iconAfter ? 'row-reverse' : 'row', gap: icon ? 8 : 0 }}>{icon}<Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{label}</Text></View>
  </Pressable>
);
/** The "Add another ..." button: full width, teal outline, with a plus, set apart from the fields above it. Used wherever a form can grow by one more block. */
export const AddBtn = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={() => { hap(); onPress(); }} accessibilityLabel={label} style={({ pressed }) => ({ marginTop: 20, marginBottom: 6, opacity: pressed ? 0.75 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    <View style={{ height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1.5, borderColor: 'rgba(143,233,226,.7)', backgroundColor: 'rgba(45,212,191,.12)' }}>
      <Text style={{ color: '#8fe9e2', fontSize: 22, fontWeight: '500', lineHeight: 24 }}>+</Text><Text style={{ color: '#8fe9e2', fontSize: 15, fontWeight: '800' }}>{label}</Text>
    </View>
  </Pressable>
);
/** The "Start again" button at the bottom of a form: a teal capsule so it is easy to see. */
export const AgainBtn = ({ onPress }: { onPress: () => void }) => (
  <Pressable onPress={() => { hap(); onPress(); }} accessibilityLabel="Start again" style={({ pressed }) => ({ marginTop: 12, opacity: pressed ? 0.75 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    <View style={{ height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(143,233,226,.7)', backgroundColor: 'rgba(45,212,191,.12)' }}><Text style={{ color: '#8fe9e2', fontSize: 15, fontWeight: '800' }}>Start again</Text></View>
  </Pressable>
);
export const Chip = ({ t, onPress }: { t: string; onPress: () => void }) => (
  <Pressable onPress={() => { hap(); onPress(); }} accessibilityLabel={t} style={{ marginRight: 8, marginTop: 8 }}><View style={{ paddingHorizontal: 12, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{t}</Text></View></Pressable>
);

/** One group of lines: earnings, deductions or the employer's part. */
export function Lines({ title, hint, lines, gross, cur, pctOk, more, onChange }: { title: string; hint?: string; lines: PayLine[]; gross: number; cur: string; pctOk: boolean; more: string[]; onChange: (l: PayLine[]) => void }) {
  const set = (id: string, x: Partial<PayLine>) => onChange(lines.map((l) => (l.id === id ? { ...l, ...x } : l)));
  const left = more.filter((x) => !lines.some((l) => l.label.trim().toLowerCase() === x.toLowerCase()));
  return (
    <View style={box}>
      <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{title}</Text>
      {hint ? <Text style={{ color: dim, fontSize: 12, marginTop: 3, lineHeight: 17 }}>{hint}</Text> : null}
      {lines.map((l) => (
        <View key={l.id} style={{ marginTop: 12, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}>
          <Inp value={l.label} onChangeText={(v: string) => set(l.id, { label: v.slice(0, 40) })} placeholder="Name of this line" accessibilityLabel="Name of this line" />
          <View style={{ marginTop: 8 }}>{l.pct && pctOk && !pctError(l.pct)
            ? <View style={{ height: 52, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', alignItems: 'center', flexDirection: 'row', paddingHorizontal: 14 }}><Text style={{ flex: 1, color: dim, fontSize: 13 }}>Worked out from the percent</Text><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{money(lineCents(l, gross), cur)}</Text></View>
            : <AmountField label="Amount" value={l.amount} onChangeText={(v) => set(l.id, { amount: v })} zeroOk />}</View>
          {pctOk ? <View style={{ marginTop: 8 }}><Inp value={l.pct || ''} onChangeText={(v: string) => set(l.id, { pct: v.replace(/[^0-9.,]/g, '') })} placeholder="Or a percent of total earnings, e.g. 11" keyboardType="decimal-pad" maxLength={6} noCheck bad={pctError(l.pct || '') || undefined} accessibilityLabel="Percent of total earnings" />{pctError(l.pct || '') ? <Text style={{ color: '#ff8fa3', fontSize: 11.5, fontWeight: '700', marginTop: 4, marginLeft: 4 }}>{pctError(l.pct || '')}</Text> : null}</View> : null}
          <Pressable onPress={() => { hap(); confirmDelete('this line', () => onChange(lines.filter((x) => x.id !== l.id)), { title: 'Remove this line?', message: 'The name and amount are removed from this pay slip.', yes: 'Remove' }); }} accessibilityLabel="Remove this line" style={{ height: 38, justifyContent: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 13, fontWeight: '700' }}>Remove this line</Text></Pressable>
        </View>
      ))}
      <AddBtn label="Add a line" onPress={() => onChange([...lines, newLine('')])} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {left.map((x) => <Chip key={x} t={'+ ' + x} onPress={() => onChange([...lines, newLine(x)])} />)}
        <Chip t="+ Other" onPress={() => onChange([...lines, newLine('Other')])} />
      </View>
    </View>
  );
}
