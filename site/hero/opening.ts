/*
 * How a drawing opens. The part lies over its own drawing and is let out through strokes: level ones, as an engraver
 * cuts them, that begin where it was touched, swell until they meet and run on outwards, each to a point. It closes
 * the same way, back into the hand.
 */

/** From one stroke to the next, and how far it is from a stroke's point to where it is at its full width. */
const PITCH = 5, REACH = 150;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const soft = (k: number) => k * k * (3 - 2 * k);

/** The strokes that are open when it has come `r` from a place in a box `w` by `h`. */
function strokes(w: number, h: number, x: number, y: number, r: number) {
  let d = "";
  const inner = r - REACH;
  for (let at = PITCH / 2, n = 0; at < h + PITCH; at += PITCH, n++) {
    const up = Math.abs(at - y);
    // a hand, not a ruler: no two of them are the same length
    const own = r + 26 * Math.sin(n * 2.4) + 15 * Math.sin(n * 5.7);
    if (up >= own) continue;
    const far = Math.sqrt(own * own - up * up), near = inner > up ? Math.sqrt(inner * inner - up * up) : 0;
    const top: string[] = [], foot: string[] = [];
    for (const side of [-1, 1]) {
      const along = near ? [far, near + (far - near) * 0.66, near + (far - near) * 0.33, near] : [far, far * 0.7, far * 0.4, 0];
      if (side > 0) along.reverse();
      for (const a of along) {
        const half = (PITCH / 2 + 0.3) * soft(clamp((own - Math.hypot(a, up)) / REACH));
        const px = Math.min(w + 1, Math.max(-1, x + side * a)).toFixed(1);
        top.push(`${px} ${(at - half).toFixed(2)}`);
        foot.push(`${px} ${(at + half).toFixed(2)}`);
      }
    }
    d += `M${top.join("L")}L${foot.reverse().join("L")}Z`;
  }
  return d || "M0 0Z";
}

/** Opens or shuts one part. Turned round halfway, it goes back from where it is. */
export class Opening {
  private k = 0;
  private frame = 0;
  private from = { x: 0, y: 0 };
  constructor(private part: HTMLElement, private done: (open: boolean) => void) {}

  /** `at`: where it was touched, in the part's own pixels. */
  go(open: boolean, at?: { x: number; y: number }, calm = false) {
    cancelAnimationFrame(this.frame);
    const el = this.part, w = el.offsetWidth, h = el.offsetHeight;
    if (at && this.k < 0.02) this.from = at;
    const { x, y } = this.from, all = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + REACH + 42;
    const start = this.k, end = open ? 1 : 0, time = calm ? 1 : (open ? 860 : 860) * Math.abs(end - start) ** 0.6 || 1;
    if (open) el.style.visibility = "visible";
    const t0 = performance.now();
    const step = (now: number) => {
      const t = clamp((now - t0) / time);
      // it answers at once, and settles slowly
      const eased = open ? 1 - (1 - t) ** 2.4 : soft(t);
      this.k = start + (end - start) * eased;
      if (t >= 1) {
        el.style.clipPath = open ? "none" : "";
        if (!open) el.style.visibility = "";
        return this.done(open);
      }
      el.style.clipPath = `path('${strokes(w, h, x, y, 34 + (all - 34) * this.k)}')`;
      this.frame = requestAnimationFrame(step);
    };
    step(t0);
  }
  stop() {
    cancelAnimationFrame(this.frame);
  }
}
