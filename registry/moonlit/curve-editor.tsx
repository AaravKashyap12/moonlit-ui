"use client";

import { Check, Copy, Play } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { curveAt, curveCss, fitCurve, parseCurve, trimTake, type Curve, type Take } from "./curve-fit";
import "./moonlit.css";
import "./curve-editor.css";

/*
 * Curve editor: show it how to move.
 *
 * The graph and the thing it moves stand side by side at the same height, so the line is simply where the puck
 * is, moment by moment. Push the puck up its rail the way it should go and your hand writes the line. Let go,
 * or throw it, and the two handles come out to the CSS curve that fits; your own line stays behind it, faint,
 * to compare.
 *
 * The marks on the rail are the puck at even moments. Wide apart is fast and close together is slow.
 *
 * Nothing runs unless it is being moved or played.
 */

const W = 334;
const H = 250;
const X0 = 20;
const WIDE = 220;
const Y0 = 186;
const TALL = 124;
const RAIL = 293;
const MARKS = 15;
const LOW = -0.35;
const HIGH = 1.45;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const x = (t: number) => X0 + WIDE * t;
const y = (p: number) => Y0 - TALL * p;
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const path = ([a, b, c, d]: Curve) => `M${x(0)} ${y(0)}C${x(a)} ${y(b)} ${x(c)} ${y(d)} ${x(1)} ${y(1)}`;
const line = (take: Take, span: number, full = 1) => take.map(([t, p], i) => `${i ? "L" : "M"}${x(t / span).toFixed(1)} ${y(p / full).toFixed(1)}`).join("");

const PRESETS: { label: string; curve: Curve }[] = [
  { label: "Ease out", curve: [0.2, 0.8, 0.12, 1] },
  { label: "In-out", curve: [0.7, 0, 0.2, 1] },
  { label: "Overshoot", curve: [0.34, 1.4, 0.5, 1] },
  { label: "Linear", curve: [0, 0, 1, 1] },
];

export type CurveEditorProps = {
  /** x1, y1, x2, y2, as in cubic-bezier(). */
  value?: Curve;
  defaultValue?: Curve;
  onValueChange?: (value: Curve) => void;
  /** In milliseconds. A movement by hand sets it too. */
  duration?: number;
  defaultDuration?: number;
  onDurationChange?: (duration: number) => void;
  /** Called each time it plays, so that your own piece can play along. */
  onPlay?: (curve: Curve, duration: number) => void;
  presets?: { label: string; curve: Curve }[];
  className?: string;
  "aria-label"?: string;
};

export function CurveEditor({ value, defaultValue = [0.2, 0.8, 0.12, 1], onValueChange, duration: durationProp, defaultDuration = 600, onDurationChange, onPlay, presets = PRESETS, className, "aria-label": label = "Movement" }: CurveEditorProps) {
  const [own, setOwn] = useState<Curve>(value ?? defaultValue);
  const curve = value ?? own;
  const [ownTime, setOwnTime] = useState(durationProp ?? defaultDuration);
  const duration = durationProp ?? ownTime;
  /** What is drawn: the curve, or somewhere on the way to it. */
  const [shown, setShown] = useState<Curve>(curve);
  const [state, setState] = useState<"rest" | "writing" | "handle">("rest");
  const [hand, setHand] = useState<{ d: string; miss: number } | null>(null);
  const [short, setShort] = useState(false);

  const puck = useRef<HTMLButtonElement>(null);
  const dot = useRef<HTMLElement>(null);
  const link = useRef<SVGLineElement>(null);
  const pen = useRef<SVGPathElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const bend = useRef(0);
  const back = useRef(0);
  const at = useRef(0);
  const drawn = useRef(shown);
  drawn.current = shown;
  const sent = useRef(curve);
  /** The click a browser sends after a push is not a press. */
  const pushed = useRef(false);

  const setPuck = (p: number) => {
    at.current = p;
    if (puck.current) puck.current.style.top = pct(y(p), H);
  };
  const setDot = (t: number | null, p = 0) => {
    const on = t !== null;
    dot.current?.toggleAttribute("data-on", on);
    link.current?.toggleAttribute("data-on", on);
    if (!on) return;
    if (dot.current) Object.assign(dot.current.style, { left: pct(x(t), W), top: pct(y(p), H) });
    link.current?.setAttribute("x1", String(x(t)));
    link.current?.setAttribute("y1", String(y(p)));
    link.current?.setAttribute("y2", String(y(p)));
  };
  const stop = () => {
    cancelAnimationFrame(frame.current);
    clearTimeout(back.current);
  };
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(bend.current);
      clearTimeout(back.current);
    },
    [],
  );

  /** Brings the puck down again, unhurried. */
  const home = () => {
    const from = at.current;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = clamp((now - t0) / 520, 0, 1);
      setPuck(from * (1 - k) ** 3);
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  const play = (c = curve, ms = duration) => {
    stop();
    onPlay?.(c, ms);
    const t0 = performance.now();
    const step = (now: number) => {
      const t = clamp((now - t0) / ms, 0, 1);
      const p = curveAt(c, t);
      setPuck(p);
      setDot(t, p);
      if (t < 1) frame.current = requestAnimationFrame(step);
      else back.current = window.setTimeout(() => (setDot(null), home()), 620);
    };
    frame.current = requestAnimationFrame(step);
  };

  /** Bends the line to a curve, handles and all. */
  const bendTo = (to: Curve, from = drawn.current, then?: () => void) => {
    cancelAnimationFrame(bend.current);
    if (calm()) return void (setShown(to), then?.());
    const t0 = performance.now();
    const step = (now: number) => {
      const k = clamp((now - t0) / 680, 0, 1);
      const e = 1 - (1 - k) ** 4;
      setShown(k < 1 ? (from.map((v, i) => v + (to[i] - v) * e) as Curve) : to);
      if (k < 1) bend.current = requestAnimationFrame(step);
      else then?.();
    };
    bend.current = requestAnimationFrame(step);
  };
  const give = (c: Curve) => {
    sent.current = c;
    if (value === undefined) setOwn(c);
    onValueChange?.(c);
  };
  const giveTime = (ms: number) => {
    const n = clamp(Math.round(ms), 50, 5000);
    if (durationProp === undefined) setOwnTime(n);
    onDurationChange?.(n);
    return n;
  };
  /** A whole new curve: bends there, then plays. */
  const choose = (c: Curve, ms = duration, from?: Curve) => {
    setShort(false);
    give(c);
    bendTo(c, from, calm() ? undefined : () => play(c, ms));
  };
  useEffect(() => {
    if (value === undefined || value.every((v, i) => v === sent.current[i])) return;
    sent.current = value;
    setHand(null);
    bendTo(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  /* ---- a movement by hand */

  const take = useRef<{ points: Take; t0: number | null; from: number; id: number; moved: boolean } | null>(null);
  const progressAt = (clientY: number) => {
    const b = box.current!.getBoundingClientRect();
    return (Y0 - ((clientY - b.top) / b.height) * H) / TALL;
  };
  /** Adds a moment to the line. The paper narrows if the movement is a long one. */
  const write = (now: number, p: number) => {
    const k = take.current;
    if (!k) return;
    setPuck(p);
    if (k.t0 === null) {
      if (Math.abs(p) < 0.012) return;
      k.t0 = k.points.length ? k.points[k.points.length - 1][0] : now;
      k.points = [[0, 0]];
    }
    const t = now - k.t0;
    if (t < k.points[k.points.length - 1][0]) return;
    k.points.push([t, p]);
    const span = Math.max(620, t / 0.94);
    pen.current?.setAttribute("d", line(k.points, span));
    setDot(Math.min(1, t / span), p);
  };
  const finish = () => {
    const k = take.current;
    take.current = null;
    setState("rest");
    setDot(null);
    const trimmed = k && trimTake(k.points);
    if (!trimmed) {
      setShort(true);
      return home();
    }
    const { curve: c, miss } = fitCurve(trimmed.points);
    const ms = giveTime(Math.round(trimmed.duration / 10) * 10);
    setHand({ d: line(trimmed.points, 1), miss });
    back.current = window.setTimeout(home, 260);
    choose(c, ms, [0, 0, 1, 1]);
  };
  /** Let go: it carries on by itself to the top, and the line goes on being written. */
  const fly = (speed: number) => {
    // the harder the throw, the livelier the landing
    const w = 13;
    const damp = speed > 5 ? 0.74 : 1;
    let v = speed;
    let p = at.current;
    // from the last thing the hand did, not from now, or the line would stand still for a moment
    const k = take.current;
    let was = k ? (k.t0 ?? 0) + k.points[k.points.length - 1][0] : performance.now();
    const step = (now: number) => {
      let left = Math.min(40, now - was) / 1000;
      was = now;
      for (; left > 0; left -= 0.002) {
        v += (-w * w * (p - 1) - 2 * damp * w * v) * Math.min(left, 0.002);
        p += v * Math.min(left, 0.002);
      }
      if (Math.abs(p - 1) < 0.003 && Math.abs(v) < 0.04) {
        write(now, 1);
        return finish();
      }
      write(now, p);
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  const lineId = useId();
  const n = Math.round(duration / 100);
  const every = n > 14 ? 500 : 100;

  return (
    <div role="group" aria-label={label} data-slot="moon-curve" data-state={state} className={cn("moon-curve", className)}>
      <div className="moon-curve-panel">
        <div ref={box} dir="ltr" className="moon-curve-board">
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden fill="none">
            <defs>
              <linearGradient id={lineId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--curve-live)" stopOpacity="0.16" />
                <stop offset="1" stopColor="var(--curve-live)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <rect className="moon-curve-rail" x={RAIL - 22} y={12} width={44} height={H - 32} rx={22} />
            <path className="moon-curve-rules" d={`M${x(0)} ${y(1)}H${RAIL + 10}M${x(0)} ${y(0)}H${RAIL + 10}`} />
            <path className="moon-curve-ticks" d={Array.from({ length: Math.floor(duration / every) + 1 }, (_, i) => `M${x((i * every) / duration).toFixed(1)} ${y(0)}v5`).join("")} />
            <path className="moon-curve-marks" d={Array.from({ length: MARKS + 1 }, (_, i) => `M${RAIL - 9} ${y(clamp(curveAt(shown, i / MARKS), LOW, HIGH)).toFixed(1)}h18`).join("")} />
            <path className="moon-curve-under" d={`${path(shown)}V${y(0)}H${x(0)}Z`} fill={`url(#${lineId})`} />
            {hand && <path className="moon-curve-hand" d={hand.d} />}
            <path className="moon-curve-arms" d={`M${x(0)} ${y(0)}L${x(shown[0])} ${y(clamp(shown[1], LOW, HIGH))}M${x(1)} ${y(1)}L${x(shown[2])} ${y(clamp(shown[3], LOW, HIGH))}`} />
            <path data-slot="moon-curve-line" className="moon-curve-line" d={path(shown)} />
            <path ref={pen} className="moon-curve-pen" />
            <line ref={link} className="moon-curve-link" x2={RAIL - 17} />
          </svg>
          <p className="moon-curve-note" aria-live="polite" data-short={short ? "" : undefined}>
            {state === "writing" ? "Writing" : short ? "Take it all the way up" : hand ? <><i aria-hidden />Your hand, {hand.miss < 0.01 ? "matched" : `within ${Math.ceil(hand.miss * 100)}%`}</> : "Push the puck up to show how"}
          </p>
          <span aria-hidden className="moon-curve-time" style={{ left: pct(x(1), W), top: pct(y(0) + 7, H) }}>
            {duration} ms
          </span>
          {[0, 1].map((i) => (
            <Knob
              key={i}
              name={i ? "Second handle, the arrival" : "First handle, the start"}
              at={[shown[i * 2], shown[i * 2 + 1]]}
              onKey={() => {
                // a key counts from where the curve is going, not from where it has got to
                drawn.current = sent.current;
                setShown(sent.current);
                return [sent.current[i * 2], sent.current[i * 2 + 1]];
              }}
              board={box}
              onGrab={() => (stop(), cancelAnimationFrame(bend.current), setState("handle"), setHand(null), setShort(false), setDot(null), setPuck(0))}
              onMove={(px, py) => {
                const next = [...drawn.current] as Curve;
                next[i * 2] = Number(clamp(px, 0, 1).toFixed(2));
                next[i * 2 + 1] = Number(clamp(py, LOW, HIGH).toFixed(2));
                setShown(next);
                give(next);
              }}
              onDrop={(byHand) => {
                setState("rest");
                if (byHand && !calm()) play(drawn.current);
              }}
            />
          ))}
          <i ref={dot} aria-hidden className="moon-curve-dot" />
          <button
            ref={puck}
            type="button"
            className="moon-curve-puck"
            aria-label="Play. Or push it up the rail the way it should move"
            style={{ left: pct(RAIL, W), top: pct(y(0), H) }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              pushed.current = false;
              stop();
              cancelAnimationFrame(bend.current);
              setShown(curve);
              setDot(null);
              e.currentTarget.setPointerCapture(e.pointerId);
              take.current = { points: [[e.timeStamp, 0]], t0: null, from: progressAt(e.clientY), id: e.pointerId, moved: false };
              setPuck(0);
            }}
            onPointerMove={(e) => {
              const k = take.current;
              if (!k || k.id !== e.pointerId) return;
              const p = progressAt(e.clientY) - k.from;
              if (!k.moved) {
                if (Math.abs(p) < 0.03) return void k.points.push([e.timeStamp, 0]);
                k.moved = pushed.current = true;
                pen.current?.setAttribute("d", "");
                setHand(null);
                setShort(false);
                setState("writing");
              }
              for (const c of e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]) write(c.timeStamp, clamp(progressAt(c.clientY) - k.from, LOW, HIGH));
            }}
            onPointerUp={(e) => {
              const k = take.current;
              if (!k || k.id !== e.pointerId) return;
              if (!k.moved) return void (take.current = null);
              const late = k.points.filter(([t]) => e.timeStamp - (k.t0 ?? 0) - t < 45);
              const [a, b] = [late[0], late[late.length - 1]];
              const speed = a && b && b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0;
              // set down at the top, that is the end; let go on the way, it flies there
              if (at.current > 0.93 && at.current < 1.07 && Math.abs(speed) < 0.6) finish();
              else if (at.current + speed * 0.12 > 0.4) fly(clamp(speed, -2, 11));
              else finish();
            }}
            onPointerCancel={() => {
              take.current = null;
              setState("rest");
              setDot(null);
              home();
            }}
            onClick={() => (pushed.current ? (pushed.current = false) : play())}
          />
        </div>
        <Values curve={curve} onChoose={(c) => (setHand(null), choose(c))} onPlay={() => play()} />
      </div>
      <div className="moon-curve-foot">
        <div role="group" aria-label="Ready-made" className="moon-curve-ready">
          {presets.map((p) => (
            <button key={p.label} type="button" aria-pressed={p.curve.every((v, i) => v === curve[i])} onClick={() => (setHand(null), choose(p.curve))}>
              {p.label}
            </button>
          ))}
        </div>
        <Time value={duration} onChange={giveTime} />
      </div>
    </div>
  );
}

/* ---- a handle */

function Knob({ name, at, board, onKey, onGrab, onMove, onDrop }: { name: string; at: [number, number]; board: React.RefObject<HTMLDivElement | null>; onKey: () => [number, number]; onGrab: () => void; onMove: (x: number, y: number) => void; onDrop: (byHand: boolean) => void }) {
  const held = useRef<{ dx: number; dy: number } | null>(null);
  const [px, py] = at;
  const spot = (e: React.PointerEvent) => {
    const b = board.current!.getBoundingClientRect();
    return [(((e.clientX - b.left) / b.width) * W - X0) / WIDE, (Y0 - ((e.clientY - b.top) / b.height) * H) / TALL];
  };
  return (
    <span
      data-slot="moon-curve-knob"
      className="moon-curve-knob"
      style={{ left: pct(x(px), W), top: pct(y(clamp(py, LOW, HIGH)), H) }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.hand = "";
        e.currentTarget.querySelector("input")?.focus({ preventScroll: true });
        const [a, b] = spot(e);
        held.current = { dx: px - a, dy: clamp(py, LOW, HIGH) - b };
        onGrab();
      }}
      onPointerMove={(e) => {
        if (!held.current) return;
        const [a, b] = spot(e);
        onMove(a + held.current.dx, b + held.current.dy);
      }}
      onPointerUp={() => held.current && ((held.current = null), onDrop(true))}
      onPointerCancel={() => held.current && ((held.current = null), onDrop(false))}
    >
      <input
        type="range"
        aria-label={name}
        aria-valuetext={`time ${Math.round(px * 100)}%, distance ${Math.round(py * 100)}%`}
        min={0}
        max={100}
        value={Math.round(px * 100)}
        onChange={(e) => onMove(Number(e.target.value) / 100, py)}
        onKeyDown={(e) => {
          delete e.currentTarget.parentElement?.dataset.hand;
          const by = e.shiftKey ? 0.1 : 0.01;
          const step = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] }[e.key];
          if (!step) return;
          e.preventDefault();
          onGrab();
          const [a, b] = onKey();
          onMove(a + step[0], b + step[1]);
          onDrop(false);
        }}
      />
    </span>
  );
}

/* ---- the figures */

function Values({ curve, onChoose, onPlay }: { curve: Curve; onChoose: (c: Curve) => void; onPlay: () => void }) {
  const [text, setText] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const [copied, setCopied] = useState(false);
  const own = curveCss(curve);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  const keep = () => {
    if (text === null || text === own) return setText(null);
    const c = parseCurve(text);
    if (!c) return setLost(true);
    setText(null);
    onChoose(c);
  };
  return (
    <div className="moon-curve-values" dir="ltr">
      <input
        type="text"
        aria-label="CSS curve"
        aria-invalid={lost || undefined}
        spellCheck={false}
        autoComplete="off"
        value={text ?? own}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => (setText(e.target.value), setLost(false))}
        onBlur={() => (lost ? (setText(null), setLost(false)) : keep())}
        onKeyDown={(e) => {
          if (e.key === "Enter") keep();
          if (e.key === "Escape" && text !== null) (e.stopPropagation(), setText(null), setLost(false));
        }}
      />
      <button type="button" className="moon-curve-copy moon-target" aria-label={copied ? "Copied" : "Copy"} data-done={copied ? "" : undefined} onClick={() => navigator.clipboard?.writeText(own).then(() => setCopied(true), () => {})}>
        {copied ? <Check strokeWidth={2.6} /> : <Copy />}
      </button>
      <button type="button" className="moon-curve-play moon-target" aria-label="Play" onClick={onPlay}>
        <Play aria-hidden />
      </button>
    </div>
  );
}

function Time({ value, onChange }: { value: number; onChange: (ms: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const keep = () => {
    const n = parseFloat(text ?? "");
    if (Number.isFinite(n)) onChange(/^\s*[\d.]+\s*s/.test(text!) ? n * 1000 : n);
    setText(null);
  };
  return (
    <label className="moon-curve-ms">
      <input
        type="text"
        inputMode="numeric"
        aria-label="Duration in milliseconds"
        value={text ?? value}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setText(e.target.value)}
        onBlur={keep}
        onKeyDown={(e) => {
          if (e.key === "Enter") keep();
          const by = { ArrowUp: 10, ArrowDown: -10 }[e.key];
          if (!by) return;
          e.preventDefault();
          setText(null);
          onChange(value + by * (e.shiftKey ? 10 : 1));
        }}
      />
      ms
    </label>
  );
}

export { curveAt, curveCss, fitCurve, parseCurve, type Curve };
