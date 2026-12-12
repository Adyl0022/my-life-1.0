import { Platform } from 'react-native';
import { squareCrop } from './cv';
import { startRect, rectPx, type Rect } from './cropFree';
import { turnPic } from './cropTurn';
import type { CropPic } from '../components/CropScreen';
// Picks a photo for the CV from the gallery. The person then sees the crop screen (a square box with a round guide, turn and straighten) and taps Save photo.
// Only the cut part is kept, made small, inside the CV itself so it cannot go missing like a file can. It never leaves the phone.

/** Step 1: the gallery. Gives the picture to show on the crop screen, or (on the web, which has no crop screen) the finished photo as text. null = cancelled. */
export async function pickCvPhoto(): Promise<CropPic | string | null> {
  const IP = await import('expo-image-picker');
  const r = await IP.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1, base64: Platform.OS === 'web' });
  if (r.canceled || !r.assets || !r.assets[0]) return null; const a: any = r.assets[0];
  if (Platform.OS === 'web') return a.base64 ? 'data:' + (a.mimeType || 'image/jpeg') + ';base64,' + a.base64 : String(a.uri);
  const w = Number(a.width) || 0, h = Number(a.height) || 0;
  if (!w || !h) return finishCvPhoto({ uri: String(a.uri), w: 0, h: 0, r: { x: 0, y: 0, w: 1, h: 1 } }, null, 0);
  // The box starts as the biggest square that fits, a little higher up on a portrait (where the face is).
  const c = squareCrop(w, h); const s = c.size; const r0: Rect = { x: c.originX / w, y: c.originY / h, w: s / w, h: s / h };
  const k = 0.85; const sw = r0.w * k, sh = r0.h * k; const box: Rect = { x: r0.x + (r0.w - sw) / 2, y: r0.y + (r0.h - sh) / 2, w: sw, h: sh };
  return { uri: String(a.uri), w, h, r: box.w > 0 ? box : startRect(w, h, 1) };
}

/** Step 2: makes the kept photo from the crop screen's box and turn. Returns the photo as text kept inside the CV. */
export async function finishCvPhoto(pic: CropPic, r: Rect | null, turn: number): Promise<string | null> {
  const M = await import('expo-image-manipulator');
  const make = async (cut: boolean) => {
    let uri = pic.uri; let ctx: any;
    if (cut && r && pic.w > 0 && pic.h > 0) {
      const t = await turnPic(pic.uri, pic.w, pic.h, turn); const c = rectPx(r, t.w, t.h); const s = Math.max(1, Math.min(c.w, c.h, t.w - c.x, t.h - c.y));
      ctx = M.ImageManipulator.manipulate(t.uri).crop({ originX: c.x, originY: c.y, width: s, height: s });
    } else ctx = M.ImageManipulator.manipulate(uri);
    return (await (await ctx.resize({ width: 480 }).renderAsync()).saveAsync({ format: M.SaveFormat.JPEG, compress: 0.8, base64: true }));
  };
  let out: any; try { out = await make(true); } catch (e) { out = await make(false); } // if the phone refuses the cut, the page still shows the middle of the photo
  return out && out.base64 ? 'data:image/jpeg;base64,' + out.base64 : null;
}
