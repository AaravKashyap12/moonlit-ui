"use client";

import { Grid3x3, Rows3 } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HandClock } from "./hand-clock";
import "./moonlit.css";
import "./wheel-picker.css";

/*
 * Wheel picker that opens flat.
 *
 * A drum is a pleasure to flick and a poor way to get to 47: you see five values and travel blind through the
 * rest. So press the value in the middle and the drum unrolls. The same numbers slide off it into a page, every
 * one in sight and one press away, and then it rolls up again with your choice in the middle.
 *
 * It is one set of numbers all along: each has a place on the drum and a place on the page, and is drawn
 * somewhere between the two.
 */

export type WheelOption = string | { value: string; label?: string; disabled?: boolean };
export type WheelColumn = {
  id: string;
  /** Read out, and shown when it is open flat: "Minute". */
  label: string;
  options: WheelOption[];
  /** Beside the value: "min". */
  unit?: string;
  /** The last is followed by the first. */
  loop?: boolean;
  /** How many go across when it is flat. Worked out if left out. */
  across?: number;
};
export type WheelPickerProps = {
  columns: WheelColumn[];
  /** By column: { hour: "07", minute: "30" }. */
  value?: Record<string, string>;
  defaultValue?: Record<string, string>;
  /** As it turns. */
  onValueChange?: (value: Record<string, string>) => void;
  /** When it has come to rest. */
  onValueCommit?: (value: Record<string, string>) => void;
  /** The column whose values are all in view, or null while they are rolled up. */
  open?: string | null;
  /** Begins with this column open flat. */
  defaultOpen?: string;
  onOpenChange?: (column: string | null) => void;
  /** On the tray: what the choice comes to. */
  note?: React.ReactNode;
  label?: string;
  className?: string;
};

type Option = { value: string; label: string; disabled: boolean };
const ROW = 37;
const TURN = (24 * Math.PI) / 180;
const R = ROW / TURN;
const HEIGHT = 200;
const SMALL = 0.68;

const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const read = (o: WheelOption): Option => (typeof o === "string" ? { value: o, label: o, disabled: false } : { value: o.value, label: o.label ?? o.value, disabled: !!o.disabled });

/** How the page is ruled: how many across, and how many places are left empty first, so that years fall in decades. */
function ruled(options: Option[], across?: number) {
  const n = options.length;
  const cols = across ?? (n <= 6 ? 3 : n <= 12 ? 4 : n <= 24 ? 6 : n <= 31 ? 7 : 10);
  const first = Number(options[0]?.label);
  const lead = cols === 10 && Number.isInteger(first) ? mod(first, 10) : 0;
  const rows = Math.ceil((n + lead) / cols);
  // a page of years is set as one is printed: 1990 91 92 93
  const years = cols === 10 && options.every((o) => /^\d{4}$/.test(o.label));
  return { cols, lead, rows, years, wide: years ? 0.7 : 0, height: Math.max(HEIGHT, rows * 28 + 10) };
}

export function WheelPicker({ columns, value: valueProp, defaultValue, onValueChange, onValueCommit, open: openProp, defaultOpen, onOpenChange, note, label = "Choose", className }: WheelPickerProps) {
  const lists = useMemo(() => columns.map((c) => c.options.map(read)), [columns]);
  const [own, setOwn] = useState<Record<string, string>>(() => ({ ...Object.fromEntries(columns.map((c, i) => [c.id, (lists[i].find((o) => !o.disabled) ?? lists[i][0]).value])), ...defaultValue }));
  const value = valueProp ?? own;
  const now = useRef(value);
  useLayoutEffect(() => void (now.current = value));
  const [ownFlat, setOwnFlat] = useState<string | null>(defaultOpen ?? null);
  const flat = openProp === undefined ? ownFlat : openProp;
  /** The one last touched is the one the button opens. */
  const [last, setLast] = useState(defaultOpen ?? columns.at(-1)?.id ?? "");
  const setFlat = (id: string | null) => {
    if (id) setLast(id);
    if (openProp === undefined) setOwnFlat(id);
    onOpenChange?.(id);
  };
  const open = columns.findIndex((c) => c.id === flat);
  const [under, setUnder] = useState("");
  const height = open < 0 ? HEIGHT : ruled(lists[open], columns[open].across).height;

  return (
    <div className={cn("moon-wheel", className)} data-slot="moon-wheel" role="group" aria-label={label}>
      <div className="moon-wheel-panel" data-flat={open < 0 ? undefined : ""} style={{ height, "--n": columns.length } as React.CSSProperties}>
        <span className="moon-wheel-band" aria-hidden />
        {columns.map((c, i) => (
          <Drum
            key={c.id}
            column={c}
            options={lists[i]}
            place={i}
            of={columns.length}
            value={value[c.id]}
            flat={flat === c.id}
            away={flat !== null && flat !== c.id}
            onFlat={(on) => setFlat(on ? c.id : null)}
            onUnder={setUnder}
            onTurn={(v) => {
              if (last !== c.id) setLast(c.id);
              const next = { ...now.current, [c.id]: v };
              now.current = next;
              if (valueProp === undefined) setOwn(next);
              onValueChange?.(next);
            }}
            onRest={() => onValueCommit?.(now.current)}
          />
        ))}
      </div>
      <div className="moon-wheel-foot">
        <span className="moon-wheel-note">{open < 0 ? note : columns[open].label}</span>
        {under && <span className="moon-wheel-hint">{under}</span>}
        <button
          type="button"
          className="moon-wheel-all moon-target"
          // the drum would roll up as it lost the keyboard, and this would open it again
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => setFlat(open < 0 ? last : null)}
        >
          {open < 0 ? <Grid3x3 aria-hidden /> : <Rows3 aria-hidden />}
          {open < 0 ? "Show all" : "Roll up"}
        </button>
      </div>
    </div>
  );
}

type DrumProps = { column: WheelColumn; options: Option[]; place: number; of: number; value: string; flat: boolean; away: boolean; onFlat: (on: boolean) => void; onUnder: (label: string) => void; onTurn: (v: string) => void; onRest: () => void };

function Drum({ column, options, place, of, value, flat, away, onFlat, onUnder, onTurn, onRest }: DrumProps) {
  const id = useId();
  const n = options.length;
  const loop = !!column.loop && n > 6;
  const page = useMemo(() => ruled(options, column.across), [options, column.across]);
  const chosen = Math.max(0, options.findIndex((o) => o.value === value));
  const box = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const items = useRef<(HTMLSpanElement | null)[]>([]);
  const [hot, light] = useState<number | null>(null);
  const setHot = (i: number | null) => (light(i), onUnder(i === null ? "" : options[i].label));
  /** Being worked by keyboard, so the ring is shown. */
  const [keys, setKeys] = useState(false);
  const pressed = useRef(false);
  /** Where the drum is, in rows; how flat it is, 0 to 1; and what it is on its way to. */
  const m = useRef({ pos: chosen, to: chosen, tau: 110, t: 0, frame: 0, last: 0, shown: chosen, turning: false, held: false });
  const typed = useRef({ text: "", at: 0 });
  const undo = useRef(value);
  const said = useRef(value);
  /** What it has reported and not yet been given back: on a slow machine they come back late. */
  const sent = useRef<string[]>([]);
  const rows = useRef<{ y: number; pos: number; at: number; clock: HandClock; trail: [number, number][]; moved: boolean; touch: boolean } | null>(null);

  const nearest = useCallback(
    (at: number) => {
      const r = Math.round(at);
      for (let d = 0; d < n; d++) for (const i of d ? [r + d, r - d] : [r]) if ((loop || (i >= 0 && i < n)) && !options[mod(i, n)].disabled) return i;
      return clamp(r, 0, n - 1);
    },
    [n, loop, options],
  );

  const draw = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const s = m.current;
    const rtl = getComputedStyle(el).direction === "rtl";
    const W = el.clientWidth;
    const cw = (W - 10) / (page.cols + page.wide);
    const ch = (page.height - 10) / page.rows;
    const middle = ((rtl ? of - 1 - place : place) + 0.5) * (W / of);
    const cell = (i: number) => {
      const at = i + page.lead;
      const c = at % page.cols;
      const along = (c ? c + page.wide : page.wide / 2) + 0.5;
      return [5 + (rtl ? page.cols + page.wide - along : along) * cw, 5 + (Math.floor(at / page.cols) + 0.5) * ch];
    };
    for (let i = 0; i < n; i++) {
      const it = items.current[i];
      if (!it) continue;
      let d = i - s.pos;
      if (loop) d = mod(d + n / 2, n) - n / 2;
      const a = d * TURN;
      if (s.t < 0.002 && Math.abs(a) > 1.5) {
        if (it.style.visibility !== "hidden") it.style.visibility = "hidden";
        continue;
      }
      // the ones by the middle leave first, and the rest follow off the top and the bottom of the drum
      const far = Math.min(1, Math.abs(d) / Math.min(n, 30));
      const k0 = clamp(s.t * 1.45 - far * 0.45, 0, 1);
      const k = k0 * k0 * (3 - 2 * k0);
      // out of sight, it goes round by the side it will be needed on
      const b = Math.abs(a) > 1.5 ? Math.sign(i - mod(s.pos, n)) * 1.5 : a;
      const [cx, cy] = cell(i);
      const x = mix(middle, cx, k);
      const y = mix(HEIGHT / 2 + R * Math.sin(b), cy, k);
      const size = mix(1 - (1 - Math.cos(b)) * 0.1, SMALL, k);
      it.style.visibility = "visible";
      it.toggleAttribute("data-lit", s.t > 0.3 && i === mod(Math.round(s.to), n));
      it.style.opacity = String(mix(Math.abs(a) > 1.5 ? 0 : Math.cos(b) ** 1.15, options[i].disabled ? 0.32 : 1, k).toFixed(3));
      it.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) scale(${size.toFixed(3)}, ${(size * mix(Math.cos(b), 1, k)).toFixed(3)})`;
    }
    // the band closes in on the one that is chosen
    if (mark.current) {
      const [cx, cy] = cell(mod(Math.round(s.to), n));
      const k0 = clamp(s.t * 1.45, 0, 1);
      const k = k0 * k0 * (3 - 2 * k0); // in step with its number
      const w = mix(W / of - 12, cw * (page.wide && cx < 5 + cw * 1.7 && !rtl ? 1 + page.wide : 1) - 2, k);
      const h = mix(ROW, Math.min(ch - 2, 40), k);
      Object.assign(mark.current.style, { opacity: String(clamp(s.t * 6 - 0.1, 0, 1)), width: `${w}px`, height: `${h}px`, transform: `translate(${mix(middle, cx, k) - w / 2}px, ${mix(HEIGHT / 2, cy, k) - h / 2}px)` });
    }
  }, [n, loop, of, options, page, place]);

  const live = useRef({ flat, draw, onTurn, onRest, options, value });
  useLayoutEffect(() => void (live.current = { flat, draw, onTurn, onRest, options, value }));

  const step = useCallback(
    (at: number) => {
      const s = m.current;
      const L = live.current;
      const dt = Math.min(120, at - (s.last || at - 16));
      s.last = at;
      const goal = L.flat ? 1 : 0;
      s.t += (goal - s.t) * (1 - Math.exp(-dt / 125));
      if (Math.abs(goal - s.t) < 0.002) s.t = goal;
      if (!s.held) {
        s.pos += (s.to - s.pos) * (1 - Math.exp(-dt / s.tau));
        if (Math.abs(s.to - s.pos) < 0.004) s.pos = s.to;
      }
      const i = mod(Math.round(clamp(s.pos, loop ? -Infinity : 0, loop ? Infinity : n - 1)), n);
      if (s.turning && i !== s.shown) {
        s.shown = i;
        if (!L.options[i].disabled) {
          said.current = L.options[i].value;
          sent.current.push(said.current);
          L.onTurn(said.current);
        }
      }
      L.draw();
      if (s.held || s.pos !== s.to || s.t !== goal) return void (s.frame = requestAnimationFrame(step));
      s.frame = 0;
      s.last = 0;
      if (s.turning) {
        s.turning = false;
        s.pos = s.to = mod(s.to, n);
        L.onRest();
        // its owner may have said no
        setTimeout(() => {
          const was = live.current.options.findIndex((o) => o.value === live.current.value);
          if (live.current.value === said.current || s.turning || s.held || was < 0) return;
          said.current = live.current.value;
          sent.current = [];
          Object.assign(s, { to: was, tau: 170, shown: was });
          s.frame ||= requestAnimationFrame(step);
        }, 120);
      }
    },
    [loop, n],
  );
  const go = useCallback(() => {
    if (!m.current.frame) m.current.frame = requestAnimationFrame(step);
  }, [step]);
  const turnTo = useCallback(
    (to: number, tau = 110) => {
      Object.assign(m.current, { to, tau, turning: true });
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) m.current.pos = to;
      go();
    },
    [go],
  );

  // told from outside, it turns there by the shorter way round
  useEffect(() => {
    const s = m.current;
    if (value === said.current) return void (sent.current = []);
    if (sent.current.includes(value)) return;
    said.current = value;
    if (s.held) return;
    s.shown = chosen;
    s.turning = false;
    s.to = loop ? s.pos + mod(chosen - s.pos + n / 2, n) - n / 2 : chosen;
    s.tau = 170;
    if (s.t > 0.5 || matchMedia("(prefers-reduced-motion: reduce)").matches) s.pos = s.to;
    go();
  }, [value, chosen, loop, n, go]);
  /** What was asked for, while it can't be had. It comes back as soon as it can: 31 March, past June, is 31 August. */
  const wished = useRef<string | null>(null);
  // the choice is no longer there to be made: 31 when the month becomes June
  useEffect(() => {
    if (m.current.held) return;
    if (!options[chosen]?.disabled) {
      const again = wished.current === null ? -1 : options.findIndex((o) => o.value === wished.current && !o.disabled);
      if (again < 0) return;
      wished.current = null;
      if (again !== chosen) turnTo(again, 170);
      return;
    }
    wished.current ??= options[chosen].value;
    // back, never forward: the 31st of June is the 30th, not the 1st
    let to = chosen;
    while (to > 0 && options[to].disabled) to--;
    turnTo(options[to].disabled ? nearest(chosen) : to, 170);
  }, [options, chosen, nearest, turnTo]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) m.current.t = flat ? 1 : 0;
    go();
  }, [flat, go]);
  useLayoutEffect(() => {
    draw();
    const seen = new ResizeObserver(draw);
    if (box.current) seen.observe(box.current);
    return () => seen.disconnect();
  }, [draw]);
  useEffect(() => {
    const s = m.current;
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, []);

  // a mouse wheel turns it, unless the page was already being scrolled when it came by
  const hit = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let passing = 0;
    let rest = 0;
    const on = (e: WheelEvent) => {
      const s = m.current;
      if (!hit.current?.contains(e.target as Node) || e.timeStamp - passing < 220 || live.current.flat || e.ctrlKey) return void (passing = e.timeStamp);
      const next = s.to + (e.deltaY * (e.deltaMode ? 20 : 1)) / 62;
      if (!loop && (next < -0.4 || next > n - 0.6)) return;
      e.preventDefault();
      wished.current = null;
      turnTo(next, 60);
      clearTimeout(rest);
      rest = window.setTimeout(() => turnTo(nearest(m.current.to)), 110);
    };
    window.addEventListener("wheel", on, { passive: false });
    return () => {
      window.removeEventListener("wheel", on);
      clearTimeout(rest);
    };
  }, [loop, n, nearest, turnTo]);

  const pick = (i: number) => {
    const s = m.current;
    wished.current = null;
    s.pos = s.to = s.shown = i;
    if (options[i].value !== said.current) {
      said.current = options[i].value;
      sent.current.push(said.current);
      onTurn(said.current);
    }
    go();
  };
  const show = (on: boolean) => {
    if (on) undo.current = options[mod(Math.round(m.current.to), n)].value;
    setHot(null);
    onFlat(on);
  };
  const cellAt = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const k = r.width / box.current!.clientWidth;
    const all = page.cols + page.wide;
    const x = ((e.clientX - r.left) / k - 5) / ((box.current!.clientWidth - 10) / all);
    const along = getComputedStyle(box.current!).direction === "rtl" ? all - x : x;
    const c = along < 0 ? -1 : Math.max(0, Math.floor(along - page.wide));
    const y = Math.floor(((e.clientY - r.top) / k - 5) / ((page.height - 10) / page.rows));
    const i = y * page.cols + c - page.lead;
    return c >= 0 && c < page.cols && i >= 0 && i < n && !options[i].disabled ? i : null;
  };
  const release = (e: React.PointerEvent) => {
    const g = rows.current;
    const s = m.current;
    if (!g) return;
    rows.current = null;
    s.held = false;
    g.clock.since(e);
    const ago = ([, t]: [number, number]) => g.clock.at - t;
    // a page that is behind may have heard of nothing in the last 90 ms, or only as it was let go: then the one before counts
    const late = g.clock.late ? (g.trail.find((p) => ago(p) > 8 && ago(p) < 90) ?? [...g.trail].reverse().find((p) => ago(p) > 8 && ago(p) < 300)) : undefined;
    const old = late ?? g.trail.find((p) => ago(p) < 90);
    const v = old && ago(old) > 8 ? (s.pos - old[0]) / ago(old) : 0;
    const fast = Math.abs(v) > 0.0035;
    const reach = s.pos + (fast ? v * 325 : 0);
    turnTo(nearest(loop ? reach : clamp(reach, 0, n - 1)), fast ? 325 : 110);
  };

  return (
    <div
      ref={box}
      className="moon-wheel-drum"
      data-flat={flat ? "" : undefined}
      data-away={away ? "" : undefined}
      role="listbox"
      tabIndex={away ? -1 : 0}
      aria-label={column.label}
      aria-activedescendant={`${id}-${chosen}`}
      aria-hidden={away || undefined}
      style={{ "--at": place, "--w": Math.max(...options.map((o) => o.label.length)) } as React.CSSProperties}
      data-keys={keys ? "" : undefined}
      onFocus={() => setKeys(!pressed.current)}
      onBlur={() => {
        setKeys(false);
        if (flat) show(false);
      }}
      onKeyDown={(e) => {
        setKeys(true);
        const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
        const by = flat ? { ArrowUp: -page.cols, ArrowDown: page.cols, ArrowLeft: -rtl, ArrowRight: rtl }[e.key] : { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[e.key];
        const s = m.current;
        const set = (i: number) => {
          e.preventDefault();
          if (options[mod(i, n)].disabled) return;
          wished.current = null;
          if (flat) pick(mod(i, n));
          else turnTo(i);
        };
        if (e.key === "Enter" || e.key === " ") return e.preventDefault(), show(!flat);
        if (e.key === "Escape" && flat) {
          e.stopPropagation();
          pick(options.findIndex((o) => o.value === undo.current));
          return show(false);
        }
        if (by) {
          const to = Math.round(s.to) + by;
          if (loop && !flat) return set(nearest(to));
          return set(flat ? (to < 0 || to >= n ? Math.round(s.to) : to) : nearest(clamp(to, 0, n - 1)));
        }
        if (e.key === "Home") return set(nearest(0));
        if (e.key === "End") return set(nearest(n - 1));
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
          const k = typed.current;
          const find = (q: string) => {
            const same = /^\d+$/.test(q) ? options.findIndex((o) => Number(o.label) === Number(q)) : -1;
            return same >= 0 ? same : options.findIndex((o) => o.label.toLowerCase().startsWith(q.toLowerCase()));
          };
          k.text = e.timeStamp - k.at < 1100 ? k.text + e.key : e.key;
          k.at = e.timeStamp;
          let i = find(k.text);
          if (i < 0) i = find((k.text = e.key));
          if (i < 0) return;
          set(loop && !flat ? Math.round(s.pos) + mod(i - Math.round(s.pos) + n / 2, n) - n / 2 : i);
        }
      }}
    >
      <span ref={mark} className="moon-wheel-mark" aria-hidden />
      {options.map((o, i) => (
        <span key={o.value} ref={(el) => void (items.current[i] = el)} id={`${id}-${i}`} role="option" aria-selected={i === chosen} aria-disabled={o.disabled || undefined} data-hot={hot === i ? "" : undefined} data-short={page.years && (i + page.lead) % 10 ? "" : undefined} className="moon-wheel-item">
          {page.years && (i + page.lead) % 10 ? (
            <>
              <i data-first={i ? undefined : ""}>{o.label.slice(0, 2)}</i>
              <b>{o.label.slice(2)}</b>
            </>
          ) : (
            o.label
          )}
        </span>
      ))}
      {column.unit && (
        <span className="moon-wheel-unit" aria-hidden>
          {column.unit}
        </span>
      )}
      <span
        ref={hit}
        className="moon-wheel-hit"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          setKeys(false);
          pressed.current = true;
          box.current?.focus({ preventScroll: true });
          pressed.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
          if (flat) return setHot(cellAt(e));
          const s = m.current;
          rows.current = { y: e.clientY, pos: s.pos, at: e.timeStamp, clock: new HandClock(e), trail: [[s.pos, 0]], moved: Math.abs(s.to - s.pos) > 0.3, touch: e.pointerType === "touch" };
          Object.assign(s, { held: true, to: s.pos, turning: true });
          wished.current = null;
          go();
        }}
        onPointerMove={(e) => {
          if (flat) return setHot(cellAt(e));
          const g = rows.current;
          if (!g) return;
          const s = m.current;
          const k = box.current!.getBoundingClientRect().width / box.current!.clientWidth;
          const dy = (e.clientY - g.y) / k;
          if (Math.abs(dy) > 4) g.moved = true;
          if (!g.moved) return;
          let to = g.pos - dy / ROW;
          // past either end it gives, and comes back
          if (!loop) to = to < 0 ? to * 0.35 : to > n - 1 ? n - 1 + (to - n + 1) * 0.35 : to;
          s.pos = s.to = to;
          g.clock.since(e);
          const { at, late } = g.clock;
          g.trail = [...g.trail.filter(([, t]) => at - t < (late ? 300 : 90)), [to, at]];
        }}
        onPointerUp={(e) => {
          if (flat) {
            const i = cellAt(e);
            if (i === null) return;
            pick(i);
            return show(false);
          }
          const g = rows.current;
          if (g && !g.moved) {
            const r = e.currentTarget.getBoundingClientRect();
            const off = Math.round(Math.asin(clamp((((e.clientY - r.top) / r.height) * HEIGHT - HEIGHT / 2) / R, -1, 1)) / TURN);
            rows.current = null;
            m.current.held = false;
            // a neighbour is turned to; the middle opens the page
            const to = nearest(m.current.pos + off);
            turnTo(loop ? to : clamp(to, 0, n - 1), 110);
            if (!off) show(true);
            return;
          }
          release(e);
        }}
        onPointerCancel={release}
        onPointerLeave={() => setHot(null)}
      />
    </div>
  );
}
