import { getItem, setItem } from './store';
import type { ObPick } from './onboarding';

// Short, plain explanations of each module. Used twice: in the Getting Started guide, and once the first time a module is opened.
export type ModKey = Exclude<ObPick, 'all'>;
export type ModIntro = { title: string; tag: string; path: string; first: string; points: [string, string][] };
export const MOD_INTRO: Record<ModKey, ModIntro> = {
  planner: { title: 'Daily Planner', tag: 'Plan your days without the stress.', path: '/planner', first: 'Add your first task', points: [
    ['Quick add', 'Type "Call the bank tomorrow 3pm !" and the date, time and priority are set for you.'],
    ['Right Now', 'Shows what to do next, so you never wonder where to start.'],
    ['Tasks, Calendar and Notes', 'Today, all your tasks and the whole month, with reminders when you want them.'],
  ] },
  finance: { title: 'My Finance', tag: 'Know where your money goes.', path: '/finance', first: 'Log your first spending', points: [
    ['Spending and income', 'Log what you spend and earn, and see what is left this month.'],
    ['Accounts and commitments', 'Balances for cash, banks and wallets, plus bills, loans and subscriptions. No bank login is ever asked.'],
    ['Monthly review', 'A simple report of your month, with goals for the next one.'],
  ] },
  habit: { title: 'Habit & Health', tag: 'Look after your body and mind.', path: '/habit', first: 'Log your sleep', points: [
    ['Daily log', 'Steps, sleep, mood and water, turned into one daily score.'],
    ['Your own habits', 'Make habits, pick the days, tick them off and log workouts.'],
    ['Health Insights', 'A score out of 100 for your week, with a step by step look at how it is worked out.'],
  ] },
  documents: { title: 'My Documents', tag: 'Keep your papers safe and organised.', path: '/documents', first: 'Add your first paper', points: [
    ['Papers and expiry', 'Passports, cards, warranties and more, with reminders before they expire.'],
    ['Scan and files', 'Scan a paper, read its text, and keep every file in one File Manager.'],
    ['PDF tools and lock', 'Merge, split and fill PDFs, and lock a private paper with your phone lock.'],
  ] },
  islamic: { title: 'Islamic Hub', tag: 'Daily spiritual tools in one place.', path: '/islamic', first: 'Open the Hub', points: [
    ['Prayer times', 'Prayer times with reminders for where you are.'],
    ['Quran and audio', 'Read the Quran and listen by juz or surah, with offline listening.'],
    ['Zikir and Hafazan', 'Tasbih, zikir, and a voice check for what you have memorised.'],
  ] },
};
export const ROUTE_MOD: Record<string, ModKey> = { '/planner': 'planner', '/finance': 'finance', '/habit': 'habit', '/documents': 'documents', '/islamic': 'islamic' };
/** What "Explore All Features" explains: the four main modules. */
export const MAIN_MODS: ModKey[] = ['planner', 'finance', 'habit', 'documents'];

export const SEEN_KEY = 'ml_modintro';   // on this phone only: { uid, seen: ['planner', ...] }
export type Seen = { uid: string; seen: string[] };
export async function markSeen(uid: string, keys: string[]) {
  const cur = await getItem<Seen | null>(SEEN_KEY, null);
  const have = cur && cur.uid === uid ? cur.seen : [];
  const seen = Array.from(new Set([...have, ...keys]));
  await setItem(SEEN_KEY, { uid, seen });
}
