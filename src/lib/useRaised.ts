// Native apps never use the raised look; the iPhone web version has its own copy (useRaised.web.ts).
export function useRaised(): boolean { return false; }
export const RAISED_STYLE = {} as const;
export function useRaisedStyle(): object { return {}; }
