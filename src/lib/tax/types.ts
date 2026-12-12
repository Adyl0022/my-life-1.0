// Tax Centre: the shapes shared by every country.
// A country is described by a Country Tax Pack (its tax years, categories, limits and official sources). The engine only reads packs,
// so a new country or a new year is added as data, never as an if/else inside the calculations.

/**
 * How much My Life can do for a country and tax year.
 * full: rules for that year were checked against the official source and the calculations are tested.
 * partial: records and some rules work, but part of the rules or calculations are not checked.
 * record: records only (income, documents, receipts). No limits, no eligibility hints, no tax figures.
 * none: not supported yet. Records can still be kept, nothing is calculated.
 */
export type Support = 'full' | 'partial' | 'record' | 'none';
export const SUPPORT_LABEL: Record<Support, string> = { full: 'Fully supported', partial: 'Partially supported', record: 'Record management only', none: 'Not yet supported' };

/** What a category does to the tax. Each country uses its own words, so the label comes from the pack. */
export type Treatment = 'relief' | 'deduction' | 'credit' | 'rebate' | 'allowance';

export type Source = { t: string; url: string };

export type TaxCat = {
  key: string; label: string; treatment: Treatment;
  /** The most that can be claimed in this category, in the country's currency. Left out = no limit shown. */
  limit?: number;
  /** A sub-category counts towards its parent's limit as well as its own. */
  parent?: string;
  /** Categories in one combined group share the group's limit. */
  group?: string;
  /** 'receipt' = built from receipts you keep; 'status' = claimed from your situation (no receipts), shown for information. */
  basis: 'receipt' | 'status' | 'auto';
  note?: string;
  /** Plain words to match a receipt to this category (a suggestion only). */
  hint?: RegExp;
  /** Documents that are usually needed to support a claim. */
  docs?: string[];
};
/** Progressive income tax rules for one year, only filled in when they were checked against the official source. */
export type RateRules = {
  /** Each band: the top of the band (null = no top) and the rate on income inside it. */
  brackets: { upTo: number | null; rate: number }[];
  /** Rebate given when chargeable income is at or under `maxChargeable`. A cliff, not a taper. */
  rebate?: { amount: number; maxChargeable: number };
  verifiedOn: string; source: Source;
};
export type TaxGroup = { key: string; label: string; limit: number; note?: string };

export type TaxYear = {
  /** The id saved on records, e.g. '2025'. */
  id: string;
  /** What people call it in that country, e.g. 'YA 2025', '2025-26'. */
  label: string;
  start: string; end: string; // the income period, YYYY-MM-DD
  status: Support;
  /** Why the year has this status, in one line. */
  why: string;
  ruleVersion: string;
  /** The day the rules for this year were last checked against the sources. Empty = never checked. */
  verifiedOn: string;
  sources: Source[];
  categories: TaxCat[];
  groups: TaxGroup[];
  notes: string[];
  /** Tax rates for a tax estimate. Missing = no estimate for this year. */
  rates?: RateRules;
};

export type IncomeCat = { key: string; label: string; note?: string };

/** The answers a person gives about where they lived and worked in a tax year. Only the parts a country asks for are used. */
export type ResidencyInput = { days?: number; linked182?: boolean; days90AndResident?: boolean; residentAllOf3Prev?: boolean; abroadForWork?: boolean; otherCountryIncome?: boolean; movedThisYear?: boolean; dualResident?: boolean };
export type ResidencyResult = { status: 'resident' | 'nonresident' | 'review' | 'unknown'; basis: string; note: string };

export type CountryPack = {
  cc: string; name: string; currency: string;
  authority: Source;
  /** How the tax year is named and when it starts, in one line for the person. */
  yearRule: string;
  /** Which tax year a date (YYYY-MM-DD) belongs to. */
  yearOf: (date: string) => string;
  /** Builds the tax year for an id, with its rules when they are known. */
  year: (id: string) => TaxYear;
  /** The tax years this pack knows rules for (newest first). Other years are records only. */
  known: string[];
  retention: { text: string; source: Source; verified: string };
  incomeCats: IncomeCat[];
  /** Income document types usual in this country (they are saved in Documents > Tax Records). */
  incomeDocs: string[];
  residency: { questions: (keyof ResidencyInput)[]; decide: (x: ResidencyInput) => ResidencyResult; source?: Source };
  /** Official filing information. Dates are only given here when they were checked. */
  filing: { text: string; source?: Source };
};

/** What an estimate needs besides receipts: reliefs that come from your situation and not from a receipt. */
export type Situation = { spouseNoIncome?: boolean; kidsUnder18?: number; kidsStudying?: number };

/** A person's tax profile for one country (they can have more than one). */
export type TaxProfile = {
  id: string; cc: string;
  residence: string; citizenship?: string;
  displayCur: string;
  kind: 'employee' | 'self' | 'both';
  /** Answers about the person's situation for the tax estimate, per tax year. */
  sit?: Record<string, Situation>;
  /** Residency answers and the result, kept per tax year. */
  res: Record<string, { in: ResidencyInput; out: ResidencyResult }>;
  made: number;
};
export type TaxStore = { profiles: TaxProfile[]; active: string; seenWelcome?: boolean };
export const TAX_EMPTY: TaxStore = { profiles: [], active: '' };
