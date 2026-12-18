// Files: one big place for every file and picture in the app. It is its own screen now (it used to be a tab inside Documents).
// It only lists and arranges files. The papers and the other modules keep their own pictures where they are.
import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { RecordPage } from '../components/RecordHubUi';
import { DocFiles } from '../components/DocFiles';
import { FilesNav } from '../components/FilesNav';
import { useStored } from '../lib/store';
import { EMPTY_DOCS, type DocStore } from '../lib/documents';

export default function FilesScreen() {
  const router = useRouter(); const rp = useLocalSearchParams<{ jump?: string }>();
  const [st, setSt] = useStored<DocStore>('ml_documents', EMPTY_DOCS); const [otx] = useStored<Record<string, string>>('ml_doctext', {});
  const docs = (st && st.docs) || [];
  const [jump, setJump] = useState(rp.jump ? String(rp.jump) : ''); const [home, setHome] = useState(0); const [menu, setMenu] = useState(false); const [sec, setSec] = useState(''); const [deep, setDeep] = useState(false); const [rec, setRec] = useState(false);
  useEffect(() => { if (sec !== 'all') setRec(false); }, [sec]);
  return (
    <RecordPage title="Browse" sub="Every file and picture in My Life 1.0" noHead still footer={<FilesNav tab={rec && sec === 'all' ? 0 : 1} onTab={(t) => { if (t === 0) { setRec(true); setJump('recent'); } else { setRec(false); setHome((n) => n + 1); } }} onAdd={() => setMenu(true)} />}>
      <DocFiles home={home} jump={jump} onJumpDone={() => setJump('')} menu={menu} onMenuClose={() => setMenu(false)} onSection={setSec} onDeep={setDeep} onExit={() => router.back()} onSettings={() => router.push('/files-settings')} onAdd={() => setMenu(true)} docs={docs} setDocs={(d) => setSt({ ...st, docs: d })} otx={otx || {}} onOpenDoc={(id) => router.push({ pathname: '/documents', params: { openDoc: String(id) } })} />
    </RecordPage>
  );
}
