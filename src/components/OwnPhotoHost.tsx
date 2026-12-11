// Draws the crop screen for "My own photo" (see lib/ownPhoto.ts). Mounted once at the top of the app.
import React, { useEffect, useRef, useState } from 'react';
import { CropScreen, type CropPic } from './CropScreen';
import { setOwnPhotoHost, type Cut } from '../lib/ownPhoto';

export function OwnPhotoHost() {
  const [pic, setPic] = useState<CropPic | null>(null); const done = useRef<((r: Cut | null) => void) | null>(null);
  useEffect(() => { setOwnPhotoHost((p) => new Promise<Cut | null>((res) => { if (done.current) done.current(null); done.current = res; setPic(p); })); return () => setOwnPhotoHost(null); }, []);
  const end = (r: Cut | null) => { const f = done.current; done.current = null; setPic(null); if (f) f(r); };
  return pic ? <CropScreen pic={pic} onCancel={() => end(null)} onDone={(r, turn) => end({ r, turn })} /> : null;
}
