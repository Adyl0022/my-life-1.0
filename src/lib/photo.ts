import { Platform } from 'react-native';
import { showAlert } from './dialog';
// Picks or takes a photo and keeps a copy in the app's own storage. Camera permission is asked only when the camera is used.
// With square: true the phone's own crop screen opens so you pick the square part (for a logo or icon), and the result is made small (192 px) so it stays light.
export async function takePhoto(camera: boolean, o: { square?: boolean; crop?: boolean } = {}): Promise<string | null> {
  const IP = await import('expo-image-picker');
  if (camera) { const p = await IP.requestCameraPermissionsAsync(); if (!p.granted) throw new Error('camera'); }
  const ed = o.square ? { allowsEditing: true, aspect: [1, 1] as [number, number] } : o.crop ? { allowsEditing: true } : {};
  const r = camera ? await IP.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7, ...ed }) : await IP.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: Platform.OS === 'web', ...ed });
  if (r.canceled || !r.assets || !r.assets[0]) return null;
  const a: any = r.assets[0];
  if (Platform.OS === 'web') return a.base64 ? 'data:' + (a.mimeType || 'image/jpeg') + ';base64,' + a.base64 : a.uri;
  if (o.square) {
    // A logo is tiny, so it is kept inside your saved data itself. That way it can never go missing like a file can
    // (the phone cleaning its cache, or a reinstall), and it comes back with your backup.
    const small = await toIcon(a.uri);
    try {
      const FS = await import('expo-file-system/legacy');
      const b64 = await FS.readAsStringAsync(small, { encoding: FS.EncodingType.Base64 });
      if (b64 && b64.length < 90000) return 'data:image/jpeg;base64,' + b64;
    } catch (e) {}
    return keepCopy(small);
  }
  return keepCopy(a.uri);
}
// Makes a picture a small square icon. If that is not possible the picture is used as it is.
async function toIcon(uri: string): Promise<string> {
  try {
    const M = await import('expo-image-manipulator');
    const ref = await M.ImageManipulator.manipulate(uri).resize({ width: 192 }).renderAsync();
    const out = await ref.saveAsync({ format: M.SaveFormat.JPEG, compress: 0.85 });
    return out.uri;
  } catch (e) { return uri; }
}
// Keeps a copy of a picture in the app's own storage, so it is still there after the camera clears its cache.
export async function keepCopy(uri: string): Promise<string> {
  const FS = await import('expo-file-system/legacy');
  const dir = (FS.documentDirectory || '') + 'docs/';
  const to = dir + Date.now() + '.' + ((uri.split('.').pop() || 'jpg').split('?')[0]);
  // The copy is checked after it is made. If it cannot be kept, you are told, so a picture never quietly sits in a temporary place where the phone can clear it.
  for (let i = 0; i < 2; i++) {
    try {
      await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
      await FS.copyAsync({ from: uri, to });
      const info: any = await FS.getInfoAsync(to);
      if (info && info.exists && (info.size == null || info.size > 0)) return to;
    } catch (e) {}
  }
  throw new Error('keep');
}
/** Scans a paper like a scanner app: the phone finds the edges, straightens and crops the page and clears up the colours.
 *  This is Google's document scanner and it works on the phone, nothing is uploaded. If it is not available (the web, or a phone without Google Play services), the normal camera opens instead. */
export async function scanDocument(gallery = false): Promise<string | null> {
  if (gallery || Platform.OS !== 'android') return autoScan(gallery);
  // On Android the person chooses: the automatic scanner, or their own photo that they cut by hand.
  return new Promise((resolve, reject) => {
    showAlert('Take a picture of the paper', 'The auto scanner finds the edges and cleans the page for you. Or use your own camera and cut the photo by hand.', [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      { text: 'My own camera', tone: 'teal', onPress: () => { import('./ownPhoto').then((m) => m.ownPhoto(true)).then(resolve, reject); } },
      { text: 'Auto scanner', tone: 'violet', onPress: () => { autoScan(false).then(resolve, reject); } },
    ], { stack: true });
  });
}
/** The automatic scanner on its own, without asking. */
export async function autoScan(gallery = false): Promise<string | null> {
  // On the iPhone the scanner is Apple's own, and it has no gallery button, so a photo from the gallery is cut by hand as before.
  if (Platform.OS === 'ios' && gallery) return takePhoto(false, { crop: true });
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return takePhoto(true, { crop: true });
  let DS: any = null;
  try { DS = require('react-native-document-scanner-plugin').default; } catch (e) { DS = null; }
  if (!DS) return takePhoto(true, { crop: true });
  const IP = await import('expo-image-picker');
  const p = await IP.requestCameraPermissionsAsync(); if (!p.granted) throw new Error('camera');
  let r: any;
  try { r = await DS.scanDocument({ maxNumDocuments: 1, croppedImageQuality: 90, galleryImport: gallery }); } catch (e) { return gallery ? takePhoto(false, { crop: true }) : takePhoto(true, { crop: true }); }
  if (!r || r.status === 'cancel' || !r.scannedImages || !r.scannedImages.length) return null;
  return keepCopy(String(r.scannedImages[0]));
}

/** One picture of a paper from the gallery. On Android the Google scanner opens with its gallery button, so the photo can be cropped, straightened and given a filter first.
 *  "Add as they are" keeps the photo exactly as taken. On the web it is the normal photo picker. */
export function docFromGallery(): Promise<string | null> {
  if (Platform.OS !== 'android') return takePhoto(false);
  return new Promise((resolve, reject) => {
    showAlert('Photo from your gallery', 'Auto scanner: tap its gallery button to choose your photo, then crop it and pick a filter. Or choose your photo here and cut it by hand.', [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      { text: 'Crop it myself', tone: 'teal', onPress: () => { import('./ownPhoto').then((m) => m.ownPhoto(false)).then(resolve, reject); } },
      { text: 'Auto scanner', tone: 'violet', onPress: () => { autoScan(true).then(resolve, reject); } },
    ], { stack: true });
  });
}
/** Scans several pages in one go (up to 30). The phone's scanner shows the filters (auto clean, colour, grey, black and white) before the pages are kept.
 *  Without the scanner (the web or a phone without Google Play services) the camera or the gallery gives one picture at a time. */
export async function scanPages(max = 30): Promise<string[]> {
  if (Platform.OS === 'android' || Platform.OS === 'ios') {
    let DS: any = null;
    try { DS = require('react-native-document-scanner-plugin').default; } catch (e) { DS = null; }
    if (DS) {
      const IP = await import('expo-image-picker');
      const p = await IP.requestCameraPermissionsAsync(); if (!p.granted) throw new Error('camera');
      try {
        const r: any = await DS.scanDocument({ maxNumDocuments: max, croppedImageQuality: 100, galleryImport: true });
        if (!r || r.status === 'cancel' || !r.scannedImages) return [];
        return (r.scannedImages as string[]).map(String).slice(0, max); // the iPhone scanner has no page limit of its own
      } catch (e) { /* fall through to the camera */ }
    }
  }
  const one = await takePhoto(Platform.OS !== 'web');
  return one ? [one] : [];
}
/** Pictures chosen from the gallery, several at once. */
export async function pickPages(): Promise<string[]> {
  const IP = await import('expo-image-picker');
  const r: any = await IP.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 30, quality: 1, base64: Platform.OS === 'web' });
  if (r.canceled || !r.assets) return [];
  return r.assets.map((a: any) => (Platform.OS === 'web' ? (a.base64 ? 'data:' + (a.mimeType || 'image/jpeg') + ';base64,' + a.base64 : a.uri) : a.uri));
}
/** The size of a picture in pixels, or null when it cannot be read. */
export async function picSize(uri: string): Promise<{ w: number; h: number } | null> {
  try { const RN = await import('react-native'); return await new Promise((res) => RN.Image.getSize(uri, (w, h) => res({ w, h }), () => res(null))); } catch (e) { return null; }
}
export type ScanQ = 'std' | 'hd' | 'max';
export const SCAN_Q: { k: ScanQ; n: string; px: number; note: string }[] = [
  { k: 'std', n: 'Standard', px: 1600, note: 'Small file' },
  { k: 'hd', n: 'High 2K', px: 2048, note: 'Sharp text' },
  { k: 'max', n: 'Maximum', px: 3000, note: 'Largest file' },
];
/** Makes a page sharp but light: the long side is brought to the chosen size (never enlarged) and the copy is kept in the app's own storage. */
export async function keepScan(uri: string, q: ScanQ, turn = 0): Promise<string> {
  if (Platform.OS === 'web') return uri;
  try {
    const px = (SCAN_Q.find((x) => x.k === q) || SCAN_Q[1]).px;
    const RN = await import('react-native');
    const size: { w: number; h: number } = await new Promise((res, rej) => RN.Image.getSize(uri, (w, h) => res({ w, h }), rej));
    const M = await import('expo-image-manipulator');
    let ctx = M.ImageManipulator.manipulate(uri);
    if (turn) ctx = ctx.rotate(turn);
    const long = Math.max(size.w, size.h);
    if (long > px) ctx = size.h >= size.w ? ctx.resize({ height: px }) : ctx.resize({ width: px });
    const ref = await ctx.renderAsync();
    const out = await ref.saveAsync({ format: M.SaveFormat.JPEG, compress: 0.88 });
    const FS = await import('expo-file-system/legacy');
    const dir = (FS.documentDirectory || '') + 'scans/';
    await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
    const to = dir + Date.now() + '-' + Math.floor(Math.random() * 1e4) + '.jpg';
    await FS.copyAsync({ from: out.uri, to }); return to;
  } catch (e) { return uri; }
}
export async function dropScanFiles(uris: string[]) {
  if (Platform.OS === 'web') return;
  try { const FS = await import('expo-file-system/legacy'); for (const u of uris) if (u.indexOf('/scans/') >= 0) await FS.deleteAsync(u, { idempotent: true }).catch(() => {}); } catch (e) { /* nothing to remove */ }
}
