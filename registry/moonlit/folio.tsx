"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, isValidElement, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./folio.css";

/*
 * Folio: a small stitched pamphlet, read by turning its pages.
 *
 * The spine never moves; the paper does everything. While a leaf is off the
 * table it is cut into narrow strips, and each strip is a rigid piece of a
 * cone whose point sits on the line of the spine. That is the one way a held
 * sheet can bend: it never stretches, the stitched edge stays straight, and a
 * leaf lifted by its corner leans. Where the finger is decides the shape: the
 * strips are solved, every frame, so the point you took hold of stays under it.
 *
 * Let go and the leaf keeps the speed you gave it. Its outer edge drags behind
 * in the air and is the last thing to lie down. Any leaf in flight can be
 * caught again, and several can be in the air at once.
 *
 * At rest every page is ordinary live content: selectable, focusable, in
 * reading order. The strips are copies that exist only while a leaf is moving,
 * and one canvas over them draws the light: shade across the bend, a shadow
 * with a real penumbra, daylight through a window cut in the leaf. Nothing
 * runs at rest.
 *
 * In a narrow space one page fills the width. The pamphlet is still whole: it
 * slides across to bring the facing page into view, and turns when there is
 * none.
 * Reduced motion: pages change with a 120 ms fade.
 */

export type FolioCut = {
  /** Centre of the window, as a share of the page: 0–1 from the outer cover's left and top. */
  x: number;
  y: number;
  /** Radius, as a share of the page's width. */
  r: number;
};

export type FolioPageProps = React.ComponentProps<"div"> & {
  /** Short name of the page, read out when it comes into view. */
  title?: string;
  /** `cover` is heavier: it bends less and turns a little slower. Set it on the front of a leaf. */
  stock?: "text" | "cover";
  /** A round window cut through this leaf. The page underneath shows through it. Set it on the front of a leaf. */
  cut?: FolioCut;
};

/** One page. Lay it out in `cqw`: 1cqw is 1% of the page's width, at any size. */
export function FolioPage({ className, title: _title, stock: _stock, cut: _cut, ...props }: FolioPageProps) {
  return <div data-slot="moon-folio-page-content" className={cn("moon-folio-content", className)} {...props} />;
}

export type FolioProps = Omit<React.ComponentProps<"section">, "onChange"> & {
  /** What this pamphlet is: "Winter catalogue". */
  label: string;
  /** `FolioPage` elements in reading order: cover first, back cover last. An odd count gets a blank before the back cover. */
  children: React.ReactNode;
  /** The page in view, from 1. On a spread, the left one. */
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Width ÷ height of a page. Default 0.72. */
  ratio?: number;
  /** Widest a page may get, in px. Default 380. */
  maxPageWidth?: number;
  /** Previous, position and Next under the pamphlet. Default true. Keep them unless the page has its own. */
  controls?: boolean;
};

/* ------------------------------------------------------------------ paper */

/** Strips per leaf. Enough that the folds between them can't be told from a curve. */
const N = 28;
/** Give at the table: a leaf eases onto it rather than meeting it at an angle. */
const SOFT = 0.16;
/** Furthest a leaf may lean, 0–1 (1 would put the point of the cone on the page's corner). */
const LEAN = 0.62;
/** Viewing distance, in page widths. */
const EYE = 6.4;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** The angle of the paper to the table, held between lying on the right (0) and on the left (π), with a soft meeting at each. */
function onTable(f: number) {
  if (f <= -SOFT) return 0;
  if (f < SOFT) return ((f + SOFT) * (f + SOFT)) / (4 * SOFT);
  const g = Math.PI - f;
  if (g <= -SOFT) return Math.PI;
  if (g < SOFT) return Math.PI - ((g + SOFT) * (g + SOFT)) / (4 * SOFT);
  return f;
}

type Pose = {
  /** Angle of the leaf at its outer edge. */
  edge: number;
  /** How far the edge leads the spine (+ towards the left). This is the hand's curl. */
  curl: number;
  /** How far the edge trails, from air. Bends near the spine. */
  drag: number;
  /** Lean, −LEAN…LEAN: which corner leads, and how much. */
  lean: number;
};

type Mat = Float64Array; // 3 × 4, row major

/** Where every strip of a leaf is, for a pose. Reused between frames. */
class Sheet {
  mats: Mat[] = Array.from({ length: N }, () => new Float64Array(12));
  phi = new Float64Array(N);
  /** u of the fold at the start of strip k, at mid height. */
  u = new Float64Array(N + 1);
  W: number;
  H: number;
  constructor(W: number, H: number) {
    this.W = W;
    this.H = H;
  }

  set({ edge, curl, drag, lean }: Pose) {
    const { W, H, mats, phi, u } = this;
    const sig = lean / (H / 2);
    const umax = W / (1 - Math.abs(lean));
    const spine = edge - curl;
    let prev = 0;
    // strips fan evenly round the point of the cone, so they stay narrow where the page is
    const fan = Math.atan((umax * Math.abs(sig)) * 1.3) || 0;
    for (let k = 0; k <= N; k++) u[k] = fan > 0.02 ? Math.tan((k / N) * fan) / Math.tan(fan) * umax : (k / N) * umax;
    for (let k = 0; k < N; k++) {
      const t = (u[k] + u[k + 1]) / 2 / W;
      // the far corner of a leaning leaf is past the hand, and stays nearly flat
      const bend = Math.pow(t < 1.1 ? t : 1.1 + 0.45 * Math.tanh((t - 1.1) / 0.45), 1.7);
      const f = onTable(spine + curl * bend + drag * (1 - Math.pow(1 - Math.min(t, 1), 2.4)));
      phi[k] = f;
      const ang = f - prev;
      prev = f;
      // turn about the ray through (u, H/2) and the cone's point on the spine
      const ux = u[k];
      const l = Math.hypot(ux * sig, 1);
      const ax = (ux * sig) / l;
      const ay = -1 / l;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const q = 1 - c;
      const r00 = c + q * ax * ax, r01 = q * ax * ay, r02 = s * ay;
      const r11 = c + q * ay * ay, r12 = -s * ax;
      const r20 = -s * ay, r21 = s * ax;
      const py = H / 2;
      const tx = ux - (r00 * ux + r01 * py);
      const ty = py - (r01 * ux + r11 * py);
      const tz = -(r20 * ux + r21 * py);
      const m = mats[k];
      if (k === 0) {
        m[0] = r00; m[1] = r01; m[2] = r02; m[3] = tx;
        m[4] = r01; m[5] = r11; m[6] = r12; m[7] = ty;
        m[8] = r20; m[9] = r21; m[10] = c; m[11] = tz;
      } else {
        const p = mats[k - 1];
        for (let i = 0; i < 12; i += 4) {
          const a = p[i], b = p[i + 1], d = p[i + 2];
          m[i] = a * r00 + b * r01 + d * r20;
          m[i + 1] = a * r01 + b * r11 + d * r21;
          m[i + 2] = a * r02 + b * r12 + d * c;
          m[i + 3] = a * tx + b * ty + d * tz + p[i + 3];
        }
      }
    }
  }

  /** The strip a point of the flat page belongs to. */
  strip(x: number, y: number, lean: number) {
    const uu = x / (1 - (y - this.H / 2) * (lean / (this.H / 2)));
    let k = 0;
    while (k < N - 1 && this.u[k + 1] <= uu) k++;
    return k;
  }

  /** A point of the flat page, in the air: [x, y, z] from the top of the spine. */
  at(k: number, x: number, y: number): [number, number, number] {
    const m = this.mats[k];
    return [m[0] * x + m[1] * y + m[3], m[4] * x + m[5] * y + m[7], m[8] * x + m[9] * y + m[11]];
  }

  /** …and as seen from above. */
  seen(k: number, x: number, y: number): [number, number, number] {
    const [X, Y, Z] = this.at(k, x, y);
    const w = this.W * EYE;
    const f = w / (w - Z);
    const oy = this.H / 2;
    return [X * f, oy + (Y - oy) * f, Z];
  }

  /** The strip's outline on the flat page, cut off at the page's edge. `grow` overlaps neighbours so no gap shows. */
  outline(k: number, lean: number, grow = 0): [number, number][] {
    const { W, H, u } = this;
    const at = (uu: number, y: number) => uu * (1 - ((y - H / 2) * lean) / (H / 2));
    const a = Math.max(0, u[k] - (k ? grow : 0));
    const b = u[k + 1] + grow;
    const pts: [number, number][] = [
      [at(a, 0), 0],
      [at(b, 0), 0],
      [at(b, H), H],
      [at(a, H), H],
    ];
    // clip to x ≤ W
    const out: [number, number][] = [];
    for (let i = 0; i < 4; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % 4];
      if (p[0] <= W) out.push(p);
      if ((p[0] <= W) !== (q[0] <= W)) {
        const t = (W - p[0]) / (q[0] - p[0]);
        out.push([W, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  }
}

/* ---------------------------------------------------------------- binding */

type Hand = {
  /** The point of the page that was taken hold of. */
  gx: number;
  gy: number;
  /** Where the finger is: x across the stage, y down the page. */
  X: number;
  y: number;
  /** From the finger to the held point, if it was taken a little off it. */
  off: number;
  /** Set when a finger swipes on the facing page: the outer edge travels from here, faster than the finger. */
  from: number | null;
  /** The first moments: the paper comes up to the finger instead of jumping to it. */
  grip: number;
  /** Which way the hand is going: 1 left, −1 right. */
  way: number;
  /** Smoothed finger speed, px per ms. */
  vx: number;
  t: number;
};

/** Each strip is two layers, front and back, moved by the same fold; the far one shows only as print coming through. */
type Strip = {
  front: HTMLDivElement;
  back: HTMLDivElement;
  /** Left edge and width of the part of the page this strip needs: each layer is only as big as that. */
  x0: number;
  w: number;
  z: number;
  face: number;
  ghost: number;
  order: number;
  gone: boolean;
  thin: boolean;
};

type Flight = Pose & {
  i: number;
  /** Where it is headed: 0 lies on the right, 1 on the left. */
  dest: 0 | 1;
  /** The side it last lay on: decides which way it curls. */
  from: 0 | 1;
  /** Held slightly open under a resting pointer. */
  lift: number;
  v: number;
  curlV: number;
  dragV: number;
  leanTo: number;
  hand: Hand | null;
  stiff: number;
  sheet: Sheet;
  el: HTMLDivElement;
  strips: Strip[];
  cutLean: number;
};

type Leaf = { front: number; back: number; stock: "text" | "cover"; cut?: FolioCut };

type BindingHost = {
  stage: HTMLElement;
  table: HTMLElement;
  canvas: HTMLCanvasElement;
  pages: () => (HTMLElement | null)[];
  /** Take focus back from a page that has gone. */
  refocus: (onward: boolean) => void;
  /** A new page is in view: its number, from 1. */
  onPage: (page: number) => void;
};

const REST_R = -SOFT;
const REST_L = Math.PI + SOFT;
/** The one light: high, and to the left. */
const LIGHT = (() => {
  const l = Math.hypot(0.52, 0.42, 1);
  return [-0.52 / l, -0.42 / l, 1 / l] as const;
})();
/** Points spread evenly over a round lamp. Many hard shadows, each faint, make one with a true penumbra. */
const lamp = (n: number, radius: number, x: number, y: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996;
    const r = radius * Math.sqrt((i + 0.5) / n);
    return [x + r * Math.cos(a), y + r * Math.sin(a)] as const;
  });
const LAMP = lamp(26, 0.2, 0.3, 0.34); // a shadow falls this far right and down for each px of height
/** …and the room's own soft light, from all round. */
const ROOM = lamp(22, 0.5, 0.04, 0.05);
/** Shadows are drawn this many times smaller and stretched back up, which softens them for nothing. */
const SMALL = 5;

/** Holds the leaves: what lies where, what is in the air, and the light on it. Plain DOM, outside React. */
class Binding {
  leaves: Leaf[] = [];
  /** One page in view at a time. */
  single = false;
  W = 0;
  H = 0;
  stageW = 0;
  /** Leaves lying (or about to lie) on the left. */
  turned = 0;
  /** In a narrow space: is the right page the one in view? */
  right = true;
  /** …and how far the spine is from the middle. */
  cam = 0;
  camV = 0;
  /** A finger sliding the pamphlet across: where the spine was taken from. */
  pan: number | null = null;
  flights: Flight[] = [];
  raf = 0;
  last = 0;
  over = 60;
  nudge = 0;
  nudgeV = 0;
  nudgeTo = 0;
  dark = false;
  stock = "#fff";
  /** Reduced motion: no leaves in the air at all. */
  calm = false;
  /** A phone or a tablet: little memory, and many pixels to each px. */
  spare = false;
  fading = 0;
  shadow: HTMLCanvasElement | null = null;
  host: BindingHost;
  constructor(host: BindingHost) {
    this.host = host;
  }

  /* ---- layout ---- */

  /** The page in view, from 1; on a spread, the left one. */
  page() {
    if (this.single) return this.turned * 2 + (this.right ? 1 : 0);
    return Math.max(1, this.turned * 2);
  }

  /** Lie open at a page, without turning anything. */
  open(page: number) {
    this.turned = Math.floor(clamp(page, 1, this.leaves.length * 2) / 2);
    this.right = page % 2 === 1;
    this.cam = this.camTo();
    this.camV = 0;
  }

  /** Does the next step this way turn a leaf, or only slide to the facing page? */
  turns(way: 1 | -1) {
    return !this.single || (way > 0) === this.right;
  }

  has(way: 1 | -1) {
    if (this.single) return way > 0 ? this.page() < this.leaves.length * 2 : this.page() > 1;
    return way > 0 ? this.turned < this.leaves.length : this.turned > 0;
  }

  /** The leaf the next step this way would turn. */
  next(way: 1 | -1) {
    return way > 0 ? this.turned : this.turned - 1;
  }

  spineX() {
    return Math.floor(this.stageW / 2) + (this.single ? this.cam : this.shift()) + this.nudge;
  }

  camTo() {
    return ((this.right ? -1 : 1) * this.W) / 2;
  }

  /** How far over a leaf is, 0–1. */
  part(i: number) {
    const f = this.flights.find((x) => x.i === i);
    if (!f) return i < this.turned ? 1 : 0;
    return smooth(0, 1, (f.edge + f.drag * 0.5 - f.curl * 0.3) / Math.PI);
  }

  /** Shut, a pamphlet lies in the middle; opening the cover brings the spine there. */
  shift() {
    return (this.W / 2) * (this.part(this.leaves.length - 1) + this.part(0) - 1);
  }

  /** What lies on the table right now. `under`: pages to leave showing beneath, while the new ones fade in over them. */
  lay(under: number[] = []) {
    const pages = this.host.pages();
    const n = this.leaves.length;
    const lo = this.flights.length ? this.flights[0].i : this.turned;
    const hi = this.flights.length ? this.flights[this.flights.length - 1].i + 1 : this.turned;
    const at = new Map<number, string>();
    if (this.leaves[hi]) {
      at.set(this.leaves[hi].front, "top");
      // a window shows whatever is under it
      for (let i = hi; this.leaves[i]?.cut && this.leaves[i + 1]; i++) at.set(this.leaves[i + 1].front, "under");
    }
    if (this.leaves[lo - 1]) {
      at.set(this.leaves[lo - 1].back, "top");
      for (let i = lo - 1; this.leaves[i]?.cut && this.leaves[i - 1]; i--) at.set(this.leaves[i - 1].back, "under");
    }
    // the pages being turned to are read out and focusable at once, though still in the air
    const open = new Set<number>();
    if (this.leaves[this.turned] && (!this.single || this.right)) open.add(this.leaves[this.turned].front);
    if (this.leaves[this.turned - 1] && (!this.single || !this.right)) open.add(this.leaves[this.turned - 1].back);
    for (const p of open) if (at.get(p) !== "top") at.set(p, "air");
    for (const p of under) if (!at.has(p)) at.set(p, "under");
    pages.forEach((el, p) => {
      if (!el) return;
      const v = at.get(p) ?? "off";
      if (el.dataset.at !== v) el.dataset.at = v;
      const inert = !open.has(p);
      if (el.inert === inert) return;
      // focus never goes down with a page that has been turned away
      if (inert && el.contains(document.activeElement)) this.host.refocus(this.has(1));
      el.inert = inert;
    });
    const t = this.host.table;
    t.dataset.left = String(Math.min(lo, 4));
    t.dataset.right = String(Math.min(n - hi, 4));
    t.dataset.view = this.right ? "right" : "left";
    t.toggleAttribute("data-first", !this.has(-1));
    t.toggleAttribute("data-last", !this.has(1));
    // the thread shows only in the fold of the middle sheet
    t.toggleAttribute("data-middle", n % 2 === 0 && lo === n / 2 && hi === n / 2);
    this.place();
  }

  place() {
    this.host.table.style.transform = `translate3d(${this.spineX() - Math.floor(this.stageW / 2)}px, 0, 0)`;
  }

  /* ---- strips ---- */

  build(i: number, side: 0 | 1): Flight {
    const { W, H } = this;
    const leaf = this.leaves[i];
    const pages = this.host.pages();
    const srcF = pages[leaf.front]!.querySelector<HTMLElement>(".moon-folio-face")!;
    const srcB = pages[leaf.back]!.querySelector<HTMLElement>(".moon-folio-face")!;
    const el = document.createElement("div");
    el.className = "moon-folio-leaf";
    el.dataset.leaf = String(i);
    el.setAttribute("aria-hidden", "true");
    el.inert = true;
    const mk = (src: HTMLElement, side: string) => {
      const d = document.createElement("div");
      d.className = "moon-folio-side";
      d.dataset.side = side;
      const c = src.cloneNode(true) as HTMLElement;
      // a copy must not steal a radio group or answer to a label
      for (const x of c.querySelectorAll("[name],[id],[for]")) {
        x.removeAttribute("name");
        if (!x.closest("svg")) x.removeAttribute("id");
        x.removeAttribute("for");
      }
      // the pictures are there from the first frame; one that isn't shown (the night one, by day) stays unfetched
      const own = src.querySelectorAll("img");
      c.querySelectorAll("img").forEach((img, j) => {
        if (!own[j].getClientRects().length) return;
        img.loading = "eager";
        img.decoding = "sync";
      });
      const page = document.createElement("div");
      page.className = "moon-folio-sheet";
      page.append(c);
      d.append(page);
      return d;
    };
    const front = mk(srcF, "right");
    const back = mk(srcB, "left");
    const strips: Strip[] = [];
    const cv = [...srcF.querySelectorAll("canvas")];
    const cvB = [...srcB.querySelectorAll("canvas")];
    for (let k = 0; k < N; k++) {
      const f = k ? (front.cloneNode(true) as HTMLDivElement) : front;
      const b = k ? (back.cloneNode(true) as HTMLDivElement) : back;
      const paint = (from: HTMLCanvasElement[], to: HTMLElement) =>
        [...to.querySelectorAll("canvas")].forEach((c, j) => from[j]?.width && c.getContext("2d")?.drawImage(from[j], 0, 0));
      if (cv.length) paint(cv, f);
      if (cvB.length) paint(cvB, b);
      el.append(f, b);
      strips.push({ front: f, back: b, x0: 0, w: 0, z: -1, face: 0, ghost: -1, order: -1, gone: false, thin: false });
    }
    this.host.table.append(el);
    const heavy = leaf.stock === "cover";
    return {
      i, dest: side, from: side, lift: 0,
      edge: side ? REST_L : REST_R, curl: 0, drag: 0, lean: 0, leanTo: 0,
      v: 0, curlV: 0, dragV: 0, hand: null, stiff: heavy ? 0.5 : 1,
      sheet: new Sheet(W, H), el, strips, cutLean: NaN,
    };
  }

  /** The leaf, off the table: the one already in the air, or a new one. */
  raise(i: number): Flight | null {
    const f = this.flights.find((x) => x.i === i);
    if (f) return f;
    const leaf = this.leaves[i];
    if (!leaf || !this.W) return null;
    // a riffle keeps four in the air, two on a phone; the one nearest to lying down lies down
    if (this.flights.length >= (this.spare ? 2 : 4)) {
      const near = this.flights.filter((x) => !x.hand).sort((a, b) => Math.abs((a.dest ? REST_L : REST_R) - a.edge) - Math.abs((b.dest ? REST_L : REST_R) - b.edge))[0];
      if (near) this.settle(near);
    }
    const made = this.build(i, i < this.turned ? 1 : 0);
    this.flights.push(made);
    this.flights.sort((a, b) => a.i - b.i);
    const css = getComputedStyle(this.host.table);
    this.dark = css.getPropertyValue("--folio-night").trim() === "1";
    this.stock = css.getPropertyValue("--folio-stock").trim();
    this.pose(made);
    this.lay();
    return made;
  }

  settle(f: Flight) {
    f.el.remove();
    this.flights = this.flights.filter((x) => x !== f);
    this.lay();
  }

  /** Put everything down where it is headed, now. */
  drop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const f of this.flights) f.el.remove();
    this.flights = [];
    this.nudge = this.nudgeTo = this.nudgeV = this.camV = 0;
    this.pan = null;
    this.cam = this.camTo();
    this.lay();
    this.clear();
  }

  /* ---- turning ---- */

  /** This is the page now, whatever is still in the air. */
  commit(turned: number, right = this.right) {
    const was = this.page();
    this.turned = turned;
    this.right = right;
    this.lay();
    if (this.page() !== was) this.host.onPage(this.page());
  }

  /** Reduced motion: the next pages fade in over these. */
  swap(page: number) {
    if (page === this.page()) return;
    const was = this.host.pages().flatMap((el, i) => (el?.dataset.at === "top" ? [i] : []));
    const x = this.spineX();
    this.open(page);
    this.lay(this.spineX() === x ? was : []);
    this.host.onPage(this.page());
    this.host.pages().forEach((el, i) => {
      if (el?.dataset.at === "top" && (!was.includes(i) || this.spineX() !== x)) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    });
    window.clearTimeout(this.fading);
    this.fading = window.setTimeout(() => this.lay(), 130);
  }

  /** One page on, or back: turn a leaf as if a hand had flicked it from height y (0–1), or slide to the facing page. */
  flick(way: 1 | -1, y = 0.82) {
    if (!this.has(way)) return this.resist(way);
    if (this.calm || !this.W) return this.swap(this.single ? this.page() + way : Math.max(1, (this.turned + way) * 2));
    if (!this.turns(way)) {
      this.commit(this.turned, way > 0);
      return this.wake();
    }
    const f = this.raise(this.next(way));
    if (!f) return;
    f.hand = null;
    const fresh = f.v === 0 && f.dest === f.from && !f.lift;
    f.lift = 0;
    f.dest = way > 0 ? 1 : 0;
    if (fresh) f.lean = clamp((y - 0.5) * 0.62, -LEAN, LEAN);
    f.v += way * (f.stiff < 1 ? 4.2 : 4.8);
    this.commit(way > 0 ? f.i + 1 : f.i, way < 0);
    this.wake();
  }

  /** A pointer resting on the outer edge: the corner nearest it comes up a little to meet it. */
  peek(way: 1 | -1, y: number | null) {
    if (this.calm) return;
    const i = this.next(way);
    if (y === null) {
      for (const f of this.flights) if (f.lift) f.lift = 0;
      return this.wake();
    }
    if (!this.has(way) || !this.turns(way)) return;
    const busy = this.flights.find((x) => x.i === i);
    if (busy && (!busy.lift || busy.hand)) return;
    const f = busy ?? this.raise(i);
    if (!f) return;
    f.lift = f.stiff < 1 ? 0.34 : 0.42;
    f.leanTo = clamp((y - 0.5) * 0.7, -0.34, 0.34);
    if (!busy) f.lean = f.leanTo;
    this.wake();
  }

  /** Nothing to turn: the whole pamphlet gives a little and comes back. */
  resist(way: 1 | -1) {
    if (this.calm) return;
    this.nudgeV -= way * 190;
    this.wake();
  }

  release(f: Flight, tap: boolean) {
    const h = f.hand;
    if (!h) return;
    const x = this.reach(h) / h.gx;
    f.hand = null;
    if (tap && f.dest === f.from) {
      f.lift = 0.01; // already up: it keeps the lean it was taken with
      return this.flick(f.from ? -1 : 1);
    }
    const thrown = x + (h.vx * 220) / h.gx;
    const dest = Math.abs(h.vx) > 0.28 ? (h.vx < 0 ? 1 : 0) : thrown < 0 ? 1 : 0;
    f.dest = dest;
    f.v = clamp(f.v, -16, 16);
    this.commit(dest ? f.i + 1 : f.i, !dest);
    this.wake();
  }

  /** Where the held point should be, from the spine. */
  reach(h: Hand) {
    return h.from === null ? h.X - this.spineX() + h.off : h.from + (h.X - h.off) * 1.7;
  }

  /** Let go of a slide between facing pages. */
  slide(vx: number) {
    if (this.pan === null) return;
    const moved = this.cam - this.pan;
    this.pan = null;
    this.camV = vx * 1000;
    const way = Math.abs(vx) > 0.28 ? (vx < 0 ? 1 : -1) : Math.abs(moved) > this.W * 0.3 ? (moved < 0 ? 1 : -1) : 0;
    if (way && this.has(way) && !this.turns(way)) this.commit(this.turned, way > 0);
    this.wake();
  }

  /* ---- frame ---- */

  wake() {
    if (this.raf) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  frame = (now: number) => {
    const dt = this.last ? Math.min((now - this.last) / 1000, 1 / 30) : 1 / 60;
    this.last = now;
    const steps = Math.ceil(dt * 240);
    for (let s = 0; s < steps; s++) this.step(dt / steps);
    const done: Flight[] = [];
    let live = false;
    for (const f of this.flights) {
      if (f.hand) this.follow(f, dt);
      const T = f.dest ? REST_L - f.lift : REST_R + f.lift;
      const quiet = !f.hand && (!f.lift || Math.abs(f.leanTo - f.lean) < 0.004) && Math.abs(T - f.edge) < 0.028 && Math.abs(T - f.edge - f.drag) < 0.028 && Math.abs(f.v) < 0.15 && Math.abs(f.dragV) < 0.2 && (!f.lift || (Math.abs(f.v) < 0.01 && Math.abs(T - f.edge) < 0.004));
      // within that much of the table the soft landing leaves a tenth of a pixel to go
      if (quiet && !f.lift && Math.abs(f.curl) < 0.05) done.push(f);
      else if (!quiet) live = true;
      this.pose(f);
    }
    if (Math.abs(this.nudge - this.nudgeTo) > 0.1 || Math.abs(this.nudgeV) > 4) live = true;
    else if (!this.nudgeTo) this.nudge = this.nudgeV = 0;
    if (this.single && this.pan === null) {
      if (Math.abs(this.cam - this.camTo()) > 0.2 || Math.abs(this.camV) > 4) live = true;
      else {
        this.cam = this.camTo();
        this.camV = 0;
      }
    }
    done.forEach((f) => this.settle(f));
    this.place();
    this.light();
    if (live) this.raf = requestAnimationFrame(this.frame);
    else this.raf = 0;
  };

  step(dt: number) {
    const k0 = 520;
    this.nudgeV += (k0 * (this.nudgeTo - this.nudge) - 2 * Math.sqrt(k0) * 0.9 * this.nudgeV) * dt;
    this.nudge += this.nudgeV * dt;
    if (this.single && this.pan === null) {
      // the pamphlet slides under a turning leaf: with the hand while it is held, on its own spring after
      const held = this.flights.find((f) => f.hand);
      const to = held ? this.W * (this.part(held.i) - 0.5) : this.camTo();
      const k = held ? 420 : 30;
      this.camV += (k * (to - this.cam) - 2 * Math.sqrt(k) * this.camV) * dt;
      this.cam += this.camV * dt;
    }
    for (let j = 0; j < this.flights.length; j++) {
      const f = this.flights[j];
      if (f.hand) continue;
      const T = f.dest ? REST_L - f.lift : REST_R + f.lift;
      // the turn itself: a soft spring at critical damping, so it carries the speed it was given
      const k = (f.lift ? 90 : 23) * (f.stiff < 1 ? 0.86 : 1);
      f.v += (k * (T - f.edge) - 2 * Math.sqrt(k) * f.v) * dt;
      f.edge += f.v * dt;
      if (f.lift) f.lean += (f.leanTo - f.lean) * (1 - Math.exp(-dt / 0.12));
      // a leaf can't pass the one before it
      const before = this.flights[j - 1];
      if (before && f.edge > before.edge - 0.05 && !(before.dest && before.edge > Math.PI)) {
        f.edge = Math.min(f.edge, before.edge - 0.05);
        f.v = Math.min(f.v, before.v);
      }
      // the curl a hand gives it, easing out as it stands up
      const up = f.from ? Math.PI - f.edge : f.edge;
      const want = (f.from ? -1 : 1) * 1.6 * f.stiff * smooth(-SOFT, 0.5, up) * (1 - smooth(0.8, 2.4, up));
      const kc = 110;
      f.curlV += (kc * (want - f.curl) - 2 * Math.sqrt(kc) * f.curlV) * dt;
      f.curl += f.curlV * dt;
      this.air(f, f.v, dt);
    }
    // …not even when a hand is pushing the later one
    for (let j = this.flights.length - 1; j > 0; j--) {
      const f = this.flights[j];
      const before = this.flights[j - 1];
      if (f.hand && !before.hand && before.edge < f.edge + 0.05) before.edge = Math.min(REST_L, f.edge + 0.05);
    }
  }

  /** Air: the edge trails the turn, most of all as the leaf comes down on the air beneath it, and is the last thing to lie flat. */
  air(f: Flight, v: number, dt: number) {
    const down = v > 0 ? smooth(1.7, 2.9, f.edge) : smooth(1.7, 2.9, Math.PI - f.edge);
    const want = -Math.sign(v) * clamp(0.3 * (Math.pow(Math.abs(v), 0.72) - 0.12) * (1 + 0.9 * down), 0, 1.2) * f.stiff;
    const k = 105;
    f.dragV += (k * (want - f.drag) - 2 * Math.sqrt(k) * 0.62 * f.dragV) * dt;
    f.drag += f.dragV * dt;
  }

  /** The paper goes where the finger is: solve the turn and the lean so the held point sits under it. */
  follow(f: Flight, dt: number) {
    const h = f.hand!;
    const S = f.sheet;
    h.grip += (1 - h.grip) * (1 - Math.exp(-dt / 0.045));
    const tx = clamp(this.reach(h), -h.gx * 0.997, h.gx * 0.997);
    const p = clamp((1 - tx / h.gx) / 2, 0, 1);
    // thin paper curls most as it leaves the table, and stands up straighter in the middle
    const want = h.way * f.stiff * (1.95 - 0.75 * Math.sin(p * Math.PI));
    const kc = 150;
    const sub = Math.ceil(dt * 240);
    for (let i = 0; i < sub; i++) {
      f.curlV += ((kc * (want - f.curl) - 2 * Math.sqrt(kc) * f.curlV) * dt) / sub;
      f.curl += (f.curlV * dt) / sub;
      this.air(f, f.v * 0.5, dt / sub);
    }
    const pose: Pose = { edge: 0, curl: f.curl, drag: f.drag, lean: f.lean };
    const reach = 1.8 ** 1.7;
    const turnTo = (lean: number) => {
      pose.lean = lean;
      let lo = Math.min(0, f.curl) - Math.abs(f.curl) * reach - 1.4;
      let hi = Math.PI + Math.abs(f.curl) * reach + 1.4;
      let y = 0;
      for (let n = 0; n < 20; n++) {
        pose.edge = (lo + hi) / 2;
        S.set(pose);
        const q = S.seen(S.strip(h.gx, h.gy, lean), h.gx, h.gy);
        y = q[1];
        if (q[0] > tx) lo = pose.edge;
        else hi = pose.edge;
      }
      return y;
    };
    // the lean that puts the held point at the finger's height; reluctant while the leaf is barely off the table
    const shy = 2 + 44 * (1 - smooth(0, 0.09, p)) + 44 * smooth(0.91, 1, p);
    let lo = -LEAN;
    let hi = LEAN;
    for (let n = 0; n < 9; n++) {
      const m = (lo + hi) / 2;
      if (turnTo(m) - h.y - shy * (m / LEAN) > 0) lo = m;
      else hi = m;
    }
    const lean = (lo + hi) / 2;
    turnTo(lean);
    const g = h.grip;
    const edge = f.edge + (pose.edge - f.edge) * g;
    const v = clamp((edge - f.edge) / Math.max(dt, 1 / 240), -30, 30);
    f.v += (v - f.v) * (1 - Math.exp(-dt / 0.05));
    f.edge = edge;
    f.lean += (lean - f.lean) * g;
  }

  /** Move the strips. */
  pose(f: Flight) {
    const S = f.sheet;
    S.set(f);
    const { W, H } = this;
    const eye = W * EYE;
    const oy = H / 2;
    const px = (n: number) => Math.round(n * 100) / 100;
    const recut = Number.isNaN(f.cutLean) || Math.abs(f.cutLean - f.lean) > 0.0015;
    if (recut) f.cutLean = f.lean;
    for (let k = 0; k < N; k++) {
      const s = f.strips[k];
      const m = S.mats[k];
      const e = (v: number) => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(7));
      const col = (a: number, b: number, c: number) => `${e(a)},${e(b - (oy * c) / eye)},0,${e(-c / eye)}`;
      if (recut) {
        const o = S.outline(k, f.lean, 0.6);
        s.gone = o.length < 3;
        s.front.style.display = s.back.style.display = s.gone ? "none" : "";
        if (!s.gone) {
          const x0 = Math.floor(Math.min(...o.map((q) => q[0])) / 8) * 8;
          const x1 = Math.min(W, Math.ceil(Math.max(...o.map((q) => q[0])) / 8) * 8);
          if (s.x0 !== x0 || s.w !== x1 - x0) {
            s.x0 = x0;
            s.w = x1 - x0;
            s.front.style.width = s.back.style.width = `${s.w}px`;
            (s.front.firstChild as HTMLElement).style.left = `${-x0}px`;
            (s.back.firstChild as HTMLElement).style.left = `${x1 - W}px`;
          }
          (s.front.firstChild as HTMLElement).style.clipPath = `polygon(${o.map(([x, y]) => `${px(x)}px ${px(y)}px`).join(",")})`;
          (s.back.firstChild as HTMLElement).style.clipPath = `polygon(${o.map(([x, y]) => `${px(W - x)}px ${px(y)}px`).join(",")})`;
        }
      }
      // the front starts at the strip's inner edge; the back is the same fold read from the other side, so it starts at the outer one
      const put = (x: number, dir: 1 | -1) => {
        const X = m[0] * x + m[3];
        const Y = m[4] * x + m[7];
        const Z = m[8] * x + m[11];
        return `matrix3d(${col(dir * m[0], dir * m[4], dir * m[8])},${col(m[1], m[5], m[9])},0,0,1,0,${e(X)},${e(Y - (oy * Z) / eye)},0,${e(1 - Z / eye)})`;
      };
      s.front.style.transform = put(s.x0, 1);
      s.back.style.transform = put(s.x0 + s.w, -1);
      if (s.gone) continue;
      // which face is towards us, and how much light comes through from the other
      const o = S.outline(k, f.lean);
      if (o.length < 3) continue;
      const pts = o.map(([x, y]) => S.seen(k, x, y));
      let area = 0;
      let high = 0;
      pts.forEach(([x, y, z], j) => {
        const q = pts[(j + 1) % pts.length];
        area += x * q[1] - q[0] * y;
        high += z / pts.length;
      });
      const facing = area >= 0 ? 1 : -1;
      const n = -(m[2] * LIGHT[0] + m[6] * LIGHT[1] + m[10] * LIGHT[2]) * facing; // > 0: lit from behind
      const off = Math.sin(S.phi[k]);
      // seen nearly edge on, a strip has no room for its picture, only crumbs of it: light() draws bare paper there instead
      let flat = 0;
      o.forEach(([x, y], j) => {
        const q = o[(j + 1) % o.length];
        flat += x * q[1] - q[0] * y;
      });
      const thin = Math.abs(area) < flat * 0.11;
      s.thin = thin;
      const ghost = thin ? -2 : Math.round(clamp(0.03 * off + 0.16 * smooth(-0.25, 0.65, n) * off, 0, 0.17) * 200) / 200;
      if (s.face !== facing) {
        s.face = facing;
        s.front.toggleAttribute("data-through", facing < 0);
        s.back.toggleAttribute("data-through", facing > 0);
        s.order = -1;
        s.ghost = -1;
      }
      if (s.ghost !== ghost) {
        s.ghost = ghost;
        const near = facing > 0 ? s.front : s.back;
        const far = facing > 0 ? s.back : s.front;
        near.style.opacity = thin ? "0" : "1";
        far.style.opacity = thin ? "0" : String(ghost);
        near.removeAttribute("data-bare");
        far.toggleAttribute("data-bare", this.spare || ghost === 0);
      }
      s.z = high;
    }
  }

  /** Which leaf, and which strip of it, is on top. */
  stack() {
    // the leaf standing straightest is nearest the eye; on either side of it they lie one under another
    const upright = (f: Flight) => Math.abs(f.sheet.phi.reduce((a, b) => a + b, 0) / N - Math.PI / 2);
    const order = [...this.flights].sort((a, b) => upright(b) - upright(a));
    order.forEach((f, n) => {
      const z = String(10 + n);
      if (f.el.style.zIndex !== z) f.el.style.zIndex = z;
      [...f.strips]
        .sort((a, b) => a.z - b.z)
        .forEach((s, j) => {
          if (s.order === j) return;
          s.order = j;
          s.front.style.zIndex = String(j * 2 + (s.face < 0 ? 1 : 0));
          s.back.style.zIndex = String(j * 2 + (s.face > 0 ? 1 : 0));
        });
    });
    return order;
  }

  clear() {
    this.host.canvas.style.display = "none";
  }

  /** Light and shadow, drawn over the strips. */
  light() {
    const c = this.host.canvas;
    if (!this.flights.length) return this.clear();
    const { H, W } = this;
    const over = this.over;
    const w = this.stageW;
    const h = H + over * 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      c.style.top = `${-over}px`;
    }
    c.style.display = "block";
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(dpr, 0, 0, dpr, this.spineX() * dpr, over * dpr);
    const night = this.dark;
    const dim = night ? "0,0,0" : "44,36,28";
    const order = this.stack();
    if (!this.shadow) this.shadow = document.createElement("canvas");
    const sw = Math.ceil(w / SMALL);
    const sH = Math.ceil(h / SMALL);
    if (this.shadow.width !== sw || this.shadow.height !== sH) {
      this.shadow.width = sw;
      this.shadow.height = sH;
    }
    const sh = this.shadow.getContext("2d");
    if (!sh) return;
    for (const f of order) {
      const S = f.sheet;
      const cut = this.leaves[f.i].cut;
      const rim: { k: number; x: number; y: number }[] = [];
      if (cut)
        for (let j = 0; j < 44; j++) {
          const a = (j / 44) * Math.PI * 2;
          const x = cut.x * W + Math.cos(a) * cut.r * W;
          const y = cut.y * H + Math.sin(a) * cut.r * W;
          rim.push({ k: S.strip(x, y, f.lean), x, y });
        }
      // height, for how much shadow there is to cast
      let top = 0;
      for (let k = 0; k < N; k++) top = Math.max(top, f.strips[k].z);
      const rise = smooth(0, W * 0.12, top);

      if (rise > 0.001) {
        const quads = f.strips.map((_, k) => S.outline(k, f.lean, 0.5).map(([x, y]) => S.at(k, x, y))).filter((q) => q.length > 2);
        const ring = rim.map((r) => S.at(r.k, r.x, r.y));
        // height counts for less the higher it gets, so a standing leaf doesn't throw its shadow across the room
        const down = ([x, y, z]: [number, number, number], dx: number, dy: number): [number, number] => {
          const q = z / (1 + z / 420) + 1.5;
          return [x + q * dx, y + q * dy];
        };
        const cast = (dx: number, dy: number) => {
          if (ring.length) {
            // light comes through the window
            sh.save();
            sh.beginPath();
            sh.rect(-3000, -3000, 6000, 6000);
            ring.forEach((p, i) => {
              const [x, y] = down(p, dx, dy);
              if (i) sh.lineTo(x, y);
              else sh.moveTo(x, y);
            });
            sh.closePath();
            sh.clip("evenodd");
          }
          sh.beginPath();
          for (const q of quads) {
            const pts = q.map((p) => down(p, dx, dy));
            let area = 0;
            pts.forEach(([x, y], i) => {
              const n = pts[(i + 1) % pts.length];
              area += x * n[1] - n[0] * y;
            });
            // every strip wound the same way, so a leaf folded over itself still casts one shadow
            if (area < 0) pts.reverse();
            pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
            sh.closePath();
          }
          sh.fill();
          if (ring.length) sh.restore();
        };
        for (const [pts, strength] of [
          [LAMP, night ? 0.6 : 0.2],
          [ROOM, night ? 0.36 : 0.1],
        ] as const) {
          sh.setTransform(1, 0, 0, 1, 0, 0);
          sh.clearRect(0, 0, this.shadow.width, this.shadow.height);
          sh.setTransform(1 / SMALL, 0, 0, 1 / SMALL, this.spineX() / SMALL, over / SMALL);
          sh.fillStyle = `rgba(${dim},${1 / pts.length})`;
          for (const [dx, dy] of pts) cast(dx, dy);
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.globalAlpha = strength * rise;
          g.imageSmoothingQuality = "high";
          g.drawImage(this.shadow, 0, 0, this.shadow.width * SMALL * dpr, this.shadow.height * SMALL * dpr);
          g.globalAlpha = 1;
          g.setTransform(dpr, 0, 0, dpr, this.spineX() * dpr, over * dpr);
        }
      }

      const hole = rim.map((r) => S.seen(r.k, r.x, r.y));
      // how squarely a fold faces the lamp; 1 is a page lying flat
      const shade = (phi: number, facing: number) => {
        const d = (-Math.sin(phi) * LIGHT[0] + Math.cos(phi) * LIGHT[2]) * facing;
        return d / LIGHT[2];
      };
      const inkOf = (d: number) => {
        // d = 1 lying flat; above, turned to the light; below 0, lit from behind
        if (d >= 1) return { c: night ? "255,244,228" : "255,255,255", a: Math.min((d - 1) * (night ? 0.24 : 0.5), 0.2) };
        const t = 1 - Math.max(d, -0.55);
        const back = d < 0 ? -d * 0.05 : 0; // some comes through
        return { c: dim, a: clamp(t * (night ? 0.36 : 0.17) - back, 0, 0.6) };
      };
      const around = (dx: number, dy: number) => {
        g.beginPath();
        g.rect(-3000, -3000, 6000, 6000);
        hole.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)));
        g.closePath();
      };
      if (hole.length) {
        // the leaf's thickness, seen at the window's upper left edge
        g.save();
        g.beginPath();
        hole.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.clip();
        g.fillStyle = `rgba(${dim},${night ? 0.13 : 0.075})`;
        for (let i = 0; i < 6; i++) {
          around(0.3 + i * i * 0.16, 0.4 + i * i * 0.24);
          g.fill("evenodd");
        }
        g.restore();
        // the rest of the light falls on the paper, not through the window
        g.save();
        around(0, 0);
        g.clip("evenodd");
      }
      const list = f.strips.map((s, k) => ({ s, k })).sort((a, b) => a.s.z - b.s.z);
      for (const { s, k } of list) {
        const o = S.outline(k, f.lean, 0.6);
        if (o.length < 3) continue;
        const pts = o.map(([x, y]) => S.seen(k, x, y));
        const path = () => {
          g.beginPath();
          pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.closePath();
        };
        g.globalCompositeOperation = "destination-out";
        g.fillStyle = "#000";
        path();
        g.fill();
        g.globalCompositeOperation = "source-over";
        if (s.thin) {
          g.fillStyle = g.strokeStyle = this.stock;
          g.lineWidth = 0.6;
          g.fill();
          g.stroke();
        }
        const p0 = k ? (S.phi[k - 1] + S.phi[k]) / 2 : S.phi[0];
        const p1 = k < N - 1 ? (S.phi[k] + S.phi[k + 1]) / 2 : S.phi[k];
        const a = inkOf(shade(p0, s.face));
        const b = inkOf(shade(p1, s.face));
        const y = H / 2;
        const sig = f.lean / (H / 2);
        const e0 = S.seen(k, S.u[k], y);
        const e1 = S.seen(k, S.u[k + 1], y);
        const t0 = S.seen(k, S.u[k] * (1 + y * sig), 0);
        let ex = t0[0] - e0[0];
        let ey = t0[1] - e0[1];
        const el = Math.hypot(ex, ey) || 1;
        ex /= el;
        ey /= el;
        const dx = e1[0] - e0[0];
        const dy = e1[1] - e0[1];
        const along = dx * ex + dy * ey;
        const gx = dx - along * ex;
        const gy = dy - along * ey;
        if (Math.hypot(gx, gy) > 0.05) {
          const gr = g.createLinearGradient(e0[0], e0[1], e0[0] + gx, e0[1] + gy);
          gr.addColorStop(0, `rgba(${a.c},${a.a})`);
          gr.addColorStop(1, `rgba(${b.c},${b.a})`);
          g.fillStyle = gr;
        } else g.fillStyle = `rgba(${a.c},${(a.a + b.a) / 2})`;
        path();
        g.fill();
        // the cut edge of the sheet: it catches the light at night, and by day keeps white paper off white paper
        g.beginPath();
        o.forEach((p, i) => {
          const q = o[(i + 1) % o.length];
          if (!((p[0] >= W && q[0] >= W) || (p[1] <= 0 && q[1] <= 0) || (p[1] >= H && q[1] >= H))) return;
          const j = (i + 1) % o.length;
          g.moveTo(pts[i][0], pts[i][1]);
          g.lineTo(pts[j][0], pts[j][1]);
        });
        g.lineWidth = 0.75;
        g.strokeStyle = night ? `rgba(255,244,228,${0.17 * rise})` : `rgba(44,36,28,${0.16 * rise})`; // gone by the time it lies down
        g.stroke();
      }
      if (hole.length) g.restore();
    }
  }

  /* ---- hands ---- */

  /** The leaf in the air under a point, and where on its page that point is. */
  hit(x: number, y: number): { f: Flight; gx: number; gy: number } | null {
    for (const f of this.stack().reverse()) {
      const S = f.sheet;
      const list = f.strips.map((s, k) => ({ s, k })).sort((a, b) => b.s.z - a.s.z);
      for (const { k } of list) {
        const m = S.mats[k];
        // invert the projection on this strip's plane
        const e = this.W * EYE;
        const oy = this.H / 2;
        const a = m[0] + (x * m[8]) / e, b = m[1] + (x * m[9]) / e, c = x * (1 - m[11] / e) - m[3];
        const Y = y - oy;
        const a2 = m[4] + (Y * m[8]) / e, b2 = m[5] + (Y * m[9]) / e, c2 = Y * (1 - m[11] / e) - (m[7] - oy);
        const det = a * b2 - b * a2;
        if (Math.abs(det) < 1e-6) continue;
        const gx = (c * b2 - b * c2) / det;
        const gy = (a * c2 - c * a2) / det;
        if (gx < 0 || gx > this.W || gy < 0 || gy > this.H) continue;
        if (S.strip(gx, gy, f.lean) !== k) continue;
        return { f, gx, gy };
      }
    }
    return null;
  }
}

/* ------------------------------------------------------------------ tooth */

let tooth: Promise<string> | null = null;
/**
 * Uncoated stock: specks where the paper is a little dark and where the ink
 * missed it, and a few fibres. One small tile, drawn once for every pamphlet on
 * the page and kept as a picture, so a turning leaf costs nothing extra.
 */
function paperTooth() {
  return (tooth ??= new Promise((done) => {
    const c = drawTooth();
    // an address, not the data itself: every strip of a turning leaf reads this value
    c.toBlob((b) => done(b ? `url(${URL.createObjectURL(b)})` : "none"));
  }));
}
function drawTooth() {
  const n = 384;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  if (!g) return c;
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const d = g.createImageData(n, n);
  for (let i = 0; i < d.data.length; i += 4) {
    const r = rnd() + rnd() - 1; // most of the sheet is nearly even
    const pale = r > 0;
    d.data[i] = pale ? 255 : 58;
    d.data[i + 1] = pale ? 250 : 48;
    d.data[i + 2] = pale ? 240 : 38;
    d.data[i + 3] = Math.abs(r) ** 1.7 * (pale ? 34 : 24);
  }
  g.putImageData(d, 0, 0);
  g.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const [x, y, a, l] = [30 + rnd() * (n - 60), 30 + rnd() * (n - 60), rnd() * 6.3, 7 + rnd() * 15];
    g.strokeStyle = rnd() > 0.45 ? `rgba(88,74,58,${0.05 + rnd() * 0.07})` : `rgba(255,250,240,${0.03 + rnd() * 0.06})`;
    g.lineWidth = 0.7 + rnd() * 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * 9, y + Math.sin(a) * l * 0.5 + (rnd() - 0.5) * 9, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return c;
}

/* -------------------------------------------------------------- component */

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

type PageInfo = { key: React.Key; node: React.ReactNode; title?: string; stock: "text" | "cover"; cut?: FolioCut };

function usePages(children: React.ReactNode): PageInfo[] {
  return useMemo(() => {
    const list: PageInfo[] = Children.toArray(children)
      .filter(isValidElement)
      .map((el, i) => {
        const p = el.props as FolioPageProps;
        return { key: el.key ?? i, node: el, title: p.title, stock: p.stock ?? "text", cut: p.cut };
      });
    if (list.length % 2) list.splice(list.length - 1, 0, { key: "blank", node: null, stock: "text" });
    return list;
  }, [children]);
}

/** Three holes, one thread, tied over the middle one. Drawn at the page's own height so it never stretches. */
function Stitch() {
  const cord = (w: number, stroke: string) => (
    <g stroke={stroke} strokeWidth={w}>
      <line x1="20" x2="20" y1="27%" y2="73%" />
      <svg y="50%" overflow="visible">
        <path d="M20 -.5c-4.5-3.5-7.5 1.5-3.4 2.6s6.6-3.4 2.4-4.6 M20 0c4.2.6 6.4 4.8 5.2 9.6s-.6 6.4 1.4 8.8 M20 .6c-2.6 3-2.4 7.2-5 10.6s-2.4 4.4-1.6 7.4" />
      </svg>
    </g>
  );
  return (
    <svg fill="none" strokeLinecap="round">
      <ellipse cx="20" cy="27%" rx="1.7" ry="1.2" fill="var(--folio-ink)" />
      <ellipse cx="20" cy="73%" rx="1.7" ry="1.2" fill="var(--folio-ink)" />
      <g transform="translate(1.1 1.4)">{cord(1.5, "rgb(var(--folio-shade) / 0.34)")}</g>
      {cord(1.9, "var(--folio-ink)")}
      {cord(1.1, "var(--folio-thread)")}
    </svg>
  );
}

/** A stitched pamphlet. Children are `FolioPage`s in reading order. */
export function Folio({
  label,
  children,
  page,
  defaultPage = 1,
  onPageChange,
  ratio = 0.72,
  maxPageWidth = 380,
  controls = true,
  className,
  style,
  ...props
}: FolioProps) {
  const pages = usePages(children);
  const count = pages.length;
  const [single, setSingle] = useState(false);
  const [at, setAt] = useState(() => clamp(Math.round(page ?? defaultPage), 1, count));
  const [first] = useState(Math.floor(at / 2)); // leaves already turned when it was first drawn
  const [said, setSaid] = useState("");

  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const binding = useRef<Binding | null>(null);

  const leaves = useMemo<Leaf[]>(
    () => Array.from({ length: count / 2 }, (_, i) => ({ front: i * 2, back: i * 2 + 1, stock: pages[i * 2].stock, cut: pages[i * 2].cut })),
    [pages, count],
  );

  const alone = (p: number) => single || p <= 1 || p >= count;
  /** The page a longer trip is headed for. */
  const bound = useRef<number | null>(null);
  const report = useRef<(p: number) => void>(() => {});
  report.current = (p) => {
    const name = (i: number) => pages[i - 1]?.title;
    const names = [name(p), alone(p) ? undefined : name(p + 1)].filter(Boolean).join(". ");
    setAt(p);
    // pages passed on the way somewhere are not where the reader is
    if (bound.current !== null && p !== bound.current) return;
    bound.current = null;
    setSaid(`${alone(p) ? `Page ${p}` : `Pages ${p} and ${p + 1}`} of ${count}${names ? `. ${names}` : ""}`);
    onPageChange?.(p);
  };

  useIsoLayout(() => {
    let b = binding.current;
    if (!b) {
      b = binding.current = new Binding({
        stage: stage.current!,
        table: table.current!,
        canvas: canvas.current!,
        pages: () => els.current,
        refocus: (onward) => {
          const [prev, next] = root.current?.querySelectorAll<HTMLElement>("[data-slot=moon-folio-controls] button") ?? [];
          ((onward ? next : prev) ?? stage.current)?.focus({ preventScroll: true });
        },
        onPage: (p) => report.current(p),
      });
      b.leaves = leaves;
      b.open(at);
    }
    b.leaves = leaves;
    if (b.turned > leaves.length) b.open(count);
    b.lay();
  });

  // size: whole pixels, and an even width so the fold falls between two of them
  useIsoLayout(() => {
    const el = stage.current!;
    const measure = () => {
      const b = binding.current!;
      const w = el.clientWidth;
      if (!w) return;
      const margin = clamp(w * 0.04, 6, 40);
      // two pages while each has room to be read
      const one = (w - margin * 2) / 2 < Math.min(maxPageWidth, 250);
      const W = Math.max(40, Math.floor(Math.min(maxPageWidth, one ? w - 16 : (w - margin * 2) / 2) / 2) * 2);
      const H = Math.round(W / ratio);
      if (b.W === W && b.H === H && b.stageW === w && b.single === one) return;
      const p = b.page();
      b.single = one;
      b.W = W;
      b.H = H;
      b.stageW = w;
      b.over = Math.round(H * 0.16) + 16;
      b.open(p);
      b.drop();
      el.style.setProperty("--folio-w", `${W}px`);
      el.style.setProperty("--folio-h", `${H}px`);
      table.current!.style.left = `${Math.floor(w / 2)}px`;
      el.dataset.ready = "";
      setSingle(one);
      setAt(b.page());
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio, maxPageWidth]);

  useEffect(() => {
    void paperTooth().then((url) => root.current?.style.setProperty("--folio-tooth", url));
    return () => binding.current?.drop();
  }, []);

  /** Turn to a page, one leaf after another. From far away, only the last few. */
  const trip = useRef(0);
  const stay = useCallback(() => {
    window.clearTimeout(trip.current);
    bound.current = null;
  }, []);
  const travel = useCallback((page: number) => {
    stay();
    const step = () => {
      const b = binding.current;
      if (!b) return;
      const to = b.single ? clamp(page, 1, b.leaves.length * 2) : Math.max(1, Math.floor(clamp(page, 1, b.leaves.length * 2) / 2) * 2);
      const far = to - b.page();
      if (!far) return;
      bound.current = to;
      if (b.calm) return b.swap(to);
      if (Math.abs(far) > 8) {
        b.open(to - Math.sign(far) * 6);
        b.drop();
      }
      b.flick(far > 0 ? 1 : -1);
      if (b.page() !== to) trip.current = window.setTimeout(step, 110);
    };
    step();
  }, [stay]);
  useEffect(() => () => window.clearTimeout(trip.current), []);

  const go = (way: 1 | -1) => {
    stay();
    binding.current?.flick(way);
  };

  useEffect(() => {
    if (page != null) travel(page);
  }, [page, travel]);

  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    const set = () => {
      const b = binding.current;
      if (!b) return;
      b.calm = q.matches;
      b.spare = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
      if (q.matches) b.drop();
    };
    set();
    q.addEventListener("change", set);
    return () => q.removeEventListener("change", set);
  }, []);

  /* ---- pointer ---- */

  type Hold = { f: Flight | null; id: number; x: number; y: number; t: number; vx: number; lx: number; lt: number; moved: boolean; way: 1 | -1; pending: boolean };
  const held = useRef<Hold | null>(null);

  /** From the screen to the stage (X) and the paper (x from the spine, y from the top). */
  const local = (e: { clientX: number; clientY: number }) => {
    const b = binding.current!;
    const r = stage.current!.getBoundingClientRect();
    const k = r.width / (b.stageW || 1) || 1;
    const X = (e.clientX - r.left) / k;
    return { X, x: X - b.spineX(), y: (e.clientY - table.current!.getBoundingClientRect().top) / k };
  };

  /** Take hold of a leaf at a point on its page; `facing`: the finger is on the other page. */
  const take = (f: Flight, gx: number, gy: number, e: React.PointerEvent, facing = false) => {
    const b = binding.current!;
    const p = local(e);
    // near the fold a finger has no lever; it holds the leaf a little further out
    const x = facing ? b.W : clamp(gx, b.W * 0.4, b.W);
    const side = f.from ? -1 : 1;
    f.lift = 0;
    f.hand = {
      gx: x,
      gy: clamp(gy, 0, b.H),
      X: p.X,
      y: p.y,
      off: facing ? p.X : side * (x - gx),
      from: facing ? side * b.W : null,
      grip: 0,
      way: side,
      vx: 0,
      t: e.timeStamp,
    };
    b.wake();
  };

  /** Start turning, or sliding, the way the hand is going. */
  const begin = (h: Hold, e: React.PointerEvent) => {
    const b = binding.current!;
    if (b.calm || !b.has(h.way)) return;
    if (!b.turns(h.way)) {
      b.pan = b.cam;
      return;
    }
    h.f = b.raise(b.next(h.way));
    if (!h.f) return;
    const p = local(e);
    take(h.f, Math.min(Math.abs(p.x), b.W - 1), p.y, e, p.x * h.way < 0);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = binding.current;
    if (!b || held.current || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    stay();
    const p = local(e);
    const edge = (e.target as Element).closest<HTMLElement>("[data-edge]");
    const h: Hold = { f: null, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, lx: e.clientX, lt: e.timeStamp, moved: false, way: 1, pending: false };
    // a leaf in the air is caught where it is; once it is all but down, what is printed on it comes first
    const caught = b.hit(p.x, p.y);
    if (caught && (edge || Math.abs((caught.f.dest ? REST_L : REST_R) - caught.f.edge - caught.f.drag) > 0.28)) {
      h.f = caught.f;
      h.way = caught.f.from ? -1 : 1;
      take(caught.f, caught.gx, caught.gy, e);
    } else if (edge) {
      h.way = edge.dataset.edge === "right" ? 1 : -1;
      begin(h, e);
    } else if (e.pointerType === "mouse") return;
    // a finger may swipe anywhere: wait to see that it isn't scrolling the page or pressing something
    else h.pending = true;
    held.current = h;
    if (!h.pending) stage.current!.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const h = held.current;
    if (!h || e.pointerId !== h.id) return;
    const b = binding.current!;
    const dx = e.clientX - h.x;
    const dy = e.clientY - h.y;
    const dt = Math.max(1, e.timeStamp - h.lt);
    const step = e.clientX - h.lx;
    h.vx += (step / dt - h.vx) * (1 - Math.exp(-dt / 28));
    h.lx = e.clientX;
    h.lt = e.timeStamp;
    if (h.pending) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      h.pending = false;
      h.moved = true;
      h.way = dx < 0 ? 1 : -1;
      h.x = e.clientX;
      stage.current!.setPointerCapture(e.pointerId);
      begin(h, e);
      return;
    }
    if (!h.moved && Math.hypot(dx, dy) > 4) h.moved = true;
    const hand = h.f?.hand;
    if (hand) {
      const p = local(e);
      hand.X = p.X;
      hand.y = p.y;
      hand.vx = h.vx * (hand.from === null ? 1 : 1.7);
      hand.way = clamp(hand.way - step / 70, -1, 1);
      hand.t = e.timeStamp;
    } else if (b.pan !== null) {
      // 1 to 1 across to the facing page, then it gives a little and no more
      const lo = -b.W / 2;
      const hi = b.W / 2;
      const c = b.pan + dx;
      b.cam = c < lo ? lo + (c - lo) * 0.18 : c > hi ? hi + (c - hi) * 0.18 : c;
    } else if (!b.calm) b.nudgeTo = clamp(dx * 0.12, -16, 16);
    b.wake();
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const h = held.current;
    if (!h || e.pointerId !== h.id) return;
    held.current = null;
    if (h.pending) return;
    const b = binding.current!;
    b.nudgeTo = 0;
    if (e.timeStamp - h.lt > 80) h.vx = 0;
    const up = e.type === "pointerup";
    const tap = up && !h.moved && e.timeStamp - h.t < 400;
    if (h.f?.hand) {
      if (!h.vx || !up) h.f.hand.vx = 0;
      b.release(h.f, tap);
    } else if (tap || (up && b.calm && (e.clientX - h.x) * -h.way > 30)) {
      b.pan = null;
      b.flick(h.way);
    } else b.slide(h.vx);
    b.wake();
  };

  const onEdge = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || held.current || !binding.current) return;
    const way = e.currentTarget.dataset.edge === "right" ? 1 : -1;
    binding.current.peek(way, e.type === "pointerleave" ? null : clamp(local(e).y / (binding.current.H || 1), 0, 1));
  };

  const lastKey = useRef(0);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const at = e.target as Element;
    // a button that is off but focusable swallows its keys; the arrows still belong to the pamphlet there
    if ((e.defaultPrevented && !at.closest("[data-slot=moon-folio-controls]")) || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    // arrows belong to a field or a composite control while it has focus
    if (at.closest("input:not([type=checkbox]),textarea,select,[contenteditable],[role=slider],[role=radio],[role=tab],[role=menuitem]")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      // held down, the pages riffle at a rate the eye can follow
      if (!e.repeat || e.timeStamp - lastKey.current > 130) {
        lastKey.current = e.timeStamp;
        go(e.key === "ArrowRight" ? 1 : -1);
      }
    } else if (e.key === "Home") travel(1);
    else if (e.key === "End") travel(count);
    else return;
    e.preventDefault();
  };

  const position = at === 1 ? "Cover" : at === count ? "Back" : alone(at) ? `${at}` : `${at}–${at + 1}`;

  return (
    <section
      ref={root}
      data-slot="moon-folio"
      aria-label={label}
      aria-roledescription="pamphlet"
      onKeyDown={onKeyDown}
      className={cn("moon-folio", className)}
      style={{ "--folio-max": `${maxPageWidth}px`, "--folio-ratio": ratio, ...style } as React.CSSProperties}
      {...props}
    >
      <div
        ref={stage}
        data-slot="moon-folio-stage"
        data-single={single ? "" : undefined}
        tabIndex={-1}
        // a drag on the paper must not start selecting it
        onMouseDown={(e) => held.current && e.preventDefault()}
        className="moon-folio-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
      >
        <div
          ref={table}
          data-slot="moon-folio-table"
          className="moon-folio-table"
          // how many leaves lie on each side, so it is shut or open in the first paint too
          data-left={Math.min(first, 4)}
          data-right={Math.min(count / 2 - first, 4)}
          // only until it has been measured
          style={{ transform: first === 0 ? "translateX(calc(var(--folio-w) / -2))" : first === count / 2 ? "translateX(calc(var(--folio-w) / 2))" : undefined }}
        >
          <span aria-hidden className="moon-folio-pile" data-side="left" />
          <span aria-hidden className="moon-folio-pile" data-side="right" />
          {pages.map((p, i) => {
            const right = i % 2 === 0;
            const cut = right ? p.cut : pages[i - 1]?.cut && { ...pages[i - 1].cut!, x: 1 - pages[i - 1].cut!.x };
            const hole = cut && ({ "--cut-x": `${cut.x * 100}%`, "--cut-y": `${cut.y * 100}%`, "--cut-r": `${cut.r * 100}cqw` } as React.CSSProperties);
            const at = right ? (i / 2 === first ? "top" : pages[i - 2]?.cut && i / 2 === first + 1 ? "under" : "off") : (i + 1) / 2 === first ? "top" : "off";
            return (
              <div
                key={p.key}
                ref={(el) => {
                  els.current[i] = el;
                }}
                role="group"
                aria-label={p.title ? `Page ${i + 1}, ${p.title}` : `Page ${i + 1}`}
                data-slot="moon-folio-page"
                data-side={right ? "right" : "left"}
                data-stock={p.stock}
                data-at={at}
                className="moon-folio-page"
              >
                <div className="moon-folio-face" data-cut={cut ? "" : undefined} style={hole}>
                  <div className="moon-folio-paper" />
                  {p.node}
                  <div className="moon-folio-gutter" />
                </div>
                {cut && <span aria-hidden className="moon-folio-window" style={hole} />}
              </div>
            );
          })}
          <span aria-hidden className="moon-folio-thread">
            <Stitch />
          </span>
          <span aria-hidden data-edge="left" className="moon-folio-edge" onPointerEnter={onEdge} onPointerMove={onEdge} onPointerLeave={onEdge} />
          <span aria-hidden data-edge="right" className="moon-folio-edge" onPointerEnter={onEdge} onPointerMove={onEdge} onPointerLeave={onEdge} />
        </div>
        <canvas ref={canvas} aria-hidden className="moon-folio-light" />
      </div>

      {controls && (
        <div data-slot="moon-folio-controls" className="moon-folio-controls">
          <Button variant="ghost" size="icon" aria-label="Previous page" disabled={at === 1} focusableWhenDisabled onClick={() => go(-1)}>
            <ChevronLeft aria-hidden />
          </Button>
          <span className="moon-folio-position tabular-nums">
            {position} {position !== "Cover" && position !== "Back" && <span className="text-muted-foreground">of {count}</span>}
          </span>
          <Button variant="ghost" size="icon" aria-label="Next page" disabled={at === count} focusableWhenDisabled onClick={() => go(1)}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
      )}

      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </section>
  );
}
