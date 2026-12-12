import { Platform } from 'react-native';

// Confirmation boxes (Leave, Delete...). They are drawn by the app itself (see DialogHost) so they match the dark look on the phone
// and also work on the web version, where the system Alert with buttons does nothing.
// tone only changes the colour of a main button (violet or teal). It is never red, so a choice cannot be mistaken for a delete.
export type DialogButton = { text?: string; style?: 'default' | 'cancel' | 'destructive'; tone?: 'violet' | 'teal'; onPress?: () => void };
export type DialogState = { title: string; message?: string; buttons: DialogButton[]; stack?: boolean; lock?: boolean; pill?: string; more?: string };
let listener: ((d: DialogState | null) => void) | null = null;
export const onDialog = (fn: ((d: DialogState | null) => void) | null) => { listener = fn; };

// opts.stack: put the buttons one under another, full width (the main one on top), for long button words.
export function showAlert(title: string, message?: string, buttons?: DialogButton[], opts?: { stack?: boolean; lock?: boolean; pill?: string; more?: string }) {
  const list = buttons && buttons.length ? buttons : [{ text: 'OK' }];
  if (listener) { listener({ title, message, buttons: list, stack: !!(opts && opts.stack), lock: !!(opts && opts.lock), pill: opts && opts.pill, more: opts && opts.more }); return; }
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
