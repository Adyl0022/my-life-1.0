import { getItem, setItem } from './store';
import type { ObPick } from './onboarding';

// Short, plain explanations of each module. Used twice: in the Getting Started guide, and once the first time a module is opened.
export type ExtraKey = 'assistant' | 'memories' | 'family' | 'record';
export type ModKey = Exclude<ObPick, 'all'> | ExtraKey;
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
    ['Papers and expiry', 'Passports, licences, warranties and more, with reminders before they expire.'],
    ['Card wallet', 'Bank, member and ID cards in a swipe wallet, each with its own look, logo and expiry.'],
    ['Scan, files and PDF tools', 'Scan a paper, read its text, keep every file in one File Manager, and merge, split or lock PDFs.'],
  ] },
  assistant: { title: 'My Life Assistant', tag: 'Talk to your app, in your own words.', path: '/assistant', first: 'Say hello', points: [
    ['Ask or tell it', 'Type or speak: "Add a task for Friday", "How much did I spend this week?" and it does it.'],
    ['Opens and saves for you', 'It opens any page and saves entries by voice, so you tap less.'],
    ['Your language', 'Chat in your own language. Words are translated on your phone.'],
  ] },
  memories: { title: 'Your Memories', tag: 'Look back at your journey.', path: '/memories', first: 'Open your memories', points: [
    ['Your story so far', 'A timeline built from what you already log, with nothing extra to type.'],
    ['Badges and milestones', 'Small wins are collected as you keep going.'],
    ['Year in review', 'A look back at your year, ready when you want it.'],
  ] },
  family: { title: 'Family', tag: 'Keep the household in sync.', path: '/family', first: 'Open Family', points: [
    ['Shared tasks and shopping', 'Everyone sees the same task list and shopping list.'],
    ['Family events', 'Birthdays and plans in one calendar the whole family can see.'],
    ['Join with a code', 'Invite members with a code. Each person keeps their own account.'],
  ] },
  record: { title: 'My Record', tag: 'Keep your records in one place.', path: '/record', first: 'Open My Record', points: [
    ['Documents', 'Passports, cards and warranties, with reminders before they expire.'],
    ['My Vehicle', 'Odometer, fuel, servicing and road tax, with a health score and a PDF report.'],
    ['Personal Collection', 'Gadgets, lifestyle items and what you lent or borrowed, with warranty dates.'],
  ] },
  islamic: { title: 'Islamic Hub', tag: 'Daily spiritual tools in one place.', path: '/islamic', first: 'Open the Hub', points: [
    ['Prayer times', 'Prayer times with reminders for where you are.'],
    ['Quran and audio', 'Read the Quran and listen by juz or surah, with offline listening.'],
    ['Zikir and Hafazan', 'Tasbih, zikir, and a voice check for what you have memorised.'],
  ] },
};
export const ROUTE_MOD: Record<string, ModKey> = { '/planner': 'planner', '/finance': 'finance', '/habit': 'habit', '/documents': 'documents', '/islamic': 'islamic', '/assistant': 'assistant', '/memories': 'memories', '/family': 'family', '/record': 'record', '/vehicle': 'record', '/collection': 'record' };
/** What "Explore All Features" explains: the four main modules. */
export const MAIN_MODS: ModKey[] = ['planner', 'finance', 'habit', 'documents', 'record'];

export const SEEN_KEY = 'ml_modintro';   // on this phone only: { uid, seen: ['planner', ...] }
export type Seen = { uid: string; seen: string[] };
export async function markSeen(uid: string, keys: string[]) {
  const cur = await getItem<Seen | null>(SEEN_KEY, null);
  const have = cur && cur.uid === uid ? cur.seen : [];
  const seen = Array.from(new Set([...have, ...keys]));
  await setItem(SEEN_KEY, { uid, seen });
}

/** Always at the end of the guide: the parts of My Life 1.0 that are not one of the five modules. */
export const EXTRAS: ExtraKey[] = ['assistant', 'memories', 'family'];
const COL: Record<string, string> = { planner: '#7c9cff', finance: '#ffc46b', habit: '#b794ff', documents: '#56b0ff', islamic: '#34d399', assistant: '#5ee7df', memories: '#ff8fab', family: '#ff9a6b', record: '#ff8fab' };
export const modColor = (k: string) => COL[k] || '#7c9cff';
export const isExtra = (k: string) => EXTRAS.indexOf(k as ExtraKey) >= 0;
