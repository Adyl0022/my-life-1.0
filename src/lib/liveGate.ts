let startedAt = 0;
/** The working card calls this when it appears. */
export const markWorkStart = () => { startedAt = Date.now(); };
/** Waits until the working card has been on screen long enough to be seen. Call it after the work, before showing the result or the share sheet. */
export const holdAnim = async (min = 6500) => { const d = Date.now() - startedAt; if (startedAt && d < min) await new Promise((r) => setTimeout(r, min - d)); };
