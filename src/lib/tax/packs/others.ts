// United States, United Kingdom, Singapore, Australia and Canada: record management only.
// The tax year, the tax authority and how long to keep records were checked on the official sites on 9 December 2026.
// No tax rates, categories or limits are included: those were not checked, so nothing is calculated and no eligibility is suggested.
import type { CountryPack, TaxYear, ResidencyResult, IncomeCat } from '../types';

const INCOME: IncomeCat[] = [
  { key: 'employment', label: 'Employment / salary' }, { key: 'business', label: 'Business income' }, { key: 'freelance', label: 'Freelance / self-employed' },
  { key: 'rental', label: 'Rental income' }, { key: 'investment', label: 'Investment income' }, { key: 'dividend', label: 'Dividends' }, { key: 'interest', label: 'Interest' },
  { key: 'capital', label: 'Capital gains' }, { key: 'pension', label: 'Pension / retirement' }, { key: 'foreign', label: 'Foreign income' }, { key: 'other', label: 'Other income' },
];
// Residency rules differ by country and were not loaded, so the answer is always to check with the tax authority.
const review = (name: string) => (): ResidencyResult => ({ status: 'review', basis: '', note: 'Residency rules for ' + name + ' are not loaded in My Life yet. Your tax residency may require further review with the tax authority.' });
const p2 = (n: number) => String(n).padStart(2, '0');

/** A tax year that runs from a fixed day and month. `labelOf` names it, `startYearOf` says which calendar year the income starts in. */
function recordYear(id: string, label: string, start: string, end: string, sources: { t: string; url: string }[]): TaxYear {
  return { id, label, start, end, status: 'record', why: 'Record management only: tax rules for this country are not loaded.', ruleVersion: 'REC-1', verifiedOn: '2026-12-09', sources, categories: [], groups: [], notes: [] };
}
/** Years that start on a day other than 1 January: the year id is the calendar year it starts in. */
const splitYearOf = (m: number, d: number) => (date: string) => { if (!/^\d{4}-\d{2}-\d{2}/.test(date)) return ''; const y = +date.slice(0, 4), mm = +date.slice(5, 7), dd = +date.slice(8, 10); return String(mm > m || (mm === m && dd >= d) ? y : y - 1); };
const calYearOf = (date: string) => (/^\d{4}/.test(date) ? date.slice(0, 4) : '');

const IRS = { t: 'Internal Revenue Service (IRS)', url: 'https://www.irs.gov/' };
export const US: CountryPack = {
  cc: 'US', name: 'United States', currency: 'USD', authority: IRS,
  yearRule: 'Most individual returns cover the calendar year, 1 January to 31 December.',
  yearOf: calYearOf, known: [],
  year: (id) => recordYear(id, id, id + '-01-01', id + '-12-31', [{ t: 'IRS: accounting periods', url: 'https://apps.irs.gov/app/IPAR/resources/help/AccountingPeriod.html' }]),
  retention: { text: 'Generally keep records for 3 years from filing; longer in some cases (for example 6 or 7 years). Check the IRS page for your case.', source: { t: 'IRS: how long should I keep records', url: 'https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records' }, verified: '2026-12-09' },
  incomeCats: INCOME, incomeDocs: ['Form W-2', 'Form 1099', 'Tax return', 'Other income document'],
  residency: { questions: ['otherCountryIncome', 'movedThisYear', 'dualResident'], decide: review('the United States') },
  filing: { text: 'Check irs.gov for this year\'s filing dates.', source: IRS },
};

const HMRC = { t: 'HM Revenue and Customs (HMRC)', url: 'https://www.gov.uk/government/organisations/hm-revenue-customs' };
export const GB: CountryPack = {
  cc: 'GB', name: 'United Kingdom', currency: 'GBP', authority: HMRC,
  yearRule: 'The tax year runs from 6 April to 5 April. "2025-26" means 6 April 2025 to 5 April 2026.',
  yearOf: splitYearOf(4, 6), known: [],
  year: (id) => { const y = +id; return recordYear(id, y + '-' + p2((y + 1) % 100), y + '-04-06', (y + 1) + '-04-05', [{ t: 'GOV.UK: business records if you are self-employed', url: 'https://www.gov.uk/self-employed-records/how-long-to' }]); },
  retention: { text: 'If your Self Assessment return is sent on time, keep records for at least 22 months after the end of the tax year; longer if you are self-employed.', source: { t: 'GOV.UK: keeping your pay and tax records', url: 'https://www.gov.uk/keeping-your-pay-tax-records/how-long-to-keep-your-records' }, verified: '2026-12-09' },
  incomeCats: INCOME, incomeDocs: ['P60', 'P45', 'P11D', 'Tax return', 'Other income document'],
  residency: { questions: ['days', 'otherCountryIncome', 'movedThisYear', 'dualResident'], decide: review('the United Kingdom') },
  filing: { text: 'Check GOV.UK for Self Assessment deadlines.', source: { t: 'GOV.UK: Self Assessment deadlines', url: 'https://www.gov.uk/self-assessment-tax-returns/deadlines' } },
};

const IRAS = { t: 'Inland Revenue Authority of Singapore (IRAS)', url: 'https://www.iras.gov.sg/' };
export const SG: CountryPack = {
  cc: 'SG', name: 'Singapore', currency: 'SGD', authority: IRAS,
  yearRule: 'Year of Assessment (YA) covers income of the year before: YA 2026 = income from 1 January to 31 December 2025.',
  // A date belongs to the YA after its calendar year.
  yearOf: (date) => (/^\d{4}/.test(date) ? String(+date.slice(0, 4) + 1) : ''), known: [],
  year: (id) => { const y = +id; return recordYear(id, 'YA ' + id, (y - 1) + '-01-01', (y - 1) + '-12-31', [{ t: 'IRAS: keeping proper records', url: 'https://www.iras.gov.sg/IRASHome/Individuals/Locals/Learning-the-basics/Keeping-Proper-Records/' }]); },
  retention: { text: 'Keep records of income and claims for 5 years.', source: { t: 'IRAS: keeping proper records', url: 'https://www.iras.gov.sg/irashome/Individuals/Locals/Learning-the-basics/Keeping-Proper-Records/' }, verified: '2026-12-09' },
  incomeCats: INCOME, incomeDocs: ['Form IR8A', 'Payslip', 'CPF statement', 'Tax return', 'Other income document'],
  residency: { questions: ['days', 'otherCountryIncome', 'movedThisYear', 'dualResident'], decide: review('Singapore') },
  filing: { text: 'Check IRAS for this year\'s filing dates.', source: IRAS },
};

const ATO = { t: 'Australian Taxation Office (ATO)', url: 'https://www.ato.gov.au/' };
export const AU: CountryPack = {
  cc: 'AU', name: 'Australia', currency: 'AUD', authority: ATO,
  yearRule: 'The income year runs from 1 July to 30 June. "2025-26" means 1 July 2025 to 30 June 2026.',
  yearOf: splitYearOf(7, 1), known: [],
  year: (id) => { const y = +id; return recordYear(id, y + '-' + p2((y + 1) % 100), y + '-07-01', (y + 1) + '-06-30', [{ t: 'ATO: tax in Australia', url: 'https://www.ato.gov.au/myGov_taxinAustralia' }]); },
  retention: { text: 'Keep written evidence for 5 years from the date you lodge your tax return (longer in some cases).', source: { t: 'ATO: records you need to keep', url: 'https://ato.gov.au/Individuals/Income-deductions-offsets-and-records/Records-you-need-to-keep' }, verified: '2026-12-09' },
  incomeCats: INCOME, incomeDocs: ['Income statement', 'Payment summary', 'Tax return', 'Other income document'],
  residency: { questions: ['days', 'otherCountryIncome', 'movedThisYear', 'dualResident'], decide: review('Australia') },
  filing: { text: 'Check the ATO for this year\'s lodgment dates.', source: ATO },
};

const CRA = { t: 'Canada Revenue Agency (CRA)', url: 'https://www.canada.ca/en/revenue-agency.html' };
export const CA: CountryPack = {
  cc: 'CA', name: 'Canada', currency: 'CAD', authority: CRA,
  yearRule: 'For individuals the tax year is the calendar year, 1 January to 31 December.',
  yearOf: calYearOf, known: [],
  year: (id) => recordYear(id, id, id + '-01-01', id + '-12-31', [{ t: 'CRA: keeping records', url: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/keeping-records/where-keep-your-records-long-request-permission-destroy-them-early.html' }]),
  retention: { text: 'Keep tax documents and records for at least six years.', source: { t: 'CRA: how long to keep income tax records', url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/long-should-you-keep-your-income-tax-records.html' }, verified: '2026-12-09' },
  incomeCats: INCOME, incomeDocs: ['T4 slip', 'T5 slip', 'Notice of assessment', 'Tax return', 'Other income document'],
  residency: { questions: ['days', 'otherCountryIncome', 'movedThisYear', 'dualResident'], decide: review('Canada') },
  filing: { text: 'Check canada.ca for this year\'s filing dates.', source: CRA },
};

/** Any other country: records can be kept, nothing is calculated, and the tax year is taken as the calendar year (the person can change it on each record). */
export function genericPack(cc: string, name: string, currency: string): CountryPack {
  return {
    cc, name, currency, authority: { t: 'Your country\'s tax authority', url: '' },
    yearRule: 'Not loaded for this country. Records use the calendar year; check your tax authority.',
    yearOf: calYearOf, known: [],
    year: (id) => ({ id, label: id, start: id + '-01-01', end: id + '-12-31', status: 'none', why: 'This country is not supported yet. You can keep records, nothing is calculated.', ruleVersion: 'NONE', verifiedOn: '', sources: [], categories: [], groups: [], notes: [] }),
    retention: { text: 'Not loaded for this country. Check how long your tax authority asks you to keep records.', source: { t: '', url: '' }, verified: '' },
    incomeCats: INCOME, incomeDocs: ['Income statement', 'Tax return', 'Tax withholding record', 'Other income document'],
    residency: { questions: ['otherCountryIncome', 'movedThisYear', 'dualResident'], decide: review(name) },
    filing: { text: 'Check your tax authority for filing dates.' },
  };
}
