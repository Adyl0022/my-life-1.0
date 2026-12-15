import { usePathname } from 'expo-router';

// iPhone web version only: these screens use the same raised look as Your Memories.
const RAISED_ON = ['/accounts', '/finance', '/forecast', '/planner', '/habit', '/subscriptions', '/loans', '/savings', '/monthly', '/rewind', '/timemachine', '/stats', '/insights', '/settings', '/islamic', '/prayer', '/quran-audio', '/hafazan', '/surah', '/tahlil', '/mathurat', '/tasbih'];
export const RAISED_STYLE = { backgroundColor: 'rgba(255,255,255,.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', borderTopColor: 'rgba(255,255,255,.36)' } as const;
export function useRaised(): boolean { const p = usePathname() || ''; return RAISED_ON.some((r) => p === r || p.indexOf(r + '/') === 0 || p.indexOf(r + '-') === 0); }
// Style to spread on hand-built boxes, tabs and chips so they get the same raised look. Empty when the screen is not on the list.
export function useRaisedStyle(): object { return useRaised() ? RAISED_STYLE : {}; }
