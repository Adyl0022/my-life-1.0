// Draws the crop screen for "My own photo" (see lib/ownPhoto.ts). Mounted once at the top of the app.
import React, { useEffect, useRef, useState } from 'react';
import { CropScreen, type CropPic } from './CropScreen';
import { setOwnPhotoHost } from '../lib/ownPhoto';
import type { Rect } from '../lib/cropFree';

export function OwnPhotoHost() {
  const [pic, setPic] = useState<CropPic | null>(null); const done = useRef<((r: Rect | null) => void) | null>(null);
  useEffect(() => { setOwnPhotoHost((p) => new Promise<Rect | null>((res) => { if (done.current) done.current(null); done.current = res; setPic(p); })); return () => setOwnPhotoHost(null); }, []);
  const end = (r: Rect | null) => { const f = done.current; done.current = null; setPic(null); if (f) f(r); };
  return pic ? <CropScreen pic={pic} onCancel={() => end(null)} onDone={(r) => end(r)} /> : null;
}
