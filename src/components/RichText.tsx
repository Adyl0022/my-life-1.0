import React from 'react';
import { View, Pressable } from 'react-native';
import { Text } from './Txt';

// Shows an AI answer with simple formatting: **bold**, `code`, code blocks, bullet points and numbered points.
// Text with none of these marks is shown exactly as plain text, so written answers look the same as before.
const MARKS = /^▸ |```|\*\*|\*[^*\s][^*\n]*\*|`[^`\n]+`|^\s*([-*•]|\d+[.)])\s+|^#{1,4}\s/m;
const C = '#fff';

// Markers that make the last words of a still-growing answer appear softly (see LiveText): \uE001 = faintest, \uE002 = medium, \uE003 = almost full.
export const FADE = Array.from({ length: 16 }, (_, i) => String.fromCharCode(0xe001 + i));
const FADE_C: { [k: string]: string } = {};
const GOLD = '#ffe2ad'; const FADE_G: { [k: string]: string } = {}; // important words, also while they are still coming in
FADE.forEach((c, i) => { FADE_G[c] = 'rgba(255,226,173,' + (0.25 + 0.75 * (i / 15)).toFixed(2) + ')'; FADE_C[c] = 'rgba(255,255,255,' + (0.25 + 0.75 * (i / 15)).toFixed(2) + ')'; });
function inline(s: string, key: string) {
  const parts: React.ReactNode[] = [];
  // Marks that are only half written (the answer is still coming in) never show as stars: the word is already marked, or the lone stars wait.
  const end = /[\uE001-\uE010]*$/.exec(s)![0]; let b = s.slice(0, s.length - end.length); if (/(^|[^*])\*$/.test(b) && ((b.match(/\*/g) || []).length % 2)) b = b.slice(0, -1);
  if (((b.match(/\*\*/g) || []).length) % 2) b = /\*\*[\uE001-\uE010\s]*$/.test(b) ? b.replace(/\*\*(?=[\uE001-\uE010\s]*$)/, '') : b + '**'; s = b + end;
  const re = /(\*\*[^*]+\*\*|`[^`\n]+`|\*[^*\s][^*\n]*\*|[\uE001-\uE010])/g;
  let fade: string | undefined; let gold: string | undefined; let last = 0; let m: RegExpExecArray | null; let n = 0;
  const plain = (x: string) => { if (!x) return; parts.push(fade ? <Text key={key + n++} style={{ color: fade }}>{x}</Text> : x); };
  while ((m = re.exec(s))) {
    if (m.index > last) plain(s.slice(last, m.index));
    const t = m[0];
    if (FADE_C[t]) { fade = FADE_C[t]; gold = FADE_G[t]; }
    else if (t.startsWith('**')) parts.push(<Text key={key + n++} style={{ fontWeight: '800', color: gold || GOLD }}>{t.slice(2, -2).replace(/[\uE001-\uE010]/g, '')}</Text>);
    else if (t.startsWith('*')) parts.push(<Text key={key + n++} style={{ fontStyle: 'italic', color: fade || C }}>{t.slice(1, -1).replace(/[\uE001-\uE010]/g, '')}</Text>);
    else parts.push(<Text key={key + n++} style={{ fontFamily: 'monospace', color: '#8fe9e2', backgroundColor: 'rgba(0,0,0,.28)' }}>{t.slice(1, -1).replace(/[\uE001-\uE010]/g, '')}</Text>);
    last = m.index + t.length;
  }
  if (last < s.length) plain(s.slice(last));
  return parts;
}

export function RichText({ text, onPick }: { text: string; onPick?: (t: string) => void }) {
  const base = { color: C, fontSize: 14.5, lineHeight: 22 } as const;
  if (!MARKS.test(text) && !/[\uE001-\uE010]/.test(text)) return <Text style={base}>{text}</Text>;
  const lines = text.split('\n');
  const out: React.ReactNode[] = [];
  let chips: string[] = [];
  const flush = (k: string) => { if (!chips.length) return; const cs = chips; chips = []; out.push(<View key={'o' + k} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 4 }}>{cs.map((c) => (<Pressable key={c} disabled={!onPick} onPress={() => onPick && onPick(c)} accessibilityLabel={c} style={({ pressed }) => ({ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(143,233,226,.55)', backgroundColor: 'rgba(143,233,226,.16)', opacity: onPick ? 1 : 0.7, transform: [{ scale: pressed ? 0.95 : 1 }] })}><Text style={{ color: '#d9fffb', fontSize: 13.5, fontWeight: '700' }}>{c}</Text></Pressable>))}</View>); };
  const st: { code: string[] | null } = { code: null };
  lines.forEach((ln, i) => {
    const ch = ln.match(/^▸ (.+)$/);
    if (ch) { chips.push(ch[1].trim()); return; }
    flush(String(i));
    if (/^\s*```/.test(ln)) {
      if (st.code) { out.push(<View key={'c' + i} style={{ marginVertical: 6, padding: 10, borderRadius: 12, backgroundColor: 'rgba(0,0,0,.35)' }}><Text style={{ color: '#d7f7f1', fontFamily: 'monospace', fontSize: 12.5, lineHeight: 18 }}>{st.code.join('\n')}</Text></View>); st.code = null; }
      else st.code = [];
      return;
    }
    if (st.code) { st.code.push(ln); return; }
    if (!ln.trim()) { out.push(<View key={'s' + i} style={{ height: 6 }} />); return; }
    const b = ln.match(/^\s*([-*•])\s+(.*)$/); const nb = ln.match(/^\s*(\d+)[.)]\s+(.*)$/); const h = ln.match(/^#{1,4}\s+(.*)$/);
    if (b || nb) {
      out.push(
        <View key={'l' + i} style={{ flexDirection: 'row', marginTop: 2 }}>
          <Text style={{ ...base, width: 22 }}>{b ? '•' : nb![1] + '.'}</Text>
          <Text style={{ ...base, flexShrink: 1 }}>{inline((b ? b[2] : nb![2]), 'i' + i)}</Text>
        </View>,
      );
    } else if (h) out.push(<Text key={'h' + i} style={{ ...base, fontWeight: '800', marginTop: 4 }}>{inline(h[1], 'h' + i)}</Text>);
    else out.push(<Text key={'p' + i} style={base}>{inline(ln, 'p' + i)}</Text>);
  });
  flush('end');
  // A code block that was never closed (the answer is still being written) is shown as it is.
  if (st.code) out.push(<View key="cx" style={{ marginVertical: 6, padding: 10, borderRadius: 12, backgroundColor: 'rgba(0,0,0,.35)' }}><Text style={{ color: '#d7f7f1', fontFamily: 'monospace', fontSize: 12.5, lineHeight: 18 }}>{st.code.join('\n')}</Text></View>);
  return <View>{out}</View>;
}
