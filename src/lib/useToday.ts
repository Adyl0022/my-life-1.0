// Today's date as "YYYY-MM-DD", read again each minute and whenever the app comes back to the front.
// A screen that calls this draws again when the day changes, so a screen left open over midnight or into a new month
// shows the new day without being closed and opened again.
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const dayKey = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };

export function useToday(): string {
  const [today, setToday] = useState(dayKey);
  useEffect(() => {
    const check = () => setToday((k) => { const n = dayKey(); return k === n ? k : n; });
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') check(); });
    const id = setInterval(check, 60000);
    return () => { sub.remove(); clearInterval(id); };
  }, []);
  return today;
}
