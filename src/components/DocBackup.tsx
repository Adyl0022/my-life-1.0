import React, { useState } from 'react';
import { View, ActivityIndicator, Platform } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import { shareBackup, addFromBackup, mergeTax, mergeFiles } from '../lib/docBackup';
import { useStored } from '../lib/store';
import { TAX_KEY } from '../lib/tax/profile';
import { TAX_EMPTY, type TaxStore } from '../lib/tax/types';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { pickAnyFiles, readB64 } from '../lib/pdfTools';
import type { DocStore } from '../lib/documents';
import type { CatStore } from '../lib/docCats';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.66)';
const B = ({ t, f, d }: { t: string; f: () => void; d?: boolean }) => (
  <Pressable onPress={f} disabled={d} accessibilityLabel={t} style={{ flex: 1, opacity: d ? 0.5 : 1 }}>
    <View style={{ height: 46, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{t}</Text></View>
  </Pressable>
);

/** Back up my papers to a ZIP file you keep, and add papers back from one. */
export function DocBackup({ st, setSt, cs, box }: { st: DocStore; setSt: (x: DocStore) => void; cs: CatStore; box: any }) {
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [bad, setBad] = useState(false); const web = Platform.OS === 'web';
  const docs = (st && st.docs) || [];
  const [tax, setTax] = useStored<TaxStore>(TAX_KEY, TAX_EMPTY); const [lib, setLib] = useStored<FileStore>('ml_files', EMPTY_FILES);
  const back = async () => {
    if (busy) return; setBusy('Making the file…'); setMsg(''); setBad(false);
    try { const r = await shareBackup(docs, cs, { tax: { ...TAX_EMPTY, ...(tax || {}) }, files: { ...EMPTY_FILES, ...(lib || {}) } }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); setMsg(r.count + (r.count === 1 ? ' paper' : ' papers') + ' and ' + r.photos + (r.photos === 1 ? ' picture' : ' pictures') + ' are in the file.' + (r.skipped ? ' ' + r.skipped + ' pictures did not fit or could not be read, so they are left out.' : '')); }
    catch (e: any) { setBad(true); setMsg(e && e.message === 'share' ? 'Sharing is not available on this phone.' : 'Could not make the backup file. Please try again.'); }
    setBusy('');
  };
  const add = async () => {
    if (busy) return; setMsg(''); setBad(false);
    try {
      const got = await pickAnyFiles(); const f = got.find((x) => /\.zip$/i.test(x.name)); if (!f) { if (got.length) { setBad(true); setMsg('Choose a backup file that ends in .zip.'); } return; }
      setBusy('Adding the papers…'); const r = await addFromBackup(await readB64(f.uri), st);
      if (r.added) setSt({ ...st, docs: [...docs, ...r.docs], next: r.next });
      // Tax answers for countries not set up here yet, and the folders in Files, come back too. What is already here stays as it is.
      const t2 = mergeTax({ ...TAX_EMPTY, ...(tax || {}) }, r.tax); if (r.tax && t2.profiles.length !== ((tax && tax.profiles) || []).length) setTax(t2);
      if (r.placed.length || r.folders.length) setLib(mergeFiles({ ...EMPTY_FILES, ...(lib || {}) }, r.folders, r.placed));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      setMsg(r.added + (r.added === 1 ? ' paper was added.' : ' papers were added.') + (r.skipped ? ' ' + r.skipped + ' were already here, so they were not doubled.' : ''));
    } catch (e: any) { setBad(true); setMsg(e && e.message === 'bad' ? 'This is not a backup made by My Life 1.0.' : 'Could not add the papers. Please try again.'); }
    setBusy('');
  };
  return (
    <View style={box}>
      <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Back up my papers</Text>
      <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Makes one ZIP file of your papers, their pictures, the folders they sit in under Files and your Tax Centre answers. Save it where you like from the share menu, such as your own Google Drive, Dropbox or OneDrive.</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <B t="Back up now" f={back} d={web || !docs.length || !!busy} />
        <B t="Add from a backup" f={add} d={web || !!busy} />
      </View>
      {busy ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}><ActivityIndicator color="#b794ff" /><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{busy}</Text></View> : null}
      {msg ? <Text style={{ color: bad ? '#ffd593' : '#5ee7b5', fontSize: 12.5, fontWeight: '700', marginTop: 10, lineHeight: 18 }}>{msg}</Text> : null}
      <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Anyone who gets the file can read your papers, so keep it somewhere safe. The file is not locked. Pictures are never uploaded by this app. They go only where you send the file. Adding papers back does not remove or change what you have now.</Text>
    </View>
  );
}
