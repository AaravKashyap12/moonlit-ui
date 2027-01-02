"use client";

import { Pause, Play, StepBack, StepForward } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HandClock } from "./hand-clock";
import "./moonlit.css";
import "./loop-disc.css";

/*
 * Loop disc: a short loop, printed round a disc.
 *
 * This is the first moving picture there was, sold in 1833 as a toy. A dozen drawings stand round the edge
 * of a disc, each a moment after the last. Turned slowly it is a disc of drawings. Turned fast enough, and
 * seen in flashes, each drawing lands exactly where the one before it was, and they come alive.
 *
 * So does this one. Give it a push: while it is slow it turns and smears, and past about six drawings a
 * second it locks, and moves. The harder you push the faster they run. As it slows they slip out of step
 * and it is a disc again, and it comes to rest on a drawing.
 *
 * Give it `frames`, and it prints them round a card for you; or a `disc` you have drawn yourself, as the old
 * ones were, with whatever you like between them. It is drawn on one canvas, only when the picture changes.
 */

export type LoopDiscProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** What moves, for people who can't see it: "A hare, running". */
  label: string;
  /** The drawings, in order: 6 to 24 addresses or pictures. */
  frames?: readonly (string | CanvasImageSource)[];
  /** Or a whole disc, already drawn: round, on nothing, its drawings going back in time clockwise. */
  disc?: string | CanvasImageSource;
  /** How many drawings the disc has. */
  steps?: number;
  /** Drawings a second, when it turns itself. */
  pace?: number;
  /** Gives it a push the first time it is seen. */
  push?: boolean;
  defaultPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  controls?: boolean;
  /** The card the drawings are printed on, when you give `frames`. */
  color?: string;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const TAU = Math.PI * 2;
const mod = (v: number, m: number) => ((v % m) + m) % m;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const SIZE = 1100;

const load = async (from: string | CanvasImageSource): Promise<CanvasImageSource> => {
  if (typeof from !== "string") return from;
  const i = new Image();
  i.src = from;
  await i.decode();
  return i;
};
const sizeOf = (i: CanvasImageSource) => {
  const p = i as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  return { w: Number(p.naturalWidth ?? p.width) || 1, h: Number(p.naturalHeight ?? p.height) || 1 };
};

/** Prints some drawings round a card: the next moment is the one before it, clockwise, so that turning clockwise goes on in time. */
function printCard(frames: CanvasImageSource[], color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d")!;
  const n = frames.length;
  const R = SIZE / 2;
  g.translate(R, R);
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(0, 0, R - 1, 0, TAU);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.arc(0, 0, R * 0.93, 0, TAU);
  g.fill();
  const inner = R * 0.36;
  const tall = R * 0.93 - inner - R * 0.05;
  const wide = 2 * (inner + tall * 0.42) * Math.sin(Math.PI / n) * 0.98;
  frames.forEach((f, i) => {
    const { w, h } = sizeOf(f);
    const k = Math.min(wide / w, tall / h);
    g.save();
    g.rotate((mod(-i, n) / n) * TAU);
    g.drawImage(f, (-w * k) / 2, -(inner + tall / 2) - (h * k) / 2, w * k, h * k);
    g.restore();
  });
  slots(g, n, R);
  return c;
}
/** The slits it used to be looked at through, cut right out of the edge. */
function slots(g: CanvasRenderingContext2D, n: number, R: number) {
  g.save();
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate(((i + 0.5) / n) * TAU);
    g.beginPath();
    g.roundRect(-R * 0.0085, -R * 0.985, R * 0.017, R * 0.095, R * 0.008);
    g.fill();
    g.restore();
  }
  g.restore();
}

export function LoopDisc({ label, frames, disc, steps, pace = 12, push = true, defaultPlaying = false, onPlayingChange, controls = true, color = "#1b3fd6", className, ...props }: LoopDiscProps) {
  const n = Math.max(2, Math.round(steps ?? frames?.length ?? 12));
  const [playing, setPlaying] = useState(defaultPlaying);
  const [at, setAt] = useState(0);
  const [missing, setMissing] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Everything is counted in drawings: where it is, and how many go by in a second. */
  const m = useRef({ pos: 0, v: 0, motor: defaultPlaying, until: 0, hand: null as { id: number; last: number; t: number; clock: HandClock } | null, raf: 0, last: 0, art: null as CanvasImageSource | null, drawn: "", seen: false, met: false, calm: false, to: null as number | null });
  const tell = useRef(onPlayingChange);
  tell.current = onPlayingChange;

  const paint = useCallback(() => {
    const s = m.current;
    const c = canvas.current;
    if (!c || !s.art || !c.width) return;
    const speed = Math.abs(s.v);
    // the eye: at speed it only catches each drawing as it lands
    const lock = s.hand ? smooth(7, 11, speed) : smooth(4.6, 7, speed);
    const whole = Math.round(s.pos);
    const key = lock >= 1 ? `=${mod(whole, n)}` : `${s.pos.toFixed(3)} ${lock.toFixed(2)}`;
    if (key === s.drawn) return;
    s.drawn = key;
    const g = c.getContext("2d")!;
    g.imageSmoothingQuality = "high"; // fine lines, drawn smaller than they were made
    const R = c.width / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const print = (turn: number, alpha: number) => {
      g.setTransform(1, 0, 0, 1, R, R);
      g.rotate((turn / n) * TAU);
      g.globalAlpha = alpha;
      g.drawImage(s.art!, -R, -R, R * 2, R * 2);
    };
    if (lock < 1) {
      // smeared over as far as it goes in one sixtieth of a second, or a little more
      const travel = clamp(s.v / 60, -0.35, 0.35) * 1.6;
      const ghosts = Math.min(6, 1 + Math.floor(Math.abs(travel) * 26));
      for (let i = 0; i < ghosts; i++) print(s.pos - (travel * i) / ghosts, 1 / (i + 1));
    }
    if (lock > 0) print(whole, lock);
    g.globalAlpha = 1;
  }, [n]);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      const motor = s.motor || now < s.until;
      if (s.hand) {
        if (now - s.hand.t > 60) s.v *= Math.exp(-dt * 25);
      } else if (s.to !== null) {
        // a step at a time
        const left = s.to - s.pos;
        s.v = 0;
        s.pos += left * (s.calm ? 1 : 1 - Math.exp(-dt * 13));
        if (Math.abs(s.to - s.pos) < 0.004) {
          s.pos = s.to;
          s.to = null;
        }
      } else if (motor) s.v += (pace - s.v) * (1 - Math.exp(-dt * 2.6));
      else {
        s.v *= Math.exp(-dt * 0.62);
        s.v -= Math.sign(s.v) * Math.min(Math.abs(s.v), dt * 0.9);
        // nearly still: it settles on a drawing
        if (Math.abs(s.v) < 0.7) {
          s.to = Math.round(s.pos + Math.sign(s.v) * 0.3);
          s.v = 0;
          if (Math.abs(s.to - s.pos) < 0.001) s.to = null;
        }
      }
      if (!s.hand && s.to === null) s.pos += s.v * dt;
      if (s.seen) paint();
      const on = motor || s.hand || s.v !== 0 || s.to !== null;
      if (on) s.raf = requestAnimationFrame(frame);
      else {
        s.raf = 0;
        s.pos = mod(s.pos, n);
        setAt(mod(Math.round(s.pos), n));
      }
    };
    s.raf = requestAnimationFrame(frame);
  }, [n, pace, paint]);

  const play = useCallback(
    (on: boolean) => {
      const s = m.current;
      if (s.motor === on && !(!on && performance.now() < s.until)) return;
      s.motor = on;
      s.until = 0;
      s.to = null;
      setPlaying(on);
      tell.current?.(on);
      run();
    },
    [run],
  );
  const step = (by: number) => {
    const s = m.current;
    play(false);
    s.v = 0;
    s.to = Math.round(s.to ?? s.pos) + by;
    setAt(mod(s.to, n));
    run();
  };

  /* the disc itself */
  useEffect(() => {
    const s = m.current;
    let live = true;
    setMissing(false);
    void (async () => {
      try {
        const art = disc ? await load(disc) : printCard(await Promise.all((frames ?? []).map(load)), color);
        if (!live) return;
        s.art = art;
        s.drawn = "";
        paint();
      } catch {
        if (live) setMissing(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [disc, frames, color, paint]);

  useIsoLayout(() => {
    const s = m.current;
    const el = view.current!;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fit = () => {
      const c = canvas.current!;
      const w = Math.round(el.clientWidth * Math.min(2, devicePixelRatio || 1));
      if (c.width === w) return;
      c.width = c.height = w;
      s.drawn = "";
      paint();
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(el);
    const eye = new IntersectionObserver(([e]) => {
      s.seen = e.isIntersecting;
      if (!s.seen) return;
      s.drawn = "";
      paint();
      if (s.motor) run();
      if (push && !s.met && !s.calm && !s.motor && !s.hand) {
        s.met = true;
        s.until = performance.now() + 3400;
        run();
      }
    }, { threshold: 0.35 });
    eye.observe(el);
    return () => {
      size.disconnect();
      eye.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [paint, run, push]);

  const angle = (e: React.PointerEvent) => {
    const b = view.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) / TAU) * n;
  };
  const down = (e: React.PointerEvent) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = m.current;
    play(false);
    s.until = 0;
    s.to = null;
    s.v = 0;
    s.hand = { id: e.pointerId, last: angle(e), t: performance.now(), clock: new HandClock(e) };
    run();
  };
  const move = (e: React.PointerEvent) => {
    const s = m.current;
    if (!s.hand || s.hand.id !== e.pointerId) return;
    const { clock } = s.hand;
    const a = angle(e);
    const by = mod(a - s.hand.last + n / 2, n) - n / 2;
    const dt = Math.max(5, clock.since(e)) / 1000;
    s.pos += by;
    s.v += (by / dt - s.v) * clock.weight(0.35);
    s.hand.last = a;
    s.hand.t = performance.now();
  };
  const up = (e: React.PointerEvent) => {
    const s = m.current;
    if (s.hand?.id !== e.pointerId) return;
    const { clock } = s.hand;
    const still = clock.since(e);
    // held still, its speed dies away frame by frame, and a page that is behind has drawn hardly any
    if (clock.late && still > 60) s.v *= Math.exp(-(still - 60) * 0.025);
    s.hand = null;
    // a push goes further than the hand did
    s.v = clamp(s.v * 1.25, -34, 34);
  };

  return (
    <figure data-slot="moon-loop" className={cn("moon-loop", className)} {...props}>
      <div
        ref={view}
        className="moon-loop-view"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={n}
        aria-valuenow={at + 1}
        aria-valuetext={playing ? "Turning" : `Drawing ${at + 1} of ${n}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") play(!playing);
          else if (e.key === "ArrowRight" || e.key === "ArrowUp") step(1);
          else if (e.key === "ArrowLeft" || e.key === "ArrowDown") step(-1);
          else return;
          e.preventDefault();
        }}
      >
        <canvas ref={canvas} aria-hidden />
        <span className="moon-loop-pin" aria-hidden />
        {missing && <p role="status" className="moon-loop-missing">The drawings didn&rsquo;t load</p>}
      </div>
      {controls && (
        <figcaption className="moon-loop-foot" dir="ltr">
          <button type="button" className="moon-target" aria-label="One drawing back" onClick={() => step(-1)}><StepBack aria-hidden /></button>
          <button type="button" className="moon-loop-play" onClick={() => play(!playing)}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            {playing ? "Stop" : "Turn"}
          </button>
          <button type="button" className="moon-target" aria-label="One drawing on" onClick={() => step(1)}><StepForward aria-hidden /></button>
        </figcaption>
      )}
    </figure>
  );
}
