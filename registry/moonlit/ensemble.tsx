"use client";

import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { pressAhead } from "./press-ahead";
import "./moonlit.css";
import "./ensemble.css";

/*
 * Ensemble: a piece of music you can see into.
 *
 * Every part is a braid of seven fine lines, of the kind that runs along the edge of a banknote. Where
 * that part plays the braid opens, as far as it is loud; where it is silent the lines close up into one. So
 * the whole piece can be read at a glance: who comes in when, who carries the tune, where they all stop.
 * While it plays, each braid turns where it is being heard.
 *
 * Press a name and everyone else falls quiet; press another and the two play together. The parts are
 * separate recordings started on the same instant, so they never drift. Drag along the lines to move
 * through the piece.
 *
 * One canvas and one AudioContext, which is made at the first press. Nothing is fetched before that if you
 * give the peaks.
 */

export type EnsemblePart = {
  id?: string;
  /** Who, or what: "Piano", "Ada". */
  name: string;
  /** The recording: an address, or a function that fetches one. All the parts are the same length. */
  src: string | (() => string | Promise<string>);
  /** Loudness from start to end, 0 to 1, evenly spaced; ten a second is plenty. */
  peaks?: readonly number[];
  /** Its colour, once it has been played. One of four when left out. */
  color?: string;
};
export type EnsembleProps = Omit<React.ComponentProps<"section">, "title"> & {
  title: string;
  by?: string;
  parts: readonly EnsemblePart[];
  /** Length in seconds. */
  seconds: number;
  volume?: number;
  onPlayingChange?: (playing: boolean) => void;
  /** Who is being heard, by their place in the list. All of them when nobody has been picked out. */
  onHeardChange?: (heard: number[]) => void;
};

/** Lines in a braid, and pixels to a twist of it. */
const LINES = 7;
const TWIST = 38;
/** Milliseconds for the sound’s own clock to start before we say that there is nothing here to hear it on. */
const PATIENCE = 5000;

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;

class Band {
  ctx = new AudioContext();
  private out = this.ctx.createGain();
  private gains: GainNode[] = [];
  private nodes: AudioBufferSourceNode[] = [];
  buffers: (AudioBuffer | null)[] = [];
  private from = 0;
  private begun = 0;
  playing = false;
  constructor(count: number, volume: number) {
    this.out.gain.value = volume;
    this.out.connect(this.ctx.destination);
    this.gains = Array.from({ length: count }, () => {
      const g = this.ctx.createGain();
      g.connect(this.out);
      return g;
    });
    this.buffers = new Array(count).fill(null);
  }
  async load(parts: readonly EnsemblePart[], got: (i: number, b: AudioBuffer) => void) {
    await Promise.all(parts.map(async (p, i) => {
      if (this.buffers[i]) return;
      const url = typeof p.src === "string" ? p.src : await p.src();
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      const b = await this.ctx.decodeAudioData(await r.arrayBuffer());
      this.buffers[i] = b;
      got(i, b);
    }));
  }
  get at() {
    return this.playing ? this.from + Math.max(0, this.ctx.currentTime - this.begun) : this.from;
  }
  play(at: number) {
    this.stop();
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.from = at;
    this.begun = this.ctx.currentTime + 0.04;
    // all on the same instant of the same clock: they can't come apart
    this.nodes = this.buffers.map((b, i) => {
      const n = this.ctx.createBufferSource();
      n.buffer = b;
      n.connect(this.gains[i]);
      n.start(this.begun, at);
      return n;
    });
    this.playing = true;
  }
  stop() {
    this.from = this.at;
    this.playing = false;
    for (const n of this.nodes) n.stop();
    this.nodes = [];
  }
  hear(i: number, on: boolean) {
    this.gains[i]?.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.05);
  }
  loud(v: number) {
    this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
  }
  close() {
    this.stop();
    void this.ctx.close();
  }
}

/** Loudness ten times a second, against its own loudest. */
function heardIn(b: AudioBuffer) {
  const n = Math.max(1, Math.round(b.duration * 10));
  const d = b.getChannelData(0);
  const size = d.length / n;
  const list = Array.from({ length: n }, (_, i) => {
    let s = 0;
    const [a, z] = [Math.floor(i * size), Math.floor((i + 1) * size)];
    for (let j = a; j < z; j += 4) s += d[j] * d[j];
    return Math.sqrt((s * 4) / Math.max(1, z - a));
  });
  const top = Math.max(...list, 1e-4);
  return list.map((v) => v / top);
}

export function Ensemble({ title, by, parts, seconds, volume = 0.8, onPlayingChange, onHeardChange, className, ...props }: EnsembleProps) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [alone, setAlone] = useState<ReadonlySet<number>>(new Set());
  const [time, setTime] = useState(0);
  const [found, setFound] = useState<Record<number, readonly number[]>>({});
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const loud = useMemo(() => parts.map((p, i) => p.peaks ?? found[i] ?? null), [parts, found]);
  const m = useRef({ band: null as Band | null, at: 0, raf: 0, told: 0, seen: true, calm: false, on: parts.map(() => 1), alone: alone as ReadonlySet<number>, loud, parts, drag: null as number | null, resume: false, w: 0, row: 60, tick: -1, ticked: 0 });
  Object.assign(m.current, { alone, loud, parts });
  const calls = useRef({ onPlayingChange, onHeardChange });
  calls.current = { onPlayingChange, onHeardChange };

  const paint = useCallback((now: number) => {
    const s = m.current;
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!g || !c || !s.w) return;
    const d = c.width / s.w;
    const css = getComputedStyle(stage.current!);
    const ink = css.getPropertyValue("--moon-ensemble-ink");
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, s.w, c.height / d);
    const x1 = (s.at / seconds) * s.w;
    const ringing = !!s.band?.playing && !s.calm;
    s.loud.forEach((peaks, i) => {
      const y = s.row * (i + 0.5);
      const most = s.row * 0.4;
      const at = (x: number) => {
        if (!peaks?.length) return 0;
        const p = (x / s.w) * peaks.length - 0.5;
        const a = Math.floor(p);
        const f = p - a;
        const k = f * f * (3 - 2 * f);
        return (peaks[clamp(a, 0, peaks.length - 1)] ?? 0) * (1 - k) + (peaks[clamp(a + 1, 0, peaks.length - 1)] ?? 0) * k;
      };
      const here = at(x1);
      const own = s.parts[i]?.color ?? css.getPropertyValue(`--moon-ensemble-${(i % 4) + 1}`);
      const open = (x: number) => at(x) ** 0.82 * most * (0.3 + 0.7 * s.on[i]);
      const braid = (from: number, to: number, color: string, alpha: number) => {
        if (to - from < 0.5) return;
        g.strokeStyle = color;
        g.globalAlpha = alpha;
        g.lineWidth = 0.95;
        for (let k = 0; k < LINES; k++) {
          const phase = (k / LINES) * Math.PI * 2;
          g.beginPath();
          for (let x = from; ; x = Math.min(to, x + 1.6)) {
            // it turns where it is sounding, and is still a little way off
            const turn = ringing ? Math.exp(-(((x - x1) / 90) ** 2)) * here * s.on[i] * Math.sin(now * 0.0062 + i) * 2.6 : 0;
            const yy = y + open(x) * Math.cos((x / TWIST) * Math.PI + phase + turn);
            if (x === from) g.moveTo(x, yy);
            else g.lineTo(x, yy);
            if (x >= to) break;
          }
          g.stroke();
        }
      };
      const dim = 0.28 + 0.72 * s.on[i];
      braid(0, x1, own, dim);
      braid(x1, s.w, own, 0.4 * dim);
    });
    g.globalAlpha = 1;
    // where it has got to: one upright line through them all
    g.fillStyle = ink;
    g.fillRect(clamp(x1 - 0.75, 0, s.w - 1.5), 0, 1.5, s.row * s.loud.length);
  }, [seconds]);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (s.band?.playing) {
        s.at = s.band.at;
        const tick = s.band.ctx.currentTime;
        if (tick !== s.tick) [s.tick, s.ticked] = [tick, now];
        // with nothing to hear it on, the clock it goes by stands still: say so, and stop
        const mute = now - s.ticked > PATIENCE;
        if (mute || s.at >= seconds) {
          s.band.stop();
          if (mute) setFailed("No sound here");
          else s.at = 0;
          setPlaying(false);
          setTime(Math.floor(s.at));
          calls.current.onPlayingChange?.(false);
        }
      }
      let moving = false;
      s.on.forEach((v, i) => {
        const to = !s.alone.size || s.alone.has(i) ? 1 : 0;
        if (Math.abs(to - v) < 0.01) s.on[i] = to;
        else {
          s.on[i] = v + (to - v) * (s.calm ? 1 : 1 - Math.exp(-dt * 9));
          moving = true;
        }
      });
      if (s.seen) paint(now);
      if (now - s.told > 200) {
        s.told = now;
        setTime(Math.floor(s.at));
      }
      s.raf = s.band?.playing || moving ? requestAnimationFrame(frame) : 0;
      if (!s.raf) setTime(Math.floor(s.at));
    };
    s.raf = requestAnimationFrame(frame);
  }, [paint, seconds]);

  const open = useCallback(() => (m.current.band ??= new Band(parts.length, volume)), [parts.length, volume]);
  const start = useCallback(async () => {
    const s = m.current;
    const band = open();
    if (band.ctx.state === "suspended") void band.ctx.resume();
    parts.forEach((_, i) => band.hear(i, !s.alone.size || s.alone.has(i)));
    setFailed(null);
    if (band.buffers.some((b) => !b)) {
      setLoading(true);
      try {
        await band.load(parts, (i, b) => { if (!parts[i].peaks) setFound((f) => ({ ...f, [i]: heardIn(b) })); });
      } catch {
        setLoading(false);
        return setFailed("Couldn\u2019t load");
      }
      setLoading(false);
      if (s.band !== band) return;
    }
    s.tick = -1;
    band.play(s.at);
    setPlaying(true);
    calls.current.onPlayingChange?.(true);
    run();
  }, [parts, open, run]);
  const stop = useCallback(() => {
    const s = m.current;
    s.band?.stop();
    s.at = clamp(s.band?.at ?? s.at, 0, seconds);
    setPlaying(false);
    calls.current.onPlayingChange?.(false);
    run();
  }, [run, seconds]);

  const seek = (to: number) => {
    const s = m.current;
    s.at = clamp(to, 0, seconds - 0.05);
    if (s.band?.playing) s.band.play(s.at);
    setTime(Math.floor(s.at));
    run();
  };
  const pick = (i: number) => {
    const next = new Set(alone);
    if (!next.delete(i)) next.add(i);
    if (next.size === parts.length) next.clear();
    m.current.alone = next;
    setAlone(next);
    parts.forEach((_, k) => m.current.band?.hear(k, !next.size || next.has(k)));
    calls.current.onHeardChange?.(next.size ? [...next].sort() : parts.map((_, k) => k));
    run();
  };

  useEffect(() => m.current.band?.loud(volume), [volume]);
  useIsoLayout(() => {
    const s = m.current;
    const el = stage.current!;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fit = () => {
      const c = canvas.current!;
      const d = Math.min(2, devicePixelRatio || 1);
      s.w = el.clientWidth;
      s.row = el.clientHeight / Math.max(1, parts.length);
      c.width = Math.round(s.w * d);
      c.height = Math.round(el.clientHeight * d);
      paint(0);
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(el);
    const eye = new IntersectionObserver(([e]) => (s.seen = e.isIntersecting));
    eye.observe(el);
    const theme = new MutationObserver(() => paint(0));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      size.disconnect();
      eye.disconnect();
      theme.disconnect();
    };
  }, [paint, parts.length]);
  useIsoLayout(() => {
    if (!m.current.raf) paint(0);
  }, [loud, paint]);
  useEffect(() => () => {
    const s = m.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.band?.close();
    s.band = null;
  }, []);

  /** Let go of, or taken away by the browser: either way it plays on, if it was playing. */
  const letGo = (e: React.PointerEvent) => {
    const s = m.current;
    if (s.drag !== e.pointerId) return;
    s.drag = null;
    if (s.resume) s.band?.play(s.at);
    run();
  };
  const spot = (e: React.PointerEvent) => {
    const b = stage.current!.getBoundingClientRect();
    return ((e.clientX - b.left) / b.width) * seconds;
  };

  return (
    <section data-slot="moon-ensemble" aria-label={title} className={cn("moon-ensemble", className)} {...props}>
      <header className="moon-ensemble-head">
        <button type="button" className="moon-ensemble-play" aria-label={playing ? "Pause" : "Play"} aria-busy={loading || undefined} onPointerDown={pressAhead(open)} onClick={() => (playing ? stop() : void start())}>
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
        <div className="moon-ensemble-title">
          <p>{title}</p>
          {by && <p>{by}</p>}
        </div>
        <p className="moon-ensemble-time" dir="ltr">{failed ?? (loading ? "Loading" : <><b>{clock(time)}</b> / {clock(seconds)}</>)}</p>
        <p role="status" className="sr-only">{failed}</p>
      </header>
      <div className="moon-ensemble-body" style={{ "--moon-ensemble-parts": parts.length } as React.CSSProperties}>
        <div role="group" aria-label="Hear only" className="moon-ensemble-names">
          {parts.map((p, i) => (
            <button key={p.id ?? p.name} type="button" aria-pressed={alone.has(i)} data-quiet={(alone.size > 0 && !alone.has(i)) || undefined} onClick={() => pick(i)}><span>{p.name}</span></button>
          ))}
        </div>
        <div
          ref={stage}
          className="moon-ensemble-stage"
          dir="ltr"
          role="slider"
          tabIndex={0}
          aria-label="Position"
          aria-valuemin={0}
          aria-valuemax={Math.round(seconds)}
          aria-valuenow={time}
          aria-valuetext={`${clock(time)} of ${clock(seconds)}`}
          onPointerDown={(e) => {
            if (e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const s = m.current;
            s.drag = e.pointerId;
            s.resume = !!s.band?.playing;
            // quiet while it is being moved, and on from where it is let go
            if (s.resume) s.band!.stop();
            s.at = clamp(spot(e), 0, seconds - 0.05);
            run();
          }}
          onPointerMove={(e) => {
            if (m.current.drag !== e.pointerId) return;
            m.current.at = clamp(spot(e), 0, seconds - 0.05);
            setTime(Math.floor(m.current.at));
            run();
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onKeyDown={(e) => {
            const by = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2, PageUp: 10, PageDown: -10 }[e.key];
            if (by) seek(m.current.at + by);
            else if (e.key === "Home") seek(0);
            else if (e.key === "End") seek(seconds);
            else if (e.key === " ") (playing ? stop() : void start());
            else return;
            e.preventDefault();
          }}
        >
          <canvas ref={canvas} aria-hidden />
        </div>
      </div>
    </section>
  );
}
