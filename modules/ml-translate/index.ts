import { requireOptionalNativeModule } from 'expo-modules-core';

// On-phone translation (Google ML Kit on Android, Apple Translation on the iPhone). The native part is missing in older builds and on the web, so every call is safe to make.
const M: any = requireOptionalNativeModule('MlTranslate');
// On the iPhone the native part says whether this iPhone can translate (iOS 18 or later). Android has no such flag and is always available.
export const mlAvailable = !!M && (M.supported === undefined || !!M.supported);
export async function mlDownloaded(): Promise<string[]> { try { return M ? ((await M.downloaded()) as string[]) : []; } catch (e) { return []; } }
/** The languages this phone's translator has at all. null means every language in the list (Android, and older builds). */
export async function mlLanguages(): Promise<string[] | null> { try { return M && typeof M.languages === 'function' ? ((await M.languages()) as string[]) : null; } catch (e) { return null; } }
export async function mlDownload(lang: string): Promise<boolean> { try { return M ? !!(await M.download(lang)) : false; } catch (e) { return false; } }
export async function mlRemove(lang: string): Promise<boolean> { try { return M ? !!(await M.remove(lang)) : false; } catch (e) { return false; } }
export async function mlTranslate(text: string, from: string, to: string): Promise<string> { if (!M) throw new Error('no module'); return (await M.translate(text, from, to)) as string; }
