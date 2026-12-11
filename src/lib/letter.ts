// Letters (AI Studio > CREATE): resignation, leave, complaint, refund and cancelling a service, in one of two official layouts:
//  'my'   : the Malaysian surat rasmi, in Bahasa Melayu (sender address, Rujukan, Tarikh, recipient, Tuan/Puan, bold capital tajuk, numbered paragraphs, Sekian terima kasih, Yang benar).
//  'intl' : the international business letter in English, full block style (everything on the left margin, Dear ..., Yours faithfully/sincerely).
// The wording comes from fixed templates filled with what the person types. No AI and no internet. Nothing is sent anywhere, and no law is quoted: it is not legal advice.
// The text the person types is printed as they wrote it, so they type it in the language they choose for the letter.
import { todayText, validDate } from './bizDocs';

export type LetterKind = 'job' | 'resign' | 'leave' | 'reference' | 'verify' | 'notice' | 'residence' | 'payment' | 'refund' | 'complaint' | 'cancel' | 'quote' | 'permission' | 'appeal' | 'invite';
export type Lang = 'en' | 'ms';
export type LetterFormat = 'my' | 'intl';
export type LetterLayout = 'std' | 'block' | 'semi';
/** The recognised ways to set out the same letter. Standard is the usual one for the language (surat rasmi with numbered paragraphs, or a full block business letter). */
export const LAYOUTS: { k: LetterLayout; n: string; sub: string }[] = [
  { k: 'std', n: 'Standard', sub: 'The usual layout for this language' },
  { k: 'block', n: 'Block', sub: 'Every line on the left, plain paragraphs, no numbers' },
  { k: 'semi', n: 'Semi-block', sub: 'Date and closing on the right, first line of each paragraph indented' },
];
/** English has no separate Block: its Standard is already a full block letter, so it would look the same. */
export const layoutsFor = (fmt?: string) => (formatOf(fmt) === 'my' ? LAYOUTS.map((x) => (x.k === 'semi' ? { ...x, sub: 'Sender and date on the right, the rest on the left' } : x)) : LAYOUTS.filter((x) => x.k !== 'block').map((x) => (x.k === 'std' ? { ...x, sub: 'Full block: every line on the left, a blank line between paragraphs' } : x)));
export const layoutOf = (l?: string): LetterLayout => (l === 'block' || l === 'semi' ? l : 'std');
export const FORMATS: { k: LetterFormat; n: string; sub: string }[] = [{ k: 'intl', n: 'English', sub: 'Business letter, in English' }, { k: 'my', n: 'Bahasa Melayu', sub: 'Surat rasmi, in Bahasa Melayu' }];
export const formatOf = (f?: string): LetterFormat => (f === 'intl' ? 'intl' : 'my');
/** The language of the fixed wording follows the layout. */
export const langOf = (l: { format?: string }): Lang => (formatOf(l.format) === 'intl' ? 'en' : 'ms');
export type FieldDef = { k: string; label: string; ph?: string; type: 'text' | 'date' | 'long' | 'pick'; need?: boolean; opts?: string[]; when?: (f: Record<string, string>) => boolean };
export type Letter = {
  id: string; kind: LetterKind; format: LetterFormat; date: string; ref: string;
  name: string; idNo: string; address: string; phone: string; email: string;
  toName: string; toTitle: string; toOrg: string; toAddr: string;
  f: Record<string, string>; encl: string; cc: string;
  /** The person's own wording of the letter text. Empty means the template text is used. */
  custom: string;
  /** How the letter is set out (see LAYOUTS). Empty means Standard. */
  layout?: LetterLayout;
  useSign?: boolean; made: number;
  /** The company stamp: which company, where its top left corner is (a share of the A4 page, 0 to 1) and how wide it is (percent of the page width). */
  stampCo?: string; stampAt?: { x: number; y: number }; stampW?: number;
  /** The signature placed anywhere on the first page: top left corner (share of the A4 page) and width (percent of the page width). Empty means the usual place above the name. */
  signAt?: { x: number; y: number }; signW?: number;
};
export const LEAVE_TYPES = ['Annual leave', 'Sick leave', 'Emergency leave', 'Unpaid leave', 'Other'];
export type KindDef = { k: LetterKind; n: string; sub: string; grp: string; fields: FieldDef[]; anyone?: boolean; hint?: string };
export const GROUPS = ['Work', 'Home', 'Money', 'Shops and services', 'Requests'];
export const KINDS: KindDef[] = [
  { k: 'resign', n: 'Resignation', sub: 'Leave your job', grp: 'Work', fields: [
    { k: 'position', label: 'Your position', ph: 'e.g. Sales Executive', type: 'text', need: true },
    { k: 'lastDay', label: 'Last working day', type: 'date' },
    { k: 'reason', label: 'Reason (optional)', ph: 'e.g. to continue my studies', type: 'text' } ] },
  { k: 'leave', n: 'Leave', sub: 'Ask for time off', grp: 'Work', fields: [
    { k: 'type', label: 'Type of leave', type: 'pick', opts: LEAVE_TYPES, need: true },
    { k: 'typeOther', label: 'Name of the leave', ph: 'e.g. Compassionate leave', type: 'text', need: true, when: (f) => f.type === 'Other' },
    { k: 'from', label: 'From', type: 'date', need: true }, { k: 'to', label: 'To (empty if one day)', type: 'date' },
    { k: 'days', label: 'Number of days (optional)', ph: 'Empty: counted from the dates', type: 'text' },
    { k: 'reason', label: 'Reason (optional)', ph: 'e.g. family matter', type: 'text' },
    { k: 'mc', label: 'Medical certificate', type: 'pick', opts: ['MC attached', 'No MC'], when: (f) => f.type === 'Sick leave' },
    { k: 'contact', label: 'Phone number while away (optional)', ph: 'e.g. 012-345 6789', type: 'text' } ] },
  { k: 'complaint', n: 'Complaint', sub: 'Report a problem', grp: 'Shops and services', fields: [
    { k: 'about', label: 'What is it about?', ph: 'e.g. late delivery of order 12345', type: 'text', need: true },
    { k: 'when', label: 'Date it happened (optional)', type: 'date' },
    { k: 'details', label: 'What happened?', ph: 'Write what happened, in your own words', type: 'long', need: true },
    { k: 'tried', label: 'What have you already done? (optional)', ph: 'e.g. called customer service on 3 December', type: 'text' },
    { k: 'want', label: 'What do you want them to do?', ph: 'e.g. send the item again or refund me', type: 'text', need: true } ] },
  { k: 'refund', n: 'Refund', sub: 'Ask for your money back', grp: 'Money', fields: [
    { k: 'item', label: 'Item or service', ph: 'e.g. wireless headphones', type: 'text', need: true },
    { k: 'bought', label: 'Date you paid (optional)', type: 'date' },
    { k: 'orderNo', label: 'Order or receipt number (optional)', type: 'text' },
    { k: 'amount', label: 'Amount you paid (optional)', ph: 'e.g. RM 129.00', type: 'text' },
    { k: 'why', label: 'Why do you want a refund?', ph: 'e.g. the item arrived broken', type: 'long', need: true },
    { k: 'method', label: 'Send the money to (optional)', ph: 'Empty: the way I paid', type: 'text' } ] },
  { k: 'cancel', n: 'Cancel a service', sub: 'Stop a plan or subscription', grp: 'Shops and services', fields: [
    { k: 'service', label: 'Service or plan', ph: 'e.g. fibre internet plan', type: 'text', need: true },
    { k: 'accNo', label: 'Account or reference number (optional)', type: 'text' },
    { k: 'from', label: 'Cancel from (optional)', type: 'date' },
    { k: 'why', label: 'Reason (optional)', ph: 'e.g. I am moving house', type: 'text' } ] },
  { k: 'job', n: 'Job application', sub: 'Apply for a job', grp: 'Work', fields: [
    { k: 'position', label: 'Position you apply for', ph: 'e.g. Sales Executive', type: 'text', need: true },
    { k: 'source', label: 'Where was it advertised? (optional)', ph: 'e.g. JobStreet', type: 'text' },
    { k: 'exp', label: 'Your experience and skills', ph: 'e.g. 3 years in retail sales. Good with customers. Can use Excel.', type: 'long', need: true },
    { k: 'why', label: 'Why this job? (optional)', ph: 'e.g. I want to grow in a bigger team', type: 'text' },
    { k: 'start', label: 'Can start from (optional)', type: 'date' } ] },
  { k: 'reference', n: 'Reference letter', sub: 'Recommend someone', grp: 'Work', anyone: true, fields: [
    { k: 'person', label: 'Name of the person you recommend', type: 'text', need: true },
    { k: 'role', label: 'Their position or course (optional)', ph: 'e.g. Sales Executive', type: 'text' },
    { k: 'rel', label: 'How do you know them?', ph: 'e.g. my team member', type: 'text', need: true },
    { k: 'period', label: 'For how long (optional)', ph: 'e.g. January 2021 to June 2024', type: 'text' },
    { k: 'strengths', label: 'What are they good at?', ph: 'e.g. reliable, learns fast, good with customers', type: 'long', need: true },
    { k: 'level', label: 'Your recommendation', type: 'pick', opts: ['Highly recommend', 'Recommend'] },
    { k: 'myRole', label: 'Your position and company (optional)', ph: 'e.g. Sales Manager, ABC Sdn Bhd', type: 'text' } ] },
  { k: 'verify', n: 'Employment letter', sub: 'Confirm that someone works here', grp: 'Work', anyone: true, fields: [
    { k: 'emp', label: 'Name of the employee', type: 'text', need: true },
    { k: 'empId', label: 'Their IC or passport number (optional)', type: 'text' },
    { k: 'position', label: 'Their position', type: 'text', need: true },
    { k: 'since', label: 'Working here since', type: 'date', need: true },
    { k: 'status', label: 'Status', type: 'pick', opts: ['Currently employed', 'No longer employed'] },
    { k: 'until', label: 'Last working day', type: 'date', when: (f) => f.status === 'No longer employed' },
    { k: 'salary', label: 'Monthly salary (optional)', ph: 'e.g. RM 3,500', type: 'text' },
    { k: 'purpose', label: 'What is the letter for? (optional)', ph: 'e.g. a bank loan application', type: 'text' },
    { k: 'myRole', label: 'Your position and company (optional)', ph: 'e.g. HR Manager, ABC Sdn Bhd', type: 'text' } ] },
  { k: 'notice', n: 'Tenancy notice', sub: 'End or renew a rental', grp: 'Home', hint: 'Check the notice period in your tenancy agreement before you send this.', fields: [
    { k: 'role', label: 'You are', type: 'pick', opts: ['The tenant', 'The landlord'] },
    { k: 'action', label: 'This notice is to', type: 'pick', opts: ['End the tenancy', 'Renew the tenancy'] },
    { k: 'property', label: 'Address of the property', type: 'text', need: true },
    { k: 'date', label: 'Date (tenancy ends, or new term starts)', type: 'date', need: true },
    { k: 'term', label: 'New term (optional)', ph: 'e.g. 12 months', type: 'text', when: (f) => f.action === 'Renew the tenancy' },
    { k: 'rent', label: 'Monthly rent (optional)', ph: 'e.g. RM 1,200', type: 'text', when: (f) => f.action === 'Renew the tenancy' },
    { k: 'deposit', label: 'Deposit', type: 'pick', opts: ['Ask for my deposit back', 'Do not mention the deposit'], when: (f) => f.action !== 'Renew the tenancy' && f.role !== 'The landlord' } ] },
  { k: 'residence', n: 'Proof of address', sub: 'Confirm where someone lives', grp: 'Home', anyone: true, hint: 'Some offices only accept this from certain people, for example a landlord, an employer or a village head. Ask the office what it accepts.', fields: [
    { k: 'person', label: 'Name of the person who lives there', type: 'text', need: true },
    { k: 'personId', label: 'Their IC or passport number (optional)', type: 'text' },
    { k: 'resAddr', label: 'Address where they live', ph: 'Full address', type: 'long', need: true },
    { k: 'since', label: 'Living there since (optional)', type: 'date' },
    { k: 'rel', label: 'Who are they to you? (optional)', ph: 'e.g. my tenant', type: 'text' },
    { k: 'purpose', label: 'What is the letter for? (optional)', ph: 'e.g. opening a bank account', type: 'text' } ] },
  { k: 'payment', n: 'Payment reminder', sub: 'Ask someone to pay what they owe', grp: 'Money', fields: [
    { k: 'tone', label: 'Kind of reminder', type: 'pick', opts: ['Friendly reminder', 'Final reminder'] },
    { k: 'for', label: 'What is the payment for?', ph: 'e.g. invoice INV-123 for web design work', type: 'text', need: true },
    { k: 'amount', label: 'Amount', ph: 'e.g. RM 1,500.00', type: 'text', need: true },
    { k: 'due', label: 'Date it was due (optional)', type: 'date' },
    { k: 'payBy', label: 'Please pay by', type: 'date', need: true },
    { k: 'method', label: 'How to pay (optional)', ph: 'e.g. bank transfer to the account on the invoice', type: 'text' } ] },
  { k: 'quote', n: 'Request a quotation', sub: 'Ask for a price', grp: 'Shops and services', fields: [
    { k: 'item', label: 'What do you need? (short)', ph: 'e.g. 20 office chairs', type: 'text', need: true },
    { k: 'details', label: 'Details (optional)', ph: 'e.g. black, with arms, for an office in Shah Alam', type: 'long' },
    { k: 'needBy', label: 'You need it by (optional)', type: 'date' } ] },
  { k: 'permission', n: 'Permission letter', sub: 'Allow someone to act for you', grp: 'Requests', anyone: true, fields: [
    { k: 'person', label: 'Person you give permission to', type: 'text', need: true },
    { k: 'personId', label: 'Their IC number (optional)', type: 'text' },
    { k: 'what', label: 'What are they allowed to do?', ph: 'e.g. collect my parcel from the post office', type: 'text', need: true },
    { k: 'on', label: 'On (date, optional)', type: 'date' }, { k: 'until', label: 'Until (date, optional)', type: 'date' },
    { k: 'reason', label: 'Reason (optional)', ph: 'e.g. I am at work and cannot go myself', type: 'text' } ] },
  { k: 'appeal', n: 'Appeal', sub: 'Ask them to think again', grp: 'Requests', fields: [
    { k: 'about', label: 'What are you appealing?', ph: 'e.g. the scholarship decision, a traffic compound, a school transfer', type: 'text', need: true },
    { k: 'refNo', label: 'Reference number of the decision (optional)', type: 'text' },
    { k: 'decided', label: 'Date of the decision (optional)', type: 'date' },
    { k: 'situation', label: 'Why should they think again?', ph: 'Write your reasons and any new facts, in your own words', type: 'long', need: true },
    { k: 'want', label: 'What do you ask them to do?', ph: 'e.g. look at my application again', type: 'text', need: true } ] },
  { k: 'invite', n: 'Invitation letter', sub: 'Invite a guest to visit', grp: 'Requests', hint: 'An embassy or office may ask for more papers. Check what it needs.', fields: [
    { k: 'guest', label: 'Name of your guest', type: 'text', need: true },
    { k: 'passport', label: 'Passport number (optional)', type: 'text' },
    { k: 'rel', label: 'Who are they to you? (optional)', ph: 'e.g. my friend', type: 'text' },
    { k: 'purpose', label: 'Reason for the visit', type: 'pick', opts: ['Family visit', 'Friends visit', 'Event or conference', 'Business meeting'] },
    { k: 'place', label: 'Where will they visit?', ph: 'e.g. Kuala Lumpur, Malaysia', type: 'text', need: true },
    { k: 'from', label: 'From', type: 'date', need: true }, { k: 'to', label: 'To', type: 'date' },
    { k: 'stay', label: 'Where will they stay? (optional)', ph: 'e.g. at my home', type: 'text' },
    { k: 'costs', label: 'Costs', type: 'pick', opts: ['I will pay for their stay', 'They pay for themselves', 'We share the costs'] } ] },
];
export const kindOf = (k: LetterKind) => KINDS.find((x) => x.k === k) || KINDS[0];
let seq = 0;
export function newLetter(kind: LetterKind, format: LetterFormat = 'intl', from?: Partial<Letter>): Letter {
  const f: Record<string, string> = {}; (KINDS.find((x) => x.k === kind)?.fields || []).forEach((d) => { if (d.type === 'pick' && !d.when && d.opts) f[d.k] = d.opts[0]; });
  return { id: Date.now() + '-' + (seq++) + Math.random().toString(36).slice(2, 6), kind, format, date: todayText(), ref: '', name: '', idNo: '', address: '', phone: '', email: '', toName: '', toTitle: '', toOrg: '', toAddr: '', f, encl: '', cc: '', custom: '', made: Date.now(), ...(from || {}) } as Letter;
}
export const visible = (l: Letter) => kindOf(l.kind).fields.filter((d) => !d.when || d.when(l.f));

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_MS = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
export function dateText(iso: string, lang: Lang): string {
  if (!validDate(iso)) return iso || ''; const [y, m, d] = iso.split('-').map(Number); return d + ' ' + (lang === 'ms' ? MONTHS_MS : MONTHS_EN)[m - 1] + ' ' + y;
}
/** Days from the first date to the last, both counted (weekends included). 0 when a date is missing or the dates are the wrong way round. */
export function daysBetween(a: string, b: string): number {
  if (!validDate(a)) return 0; if (!b) return 1; if (!validDate(b)) return 0;
  const x = a.split('-').map(Number), y = b.split('-').map(Number); const n = Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 86400000) + 1; return n >= 1 ? n : 0;
}
const t1 = (s: string) => (s || '').trim();
const dot = (s: string) => t1(s).replace(/[\s.,;:]+$/, '');
const low = (s: string) => t1(s).toLowerCase();
const LEAVE_MS: Record<string, string> = { 'Annual leave': 'Cuti Tahunan', 'Sick leave': 'Cuti Sakit', 'Emergency leave': 'Cuti Kecemasan', 'Unpaid leave': 'Cuti Tanpa Gaji' };
const leaveName = (f: Record<string, string>, lang: Lang) => (f.type === 'Other' ? t1(f.typeOther) : lang === 'ms' ? LEAVE_MS[f.type] || t1(f.type) : t1(f.type));
const pars = (s: string) => t1(s).split(/\n\s*\n/).map(t1).filter(Boolean);
const cut = (s: string, n: number) => { const x = t1(s).replace(/\s+/g, ' '); return x.length > n ? x.slice(0, n - 1).trim() + '…' : x; };

/** The subject line, in capitals. */
export function subjectOf(l: Letter): string {
  const f = l.f; const en = langOf(l) === 'en'; let s = '';
  if (l.kind === 'resign') s = (en ? 'RESIGNATION FROM THE POSITION OF ' : 'PERLETAKAN JAWATAN SEBAGAI ') + cut(f.position, 60);
  else if (l.kind === 'leave') s = (en ? 'APPLICATION FOR ' : 'PERMOHONAN ') + cut(leaveName(f, langOf(l)), 40);
  else if (l.kind === 'complaint') s = (en ? 'COMPLAINT: ' : 'ADUAN: ') + cut(f.about, 90);
  else if (l.kind === 'refund') s = (en ? 'REQUEST FOR A REFUND: ' : 'PERMOHONAN PULANGAN WANG: ') + cut(f.item, 70);
  else if (l.kind === 'cancel') s = (en ? 'REQUEST TO CANCEL ' : 'PERMOHONAN PEMBATALAN ') + cut(f.service, 70);
  else if (l.kind === 'job') s = (en ? 'APPLICATION FOR THE POSITION OF ' : 'PERMOHONAN JAWATAN ') + cut(f.position, 60);
  else if (l.kind === 'reference') s = (en ? 'REFERENCE FOR ' : 'SURAT SOKONGAN BAGI ') + cut(f.person, 60);
  else if (l.kind === 'verify') s = (en ? 'CONFIRMATION OF EMPLOYMENT: ' : 'PENGESAHAN PEKERJAAN: ') + cut(f.emp, 60);
  else if (l.kind === 'notice') s = (f.action === 'Renew the tenancy' ? (en ? 'NOTICE TO RENEW THE TENANCY: ' : 'NOTIS PEMBAHARUAN PENYEWAAN: ') : (en ? 'NOTICE TO END THE TENANCY: ' : 'NOTIS PENAMATAN PENYEWAAN: ')) + cut(f.property, 70);
  else if (l.kind === 'residence') s = (en ? 'CONFIRMATION OF ADDRESS: ' : 'PENGESAHAN ALAMAT TEMPAT TINGGAL: ') + cut(f.person, 60);
  else if (l.kind === 'payment') s = (f.tone === 'Final reminder' ? (en ? 'FINAL REMINDER FOR PAYMENT: ' : 'PERINGATAN AKHIR BAYARAN: ') : (en ? 'REMINDER FOR PAYMENT: ' : 'PERINGATAN BAYARAN: ')) + cut(f.for, 70);
  else if (l.kind === 'quote') s = (en ? 'REQUEST FOR A QUOTATION: ' : 'PERMOHONAN SEBUT HARGA: ') + cut(f.item, 70);
  else if (l.kind === 'permission') s = (en ? 'LETTER OF PERMISSION: ' : 'SURAT KEBENARAN: ') + cut(f.what, 70);
  else if (l.kind === 'appeal') s = (en ? 'APPEAL: ' : 'RAYUAN: ') + cut(f.about, 80);
  else s = (en ? 'INVITATION LETTER: ' : 'SURAT JEMPUTAN: ') + cut(f.guest, 60);
  return s.toUpperCase();
}
/** The paragraphs of the letter from the templates. */
export function bodyOf(l: Letter): string[] {
  const f = l.f; const en = langOf(l) === 'en'; const d = (x: string) => dateText(x, langOf(l)); const p: string[] = []; const org = t1(l.toOrg);
  const T = (a: string, b: string) => (en ? a : b);
  if (l.kind === 'resign') {
    p.push(T('I am writing to resign from my position as ' + t1(f.position) + (org ? ' at ' + org : '') + (f.lastDay ? '. My last working day will be ' + d(f.lastDay) : '') + '.',
      'Dengan ini saya memaklumkan bahawa saya ingin meletakkan jawatan sebagai ' + t1(f.position) + (org ? ' di ' + org : '') + (f.lastDay ? '. Hari terakhir saya bekerja ialah pada ' + d(f.lastDay) : '') + '.'));
    if (t1(f.reason)) p.push(T('The reason for my decision is ' + dot(f.reason) + '.', 'Sebab keputusan saya ialah ' + dot(f.reason) + '.'));
    p.push(T('Thank you for the opportunity to work with you and for the support I have received. I will finish my work and hand over my duties properly before I leave.', 'Saya mengucapkan terima kasih atas peluang dan sokongan yang diberikan sepanjang saya berkhidmat. Saya akan menyiapkan tugasan dan menyerahkan tugas saya dengan baik sebelum berhenti.'));
    p.push(T('Please tell me if you need anything from me during my notice period.', 'Sila maklumkan kepada saya sekiranya terdapat apa-apa yang diperlukan sepanjang tempoh notis.'));
  } else if (l.kind === 'leave') {
    const n = t1(f.days) || (daysBetween(f.from, f.to) ? String(daysBetween(f.from, f.to)) : ''); const name = low(leaveName(f, langOf(l))) || T('leave', 'cuti');
    const num = parseInt(n, 10); const dayWord = en ? (num === 1 ? 'day' : 'days') : 'hari';
    const range = !f.from ? '' : !f.to || f.to === f.from ? T(' on ' + d(f.from), ' pada ' + d(f.from)) : T(' from ' + d(f.from) + ' to ' + d(f.to), ' dari ' + d(f.from) + ' hingga ' + d(f.to));
    p.push(T('I would like to apply for ' + name + range + (n ? ' (' + n + ' ' + dayWord + ')' : '') + '.', 'Saya ingin memohon ' + name + range + (n ? ' (' + n + ' ' + dayWord + ')' : '') + '.'));
    if (t1(f.reason)) p.push(T('The reason is ' + dot(f.reason) + '.', 'Sebab permohonan ini ialah ' + dot(f.reason) + '.'));
    if (f.type === 'Sick leave' && f.mc === 'MC attached') p.push(T('My medical certificate is attached to this letter.', 'Surat perakuan sakit (MC) saya dilampirkan bersama surat ini.'));
    if (t1(f.contact)) p.push(T('I can be reached on ' + t1(f.contact) + ' if I am needed during my leave.', 'Saya boleh dihubungi di talian ' + t1(f.contact) + ' sekiranya perlu sepanjang tempoh cuti.'));
    p.push(T('I will make sure my urgent work is taken care of before I go. I hope my application can be approved. Thank you.', 'Saya akan memastikan tugas penting saya diuruskan sebelum bercuti. Saya berharap permohonan ini dapat diluluskan. Terima kasih.'));
  } else if (l.kind === 'complaint') {
    p.push(T('I am writing to make a complaint about ' + dot(f.about) + (f.when ? ', which happened on ' + d(f.when) : '') + '.', 'Saya ingin mengemukakan aduan mengenai ' + dot(f.about) + (f.when ? ', yang berlaku pada ' + d(f.when) : '') + '.'));
    t1(f.details).split(/\n\s*\n/).map(t1).filter(Boolean).forEach((x) => p.push(x));
    if (t1(f.tried)) p.push(T('So far, I have: ' + dot(f.tried) + '.', 'Setakat ini, saya telah: ' + dot(f.tried) + '.'));
    p.push(T('To settle this matter, I ask that you ' + dot(f.want) + '.', 'Bagi menyelesaikan perkara ini, saya memohon pihak tuan/puan untuk ' + dot(f.want) + '.'));
    p.push(T('Please reply to me in writing. Thank you.', 'Sila maklumkan balasan secara bertulis. Terima kasih.'));
  } else if (l.kind === 'refund') {
    const ref = t1(f.orderNo) ? T(' (order or receipt number ' + t1(f.orderNo) + ')', ' (nombor pesanan atau resit ' + t1(f.orderNo) + ')') : '';
    p.push(T('I would like to ask for a refund for ' + dot(f.item) + (f.bought ? ', which I paid for on ' + d(f.bought) : '') + ref + (t1(f.amount) ? '. The amount I paid was ' + dot(f.amount) : '') + '.',
      'Saya ingin memohon pulangan wang bagi ' + dot(f.item) + (f.bought ? ', yang dibayar pada ' + d(f.bought) : '') + ref + (t1(f.amount) ? '. Jumlah yang telah saya bayar ialah ' + dot(f.amount) : '') + '.'));
    t1(f.why).split(/\n\s*\n/).map(t1).filter(Boolean).forEach((x, i) => p.push(i === 0 ? T('The reason is: ', 'Sebabnya: ') + x : x));
    p.push(t1(f.method) ? T('Please send the money to ' + dot(f.method) + '.', 'Sila pulangkan wang tersebut kepada ' + dot(f.method) + '.') : T('Please send the full amount back to me the way I paid.', 'Sila pulangkan jumlah penuh kepada saya melalui kaedah pembayaran asal.'));
    p.push(T('Please confirm the refund to me in writing. Thank you.', 'Sila sahkan pulangan wang ini secara bertulis. Terima kasih.'));
  } else if (l.kind === 'cancel') {
    p.push(T('I would like to cancel my ' + dot(f.service) + (t1(f.accNo) ? ' (account or reference number ' + t1(f.accNo) + ')' : '') + (f.from ? ', from ' + d(f.from) : '') + '.', 'Saya ingin membatalkan ' + dot(f.service) + (t1(f.accNo) ? ' (nombor akaun atau rujukan ' + t1(f.accNo) + ')' : '') + (f.from ? ', berkuat kuasa mulai ' + d(f.from) : '') + '.'));
    if (t1(f.why)) p.push(T('My reason is ' + dot(f.why) + '.', 'Sebab saya ialah ' + dot(f.why) + '.'));
    p.push(T('Please stop all charges and billing from that date, and confirm the cancellation to me in writing.', 'Sila hentikan semua caj dan bil bermula tarikh tersebut, serta sahkan pembatalan ini secara bertulis.'));
    p.push(T('Please also tell me if I need to do or return anything to finish the cancellation. Thank you.', 'Sila maklumkan juga sekiranya terdapat apa-apa yang perlu saya lakukan atau pulangkan bagi melengkapkan pembatalan ini. Terima kasih.'));
  } else if (l.kind === 'job') {
    p.push(T('I am writing to apply for the position of ' + t1(f.position) + (org ? ' at ' + org : '') + (t1(f.source) ? ', which was advertised on ' + dot(f.source) : '') + '.', 'Saya ingin memohon jawatan ' + t1(f.position) + (org ? ' di ' + org : '') + (t1(f.source) ? ', yang diiklankan di ' + dot(f.source) : '') + '.'));
    pars(f.exp).forEach((x) => p.push(x));
    if (t1(f.why)) p.push(T('I am interested in this job because ' + dot(f.why) + '.', 'Saya berminat dengan jawatan ini kerana ' + dot(f.why) + '.'));
    if (f.start) p.push(T('I am able to start work from ' + d(f.start) + '.', 'Saya boleh mula bekerja mulai ' + d(f.start) + '.'));
    if (t1(l.encl)) p.push(T('I have attached my documents for your consideration.', 'Saya sertakan dokumen sokongan untuk pertimbangan pihak tuan/puan.'));
    p.push(T('I would be glad to attend an interview at a time that suits you. Thank you for considering my application.', 'Saya bersedia untuk hadir ke sesi temu duga pada bila-bila masa yang sesuai. Terima kasih atas pertimbangan pihak tuan/puan.'));
  } else if (l.kind === 'reference') {
    const who = t1(f.person);
    p.push(T('I am writing to give a reference for ' + who + (t1(f.role) ? ' (' + dot(f.role) + ')' : '') + '. I have known ' + who + ' as ' + dot(f.rel) + (t1(f.period) ? ' (' + dot(f.period) + ')' : '') + '.', 'Surat ini ditulis sebagai sokongan bagi ' + who + (t1(f.role) ? ' (' + dot(f.role) + ')' : '') + '. Saya mengenali beliau sebagai ' + dot(f.rel) + (t1(f.period) ? ' (' + dot(f.period) + ')' : '') + '.'));
    pars(f.strengths).forEach((x) => p.push(x));
    p.push(f.level === 'Recommend' ? T('I recommend ' + who + ' for the role or chance they are applying for.', 'Saya mengesyorkan ' + who + ' bagi jawatan atau peluang yang dipohon oleh beliau.') : T('I highly recommend ' + who + ' and I believe they will do well in any role they take on.', 'Saya amat mengesyorkan ' + who + ' dan yakin beliau akan berjaya dalam apa jua tugas yang diberikan.'));
    p.push(T('Please contact me if you need more information.', 'Sila hubungi saya sekiranya pihak tuan/puan memerlukan maklumat lanjut.'));
  } else if (l.kind === 'verify') {
    const cur = f.status !== 'No longer employed'; const idp = t1(f.empId) ? ' (' + T('IC or passport no. ', 'No. K/P atau pasport ') + t1(f.empId) + ')' : '';
    p.push(cur ? T('This letter is to confirm that ' + t1(f.emp) + idp + ' is currently employed as ' + t1(f.position) + (f.since ? ', since ' + d(f.since) : '') + '.', 'Surat ini disediakan untuk mengesahkan bahawa ' + t1(f.emp) + idp + ' sedang bekerja sebagai ' + t1(f.position) + (f.since ? ', sejak ' + d(f.since) : '') + '.')
      : T('This letter is to confirm that ' + t1(f.emp) + idp + ' was employed as ' + t1(f.position) + (f.since ? ' from ' + d(f.since) : '') + (f.until ? ' until ' + d(f.until) : '') + '.', 'Surat ini disediakan untuk mengesahkan bahawa ' + t1(f.emp) + idp + ' pernah bekerja sebagai ' + t1(f.position) + (f.since ? ' dari ' + d(f.since) : '') + (f.until ? ' hingga ' + d(f.until) : '') + '.'));
    if (t1(f.salary)) p.push(cur ? T('The monthly salary is ' + dot(f.salary) + '.', 'Gaji bulanan beliau ialah ' + dot(f.salary) + '.') : T('The last monthly salary was ' + dot(f.salary) + '.', 'Gaji bulanan terakhir beliau ialah ' + dot(f.salary) + '.'));
    p.push(t1(f.purpose) ? T('This letter is given at the request of the employee for ' + dot(f.purpose) + '.', 'Surat ini dikeluarkan atas permintaan pekerja untuk ' + dot(f.purpose) + '.') : T('This letter is given at the request of the employee.', 'Surat ini dikeluarkan atas permintaan pekerja.'));
    p.push(T('Please contact me if you need to confirm this.', 'Sila hubungi saya sekiranya pengesahan lanjut diperlukan.'));
  } else if (l.kind === 'notice') {
    const tenant = f.role !== 'The landlord'; const renew = f.action === 'Renew the tenancy'; const prop = dot(f.property); const agr = T('I am giving this notice in line with the tenancy agreement between us.', 'Notis ini diberikan menurut perjanjian sewa antara kita.');
    if (!renew) {
      p.push(tenant ? T('I am your tenant at ' + prop + '. I am giving notice that I will end my tenancy and move out on ' + d(f.date) + '.', 'Saya ialah penyewa di ' + prop + '. Dengan ini saya memberi notis bahawa saya akan menamatkan penyewaan dan berpindah keluar pada ' + d(f.date) + '.')
        : T('I am the landlord of ' + prop + '. I am giving notice that the tenancy will end on ' + d(f.date) + '.', 'Saya ialah tuan rumah bagi ' + prop + '. Dengan ini saya memberi notis bahawa penyewaan akan tamat pada ' + d(f.date) + '.'));
      p.push(agr);
      p.push(tenant ? T('Please let me know a suitable time to check the property and hand back the keys.', 'Sila maklumkan masa yang sesuai untuk pemeriksaan rumah dan penyerahan kunci.') : T('Please arrange a time with me to check the property and take back the keys.', 'Sila aturkan masa bersama saya untuk pemeriksaan rumah dan penyerahan semula kunci.'));
      if (tenant && f.deposit === 'Ask for my deposit back') p.push(T('Please return my deposit after the property has been checked.', 'Sila pulangkan wang deposit saya selepas rumah diperiksa.'));
    } else {
      p.push(tenant ? T('I would like to renew my tenancy of ' + prop + ' from ' + d(f.date) + (t1(f.term) ? ' for ' + dot(f.term) : '') + (t1(f.rent) ? ', at a monthly rent of ' + dot(f.rent) : '') + '.', 'Saya ingin memperbaharui penyewaan saya di ' + prop + ' mulai ' + d(f.date) + (t1(f.term) ? ' selama ' + dot(f.term) : '') + (t1(f.rent) ? ', dengan sewa bulanan ' + dot(f.rent) : '') + '.')
        : T('I would like to offer you a renewal of the tenancy of ' + prop + ' from ' + d(f.date) + (t1(f.term) ? ' for ' + dot(f.term) : '') + (t1(f.rent) ? ', at a monthly rent of ' + dot(f.rent) : '') + '.', 'Saya ingin menawarkan pembaharuan penyewaan di ' + prop + ' mulai ' + d(f.date) + (t1(f.term) ? ' selama ' + dot(f.term) : '') + (t1(f.rent) ? ', dengan sewa bulanan ' + dot(f.rent) : '') + '.'));
      p.push(agr);
      p.push(T('Please reply in writing to say if you agree.', 'Sila maklumkan persetujuan pihak tuan/puan secara bertulis.'));
    }
  } else if (l.kind === 'residence') {
    const idp = t1(f.personId) ? ' (' + T('IC or passport no. ', 'No. K/P atau pasport ') + t1(f.personId) + ')' : '';
    p.push(T('I confirm that ' + t1(f.person) + idp + ' lives at ' + dot(f.resAddr) + (f.since ? ', since ' + d(f.since) : '') + (t1(f.rel) ? ', and is ' + dot(f.rel) : '') + '.', 'Saya mengesahkan bahawa ' + t1(f.person) + idp + ' tinggal di ' + dot(f.resAddr) + (f.since ? ', sejak ' + d(f.since) : '') + (t1(f.rel) ? ', iaitu ' + dot(f.rel) : '') + '.'));
    p.push(t1(f.purpose) ? T('This letter is given for ' + dot(f.purpose) + '.', 'Surat ini dikeluarkan untuk ' + dot(f.purpose) + '.') : T('This letter is given as proof of address.', 'Surat ini dikeluarkan sebagai bukti alamat tempat tinggal.'));
    p.push(T('The information in this letter is true to the best of my knowledge. Please contact me if you need to confirm it.', 'Maklumat dalam surat ini adalah benar mengikut pengetahuan saya. Sila hubungi saya sekiranya pengesahan lanjut diperlukan.'));
  } else if (l.kind === 'payment') {
    const fin = f.tone === 'Final reminder'; const due = f.due ? T(', which was due on ' + d(f.due), ', yang sepatutnya dijelaskan pada ' + d(f.due)) : ''; const meth = t1(f.method) ? T(' by ' + dot(f.method), ' melalui ' + dot(f.method)) : '';
    if (!fin) {
      p.push(T('I am writing to remind you about the payment for ' + dot(f.for) + ', amount ' + dot(f.amount) + due + '.', 'Saya ingin mengingatkan pihak tuan/puan mengenai bayaran bagi ' + dot(f.for) + ', berjumlah ' + dot(f.amount) + due + '.'));
      p.push(T('I would be grateful if you could pay by ' + d(f.payBy) + meth + '.', 'Saya amat berterima kasih sekiranya bayaran dapat dijelaskan selewat-lewatnya pada ' + d(f.payBy) + meth + '.'));
      p.push(T('If you have already paid, please ignore this letter and send me the proof of payment so I can update my records. If there is a problem with the payment, please contact me so we can talk about it.', 'Sekiranya bayaran telah dibuat, sila abaikan surat ini dan hantarkan bukti bayaran supaya rekod saya dapat dikemas kini. Jika terdapat sebarang masalah, sila hubungi saya supaya kita dapat berbincang.'));
    } else {
      p.push(T('This is my final reminder about the payment for ' + dot(f.for) + ', amount ' + dot(f.amount) + due + '. The payment is still unpaid after my earlier reminders.', 'Ini ialah peringatan akhir saya mengenai bayaran bagi ' + dot(f.for) + ', berjumlah ' + dot(f.amount) + due + '. Bayaran ini masih belum dijelaskan walaupun telah diingatkan sebelum ini.'));
      p.push(T('Please pay the full amount by ' + d(f.payBy) + meth + '.', 'Sila jelaskan jumlah penuh selewat-lewatnya pada ' + d(f.payBy) + meth + '.'));
      p.push(T('If I do not receive the payment or hear from you by that date, I may have to take further steps to recover the amount. If you have already paid, please send me the proof of payment.', 'Sekiranya saya tidak menerima bayaran atau sebarang maklum balas sebelum tarikh tersebut, saya mungkin perlu mengambil langkah selanjutnya untuk mendapatkan semula jumlah tersebut. Jika bayaran telah dibuat, sila hantarkan bukti bayaran.'));
    }
  } else if (l.kind === 'quote') {
    p.push(T('I am interested in ' + dot(f.item) + (org ? ' from ' + org : '') + ' and would like to ask for a quotation.', 'Saya berminat dengan ' + dot(f.item) + (org ? ' daripada ' + org : '') + ' dan ingin memohon sebut harga.'));
    pars(f.details).forEach((x) => p.push(x));
    if (f.needBy) p.push(T('I need it by ' + d(f.needBy) + '.', 'Saya memerlukannya selewat-lewatnya pada ' + d(f.needBy) + '.'));
    p.push(T('Please include in your quotation the price, any delivery or installation cost, the time needed, and how long the quotation is valid.', 'Sila nyatakan dalam sebut harga harga, kos penghantaran atau pemasangan (jika ada), tempoh masa yang diperlukan dan tempoh sah laku sebut harga.'));
    p.push(T('Thank you. I look forward to your reply.', 'Terima kasih. Saya menantikan maklum balas pihak tuan/puan.'));
  } else if (l.kind === 'permission') {
    const idp = t1(f.personId) ? ' (' + T('IC no. ', 'No. K/P ') + t1(f.personId) + ')' : '';
    const when = f.on && f.until ? T(' from ' + d(f.on) + ' until ' + d(f.until), ' dari ' + d(f.on) + ' hingga ' + d(f.until)) : f.on ? T(' on ' + d(f.on), ' pada ' + d(f.on)) : f.until ? T(' until ' + d(f.until), ' sehingga ' + d(f.until)) : '';
    p.push(T('I give permission to ' + t1(f.person) + idp + ' to ' + dot(f.what) + when + '.', 'Saya memberi kebenaran kepada ' + t1(f.person) + idp + ' untuk ' + dot(f.what) + when + '.'));
    if (t1(f.reason)) p.push(T('The reason is ' + dot(f.reason) + '.', 'Sebabnya ialah ' + dot(f.reason) + '.'));
    p.push(T('Please accept this letter as my permission. ' + (t1(l.phone) ? 'You may contact me on ' + t1(l.phone) + ' if you need to confirm it.' : 'You may contact me if you need to confirm it.'), 'Sila terima surat ini sebagai kebenaran daripada saya. ' + (t1(l.phone) ? 'Pihak tuan/puan boleh menghubungi saya di talian ' + t1(l.phone) + ' untuk pengesahan.' : 'Pihak tuan/puan boleh menghubungi saya untuk pengesahan.')));
  } else if (l.kind === 'appeal') {
    p.push(T('I am writing to appeal against ' + dot(f.about) + (t1(f.refNo) ? ' (reference ' + t1(f.refNo) + ')' : '') + (f.decided ? ', which was decided on ' + d(f.decided) : '') + '.', 'Saya ingin mengemukakan rayuan berhubung ' + dot(f.about) + (t1(f.refNo) ? ' (rujukan ' + t1(f.refNo) + ')' : '') + (f.decided ? ', yang diputuskan pada ' + d(f.decided) : '') + '.'));
    pars(f.situation).forEach((x) => p.push(x));
    p.push(T('I respectfully ask that you ' + dot(f.want) + '.', 'Saya dengan hormatnya memohon agar pihak tuan/puan ' + dot(f.want) + '.'));
    p.push(T('I can send more documents if you need them. Thank you for taking the time to read my appeal.', 'Saya bersedia mengemukakan dokumen sokongan sekiranya diperlukan. Saya berharap rayuan ini dapat dipertimbangkan.'));
  } else {
    const purp: Record<string, [string, string]> = { 'Family visit': ['a family visit', 'lawatan keluarga'], 'Friends visit': ['a visit to friends', 'lawatan ke rumah rakan'], 'Event or conference': ['an event or conference', 'menghadiri acara atau persidangan'], 'Business meeting': ['a business meeting', 'mesyuarat perniagaan'] };
    const pp = purp[f.purpose] || purp['Family visit']; const pass = t1(f.passport) ? ' (' + T('passport no. ', 'no. pasport ') + t1(f.passport) + ')' : '';
    const range = f.from && f.to && f.to !== f.from ? T(' from ' + d(f.from) + ' to ' + d(f.to), ' dari ' + d(f.from) + ' hingga ' + d(f.to)) : f.from ? T(' on ' + d(f.from), ' pada ' + d(f.from)) : '';
    p.push(T('I would like to invite ' + t1(f.guest) + pass + (t1(f.rel) ? ', who is ' + dot(f.rel) + ',' : '') + ' to visit ' + dot(f.place) + range + ' for ' + pp[0] + '.', 'Saya ingin menjemput ' + t1(f.guest) + pass + (t1(f.rel) ? ', iaitu ' + dot(f.rel) + ',' : '') + ' melawat ' + dot(f.place) + range + ' untuk ' + pp[1] + '.'));
    if (t1(f.stay)) p.push(T('During the visit, ' + t1(f.guest) + ' will stay ' + dot(f.stay) + '.', 'Sepanjang lawatan, ' + t1(f.guest) + ' akan menginap ' + dot(f.stay) + '.'));
    p.push(f.costs === 'They pay for themselves' ? T('My guest will pay for their own travel and stay.', 'Tetamu saya akan menanggung sendiri kos perjalanan dan penginapan.') : f.costs === 'We share the costs' ? T('We will share the costs of the visit.', 'Kami akan berkongsi kos lawatan ini.') : T('I will pay for their stay during the visit.', 'Saya akan menanggung kos penginapan sepanjang lawatan.'));
    p.push(T('I confirm that the information in this letter is true. Please contact me if you need more details.', 'Saya mengesahkan bahawa maklumat dalam surat ini adalah benar. Sila hubungi saya sekiranya memerlukan maklumat lanjut.'));
  }
  return en ? p : ['Dengan segala hormatnya saya merujuk kepada perkara di atas.', ...p];
}
/** The text printed: the person's own wording if they edited it, otherwise the template. */
export const textOf = (l: Letter): string[] => (t1(l.custom) ? l.custom.split(/\n\s*\n/).map(t1).filter(Boolean) : bodyOf(l));
export const templateText = (l: Letter) => bodyOf(l).join('\n\n');
export const isAnyone = (l: Letter) => !!kindOf(l.kind).anyone && !t1(l.toName) && !t1(l.toOrg) && !t1(l.toTitle) && !t1(l.toAddr);
export const salutation = (l: Letter) => (langOf(l) === 'ms' ? 'Tuan/Puan,' : t1(l.toName) ? 'Dear ' + t1(l.toName) + ',' : isAnyone(l) ? 'To whom it may concern,' : 'Dear Sir or Madam,');
export const closing = (l: Letter) => (langOf(l) === 'ms' ? 'Yang benar,' : t1(l.toName) ? 'Yours sincerely,' : 'Yours faithfully,');

export function letterIssues(l: Letter): string[] {
  const out: string[] = [];
  if (!t1(l.name)) out.push('Type your name.');
  if (!validDate(l.date)) out.push('Choose the date of the letter.');
  if (!t1(l.toName) && !t1(l.toOrg) && !t1(l.toTitle) && !kindOf(l.kind).anyone) out.push('Type who the letter is for: a name, a position or a company.');
  visible(l).filter((d) => d.need && !t1(l.f[d.k]) && d.type !== 'pick').forEach((d) => out.push('Fill in: ' + d.label.toLowerCase() + '.'));
  if (l.kind === 'leave' && l.f.to && validDate(l.f.from) && validDate(l.f.to) && daysBetween(l.f.from, l.f.to) === 0) out.push('The last day of leave is before the first day.');
  return out;
}
/** A copy of the letter for another one like it: same sender, same recipient, new date, wording kept. */
export const copyLetter = (l: Letter): Letter => ({ ...l, id: Date.now() + '-' + (seq++) + Math.random().toString(36).slice(2, 6), date: todayText(), made: Date.now(), f: { ...l.f } });
export const searchLetters = (a: Letter[], q: string) => { const t = q.trim().toLowerCase(); return t ? a.filter((l) => [kindOf(l.kind).n, subjectOf(l), l.toName, l.toOrg, l.name, l.date].join(' ').toLowerCase().includes(t)) : a; };
export const letterFileName = (l: Letter, ext: string) => 'Letter-' + kindOf(l.kind).n.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '-' + (l.name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'me') + '-' + (validDate(l.date) ? l.date : 'date') + '-my-life-export' + ext;
