import React from 'react';
import { View, ScrollView } from 'react-native';
import { Modal } from './AppModal';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Text } from './Txt';
import { useSmartChat, SMART_MB, PLUS_MB, GEMMA_MB, QWEN_MB } from '../lib/llm';

// The "Smart chat Pro" (Gemma 4) button: gold, with a crown and a small SMARTEST tag, so it reads as the top choice.
function ProButton({ onPress, title, sub, top, tag, badge }: { onPress: () => void; title: string; sub: string; top: number; tag: string; badge?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={{ marginTop: top }}>
      <LinearGradient colors={['#ffe08a', '#ffb547']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 1.5 }}>
        <View style={{ borderRadius: 16.5, backgroundColor: '#241d3a', paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <LinearGradient colors={['#ffe08a', '#ffb547']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 36, height: 36, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="#4a2f00" stroke="#4a2f00" strokeWidth={1.2} strokeLinejoin="round" /><Path d="M18.5 16l.8 2.1 2.2.8-2.2.8-.8 2.1-.8-2.1-2.2-.8 2.2-.8z" fill="#4a2f00" /></Svg>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: '#ffe08a', fontSize: 14.5, fontWeight: '800' }}>{title}</Text>
            <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, marginTop: 3 }}>{sub}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7 }}><View style={{ paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 8, backgroundColor: 'rgba(255,224,138,.18)', borderWidth: 1, borderColor: 'rgba(255,224,138,.5)' }}><Text style={{ color: '#ffe08a', fontSize: 9.5, fontWeight: '900', letterSpacing: 0.8 }}>{tag}</Text></View>{badge ? <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: '#ffe08a' }}><Text style={{ color: '#4a2f00', fontSize: 9.5, fontWeight: '900', letterSpacing: 0.5 }}>{badge}</Text></View> : null}</View>
          </View>
          <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M9 5l7 7-7 7" stroke="#ffe08a" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

// 550 MB stays MB, 1600 MB reads 1.6 GB.
const sz = (mb: number) => (mb >= 1000 ? (Math.round(mb / 100) / 10) + ' GB' : mb + ' MB');

import { useOnlineAi } from '../lib/onlineAi';
import { useWiki } from '../lib/wiki';
import { useSession } from '../lib/auth';
import { Toggle } from './Toggle';

const DIM = 'rgba(255,255,255,.7)';
const Spark = ({ s = 24, c = '#06281c' }: { s?: number; c?: string }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24"><Path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" /><Path d="M18.5 16l.8 2.1 2.2.8-2.2.8-.8 2.1-.8-2.1-2.2-.8 2.2-.8z" stroke={c} strokeWidth={1.4} fill="none" strokeLinejoin="round" /></Svg>
);
const Point = ({ t }: { t: string }) => (
  <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 8 }}>
    <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(52,211,153,.22)', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}><Svg width={12} height={12} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7" stroke="#8fe9c2" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
    <Text style={{ flex: 1, color: 'rgba(255,255,255,.86)', fontSize: 13, lineHeight: 19 }}>{t}</Text>
  </View>
);

// Smart chat: a small AI model on the phone for questions the Assistant has no written answer for.
export function SmartChatSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const sc = useSmartChat(); const [err, setErr] = React.useState('');
  const [on, setOn] = useOnlineAi(); const [wk, setWk] = useWiki(); const [sess] = useSession();
  const start = async (which?: 'p' | 'g' | 'q') => { setErr(''); const ok = await sc.get(which); if (!ok) setErr('The download did not finish. Check your internet and storage, then try again.'); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(5,8,28,.74)', justifyContent: 'flex-end' }}>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ maxHeight: '86%', borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden', borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,.22)', backgroundColor: '#151a4a' }}>
          <LinearGradient colors={['#1d1856', '#151a4a', '#0e2650']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <LinearGradient colors={['rgba(94,231,223,.22)', 'rgba(94,231,223,0)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 140 }} />
          <View style={{ alignItems: 'center', paddingTop: 10 }}><View style={{ width: 42, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.28)' }} /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14 }}>
            <LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Spark /></LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 19, fontWeight: '800' }}>AI answers</Text>
              <Text style={{ color: DIM, fontSize: 12, marginTop: 2 }}>Beta · for questions with no written answer</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>Close</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 34, paddingTop: 4 }} showsVerticalScrollIndicator={false}>
            <View style={{ padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: wk ? 'rgba(94,231,223,.55)' : 'rgba(255,255,255,.16)', marginBottom: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Wikipedia</Text>
                    <View style={{ paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 8, backgroundColor: 'rgba(124,156,255,.2)', borderWidth: 1, borderColor: 'rgba(124,156,255,.55)' }}><Text style={{ color: '#b9c9ff', fontSize: 9.5, fontWeight: '900', letterSpacing: 0.8 }}>NEEDS INTERNET</Text></View>
                  </View>
                  <Text style={{ color: DIM, fontSize: 12, marginTop: 3 }}>Tried first for general questions</Text>
                </View>
                <Toggle on={wk} onPress={() => setWk(!wk)} colors="#34d399" label="Wikipedia" />
              </View>
              <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18, marginTop: 10 }}>For questions like "What is photosynthesis?". Only the words of your question are sent to Wikipedia, never your data in My Life 1.0. If Wikipedia has no answer, the AI you turned on below answers. For names, dates and numbers it tells you so instead of guessing.</Text>
              <View style={{ flexDirection: 'row', gap: 9, marginTop: 11, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: sc.tier === 'g' || sc.tier === 'q' ? 'rgba(52,211,153,.14)' : 'rgba(255,210,122,.12)', borderWidth: 1, borderColor: sc.tier === 'g' || sc.tier === 'q' ? 'rgba(52,211,153,.4)' : 'rgba(255,210,122,.38)' }}>
                <Text style={{ flex: 1, color: sc.tier === 'g' || sc.tier === 'q' ? '#8fe9c2' : '#ffe2ad', fontSize: 12.5, lineHeight: 18, fontWeight: '600' }}>{sc.tier === 'g' || sc.tier === 'q' ? 'Smart chat Max is ready, so it reads the page and answers your question directly.' : sc.gemmaOk ? 'Needs Smart chat Max (Gemma 4 or Qwen 3.5) to read the page and answer your question directly. Without it, you see sentences taken from the page.' : 'You see sentences taken from the page. Reading the page and answering directly needs Smart chat Max, which only runs on phones with about 12 GB of memory or more.'}</Text>
              </View>
            </View>
            <View style={{ padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: on ? 'rgba(94,231,223,.55)' : 'rgba(255,255,255,.16)', marginBottom: 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Online AI</Text>
                    <View style={{ paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 8, backgroundColor: 'rgba(124,156,255,.2)', borderWidth: 1, borderColor: 'rgba(124,156,255,.55)' }}><Text style={{ color: '#b9c9ff', fontSize: 9.5, fontWeight: '900', letterSpacing: 0.8 }}>NEEDS INTERNET</Text></View>
                  </View>
                  <Text style={{ color: DIM, fontSize: 12, marginTop: 3 }}>Smarter answers, through our server</Text>
                </View>
                <Toggle on={on} onPress={() => setOn(!on)} colors="#34d399" label="Smart chat" />
              </View>
              <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18, marginTop: 10 }}>When this is on, questions the Assistant cannot answer itself are sent over the internet to an AI service (through our server). When it is off, or the daily limit is used up, the AI on your phone answers instead.</Text>
              <View style={{ marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,190,90,.12)', borderWidth: 1, borderColor: 'rgba(255,190,90,.4)' }}>
                <Text style={{ color: '#ffd9a0', fontSize: 12.5, lineHeight: 18 }}>Please remember: what you ask leaves your phone, so do not type private details such as passwords, ID numbers or bank details. Your own data in My Life 1.0 is never sent. The answer can be wrong or out of date, so check important facts with an official source. There is a daily limit, and you must be signed in.</Text>
              </View>
              {on && !sess ? <Text style={{ color: '#ffb3a0', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>You are not signed in, so Online AI cannot be used yet.</Text> : null}
            </View>
            <View style={{ padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(52,211,153,.5)' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" stroke="#06281c" strokeWidth={2} fill="none" /><Path d="M11 18h2" stroke="#06281c" strokeWidth={2} strokeLinecap="round" /></Svg>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Offline AI on your phone</Text>
                <View style={{ alignSelf: 'flex-start', marginTop: 5, paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 8, backgroundColor: 'rgba(52,211,153,.18)', borderWidth: 1, borderColor: 'rgba(52,211,153,.55)' }}><Text style={{ color: '#8fe9c2', fontSize: 9.5, fontWeight: '900', letterSpacing: 0.8 }}>NO INTERNET NEEDED</Text></View>
              </View>
            </View>
            <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18, marginTop: 12, marginBottom: 12 }}>Download once, then it works without internet. What you ask never leaves your phone.</Text>
            {!sc.ok ? (
              <Text style={{ color: '#ffd9a0', fontSize: 13, lineHeight: 19 }}>Offline AI needs a newer version of the app and a phone with enough memory, so it is not available here.</Text>
            ) : (
              <>
                <Point t="A small model, so it can be wrong. For religion, health, law and money it will tell you to ask a qualified person instead." />
                <Point t="It has no internet, so it does not know today's news or who holds a post now. For those it will say so." />
                <Point t={'One-time download of about ' + sz(SMART_MB) + '. Use Wi-Fi.'} />
                <Point t={'Smart chat+ (about ' + sz(PLUS_MB) + ', better sentences and Bahasa Malaysia) only appears on phones with about 6 GB of memory or more. Other phones use the ' + sz(SMART_MB) + ' Smart chat.'} />
                {sc.plusOk && <Point t="Your phone is strong enough for Smart chat+. It is slower and uses more memory." />}
                <Point t={'Smart chat Max (Gemma 4 E4B, about ' + sz(GEMMA_MB) + ', or Qwen 3.5 4B, about ' + sz(QWEN_MB) + ') is the smartest on-device choice. It only appears on phones with about 12 GB of memory or more, needs free space, and is slower. Use Wi-Fi. If the download stops, it can be resumed.'} />
                <View style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,190,90,.12)', borderWidth: 1, borderColor: 'rgba(255,190,90,.4)', marginBottom: 8 }}>
                  <Text style={{ flex: 1, color: '#ffd9a0', fontSize: 12.5, lineHeight: 18 }}>Please note: the AI on your phone is small. Sometimes it cannot answer correctly, and it may be wrong or give an answer that sounds sure but is not true. Check important facts, such as people, dates, numbers and news, with an official source.</Text>
                </View>
                <View style={{ marginTop: 10 }}>
                  {sc.ready ? (
                    <>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 18, backgroundColor: 'rgba(52,211,153,.14)', borderWidth: 1, borderColor: 'rgba(52,211,153,.45)' }}>
                        <Text style={{ flex: 1, color: '#8fe9c2', fontSize: 14, fontWeight: '800' }}>{sc.tier === 'g' ? 'Smart chat Max (Gemma 4) is ready' : sc.tier === 'q' ? 'Smart chat Max (Qwen 3.5) is ready' : sc.tier === 'p' ? 'Smart chat+ is ready' : 'Smart chat is ready'}</Text>
                      </View>
                      {sc.plusOk && sc.tier === 's' && !sc.gemmaOk && (
                        <Pressable onPress={() => start('p')} style={{ marginTop: 12, minHeight: 54, paddingVertical: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(94,231,223,.6)', backgroundColor: 'rgba(94,231,223,.1)' }}><Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800' }}>{'Upgrade to Smart chat+'}</Text><Text style={{ color: 'rgba(143,233,226,.78)', fontSize: 12, fontWeight: '700', marginTop: 2 }}>{'Qwen 2.5 · 1.5B · ' + sz(PLUS_MB)}</Text></Pressable>
                      )}
                      {sc.gemmaOk && sc.tier !== 'g' && <ProButton onPress={() => start('g')} title="Switch to Max" tag="MIN. 12 GB RAM" sub={'Gemma 4 · E4B · ' + sz(GEMMA_MB)} top={12} />}
                      {sc.gemmaOk && sc.tier !== 'q' && <ProButton onPress={() => start('q')} title="Switch to Max" badge="RECOMMENDED" tag="MIN. 12 GB RAM" sub={'Qwen 3.5 · 4B · ' + sz(QWEN_MB)} top={10} />}
                      <Pressable onPress={sc.del} style={{ marginTop: 14, alignSelf: 'center', padding: 8 }}><Text style={{ color: '#ff8fab', fontSize: 13, fontWeight: '700' }}>Remove download</Text></Pressable>
                    </>
                  ) : sc.busy ? (
                    <View style={{ padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
                      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>{'Downloading... ' + sc.pct + '%' + (sc.totalMB > 0 ? '  (' + sz(sc.doneMB) + ' of ' + sz(sc.totalMB) + ')' : '')}</Text>
                      <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.14)', overflow: 'hidden', marginTop: 10 }}><View style={{ height: 8, borderRadius: 4, width: sc.pct + '%', backgroundColor: '#5ee7df' }} /></View>
                      {sc.speed > 0 && <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12, marginTop: 8 }}>{sc.speed.toFixed(1) + ' MB/s' + (sc.eta > 0 ? '  ·  about ' + (sc.eta >= 60 ? Math.ceil(sc.eta / 60) + ' min' : sc.eta + ' sec') + ' left' : '')}</Text>}
                      <Pressable onPress={sc.cancel} style={{ marginTop: 12, alignSelf: 'flex-start' }}><Text style={{ color: DIM, fontSize: 13, fontWeight: '700' }}>Cancel</Text></Pressable>
                    </View>
                  ) : (
                    <>
                    <Pressable onPress={() => start()}><LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ minHeight: 56, paddingVertical: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#04201f', fontSize: 15, fontWeight: '800' }}>{'Download Smart chat'}</Text><Text style={{ color: 'rgba(4,32,31,.78)', fontSize: 12, fontWeight: '700', marginTop: 2 }}>{'Qwen 2.5 · 0.5B · ' + sz(SMART_MB)}</Text></LinearGradient></Pressable>
                    {sc.plusOk && <Pressable onPress={() => start('p')} style={{ marginTop: 10, minHeight: 54, paddingVertical: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(94,231,223,.6)', backgroundColor: 'rgba(94,231,223,.1)' }}><Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800' }}>{'Download Smart chat+'}</Text><Text style={{ color: 'rgba(143,233,226,.78)', fontSize: 12, fontWeight: '700', marginTop: 2 }}>{'Qwen 2.5 · 1.5B · ' + sz(PLUS_MB)}</Text></Pressable>}
                    {sc.gemmaOk && <ProButton onPress={() => start('g')} title={sc.resumeMB > 0 ? 'Resume Max' : 'Download Max'} tag="MIN. 12 GB RAM" sub={'Gemma 4 · E4B · ' + (sc.resumeMB > 0 ? sz(sc.resumeMB) + ' of ' : '') + sz(GEMMA_MB)} top={10} />}
                    {sc.gemmaOk && <ProButton onPress={() => start('q')} title="Download Max" badge="RECOMMENDED" tag="MIN. 12 GB RAM" sub={'Qwen 3.5 · 4B · ' + sz(QWEN_MB)} top={10} />}
                    </>
                  )}
                  {!!err && <Text style={{ color: '#ffb3a0', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>{err}</Text>}
                </View>
              </>
            )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
