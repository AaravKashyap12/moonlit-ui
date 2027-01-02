"use client";

import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HandClock } from "./hand-clock";
import { pressAhead } from "./press-ahead";
import "./moonlit.css";
import "./music-box.css";

/*
 * Music box: write something, and hear it.
 *
 * The kind that reads a paper strip. Your words are punched into the paper as letters made of holes; turn
 * the crank and the strip runs through, and every hole plucks the tooth above it. The fifteen teeth are
 * tuned to five notes over three octaves, a scale with no two notes that quarrel, so any word is a tune.
 * A row of holes along the foot keeps time underneath, and looks like a border.
 *
 * The crank is the instrument: turn it slowly and it plays slowly, stop and it stops, turn it back and the
 * paper goes back without a sound, as on a real one. Or let it turn itself. Press the paper to punch a
 * hole of your own, or to patch one.
 *
 * The strip, the box and the comb are one canvas, drawn only while something is turning or ringing. The
 * sound is made here, one note at a time, the first time each is needed.
 */

/** A strip is a list of columns. In each, bit 0 is the top row, the highest note. */
export type MusicStrip = readonly number[];

export type MusicBoxProps = Omit<React.ComponentProps<"section">, "onChange" | "color"> & {
  /** What is punched in the paper. */
  words?: string;
  defaultWords?: string;
  onWordsChange?: (words: string) => void;
  /** A tune of your own instead of words, as columns of holes. */
  strip?: MusicStrip;
  /** The strip as it is now: after new words, or a hole punched by hand. */
  onStripChange?: (strip: number[]) => void;
  /** Lets people write their own words and punch their own holes. */
  editable?: boolean;
  maxLength?: number;
  /** The enamel of the box. */
  color?: string;
  /** 0 to 1. */
  volume?: number;
  onPlayingChange?: (playing: boolean) => void;
};

const ROWS = 15;
/** Five notes over three octaves, from the top row down. */
const NOTES = [98, 96, 93, 91, 89, 86, 84, 81, 79, 77, 74, 72, 69, 67, 65];
/** The letters stand on the tenth row; the border runs along the last two. */
const HEAD = 3;
const PER_TURN = 8;
const PACE = 5.4; // columns a second, when it turns itself
const GAP = 7;

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mod = (v: number, m: number) => ((v % m) + m) % m;

/* ------------------------------------------------------------------ words into holes */

/** Capitals and figures, five across and seven down. Each is five columns; the lowest bit is the top. */
const FACE: Record<string, number[]> = {
  A: [126, 9, 9, 9, 126], B: [127, 73, 73, 73, 54], C: [62, 65, 65, 65, 34], D: [127, 65, 65, 65, 62], E: [127, 73, 73, 65], F: [127, 9, 9, 1],
  G: [62, 65, 73, 73, 58], H: [127, 8, 8, 8, 127], I: [65, 127, 65], J: [32, 64, 64, 63], K: [127, 8, 20, 34, 65], L: [127, 64, 64, 64],
  M: [127, 2, 12, 2, 127], N: [127, 4, 8, 16, 127], O: [62, 65, 65, 65, 62], P: [127, 9, 9, 9, 6], Q: [62, 65, 81, 33, 94], R: [127, 9, 25, 41, 70],
  S: [38, 73, 73, 73, 50], T: [1, 1, 127, 1, 1], U: [63, 64, 64, 64, 63], V: [15, 48, 64, 48, 15], W: [63, 64, 56, 64, 63], X: [99, 20, 8, 20, 99],
  Y: [7, 8, 112, 8, 7], Z: [97, 81, 73, 69, 67], "0": [62, 81, 73, 69, 62], "1": [66, 127, 64], "2": [98, 81, 73, 73, 70], "3": [34, 65, 73, 73, 54],
  "4": [24, 20, 18, 127, 16], "5": [39, 69, 69, 69, 57], "6": [60, 74, 73, 73, 48], "7": [1, 113, 9, 5, 3], "8": [54, 73, 73, 73, 54], "9": [6, 73, 73, 41, 30],
  "!": [95], "?": [2, 1, 81, 9, 6], ".": [64], ",": [128, 64], "'": [3], "-": [8, 8, 8], "&": [54, 73, 86, 32, 80], ":": [36], "+": [8, 28, 8], "/": [96, 24, 6, 1], "\u2665": [14, 31, 62, 124, 62, 31, 14],
};
/** Any other letter, from any alphabet, drawn small and read off dot by dot. */
const others = new Map<string, number[]>();
function dots(ch: string): number[] {
  const known = others.get(ch);
  if (known) return known;
  let cols: number[] = [];
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = 22;
    c.height = 12;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.font = "600 10px sans-serif";
    g.textBaseline = "alphabetic";
    g.fillText(ch, 3, 9);
    const d = g.getImageData(0, 0, 22, 12).data;
    cols = Array.from({ length: 22 }, (_, x) => Array.from({ length: 10 }, (_, y) => (d[(y * 22 + x) * 4 + 3] > 118 ? 1 << y : 0)).reduce((a, b) => a | b, 0) >> 1);
    while (cols.length && !cols[0]) cols.shift();
    while (cols.length && !cols[cols.length - 1]) cols.pop();
  }
  others.set(ch, cols);
  return cols;
}
/** The strip some words make: the letters, and the border that keeps time under them. */
export function punchWords(words: string): number[] {
  const cols: number[] = [0, 0];
  const plain = words.normalize("NFD").replace(/([A-Za-z])\p{M}+/gu, "$1").normalize("NFC").toUpperCase();
  for (const ch of plain) {
    if (/\s/.test(ch)) cols.push(0, 0, 0);
    else cols.push(...(FACE[ch] ?? dots(ch)).map((b) => b << HEAD), 0);
  }
  // to a whole number of turns, so the border meets itself where the strip is joined
  const long = Math.max(16, Math.ceil((cols.length + GAP) / PER_TURN) * PER_TURN);
  while (cols.length < long) cols.push(0);
  return cols.map((b, i) => b | (i % 8 === 0 ? 1 << 14 : 0) | (i % 8 === 4 ? 1 << 13 : 0) | (i % 8 === 6 ? 1 << 13 : 0));
}

/* ------------------------------------------------------------------ the sound */

class Comb {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private notes = new Map<number, AudioBuffer>();
  volume = 0.7;
  /** Must come from a press, or browsers keep it silent. */
  wake() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext());
      const out = (this.out = ctx.createGain());
      out.gain.value = this.volume;
      // the wooden table it stands on: a little body under the steel, and a short echo of the room
      const table = ctx.createBiquadFilter();
      table.type = "peaking";
      table.frequency.value = 520;
      table.Q.value = 0.9;
      table.gain.value = 4;
      const echo = ctx.createDelay(0.3);
      echo.delayTime.value = 0.083;
      const back = ctx.createGain();
      back.gain.value = 0.17;
      const dull = ctx.createBiquadFilter();
      dull.type = "lowpass";
      dull.frequency.value = 2600;
      const safe = ctx.createDynamicsCompressor();
      safe.threshold.value = -12;
      safe.ratio.value = 5;
      out.connect(table).connect(safe).connect(ctx.destination);
      table.connect(echo).connect(dull).connect(back).connect(safe);
      back.connect(echo);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }
  setVolume(v: number) {
    this.volume = clamp(v, 0, 1);
    if (this.ctx) this.out?.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
  }
  /** One steel tooth: held at one end, so its overtones are 6.27 and 17.5 times the note, and gone at once. */
  private tooth(row: number) {
    const ctx = this.ctx!;
    let b = this.notes.get(row);
    if (b) return b;
    const f = 440 * 2 ** ((NOTES[row] - 69) / 12);
    const rate = ctx.sampleRate;
    const ring = 0.42 + row * 0.055;
    const n = Math.floor(rate * Math.min(3.2, ring * 5));
    b = ctx.createBuffer(1, n, rate);
    const d = b.getChannelData(0);
    // A wave dying away, each step worked out from the two before it. A sine and a power for every one of a hundred
    // thousand steps would hold the page up as the first note is plucked.
    const wave = (hertz: number, loud: number, fall: number) => {
      const w = (Math.PI * 2 * hertz) / rate;
      const less = Math.exp(-1 / (fall * rate));
      const [a, c] = [2 * less * Math.cos(w), less * less];
      let was = (-loud * Math.sin(w)) / less;
      let now = 0;
      for (let i = 0; i < n; i++) {
        d[i] += now;
        const next = a * now - c * was;
        was = now;
        now = next;
      }
    };
    wave(f, 1, ring);
    wave(f * 2.003, 0.18, ring * 0.4);
    if (f * 6.27 < rate / 2.2) wave(f * 6.27, 0.2, 0.045);
    const [click, start, end] = [Math.floor(rate * 0.012), Math.ceil(rate * 0.0016), 600];
    for (let i = 0; i < click; i++) d[i] += (Math.random() * 2 - 1) * 0.11 * (1 - i / click);
    for (let i = 0; i < start; i++) d[i] *= i / start;
    for (let i = n - end; i < n; i++) d[i] *= (n - i) / end;
    this.notes.set(row, b);
    return b;
  }
  /** Plucks a column of teeth, a moment from now, one just after another as the holes come round. */
  pluck(rows: number[], soon: number) {
    const { ctx, out } = this;
    if (!ctx || !out || ctx.state === "closed") return;
    const each = 0.2 / Math.sqrt(Math.max(1, rows.length));
    // from the lowest note up, like fingers across strings
    [...rows].reverse().forEach((row, i) => {
      const s = ctx.createBufferSource();
      const g = ctx.createGain();
      s.buffer = this.tooth(row);
      g.gain.value = each * (row > 12 ? 1.25 : 1) * (0.86 + Math.random() * 0.2);
      s.connect(g).connect(out);
      s.start(ctx.currentTime + soon + i * 0.011);
    });
  }
  close() {
    void this.ctx?.close();
    this.ctx = this.out = null;
    this.notes.clear();
  }
}

/* ------------------------------------------------------------------ the drawing */

/** Measures at full size, in pixels. Everything is these times one scale. */
const M = { cell: 11.6, edge: 11, box: 74, wide: 132, over: 13, under: 104, tip: 116, crank: 38 };
const paperHeight = ROWS * M.cell + M.edge * 2;
const boxHeight = M.over + paperHeight + M.under;
/** Room for the shadow under it. */
const HEIGHT = boxHeight + 17;

type Face = { strip: MusicStrip; pos: number; ring: Float32Array; hover: { c: number; r: number } | null; patches: Set<string>; color: string; dark: boolean };

function draw(g: CanvasRenderingContext2D, w: number, k: number, f: Face) {
  const W = w / k;
  const y0 = M.over;
  const n = f.strip.length;
  const cx = (c: number) => M.tip + M.box + (c - f.pos) * M.cell;
  const cy = (r: number) => y0 + M.edge + (r + 0.5) * M.cell;
  g.clearRect(0, 0, W, HEIGHT);

  /* the paper */
  const paper = f.dark ? "#e8eaf0" : "#ffffff";
  g.save();
  g.shadowColor = f.dark ? "rgb(0 0 0 / .5)" : "rgb(12 13 16 / .16)";
  g.shadowBlur = 4 * k;
  g.shadowOffsetY = 1.5 * k;
  g.fillStyle = paper;
  g.fillRect(-20, y0, W + 40, paperHeight);
  g.restore();
  const first = Math.floor(f.pos - (M.tip + M.box) / M.cell) - 1;
  const last = Math.ceil(f.pos + (W - M.tip - M.box) / M.cell) + 1;
  g.lineWidth = 0.7;
  for (let r = 0; r < ROWS; r++) {
    g.strokeStyle = r % 5 === 4 ? "rgb(38 72 150 / .30)" : "rgb(38 72 150 / .15)";
    g.beginPath();
    g.moveTo(0, cy(r));
    g.lineTo(W, cy(r));
    g.stroke();
  }
  for (let c = first; c <= last; c++) {
    if (mod(c, n) % 4) continue;
    g.strokeStyle = mod(c, n) % 8 ? "rgb(38 72 150 / .15)" : "rgb(38 72 150 / .30)";
    g.beginPath();
    g.moveTo(cx(c), y0 + M.edge * 0.6);
    g.lineTo(cx(c), y0 + paperHeight - M.edge * 0.6);
    g.stroke();
  }
  /* where the two ends of the strip are glued together */
  for (let c = Math.ceil(first / n) * n; c <= last; c += n) {
    const x = cx(c - 0.5);
    const q = g.createLinearGradient(x - 9, 0, x, 0);
    q.addColorStop(0, "rgb(12 20 50 / 0)");
    q.addColorStop(1, "rgb(12 20 50 / .1)");
    g.fillStyle = q;
    g.fillRect(x - 9, y0, 9, paperHeight);
    g.fillStyle = "rgb(255 255 255 / .9)";
    g.fillRect(x, y0, 1, paperHeight);
  }
  /* the holes, and any that have been patched */
  const rad = M.cell * 0.385;
  for (let c = first; c <= last; c++) {
    const col = f.strip[mod(c, n)];
    for (let r = 0; r < ROWS; r++) {
      const x = cx(c);
      const y = cy(r);
      if (col & (1 << r)) {
        g.fillStyle = f.dark ? "#14161c" : "#2b303c";
        g.beginPath();
        g.arc(x, y, rad, 0, 7);
        g.fill();
        // the paper has a thickness: dark under its near edge, light on its far one
        g.lineWidth = 1.1;
        g.strokeStyle = "rgb(0 0 0 / .5)";
        g.beginPath();
        g.arc(x + 0.3, y + 0.5, rad - 0.5, Math.PI * 0.95, Math.PI * 1.8);
        g.stroke();
        g.strokeStyle = "rgb(255 255 255 / .85)";
        g.lineWidth = 0.9;
        g.beginPath();
        g.arc(x, y, rad + 0.35, Math.PI * 0.05, Math.PI * 0.75);
        g.stroke();
      } else if (f.patches.has(`${mod(c, n)} ${r}`)) {
        g.fillStyle = f.dark ? "#f4f5f9" : "#f4f6fb";
        g.strokeStyle = "rgb(38 72 150 / .28)";
        g.lineWidth = 0.8;
        g.beginPath();
        g.arc(x, y, rad + 1.2, 0, 7);
        g.fill();
        g.stroke();
      }
    }
  }
  if (f.hover) {
    g.strokeStyle = getComputedStyle(g.canvas).color;
    g.globalAlpha = 0.9;
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(cx(f.hover.c), cy(f.hover.r), rad + 1, 0, 7);
    g.stroke();
    g.globalAlpha = 1;
  }

  /* the box the paper goes through */
  const bx = M.box;
  g.save();
  g.shadowColor = "rgb(6 10 24 / .42)";
  g.shadowBlur = 11 * k;
  g.shadowOffsetX = 2 * k;
  g.shadowOffsetY = 4 * k;
  g.fillStyle = f.color;
  g.beginPath();
  g.roundRect(bx, 0, M.wide, boxHeight, 13);
  g.fill();
  g.restore();
  const enamel = g.createLinearGradient(bx, 0, bx + M.wide, 0);
  enamel.addColorStop(0, "rgb(255 255 255 / .26)");
  enamel.addColorStop(0.05, "rgb(255 255 255 / .07)");
  enamel.addColorStop(0.6, "rgb(0 0 0 / 0)");
  enamel.addColorStop(0.96, "rgb(0 0 0 / .16)");
  enamel.addColorStop(1, "rgb(0 0 0 / .34)");
  g.fillStyle = enamel;
  g.beginPath();
  g.roundRect(bx, 0, M.wide, boxHeight, 13);
  g.fill();
  g.strokeStyle = "rgb(255 255 255 / .42)";
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(bx + 1, 1, M.wide - 2, boxHeight - 2, 12);
  g.stroke();

  /* the window in it, with the comb inside */
  const wx = bx + 11;
  const wy = y0 + 1;
  const ww = M.wide - 22;
  const wh = paperHeight - 2;
  g.save();
  g.fillStyle = "#1a1c22";
  g.beginPath();
  g.roundRect(wx, wy, ww, wh, 7);
  g.fill();
  g.clip();
  const roller = g.createLinearGradient(bx + M.tip - 12, 0, bx + M.tip + 10, 0);
  for (const [at, c] of [[0, "#0d0e12"], [0.25, "#4a4f5b"], [0.45, "#7c8290"], [0.7, "#363a44"], [1, "#0c0d10"]] as const) roller.addColorStop(at, c);
  g.fillStyle = roller;
  g.fillRect(bx + M.tip - 12, wy, 22, wh);
  /* small star wheels, one to a tooth: they turn with the paper */
  for (let r = 0; r < ROWS; r++) {
    const y = cy(r);
    const spin = mod(f.pos * 0.5 + r * 0.13, 1);
    for (let t = 0; t < 3; t++) {
      const at = mod(spin + t / 3, 1);
      g.fillStyle = `rgb(224 229 240 / ${0.15 + 0.75 * Math.sin(at * Math.PI)})`;
      g.fillRect(bx + M.tip - 8 + (1 - at) * 14, y - 1.5, 2, 3);
    }
  }
  const root = wx + 30;
  /* the teeth: a low note's is long and heavy */
  for (let r = 0; r < ROWS; r++) {
    const y = cy(r);
    const start = root + (ROWS - 1 - r) * 1.55;
    const a = f.ring[r];
    const tip = bx + M.tip - 7 - a * 1.6;
    const h = M.cell - 2.6;
    g.fillStyle = `rgb(0 0 0 / ${0.45 - a * 0.2})`;
    g.fillRect(root, y - h / 2 + 1.6 + a * 2.6, tip - root + a, h);
    // while it rings the edges of it are not quite anywhere
    if (a > 0.03) {
      g.fillStyle = `rgb(214 222 238 / ${a * 0.4})`;
      g.fillRect(start, y - h / 2 - a * 1.5, tip - start, h + a * 3);
    }
    const steel = g.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    steel.addColorStop(0, "#ffffff");
    steel.addColorStop(0.22, "#dfe3ea");
    steel.addColorStop(0.75, "#a4aab7");
    steel.addColorStop(1, "#737988");
    g.fillStyle = steel;
    g.beginPath();
    g.moveTo(root - 4, y - h / 2);
    g.lineTo(tip - 3, y - h / 2 + 0.4);
    g.lineTo(tip, y - 1.4);
    g.lineTo(tip, y + 1.4);
    g.lineTo(tip - 3, y + h / 2 - 0.4);
    g.lineTo(root - 4, y + h / 2);
    g.fill();
    if (a > 0.02) {
      g.fillStyle = `rgb(255 255 255 / ${a * 0.85})`;
      g.fillRect(start, y - h / 2 + 0.6, tip - start - 3, h * 0.42);
    }
  }
  /* the plate they are cut from, and what holds it down */
  const plate = g.createLinearGradient(wx, wy, wx + 30, wy + wh);
  plate.addColorStop(0, "#f2f4f8");
  plate.addColorStop(0.45, "#b8bdc9");
  plate.addColorStop(1, "#8a909e");
  g.fillStyle = plate;
  g.fillRect(wx, wy, 31, wh);
  g.fillStyle = "rgb(255 255 255 / .6)";
  g.fillRect(wx + 30, wy, 1, wh);
  for (const at of [0.14, 0.5, 0.86]) {
    const [sx, sy] = [wx + 15, wy + wh * at];
    const head = g.createRadialGradient(sx - 2, sy - 2, 0, sx, sy, 6.5);
    head.addColorStop(0, "#ffffff");
    head.addColorStop(0.6, "#aab0bd");
    head.addColorStop(1, "#6d7380");
    g.fillStyle = head;
    g.beginPath();
    g.arc(sx, sy, 6, 0, 7);
    g.fill();
    g.strokeStyle = "#3a3e49";
    g.lineWidth = 1.5;
    g.beginPath();
    const a = at * 9;
    g.moveTo(sx - Math.cos(a) * 4, sy - Math.sin(a) * 4);
    g.lineTo(sx + Math.cos(a) * 4, sy + Math.sin(a) * 4);
    g.stroke();
  }
  const deep = g.createLinearGradient(0, wy, 0, wy + 12);
  deep.addColorStop(0, "rgb(0 0 0 / .42)");
  deep.addColorStop(1, "rgb(0 0 0 / 0)");
  g.fillStyle = deep;
  g.fillRect(wx, wy, ww, 12);
  g.restore();
  g.strokeStyle = "rgb(0 0 0 / .34)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.roundRect(wx, wy, ww, wh, 7);
  g.stroke();
}

/* ------------------------------------------------------------------ the part */

export function MusicBox({
  words: given, defaultWords = "Hello", onWordsChange, strip: tune, onStripChange, editable = true, maxLength = 24, color = "#0e7a57", volume = 0.7, onPlayingChange, className, "aria-label": name = "Music box", ...props
}: MusicBoxProps) {
  const [own, setOwn] = useState(defaultWords);
  const words = given ?? own;
  const punched = useMemo(() => (tune ? [...tune] : punchWords(words)), [tune, words]);
  const [hand, setHand] = useState<{ of: number[]; strip: number[]; patches: Set<string> } | null>(null);
  const strip = hand && hand.of === punched ? hand.strip : punched;
  const patches = hand && hand.of === punched ? hand.patches : null;
  const [playing, setPlaying] = useState(false);
  const [col, setCol] = useState(0);
  const bench = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const crank = useRef<HTMLDivElement>(null);
  const id = useId();
  const none = useRef(new Set<string>());

  const m = useRef({ pos: 0, v: 0, motor: false, grip: null as { id: number; last: number; t: number; clock: HandClock } | null, ring: new Float32Array(ROWS), hover: null as { c: number; r: number } | null, raf: 0, last: 0, k: 1, w: 0, comb: null as Comb | null, dark: false, seen: true, calm: false, strip, patches: none.current, color, told: 0 });
  Object.assign(m.current, { strip, patches: patches ?? none.current, color });
  const calls = useRef({ onPlayingChange, onStripChange });
  calls.current = { onPlayingChange, onStripChange };

  const paint = useCallback(() => {
    const s = m.current;
    const g = canvas.current?.getContext("2d");
    if (!g || !s.w) return;
    const d = canvas.current!.width / s.w;
    g.setTransform(d * s.k, 0, 0, d * s.k, 0, 0);
    draw(g, s.w, s.k, s);
    if (crank.current) crank.current.style.rotate = `${(s.pos / PER_TURN) * 360}deg`;
  }, []);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      const was = s.pos;
      if (s.grip) {
        // moved by the hand, in pointermove; here only its speed dies away while it is held still
        if (now - s.grip.t > 50) s.v *= Math.exp(-dt * 30);
      } else {
        const want = s.motor ? PACE : 0;
        s.v += (want - s.v) * (1 - Math.exp(-dt * (s.motor ? 5 : 4.2)));
        if (!s.motor && Math.abs(s.v) < 0.05) s.v = 0;
        s.pos += s.v * dt;
        pass(was, s.pos, dt);
      }
      let ringing = false;
      for (let r = 0; r < ROWS; r++) {
        s.ring[r] *= Math.exp(-dt * 4.2);
        if (s.ring[r] < 0.015) s.ring[r] = 0;
        else ringing = true;
      }
      if (s.seen) paint();
      if (now - s.told > 220) {
        s.told = now;
        setCol(Math.floor(mod(s.pos, s.strip.length)));
      }
      const on = s.v !== 0 || s.motor || ringing || !!s.grip;
      s.raf = on ? requestAnimationFrame(frame) : 0;
      if (!on) setCol(Math.floor(mod(s.pos, s.strip.length)));
    };
    s.raf = requestAnimationFrame(frame);
  }, [paint]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Every column that has gone under the comb since last time is plucked, at the moment it went. */
  function pass(from: number, to: number, dt: number) {
    const s = m.current;
    if (to <= from) return;
    for (let c = Math.floor(from) + 1; c <= Math.floor(to); c++) {
      const bits = s.strip[mod(c, s.strip.length)];
      if (!bits) continue;
      const rows = Array.from({ length: ROWS }, (_, r) => r).filter((r) => bits & (1 << r));
      for (const r of rows) s.ring[r] = s.calm ? 0.4 : 1;
      s.comb?.pluck(rows, ((c - from) / (to - from)) * Math.min(dt, 0.05));
    }
  }

  const wake = useCallback(() => {
    const s = m.current;
    s.comb ??= new Comb();
    s.comb.volume = volume;
    s.comb.wake();
  }, [volume]);
  useEffect(() => m.current.comb?.setVolume(volume), [volume]);

  const setMotor = useCallback(
    (on: boolean) => {
      const s = m.current;
      if (s.motor === on) return;
      s.motor = on;
      if (on) wake();
      setPlaying(on);
      calls.current.onPlayingChange?.(on);
      run();
    },
    [run, wake],
  );

  useIsoLayout(() => {
    const el = bench.current!;
    const s = m.current;
    const fit = () => {
      s.w = el.clientWidth;
      s.k = clamp(s.w / 550, 0.62, 1);
      el.style.setProperty("--moon-music-k", String(s.k));
      const d = Math.min(2, devicePixelRatio || 1);
      const c = canvas.current!;
      c.width = Math.round(s.w * d);
      c.height = Math.round(HEIGHT * s.k * d);
      s.dark = !!el.closest(".dark") && !el.closest(".light");
      paint();
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(el);
    const theme = new MutationObserver(fit);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      size.disconnect();
      theme.disconnect();
    };
  }, [paint]);
  useIsoLayout(paint, [strip, patches, color, paint]);

  useEffect(() => {
    const s = m.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const eye = new IntersectionObserver(([e]) => (s.seen = e.isIntersecting));
    eye.observe(bench.current!);
    // nobody is there to hear it
    const hide = () => document.hidden && setMotor(false);
    document.addEventListener("visibilitychange", hide);
    return () => {
      eye.disconnect();
      document.removeEventListener("visibilitychange", hide);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.comb?.close();
      s.comb = null;
    };
  }, [setMotor]);

  const write = (text: string) => {
    if (given === undefined) setOwn(text);
    onWordsChange?.(text);
    calls.current.onStripChange?.(punchWords(text));
    m.current.pos = 0;
    m.current.v = 0;
    setCol(0);
  };

  /* ---- the crank */
  const angle = (e: React.PointerEvent) => {
    const b = crank.current!.parentElement!.getBoundingClientRect();
    return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
  };
  const grab = (e: React.PointerEvent) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    wake();
    setMotor(false);
    const s = m.current;
    s.v = 0;
    s.grip = { id: e.pointerId, last: angle(e), t: performance.now(), clock: new HandClock(e) };
    run();
  };
  const turn = (e: React.PointerEvent) => {
    const s = m.current;
    if (!s.grip || s.grip.id !== e.pointerId) return;
    const { clock } = s.grip;
    const a = angle(e);
    const by = ((mod(a - s.grip.last + Math.PI, Math.PI * 2) - Math.PI) / (Math.PI * 2)) * PER_TURN;
    const dt = Math.max(4, clock.since(e)) / 1000;
    s.grip.last = a;
    s.grip.t = performance.now();
    const from = s.pos;
    s.pos += by;
    s.v += (by / dt - s.v) * clock.weight(0.3);
    pass(from, s.pos, dt);
  };
  const leave = (e: React.PointerEvent) => {
    const s = m.current;
    if (s.grip?.id !== e.pointerId) return;
    const { clock } = s.grip;
    const still = clock.since(e);
    // held still, its speed dies away frame by frame, and a page that is behind has drawn hardly any
    if (clock.late && still > 50) s.v *= Math.exp(-(still - 50) * 0.03);
    s.grip = null;
    s.v = clamp(s.v, -4, 9);
  };
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: PER_TURN, PageDown: -PER_TURN }[e.key];
    const s = m.current;
    if (e.key === "Home") s.pos = 0;
    else if (e.key === " " || e.key === "Enter") setMotor(!s.motor);
    else if (by) {
      wake();
      setMotor(false);
      s.v = 0;
      const from = Math.floor(s.pos);
      s.pos = from + by;
      pass(from, s.pos, by > 1 ? 0.05 : 0);
    } else return;
    e.preventDefault();
    setCol(Math.floor(mod(s.pos, s.strip.length)));
    run();
    paint();
  };

  /* ---- a hole of your own */
  const spot = (e: React.PointerEvent) => {
    const b = canvas.current!.getBoundingClientRect();
    const s = m.current;
    const x = (e.clientX - b.left) / s.k;
    const y = (e.clientY - b.top) / s.k - M.over - M.edge;
    const r = Math.floor(y / M.cell);
    if (r < 0 || r >= ROWS || (x > M.box - 6 && x < M.box + M.wide + 6)) return null;
    return { c: Math.round((x - M.tip - M.box) / M.cell + s.pos), r };
  };
  const press = useRef<{ x: number; y: number } | null>(null);
  const punch = (at: { c: number; r: number }) => {
    const c = mod(at.c, strip.length);
    const next = [...strip];
    next[c] ^= 1 << at.r;
    const kept = new Set(patches ?? []);
    if (next[c] & (1 << at.r)) kept.delete(`${c} ${at.r}`);
    else kept.add(`${c} ${at.r}`);
    setHand({ of: punched, strip: next, patches: kept });
    onStripChange?.(next);
    if (next[c] & (1 << at.r)) {
      // so you know what you have punched
      wake();
      m.current.ring[at.r] = 1;
      m.current.comb?.pluck([at.r], 0);
      run();
    }
  };

  return (
    <section data-slot="moon-music-box" aria-label={name} className={cn("moon-music", className)} {...props}>
      <div ref={bench} dir="ltr" className="moon-music-bench">
        <canvas
          ref={canvas}
          className="moon-music-canvas"
          role="img"
          aria-label={tune ? "A strip of punched paper" : `A strip of paper with "${words}" punched in it`}
          onPointerDown={(e) => {
            press.current = editable && !e.button && spot(e) ? { x: e.clientX, y: e.clientY } : null;
          }}
          onPointerUp={(e) => {
            const p = press.current;
            press.current = null;
            const at = spot(e);
            if (p && at && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) punch(at);
          }}
          onPointerMove={(e) => {
            if (!editable || e.pointerType !== "mouse") return;
            const at = spot(e);
            const was = m.current.hover;
            m.current.hover = at;
            canvas.current!.style.cursor = at ? "pointer" : "";
            if (at?.c !== was?.c || at?.r !== was?.r) paint();
          }}
          onPointerLeave={() => {
            m.current.hover = null;
            paint();
          }}
        />
        <div
          className="moon-music-crank"
          role="slider"
          tabIndex={0}
          aria-label="Crank"
          aria-valuemin={0}
          aria-valuemax={strip.length}
          aria-valuenow={col}
          aria-valuetext={`${Math.round((col / strip.length) * 100)}% of the way through`}
          onPointerDown={grab}
          onPointerMove={turn}
          onPointerUp={leave}
          onPointerCancel={leave}
          onKeyDown={keys}
        >
          <div ref={crank} className="moon-music-arm">
            <svg viewBox="-50 -50 100 100" aria-hidden>
              <defs>
                <linearGradient id={`${id}s`} x1="0" y1="-7" x2="0" y2="7" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#fff" />
                  <stop offset="0.4" stopColor="#cdd2dc" />
                  <stop offset="1" stopColor="#7d8391" />
                </linearGradient>
                <radialGradient id={`${id}k`} cx="0.36" cy="0.3">
                  <stop offset="0" stopColor="#5d626e" />
                  <stop offset="0.5" stopColor="#24272e" />
                  <stop offset="1" stopColor="#0b0c0f" />
                </radialGradient>
              </defs>
              <path d="M0 -7.5 L34 -5 A5 5 0 0 1 34 5 L0 7.5 A7.5 7.5 0 0 1 0 -7.5 Z" fill={`url(#${id}s)`} stroke="#5b606c" strokeWidth="0.8" />
              <circle r="5" fill="#f3f5f9" stroke="#6d7380" />
              <path d="M-3 0 H3" stroke="#3a3e49" strokeWidth="1.5" />
              <circle cx="35" r="12.5" fill={`url(#${id}k)`} stroke="rgb(255 255 255 / .18)" strokeWidth="0.8" />
            </svg>
          </div>
        </div>
        <div className="moon-music-controls">
          {editable && !tune && (
            <div className="moon-music-write">
              <label htmlFor={`${id}w`}>Punch some words</label>
              <input id={`${id}w`} dir="auto" value={words} maxLength={maxLength} spellCheck={false} autoComplete="off" onChange={(e) => write(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setMotor(true)} />
            </div>
          )}
          <button type="button" className="moon-music-play" onPointerDown={pressAhead(wake)} onClick={() => setMotor(!playing)}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            {playing ? "Stop" : "Play"}
          </button>
        </div>
      </div>
    </section>
  );
}
