// Malaysia (HASiL / LHDN). Year of assessment (YA) = the calendar year the income was earned (the basis year).
// Relief categories and limits for YA 2025 were checked on 9 December 2026 against the HASiL tax relief page, which keeps one table per YA.
// The full YA 2026 list was not on the HASiL portal on that day, so YA 2026 keeps records and categories but shows no limits.
import type { CountryPack, TaxCat, TaxGroup, TaxYear, RateRules, ResidencyInput, ResidencyResult } from '../types';

const HASIL = 'https://www.hasil.gov.my/';
const RELIEF_URL = 'https://www.hasil.gov.my/en/individual/individual-life-cycle/income-declaration/tax-reliefs/';
const REBATE_URL = 'https://www.hasil.gov.my/en/individual/individual-life-cycle/income-declaration/rebates/';
const GIFT_URL = 'https://www.hasil.gov.my/en/individual/individual-life-cycle/income-declaration/donations-gifts/';
const RES_URL = 'https://www.hasil.gov.my/en/individual/individual-life-cycle/residence-status/';
const KEEP_URL = 'https://www.hasil.gov.my/wp-content/uploads/explanatorynotes_m2025_2.pdf';
const FILING_URL = HASIL; // the filing programme is listed on the portal under Forms > Return Form (RF) Filing Programme

// ----- YA 2025: as listed on the HASiL tax relief page (verified 2026-12-09) -----
const C = (key: string, label: string, treatment: TaxCat['treatment'], basis: TaxCat['basis'], limit?: number, extra: Partial<TaxCat> = {}): TaxCat => ({ key, label, treatment, basis, limit, ...extra });
const YA2025: TaxCat[] = [
  // Reliefs from your situation (no receipts), shown for information
  C('individual', 'Individual and dependent relatives', 'relief', 'auto', 9000, { note: 'Given to every resident individual. No receipt needed.' }),
  C('disabled_self', 'Disabled individual', 'relief', 'status', 7000, { note: 'With certification from the Department of Social Welfare.' }),
  C('spouse', 'Husband, wife or alimony to former wife', 'relief', 'status', 4000),
  C('disabled_spouse', 'Disabled husband or wife', 'relief', 'status', 6000),
  C('child', 'Children', 'relief', 'status', undefined, { note: 'RM2,000 a child under 18 or 18+ in pre-university study; RM8,000 for approved diploma or higher study; RM8,000 for a disabled child (plus RM8,000 if 18+ in approved study).' }),
  // Reliefs built from receipts
  C('parents_med', 'Parents: medical treatment, special needs and carer', 'relief', 'receipt', 8000, { hint: /parent|ibu bapa|carer|penjaga/i, docs: ['Receipt', 'Medical certificate of the condition'] }),
  C('parents_exam', 'Parents: complete medical examination', 'relief', 'receipt', 1000, { parent: 'parents_med' }),
  C('disab_equip', 'Basic supporting equipment for a disabled person', 'relief', 'receipt', 6000, { note: 'For yourself, your husband or wife, child or parent.' }),
  C('edu_self', 'Education fees (self)', 'relief', 'receipt', 7000, { hint: /universit|college|kolej|tuition fee|yuran pengajian/i, note: 'Courses at recognised institutions, as listed by HASiL.' }),
  C('edu_upskill', 'Upskilling or self-enhancement course', 'relief', 'receipt', 2000, { parent: 'edu_self', hint: /course|kursus|training|bootcamp/i }),
  C('med_serious', 'Medical: serious diseases and fertility treatment', 'relief', 'receipt', 10000, { group: 'MED', hint: /hospital|clinic|klinik|fertility|ivf/i }),
  C('med_vacc', 'Medical: vaccination', 'relief', 'receipt', 1000, { group: 'MED', parent: 'med_serious', hint: /vaccin|vaksin|immuni/i }),
  C('med_dental', 'Medical: dental examination and treatment', 'relief', 'receipt', 1000, { group: 'MED', parent: 'med_serious', hint: /dental|dentist|pergigian/i }),
  C('med_check', 'Medical: check-ups, tests, mental health consultation, self-monitoring equipment', 'relief', 'receipt', 1000, { group: 'MED', hint: /check.?up|screening|saringan|lab\b|pathlab|psycholog|counsel/i }),
  C('med_child_ld', 'Child (18 and below): learning disability assessment and early intervention', 'relief', 'receipt', 6000, { group: 'MED' }),
  C('lifestyle', 'Lifestyle: books, computer, phone, tablet, internet, skills courses', 'relief', 'receipt', 2500, { hint: /book|buku|popular|mph|kinokuniya|laptop|computer|smartphone|tablet|internet|broadband|unifi|maxis|celcom|digi|time fibre/i }),
  C('sports', 'Lifestyle: sports equipment, facility fees, competitions, gym', 'relief', 'receipt', 1000, { hint: /gym|fitness|sport|decathlon|badminton|futsal|yoga|swim/i }),
  C('breastfeed', 'Breastfeeding equipment (once every 2 years)', 'relief', 'receipt', 1000, { hint: /breast ?pump|pam susu/i }),
  C('childcare', 'Childcare centre or kindergarten fees (child 6 or under)', 'relief', 'receipt', 3000, { hint: /kindergarten|tadika|taska|nursery|childcare|daycare/i }),
  C('sspn', 'SSPN net deposit (deposits less withdrawals)', 'relief', 'receipt', 8000, { hint: /sspn|ptptn/i }),
  C('life_epf', 'Life insurance, EPF and pension', 'relief', 'receipt', 7000, { note: 'Pick one of the two parts below for each receipt.' }),
  C('epf_mand', 'EPF or approved scheme contributions (mandatory)', 'relief', 'receipt', 4000, { parent: 'life_epf', hint: /kwsp|epf/i }),
  C('life_ins', 'Life insurance premiums or voluntary EPF', 'relief', 'receipt', 3000, { parent: 'life_epf', hint: /life insurance|takaful|aia|prudential|great eastern|allianz|etiqa/i }),
  C('prs', 'Private retirement scheme and deferred annuity', 'relief', 'receipt', 3000, { hint: /\bprs\b|private retirement|deferred annuity/i }),
  C('edu_med_ins', 'Education and medical insurance', 'relief', 'receipt', 4000, { hint: /medical card|medical insurance|education insurance/i }),
  C('socso', 'SOCSO contributions', 'relief', 'receipt', 350, { hint: /socso|perkeso/i }),
  C('ev', 'EV charging facilities and food waste composting machine', 'relief', 'receipt', 2500, { hint: /charging|chargepoint|gentari|\bev\b|compost/i }),
  C('housing_500', 'First home loan interest (home up to RM500,000)', 'relief', 'receipt', 7000, { note: 'Sale and purchase agreement from 1 Jan 2025 to 31 Dec 2027.', docs: ['Sale and purchase agreement', 'Loan interest statement'] }),
  C('housing_750', 'First home loan interest (home RM500,001 to RM750,000)', 'relief', 'receipt', 5000, { note: 'Sale and purchase agreement from 1 Jan 2025 to 31 Dec 2027.', docs: ['Sale and purchase agreement', 'Loan interest statement'] }),
  // Deductions from aggregate income (not reliefs)
  C('gift_gov', 'Gift of money to Government, State Government or local authority', 'deduction', 'receipt', undefined, { note: 'Deducted from aggregate income. Keep the official receipt (Kew-38).', docs: ['Official receipt (Kew-38)'] }),
  C('gift_approved', 'Gift of money to an approved institution or organisation', 'deduction', 'receipt', undefined, { hint: /donat|derma|charity|foundation|yayasan|wakaf/i, note: 'Deducted from aggregate income, limited to 10% of aggregate income. Only cash gifts with an approved receipt count.', docs: ['Receipt with the approval reference'] }),
  // Rebates (reduce the tax itself, not the income)
  C('zakat', 'Zakat and fitrah', 'rebate', 'receipt', undefined, { hint: /zakat|fitrah/i, note: 'A rebate, limited to the amount of tax charged. Not a relief.', docs: ['Zakat receipt'] }),
  C('levy_umrah', 'Departure levy for umrah or other religious travel', 'rebate', 'receipt', undefined, { note: 'Limited to two trips.' }),
  C('rebate_400', 'Individual rebate RM400', 'rebate', 'status', 400, { note: 'Only when chargeable income is RM35,000 or less.' }),
];
// Resident individual rates. HASiL's rate page does not print the year on the table, but the YA 2025 navigation page of the portal links to it
// and the bands match the LHDN schedule labelled YA 2023-2025 (checked 2026-12-11). YA 2026 is not published as a table yet, so it has none.
const RATE_URL = 'https://www.hasil.gov.my/en/individual/individual-life-cycle/income-declaration/tax-rate/';
const RATES_2025: RateRules = {
  brackets: [{ upTo: 5000, rate: 0 }, { upTo: 20000, rate: 0.01 }, { upTo: 35000, rate: 0.03 }, { upTo: 50000, rate: 0.06 }, { upTo: 70000, rate: 0.11 }, { upTo: 100000, rate: 0.19 }, { upTo: 400000, rate: 0.25 }, { upTo: 600000, rate: 0.26 }, { upTo: 2000000, rate: 0.28 }, { upTo: null, rate: 0.30 }],
  rebate: { amount: 400, maxChargeable: 35000 }, verifiedOn: '2026-12-11', source: { t: 'HASiL tax rates', url: RATE_URL },
};
const GROUPS_2025: TaxGroup[] = [
  { key: 'MED', label: 'Medical expenses (combined)', limit: 10000, note: 'On the HASiL table the check-up and child learning disability rows have no amount of their own and sit under the RM10,000 medical relief, so they are counted inside it.' },
];

// Categories carried to a year whose official list is not published yet: same names, no limits.
const unverified = (cats: TaxCat[]): TaxCat[] => cats.map((c) => ({ ...c, limit: undefined, note: 'Not yet confirmed for this year on the HASiL portal. ' + (c.note || '') }));

function year(id: string): TaxYear {
  const y = +id;
  const base = { id, label: 'YA ' + id, start: id + '-01-01', end: id + '-12-31', sources: [{ t: 'HASiL tax reliefs', url: RELIEF_URL }, { t: 'HASiL rebates', url: REBATE_URL }, { t: 'HASiL donations and gifts', url: GIFT_URL }] };
  if (y === 2025) return { ...base, status: 'partial', why: 'Relief, rebate and deduction categories and limits checked with HASiL. Tax rates are loaded, so an estimate (not the final tax) can be shown.', ruleVersion: 'MY-YA2025-2', verifiedOn: '2026-12-11', categories: YA2025, groups: GROUPS_2025, rates: RATES_2025, sources: [...base.sources, { t: 'HASiL tax rates', url: RATE_URL }], notes: ['The tax estimate uses the resident rates and the RM400 rebate. It is an estimate only. HASiL works out your real tax.'] };
  if (y === 2026) return { ...base, status: 'partial', why: 'The full YA 2026 relief list was not on the HASiL portal when checked. Records only, limits are not shown.', ruleVersion: 'MY-YA2026-0', verifiedOn: '', categories: unverified(YA2025), groups: [], notes: ['When HASiL publishes the YA 2026 list, the limits will be added in an update.'] };
  return { ...base, status: 'record', why: 'Rules for this year are not loaded. You can keep records.', ruleVersion: 'MY-' + id + '-0', verifiedOn: '', categories: unverified(YA2025), groups: [], notes: [] };
}

// Section 7 of the Income Tax Act 1967: 182 days or more in the basis year is resident under 7(1)(a). The other routes need dates
// and earlier years, so they are only flagged for review here.
function decide(x: ResidencyInput): ResidencyResult {
  const extra = x.dualResident || x.movedThisYear ? ' You said you moved, or that another country may treat you as its resident, so your status may need a closer look.' : '';
  if (x.days == null) return { status: x.dualResident || x.movedThisYear ? 'review' : 'unknown', basis: '', note: x.dualResident || x.movedThisYear ? 'Your tax residency may require further review.' : 'Add the number of days you were in Malaysia.' };
  if (x.days >= 182) return { status: 'resident', basis: 'Section 7(1)(a): 182 days or more in Malaysia in the basis year', note: 'Based on your answers. HASiL decides your status.' + extra };
  if (x.dualResident || x.movedThisYear) return { status: 'review', basis: '', note: 'Your tax residency may require further review.' };
  if (x.linked182 || x.days90AndResident || x.residentAllOf3Prev) return { status: 'review', basis: 'Section 7(1)(b), (c) or (d) may apply', note: 'Your tax residency may require further review. These rules depend on your past years, so check with HASiL.' };
  return { status: 'nonresident', basis: 'Fewer than 182 days and no linked period given', note: 'Likely non-resident on these answers. Your tax residency may require further review.' };
}

export const MY: CountryPack = {
  cc: 'MY', name: 'Malaysia', currency: 'MYR',
  authority: { t: 'Lembaga Hasil Dalam Negeri Malaysia (HASiL)', url: HASIL },
  yearRule: 'Year of assessment (YA) = the calendar year the income was earned, 1 January to 31 December.',
  yearOf: (d) => (/^\d{4}/.test(d) ? d.slice(0, 4) : ''),
  year, known: ['2026', '2025'],
  retention: { text: 'Keep records, working sheets and documents for 7 years after the end of the year the return form is submitted.', source: { t: 'HASiL explanatory notes', url: KEEP_URL }, verified: '2026-12-09' },
  incomeCats: [
    { key: 'employment', label: 'Employment / salary' }, { key: 'business', label: 'Business income' }, { key: 'freelance', label: 'Freelance / self-employed' },
    { key: 'rental', label: 'Rental income' }, { key: 'dividend', label: 'Dividends' }, { key: 'interest', label: 'Interest' }, { key: 'pension', label: 'Pension / retirement' },
    { key: 'foreign', label: 'Foreign income', note: 'How foreign income is treated depends on HASiL rules for the year. Check before filing.' }, { key: 'other', label: 'Other income' },
  ],
  incomeDocs: ['EA form', 'EC form', 'PCB statement', 'Commission statement', 'Business income record', 'Other income document'],
  residency: { questions: ['days', 'linked182', 'days90AndResident', 'residentAllOf3Prev', 'movedThisYear', 'dualResident'], decide, source: { t: 'HASiL residence status', url: RES_URL } },
  filing: { text: 'Filing dates change each year. Check the Return Form (RF) Filing Programme on the HASiL portal (Forms menu).', source: { t: 'HASiL filing programme', url: FILING_URL } },
};

// Receipts saved before the Tax Centre carry a group name. These map each old name to a YA 2025 category.
// A name that covers more than one category maps to the main one and is marked so the person can pick the exact part.
export const MY_LEGACY: Record<string, { key: string; vague?: boolean }> = {
  'Medical and health': { key: 'med_serious', vague: true }, Medical: { key: 'med_serious', vague: true },
  Education: { key: 'edu_self', vague: true }, Lifestyle: { key: 'lifestyle' }, Sports: { key: 'sports' },
  'Parents care and medical': { key: 'parents_med' }, 'Childcare and kindergarten': { key: 'childcare' }, 'Breastfeeding equipment': { key: 'breastfeed' },
  'Life insurance and EPF': { key: 'life_epf', vague: true }, 'Insurance or Takaful': { key: 'life_ins', vague: true }, 'EPF or retirement': { key: 'epf_mand', vague: true },
  'Education and medical insurance': { key: 'edu_med_ins' }, 'Private retirement (PRS)': { key: 'prs' }, 'SSPN savings': { key: 'sspn' }, 'SOCSO and EIS': { key: 'socso' },
  'Housing loan interest': { key: 'housing_500', vague: true }, 'Disabled person equipment': { key: 'disab_equip' }, 'EV charging and composting': { key: 'ev' },
  Donation: { key: 'gift_approved', vague: true }, Zakat: { key: 'zakat' },
};
