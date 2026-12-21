import { Platform } from 'react-native';

// Confirmation boxes (Leave, Delete...). They are drawn by the app itself (see DialogHost) so they match the dark look on the phone
// and also work on the web version, where the system Alert with buttons does nothing.
// tone only changes the colour of a main button (violet or teal). It is never red, so a choice cannot be mistaken for a delete.
export type DialogButton = { text?: string; style?: 'default' | 'cancel' | 'destructive'; tone?: 'violet' | 'teal'; onPress?: () => void };
export type DialogState = { title: string; message?: string; buttons: DialogButton[]; stack?: boolean };
const listeners = new Set<(d: DialogState | null) => void>();
/** The box is drawn by DialogHost. On iPhone there can be more than one host (one inside each open page); the one on top draws it. */
export const subDialog = (fn: (d: DialogState | null) => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const clearDialog = () => listeners.forEach((f) => f(null));

// opts.stack: put the buttons one under another, full width (the main one on top), for long button words.
export function showAlert(title: string, message?: string, buttons?: DialogButton[], opts?: { stack?: boolean }) {
  const list = buttons && buttons.length ? buttons : [{ text: 'OK' }];
  if (listeners.size) { const st = { title, message, buttons: list, stack: !!(opts && opts.stack) }; listeners.forEach((f) => f(st)); return; }
  // fallback if the host is not mounted yet
  if (Platform.OS === 'web') {
    const w: any = globalThis; const act = list.find((b) => b.style !== 'cancel'); const text = message ? title + '\n\n' + message : title;
    if (list.length > 1 && list.some((b) => b.style === 'cancel')) { if (w.confirm(text) && act && act.onPress) act.onPress(); } else { w.alert(text); if (act && act.onPress) act.onPress(); }
  }
}

/** Ask "are you sure?" before something is deleted or removed, so a wrong tap does not lose anything. */
export function confirmDelete(what: string, onYes: () => void, opts?: { title?: string; message?: string; yes?: string }) {
  showAlert(opts && opts.title ? opts.title : 'Delete ' + what + '?', opts && opts.message ? opts.message : 'This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: opts && opts.yes ? opts.yes : 'Delete', style: 'destructive', onPress: onYes },
  ]);
}
