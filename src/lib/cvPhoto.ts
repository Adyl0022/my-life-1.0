import { Platform } from 'react-native';
import { squareCrop } from './cv';
// Picks a photo for the CV from the gallery. There is no crop screen: the photo is cut to a square by itself (a portrait keeps the upper part,
// where the face is), made small, and kept inside the CV itself so it cannot go missing like a file can. It never leaves the phone.
export async function pickCvPhoto(): Promise<string | null> {
  const IP = await import('expo-image-picker');
  const r = await IP.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1, base64: Platform.OS === 'web' });
  if (r.canceled || !r.assets || !r.assets[0]) return null; const a: any = r.assets[0];
  if (Platform.OS === 'web') return a.base64 ? 'data:' + (a.mimeType || 'image/jpeg') + ';base64,' + a.base64 : String(a.uri);
  const M = await import('expo-image-manipulator'); const w = Number(a.width) || 0, h = Number(a.height) || 0;
  const make = async (cut: boolean) => {
    let ctx = M.ImageManipulator.manipulate(a.uri);
    if (cut && w > 0 && h > 0) { const c = squareCrop(w, h); ctx = ctx.crop({ originX: c.originX, originY: c.originY, width: c.size, height: c.size }); }
    return (await (await ctx.resize({ width: 480 }).renderAsync()).saveAsync({ format: M.SaveFormat.JPEG, compress: 0.8, base64: true }));
  };
  let out: any; try { out = await make(true); } catch (e) { out = await make(false); } // if the phone refuses the cut, the page still shows the middle of the photo
  return out && out.base64 ? 'data:image/jpeg;base64,' + out.base64 : null;
}
