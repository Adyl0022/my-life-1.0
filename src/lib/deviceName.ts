import { Platform } from 'react-native';

// A short name for this device, such as "Honor Magic 6 Pro, Android 17" or "iPhone, Safari (web)". Model and system only: nothing that identifies the person.
export function deviceName(): string {
  try {
    if (Platform.OS === 'web') {
      const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
      const dev = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android phone' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows PC' : /Linux/.test(ua) ? 'Linux PC' : 'Computer';
      const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'browser';
      return dev + ', ' + br + ' (web)';
    }
    const c: any = (Platform as any).constants || {};
    if (Platform.OS === 'android') {
      const m = [c.Brand && c.Brand !== c.Model ? c.Brand : '', c.Model || ''].join(' ').trim();
      return (m || 'Android phone') + ', Android ' + String(Platform.Version);
    }
    return (c.interfaceIdiom === 'pad' ? 'iPad' : 'iPhone') + ', iOS ' + String(Platform.Version);
  } catch { return Platform.OS; }
}
