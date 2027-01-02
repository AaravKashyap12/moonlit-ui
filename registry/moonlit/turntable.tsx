"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";
import { HandClock } from "./hand-clock";
import { pressAhead } from "./press-ahead";
import { unhurried, type Work } from "./unhurried";
import "./moonlit.css";
import "./turntable.css";

/*
 * Turntable: a record you can read.
 *
 * The grooves are cut from the sound. One turn of the record is 1.8 seconds, as on a real one, so the
 * line is drawn as a true spiral: wide and rough where it is loud, close and dark where it is quiet, a
 * smooth band between songs. A steady beat lands at the same place on every turn and shows up as spokes.
 * You can see where the loud part is and put the needle there.
 *
 * Everything on the deck is the control. Lift the arm off its rest and the platter starts; put it down
 * anywhere and it plays from that groove; put it back and it stops. A hand on the record holds it, and
 * turns it, and the sound goes with it, forwards or backwards. Start and Stop run the platter up and
 * down, and the pitch with it, because the needle is still in the groove.
 *
 * With a second side, the record can be turned over: the arm goes home, the record comes up off the
 * platter, turns, and goes down again with other grooves on it. If it was playing, it plays on.
 *
 * Measures are a real deck's, in millimetres, so the arm meets the record where an arm would. One loop
 * moves the lot and stops when the platter does. Sound is one AudioContext, made at the first press.
 * Under reduced motion the record stands still and the arm goes straight to its place.
 */

export type TurntableTrack = {
  id?: string;
  title: string;
  /** The sound: a URL, or a function that fetches one, called the first time the needle comes near. */
  src: string | (() => string | Promise<string>);
  /** Length in seconds. */
  seconds: number;
  /** Loudness from start to end, 0 to 1, evenly spaced; twenty a second reads well. The grooves are cut from it. Worked out from the sound, once it is loaded, when left out. */
  peaks?: readonly number[];
};

export type TurntableHandle = {
  /** Start the platter, and put the needle on if it is at rest. */
  play: () => void;
  stop: () => void;
  /** Turn the record over. */
  flip: () => void;
  /** Put the needle down at the start of a track on the side that is up, or some seconds into it. */
  cue: (track: number, seconds?: number) => void;
};

export type TurntableProps = Omit<React.ComponentProps<"section">, "title" | "ref"> & {
  ref?: React.Ref<TurntableHandle>;
  /** Name of the record. */
  title: string;
  artist?: string;
  /** The songs on this side, in order. */
  tracks: readonly TurntableTrack[];
  /** The songs on the other side. Puts in a button that turns the record over. */
  flip?: readonly TurntableTrack[];
  /** The label on the other side. The same one when left out. */
  flipLabel?: React.ReactNode;
  /** "A" or "B": printed on the label and in front of each number. */
  side?: string;
  /** What is printed on the label, drawn to fill a circle. Leave it out for a plain one with the names on it. */
  label?: React.ReactNode;
  /** Colour of the plain label. */
  labelColor?: string;
  /** 0 to 1. */
  volume?: number;
  /** The small noise a needle makes between songs. */
  crackle?: boolean;
  /** Show the list of songs under the deck. */
  list?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** The record has been turned over: true for the other side. */
  onFlip?: (over: boolean) => void;
  /** The needle has come to another song, or to none. */
  onTrackChange?: (index: number | null) => void;
};

/* ------------------------------------------------------------------ measures, mm */

const DECK = { w: 450, h: 350 };
const S = { x: 172, y: 175 }; // spindle
const P = { x: 372, y: 95 }; // the arm's pivot
const ARM = 230; // pivot to needle
const FAR = Math.hypot(P.x - S.x, P.y - S.y);
const DISC = 151;
const LABEL = 50;
const OUTER = 145;
const INNER = 62;
const TURN = 1.8; // seconds a turn, at 33⅓
const TAU = Math.PI * 2;
const TOWARD = Math.atan2(S.y - P.y, S.x - P.x);
const REST = 1.16; // radians out from the spindle when parked

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mod = (v: number, m: number) => ((v % m) + m) % m;
const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** How far the arm is swung out when the needle is this far from the spindle. */
const swingAt = (r: number) => Math.acos(clamp((FAR * FAR + ARM * ARM - r * r) / (2 * FAR * ARM), -1, 1));
const reachAt = (swing: number) => Math.sqrt(FAR * FAR + ARM * ARM - 2 * FAR * ARM * Math.cos(swing));
const needle = (swing: number) => ({ x: P.x + ARM * Math.cos(TOWARD - swing), y: P.y + ARM * Math.sin(TOWARD - swing) });
const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;

/* ------------------------------------------------------------------ the cut: time to radius, and back */

class Cut {
  starts: number[] = [];
  /** Seconds from the first groove to the last. */
  end = 0;
  private radii: number[] = [];
  readonly tracks: readonly TurntableTrack[];
  readonly peaks: (readonly number[] | undefined)[];
  constructor(tracks: readonly TurntableTrack[], peaks: (readonly number[] | undefined)[]) {
    this.tracks = tracks;
    this.peaks = peaks;
    let t = TURN;
    for (const k of tracks) {
      this.starts.push(t);
      t += Math.max(1, k.seconds) + TURN;
    }
    this.end = t;
    const turns = Math.ceil(t / TURN);
    // a cutting lathe gives a loud turn more room than a quiet one, and spreads out between songs
    const want: number[] = [];
    for (let i = 0; i < turns; i++) {
      let top = 0;
      for (let j = 0; j < 12; j++) top = Math.max(top, this.loud((i + j / 12) * TURN));
      const between = this.trackAt((i + 0.5) * TURN) === null;
      want.push(between && i > 0 ? 2.5 : 0.6 + 0.72 * top);
    }
    const sum = want.reduce((a, b) => a + b, 0);
    const room = Math.min(OUTER - INNER, sum * 1.7);
    let r = OUTER;
    this.radii.push(r);
    for (const w of want) this.radii.push((r -= (w / sum) * room));
  }
  trackAt(t: number) {
    for (let i = this.starts.length - 1; i >= 0; i--) if (t >= this.starts[i]) return t < this.starts[i] + this.tracks[i].seconds ? i : null;
    return null;
  }
  loud(t: number) {
    const i = this.trackAt(t);
    if (i === null) return 0;
    const p = this.peaks[i];
    if (!p?.length) return 0.42;
    const at = ((t - this.starts[i]) / this.tracks[i].seconds) * p.length;
    const a = Math.floor(at);
    return (p[Math.min(a, p.length - 1)] ?? 0) * (1 - at + a) + (p[Math.min(a + 1, p.length - 1)] ?? 0) * (at - a);
  }
  radius(t: number) {
    const n = clamp(t / TURN, 0, this.radii.length - 1);
    const i = Math.min(Math.floor(n), this.radii.length - 2);
    return this.radii[i] + (this.radii[i + 1] - this.radii[i]) * (n - i);
  }
  time(r: number) {
    const last = this.radii.length - 1;
    if (r >= this.radii[0]) return 0;
    if (r <= this.radii[last]) return last * TURN;
    let a = 0;
    let b = last;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (this.radii[m] >= r) a = m;
      else b = m;
    }
    return (a + (this.radii[a] - r) / (this.radii[a] - this.radii[b])) * TURN;
  }
}

/** A steady number for a groove, so the same record is always the same record. */
const grain = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Cuts the record: light on the groove walls, white on nothing. The black and the gloss are under and over it. */
function engrave(canvas: HTMLCanvasElement, cut: Cut, px: number) {
  const g = canvas.getContext("2d");
  if (!g || px < 8) return;
  canvas.width = canvas.height = px;
  const k = px / (DISC * 2);
  g.clearRect(0, 0, px, px);
  g.translate(px / 2, px / 2);
  g.lineCap = "butt";
  // no more lines than can be told apart
  const band = (cut.radius(0) - cut.radius(cut.end)) * k;
  const real = cut.end / TURN;
  const turns = Math.min(real, band / 2.6);
  const step = real / turns;
  const per = 200;
  for (let i = 0; i < turns * per; i++) {
    const t = ((i / per) % 1) * TURN + Math.floor(Math.floor(i / per) * step) * TURN;
    const spread = cut.radius(0) - ((i / per / turns) * band) / k;
    const at = turns < real ? cut.time(spread) : (i / per) * TURN;
    const r = (turns < real ? spread : cut.radius(at)) * k;
    const p = needle(swingAt(cut.radius(at)));
    const a = Math.atan2(p.y - S.y, p.x - S.x) - (i / per) * TAU;
    const loud = cut.loud(turns < real ? at : t);
    const song = cut.trackAt(at) !== null;
    const pitch = (turns < real ? band / turns : (cut.radius(at - TURN / 2) - cut.radius(at + TURN / 2)) * k) || 1;
    // the wall wanders as far as the sound is loud; quiet grooves are thin and even
    const wander = song ? (grain(i * 1.37) - 0.5) * loud * pitch * 0.42 : 0;
    g.strokeStyle = `rgb(255 255 255 / ${song ? 0.2 + 0.8 * loud : 0.1})`;
    g.lineWidth = song ? pitch * (0.2 + 0.52 * loud) : Math.min(1, pitch * 0.2);
    g.beginPath();
    g.arc(0, 0, r + wander, a - TAU / per - 0.004, a + 0.004);
    g.stroke();
  }
  // the lead-out, one long line in to the label
  const from = cut.radius(cut.end);
  const start = Math.atan2(needle(swingAt(from)).y - S.y, needle(swingAt(from)).x - S.x) - (cut.end / TURN) * TAU;
  g.strokeStyle = "rgb(255 255 255 / 0.5)";
  g.lineWidth = Math.max(1, 0.35 * k);
  g.beginPath();
  const to = LABEL + 5.5;
  const way = clamp((from - to) / 7, 0.6, 5);
  for (let i = 0; i <= 400; i++) {
    const r = (from + (to - from) * (i / 400)) * k;
    const a = start - (i / 400) * way * TAU;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.stroke();
  g.beginPath();
  g.arc(0, 0, to * k, 0, TAU);
  g.stroke();
}

/* ------------------------------------------------------------------ the sound */

type Voice = { track: number; back: boolean; node: AudioBufferSourceNode; gain: GainNode };

class Sound {
  ctx: AudioContext | null = null;
  buffers = new Map<number, AudioBuffer>();
  private loading = new Map<number, Promise<AudioBuffer>>();
  private out: GainNode | null = null;
  private dust: { node: AudioBufferSourceNode; gain: GainNode } | null = null;
  private voice: Voice | null = null;
  private behind: { track: number; until: number; buffer: AudioBuffer } | null = null;
  volume = 0.8;
  crackle = true;

  /** Must be called from a press, or browsers keep it silent. */
  wake() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.volume;
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.sweep();
  }
  private swept: AudioBuffer | null = null;
  private sweeping = false;
  /** The dust in the groove, gathered while the arm is still on its way over. */
  private sweep() {
    const ctx = this.ctx;
    if (!ctx || this.swept || this.sweeping || !this.crackle) return;
    this.sweeping = true;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    void unhurried(dust(buffer.getChannelData(0)), () => this.ctx === ctx).then((done) => {
      this.sweeping = false;
      if (done) this.swept = buffer;
    });
  }
  setVolume(v: number) {
    this.volume = clamp(v, 0, 1);
    if (this.ctx) this.out?.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
  }
  load(i: number, track: TurntableTrack) {
    let p = this.loading.get(i);
    if (!p) {
      p = (async () => {
        const url = typeof track.src === "string" ? track.src : await track.src();
        const got = await fetch(url);
        if (!got.ok) throw new Error(`${got.status}`);
        const buffer = await this.ctx!.decodeAudioData(await got.arrayBuffer());
        // hold the song playing and its neighbours; a long side is a lot of memory
        for (const k of this.buffers.keys()) if (Math.abs(k - i) > 1) this.drop(k);
        this.buffers.set(i, buffer);
        return buffer;
      })();
      p.catch(() => this.loading.delete(i));
      this.loading.set(i, p);
    }
    return p;
  }
  private drop(i: number) {
    this.buffers.delete(i);
    this.loading.delete(i);
  }
  /** The other side is up: nothing held is any use. */
  forget() {
    this.lift();
    this.buffers.clear();
    this.loading.clear();
    this.behind = null;
  }
  hush() {
    const v = this.voice;
    this.voice = null;
    if (!v || !this.ctx) return;
    v.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.006);
    v.node.stop(this.ctx.currentTime + 0.05);
  }
  /** Sound under the needle: which song, how far in, and how fast the groove is going by. */
  follow(track: number | null, at: number, rate: number, jumped: boolean) {
    const { ctx, out } = this;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const speed = Math.abs(rate);
    if (this.crackle) this.noise(speed);
    const buffer = track === null ? undefined : this.buffers.get(track);
    if (track === null || !buffer) return this.hush();
    const back = rate < -0.01;
    if (!this.voice || this.voice.track !== track || this.voice.back !== back || jumped) {
      if (speed < 0.01 && !this.voice) return;
      this.hush();
      const node = ctx.createBufferSource();
      const gain = ctx.createGain();
      let offset = at;
      if (back) {
        const b = this.behind;
        if (!b || b.track !== track || at > b.until || at < b.until - b.buffer.duration + 1) this.behind = { track, ...this.reversed(buffer, at + 4) };
        node.buffer = this.behind!.buffer;
        offset = this.behind!.until - at;
      } else node.buffer = buffer;
      node.playbackRate.value = clamp(speed, 0, 8);
      gain.gain.setValueAtTime(0, now);
      node.connect(gain).connect(out);
      node.start(now, clamp(offset, 0, node.buffer!.duration));
      this.voice = { track, back, node, gain };
    }
    this.voice.node.playbackRate.setTargetAtTime(clamp(speed, 0, 8), now, 0.01);
    this.voice.gain.gain.setTargetAtTime(Math.min(1, speed * 6), now, 0.008);
  }
  /** The last few seconds, back to front, for a hand pulling the record the wrong way. */
  private reversed(buffer: AudioBuffer, until: number) {
    const end = clamp(until, 0.1, buffer.duration);
    const from = Math.max(0, end - 24);
    const n = Math.max(1, Math.floor((end - from) * buffer.sampleRate));
    const made = this.ctx!.createBuffer(buffer.numberOfChannels, n, buffer.sampleRate);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const a = buffer.getChannelData(c);
      const b = made.getChannelData(c);
      const last = Math.floor(end * buffer.sampleRate) - 1;
      for (let i = 0; i < n; i++) b[i] = a[last - i] ?? 0;
    }
    return { until: end, buffer: made };
  }
  private noise(speed: number) {
    const ctx = this.ctx!;
    if (!this.dust) {
      if (!this.swept) return this.sweep();
      const node = ctx.createBufferSource();
      const gain = ctx.createGain();
      node.buffer = this.swept;
      node.loop = true;
      gain.gain.value = 0;
      node.connect(gain).connect(this.out!);
      node.start();
      this.dust = { node, gain };
    }
    this.dust.node.playbackRate.setTargetAtTime(clamp(speed, 0.1, 6), ctx.currentTime, 0.02);
    this.dust.gain.gain.setTargetAtTime(Math.min(1, speed * 2) * 0.5, ctx.currentTime, 0.03);
  }
  /** The needle coming down, or being picked up. */
  thud(soft: number) {
    const { ctx, out } = this;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(96, now);
    o.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    g.gain.setValueAtTime(0.22 * soft, now);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 0.16);
    o.connect(g).connect(out);
    o.start(now);
    o.stop(now + 0.18);
  }
  /** Needle off the record. */
  lift() {
    this.hush();
    if (this.ctx) this.dust?.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.012);
  }
  close() {
    void this.ctx?.close();
    this.ctx = null;
    this.out = this.dust = this.voice = this.behind = this.swept = null;
    this.buffers.clear();
    this.loading.clear();
  }
}

/** Five seconds of a worn groove: a low rustle, and thirty-four specks. */
function* dust(d: Float32Array): Work<true> {
  let low = 0;
  for (let i = 0; i < d.length; i++) {
    low += (Math.random() * 2 - 1 - low) * 0.06;
    d[i] = low * 0.022;
    if (i % 16384 === 16383) yield;
  }
  for (let n = 0; n < 34; n++) {
    const at = Math.floor(Math.random() * (d.length - 400));
    const loud = 0.03 + 0.16 * Math.random() ** 5;
    const long = 12 + Math.random() * 50;
    for (let i = 0; i < 240; i++) d[at + i] += loud * Math.exp(-i / long) * (Math.random() * 2 - 1);
  }
  return true;
}

/** Loudness of a sound, twenty times a second, against its own loudest. */
function heard(buffer: AudioBuffer) {
  const n = Math.max(1, Math.round(buffer.duration * 20));
  const d = buffer.getChannelData(0);
  const size = d.length / n;
  const list = Array.from({ length: n }, (_, i) => {
    let sum = 0;
    const a = Math.floor(i * size);
    const b = Math.min(d.length, Math.floor((i + 1) * size));
    for (let j = a; j < b; j += 4) sum += d[j] * d[j];
    return Math.sqrt(sum / Math.max(1, (b - a) / 4));
  });
  const top = Math.max(...list, 0.001);
  return list.map((v) => (v / top) ** 0.8);
}

/* ------------------------------------------------------------------ the deck */

type Mode = "rest" | "away" | "down" | "held";
type Shown = { running: boolean; mode: Mode; track: number | null; time: number; waiting: boolean; failed: number | null; fast: boolean; grip: boolean };

export function Turntable({
  ref,
  title,
  artist,
  tracks: first,
  side: firstSide = "A",
  label: firstLabel,
  flip: second,
  flipLabel,
  labelColor = "#2446d6",
  volume = 0.8,
  crackle = true,
  list = true,
  onPlayingChange,
  onTrackChange,
  onFlip,
  className,
  ...props
}: TurntableProps) {
  const uid = useId();
  const [over, setOver] = useState(false);
  const tracks = over && second ? second : first;
  const other = firstSide === "A" ? "B" : firstSide === "B" ? "A" : `${firstSide}'`;
  const side = over && second ? other : firstSide;
  const label = over && second ? (flipLabel ?? firstLabel) : firstLabel;
  const deck = useRef<HTMLDivElement>(null);
  const record = useRef<HTMLDivElement>(null);
  const rotor = useRef<HTMLDivElement>(null);
  const rim = useRef<SVGGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const arm = useRef<SVGGElement>(null);
  const shade = useRef<SVGGElement>(null);
  const grip = useRef<SVGGElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const [found, setFound] = useState<Record<string, readonly number[]>>({});
  const [shown, setShown] = useState<Shown>({ running: false, mode: "rest", track: null, time: 0, waiting: false, failed: null, fast: false, grip: false });

  const cut = useMemo(() => new Cut(tracks, tracks.map((t, i) => t.peaks ?? found[`${side}${i}`])), [tracks, side, found]);

  // everything that moves, outside React
  const m = useRef({
    sound: null as Sound | null,
    cut,
    tracks,
    pos: 0,
    rot: 0,
    slip: 0,
    rate: 0,
    on: false,
    fast: false,
    swing: REST,
    speed: 0,
    to: REST,
    lift: 0,
    liftTo: 0,
    mode: "rest" as Mode,
    /** Where the needle should come down: seconds on the side. `song` starts it cleanly on a song. */
    aim: null as { at: number; song: boolean } | null,
    jumped: false,
    hand: null as { id: number; last: number; t: number; v: number; clock: HandClock } | null,
    grab: 0,
    failed: null as number | null,
    still: false,
    seen: true,
    raf: 0,
    timer: 0 as unknown as ReturnType<typeof setInterval>,
    last: 0,
    told: 0,
    size: 1,
    playing: false,
    track: null as number | null,
  });
  m.current.cut = cut;
  m.current.tracks = tracks;
  const calls = useRef({ onPlayingChange, onTrackChange, onFlip });
  calls.current = { onPlayingChange, onTrackChange, onFlip };

  const place = useCallback(() => {
    const s = m.current;
    const turn = s.still ? 0 : s.rot;
    if (rotor.current) rotor.current.style.transform = `rotate(${turn}rad)`;
    rim.current?.setAttribute("transform", `rotate(${(turn * 180) / Math.PI} ${S.x} ${S.y})`);
    const a = ((TOWARD - s.swing) * 180) / Math.PI;
    arm.current?.setAttribute("transform", `translate(${P.x} ${P.y - s.lift * 2.4}) rotate(${a})`);
    grip.current?.setAttribute("transform", `translate(${P.x} ${P.y}) rotate(${a})`);
    // the shadow falls away down and to the right as the arm comes up
    shade.current?.setAttribute("transform", `translate(${P.x + 2.6 + s.lift * 5} ${P.y + 4 + s.lift * 9}) rotate(${a})`);
    if (shade.current) shade.current.style.opacity = String(0.5 - s.lift * 0.2);
    const r = reachAt(s.swing);
    const over = s.mode === "held" && r < OUTER + 2 && r > INNER - 12;
    if (ring.current) {
      ring.current.style.opacity = over ? "1" : "0";
      ring.current.setAttribute("r", String(clamp(r, INNER - 12, OUTER)));
    }
    if (tag.current) {
      const n = needle(s.swing);
      const k = s.size / DECK.w;
      tag.current.style.opacity = s.mode === "held" ? "1" : "0";
      const w = tag.current.offsetWidth;
      const x = clamp(n.x * k - w - 20, 6, s.size - w - 6);
      tag.current.style.transform = `translate(${x}px, ${clamp(n.y * k - 13, 6, DECK.h * k - 32)}px)`;
      const t = s.cut.time(r);
      const i = s.cut.trackAt(t);
      const text = !over ? (r >= OUTER ? "Off the record" : "The end") : i === null ? "Between songs" : `${s.tracks[i].title}  ${clock(t - s.cut.starts[i])}`;
      // let go of, it fades with the last thing it said
      if (s.mode === "held" && tag.current.textContent !== text) tag.current.textContent = text;
    }
  }, []);

  const tell = useCallback((force = false) => {
    const s = m.current;
    const now = performance.now();
    if (!force && now - s.told < 200) return;
    s.told = now;
    const at = s.mode === "down" ? s.pos : (s.aim?.at ?? null);
    const track = at === null ? null : (s.cut.trackAt(at + (s.aim?.song ? 0.05 : 0)) ?? null);
    const time = track === null || at === null ? 0 : at - s.cut.starts[track];
    const waiting = s.mode === "away" && !!s.aim && s.on && Math.abs(s.swing - s.to) < 0.01 && s.liftTo === 1;
    const next: Shown = { running: s.on, mode: s.mode, track, time: Math.floor(Math.max(0, time)), waiting, failed: s.failed, fast: s.fast, grip: !!s.hand };
    setShown((was) => ((Object.keys(next) as (keyof Shown)[]).every((k) => was[k] === next[k]) ? was : next));
    const playing = s.on && s.mode === "down";
    if (playing !== s.playing) {
      s.playing = playing;
      calls.current.onPlayingChange?.(playing);
    }
    if (track !== s.track) {
      s.track = track;
      calls.current.onTrackChange?.(track);
    }
  }, []);

  const tick = useCallback(
    (now: number) => {
      const s = m.current;
      const passed = clamp((now - s.last) / 1000, 0, 5);
      s.last = now;
      const dt = Math.min(passed, 0.05);

      // the platter: the motor brings it up and brakes it; a hand on the record is stronger than either
      const want = s.on ? (s.fast ? 1.35 : 1) : 0;
      if (s.hand) {
        const quiet = now - s.hand.t > 40;
        if (quiet) s.hand.v *= Math.exp(-dt * 40);
        s.rate = s.hand.v;
      } else {
        const by = dt / (want > s.rate ? (s.still ? 0.01 : 0.55) : s.still ? 0.01 : 0.95);
        s.rate += clamp(want - s.rate, -by, by);
        const go = s.rate * passed;
        const drift = s.slip * (1 - Math.exp(-passed * 2.4));
        s.slip -= drift;
        s.rot += (go / TURN) * TAU + drift;
        if (s.mode === "down") s.pos += go;
      }

      // the arm: up, across, down
      const up = s.liftTo > s.lift ? 7.5 : 4.6;
      s.lift = s.still ? s.liftTo : s.lift + clamp(s.liftTo - s.lift, -up * dt, up * dt);
      if (s.mode === "away") {
        if (s.still) s.swing = s.to;
        else if (s.lift > 0.55 || s.liftTo === 1) {
          const k = s.lift > 0.55 ? 1 : 0;
          s.speed += ((s.to - s.swing) * 62 * k - s.speed * 14.5) * dt;
          s.swing += s.speed * dt;
        }
        const there = Math.abs(s.swing - s.to) < 0.004 && Math.abs(s.speed) < 0.05;
        if (there && s.liftTo === 1) {
          if (!s.aim) s.liftTo = 0;
          else {
            const i = s.cut.trackAt(s.aim.at + (s.aim.song ? 0.05 : 0));
            if (i === null || s.sound?.buffers.has(i) || s.failed === i) s.liftTo = 0;
          }
        }
        if (there && s.liftTo === 0 && s.lift < 0.03) {
          s.lift = 0;
          if (s.aim) {
            // the groove under the needle depends on how far round the record is, so start from there
            const turned = mod(s.rot, TAU) / TAU;
            if (s.aim.song) {
              s.pos = Math.max(0, s.aim.at - 0.3);
              s.slip = mod((s.pos / TURN - turned) * TAU + Math.PI, TAU) - Math.PI;
            } else {
              s.pos = clamp((Math.round(s.aim.at / TURN - turned) + turned) * TURN, 0, s.cut.end);
              s.slip = 0;
            }
            s.aim = null;
            s.jumped = true;
            s.mode = "down";
            s.sound?.thud(1);
          } else s.mode = "rest";
        }
      }
      if (s.mode === "down") {
        s.pos = clamp(s.pos, 0, s.cut.end + 1.2);
        s.swing = swingAt(s.cut.radius(s.pos));
        const i = s.cut.trackAt(s.pos);
        const near = s.cut.trackAt(s.pos + 6);
        for (const k of [i, near]) if (k !== null && s.sound?.ctx && k !== s.failed) void s.sound.load(k, s.tracks[k]).catch(() => (s.failed = k));
        s.sound?.follow(i, i === null ? 0 : s.pos - s.cut.starts[i], s.rate, s.jumped);
        s.jumped = false;
        // the end of the side: the arm goes home and the platter stops
        if (s.pos > s.cut.end + 0.6 && !s.hand) park(s);
      }
      if (s.mode === "rest" && !s.aim) s.on = false;
      if (s.seen) place();
      tell();
      const idle = !s.on && !s.hand && s.rate === 0 && s.mode !== "away" && s.mode !== "held" && s.lift === s.liftTo;
      if (idle) {
        s.sound?.follow(null, 0, 0, false);
        stopLoop();
        place();
        tell(true);
      }
    },
    [place, tell], // eslint-disable-line react-hooks/exhaustive-deps
  );

  function park(s: typeof m.current) {
    s.sound?.lift();
    s.mode = "away";
    s.aim = null;
    s.speed = 0;
    s.to = REST;
    s.liftTo = 1;
    s.on = false;
  }
  function stopLoop() {
    const s = m.current;
    cancelAnimationFrame(s.raf);
    clearInterval(s.timer);
    s.raf = 0;
    s.timer = 0 as never;
  }
  /** On screen it runs with the display; off screen, or in another tab, it only keeps the music going. */
  const run = useCallback(() => {
    const s = m.current;
    const away = !s.seen || document.hidden;
    if (away ? s.timer : s.raf) return;
    if (!s.raf && !s.timer) s.last = performance.now();
    stopLoop();
    if (away) s.timer = setInterval(() => tick(performance.now()), 200);
    else {
      const frame = (now: number) => {
        s.raf = requestAnimationFrame(frame);
        tick(now);
      };
      s.raf = requestAnimationFrame(frame);
    }
  }, [tick]);

  const wake = useCallback(() => {
    const s = m.current;
    s.sound ??= new Sound();
    s.sound.volume = volume;
    s.sound.crackle = crackle;
    s.sound.wake();
  }, [volume, crackle]);

  const cue = useCallback(
    (track: number, seconds = 0) => {
      const s = m.current;
      if (!s.tracks[track]) return;
      wake();
      s.failed = null;
      const at = s.cut.starts[track] + clamp(seconds, 0, Math.max(0, s.tracks[track].seconds - 0.5));
      void s.sound!.load(track, s.tracks[track]).catch(() => {
        s.failed = track;
        tell(true);
      });
      if (s.mode === "down") s.sound!.lift();
      s.on = true;
      s.mode = "away";
      s.speed = 0;
      s.aim = { at, song: seconds === 0 };
      s.to = swingAt(s.cut.radius(at - (seconds ? 0 : 0.3)));
      s.liftTo = 1;
      run();
      tell(true);
    },
    [run, tell, wake],
  );
  const play = useCallback(() => {
    const s = m.current;
    if (s.mode === "rest" || (s.mode === "away" && !s.aim)) return cue(0);
    wake();
    s.on = true;
    run();
    tell(true);
  }, [cue, run, tell, wake]);
  const stop = useCallback(() => {
    const s = m.current;
    if (s.mode === "away" && s.aim) park(s);
    s.on = false;
    run();
    tell(true);
  }, [run, tell]);
  /** Off the platter, over, and down again. The grooves change while it is edge on. */
  const turning = useRef(false);
  const turnOver = useCallback(() => {
    if (!second || turning.current) return;
    turning.current = true;
    const s = m.current;
    const on = s.on && (s.mode === "down" || !!s.aim);
    const speed = s.on;
    if (s.mode === "down" || s.aim) {
      park(s);
      s.on = speed; // the platter need not stop for it
    }
    run();
    const change = () => {
      s.sound?.forget();
      s.failed = null;
      flushSync(() => setOver((o) => !o));
      s.pos = 0;
    };
    const done = () => {
      turning.current = false;
      calls.current.onFlip?.(!over);
      if (on) cue(0);
      else tell(true);
    };
    const el = record.current;
    if (!el || s.still) {
      change();
      return done();
    }
    const up = "perspective(1100px) translateY(-3%) scale(1.07)";
    const clear = () => {
      // not until the arm is out of the way
      if (s.mode === "away" && s.swing < swingAt(DISC + 4)) return void requestAnimationFrame(clear);
      const one = el.animate([{ transform: "perspective(1100px) rotateY(0deg)" }, { transform: `${up} rotateY(90deg)` }], { duration: 430, easing: "cubic-bezier(0.5, 0, 0.75, 0.6)", fill: "forwards" });
      one.onfinish = () => {
        change();
        const two = el.animate([{ transform: `${up} rotateY(-90deg)` }, { transform: "perspective(1100px) rotateY(0deg)" }], { duration: 620, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
        one.cancel();
        two.onfinish = done;
      };
    };
    clear();
  }, [second, over, cue, run, tell]);
  useImperativeHandle(ref, () => ({ play, stop, cue, flip: turnOver }), [play, stop, cue, turnOver]);

  /* a new set of peaks, once a sound is in */
  useEffect(() => {
    if (!shown.running) return;
    const s = m.current;
    tracks.forEach((t, i) => {
      const b = s.sound?.buffers.get(i);
      if (!t.peaks && b && !found[`${side}${i}`]) setFound((f) => ({ ...f, [`${side}${i}`]: heard(b) }));
    });
  }, [shown, tracks, side, found]);

  useEffect(() => m.current.sound?.setVolume(volume), [volume]);

  useIsoLayout(() => {
    const el = deck.current!;
    const s = m.current;
    let drawn = 0;
    const fit = () => {
      s.size = el.clientWidth;
      const px = Math.min(1400, Math.round(((s.size * DISC * 2) / DECK.w) * Math.min(2, devicePixelRatio || 1)));
      if (canvas.current && Math.abs(px - drawn) > 1) {
        drawn = px;
        engrave(canvas.current, cut, px);
      }
      place();
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(el);
    return () => size.disconnect();
  }, [cut, place]);

  useEffect(() => {
    const s = m.current;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const hear = () => {
      s.still = calm.matches;
      place();
    };
    hear();
    calm.addEventListener("change", hear);
    const change = () => (s.raf || s.timer) && run();
    const look = new IntersectionObserver(([e]) => {
      s.seen = e.isIntersecting;
      change();
    });
    look.observe(deck.current!);
    document.addEventListener("visibilitychange", change);
    return () => {
      calm.removeEventListener("change", hear);
      look.disconnect();
      document.removeEventListener("visibilitychange", change);
      stopLoop();
      s.sound?.close();
      s.sound = null;
    };
  }, [place, run]);

  /* ---- the hand on the arm, and on the record */
  const at = (e: React.PointerEvent) => {
    const box = deck.current!.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * DECK.w, y: ((e.clientY - box.top) / box.height) * DECK.h };
  };
  const swingOf = (p: { x: number; y: number }) => mod(TOWARD - Math.atan2(p.y - P.y, p.x - P.x) + Math.PI, TAU) - Math.PI;

  const takeArm = (e: React.PointerEvent) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    wake();
    const s = m.current;
    if (s.mode === "down") s.sound?.lift();
    s.grab = s.swing - swingOf(at(e));
    s.mode = "held";
    s.aim = null;
    s.speed = 0;
    s.liftTo = 1;
    run();
    tell(true);
  };
  const moveArm = (e: React.PointerEvent) => {
    const s = m.current;
    if (s.mode !== "held") return;
    s.swing = clamp(swingOf(at(e)) + s.grab, swingAt(LABEL + 4), REST);
    // off its rest, the platter starts; this is how an automatic deck works
    if (s.swing < REST - 0.1) s.on = true;
    const i = s.cut.trackAt(s.cut.time(reachAt(s.swing)));
    if (i !== null) {
      if (s.failed === i) s.failed = null;
      void s.sound?.load(i, s.tracks[i]).catch(() => (s.failed = i));
    }
  };
  const dropArm = () => {
    const s = m.current;
    if (s.mode !== "held") return;
    const r = reachAt(s.swing);
    s.mode = "away";
    if (r > OUTER + 6) {
      s.to = REST;
      s.aim = null;
      s.on = false;
    } else {
      const t = r >= OUTER ? 0 : s.cut.time(r);
      s.to = Math.min(s.swing, swingAt(OUTER));
      s.aim = { at: t, song: false };
    }
    tell(true);
  };

  const angleOf = (e: React.PointerEvent) => {
    const p = at(e);
    return Math.atan2(p.y - S.y, p.x - S.x);
  };
  const takeDisc = (e: React.PointerEvent) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    wake();
    const s = m.current;
    s.hand = { id: e.pointerId, last: angleOf(e), t: performance.now(), v: 0, clock: new HandClock(e) };
    s.slip = 0;
    run();
    tell(true);
  };
  const turnDisc = (e: React.PointerEvent) => {
    const s = m.current;
    if (!s.hand || s.hand.id !== e.pointerId) return;
    const a = angleOf(e);
    const by = mod(a - s.hand.last + Math.PI, TAU) - Math.PI;
    const dt = Math.max(4, s.hand.clock.since(e)) / 1000;
    s.hand.v += (((by / TAU) * TURN) / dt - s.hand.v) * 0.55;
    s.hand.last = a;
    s.hand.t = performance.now();
    s.rot += by;
    if (s.mode === "down") s.pos += (by / TAU) * TURN;
  };
  const freeDisc = (e: React.PointerEvent) => {
    const s = m.current;
    const still = s.hand?.clock.since(e) ?? 0;
    // held still, its speed dies away frame by frame, and a page that is behind has drawn hardly any
    if (s.hand?.clock.late && still > 40) s.rate *= Math.exp(-(still - 40) * 0.04);
    s.hand = null;
    tell(true);
  };

  const now = shown.track === null ? null : tracks[shown.track];
  // whole seconds, as the list shows them, so that it adds up
  const total = tracks.reduce((a, t) => a + Math.floor(t.seconds), 0);
  const place01 = shown.track === null ? 0 : cut.starts[shown.track] + shown.time;
  const nudge = (e: React.KeyboardEvent) => {
    const s = m.current;
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 15, PageDown: -15 }[e.key];
    if (e.key === "Home") cue(0);
    else if (e.key === "End") cue(tracks.length - 1);
    else if (e.key === "Escape" || e.key === "Delete") {
      if (s.mode === "down") {
        park(s);
        run();
      }
    } else if (step) {
      const from = s.mode === "down" ? s.pos : (s.aim?.at ?? cut.starts[0]);
      let to = clamp(from + step, cut.starts[0], cut.end - TURN - 1);
      // step over the band between two songs
      if (cut.trackAt(to) === null) to = step > 0 ? to + TURN : to - TURN;
      const i = cut.trackAt(to) ?? 0;
      cue(i, Math.max(0, to - cut.starts[i]));
    } else return;
    e.preventDefault();
  };

  return (
    <section data-slot="moon-turntable" aria-label={artist ? `${title}, ${artist}` : title} className={cn("moon-turntable", className)} {...props}>
      <div ref={deck} className="moon-turntable-deck" data-on={shown.running || undefined} data-grip={shown.grip || undefined} dir="ltr">
        <svg viewBox={`0 0 ${DECK.w} ${DECK.h}`} className="moon-turntable-draw" aria-hidden>
          <defs>
            <linearGradient id={`${uid}rim`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" className="moon-turntable-rim-a" />
              <stop offset="0.5" className="moon-turntable-rim-b" />
              <stop offset="1" className="moon-turntable-rim-c" />
            </linearGradient>
            <radialGradient id={`${uid}lamp`}>
              <stop offset="0" className="moon-turntable-glow" stopOpacity="0.85" />
              <stop offset="0.35" className="moon-turntable-glow" stopOpacity="0.3" />
              <stop offset="1" className="moon-turntable-glow" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* the well the platter sits in, the platter, and the dots on its edge: at full speed they stand still */}
          <circle cx={S.x} cy={S.y} r="164.5" className="moon-turntable-well" />
          <circle cx={S.x} cy={S.y} r="162" fill={`url(#${uid}rim)`} />
          <g ref={rim}>
            <circle cx={S.x} cy={S.y} r="157.2" className="moon-turntable-dots" pathLength="216" strokeDasharray="0.001 2" strokeLinecap="round" />
          </g>
          <circle cx={S.x} cy={S.y} r="153.2" className="moon-turntable-mat" />
          <g>
            <circle cx="59" cy="302" r="34" fill={`url(#${uid}lamp)`} className="moon-turntable-beam" />
          </g>
        </svg>

        {/* the record */}
        <div
          ref={record}
          className="moon-turntable-record"
          style={{ left: `${((S.x - DISC) / DECK.w) * 100}%`, top: `${((S.y - DISC) / DECK.h) * 100}%`, width: `${((DISC * 2) / DECK.w) * 100}%` }}
          onPointerDown={takeDisc}
          onPointerMove={turnDisc}
          onPointerUp={freeDisc}
          onPointerCancel={freeDisc}
        >
          <div ref={rotor} className="moon-turntable-rotor">
            <canvas ref={canvas} className="moon-turntable-grooves" />
            <div className="moon-turntable-label">{label ?? <PlainLabel title={title} artist={artist} side={side} color={labelColor} id={uid} />}</div>
          </div>
          <div className="moon-turntable-gloss" />
          <div className="moon-turntable-spindle" />
        </div>

        <svg viewBox={`0 0 ${DECK.w} ${DECK.h}`} className="moon-turntable-draw" aria-hidden>
          <defs>
            <linearGradient id={`${uid}tube`} x1="0" y1="-4" x2="0" y2="4" gradientUnits="userSpaceOnUse">
              <stop offset="0" className="moon-turntable-steel-a" />
              <stop offset="0.38" className="moon-turntable-steel-b" />
              <stop offset="1" className="moon-turntable-steel-c" />
            </linearGradient>
            <linearGradient id={`${uid}weight`} x1="0" y1="-15" x2="0" y2="15" gradientUnits="userSpaceOnUse">
              <stop offset="0" className="moon-turntable-steel-c" />
              <stop offset="0.3" className="moon-turntable-steel-b" />
              <stop offset="0.62" className="moon-turntable-steel-a" />
              <stop offset="1" className="moon-turntable-steel-d" />
            </linearGradient>
          </defs>
          <circle ref={ring} cx={S.x} cy={S.y} r="100" className="moon-turntable-ring" />
          {/* what the arm stands on, and its rest */}
          <circle cx={P.x} cy={P.y} r="37" className="moon-turntable-base" />
          <circle cx={P.x} cy={P.y} r="31.5" className="moon-turntable-collar" />
          <circle cx={P.x} cy={P.y} r="31.5" className="moon-turntable-ticks" pathLength="72" strokeDasharray="0.32 0.68" />
          <circle cx={P.x} cy={P.y} r="24" className="moon-turntable-base" />
          <g transform={`translate(${P.x} ${P.y}) rotate(${((TOWARD - REST) * 180) / Math.PI})`}>
            <rect x="96" y="-7.5" width="9" height="15" rx="2.6" className="moon-turntable-prop" />
          </g>
          <g ref={shade} className="moon-turntable-shade">
            <ArmShape />
          </g>
          <g ref={arm}>
            <path d="M-20 0 H104 C132 0 150 -31.4 183.6 -18.7" className="moon-turntable-tube-edge" />
            <path d="M-20 0 H104 C132 0 150 -31.4 183.6 -18.7" className="moon-turntable-tube" />
            <path d="M-20 0.9 H104 C132.4 0.9 150.4 -30.4 183.4 -17.8" className="moon-turntable-shine" />
            <rect x="-62" y="-14.5" width="31" height="29" rx="3" fill={`url(#${uid}weight)`} className="moon-turntable-edge" />
            <path d="M-56 -14.5 V14.5 M-52.5 -14.5 V14.5 M-49 -14.5 V14.5" className="moon-turntable-knurl" />
            <rect x="-31" y="-9" width="8" height="18" rx="2" className="moon-turntable-ink" />
            <rect x="-14" y="-13" width="28" height="26" rx="5" fill={`url(#${uid}weight)`} className="moon-turntable-edge" />
            <circle r="6.2" className="moon-turntable-ink" />
            <circle r="2" className="moon-turntable-steel" />
            <g transform="translate(183.6 -18.7) rotate(21.9)">
              <rect x="-7" y="-4.2" width="9" height="8.4" rx="1.4" fill={`url(#${uid}tube)`} className="moon-turntable-edge" />
              <path d="M2 -6 L40 -8.4 Q52 -8.6 54.5 -5.6 V5.6 Q52 8.6 40 8.4 L2 6 Z" className="moon-turntable-shell" />
              <path d="M41 -8.4 C46 -16 53 -18.5 60 -18" className="moon-turntable-finger" />
              <circle cx="16" cy="-2.8" r="1.5" className="moon-turntable-hole" />
              <circle cx="16" cy="2.8" r="1.5" className="moon-turntable-hole" />
              <rect x="43" y="-3.4" width="8.5" height="6.8" rx="1.2" className="moon-turntable-live" />
            </g>
          </g>
        </svg>

        {/* the arm, to take hold of */}
        <svg viewBox={`0 0 ${DECK.w} ${DECK.h}`} className="moon-turntable-draw">
          <g ref={grip}>
            <path
              d="M70 0 H104 C132 0 150 -31.4 183.6 -18.7 L236 2"
              className="moon-turntable-grip"
              role="slider"
              tabIndex={0}
              aria-label="Needle"
              aria-valuemin={0}
              aria-valuemax={Math.round(cut.end)}
              aria-valuenow={Math.round(place01)}
              aria-valuetext={now ? `${now.title}, ${clock(shown.time)}` : shown.mode === "held" ? "In the hand" : "On its rest"}
              onPointerDown={takeArm}
              onPointerMove={moveArm}
              onPointerUp={dropArm}
              onPointerCancel={dropArm}
              onKeyDown={nudge}
            />
          </g>
        </svg>

        <button type="button" className="moon-turntable-start moon-target" aria-pressed={shown.running} onPointerDown={pressAhead(wake)} onClick={shown.running ? stop : play} aria-label={shown.running ? "Stop" : "Start"}>
          <svg viewBox="0 0 24 24" aria-hidden>
            {shown.running ? <rect x="7" y="7" width="10" height="10" rx="1.6" /> : <path d="M8.6 5.9 a.9 .9 0 0 1 1.36 -.78 l9 5.3 a.9 .9 0 0 1 0 1.56 l-9 5.3 a.9 .9 0 0 1 -1.36 -.78 Z" />}
          </svg>
        </button>
        <button
          type="button"
          className="moon-turntable-speed moon-target"
          aria-label="33 45, speed"
          aria-description={shown.fast ? "45 turns a minute" : "33 turns a minute"}
          aria-pressed={shown.fast}
          onClick={() => {
            m.current.fast = !m.current.fast;
            tell(true);
          }}
        >
          <span data-on={!shown.fast || undefined}>33</span>{" "}
          <span data-on={shown.fast || undefined}>45</span>
        </button>
        <span ref={tag} className="moon-turntable-tag" aria-hidden />
      </div>

      <div className="moon-turntable-foot">
        <div className="moon-turntable-now">
          <p className="moon-turntable-title">{now ? now.title : title}</p>
          <p className="moon-turntable-by">{now ? title : artist}</p>
        </div>
        <p className="moon-turntable-time" dir="ltr" aria-hidden data-pushed={second ? "" : undefined}>
          {shown.failed !== null && shown.failed === shown.track ? "Couldn't load" : shown.waiting ? "Loading" : now ? <><b>{clock(shown.time)}</b> / {clock(now.seconds)}</> : clock(total)}
        </p>
        {second && (
          <button type="button" className="moon-turntable-flip" onClick={turnOver}>
            <svg viewBox="0 0 16 16" aria-hidden>
              <ellipse cx="8" cy="8" rx="2.4" ry="6" />
              <path d="M1.6 6.2 C2.4 3.2 13.6 3.2 14.4 6.2 M14.6 3.4 L14.4 6.3 L11.6 5.9" />
            </svg>
            Side {over ? firstSide : other}
          </button>
        )}
      </div>
      {list && tracks.length > 0 && (tracks.length > 1 || second) && (
        <ol className="moon-turntable-list" style={second ? ({ "--moon-turntable-rows": Math.max(first.length, second.length) } as React.CSSProperties) : undefined}>
          {tracks.map((t, i) => (
            <li key={t.id ?? i}>
              <button type="button" onClick={() => cue(i)} aria-current={shown.track === i || undefined}>
                <span className="moon-turntable-no">{side}{i + 1}</span>
                <span className="moon-turntable-name">{t.title}</span>
                <span className="moon-turntable-long">{clock(t.seconds)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <span className="moon-turntable-said" role="status">
        {shown.failed !== null && tracks[shown.failed] ? `${tracks[shown.failed].title} couldn't be loaded.` : now && shown.mode === "down" ? `Playing ${now.title}` : ""}
      </span>
    </section>
  );
}

/** The arm's outline in one piece, for its shadow. */
function ArmShape() {
  return (
    <>
      <path d="M-20 0 H104 C132 0 150 -31.4 183.6 -18.7" fill="none" stroke="currentColor" strokeWidth="6.4" />
      <rect x="-62" y="-14.5" width="31" height="29" rx="3" fill="currentColor" />
      <rect x="-14" y="-13" width="28" height="26" rx="5" fill="currentColor" />
      <g transform="translate(183.6 -18.7) rotate(21.9)">
        <path d="M-7 -4 L2 -6 L40 -8.4 Q52 -8.6 54.5 -5.6 V5.6 Q52 8.6 40 8.4 L2 6 L-7 4 Z" fill="currentColor" />
      </g>
    </>
  );
}

/** The label when nobody has drawn one. */
function PlainLabel({ title, artist, side, color, id }: { title: string; artist?: string; side: string; color: string; id: string }) {
  return (
    <svg viewBox="0 0 100 100" className="moon-turntable-plain" style={{ color }} aria-hidden>
      <defs>
        <path id={`${id}low`} d="M9.5 50 A40.5 40.5 0 0 0 90.5 50" />
      </defs>
      <circle cx="50" cy="50" r="50" fill="currentColor" />
      <circle cx="50" cy="50" r="46.6" fill="none" stroke="white" strokeOpacity="0.5" strokeWidth="0.5" />
      <text x="50" y="30" textAnchor="middle" fontSize="8.4" fontWeight="640" fill="white" letterSpacing="-0.2">{title}</text>
      <text x="50" y="37.6" textAnchor="middle" fontSize="4.4" fontWeight="480" fill="white" fillOpacity="0.82">{artist}</text>
      <text x="16" y="52" fontSize="5.6" fontWeight="620" fill="white">{side}</text>
      <text x="84" y="52" textAnchor="end" fontSize="4.4" fontWeight="520" fill="white">33⅓</text>
      <text fontSize="3.5" fontWeight="520" fill="white" fillOpacity="0.75" letterSpacing="0.25">
        <textPath href={`#${id}low`} startOffset="50%" textAnchor="middle">Play it with care. Keep it out of the sun.</textPath>
      </text>
    </svg>
  );
}
