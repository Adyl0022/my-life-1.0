// "My own photo": the camera or the gallery gives the original photo, the person cuts it by hand on the crop screen, and only the cut part is kept.
// The crop screen itself is drawn by OwnPhotoHost (mounted once at the top of the app). Without it, or on the web, the phone's own crop screen is used.
import { Platform } from 'react-native';
import { startRect, rectPx, type Rect } from './cropFree';
import type { CropPic } from '../components/CropScreen';
import { turnPic } from './cropTurn';

export type Cut = { r: Rect; turn: number };
type Show = (pic: CropPic) => Promise<Cut | null>;
let host: Show | null = null;
export const setOwnPhotoHost = (h: Show | null) => { host = h; };

/** Returns the kept, cut picture, or null when the person cancels. `aspect` is only the shape the crop box starts with (0 = nearly the whole photo). */
export async function ownPhoto(camera: boolean, aspect = 0): Promise<string | null> {
  const photo = await import('./photo');
  if (Platform.OS === 'web' || !host) return photo.takePhoto(camera, { crop: true });
  const IP = await import('expo-image-picker');
  if (camera) { const p = await IP.requestCameraPermissionsAsync(); if (!p.granted) throw new Error('camera'); }
  const r = camera ? await IP.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 }) : await IP.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
  if (r.canceled || !r.assets || !r.assets[0]) return null; const a: any = r.assets[0]; const w = Number(a.width) || 0, h = Number(a.height) || 0;
  if (!w || !h) return photo.keepCopy(String(a.uri));
  const cut = await host({ uri: String(a.uri), w, h, r: startRect(w, h, aspect) }); if (!cut) return null;
  const t = await turnPic(String(a.uri), w, h, cut.turn); const c = rectPx(cut.r, t.w, t.h); const M = await import('expo-image-manipulator');
  const ref = await M.ImageManipulator.manipulate(t.uri).crop({ originX: c.x, originY: c.y, width: c.w, height: c.h }).resize({ width: Math.min(2400, c.w) }).renderAsync();
  const out = await ref.saveAsync({ format: M.SaveFormat.JPEG, compress: 0.92 });
  return photo.keepCopy(out.uri);
}
