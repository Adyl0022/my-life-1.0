// My Documents: the 15 categories, what each one asks for, and how old documents map into them.
// A category is a set of record types plus the boxes that fit them. Nothing is stored per category except the answers,
// so a new category (or a custom one) never needs a new table. Old documents keep their data; they are only shown in a category.
import { validDate, type Doc } from './documents';
import { regionCountry } from './region';

// Record types of Tax Records. Malaysia keeps its own names; every other country gets general ones.
const TAX_MY = ['EA form', 'EC form', 'PCB statement'];
const TAX_GEN = ['Income statement', 'Tax return', 'Tax withholding record'];
const TAX_ALL = ['Commission statement', 'Business income record', 'Other income document'];
const INC = [...TAX_MY, ...TAX_GEN, ...TAX_ALL];
const TAXID = [...TAX_MY, ...TAX_GEN];
const taxKinds = (): string[] => (regionCountry().cc === 'MY' ? [...TAX_MY, ...TAX_ALL, 'Receipt'] : [...TAX_GEN, ...TAX_ALL, 'Receipt']);

export type FieldKind = 't' | 'd' | 's' | 'c' | 'm' | 'n' | 'l'; // text, date, choose one, choose or type, money, number, long text
export type Field = { k: string; l: string; t: FieldKind; o?: string[]; ph?: string; for?: string[] };
export type Section = { h: string; fs: Field[] };
export type Cat = {
  key: string; name: string; group: 'default' | 'special' | 'extra'; icon: string; c: string; legacy: string; desc: string; blurb: string;
  kinds: string[]; num?: { l: string; secret?: boolean; max?: number }; exp: { mode: 'none' | 'optional' | 'req'; label: string }; remind: string;
  sections: Section[]; protect?: boolean; sensitive?: string; pages?: string[]; cardsOnly?: boolean;
};

const T = (k: string, l: string, ph?: string, f?: string[]): Field => ({ k, l, t: 't', ph, for: f });
const D = (k: string, l: string, f?: string[]): Field => ({ k, l, t: 'd', for: f });
const S = (k: string, l: string, o: string[], f?: string[]): Field => ({ k, l, t: 's', o, for: f });
const C = (k: string, l: string, o: string[], f?: string[]): Field => ({ k, l, t: 'c', o, for: f });
const M = (k: string, l: string, f?: string[]): Field => ({ k, l, t: 'm', for: f });
const N = (k: string, l: string, f?: string[]): Field => ({ k, l, t: 'n', for: f });
const L = (k: string, l: string, ph?: string, f?: string[]): Field => ({ k, l, t: 'l', ph, for: f });

const STATUS = ['Active', 'Expired', 'Renewed', 'Archived'];
const CUR = ['MYR', 'SGD', 'USD', 'EUR', 'GBP', 'IDR', 'THB', 'AUD'];
const FREQ = ['Monthly', 'Quarterly', 'Half-yearly', 'Yearly', 'One-time'];

export const CATS: Cat[] = [
  {
    key: 'idcard', name: 'ID Card', group: 'default', icon: 'mykad', c: '#b794ff', legacy: 'mykad', desc: 'Identity cards for you and your family', blurb: 'National and other identity cards',
    kinds: ['National ID card / MyKad', 'Temporary ID', 'Other government ID', 'Other identity document'], num: { l: 'Identification number', secret: true, max: 40 }, exp: { mode: 'optional', label: 'Card expiry' }, remind: '3m', pages: ['Front', 'Back'], sensitive: 'Your identification number is hidden until you tap Show.',
    sections: [
      { h: 'IDENTITY', fs: [T('name', 'Full name'), T('nat', 'Nationality'), D('dob', 'Date of birth'), S('gender', 'Gender (only if it is on the card)', ['Male', 'Female']), L('addr', 'Address')] },
      { h: 'CARD', fs: [T('auth', 'Issuing authority'), D('issue', 'Issue date'), S('status', 'Card status', STATUS)] },
    ],
  },
  {
    key: 'passport', name: 'Passport', group: 'default', icon: 'passport', c: '#8ea8ff', legacy: 'passport', desc: 'Passports and travel identity', blurb: 'Passports and their expiry',
    kinds: ['Passport'], num: { l: 'Passport number', secret: true, max: 20 }, exp: { mode: 'req', label: 'Passport expiry' }, remind: '6m', pages: ['Photo page', 'Other page'], sensitive: 'Your passport number is hidden until you tap Show.',
    sections: [
      { h: 'PASSPORT', fs: [T('name', 'Full name'), S('ptype', 'Passport type', ['Ordinary', 'Official', 'Diplomatic', 'Emergency', 'Other']), T('nat', 'Nationality'), T('country', 'Issuing country'), T('auth', 'Issuing authority'), D('dob', 'Date of birth'), S('gender', 'Gender', ['Male', 'Female'])] },
      { h: 'DATES AND PLACE', fs: [D('issue', 'Issue date'), T('place', 'Place of issue'), S('status', 'Passport status', STATUS)] },
    ],
  },
  {
    key: 'driving', name: 'Driving License', group: 'default', icon: 'car', c: '#7df0c6', legacy: 'permit', desc: 'Driving licences and driving credentials', blurb: 'Licences, classes and renewal',
    kinds: ['Driving licence', 'Competent driving licence (CDL)', 'Other driving credential'], num: { l: 'Licence number', secret: false, max: 30 }, exp: { mode: 'req', label: 'Licence expiry' }, remind: '3m', pages: ['Front', 'Back'],
    sections: [
      { h: 'LICENCE HOLDER', fs: [T('name', 'Full name'), T('idno', 'Identification number (optional)'), T('country', 'Issuing country'), T('auth', 'Issuing authority')] },
      { h: 'LICENCE DETAILS', fs: [C('ltype', 'Licence type', ['Full', 'Probationary', 'Learner', 'Other']), C('lclass', 'Licence class', ['B2', 'B', 'B1', 'D', 'DA', 'E', 'A']), S('status', 'Licence status', ['Active', 'Suspended', 'Expired', 'Renewed']), D('issue', 'Issue date'), D('renew', 'Renewal date')] },
    ],
  },
  {
    key: 'birth', name: 'Birth & Family', group: 'default', icon: 'gift', c: '#ffb3c6', legacy: 'certificate', desc: 'Birth, marriage and other civil records', blurb: 'Birth, marriage and family papers',
    kinds: ['Birth certificate', 'Marriage certificate', 'Divorce certificate', 'Adoption certificate', 'Death certificate', 'Other family document'], num: { l: 'Reference number (optional)', secret: true, max: 40 }, exp: { mode: 'none', label: '' }, remind: 'off', sensitive: 'Family papers stay on your phone and in your own account only.',
    sections: [
      { h: 'DOCUMENT', fs: [T('auth', 'Issuing authority'), T('country', 'Issuing country'), T('placeReg', 'Place of registration'), D('regDate', 'Registration date'), D('issue', 'Issue date')] },
      { h: 'PERSON', fs: [T('person', 'Person named in the document'), T('related', 'Related family member'), C('rel', 'Relationship to me', ['Myself', 'Spouse', 'Child', 'Father', 'Mother', 'Sibling', 'Other']), D('dob', 'Date of birth'), T('parents', "Parents' names", undefined, ['Birth certificate', 'Adoption certificate'])] },
      { h: 'STATUS', fs: [S('status', 'Document status', ['Valid', 'Archived'])] },
    ],
  },
  {
    key: 'visa', name: 'Visa & Residency', group: 'default', icon: 'permit', c: '#ffd24a', legacy: 'permit', desc: 'Visas, permits and residency', blurb: 'Visas, permits and passes',
    kinds: ['Tourist visa', 'Student visa', 'Work visa', 'Residence permit', 'Permanent residence', 'Work permit', 'Employment pass', 'Dependant pass', 'Other immigration document'], num: { l: 'Visa or permit number', secret: true, max: 40 }, exp: { mode: 'req', label: 'Expiry date' }, remind: '3m', sensitive: 'The visa number is hidden until you tap Show.',
    sections: [
      { h: 'HOLDER', fs: [T('name', 'Full name'), T('passNo', 'Passport number (optional)'), T('nat', 'Nationality'), T('resCountry', 'Country of residence')] },
      { h: 'VISA OR PERMIT', fs: [T('country', 'Issuing country'), T('auth', 'Issuing authority'), T('sponsor', 'Employer or sponsor'), T('purpose', 'Purpose of stay'), S('status', 'Visa status', ['Applied', 'Approved', 'Active', 'Expired', 'Renewed'])] },
      { h: 'DATES', fs: [D('applied', 'Application date'), D('approved', 'Approval date'), D('issue', 'Issue date'), D('from', 'Valid from'), D('renew', 'Renewal date')] },
    ],
  },
  {
    key: 'warranty', name: 'Warranty', group: 'special', icon: 'warranty', c: '#7df0c6', legacy: 'warranty', desc: 'Product warranties and proof of purchase', blurb: 'How long things are covered',
    kinds: ['Electronics', 'Home appliance', 'Gadget', 'Furniture', 'Other product'], num: { l: 'Serial number (optional)', max: 40 }, exp: { mode: 'req', label: 'Warranty ends' }, remind: '1m', pages: ['Receipt', 'Warranty card', 'Product photo', 'Invoice'],
    sections: [
      { h: 'PRODUCT', fs: [T('brand', 'Brand'), T('model', 'Model'), L('desc', 'Product description')] },
      { h: 'PURCHASE', fs: [D('pdate', 'Purchase date'), M('price', 'Purchase price (optional)'), T('store', 'Store or seller'), T('order', 'Order number (optional)'), T('provider', 'Warranty provider')] },
      { h: 'WARRANTY', fs: [C('wtype', 'Warranty type', ['Manufacturer', 'Extended', 'Store', 'Other']), T('wdur', 'Warranty duration', 'e.g. 2 years'), D('wstart', 'Warranty start date'), S('status', 'Warranty status', ['Active', 'Expired', 'Claimed', 'Archived']), L('claim', 'Claim information'), L('service', 'Repair and service history')] },
    ],
  },
  {
    key: 'tax', name: 'Tax Records', group: 'special', icon: 'money', c: '#ffd593', legacy: 'other', desc: 'Income papers and receipts for each tax year', blurb: 'Income records and receipts by year',
    get kinds(): string[] { return taxKinds(); }, exp: { mode: 'none', label: '' }, remind: 'off', sensitive: 'A receipt is only a record. Whether it counts for relief is for you to check against the official rules of that tax year. The Relief summary above adds up your receipts by group, and it is only a record.',
    sections: [
      { h: 'TAX YEAR', fs: [T('year', 'Tax year', 'e.g. 2026')] },
      { h: 'INCOME', fs: [T('payer', 'Employer or payer', undefined, INC), T('tin', 'Tax identification number', undefined, TAXID), M('gross', 'Gross income', INC), M('pcb', 'Tax deducted', TAXID), D('docDate', 'Document date', INC)] },
      { h: 'RECEIPT', fs: [T('merchant', 'Merchant name', undefined, ['Receipt']), T('receiptNo', 'Receipt number (optional)', undefined, ['Receipt']), D('pdate', 'Purchase date', ['Receipt']), M('amount', 'Amount', ['Receipt']), C('cur', 'Currency', CUR, ['Receipt']), C('relief', 'Relief or deduction group', [], ['Receipt']), S('elig', 'Eligibility', ['Not checked yet', 'I checked, it qualifies', 'I checked, it does not qualify', 'Needs professional review'], ['Receipt']), C('taxCat', 'Exact tax category (optional, for Tax Centre)', [], ['Receipt'])] },
      { h: 'COUNTRY AND CURRENCY (OPTIONAL)', fs: [C('incCat', 'Income type', [], INC), T('taxCc', 'Tax country (2 letters, e.g. MY)', 'Leave empty for your app country'), T('srcCc', 'Income from which country (2 letters)', 'e.g. SG', INC), T('fxRate', 'Exchange rate you used (1 unit = ? in your tax currency)', 'e.g. 3.45'), D('fxDate', 'Date of that rate'), T('fxSrc', 'Where the rate is from', 'e.g. Bank Negara Malaysia')] },
    ],
  },
  {
    key: 'insurance', name: 'Insurance & Protection', group: 'special', icon: 'insurance', c: '#ffd24a', legacy: 'insurance', desc: 'Insurance and Takaful policies', blurb: 'Policies, premiums and claims',
    kinds: ['Life insurance', 'Medical insurance', 'Health insurance', 'Motor insurance', 'Home insurance', 'Travel insurance', 'Personal accident insurance', 'Family protection', 'Takaful policy', 'Insurance card', 'Other protection policy'], num: { l: 'Policy number', max: 40 }, exp: { mode: 'optional', label: 'Expiry date' }, remind: '1m', pages: ['Policy', 'Payment receipt', 'Other file'],
    sections: [
      { h: 'POLICY', fs: [T('provider', 'Insurance or Takaful provider'), T('holder', 'Policyholder'), T('insured', 'Insured person'), T('benef', 'Beneficiary (optional)'), T('agent', 'Agent or contact (optional)'), S('status', 'Policy status', ['Active', 'Lapsed', 'Expired', 'Renewed', 'Cancelled'])] },
      { h: 'COVERAGE', fs: [L('cover', 'Coverage description'), M('sum', 'Sum insured'), M('covAmt', 'Coverage amount'), M('premium', 'Premium amount'), C('freq', 'Payment frequency', FREQ), C('cur', 'Currency', CUR)] },
      { h: 'DATES', fs: [D('start', 'Start date'), D('renew', 'Renewal date')] },
      { h: 'CLAIM', fs: [T('claimRef', 'Claim reference'), D('claimDate', 'Claim date'), S('claimStatus', 'Claim status', ['None', 'Submitted', 'In progress', 'Approved', 'Rejected', 'Paid']), M('claimAmt', 'Claim amount (optional)')] },
    ],
  },
  {
    key: 'property', name: 'Property & Home', group: 'special', icon: 'house', c: '#b794ff', legacy: 'property', desc: 'Property ownership and home papers', blurb: 'Title, address and home papers',
    kinds: ['House', 'Apartment or condominium', 'Land', 'Rental property', 'Other property record'], num: { l: 'Unit or lot number', max: 40 }, exp: { mode: 'optional', label: 'Tenancy or important end date' }, remind: '3m', pages: ['Title deed', 'Agreement', 'Other file'],
    sections: [
      { h: 'PROPERTY', fs: [L('addr', 'Full address'), T('postcode', 'Postal code'), T('city', 'City'), T('state', 'State'), T('country', 'Country'), L('desc', 'Property description')] },
      { h: 'OWNERSHIP', fs: [T('ownerName', 'Owner name'), C('ownType', 'Ownership type', ['Sole', 'Joint', 'Company', 'Other']), N('ownPct', 'Ownership percentage'), T('coowners', 'Co-owners'), D('acquired', 'Acquisition date')] },
      { h: 'FINANCIAL', fs: [M('price', 'Purchase price (optional)'), M('value', 'Property value (optional)'), T('financier', 'Financing provider (optional)'), T('loanRef', 'Loan reference (optional)')] },
    ],
  },
  {
    key: 'medical', name: 'Medical & Health', group: 'special', icon: 'heart', c: '#ff9aa9', legacy: 'other', desc: 'Health papers for you and your family', blurb: 'Reports, prescriptions and vaccines',
    kinds: ['Medical report', 'Laboratory report', 'Vaccination record', 'Prescription', 'Hospital discharge summary', 'Medical certificate', 'Dental record', 'Health screening', 'Health card', 'Other medical document'], num: { l: 'Reference number (optional)', secret: true, max: 40 }, exp: { mode: 'optional', label: 'Follow-up date' }, remind: '1w', sensitive: 'This keeps your papers in order. It is not a medical record system, and results are only what you type in.',
    sections: [
      { h: 'PATIENT', fs: [T('patient', 'Patient name'), C('rel', 'Relationship to me', ['Myself', 'Spouse', 'Child', 'Father', 'Mother', 'Sibling', 'Other']), D('dob', 'Date of birth')] },
      { h: 'DOCUMENT', fs: [T('place', 'Hospital or clinic'), T('doctor', 'Doctor or provider (optional)'), D('visit', 'Visit date'), D('docDate', 'Document date')] },
      { h: 'DETAILS', fs: [L('summary', 'Report summary (optional)'), T('test', 'Test name', undefined, ['Laboratory report', 'Health screening']), L('results', 'Results (what the paper says)', undefined, ['Laboratory report', 'Health screening']), L('meds', 'Prescribed medication', undefined, ['Prescription', 'Hospital discharge summary'])] },
    ],
  },
  {
    key: 'employment', name: 'Employment & Income', group: 'special', icon: 'agreement', c: '#8ea8ff', legacy: 'agreement', desc: 'Contracts, letters and salary slips', blurb: 'Contracts, letters and pay slips',
    kinds: ['Employment contract', 'Offer letter', 'Appointment letter', 'Salary slip', 'Resignation letter', 'Promotion letter', 'Employment confirmation', 'Income statement', 'Commission statement', 'Employee ID card', 'Other employment document'], num: { l: 'Employee ID (optional)', max: 30 }, exp: { mode: 'optional', label: 'Contract end date' }, remind: '1m',
    sections: [
      { h: 'EMPLOYMENT', fs: [T('employer', 'Employer name'), T('reg', 'Company registration number (optional)'), T('employee', 'Employee name'), T('job', 'Job title'), T('dept', 'Department'), C('etype', 'Employment type', ['Permanent', 'Contract', 'Part-time', 'Intern', 'Freelance']), S('estatus', 'Employment status', ['Active', 'Ended', 'Resigned'])] },
      { h: 'DATES', fs: [D('start', 'Start date'), D('resign', 'Resignation date')] },
      { h: 'INCOME', fs: [M('salary', 'Salary amount (optional)'), C('freq', 'Payment frequency', FREQ), C('cur', 'Currency', CUR), T('period', 'Income period', 'e.g. March 2026')] },
      { h: 'DOCUMENT', fs: [D('issue', 'Issue date'), T('issuer', 'Issuing person or department')] },
    ],
  },
  {
    key: 'education', name: 'Education & Certificates', group: 'special', icon: 'certificate', c: '#ffb3c6', legacy: 'certificate', desc: 'Certificates, transcripts and credentials', blurb: 'Certificates and CIDB cards',
    kinds: ['Academic certificate', 'Diploma', 'Degree', 'Transcript', 'Professional certificate', 'Training certificate', 'Skills certificate', 'CIDB Green Card', 'Competency card', 'Student card', 'Licence or other credential'], num: { l: 'Certificate number', max: 40 }, exp: { mode: 'optional', label: 'Expiry date' }, remind: '3m', pages: ['Certificate', 'Other file'],
    sections: [
      { h: 'QUALIFICATION', fs: [T('name', 'Name on card', undefined, ['CIDB Green Card', 'Competency card', 'Student card']), T('inst', 'Institution or issuing organisation'), T('field', 'Field of study'), T('award', 'Awarding body'), T('country', 'Country'), C('level', 'Qualification level', ['Certificate', 'Diploma', 'Degree', 'Master', 'Doctorate', 'Other'])] },
      { h: 'DATES', fs: [D('studyStart', 'Study start date'), D('done', 'Completion date'), D('issue', 'Issue date')] },
      { h: 'PROFESSIONAL', fs: [T('proCat', 'Professional category'), T('member', 'Membership or registration number'), T('comp', 'Competency level'), S('verified', 'Verification status', ['Not verified', 'Pending', 'Verified'])] },
    ],
  },
  {
    key: 'financial', name: 'Financial & Banking', group: 'special', icon: 'bank', c: '#ffb3c6', legacy: 'bank', desc: 'Bank, card and loan papers', blurb: 'Cards, statements and loans',
    kinds: ['Bank account document', 'Debit card', 'Credit card', 'Bank statement', 'Loan document', 'Financing agreement', 'Fixed deposit document', 'Other financial record'], num: { l: 'Account or card reference (last 4 digits only)', secret: true, max: 20 }, exp: { mode: 'optional', label: 'Card expiry' }, remind: '1m', sensitive: 'Never type a CVV or a full card number. Only the last 4 digits are needed, and they stay hidden until you tap Show.', pages: ['Front', 'Back', 'Other file'],
    sections: [
      { h: 'BANK', fs: [T('bank', 'Bank name'), C('acct', 'Account type', ['Savings', 'Current', 'Fixed deposit', 'Credit card', 'Loan', 'Other']), T('nick', 'Nickname'), T('holder', 'Account holder'), C('cur', 'Currency', CUR), T('country', 'Country')] },
      { h: 'CARD', fs: [C('ctype', 'Card network', ['Visa', 'Mastercard', 'Amex', 'Discover', 'UnionPay', 'JCB', 'Diners Club', 'RuPay', 'Mir', 'Troy', 'Maestro', 'MyDebit'], ['Debit card', 'Credit card']), S('cstatus', 'Card status', ['Active', 'Blocked', 'Expired', 'Replaced'], ['Debit card', 'Credit card'])] },
      { h: 'AGREEMENT', fs: [T('loanRef', 'Loan or financing reference', undefined, ['Loan document', 'Financing agreement']), D('agree', 'Agreement date', ['Loan document', 'Financing agreement', 'Fixed deposit document']), D('maturity', 'Maturity date', ['Loan document', 'Financing agreement', 'Fixed deposit document']), D('renew', 'Renewal date', ['Fixed deposit document', 'Financing agreement'])] },
    ],
  },
  {
    key: 'address', name: 'Proof of Address', group: 'special', icon: 'house', c: '#7df0c6', legacy: 'other', desc: 'Bills and letters that prove where you live', blurb: 'Bills and address letters',
    kinds: ['Utility bill', 'Electricity bill', 'Water bill', 'Internet bill', 'Telephone bill', 'Bank statement (address proof)', 'Rental confirmation', 'Official address letter', 'Other address evidence'], num: { l: 'Account reference (optional)', secret: true, max: 30 }, exp: { mode: 'optional', label: 'Valid until' }, remind: '1m',
    sections: [
      { h: 'ADDRESS', fs: [T('name', 'Full name'), T('unit', 'Unit or house number'), T('street', 'Street'), T('city', 'City'), T('state', 'State'), T('postcode', 'Postal code'), T('country', 'Country')] },
      { h: 'DOCUMENT', fs: [T('org', 'Issuing organisation'), D('issue', 'Issue date'), T('period', 'Billing period', 'e.g. March 2026')] },
    ],
  },
  {
    key: 'legal', name: 'Legal Documents', group: 'special', icon: 'agreement', c: '#b794ff', legacy: 'agreement', desc: 'Contracts, agreements and legal papers', blurb: 'Contracts, wills and notices', protect: true,
    kinds: ['Contract', 'Agreement', 'Power of attorney', 'Court document', 'Affidavit', 'Legal notice', 'Will', 'Statutory declaration', 'Other legal record'], num: { l: 'Reference number', max: 40 }, exp: { mode: 'optional', label: 'Expiry date' }, remind: '1m', sensitive: 'This only keeps your papers. It is not legal advice. Take care before you delete the original.',
    sections: [
      { h: 'DOCUMENT', fs: [T('auth', 'Issuing authority'), T('juris', 'Jurisdiction'), T('country', 'Country'), D('docDate', 'Document date'), S('status', 'Legal status', ['Draft', 'Active', 'Ended', 'Archived'])] },
      { h: 'PARTIES', fs: [T('first', 'First party'), T('second', 'Second party'), T('others', 'Other parties'), T('rep', 'Legal representative (optional)')] },
      { h: 'DATES', fs: [D('effective', 'Effective date'), D('end', 'End date'), D('review', 'Review date')] },
      { h: 'RELATED', fs: [T('related', 'Related records')] },
    ],
  },
  // Not part of the 15: only shown when an older paper needs a home, so nothing is lost.
  { key: 'members', name: 'Member Cards', group: 'extra', icon: 'member', c: '#ff8fab', legacy: 'member', desc: 'Shop and member cards', blurb: 'Shop and member cards', kinds: ['Member card'], num: { l: 'Card number (optional)', secret: true, max: 40 }, exp: { mode: 'optional', label: 'Expiry date' }, remind: '1m', sections: [{ h: 'CARD', fs: [T('org', 'Shop or club'), T('name', 'Name on card'), T('tier', 'Level or tier (optional)', 'e.g. Gold, Silver, Premium')] }] },
  { key: 'otherpapers', name: 'Other Papers', group: 'extra', icon: 'other', c: '#8ea8ff', legacy: 'other', desc: 'Papers that fit nowhere else', blurb: 'Papers that fit nowhere else', kinds: ['Paper'], num: { l: 'Number (optional)', max: 40 }, exp: { mode: 'optional', label: 'Expiry date' }, remind: '3m', sections: [{ h: 'PAPER', fs: [T('org', 'Issued by')] }] },
];

// ---- Custom categories: a name, an icon, a short note and a few simple boxes ----
export type CustomField = { k: string; l: string; t: 't' | 'd' | 'm' };
export type CustomCat = { id: number; name: string; icon: string; desc: string; fields: CustomField[] };
export type CatStore = { custom: CustomCat[]; hidden: string[]; order: string[]; next: number; home?: string[]; ren?: Record<string, { name?: string; icon?: string }> };
export const EMPTY_CATS: CatStore = { custom: [], hidden: [], order: [], next: 1 };
export const HOME_DEFAULT = ['idcard', 'passport', 'driving'];
export const CUSTOM_ICONS = ['other', 'bag', 'house', 'car', 'bank', 'bulb', 'tool', 'gift', 'cal', 'chart', 'money', 'play'];
export const MAX_CUSTOM_FIELDS = 6;

export const customAsCat = (c: CustomCat): Cat => ({
  key: 'c' + c.id, name: c.name, group: 'extra', icon: c.icon, c: '#8ea8ff', legacy: 'other', desc: c.desc || 'Your own category', blurb: c.desc || 'Your own category', kinds: ['Record'],
  num: { l: 'Reference number (optional)', max: 40 }, exp: { mode: 'optional', label: 'Expiry date' }, remind: '3m',
  sections: c.fields.length ? [{ h: 'DETAILS', fs: c.fields.map((f): Field => ({ k: f.k, l: f.l, t: f.t === 'd' ? 'd' : f.t === 'm' ? 'm' : 't' })) }] : [],
});
// Built-in categories can be renamed or given another icon. Only the name and icon change, never the boxes inside.
export const allCats = (st: CatStore | null | undefined): Cat[] => { const r = (st && st.ren) || {}; return [...CATS.map((c) => (r[c.key] ? { ...c, name: r[c.key].name || c.name, icon: r[c.key].icon || c.icon } : c)), ...((st && st.custom) || []).map(customAsCat)]; };
export const isCustomKey = (k: string) => /^c\d+$/.test(k);

/** Which category an older paper belongs to. Nothing is changed in the saved data; this is only used to show it. */
const LEGACY: Record<string, string> = { passport: 'passport', mykad: 'idcard', idother: 'idcard', cidb: 'education', permit: 'visa', bank: 'financial', member: 'members', warranty: 'warranty', insurance: 'insurance', agreement: 'legal', certificate: 'education', property: 'property', other: 'otherpapers' };
export const catKeyOf = (d: Doc): string => d.cat || LEGACY[d.type] || 'otherpapers';
export const findCat = (cats: Cat[], key: string): Cat => cats.find((c) => c.key === key) || (cats.find((c) => c.key === 'otherpapers') as Cat);
// An older Bank card (saved before kinds existed) is a card, so it shows as a Debit card in the wallet instead of a plain bank paper.
export const kindOf = (d: Doc, c: Cat): string => (d.kind && c.kinds.includes(d.kind) ? d.kind : !d.kind && d.type === 'bank' && c.key === 'financial' ? 'Debit card' : c.kinds[0]);
/** Old papers keep their old type name as the record type, so they still read as before. */
export const legacyKindLabel = (d: Doc): string => ({ passport: 'Passport', mykad: 'MyKad', idother: 'Other ID', cidb: 'CIDB', permit: 'Permit', bank: 'Bank card', member: 'Member card', warranty: 'Warranty', insurance: 'Insurance', agreement: 'Agreement', certificate: 'Certificate', property: 'Property', other: 'Paper' } as Record<string, string>)[d.type] || 'Paper';

// ---- Checking what was typed ----
export const fieldProblem = (f: Field, v: string): string => {
  const x = (v || '').trim(); if (!x) return '';
  if (f.t === 'd') return validDate(x) ? '' : 'Please pick a valid date.';
  if (f.t === 'm') return /^\d{1,12}(\.\d{1,2})?$/.test(x.replace(/,/g, '')) ? '' : 'Not a valid number. Use digits only, like 1200 or 1200.50.';
  if (f.t === 'n') return /^\d{1,3}(\.\d{1,2})?$/.test(x) && +x <= 100 ? '' : 'Not a valid number. Use 0 to 100.';
  if (f.k === 'year') return /^(19|20)\d{2}$/.test(x) ? '' : 'Not a valid year. Use four digits, like 2026.';
  return '';
};
/** A full card or account number must not be kept. */
export const numberProblem = (c: Cat, v: string, kind?: string): string => {
  if (c.key !== 'financial') return '';
  const n = (v.match(/\d/g) || []).length;
  if (n > 8) return 'Please keep only the last 4 digits. Never type a full card number or CVV.';
  // A debit or credit card shows its last 4 digits on the card, so anything else is not valid.
  if ((kind === 'Debit card' || kind === 'Credit card') && n > 0 && n !== 4) return 'Not valid. Type exactly the last 4 digits of the card.';
  return '';
};
export const maskNum = (v: string) => { const s = v.trim(); return s.length <= 4 ? '••••' : '•••• ' + s.slice(-4); };
export const fieldsFor = (c: Cat, kind: string): Section[] => c.sections.map((s) => ({ h: s.h, fs: s.fs.filter((f) => !f.for || f.for.includes(kind)) })).filter((s) => s.fs.length);

// Sections shown in Manage categories. Each category always stays in its own section; your own categories go in My Own.
export const SECTIONS: { k: string; n: string; keys: string[] }[] = [
  { k: 'id', n: 'IDENTITY', keys: ['idcard', 'passport', 'driving', 'birth', 'visa'] },
  { k: 'money', n: 'MONEY', keys: ['tax', 'insurance', 'employment', 'financial'] },
  { k: 'home', n: 'HOME AND HEALTH', keys: ['property', 'medical', 'warranty', 'address'] },
  { k: 'study', n: 'STUDY AND LEGAL', keys: ['education', 'legal'] },
  { k: 'more', n: 'MORE', keys: ['members', 'otherpapers'] },
];
export const sectionOf = (key: string): string => (isCustomKey(key) ? 'own' : (SECTIONS.find((x) => x.keys.includes(key)) || { k: 'more' }).k);
