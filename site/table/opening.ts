/*
 * How a drawing becomes the thing it is of, and goes back.
 *
 * The part lies over its own drawing, and is let out along the drawing's own lines: the ruled lines of a sky, the grooves
 * of a record, the parallels of a globe. Each takes on its colour where it is touched, swells until it meets the next,
 * and runs on outwards to a point. Under a hand that only passes there is a spot of it, which goes along. Under one that
 * stays it runs on to the edges, and when the hand has gone it draws back to where that went.
 *
 * All of it is one number, how far it has come, and that is always on its way to another. So it can be turned round at
 * any moment, and never jumps.
 */

/** How the lines of a drawing run, in the part's own pixels: level ones, rings about a point, or the parallels of a ball leaning towards you. */
export type Grain =
  | { as: "ruled"; pitch: number; first: number }
  | { as: "rings"; pitch: number; first: number; x: number; y: number }
  | { as: "ball"; lines: number; lean: number; r: number; x: number; y: number };
export type Point = { x: number; y: number };

/** From the point of a stroke to where it is at its full width. */
const REACH = 150;
/** How far off the edge of a part its shadow falls. */
const SHADOW = 4;
/** Under a hand that passes. */
const SPOT = 92;
const soft = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** What a stroke is written with. A path is thousands of numbers, sixty times a second: put together from as many little texts, they are what fills a phone's memory. So it is written into one piece of it, and read out as one. */
const page = new Uint8Array(1 << 17), reader = new TextDecoder();
let end = 0;
const letter = (l: string) => void (page[end++] = l.charCodeAt(0));
/** A number, to a tenth, with a space after it. */
function put(v: number) {
  let t = Math.round(v * 10);
  if (t < 0) { page[end++] = 45; t = -t; }
  const whole = (t / 10) | 0;
  for (let size = whole >= 1000 ? 1000 : whole >= 100 ? 100 : whole >= 10 ? 10 : 1; size >= 1; size = (size / 10) | 0) page[end++] = 48 + (((whole / size) | 0) % 10);
  if (t % 10) { page[end++] = 46; page[end++] = 48 + (t % 10); }
  page[end++] = 32;
}

/** Drawn by a hand and not a machine: no two of them are as long. */
const uneven = (n: number) => 26 * Math.sin(n * 2.4) + 15 * Math.sin(n * 5.7);
const LONGEST = 41;

/** The height of line `n` of a drawing where it crosses `x`. */
function lineOf(g: Exclude<Grain, { as: "rings" }>) {
  if (g.as === "ruled") return (n: number) => g.first + n * g.pitch;
  const step = Math.PI / g.lines, lean = (g.lean * Math.PI) / 180, last = Math.floor((Math.PI - lean) / step) - 1;
  // it goes round as far as it can be seen from here, and then straight on, off the ball
  const rings = Array.from({ length: last + 1 }, (_, n) => {
    const lat = Math.PI / 2 - (n + 0.5) * step, edge = Math.min(1, Math.max(0, -Math.tan(lat) * Math.tan(lean)));
    return { y: g.y - g.r * Math.sin(lat) * Math.cos(lean), wide: g.r * Math.cos(lat), most: Math.sqrt(1 - edge * edge) };
  });
  return (n: number, x: number) => {
    // over the pole and under the ball there are more, side by side
    const m = Math.min(last, Math.max(0, n)), { y, wide, most } = rings[m], k = Math.min(Math.abs(x - g.x) / wide, most);
    return y + wide * Math.sin(lean) * Math.sqrt(1 - k * k) + (n - m) * 10;
  };
}

/** Works out what is open when it has come `r` from a place in a part `w` by `h`: a round of it whole, and strokes out of that, along the lines of the drawing. */
export function cutter(g: Grain) {
  const line = g.as === "rings" ? null : lineOf(g);
  // the stops along a stroke, and the edge of it that is written last
  const stops = new Float64Array(400), foot = new Float64Array(800);
  return (w: number, h: number, { x, y }: Point, r: number) => {
    // a small spot has a short edge
    const small = Math.min(1, r / 300), reach = Math.min(REACH, r * 0.72), whole = Math.max(0, r - reach - LONGEST * small);
    end = 0;
    if (whole) {
      letter("M"); put(x - whole); put(y);
      for (const to of [x + whole, x - whole]) { letter("A"); put(whole); put(whole); put(0); put(0); put(1); put(to); put(y); }
      letter("Z");
    }
    /** Where the two edges of the stroke are, so far along it: `at` fills this in. */
    const edge = [0, 0, 0, 0];
    /**
     * One stroke, either way from the hand: from its point to where it is as wide as it gets, and on into the round.
     * `along` says how far along the line it is to a distance from the hand. `at` says where its edges are there, when it
     * is so much of its full width: where two meet they lie a little over each other, or the drawing would show between them.
     */
    const stroke = (own: number, step: number, along: (q: number, side: number) => number, at: (a: number, side: number, half: (off: number) => number) => void) => {
      const half = (off: number) => 0.52 * soft((own - off) / reach);
      for (const side of [-1, 1]) {
        const far = along(own, side), near = along(own - reach, side), root = Math.min(near, along(whole - 14, side));
        if (far <= root) continue;
        let n = 0;
        stops[n++] = far;
        // one that bends is bent where its neighbours are, so that they fit
        if (g.as === "ball") for (let a = far - ((((x + side * far) * side) % step) + step) % step; a > root; a -= step) { if (a < far) stops[n++] = a; }
        else {
          const many = Math.max(5, Math.ceil((far - near) / step));
          for (let i = 1; i <= many; i++) stops[n++] = far + (near - far) * (i / many);
          if (g.as === "rings") for (let a = near - step; a > root; a -= step) stops[n++] = a;
        }
        stops[n++] = root;
        // all of them the same way round
        for (let i = 0; i < n; i++) {
          at(stops[side > 0 ? n - 1 - i : i], side, half);
          letter(i ? "L" : "M"); put(edge[0]); put(edge[1]);
          foot[i * 2] = edge[2]; foot[i * 2 + 1] = edge[3];
        }
        for (let i = n - 1; i >= 0; i--) { letter("L"); put(foot[i * 2]); put(foot[i * 2 + 1]); }
        letter("Z");
      }
    };

    if (g.as === "rings") {
      const off = Math.max(0.5, Math.hypot(x - g.x, y - g.y)), to = Math.atan2(y - g.y, x - g.x), most = Math.hypot(Math.max(g.x, w - g.x), Math.max(g.y, h - g.y)) + SHADOW;
      for (let n = 0, ring = g.first; ring < most; n++, ring += g.pitch) {
        const own = r + uneven(n) * small;
        if (Math.abs(ring - off) >= own) continue;
        stroke(own, 1.3 / Math.sqrt(ring), (q) => (q <= 0 ? 0 : Math.acos(Math.min(1, Math.max(-1, (ring * ring + off * off - q * q) / (2 * ring * off))))), (a, side, half) => {
          const wide = g.pitch * half(Math.sqrt(ring * ring + off * off - 2 * ring * off * Math.cos(a))), c = Math.cos(to + side * a), s = Math.sin(to + side * a);
          edge[0] = g.x + c * (ring + wide); edge[1] = g.y + s * (ring + wide); edge[2] = g.x + c * (ring - wide); edge[3] = g.y + s * (ring - wide);
        });
      }
    } else for (let n = g.as === "ball" ? -24 : 0; n < 400; n++) {
      const here = line!(n, x);
      if (here < -12) continue;
      if (here > h + 12) break;
      const own = r + uneven(n) * small;
      if (Math.abs(here - y) >= own) continue;
      const along = (q: number, side: number) => {
        if (q <= Math.abs(here - y)) return 0;
        if (g.as === "ruled") return Math.sqrt(q * q - (here - y) ** 2);
        // a line that bends: go and look
        let [a, b] = [0, q];
        for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (Math.hypot(m, line!(n, x + side * m) - y) > q) b = m; else a = m; }
        return a;
      };
      stroke(own, g.as === "ball" ? 18 : 999, along, (a, side, half) => {
        const px = x + side * a, py = line!(n, px), q = half(Math.hypot(a, py - y));
        edge[0] = edge[2] = px; edge[1] = py - (py - line!(n - 1, px)) * q; edge[3] = py + (line!(n + 1, px) - py) * q;
      });
    }
    return end ? reader.decode(page.subarray(0, end)) : "M0 0Z";
  };
}

/**
 * One part over its drawing. Its element lies in a case of its own: while nobody is near, the case is shut (data-asleep),
 * and the part takes itself to be out of sight. Then it stops drawing, and after a while gives its graphics back. Somebody
 * who has the page read to them doesn't notice.
 */
export class Opening {
  /** How far it has come, and where from. */
  private r = 0;
  private from: Point = { x: 0, y: 0 };
  private hand: Point = { x: 0, y: 0 };
  private doing: "shut" | "spot" | "open" = "shut";
  private slow = 265;
  private frame = 0;
  private last = 0;
  private ready = false;
  private calm = false;
  private nap = 0;
  private cut: ReturnType<typeof cutter>;

  /** `said`: it is a drawing again. `came`: there is something under the drawing now. */
  constructor(private part: HTMLElement, grain: Grain, private said: () => void, private came: () => void) {
    this.cut = cutter(grain);
    // graphics that were given back have to be there again before anybody sees them
    part.addEventListener("webglcontextlost", this.lost, true);
    part.addEventListener("webglcontextrestored", this.found, true);
  }
  close() {
    this.stop();
    clearTimeout(this.nap);
    this.part.removeEventListener("webglcontextlost", this.lost, true);
    this.part.removeEventListener("webglcontextrestored", this.found, true);
  }
  private lost = () => this.has(false);
  private found = () => void requestAnimationFrame(() => this.has(true));

  /** There is something finished under the drawing, or there isn't any more. */
  has(finished: boolean, calm = this.calm) {
    this.ready = finished;
    this.calm = calm;
    if (!finished) {
      this.stop();
      this.r = 0;
      return this.show();
    }
    if (this.doing !== "shut") this.start();
    this.came();
  }
  /** Somebody is near, or will be: awake, and for so long after. */
  stir(ms = 1500) {
    clearTimeout(this.nap);
    this.part.parentElement!.removeAttribute("data-asleep");
    this.nap = window.setTimeout(() => { if (this.r <= 0 && this.doing === "shut") this.part.parentElement?.setAttribute("data-asleep", ""); }, ms);
  }
  /** A hand has come over it. It answers in the same moment. */
  over(hand: Point) {
    this.hand = hand;
    if (this.doing === "shut") this.doing = "spot";
    this.start();
  }
  follow(hand: Point) {
    this.hand = hand;
  }
  /** The hand stays: all of it. `slow`: how long it takes over it, for one that is there to be watched. */
  open(slow = 265) {
    this.doing = "open";
    this.slow = slow;
    this.start();
  }
  /** The hand has gone, that way. */
  shut(hand: Point) {
    if (this.doing === "shut") return;
    this.doing = "shut";
    this.hand = hand;
    // all of it is open, so nobody sees where it is measured from
    if (this.r >= this.full()) { this.from = { ...hand }; this.r = this.full(); }
    this.start();
  }
  /** Out of sight already, so nobody has to see it go. */
  drop() {
    this.doing = "shut";
    this.has(false);
  }
  /** Some of it is there already. */
  get isLive() {
    return this.r > 0;
  }

  private stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
  /** How far it has to come until there is nothing left to open. */
  private full() {
    const { x, y } = this.from;
    return Math.hypot(Math.max(x, this.part.offsetWidth - x) + SHADOW, Math.max(y, this.part.offsetHeight - y) + SHADOW) + REACH + LONGEST;
  }
  private start() {
    this.stir();
    if (!this.ready) return;
    if (this.calm) {
      // nothing runs or grows: the one is there, and then the other
      this.stop();
      const open = this.doing !== "shut";
      if (open === this.r > 0) return;
      this.r = open ? this.full() : 0;
      this.show();
      if (!open) this.said();
      return;
    }
    if (this.r <= 0 && this.doing === "shut") return;
    if (this.r <= 0) { this.r = 30; this.from = { ...this.hand }; }
    if (this.frame) return;
    this.last = performance.now();
    this.show();
    this.frame = requestAnimationFrame(this.step);
  }
  private step = (now: number) => {
    const ms = Math.min(50, Math.max(0, now - this.last));
    this.last = now;
    // it keeps to the hand while it is a spot, and is only drawn after it when it is larger
    const near = 1 - Math.exp(-ms / (this.r < 140 ? 22 : 190));
    this.from.x += (this.hand.x - this.from.x) * near;
    this.from.y += (this.hand.y - this.from.y) * near;
    // at once, and then slowly. A hand that comes back while it is going finds it where it is
    const full = this.full(), [to, slow] = { open: [full * 1.05, this.slow], spot: [Math.max(SPOT, this.r), 46], shut: [-80, 205] }[this.doing];
    this.r += (to - this.r) * (1 - Math.exp(-ms / slow));
    this.frame = 0;
    if (this.doing === "open" && this.r >= full) this.r = full;
    else if (this.doing === "shut" && this.r < 8) this.r = 0;
    else this.frame = requestAnimationFrame(this.step);
    this.show();
    if (this.r > 0) return;
    this.stir();
    this.said();
  };
  private show() {
    const { part, r } = this, open = r > 0 && r >= this.full();
    part.style.clipPath = r <= 0 ? "" : open ? "none" : `path("${this.cut(part.offsetWidth, part.offsetHeight, this.from, r)}")`;
    part.toggleAttribute("data-live", r > 0);
  }
}
