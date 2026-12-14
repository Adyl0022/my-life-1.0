// Native phones shrink one-line text to fit (adjustsFontSizeToFit). The web version (iPhone) does not, so it cuts the text with "...".
// This gives the web a scale to apply instead. Pure, so it can be tested.
export function fitScale(have: number, need: number, min?: number): number {
  if (!(have > 0) || !(need > 0) || need <= have) return 1;
  const lo = typeof min === 'number' && isFinite(min) ? Math.min(1, Math.max(0.3, min)) : 0.5;
  const s = Math.floor((have / need) * 100 - 1) / 100; // a hair smaller than exact so it never clips by a pixel
  return Math.max(lo, Math.min(1, s));
}
