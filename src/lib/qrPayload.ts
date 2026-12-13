// What goes inside a QR code for each kind: a link, a Wi-Fi login, a contact card or plain text.
export type QrKind = 'link' | 'wifi' | 'contact' | 'text';
export type QrForm = { link: string; ssid: string; pass: string; sec: 'WPA' | 'WEP' | 'nopass'; hidden: boolean; name: string; org: string; phone: string; email: string; web: string; text: string };
export const EMPTY_QR: QrForm = { link: '', ssid: '', pass: '', sec: 'WPA', hidden: false, name: '', org: '', phone: '', email: '', web: '', text: '' };
export const QR_KINDS: { k: QrKind; n: string }[] = [{ k: 'link', n: 'Link' }, { k: 'wifi', n: 'Wi-Fi' }, { k: 'contact', n: 'Contact' }, { k: 'text', n: 'Text' }];
/** A web address with no scheme gets https://. Other schemes (mailto:, tel:, whatsapp:) are left alone. */
export function cleanLink(s: string): string { const t = s.trim(); if (!t) return ''; if (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[^/\s]+\.[^/\s]+:\d+/.test(t)) return t; return 'https://' + t.replace(/^\/+/, ''); }
const wifiEsc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
const vEsc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
export function qrText(kind: QrKind, f: QrForm): string {
  if (kind === 'link') return cleanLink(f.link);
  if (kind === 'text') return f.text.trim();
  if (kind === 'wifi') { if (!f.ssid.trim()) return ''; return 'WIFI:T:' + f.sec + ';S:' + wifiEsc(f.ssid) + ';' + (f.sec === 'nopass' ? '' : 'P:' + wifiEsc(f.pass) + ';') + (f.hidden ? 'H:true;' : '') + ';'; }
  if (!f.name.trim() && !f.phone.trim() && !f.email.trim()) return '';
  const n = f.name.trim(); const parts = n.split(/\s+/); const last = parts.length > 1 ? parts.pop() as string : ''; const first = parts.join(' ');
  return ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + vEsc(last) + ';' + vEsc(first) + ';;;', 'FN:' + vEsc(n), f.org.trim() ? 'ORG:' + vEsc(f.org.trim()) : '', f.phone.trim() ? 'TEL:' + f.phone.trim().replace(/[^\d+*#]/g, '') : '', f.email.trim() ? 'EMAIL:' + vEsc(f.email.trim()) : '', f.web.trim() ? 'URL:' + cleanLink(f.web) : '', 'END:VCARD'].filter(Boolean).join('\n');
}
