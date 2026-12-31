"use client";

import { CornerDownLeft } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { besideWhat, KNOWN, METRES, printSize, readSize, type SizeUnit } from "./size-words";
import "./moonlit.css";
import "./size-field.css";

/*
 * Size field: a length you can type any way you write it, standing beside things you know.
 *
 * A number and a unit are easy to get wrong and hard to picture: 84 cm and 84 mm look alike in a form. Here the
 * thing itself stands in the picture, in blue, at the same scale as a mug, a chair, a door or a house. Type a new
 * size and it shoots up or shrinks at once; then the world is drawn in or out until it fits again. Or take hold
 * of its top and pull.
 *
 * `expect` is the size it ought to be. Outside that it says so, and offers the unit that was probably meant.
 */

const W = 390;
const H = 186;
const GROUND = 158;
/** How tall the thing stands once everything has settled, in px. */
const STANDS = 75;
const AT = 176;
const WIDE = 40;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export type SizeFieldProps = {
  /** In `base` units. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** The unit values go in and out in. */
  base?: SizeUnit;
  /** The unit it is shown in. Give this to hold it yourself, or `defaultUnit` to begin with. */
  unit?: SizeUnit;
  defaultUnit?: SizeUnit;
  onUnitChange?: (unit: SizeUnit) => void;
  units?: SizeUnit[];
  /** What it ought to be, smallest and largest, in `base` units. */
  expect?: [number, number];
  /** What is being measured: "Shelf". */
  label: string;
  name?: string;
  disabled?: boolean;
  className?: string;
};

const UNITS: SizeUnit[] = ["mm", "cm", "m", "in", "ft"];

export function SizeField({ value: valueProp, defaultValue = 84, onValueChange, base = "cm", unit: unitProp, defaultUnit = base, onUnitChange, units = UNITS, expect, label, name, disabled, className }: SizeFieldProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const metres = Math.max(1e-6, value * METRES[base]);
  const [ownUnit, setOwnUnit] = useState<SizeUnit>(unitProp ?? defaultUnit);
  const unit = unitProp ?? ownUnit;
  const [text, setText] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  /** What is being typed, or pulled, before it is kept. */
  const guess = text === null ? null : readSize(text, unit);
  // "6" on its way to "6 ft" is not six centimetres: judged once a unit is typed, or the hand has paused
  const [judged, setJudged] = useState<number | null>(null);
  const named = !!guess && /[a-z'"’′”″]\s*$/i.test(text ?? "");
  useEffect(() => {
    if (text === null) return setJudged(null);
    if (!guess) return;
    const t = setTimeout(() => setJudged(guess.metres), named ? 0 : 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, named]);
  const shown = (text !== null && judged) || metres;
  const input = useRef<HTMLInputElement>(null);
  const note = useId();

  const give = (m: number) => {
    const v = Number((m / METRES[base]).toPrecision(10));
    if (v === value) return;
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };
  const turnTo = (u: SizeUnit) => {
    if (unitProp === undefined) setOwnUnit(u);
    onUnitChange?.(u);
  };
  const keep = (enter?: boolean) => {
    if (text === null) return;
    if (!guess) {
      if (enter && text.trim()) return setLost(true);
      setLost(false);
      return setText(null);
    }
    if (guess.unit !== unit && units.includes(guess.unit)) turnTo(guess.unit);
    give(guess.metres);
    setText(null);
    setLost(false);
  };

  const old = (u: SizeUnit) => u === "in" || u === "ft" || u === "yd" || u === "mi";
  const imperial = old(unit);
  const other: SizeUnit = imperial ? (shown < 1 ? "cm" : shown < 1000 ? "m" : "km") : shown < 0.9 ? "in" : shown < 1500 ? "ft" : "mi";

  const [lo, hi] = expect ? expect.map((v) => v * METRES[base]) : [0, Infinity];
  const odd = shown < lo * 0.999 || shown > hi * 1.001;
  // the same figure in another unit that would be about right
  const figure = shown / METRES[unit];
  const meant = odd ? units.filter((u) => u !== unit && old(u) === old(unit)).find((u) => figure * METRES[u] >= lo * 0.999 && figure * METRES[u] <= hi * 1.001) : undefined;
  const says = besideWhat(shown);

  // a question that is answered is no longer there
  const stay = useKeepFocus<HTMLDivElement>((el) => el.querySelector("input"));
  return (
    <div ref={stay} role="group" aria-label={label} data-slot="moon-size" data-odd={odd ? "" : undefined} data-disabled={disabled ? "" : undefined} className={cn("moon-size", className)}>
      <div className="moon-size-panel">
        <div className="moon-size-top">
          <span className="moon-size-figure" data-typing={text !== null && text.length > 9 ? "" : undefined} data-lost={lost ? "" : undefined}>
            <input
              ref={input}
              type="text"
              dir="auto"
              disabled={disabled}
              aria-label={`${label}, in any unit`}
              aria-describedby={note}
              aria-invalid={lost || undefined}
              autoComplete="off"
              spellCheck={false}
              value={text ?? printSize(metres, unit)}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => (setText(e.target.value), setLost(false))}
              onBlur={() => keep()}
              onKeyDown={(e) => {
                if (e.key === "Enter" && text !== null) {
                  e.preventDefault();
                  keep(true);
                  requestAnimationFrame(() => document.activeElement === input.current && input.current?.select());
                }
                if (e.key === "Escape" && text !== null) (e.stopPropagation(), setText(null), setLost(false));
              }}
            />
          </span>
          <p className="moon-size-same">
            <span>{label}</span>
            <bdi>{lost ? "Try 84 cm or 5 ft 11" : printSize(shown, other)}</bdi>
          </p>
        </div>
        <Scene metres={shown} label={label} unit={unit} disabled={disabled} onPull={(m) => (setText(null), setLost(false), give(m))} says={says} />
      </div>
      <div className="moon-size-foot">
        <p id={note} aria-live="polite">
          {meant ? (
            <button
              type="button"
              onClick={() => {
                setText(null);
                turnTo(meant);
                give(figure * METRES[meant]);
              }}
            >
              Did you mean {printSize(figure * METRES[meant], meant)}? <CornerDownLeft aria-hidden />
            </button>
          ) : odd ? (
            `${says}. Is that right?`
          ) : (
            says
          )}
        </p>
        <span role="radiogroup" aria-label="Unit" className="moon-size-units">
          {units.map((u) => (
            <label key={u}>
              <input type="radio" className="sr-only" name={`${note}-unit`} disabled={disabled} checked={u === unit} onChange={() => (keep(), turnTo(u))} />
              {u}
            </label>
          ))}
        </span>
      </div>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  );
}

/* ---- the picture */

type Spot = { x: number; o: number };

function Scene({ metres, label, unit, disabled, onPull, says }: { metres: number; label: string; unit: SizeUnit; disabled?: boolean; onPull: (m: number) => void; says: string }) {
  const things = useRef<(SVGGElement | null)[]>([]);
  const names = useRef<(HTMLSpanElement | null)[]>([]);
  const thing = useRef<SVGGElement>(null);
  const puck = useRef<HTMLDivElement>(null);
  /** px for a metre, as a power, so that drawing in and out goes evenly. */
  const zoom = useRef(Math.log(STANDS / metres));
  const tall = useRef(Math.log(metres));
  const spots = useRef<Spot[]>([]);
  const frame = useRef(0);
  const scene = useRef<HTMLDivElement>(null);
  /** How much smaller the picture is than it was drawn. */
  const squeeze = useRef(1);
  const held = useRef<{ y: number; from: number } | null>(null);
  const [pulling, setPulling] = useState(false);

  /** Where each known thing goes at a scale: the smaller to the left of ours, the larger to the right. */
  const lay = (size: number, scale: number): Spot[] => {
    const at: Spot[] = KNOWN.map(() => ({ x: AT, o: 0 }));
    let left = AT - 16;
    let right = AT + WIDE + 22;
    const room = (i: number) => {
      const k = KNOWN[i];
      const h = k.tall * scale;
      // its name needs room too, and the words don't shrink with the picture
      return { h, w: Math.max((h * k.wide) / 100, k.a.length * 5.7 * squeeze.current) };
    };
    for (let i = KNOWN.length - 1; i >= 0; i--) {
      if (KNOWN[i].tall > size) continue;
      const { h, w } = room(i);
      left -= w;
      at[i] = { x: left + w / 2, o: left < -w * 0.35 ? 0 : clamp((h - 6) / 7, 0, 1) };
      left -= 14;
    }
    for (let i = 0; i < KNOWN.length; i++) {
      if (KNOWN[i].tall <= size) continue;
      const { h, w } = room(i);
      at[i] = { x: right + w / 2, o: right > W - 24 ? 0 : clamp((460 - h) / 160, 0, 1) };
      right += w + 14;
    }
    return at;
  };
  const draw = () => {
    const scale = Math.exp(zoom.current);
    spots.current.forEach((s, i) => {
      const k = KNOWN[i];
      const px = k.tall * scale;
      const el = things.current[i];
      const tag = names.current[i];
      const on = s.o > 0.02;
      if (el) {
        el.style.display = on ? "" : "none";
        if (on) el.setAttribute("transform", `translate(${(s.x - (px * k.wide) / 200).toFixed(2)} ${(GROUND - px).toFixed(2)}) scale(${(px / 100).toFixed(5)})`);
        el.style.opacity = s.o.toFixed(2);
      }
      if (tag) {
        const half = k.a.length * 2.9 * squeeze.current;
        tag.style.opacity = s.o > 0.6 && s.x > half + 3 && s.x < W - half - 3 ? "1" : "0";
        tag.style.left = `${(s.x / W) * 100}%`;
      }
    });
    const high = Math.exp(tall.current) * scale;
    thing.current?.setAttribute("transform", `translate(0 ${(GROUND - high).toFixed(2)})`);
    thing.current?.querySelector("rect")?.setAttribute("height", Math.max(0, high).toFixed(2));
    thing.current?.querySelector("path")?.setAttribute("d", `M-9 0.75H-3M-6 0.75V${Math.max(0.75, high - 0.75).toFixed(2)}M-9 ${Math.max(0.75, high - 0.75).toFixed(2)}H-3`);
    if (puck.current) puck.current.style.top = `${(clamp(GROUND - high, 8, GROUND - 4) / H) * 100}%`;
  };

  const settle = (first?: boolean) => {
    cancelAnimationFrame(frame.current);
    const size = metres;
    const end = { zoom: Math.log(STANDS / size), tall: Math.log(size) };
    if (first || calm()) {
      zoom.current = end.zoom;
      tall.current = end.tall;
      spots.current = lay(size, Math.exp(end.zoom));
      return draw();
    }
    let was = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(120, now - was);
      was = now;
      const near = (ms: number) => 1 - Math.exp(-dt / ms);
      // the thing answers first; the world follows
      tall.current += (end.tall - tall.current) * near(55);
      zoom.current += (end.zoom - zoom.current) * near(190);
      const to = lay(size, Math.exp(zoom.current));
      let moving = Math.abs(end.zoom - zoom.current) + Math.abs(end.tall - tall.current) > 0.002;
      spots.current = spots.current.map((s, i) => {
        // what can't be seen goes straight to its place
        if (s.o < 0.02) return { x: to[i].x, o: s.o + (to[i].o - s.o) * near(120) };
        const next = { x: s.x + (to[i].x - s.x) * near(80), o: s.o + (to[i].o - s.o) * near(120) };
        if (Math.abs(to[i].x - next.x) > 0.3 || Math.abs(to[i].o - next.o) > 0.02) moving = true;
        return next;
      });
      if (!moving) {
        zoom.current = end.zoom;
        tall.current = end.tall;
        spots.current = lay(size, Math.exp(end.zoom));
      }
      draw();
      if (moving) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  const begun = useRef(false);
  useLayoutEffect(() => {
    settle(!begun.current);
    begun.current = true;
    return () => cancelAnimationFrame(frame.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metres]);
  const again = useRef(settle);
  again.current = settle;
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => {
      const now = W / (e.contentRect.width || W);
      if (Math.abs(now - squeeze.current) < 0.01) return;
      squeeze.current = now;
      again.current(true);
    });
    if (scene.current) watch.observe(scene.current);
    return () => watch.disconnect();
  }, []);

  /** A round figure in the unit shown. */
  const round = (m: number) => {
    const v = m / METRES[unit];
    const step = 10 ** (Math.floor(Math.log10(v)) - 1);
    return Math.max(METRES[unit] * step, Math.round(v / step) * step * METRES[unit]);
  };

  return (
    <div ref={scene} className="moon-size-scene" dir="ltr" data-pulling={pulling ? "" : undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
        <path className="moon-size-ground" d={`M0 ${GROUND + 0.5}H${W}`} />
        {KNOWN.map((k, i) => (
          <g key={k.id} ref={(el) => void (things.current[i] = el)} className="moon-size-known" style={{ display: "none" }}>
            <path d={k.fill} fillRule="evenodd" />
            {k.line && <path d={k.line} vectorEffect="non-scaling-stroke" />}
          </g>
        ))}
        <g ref={thing}>
          <g transform={`translate(${AT} 0)`} className="moon-size-thing">
            <rect width={WIDE} rx="2.5" />
            <path vectorEffect="non-scaling-stroke" />
          </g>
        </g>
      </svg>
      {KNOWN.map((k, i) => (
        <span key={k.id} aria-hidden ref={(el) => void (names.current[i] = el)} className="moon-size-name">
          {k.a}
        </span>
      ))}
      <span aria-hidden className="moon-size-name" data-own="" style={{ left: `${((AT + WIDE / 2) / W) * 100}%` }}>
        {label}
      </span>
      <div
        ref={puck}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-label={`${label}, pull it taller or shorter`}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={3000}
        aria-valuenow={Number(metres.toPrecision(3))}
        aria-valuetext={`${printSize(metres, unit)}. ${says}`}
        className="moon-size-puck"
        style={{ left: `${((AT + WIDE / 2) / W) * 100}%` }}
        onPointerDown={(e) => {
          if (e.button !== 0 || disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          held.current = { y: e.clientY, from: metres };
          setPulling(true);
        }}
        onPointerMove={(e) => {
          const h = held.current;
          if (!h) return;
          // each 60 px doubles it, or halves it: the same pull from a mug to a chair as from a house to a tower
          onPull(clamp(round(h.from * 2 ** ((h.y - e.clientY) / 60)), 0.0005, 5000));
        }}
        onPointerUp={() => ((held.current = null), setPulling(false))}
        onPointerCancel={() => ((held.current = null), setPulling(false))}
        onKeyDown={(e) => {
          const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
          if (!by || disabled) return;
          e.preventDefault();
          const v = metres / METRES[unit];
          const step = 10 ** (Math.floor(Math.log10(v) + 1e-9) - 1);
          onPull(clamp((Math.round(v / step) + by * (e.shiftKey ? 10 : 1)) * step * METRES[unit], 0.0005, 5000));
        }}
      />
    </div>
  );
}

export { besideWhat, printSize, readSize, type SizeUnit };
