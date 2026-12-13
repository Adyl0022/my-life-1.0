// Which signature to use (pure, so it can be tested without the app).
export type MySign = { uri?: string; cleared?: boolean };
/** The signature to use: the shared one, unless it was removed; otherwise the first old one found (this company first, then the others, then Letters). */
export const pickSign = (st: MySign | null | undefined, legacy: string[]): string => (st && st.cleared ? '' : (st && st.uri) || legacy.find((u) => !!u) || '');
