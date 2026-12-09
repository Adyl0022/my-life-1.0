/**
 * Built-in badges for the card "logo" pickers (Documents > Cards).
 * These are NOT official logos. Each one is a small badge drawn by My Life 1.0:
 * the short name of the bank or network on a tile in its main colour.
 * No logo, symbol, mascot or typeface of any bank or network is copied.
 * A built-in badge is stored on the card as "lib:<id>". Pictures from Photos are still stored as "data:...".
 * Built-in ids are plain text and stay on this phone, the same as a picture from Photos (see noPhotos in sync.ts).
 */
export type LogoGroup = 'lb' | 'ib' | 'ln' | 'in';
/** id, name, group, short text on the badge, tile colours (light, dark), text colour, accent line colour */
export type LibLogo = { id: string; n: string; g: LogoGroup; m: string; a: string; b: string; t: string; l: string };

const L = (id: string, n: string, g: LogoGroup, m: string, a: string, b: string, t = '#fff', l = '#ffffff'): LibLogo => ({ id, n, g, m, a, b, t, l });

export const LOGO_GROUPS: { k: LogoGroup; n: string }[] = [
  { k: 'lb', n: 'Local Banks' },
  { k: 'ib', n: 'International Banks' },
  { k: 'ln', n: 'Local Networks' },
  { k: 'in', n: 'International Networks' },
];

export const LOGOS: LibLogo[] = [
  // Local banks (Malaysia)
  L('maybank', 'Maybank', 'lb', 'MBB', '#FFC20E', '#E3A400', '#1b1500', '#1b1500'),
  L('cimb', 'CIMB Bank', 'lb', 'CIMB', '#E5232E', '#9E1420'),
  L('publicbank', 'Public Bank', 'lb', 'PBB', '#E42027', '#A6141A'),
  L('rhb', 'RHB Bank', 'lb', 'RHB', '#1580CE', '#0067B1', '#fff', '#EF3E42'),
  L('hlb', 'Hong Leong Bank', 'lb', 'HLB', '#D4113F', '#8E0A2A', '#fff', '#1d3d9c'),
  L('ambank', 'AmBank', 'lb', 'AMB', '#E4002B', '#A00020', '#fff', '#FFC20E'),
  L('bankislam', 'Bank Islam', 'lb', 'BIMB', '#A62135', '#6E1222', '#fff', '#E3C06A'),
  L('muamalat', 'Bank Muamalat', 'lb', 'BMMB', '#C0142F', '#7C0B1E'),
  L('bankrakyat', 'Bank Rakyat', 'lb', 'BKR', '#1E5CB3', '#123C7E', '#FFD21F', '#FFD21F'),
  L('bsn', 'BSN', 'lb', 'BSN', '#0D55AE', '#073A7C', '#fff', '#F58220'),
  L('affin', 'Affin Bank', 'lb', 'AFN', '#0C3A78', '#062250', '#E6C25A', '#E6C25A'),
  L('alliance', 'Alliance Bank', 'lb', 'ABB', '#F28C1C', '#C9650A', '#fff', '#0A3E8F'),
  L('ocbc-my', 'OCBC Bank Malaysia', 'lb', 'OCBC', '#E3262E', '#A8141B'),
  L('uob-my', 'UOB Malaysia', 'lb', 'UOB', '#12408F', '#0A2A66', '#fff', '#E3262E'),
  L('hsbc-my', 'HSBC Malaysia', 'lb', 'HSBC', '#E02A2A', '#A81717', '#fff', '#1b1b1b'),
  L('sc-my', 'Standard Chartered Malaysia', 'lb', 'SC', '#0B7AC6', '#07568F', '#fff', '#3CB44A'),
  L('mbsb', 'MBSB Bank', 'lb', 'MBSB', '#1E4FA3', '#12326B', '#fff', '#F5A623'),
  L('agrobank', 'Agrobank', 'lb', 'AGRO', '#2E9A3E', '#1C6B2A', '#fff', '#FFD21F'),
  L('alrajhi', 'Al Rajhi Bank Malaysia', 'lb', 'ARB', '#1D70B8', '#0F4A82', '#fff', '#8BC34A'),
  L('kfh', 'Kuwait Finance House Malaysia', 'lb', 'KFH', '#0B7A4B', '#064F31', '#fff', '#C9A227'),
  // International banks
  L('hsbc', 'HSBC', 'ib', 'HSBC', '#E02A2A', '#A81717', '#fff', '#1b1b1b'),
  L('standardchartered', 'Standard Chartered', 'ib', 'SC', '#0B7AC6', '#07568F', '#fff', '#3CB44A'),
  L('citibank', 'Citibank', 'ib', 'CITI', '#1B5FBF', '#0F3F86', '#fff', '#E3262E'),
  L('dbs', 'DBS Bank', 'ib', 'DBS', '#E3262E', '#A8141B'),
  L('ocbc', 'OCBC', 'ib', 'OCBC', '#E3262E', '#A8141B'),
  L('uob', 'UOB', 'ib', 'UOB', '#12408F', '#0A2A66', '#fff', '#E3262E'),
  L('bofa', 'Bank of America', 'ib', 'BofA', '#E31837', '#012169'),
  L('jpmorgan', 'JPMorgan Chase', 'ib', 'JPM', '#1B3B6F', '#0F2347'),
  L('wellsfargo', 'Wells Fargo', 'ib', 'WF', '#D71E28', '#9F1219', '#FFCD41', '#FFCD41'),
  L('barclays', 'Barclays', 'ib', 'BARC', '#00AEEF', '#0079B8'),
  L('deutsche', 'Deutsche Bank', 'ib', 'DB', '#1B3FA0', '#0A2269'),
  L('bnp', 'BNP Paribas', 'ib', 'BNP', '#0C9A5C', '#066A3E'),
  L('ubs', 'UBS', 'ib', 'UBS', '#D8232A', '#9E1519'),
  L('revolut', 'Revolut', 'ib', 'REV', '#3C3F4A', '#16181F', '#fff', '#8BA7FF'),
  L('wise', 'Wise', 'ib', 'WISE', '#9FE870', '#6DBF3F', '#163300', '#163300'),
  // Local card networks
  L('mydebit', 'MyDebit', 'ln', 'MyD', '#1E5CB3', '#123C7E', '#fff', '#E3262E'),
  L('meps', 'MEPS', 'ln', 'MEPS', '#0F6FB5', '#094A7A'),
  L('nets', 'NETS', 'ln', 'NETS', '#E4002B', '#A00020', '#fff', '#FFC20E'),
  // International card networks
  L('visa', 'Visa', 'in', 'VISA', '#2A32A8', '#1A1F71', '#fff', '#F7B600'),
  L('mastercard', 'Mastercard', 'in', 'MC', '#EB001B', '#B00014', '#FFD27A', '#F79E1B'),
  L('amex', 'American Express', 'in', 'AMEX', '#1E88E5', '#016FD0'),
  L('jcb', 'JCB', 'in', 'JCB', '#1D5FB8', '#0E3F85', '#fff', '#E4002B'),
  L('unionpay', 'UnionPay', 'in', 'UP', '#E21836', '#A60F26', '#fff', '#1B6BB5'),
  L('discover', 'Discover', 'in', 'DISC', '#1F2A44', '#0F1626', '#fff', '#FF6000'),
  L('diners', 'Diners Club', 'in', 'DINERS', '#1B8AD0', '#0079BE'),
  L('maestro', 'Maestro', 'in', 'MAESTRO', '#0AA6EA', '#0072B8', '#fff', '#EB001B'),
  L('cirrus', 'Cirrus', 'in', 'CIRRUS', '#0A86DD', '#0066BA', '#fff', '#00A2E5'),
  L('plus', 'PLUS', 'in', 'PLUS', '#2A32A8', '#1A1F71', '#fff', '#F7B600'),
  L('rupay', 'RuPay', 'in', 'RuPay', '#1F63B5', '#123F7C', '#fff', '#F58220'),
  L('mir', 'Mir', 'in', 'MIR', '#2E9A3E', '#1C6B2A'),
  L('troy', 'Troy', 'in', 'TROY', '#0A8FC9', '#066591'),
];

export const LIB = 'lib:';
export const isLib = (v?: string): boolean => !!v && v.startsWith(LIB);
export const libId = (v?: string): string => (isLib(v) ? (v as string).slice(LIB.length) : '');
export const toLib = (id: string): string => LIB + id;
export const logoById = (id: string): LibLogo | undefined => LOGOS.find((x) => x.id === id);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Matches the name, the short text or the id. An empty search returns every logo of that group (or all of them). */
export function searchLogos(q: string, g?: LogoGroup): LibLogo[] {
  const w = norm(q); const base = g ? LOGOS.filter((x) => x.g === g) : LOGOS;
  if (!w) return base;
  return base.filter((x) => norm(x.n).includes(w) || norm(x.m).includes(w) || x.id.includes(w));
}

/** What may go online with the card: a built-in badge id (plain text). A picture from Photos never does, except for the accounts that already back up their pictures. */
export const syncLogo = (v?: string): string => (typeof v === 'string' && /^lib:[a-z0-9-]{1,40}$/.test(v) ? v : '');
/** When the cloud copy of a card arrives: the cloud answer wins for a built-in badge, and a picture from Photos kept on this phone is put back if the cloud has none. */
export const restoreLogo = (remote?: string, local?: string): string => remote || (local && !isLib(local) ? local : '');
