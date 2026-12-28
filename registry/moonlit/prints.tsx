"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./prints.css";

/*
 * Prints on a table.
 *
 * They lie where they were put down: crooked, overlapping, the last one touched
 * on top. The one under your hand lifts, squares up and comes forward, and the
 * prints it was lying against give way a little. Gather them and they are
 * knocked into a pile, long edges first; lay them out and they become a sheet;
 * go back and every print returns to its own place at its own angle.
 *
 * All of it is one small table of springs (see Table, below), written straight
 * to transforms. Nothing is queued: a new instruction changes where a print is
 * heading and it carries on from where it is, at the speed it has. The loop
 * stops when the last print has settled. Sizes and the first arrangement are
 * plain CSS, so the table is already laid before any script runs.
 */

export type Print = {
  id: string;
  /** The picture. Leave it out while it is still being made and the print waits, blank. */
  src?: string;
  /** What the picture shows, for people who can't see it. */
  alt: string;
  /** Pencilled at the foot: a few words. */
  caption?: string;
  /** Written on the back. Adds Turn over when the print is held up. */
  back?: React.ReactNode;
  /** Where it was put down, from the middle of the table, in print widths. Scattered for you when left out. */
  x?: number;
  y?: number;
  /** The angle it was put down at, in degrees. */
  turn?: number;
};
export type PrintsArrangement = "table" | "pile" | "sheet";
export type PrintPlace = { x: number; y: number; turn: number };

export type PrintsProps = {
  prints: Print[];
  /** Names the set: "One night at Ferrow". */
  label: string;
  arrangement?: PrintsArrangement;
  defaultArrangement?: PrintsArrangement;
  onArrangementChange?: (arrangement: PrintsArrangement) => void;
  /** A print was chosen. Call event.preventDefault() to open it your own way. */
  onChoose?: (print: Print, event: { preventDefault: () => void }) => void;
  /** A print was put somewhere else on the table: every place, by id, to keep. */
  onPlacesChange?: (places: Record<string, PrintPlace>) => void;
  /** Width over height of the pictures, which are cropped to it. */
  ratio?: number;
  /** Widest a print gets on the table, in pixels. */
  printWidth?: number;
  /** Prints across when laid out: in a narrow space, and in a wide one. Worked out when left out. */
  columns?: [narrow: number, wide: number];
  /** The row of controls underneath. */
  controls?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

/** Parts of a print, in hundredths of its width: the border, the picture, the heavier foot. */
const EDGE = 4.5;
const FOOT = 16.5;
const heightOf = (ratio: number) => (EDGE + (100 - 2 * EDGE) / ratio + FOOT) / 100;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A steady number from 0 to 1 for a print, so it always falls the same way. */
function chance(id: string, salt: number) {
  let h = 2166136261 ^ (salt * 2654435761);
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function across(n: number, wide: boolean) {
  if (!wide) return n <= 2 ? Math.max(1, n) : n <= 8 ? 2 : 3;
  return n <= 4 ? Math.max(1, n) : n <= 8 ? Math.ceil(n / 2) : Math.ceil(Math.sqrt(n * 1.7));
}

/** Where a print falls when nobody has said: a loose version of the sheet, pulled in until the prints overlap. */
function scatter(prints: Print[], i: number, cols: number, tall: number): PrintPlace {
  const p = prints[i];
  const rows = Math.ceil(prints.length / cols);
  const row = Math.floor(i / cols);
  const inRow = row === rows - 1 ? prints.length - cols * (rows - 1) : cols;
  const j = (salt: number) => chance(p.id, salt) - 0.5;
  const lean = (row - (rows - 1) / 2) * 0.12;
  // alternate the lean, so neighbours cross instead of lining up
  const sign = (i + row) % 2 ? 1 : -1;
  return {
    x: p.x ?? ((i % cols) - (inRow - 1) / 2) * 0.91 + lean + j(1) * 0.22,
    y: p.y ?? ((row - (rows - 1) / 2) * 0.9 + j(2) * 0.2) * (tall / 1.12),
    turn: p.turn ?? sign * (1.6 + 5.4 * chance(p.id, 3)),
  };
}

/** Which was put down first: the order given, if you say where they go; otherwise as it happened. */
const laid = (prints: Print[]) => {
  const ids = prints.map((p) => p.id);
  return prints.some((p) => p.x !== undefined || p.y !== undefined) ? ids : ids.sort((a, b) => chance(a, 5) - chance(b, 5));
};

/* ------------------------------------------------------------------ table */

/** v value, d speed, to where it is going, k stiffness, c damping. */
type Spring = { v: number; d: number; to: number; k: number; c: number };
const spring = (v = 0): Spring => ({ v, d: 0, to: v, k: 120, c: 22 });
/** Stiffness, and damping as a ratio: 1 settles without passing the mark. */
const set = (s: Spring, k: number, ratio: number) => {
  s.k = k;
  s.c = 2 * ratio * Math.sqrt(k);
};

type Body = {
  x: Spring;
  y: Spring;
  turn: Spring;
  lift: Spring;
  size: Spring;
  tipX: Spring;
  tipY: Spring;
  flip: Spring;
  /** The size it is laid out at; the rest is scale. Large while held up, so it is drawn sharp. */
  base: number;
  /** Crossing the table to a new arrangement: it rises on the way and lands. */
  travel: boolean;
};
type Hold = { i: number; x: number; y: number; gx: number; gy: number; vx: number; vy: number; t: number; from: PrintPlace; aside?: PrintPlace };

class Table {
  stage: HTMLElement | null = null;
  els = new Map<string, HTMLElement>();
  prints: Print[] = [];
  bodies = new Map<string, Body>();
  /** Bottom to top. */
  order: string[] = [];
  /** Moved by hand, on the table and in the arrangement showing now. */
  places = new Map<string, PrintPlace>();
  aside = new Map<string, PrintPlace>();
  arrangement: PrintsArrangement = "table";
  cols = 1;
  colsOf: [number, number] = [1, 1];
  tall = 1.12;
  w = 0;
  h = 0;
  pw = 0;
  ph = 0;
  near: number | null = null;
  up: number | null = null;
  turned = false;
  pressed = false;
  hold: Hold | null = null;
  still = false;
  seen = true;
  /** Gathering: 0 coming in, 1 pushed square from the sides, 2 raised, 3 knocked down on the short edge. */
  beat = 3;
  since = 0;
  private raf = 0;
  private last = 0;

  body(i: number) {
    const id = this.prints[i].id;
    let b = this.bodies.get(id);
    if (!b) {
      b = { x: spring(), y: spring(), turn: spring(), lift: spring(), size: spring(1), tipX: spring(), tipY: spring(), flip: spring(), base: 1, travel: false };
      this.bodies.set(id, b);
      if (!this.order.length) this.order = laid(this.prints);
      else if (!this.order.includes(id)) this.order.push(id);
    }
    return b;
  }

  /** How much bigger a print is when held up to look at. */
  get large() {
    return Math.max(1.15, Math.min((this.w - 16) / this.pw, (this.h - 20) / this.ph, 3.4));
  }

  measure(w: number, h: number, pw: number, wide: boolean) {
    this.w = w;
    this.h = h;
    this.pw = pw;
    this.ph = pw * this.tall;
    this.cols = Math.min(this.colsOf[wide ? 1 : 0], Math.max(1, this.prints.length));
  }

  place(i: number): PrintPlace {
    return this.places.get(this.prints[i].id) ?? scatter(this.prints, i, this.cols, this.tall);
  }

  /** From print widths off the middle, to pixels, kept on the table. */
  private spot(p: PrintPlace) {
    const mx = Math.min(this.pw / 2 + 6, this.w / 2);
    const my = Math.min(this.ph / 2 + 6, this.h / 2);
    return { x: clamp(this.w / 2 + p.x * this.pw, mx, this.w - mx), y: clamp(this.h / 2 + p.y * this.pw, my, this.h - my), turn: p.turn };
  }

  /** Where a print belongs in the arrangement showing now. */
  home(i: number) {
    const id = this.prints[i].id;
    const aside = this.aside.get(id);
    if (aside) return this.spot(aside);
    if (this.arrangement === "table") return this.spot(this.place(i));
    const j = (salt: number) => chance(id, salt) - 0.5;
    if (this.arrangement === "sheet") {
      const n = this.prints.length;
      const rows = Math.ceil(n / this.cols);
      const gap = this.pw * 0.03;
      const row = Math.floor(i / this.cols);
      return {
        x: this.w / 2 + ((i % this.cols) - (this.cols - 1) / 2) * (this.pw + gap),
        y: this.h / 2 + (row - (rows - 1) / 2) * (this.ph + gap),
        turn: j(6) * 0.3,
      };
    }
    // a pile is as thick as its paper: the lower ones show a little to the right and below
    const under = this.order.length - 1 - this.order.indexOf(id);
    const [ax, ay, at] = [
      [this.pw * 0.22, this.pw * 0.17, 12],
      [2.6, this.pw * 0.12, 2.2],
      [2.6, this.pw * 0.12, 2.2],
      [2.4, 2.2, 0.75],
    ][this.beat];
    const raised = this.beat === 2 ? this.pw * 0.075 : 0;
    const thick = Math.min(under, 14);
    return { x: this.w / 2 + j(7) * ax + thick * 0.6 - 1.5, y: this.h / 2 + j(8) * ay + thick * 0.95 - 2 - raised, turn: j(9) * at };
  }

  /** Point every spring at where its print should be. Called whenever something changes; costs nothing by itself. */
  aim() {
    const { near, up, hold, pw, ph } = this;
    const front = hold ? hold.i : near;
    const loose = this.arrangement === "table" || this.aside.size > 0;
    const f = front !== null && up === null ? this.home(front) : null;
    this.prints.forEach((_, i) => {
      const b = this.body(i);
      const home = this.home(i);
      const rank = chance(this.prints[i].id, 11);
      let { x, y, turn } = home;
      let lift = 0;
      let size = 1;
      if (i === up) {
        x = this.w / 2;
        y = this.h / 2;
        turn = 0;
        size = this.large;
        lift = 1.5;
        set(b.x, 88, 0.94);
        set(b.y, 88, 0.94);
        set(b.turn, 74, 0.8);
        set(b.size, 78, 0.96);
        set(b.lift, 90, 1);
      } else if (i === front && !(hold && hold.i === i)) {
        // squares up under the hand
        turn = 0;
        lift = this.pressed ? 0.4 : 0.72;
        set(b.x, 150, 0.9);
        set(b.y, 150, 0.9);
        set(b.turn, 135, 0.74);
        set(b.lift, this.pressed ? 420 : 200, 0.86);
        set(b.size, 110, 1);
      } else {
        // slower prints, and slower turning than moving: something is always last to settle
        const k = b.travel ? 50 + rank * 34 : 84;
        set(b.x, k, b.travel ? 0.88 : 0.94);
        set(b.y, k * 0.94, b.travel ? 0.88 : 0.94);
        set(b.turn, k * 0.72, 0.7);
        set(b.lift, 74, 1);
        set(b.size, 84, 1);
        if (f && loose && !hold) {
          // whatever it was lying against gives way, by a tenth of the overlap
          const dx = x - f.x;
          const dy = y - f.y;
          const ox = pw - Math.abs(dx);
          const oy = ph - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            const d = Math.hypot(dx, dy) || 1;
            const give = Math.min(9, Math.min(ox, oy) * 0.11);
            x += (dx / d) * give;
            y += (dy / d) * give;
            turn += Math.sign(dx * turn || 1) * Math.min(1.1, give * 0.13);
          }
        }
      }
      if (this.arrangement === "pile" && !this.aside.has(this.prints[i].id) && this.beat > 0 && i !== up && i !== front) {
        // the push and the knock are short and hard; between them it is only being picked up
        set(b.x, 340, 0.62);
        set(b.y, this.beat === 3 ? 460 : 210, this.beat === 3 ? 0.52 : 0.9);
        set(b.turn, 260, 0.6);
        set(b.lift, 170, 1);
        lift = this.beat === 2 ? 0.42 : 0;
      }
      b.x.to = x;
      b.y.to = y;
      b.turn.to = turn;
      b.size.to = size;
      if (!b.travel) b.lift.to = lift;
      b.flip.to = i === up && this.turned ? 180 : 0;
      set(b.flip, 46, 0.86);
      set(b.tipX, 120, 0.66);
      set(b.tipY, 120, 0.66);
      if (i === up && b.base === 1) this.rebase(i, this.large);
    });
    if (this.still) this.finish();
    else this.wake();
  }

  /** Lay a print out at another size and make up the difference in scale. */
  private rebase(i: number, base: number) {
    const b = this.body(i);
    b.base = base;
    this.els.get(this.prints[i].id)?.style.setProperty("--base", String(Math.round(base * 1000) / 1000));
  }

  /** Bring a print to the top. */
  raise(i: number) {
    const id = this.prints[i].id;
    if (this.order[this.order.length - 1] === id) return;
    this.order = this.order.filter((o) => o !== id);
    this.order.push(id);
    this.stack();
  }
  stack() {
    this.order.forEach((id, z) => {
      const el = this.els.get(id);
      const i = this.prints.findIndex((p) => p.id === id);
      if (el && i >= 0) el.style.zIndex = String(i === this.up ? 600 : (this.bodies.get(id)?.size.v ?? 1) > 1.02 ? 560 + z : z + 1);
    });
  }

  arrange(to: PrintsArrangement) {
    this.arrangement = to;
    this.aside.clear();
    this.near = null;
    this.hold = null;
    this.beat = this.still ? 3 : 0;
    this.since = 0;
    this.prints.forEach((_, i) => (this.body(i).travel = !this.still));
    this.aim();
  }

  /** The print at a point: the topmost one there, and the one already in hand for as long as you are over it. */
  at(px: number, py: number): number | null {
    const over = (i: number, pad: number) => {
      const b = this.body(i);
      const h = i === this.near || i === this.up ? { x: b.x.to, y: b.y.to, turn: b.turn.to } : this.home(i);
      const a = (-h.turn * Math.PI) / 180;
      const [dx, dy] = [px - h.x, py - h.y];
      const s = i === this.up ? this.large : 1;
      const lx = dx * Math.cos(a) - dy * Math.sin(a);
      const ly = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(lx) <= (this.pw * s) / 2 + pad && Math.abs(ly) <= (this.ph * s) / 2 + pad;
    };
    if (this.up !== null) return over(this.up, 0) ? this.up : null;
    if (this.near !== null && over(this.near, 5)) return this.near;
    for (let z = this.order.length - 1; z >= 0; z--) {
      const i = this.prints.findIndex((p) => p.id === this.order[z]);
      if (i >= 0 && over(i, 0)) return i;
    }
    return null;
  }

  /** Take hold of a print where the pointer is. */
  grab(i: number, px: number, py: number, t: number) {
    const b = this.body(i);
    const a = (-b.turn.v * Math.PI) / 180;
    const [dx, dy] = [px - b.x.v, py - b.y.v];
    const home = this.home(i);
    this.hold = {
      i,
      x: px,
      y: py,
      gx: dx * Math.cos(a) - dy * Math.sin(a),
      gy: dx * Math.sin(a) + dy * Math.cos(a),
      vx: 0,
      vy: 0,
      t,
      from: { x: (home.x - this.w / 2) / this.pw, y: (home.y - this.h / 2) / this.pw, turn: home.turn },
      aside: this.aside.get(this.prints[i].id),
    };
    b.travel = false;
    this.raise(i);
    this.aim();
    b.turn.to = 0;
    set(b.turn, 105, 0.6);
    b.lift.to = 1;
    set(b.lift, 240, 0.9);
  }
  drag(px: number, py: number, t: number) {
    const h = this.hold;
    if (!h) return;
    const dt = Math.max(1, t - h.t);
    const e = Math.min(1, dt / 34);
    h.vx += (((px - h.x) / dt) * 1000 - h.vx) * e;
    h.vy += (((py - h.y) / dt) * 1000 - h.vy) * e;
    h.x = px;
    h.y = py;
    h.t = t;
    if (this.still) {
      this.follow(this.body(h.i), h);
      this.paint(h.i);
    } else this.wake();
  }
  /** Keep the grabbed point of the paper under the finger, with some give past the edge of the table. */
  private follow(b: Body, h: Hold) {
    const a = (b.turn.v * Math.PI) / 180;
    const s = b.size.v * (1 + 0.045 * b.lift.v);
    const soft = (v: number, lo: number, hi: number) => (v < lo ? lo + (v - lo) * 0.32 : v > hi ? hi + (v - hi) * 0.32 : v);
    b.x.v = soft(h.x - (h.gx * Math.cos(a) - h.gy * Math.sin(a)) * s, this.pw * 0.36, this.w - this.pw * 0.36);
    b.y.v = soft(h.y - (h.gx * Math.sin(a) + h.gy * Math.cos(a)) * s + 7 * b.lift.v, this.ph * 0.36, this.h - this.ph * 0.36);
    b.x.d = h.vx;
    b.y.d = h.vy;
  }
  /** Let go: it slides on a little and lies at whatever angle it had. Returns the place it will come to rest. */
  drop(t: number, cancel = false) {
    const h = this.hold;
    if (!h) return;
    const id = this.prints[h.i].id;
    const b = this.body(h.i);
    this.hold = null;
    if (cancel) {
      if (h.aside) this.aside.set(id, h.aside);
      else this.aside.delete(id);
      this.near = null;
      this.aim();
      return;
    }
    if (t - h.t > 70) h.vx = h.vy = 0;
    const reach = this.still ? 0 : 0.15;
    const old = h.from.turn || 1;
    const swing = b.turn.v + b.turn.d * 0.07;
    const turn = Math.abs(swing) > 1.4 ? clamp(swing, -8, 8) : (Math.sign(old) * (1.2 + 2.6 * chance(id, Math.round(b.x.v)))) || 2;
    const place = this.spot({ x: (b.x.v + h.vx * reach - this.w / 2) / this.pw, y: (b.y.v + h.vy * reach - this.h / 2) / this.pw, turn });
    this.put(h.i, { x: (place.x - this.w / 2) / this.pw, y: (place.y - this.h / 2) / this.pw, turn });
    this.near = null;
    this.aim();
    set(b.x, 58, 0.98);
    set(b.y, 58, 0.98);
    set(b.turn, 64, 0.72);
    return place;
  }
  put(i: number, p: PrintPlace) {
    (this.arrangement === "table" ? this.places : this.aside).set(this.prints[i].id, p);
  }

  /** Hold one up, or none. */
  look(i: number | null) {
    this.near = null;
    this.hold = null;
    this.pressed = false;
    if (this.up !== null && this.up !== i) this.turned = false;
    this.up = i;
    if (i !== null) {
      this.body(i).travel = false;
      this.raise(i);
    }
    this.stack();
    this.aim();
  }

  wake() {
    if (this.raf || !this.stage) return;
    if (!this.seen) return this.finish();
    this.last = 0;
    this.stage.dataset.moving = "";
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private tick = (now: number) => {
    const dt = Math.min(0.04, this.last ? (now - this.last) / 1000 : 1 / 60);
    this.last = now;
    const steps = Math.max(1, Math.round(dt * 300));
    const e = dt / steps;
    const run = (s: Spring) => {
      s.d += ((s.to - s.v) * s.k - s.d * s.c) * e;
      s.v += s.d * e;
    };
    let busy = false;
    let furthest = 0;
    const h = this.hold;
    this.prints.forEach((_, i) => {
      const b = this.body(i);
      const held = h?.i === i;
      if (b.travel) {
        const off = Math.hypot(b.x.to - b.x.v, b.y.to - b.y.v);
        furthest = Math.max(furthest, off);
        if (this.beat > 0 && this.arrangement === "pile") b.travel = false;
        else {
          b.lift.to = Math.min(0.75, off / 170);
          if (off < 1.5) b.travel = false;
        }
      }
      if (held && h) {
        // the paper drags behind the hand and swings about the point it is held by
        const a = (b.turn.v * Math.PI) / 180;
        const gx = h.gx * Math.cos(a) - h.gy * Math.sin(a);
        const gy = h.gx * Math.sin(a) + h.gy * Math.cos(a);
        const pull = clamp(gx * h.vy - gy * h.vx, -9e4, 9e4) * 0.0125 * (150 / this.pw);
        b.tipX.to = clamp(-h.vy * 0.0075, -11, 11);
        b.tipY.to = clamp(h.vx * 0.0075, -11, 11);
        for (let n = 0; n < steps; n++) {
          b.turn.d += pull * e;
          run(b.turn);
          run(b.lift);
          run(b.size);
          run(b.tipX);
          run(b.tipY);
        }
        this.follow(b, h);
        const fade = Math.exp(-dt * 9);
        h.vx *= fade;
        h.vy *= fade;
        if (Math.abs(h.vx) + Math.abs(h.vy) > 4 || moving(b.turn, 0.02) || moving(b.lift, 0.004) || moving(b.tipX, 0.02) || moving(b.tipY, 0.02)) busy = true;
      } else {
        b.tipX.to = b.tipY.to = 0;
        for (let n = 0; n < steps; n++) for (const s of [b.x, b.y, b.turn, b.lift, b.size, b.tipX, b.tipY, b.flip]) run(s);
        if (moving(b.x, 0.04) || moving(b.y, 0.04) || moving(b.turn, 0.012) || moving(b.lift, 0.004) || moving(b.size, 0.0012) || moving(b.tipX, 0.02) || moving(b.tipY, 0.02) || moving(b.flip, 0.1)) busy = true;
        else {
          for (const s of [b.x, b.y, b.turn, b.lift, b.size, b.tipX, b.tipY, b.flip]) {
            s.v = s.to;
            s.d = 0;
          }
          if (b.base !== 1 && b.size.to === 1) {
            this.rebase(i, 1);
            this.stack();
          }
        }
      }
      this.paint(i);
    });
    // squaring the pile: once they are in, a push from the sides, then up, and knocked down on the table
    if (this.arrangement === "pile" && this.beat < 3) {
      this.since += dt;
      if (this.beat === 0 ? furthest < this.pw * 0.08 || this.since > 0.7 : this.since > (this.beat === 1 ? 0.2 : 0.17)) {
        this.beat++;
        this.since = 0;
        this.prints.forEach((p, i) => {
          if (this.aside.has(p.id) || i === this.up) return;
          const b = this.body(i);
          b.travel = false;
          // the hand on the left pushes a little harder, and it comes down with some weight
          if (this.beat === 1) b.x.d += this.pw * 0.85;
          else if (this.beat === 3) b.y.d += this.pw * 1.2;
        });
        this.aim();
      }
      busy = true;
    }
    if (busy) this.raf = requestAnimationFrame(this.tick);
    else this.rest();
  };

  private rest() {
    this.stop();
    if (this.stage) delete this.stage.dataset.moving;
  }

  /** Straight to the end: reduced motion, off screen, first layout, a resize. */
  finish() {
    this.stop();
    this.beat = 3;
    this.prints.forEach((_, i) => {
      const b = this.body(i);
      b.travel = false;
      if (this.arrangement === "pile" && i !== this.up && i !== this.near) {
        const h = this.home(i);
        b.x.to = h.x;
        b.y.to = h.y;
        b.turn.to = h.turn;
        b.lift.to = 0;
      }
      if (this.hold?.i === i) return;
      for (const s of [b.x, b.y, b.turn, b.lift, b.size, b.tipX, b.tipY, b.flip]) {
        s.v = s.to;
        s.d = 0;
      }
      if (b.base !== 1 && b.size.to === 1) this.rebase(i, 1);
      this.paint(i);
    });
    this.stack();
    this.rest();
  }

  private paint(i: number) {
    const el = this.els.get(this.prints[i].id);
    if (!el) return;
    const b = this.body(i);
    const lift = b.lift.v;
    const L = clamp(lift, 0, 1.6);
    const W = this.pw * b.base;
    const big = b.size.v;
    const s = (big / b.base) * (1 + (0.045 * lift) / big ** 4);
    const [cast, contact, paper] = el.children as unknown as HTMLElement[];
    const n = (v: number) => Math.round(v * 1000) / 1000;
    el.style.transform = `translate(${n(b.x.v - W / 2)}px, ${n(b.y.v - (W * this.tall) / 2 - 7 * lift)}px)`;
    const turn = `rotate(${n(b.turn.v)}deg) scale(${n(s)})`;
    const flip = b.flip.v;
    const round = Math.abs(Math.cos((flip * Math.PI) / 180));
    const tipped = Math.abs(b.tipX.v) + Math.abs(b.tipY.v) > 0.02 || flip > 0.05;
    paper.style.transform = tipped ? `perspective(${Math.round(W * 5)}px) rotateX(${n(b.tipX.v)}deg) rotateY(${n(b.tipY.v + flip)}deg) ${turn}` : turn;
    // one light, high on the left: whatever the paper's angle, its shadow falls right and down
    cast.style.transform = `translate(${n(3 + 11 * L)}px, ${n(5 + 21 * L + 7 * lift)}px) ${turn}${tipped ? ` scaleX(${n(Math.max(0.12, round))})` : ""}`;
    // nearer the eye it is further from the table, so its shadow is wider and fainter
    cast.style.opacity = String(n(Math.min(1, L) / (1 + 0.75 * Math.max(0, big - 1))));
    contact.style.transform = `translateY(${n(7 * lift)}px) ${turn}`;
    contact.style.opacity = String(n(clamp(1 - 1.5 * L, 0, 1)));
    const over = flip > 90;
    if (over !== "over" in paper.dataset) {
      if (over) paper.dataset.over = "";
      else delete paper.dataset.over;
    }
    if (flip > 0.05 || paper.style.getPropertyValue("--dim")) paper.style.setProperty("--dim", flip > 0.05 ? String(n(1 - round)) : "");
  }
}
const moving = (s: Spring, near: number) => Math.abs(s.to - s.v) > near || Math.abs(s.d) > near * 14;

/* --------------------------------------------------------------- controls */

const PENCIL = "M2 3.6C14 1.8 27 2.9 41 2.2s28 1.4 41 .5 22-.7 36 .3";
const GLYPHS: Record<PrintsArrangement, React.ReactNode> = {
  table: (
    <>
      <rect x="2.2" y="4.4" width="7.4" height="8.6" rx="0.6" transform="rotate(-9 5.9 8.7)" />
      <rect x="11.6" y="2.4" width="7.4" height="8.6" rx="0.6" transform="rotate(8 15.3 6.7)" />
    </>
  ),
  pile: (
    <>
      <rect x="5.4" y="2.4" width="8" height="9.4" rx="0.6" />
      <path d="M15 4.2v9.2H7M16.7 6v9.1H8.8" />
    </>
  ),
  sheet: (
    <>
      <rect x="2.6" y="2" width="4.4" height="5.4" rx="0.5" />
      <rect x="8.8" y="2" width="4.4" height="5.4" rx="0.5" />
      <rect x="15" y="2" width="4.4" height="5.4" rx="0.5" />
      <rect x="2.6" y="9.2" width="4.4" height="5.4" rx="0.5" />
      <rect x="8.8" y="9.2" width="4.4" height="5.4" rx="0.5" />
      <rect x="15" y="9.2" width="4.4" height="5.4" rx="0.5" />
    </>
  ),
};
const NAMES: Record<PrintsArrangement, string> = { table: "On the table", pile: "In a pile", sheet: "Laid out" };
const SAID: Record<PrintsArrangement, string> = { table: "Back on the table.", pile: "Gathered into a pile.", sheet: "Laid out in rows." };

/** Is this point on some writing? Text on a held-up print can be selected; the paper round it is still the print. */
function onWriting(el: Element | null, x: number, y: number) {
  if (!el) return false;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walk.nextNode()) {
    range.selectNodeContents(walk.currentNode);
    for (const r of range.getClientRects()) if (x >= r.left - 3 && x <= r.right + 3 && y >= r.top && y <= r.bottom) return true;
  }
  return false;
}

const captionOf = (p: Print) => (p.caption ? `${p.caption}. ${p.alt}` : p.alt);

/**
 * A handful of prints on a table: gather them, lay them out, push one aside, hold one up to look.
 */
export function Prints({
  prints,
  label,
  arrangement: controlled,
  defaultArrangement = "table",
  onArrangementChange,
  onChoose,
  onPlacesChange,
  ratio = 1,
  printWidth = 200,
  columns,
  controls = true,
  className,
  style,
}: PrintsProps) {
  const n = prints.length;
  const tall = heightOf(ratio);
  const colsOf: [number, number] = columns ?? [across(n, false), across(n, true)];
  const [own, setOwn] = useState(defaultArrangement);
  const arrangement = controlled ?? own;
  const [up, setUp] = useState<number | null>(null);
  const [turned, setTurned] = useState(false);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [said, setSaid] = useState("");
  const stageRef = useRef<HTMLUListElement>(null);
  const [table] = useState(() => new Table());
  const buttons = useRef<(HTMLDivElement | null)[]>([]);
  /** A pointer went down: which one, on what, and whether it has become a drag. */
  const press = useRef<{ id: number; i: number; x: number; y: number; type: string; swipe: boolean; timer: number } | null>(null);
  const handled = useRef(0);
  const quick = useRef({ x: 0, y: 0, t: 0, timer: 0 });
  const pencil = `pencil${useId().replace(/[^\w-]/g, "")}`;
  /** Bottom to top, before anything has been touched. The table keeps it from then on. */
  const [first] = useState(() => laid(prints));
  const shown = Math.min(active, Math.max(0, n - 1));

  const say = (text: string) => setSaid((p) => (p === text ? `${text} ` : text));

  // the table always works from the latest props
  table.prints = prints;
  table.colsOf = colsOf;
  table.tall = tall;

  /* ------------------------------------------------ measure and arrange */

  useIsoLayout(() => {
    const stage = stageRef.current;
    if (!stage) return;
    table.stage = stage;
    table.arrangement = arrangement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const prefer = () => (table.still = motion.matches);
    prefer();
    motion.addEventListener("change", prefer);
    const fit = () => {
      const first = stage.querySelector<HTMLElement>("[data-ruler]");
      if (!first || !stage.clientWidth) return;
      table.measure(stage.clientWidth, stage.clientHeight, first.offsetWidth, first.offsetLeft > 0);
      table.aim();
      // a held-up print is laid out for the table it is on
      if (table.up !== null) {
        const b = table.body(table.up);
        b.base = 1;
        table.aim();
      }
      table.finish();
      setReady(true);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    const io = new IntersectionObserver(([e]) => {
      table.seen = e.isIntersecting;
      if (!e.isIntersecting && "moving" in stage.dataset) table.finish();
    });
    io.observe(stage);
    return () => {
      motion.removeEventListener("change", prefer);
      ro.disconnect();
      io.disconnect();
      table.stop();
      window.clearTimeout(quick.current.timer);
      window.clearTimeout(press.current?.timer);
    };
  }, []);

  // prints added or taken away, or a different shape
  const ids = prints.map((p) => p.id).join("\n");
  const firstIds = useRef(ids);
  useIsoLayout(() => {
    if (firstIds.current === ids) return;
    firstIds.current = ids;
    const known = new Set(prints.map((p) => p.id));
    const fresh = prints.map((p, i) => (table.bodies.has(p.id) ? -1 : i)).filter((i) => i >= 0);
    for (const id of table.bodies.keys())
      if (!known.has(id)) {
        table.bodies.delete(id);
        table.order = table.order.filter((o) => o !== id);
      }
    if (table.up !== null && table.up >= prints.length) look(null);
    // a new print is put down from just above where it goes
    for (const i of fresh) {
      const b = table.body(i);
      const h = table.home(i);
      Object.assign(b.x, { v: h.x });
      Object.assign(b.y, { v: h.y - 26 });
      Object.assign(b.turn, { v: h.turn * 2 });
      b.lift.v = 0.9;
    }
    table.stack();
    table.aim();
  }, [ids]);

  const arranged = useRef(arrangement);
  useIsoLayout(() => {
    if (arranged.current === arrangement) return;
    arranged.current = arrangement;
    if (table.up !== null) look(null);
    // what was last in the hand goes on top of the pile
    table.arrange(arrangement);
    if (table.still) stageRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
  }, [arrangement]);

  // a finger that has picked a print up must not also scroll the page
  useEffect(() => {
    const stage = stageRef.current;
    const keep = (e: TouchEvent) => {
      if ((table.hold || press.current?.swipe) && e.cancelable) e.preventDefault();
    };
    stage?.addEventListener("touchmove", keep, { passive: false });
    return () => stage?.removeEventListener("touchmove", keep);
  }, [table]);

  const rearrange = (to: PrintsArrangement) => {
    if (to === arrangement) {
      // the same again: tidy up whatever has been pulled out of it
      if (table.aside.size) table.arrange(to);
      return;
    }
    if (controlled === undefined) setOwn(to);
    onArrangementChange?.(to);
    say(SAID[to]);
  };

  /* --------------------------------------------------------- hold one up */

  function look(i: number | null) {
    const was = table.up;
    table.turned = false;
    setTurned(false);
    setUp(i);
    table.look(i);
    if (i !== null) {
      setActive(i);
      say(`${captionOf(prints[i])} Held up, ${i + 1} of ${n}.`);
    } else if (was !== null) say("Put back.");
    if (table.still) stageRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
  }
  const choose = (i: number) => {
    if (table.up === i) return look(null);
    let stop = false;
    onChoose?.(prints[i], { preventDefault: () => (stop = true) });
    if (!stop) look(i);
  };
  const step = (by: number) => {
    if (up === null) return;
    const to = up + by;
    if (to < 0 || to >= n) return;
    look(to);
    buttons.current[to]?.focus({ preventScroll: true });
  };
  const putBack = () => {
    const i = up;
    look(null);
    if (i !== null) buttons.current[i]?.focus({ preventScroll: true });
  };
  const turnOver = () => {
    table.turned = !table.turned;
    setTurned(table.turned);
    table.aim();
    const el = up !== null ? buttons.current[up]?.querySelector("[data-slot=moon-prints-back]") : null;
    const words: string[] = [];
    const read = (node: Node) => (node.nodeType === Node.TEXT_NODE ? words.push(node.textContent?.trim() ?? "") : node.childNodes.forEach(read));
    if (el) read(el);
    say(table.turned ? `The back: ${words.filter(Boolean).join(" ")}` : "The front.");
  };

  /* ------------------------------------------------------------- pointer */

  const point = (e: { clientX: number; clientY: number }) => {
    const r = stageRef.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const hover = (i: number | null) => {
    if (table.near === i) return;
    table.near = i;
    if (i !== null) {
      table.raise(i);
      if (stageRef.current) stageRef.current.dataset.over = "";
    } else if (stageRef.current) delete stageRef.current.dataset.over;
    table.aim();
  };
  const settle = (cancel: boolean, t: number) => {
    const p = press.current;
    press.current = null;
    table.pressed = false;
    if (!p) return;
    window.clearTimeout(p.timer);
    if (table.hold) {
      table.drop(t, cancel);
      if (!cancel) {
        setActive(p.i);
        say(`${prints[p.i].caption ?? prints[p.i].alt} moved.`);
        if (table.arrangement === "table") onPlacesChange?.(Object.fromEntries(prints.map((q, i) => [q.id, table.place(i)])));
      }
    }
  };
  const lift = (e: { clientX: number; clientY: number; timeStamp: number }) => {
    const p = press.current;
    if (!p) return;
    window.clearTimeout(p.timer);
    const [x, y] = point(e);
    table.pressed = false;
    if (stageRef.current) stageRef.current.dataset.holding = "";
    table.grab(p.i, x, y, e.timeStamp);
  };
  const letGo = () => {
    if (stageRef.current) delete stageRef.current.dataset.holding;
  };

  return (
    <div
      data-slot="moon-prints"
      role="group"
      aria-label={label}
      className={cn("moon-prints", className)}
      style={
        {
          "--cols-narrow": Math.min(colsOf[0], n || 1),
          "--rows-narrow": Math.ceil(n / colsOf[0]) || 1,
          "--cols-wide": Math.min(colsOf[1], n || 1),
          "--rows-wide": Math.ceil(n / colsOf[1]) || 1,
          "--max": `${printWidth}px`,
          "--tall": tall,
          "--ratio": ratio,
          "--prints-lead": `url(#${pencil})`,
          ...style,
        } as React.CSSProperties
      }
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (table.hold) {
          settle(true, e.timeStamp);
          letGo();
        } else if (up !== null) putBack();
        else return;
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      {/* pencil: the lead catches the tooth of the paper and misses the hollows */}
      <svg aria-hidden className="moon-prints-defs">
        <filter id={pencil} x="-2%" y="-10%" width="104%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.62 0.7" numOctaves="2" seed="7" result="tooth" />
          <feDisplacementMap in="SourceGraphic" in2="tooth" scale="0.7" xChannelSelector="R" yChannelSelector="G" result="shaky" />
          <feColorMatrix in="tooth" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.3 2.12" result="grain" />
          <feComposite in="shaky" in2="grain" operator="in" />
        </filter>
      </svg>
      <ul
        ref={stageRef}
        role="list"
        onContextMenu={(e) => {
          // a long press is picking the print up
          if (press.current?.type === "touch") e.preventDefault();
        }}
        data-slot="moon-prints-table"
        data-arrangement={arrangement}
        data-up={up !== null ? "" : undefined}
        data-ready={ready || arrangement === "table" ? "" : undefined}
        className="moon-prints-table"
        onPointerDown={(e) => {
          if (e.button !== 0 || press.current) return;
          const [x, y] = point(e);
          const i = table.at(x, y);
          if (up !== null && i === null) {
            handled.current = e.timeStamp;
            return look(null);
          }
          if (i === null) return;
          if (up !== null && e.pointerType !== "touch" && onWriting((e.target as Element).closest("[data-slot=moon-prints-caption], [data-slot=moon-prints-back]"), e.clientX, e.clientY)) {
            handled.current = Infinity;
            return;
          }
          handled.current = 0;
          const touch = e.pointerType === "touch";
          press.current = {
            id: e.pointerId,
            i,
            x: e.clientX,
            y: e.clientY,
            type: e.pointerType,
            swipe: false,
            // a finger that rests on a print picks it up; one that moves off up or down is scrolling
            timer: touch && up === null ? window.setTimeout(() => lift({ clientX: e.clientX, clientY: e.clientY, timeStamp: performance.now() }), 260) : 0,
          };
          if (up === null) {
            table.pressed = !touch;
            if (table.near !== i) hover(i);
            else table.aim();
          }
        }}
        onPointerMove={(e) => {
          const p = press.current;
          const [x, y] = point(e);
          if (p) {
            if (p.id !== e.pointerId) return;
            const dx = e.clientX - p.x;
            const dy = e.clientY - p.y;
            if (up !== null) {
              // held up: a sideways push shows the next one
              if (!p.swipe && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
                p.swipe = true;
                stageRef.current?.setPointerCapture(e.pointerId);
              }
              if (p.swipe && !table.still) {
                const b = table.body(up);
                const end = (dx > 0 && up === 0) || (dx < 0 && up === n - 1);
                b.x.to = table.w / 2 + dx * (end ? 0.25 : 0.85);
                b.turn.to = dx * 0.012;
                set(b.x, 900, 1);
                table.wake();
              }
              return;
            }
            if (!table.hold && Math.hypot(dx, dy) > (p.type === "touch" ? 7 : 4)) {
              if (p.type === "touch" && Math.abs(dy) > Math.abs(dx)) return window.clearTimeout(p.timer);
              stageRef.current?.setPointerCapture(e.pointerId);
              lift(e);
            }
            table.drag(x, y, e.timeStamp);
            return;
          }
          if (e.pointerType === "touch" || up !== null) return;
          // a hand passing over quickly disturbs nothing; one that slows down is answered at once
          const q = quick.current;
          const speed = Math.hypot(e.clientX - q.x, e.clientY - q.y) / Math.max(1, e.timeStamp - q.t);
          Object.assign(q, { x: e.clientX, y: e.clientY, t: e.timeStamp });
          window.clearTimeout(q.timer);
          const i = table.at(x, y);
          if (i === table.near) return;
          if (speed > 1.5) q.timer = window.setTimeout(() => hover(table.at(x, y)), 45);
          else hover(i);
        }}
        onPointerUp={(e) => {
          const p = press.current;
          if (handled.current === Infinity) handled.current = e.timeStamp;
          if (!p || p.id !== e.pointerId) return;
          handled.current = e.timeStamp;
          if (up !== null) {
            press.current = null;
            const dx = e.clientX - p.x;
            if (!p.swipe) return look(null);
            const by = dx < 0 ? 1 : -1;
            if (Math.abs(dx) > Math.min(90, table.w * 0.16) && up + by >= 0 && up + by < n) step(by);
            else table.aim();
            return;
          }
          const dragged = !!table.hold;
          settle(false, e.timeStamp);
          letGo();
          if (dragged) return;
          hover(null);
          choose(p.i);
        }}
        onPointerCancel={(e) => {
          if (press.current?.id !== e.pointerId) return;
          settle(true, e.timeStamp);
          letGo();
          table.pressed = false;
          hover(null);
          table.aim();
        }}
        onPointerLeave={() => {
          window.clearTimeout(quick.current.timer);
          if (!press.current && !buttons.current[shown]?.matches(":focus-visible")) hover(null);
        }}
      >
        {/* tells the script what the stylesheet decided: how wide a print is, and which set of columns */}
        <li aria-hidden role="presentation" data-ruler="" className="moon-prints-ruler" />
        <li aria-hidden role="presentation" className="moon-prints-veil" />
        {prints.map((p, i) => {
          const held = up === i;
          const [narrow, wide] = colsOf.map((c) => scatter(prints, i, Math.min(c, n), tall));
          return (
            <li
              key={p.id}
              ref={(el) => {
                if (el) table.els.set(p.id, el);
                else table.els.delete(p.id);
              }}
              className="moon-prints-item"
              data-up={held ? "" : undefined}
              style={
                {
                  "--xn": narrow.x,
                  "--yn": narrow.y,
                  "--tn": `${narrow.turn}deg`,
                  "--xw": wide.x,
                  "--yw": wide.y,
                  "--tw": `${wide.turn}deg`,
                  zIndex: first.indexOf(p.id) + 1,
                } as React.CSSProperties
              }
            >
              <span aria-hidden className="moon-prints-cast" />
              <span aria-hidden className="moon-prints-contact" />
              <div
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                role="button"
                tabIndex={i === shown ? 0 : -1}
                aria-label={captionOf(p)}
                aria-describedby={held && turned ? `${pencil}-back` : undefined}
                aria-expanded={held}
                data-slot="moon-prints-print"
                className="moon-prints-paper"
                onClick={(e) => {
                  // the pointer has already dealt with this one; what is left is a keyboard or a screen reader
                  if (e.timeStamp - handled.current < 400) return;
                  choose(i);
                }}
                onFocus={(e) => {
                  setActive(i);
                  if (up === null && e.currentTarget.matches(":focus-visible")) hover(i);
                }}
                onBlur={() => {
                  if (!press.current) hover(null);
                }}
                onKeyDown={(e) => {
                  if (e.altKey || e.metaKey || e.ctrlKey) return;
                  const k = e.key;
                  if (k === "Enter" || k === " ") {
                    e.preventDefault();
                    if (!e.repeat) choose(i);
                    return;
                  }
                  const dir = k === "ArrowRight" ? [1, 0] : k === "ArrowLeft" ? [-1, 0] : k === "ArrowDown" ? [0, 1] : k === "ArrowUp" ? [0, -1] : null;
                  if (dir && e.shiftKey && up === null) {
                    // push it aside
                    e.preventDefault();
                    const h = table.home(i);
                    const to = { x: (h.x - table.w / 2) / table.pw + dir[0] * 0.12, y: (h.y - table.h / 2) / table.pw + dir[1] * 0.12, turn: h.turn || 2 };
                    const lim = [(table.w / table.pw - 1) / 2 - 0.03, (table.h / table.pw - tall) / 2 - 0.03];
                    table.put(i, { x: clamp(to.x, -lim[0], lim[0]), y: clamp(to.y, -lim[1], lim[1]), turn: to.turn });
                    table.aim();
                    if (table.arrangement === "table") onPlacesChange?.(Object.fromEntries(prints.map((q, j) => [q.id, table.place(j)])));
                    return;
                  }
                  const row = arrangement === "sheet" && up === null ? table.cols : 1;
                  const to = k === "Home" ? 0 : k === "End" ? n - 1 : dir ? i + dir[0] + dir[1] * row : null;
                  if (to === null) return;
                  e.preventDefault();
                  if (to < 0 || to >= n || to === i) return;
                  if (up !== null) step(to - up);
                  else buttons.current[to]?.focus({ preventScroll: true });
                }}
              >
                <span className="moon-prints-front">
                  <span className="moon-prints-picture">
                    <Picture src={p.src} alt={p.alt} />
                  </span>
                  {p.caption && (
                    <span data-slot="moon-prints-caption" className="moon-prints-caption" style={{ rotate: `${(chance(p.id, 21) - 0.6) * 1.6}deg` }}>
                      {p.caption}
                    </span>
                  )}
                </span>
                {held && p.back && (
                  <span id={`${pencil}-back`} data-slot="moon-prints-back" className="moon-prints-back" aria-hidden={!turned || undefined}>
                    {p.src && <img aria-hidden alt="" src={p.src} className="moon-prints-ghost" draggable={false} />}
                    <span className="moon-prints-note">{p.back}</span>
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {controls && n > 0 && (
        <div data-slot="moon-prints-controls" className="moon-prints-controls">
          <div role="group" aria-label="Arrange the prints" className="moon-prints-row" inert={up !== null} data-off={up !== null ? "" : undefined}>
            {(["table", "pile", "sheet"] as const).map((a) => (
              <button key={a} type="button" aria-pressed={arrangement === a} className="moon-prints-tool" onClick={() => rearrange(a)}>
                <svg aria-hidden viewBox="0 0 22 17" className="moon-prints-glyph">
                  {GLYPHS[a]}
                </svg>
                <span className="moon-prints-name">
                  {NAMES[a]}
                  <svg aria-hidden viewBox="0 0 120 6" preserveAspectRatio="none" className="moon-prints-mark">
                    <path d={PENCIL} pathLength={1} />
                  </svg>
                </span>
              </button>
            ))}
          </div>
          <div role="group" aria-label="The print you are holding" className="moon-prints-row" inert={up === null} data-off={up === null ? "" : undefined}>
            <button type="button" aria-label="Previous print" aria-disabled={!up || undefined} className="moon-prints-tool moon-prints-arrow" onClick={() => step(-1)}>
              <ChevronLeft aria-hidden className="size-4" strokeWidth={1.75} />
            </button>
            <span className="moon-prints-count tabular-nums">
              {(up ?? shown) + 1} of {n}
            </span>
            <button type="button" aria-label="Next print" aria-disabled={up === n - 1 || undefined} className="moon-prints-tool moon-prints-arrow" onClick={() => step(1)}>
              <ChevronRight aria-hidden className="size-4" strokeWidth={1.75} />
            </button>
            {prints[up ?? shown]?.back != null && (
              <button type="button" className="moon-prints-tool" aria-pressed={turned} onClick={turnOver}>
                Turn over
              </button>
            )}
            <button type="button" className="moon-prints-tool" onClick={putBack}>
              Put back
            </button>
          </div>
        </div>
      )}
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

/** The picture itself: comes up on the paper when it has loaded; if it never does, its description is written there instead. */
function Picture({ src, alt }: { src?: string; alt: string }) {
  const [state, setState] = useState<{ src?: string; now: "waiting" | "here" | "failed" }>({ now: "waiting" });
  const now = state.src === src ? state.now : "waiting";
  if (src && now === "failed") return <span className="moon-prints-lost">{alt}</span>;
  if (!src) return null;
  return (
    <img
      ref={(el) => {
        // already loaded before the script arrived
        if (el?.complete && el.naturalWidth && now === "waiting") setState({ src, now: "here" });
      }}
      src={src}
      alt=""
      draggable={false}
      decoding="async"
      data-here={now === "here" ? "" : undefined}
      onLoad={() => setState({ src, now: "here" })}
      onError={() => setState({ src, now: "failed" })}
    />
  );
}
