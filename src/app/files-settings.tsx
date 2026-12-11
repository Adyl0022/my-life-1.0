// Files settings: a small screen opened from the gear on the Files home. Only settings that really change something.
// The same two choices (days in Recently deleted, scan quality) are also in Documents > Settings and share the same storage.
import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { RecordPage } from '../components/RecordHubUi';
import { RoundBtn, LAB, dim, FileGlyph } from '../components/FilesUi';
import { EqPills } from '../components/TabSlide';
import { Pressable } from '../components/Press';
import { Text } from '../components/Txt';
import { W } from '../components/Ui';
import { useStored } from '../lib/store';
import { EMPTY_FILES, live, bytesText, setTrashDays, type FileStore } from '../lib/files';
import { Toggle } from '../components/Toggle';
import * as Haptics from '../lib/haptics';

const card = { borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.07)', paddingHorizontal: 16, paddingVertical: 14, marginTop: 14 } as const;
export default function FilesSettings() {
  const router = useRouter();
  const [fl] = useStored<FileStore>('ml_files', EMPTY_FILES);
  const [fset, setFset] = useStored<{ trash: number; hid?: boolean }>('ml_files_set', { trash: 30 });
  const trashN = fset && [7, 14, 30].includes(fset.trash) ? fset.trash : 30; setTrashDays(trashN);
  const files = live(fl && fl.files ? fl : EMPTY_FILES);
  const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  return (
    <RecordPage title="Settings" sub="Files" noHead still>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 }}>
        <RoundBtn k="back" label="Back" onPress={() => router.back()} />
        <Text style={{ flex: 1, color: W, fontSize: 24, fontWeight: '800' }}>Settings</Text>
      </View>

      <View style={card}>
        <Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Recently deleted</Text>
        <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>Deleted files wait here first, so a wrong tap can be undone. After this many days they are deleted permanently from this phone.</Text>
        <View style={{ marginTop: 12 }}><EqPills tabs={['7 days', '14 days', '30 days']} index={[7, 14, 30].indexOf(trashN)} onChange={(i) => setFset({ trash: [7, 14, 30][i], hid: !!(fset && fset.hid) })} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View>
      </View>

      <View style={card}>
        <Pressable onPress={() => { hap(); setFset({ trash: trashN, hid: !(fset && fset.hid) }); }} accessibilityLabel="Show hidden files" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Show hidden files</Text><Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>Files you hide stay out of the lists in Files. Turn this on to see them again. Open a file and choose Hide file or Unhide file.</Text></View>
          <Toggle on={!!(fset && fset.hid)} colors={['#7c9cff', '#b794ff']} />
        </Pressable>
      </View>

      <View style={{ ...card, paddingVertical: 4 }}>
        <Pressable onPress={() => { hap(); router.push({ pathname: '/files', params: { jump: 'dups' } }); }} accessibilityLabel="Find copies of the same file">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.1)' }}>
            <FileGlyph kind="copy" s={22} color="#8fe9e2" />
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '700' }}>Find copies of the same file</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>Compared on this phone. Nothing is uploaded.</Text></View>
            <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 18 }}>{'›'}</Text>
          </View>
        </Pressable>
        <Pressable onPress={() => { hap(); router.push({ pathname: '/files', params: { jump: 'big' } }); }} accessibilityLabel="Biggest files">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
            <FileGlyph kind="app" s={22} color="#8fe9e2" />
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '700' }}>Biggest files</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>{files.length + (files.length === 1 ? ' file' : ' files') + ' · ' + bytesText(files.reduce((a, r) => a + r.size, 0))}</Text></View>
            <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 18 }}>{'›'}</Text>
          </View>
        </Pressable>
      </View>

      <View style={card}>
        <Text style={{ ...LAB }}>THIS PHONE ONLY</Text>
        <Text style={{ color: W, fontSize: 13.5, lineHeight: 20, marginTop: 8 }}>Files are kept on this phone only. They are not synced or uploaded. A ZIP or a backup is made on your phone and is saved or shared only when you choose.</Text>
      </View>
    </RecordPage>
  );
}
