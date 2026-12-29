// The writing speed of Numinals: it starts gently, quickens while much is waiting and never jumps. It goes by time, not by ticks, so a busy phone does not stutter.
export function pace(p: { at: number; v: number }, len: number, dt: number, over = true) {
  const left = len - p.at; const want = over ? Math.max(70, left / 0.6) : Math.min(260, Math.max(9, left / 1.1));
  p.v += (want - p.v) * Math.min(1, dt * 5); p.at = Math.min(len, p.at + p.v * dt);
}
