// A picture of one page of the PDF, drawn on the phone, to show behind the "drag it" boxes.
import { useEffect, useRef, useState } from 'react';
import { pdfPageCount, pdfRenderPage } from '../../modules/pdf-render';
import { picturesOnPhoneOk } from './pdfPictures';

/** Returns a file uri of the page picture (page counted from 1), or null while it is not ready or this build cannot draw pages. */
export function usePageBg(uri: string | undefined, page: number, on: boolean): string | null {
  const [bg, setBg] = useState<string | null>(null); const last = useRef('');
  useEffect(() => {
    let dead = false; setBg(null);
    if (!on || !uri || !picturesOnPhoneOk()) return;
    const t = setTimeout(async () => {
      try {
        const FS: any = await import('expo-file-system/legacy');
        const path = decodeURIComponent(uri.replace(/^file:\/\//, ''));
        const total = await pdfPageCount(path); const p = Math.min(Math.max(1, Math.floor(page) || 1), total) - 1;
        const out = (FS.cacheDirectory || '') + 'pgbg-' + Date.now() + '.jpg';
        await pdfRenderPage(path, p, 720, false, decodeURIComponent(out.replace(/^file:\/\//, '')));
        if (last.current) { try { await FS.deleteAsync(last.current, { idempotent: true }); } catch (e) { /* ignore */ } }
        last.current = out; if (!dead) setBg(out);
      } catch (e) { /* no picture: the white page stays */ }
    }, 350);
    return () => { dead = true; clearTimeout(t); };
  }, [uri, page, on]);
  return bg;
}
