"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { ChevronDown, Moon, Sun } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { fromMinutes, lasting, printTime, sayTime, timeInWords, toMinutes, wrap, type TimeEvent } from "./time-words";
import "./moonlit.css";
import "./time-picker.css";

/*
 * Time picker: your day is a tape, pulled under a line.
 *
 * The tape carries what a number can't: daylight and dark, and whatever is already in the day. So "9:30" is
 * seen to be after Standup with the morning clear, and 21:30 is plainly at night. Pull it, throw it, or press
 * a place on it; it comes to rest on a step.
 *
 * The figures are a field. Type the time any way it is said, "930", "half nine", "quarter to three", "after
 * lunch", and the tape runs there while you type. Enter keeps it and Escape puts it back.
 *
 * Only the tape's place changes as it moves. Nothing runs while it is still.
 */

const HOUR = 74;
/** Hours drawn past each end of the day, so that midnight has something on both sides. */
const SPARE = 4;
const DAY = 1440;
const px = (minutes: number) => (minutes / 60 + SPARE) * HOUR;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (k: number) => k * k * (3 - 2 * k);

/** 0 at night, 1 in the day, and in between for most of an hour either side of sunrise and sunset. */
function lightAt(minutes: number, [up, down]: [number, number]) {
  const t = wrap(minutes);
  return smooth(clamp((t - up + 40) / 80, 0, 1)) * (1 - smooth(clamp((t - down + 40) / 80, 0, 1)));
}
const SKY: [number, number, number, number][] = [
  [0, 0.25, 0.065, 268],
  [0.3, 0.43, 0.095, 264],
  [0.55, 0.68, 0.085, 258],
  [0.78, 0.88, 0.048, 48],
  [1, 0.93, 0.04, 245],
];
function sky(light: number) {
  const i = Math.max(1, SKY.findIndex(([at]) => at >= light));
  const [a, b] = [SKY[i - 1], SKY[i]];
  const k = (light - a[0]) / (b[0] - a[0]);
  // by way of grey between blue and rose, never round by green
  const xy = ([, , c, h]: (typeof SKY)[number]) => [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const [p, q] = [xy(a), xy(b)];
  return `oklab(${(a[1] + (b[1] - a[1]) * k).toFixed(3)} ${(p[0] + (q[0] - p[0]) * k).toFixed(4)} ${(p[1] + (q[1] - p[1]) * k).toFixed(4)})`;
}

export type TimePickerProps = {
  /** "HH:mm", on a 24-hour clock. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Minutes between the places it can rest. Typing can give any minute. */
  step?: number;
  /** The first and last time allowed, "HH:mm". */
  min?: string;
  max?: string;
  /** What is already in the day. Shown on the tape, and understood in words: "after lunch". */
  events?: TimeEvent[];
  /** Prints 9:30 pm instead of 21:30. */
  hour12?: boolean;
  /** Sunrise and sunset, "HH:mm". */
  sun?: [string, string];
  /** The time it is, for "in 20 minutes" and the mark on the tape. The person's own clock unless you give one; null for none. */
  now?: string | null;
  className?: string;
  "aria-label"?: string;
};

const SUN: [string, string] = ["06:45", "19:15"];

export function TimePicker({ value, defaultValue = "09:30", onValueChange, step = 5, min = "00:00", max = "23:59", events, hour12 = false, sun = SUN, now: nowProp, className, "aria-label": label = "Time" }: TimePickerProps) {
  const lo = toMinutes(min);
  const hi = toMinutes(max);
  const last = Math.floor((hi - lo) / step) * step + lo;
  const rest = (m: number) => clamp(Math.round(m / step) * step, Math.ceil(lo / step) * step, Math.max(lo, Math.floor(last / step) * step));

  const [own, setOwn] = useState(() => toMinutes(value ?? defaultValue));
  const chosen = value === undefined ? own : toMinutes(value);
  /** What the figures say: the choice, or what is passing under the line. */
  const [passing, setPassing] = useState<number | null>(null);
  const shown = passing ?? chosen;

  const tape = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const at = useRef(chosen);
  const frame = useRef(0);
  const held = useRef<{ x: number; from: number; far: number; trail: [number, number][] } | null>(null);
  const [pulling, setPulling] = useState(false);

  const suns = useMemo<[number, number]>(() => [toMinutes(sun[0]), toMinutes(sun[1])], [sun[0], sun[1]]);
  const line = useRef<HTMLElement>(null);
  const put = (m: number) => {
    at.current = m;
    // the head turns from sun to moon as sunset itself goes by
    line.current?.toggleAttribute("data-night", lightAt(m, suns) < 0.5);
    if (tape.current) tape.current.style.transform = `translate3d(${-px(m)}px,0,0)`;
  };
  useLayoutEffect(() => put(at.current), []);

  const choose = (m: number) => {
    setPassing(null);
    if (m === chosen) return;
    if (value === undefined) setOwn(m);
    onValueChange?.(fromMinutes(m));
  };
  /** Runs the tape to a time: quick to leave, slow to arrive. `say` prints what goes under the line on the way. */
  const run = (to: number, { speed = 0, say, then }: { speed?: number; say?: boolean; then?: () => void } = {}) => {
    cancelAnimationFrame(frame.current);
    const from = at.current;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(to - from) < 0.02) {
      put(to);
      return then?.();
    }
    // a damped spring, solved exactly, so that a throw carries on at the speed it had
    const w = Math.abs(to - from) > 200 ? 6.2 : 8.4;
    const x0 = from - to;
    const v0 = speed;
    const t0 = performance.now();
    const tick = (t: number) => {
      const s = Math.max(0, t - t0) / 1000;
      const x = (x0 + (v0 + w * x0) * s) * Math.exp(-w * s);
      if (Math.abs(x) < 0.06 && s > 0.1) {
        put(to);
        return then?.();
      }
      put(to + x);
      if (say) setPassing(rest(to + x));
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  // chosen from outside, by a key or by typing
  useEffect(() => {
    if (!held.current && passing === null && Math.abs(at.current - chosen) > 0.02) run(chosen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen]);

  const settle = (speed = 0) => {
    // where a throw would come to rest by itself, then the nearest step to that
    const to = rest(at.current + speed * 0.24);
    run(to, { speed, say: true, then: () => choose(to) });
  };
  const perPx = 60 / HOUR;
  const drag = (m: number) => {
    // past either end it gives a little, then no more
    const [a, b] = [rest(lo), rest(hi)];
    const over = m < a ? m - a : m > b ? m - b : 0;
    put(over ? (over < 0 ? a : b) + (Math.sign(over) * 40 * Math.abs(over)) / (Math.abs(over) + 70) : m);
    setPassing(rest(m));
  };

  // a sideways wheel pulls it; up and down is left to the page
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  const resting = useRef(0);
  wheel.current = (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    cancelAnimationFrame(frame.current);
    drag(at.current + e.deltaX * perPx);
    window.clearTimeout(resting.current);
    resting.current = window.setTimeout(() => settle(), 110);
  };
  useEffect(() => {
    const el = box.current;
    const on = (e: WheelEvent) => wheel.current(e);
    el?.addEventListener("wheel", on, { passive: false });
    return () => {
      el?.removeEventListener("wheel", on);
      window.clearTimeout(resting.current);
    };
  }, []);

  const [clock, setClock] = useState<number | null>(nowProp ? toMinutes(nowProp) : null);
  useEffect(() => {
    if (nowProp !== undefined) return setClock(nowProp ? toMinutes(nowProp) : null);
    const read = () => {
      const d = new Date();
      setClock(d.getHours() * 60 + d.getMinutes());
    };
    read();
    const t = window.setInterval(read, 20000);
    return () => window.clearInterval(t);
  }, [nowProp]);

  const [words, part] = timeInWords(shown);
  const about = standing(shown, events);
  const spoken = [words, part].filter(Boolean).join(" ");

  return (
    <div role="group" aria-label={label} data-slot="moon-time" data-pulling={pulling ? "" : undefined} className={cn("moon-time", className)}>
      <div className="moon-time-panel">
        <div className="moon-time-top">
          <Figures
            shown={shown}
            hour12={hour12}
            name={label}
            read={(t) => {
              const m = sayTime(t, { from: chosen, now: clock ?? undefined, events });
              return m === null ? null : clamp(m, lo, hi);
            }}
            onPreview={(m) => (m === null ? run(chosen, { then: () => setPassing(null) }) : (setPassing(m), run(m)))}
            onDone={(m) => {
              choose(m);
              run(m);
            }}
          />
          <p className="moon-time-words">
            <span>{words}</span>
            <span>{part}</span>
          </p>
        </div>
        <div
          ref={box}
          dir="ltr"
          className="moon-time-window"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            cancelAnimationFrame(frame.current);
            e.currentTarget.dataset.hand = "";
            e.currentTarget.setPointerCapture(e.pointerId);
            range.current?.focus({ preventScroll: true });
            held.current = { x: e.clientX, from: at.current, far: 0, trail: [[e.timeStamp, e.clientX]] };
            setPulling(true);
          }}
          onPointerMove={(e) => {
            const h = held.current;
            if (!h) return;
            h.far = Math.max(h.far, Math.abs(e.clientX - h.x));
            if (h.far < 4) return;
            h.trail.push([e.timeStamp, e.clientX]);
            while (h.trail.length > 2 && e.timeStamp - h.trail[0][0] > 90) h.trail.shift();
            drag(h.from - (e.clientX - h.x) * perPx);
          }}
          onPointerUp={(e) => {
            const h = held.current;
            held.current = null;
            setPulling(false);
            if (!h) return;
            if (h.far < 4) {
              // a press on a place: that place comes to the line
              const b = e.currentTarget.getBoundingClientRect();
              const to = rest(at.current + (e.clientX - b.left - b.width / 2) * perPx);
              return run(to, { say: true, then: () => choose(to) });
            }
            const [t, x] = h.trail[0];
            const speed = e.timeStamp - t > 10 ? -((e.clientX - x) / (e.timeStamp - t)) * 1000 * perPx : 0;
            settle(clamp(speed, -2600, 2600));
          }}
          onPointerCancel={() => {
            held.current = null;
            setPulling(false);
            settle();
          }}
        >
          <Tape ref={tape} suns={suns} events={events} lo={lo} hi={hi} hour12={hour12} now={clock} first={chosen} />
          <i ref={line} aria-hidden className="moon-time-line" />
          <input
            ref={range}
            type="range"
            className="moon-time-range"
            aria-label={label}
            aria-valuetext={[printTime(shown, hour12), about?.text ?? spoken].join(", ")}
            min={rest(lo)}
            max={rest(hi)}
            step={step}
            value={rest(shown)}
            onChange={(e) => choose(Number(e.target.value))}
            onKeyDown={(e) => {
              delete box.current?.dataset.hand;
              const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: 60, PageDown: -60 }[e.key];
              const to = by !== undefined ? rest(chosen + by * (e.shiftKey && Math.abs(by) < 60 ? 60 / step : 1)) : e.key === "Home" ? rest(lo) : e.key === "End" ? rest(hi) : null;
              if (to === null) return;
              e.preventDefault();
              choose(to);
            }}
          />
        </div>
      </div>
      <p className="moon-time-foot">
        <span className="moon-time-about" data-busy={about?.busy ? "" : undefined}>
          {about ? (
            <>
              <i aria-hidden />
              <span>{about.text}</span>
            </>
          ) : lightAt(shown, suns) < 0.5 ? (
            <>
              <Moon aria-hidden /> Dark outside
            </>
          ) : (
            <>
              <Sun aria-hidden /> Daylight
            </>
          )}
        </span>
        {clock !== null && <span className="moon-time-away">{shown === clock ? "Now" : shown > clock || !events ? `in ${lasting(wrap(shown - clock))}` : `${lasting(clock - shown)} ago`}</span>}
      </p>
    </div>
  );
}

/** How a time stands among what is already in the day. */
function standing(m: number, events?: TimeEvent[]) {
  if (!events?.length) return null;
  const list = events.map((e) => ({ ...e, a: toMinutes(e.from), b: toMinutes(e.to) })).sort((x, y) => x.a - y.a);
  const during = list.find((e) => m >= e.a && m < e.b);
  if (during) return { busy: true, text: `During ${during.label}` };
  const next = list.find((e) => e.a > m);
  const before = [...list].reverse().find((e) => e.b <= m);
  if (before && m - before.b <= 10) return { busy: false, text: `${m === before.b ? "Straight" : "Just"} after ${before.label}${next ? `, free until ${next.from}` : ""}` };
  if (next) return { busy: false, text: `Free until ${next.from}, ${next.label}` };
  return { busy: false, text: before ? "Nothing after this" : "Free" };
}

/* ---- the figures, which are a field */

function Figures({ shown, hour12, name, read, onPreview, onDone }: { shown: number; hour12: boolean; name: string; read: (t: string) => number | null; onPreview: (m: number | null) => void; onDone: (m: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const note = useId();
  const own = printTime(shown, hour12);
  const typing = text !== null;
  const clear = () => (setText(null), setLost(false));
  return (
    <span className="moon-time-figures" data-typing={typing && text.length > 5 ? "" : undefined} data-half={hour12 ? "" : undefined} data-lost={lost ? "" : undefined}>
      <input
        ref={input}
        type="text"
        dir="auto"
        aria-label={`${name}, typed any way you would say it`}
        aria-invalid={lost || undefined}
        aria-describedby={lost ? note : undefined}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        size={hour12 ? 8 : 5}
        value={text ?? own}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setText(e.target.value);
          setLost(false);
          const m = read(e.target.value);
          if (m !== null) onPreview(m);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && typing) {
            e.stopPropagation();
            clear();
            onPreview(null);
          }
          if (e.key !== "Enter" || !typing) return;
          e.preventDefault();
          const m = read(text);
          if (m === null) return setLost(true);
          clear();
          onDone(m);
          requestAnimationFrame(() => document.activeElement === input.current && input.current?.select());
        }}
        onBlur={() => {
          if (!typing) return;
          const m = read(text);
          clear();
          if (m === null) onPreview(null);
          else onDone(m);
        }}
      />
      {lost && (
        <span id={note} className="moon-time-lost">
          Try “half nine” or 21:15
        </span>
      )}
    </span>
  );
}

/* ---- the tape */

const stars = [
  [0.4, 21], [1.15, 47], [1.7, 14], [2.35, 34], [2.9, 58], [3.55, 18], [4.2, 41], [4.75, 12], [5.3, 52], [20.6, 16], [21.2, 44], [21.9, 27], [22.4, 60], [23.1, 13], [23.7, 38],
];

function Tape({ ref, suns, events, lo, hi, hour12, now, first }: { ref: React.Ref<HTMLDivElement>; suns: [number, number]; events?: TimeEvent[]; lo: number; hi: number; hour12: boolean; now: number | null; first: number }) {
  const [paper, air] = useMemo(() => {
    const stops: string[] = [];
    const pale: string[] = [];
    let was = "";
    for (let m = -SPARE * 60; m <= DAY + SPARE * 60; m += 8) {
      const light = lightAt(m, suns);
      const c = sky(light);
      if (c !== was || m % 240 === 0) {
        stops.push(`${c} ${px(m).toFixed(0)}px`);
        pale.push(`rgb(255 255 255 / ${(0.06 + 0.6 * light).toFixed(2)}) ${px(m).toFixed(0)}px`);
      }
      was = c;
    }
    return [stops, pale].map((s) => `linear-gradient(to right, ${s.join(", ")})`);
  }, [suns]);
  const hours = Array.from({ length: 24 + 2 * SPARE + 1 }, (_, i) => i - SPARE);
  // two things at once lie one above the other
  let upper = 0;
  const list = (events ?? [])
    .map((e) => ({ ...e, a: toMinutes(e.from), b: toMinutes(e.to) }))
    .sort((x, y) => x.a - y.a)
    .map((e, _, all) => {
      const shared = all.some((o) => o !== e && o.a < e.b && o.b > e.a);
      const lane = !shared ? undefined : e.a >= upper ? 0 : 1;
      if (lane === 0) upper = e.b;
      return { ...e, lane };
    });
  return (
    <div ref={ref} aria-hidden className="moon-time-tape" style={{ width: px(DAY + SPARE * 60), background: paper, transform: `translate3d(${-px(first)}px,0,0)` }}>
      <i className="moon-time-air" style={{ background: air }} />
      {[-24, 0, 24].flatMap((d) => stars.map(([h, y], i) => (h + d > -SPARE && h + d < 24 + SPARE && lightAt(h * 60, suns) === 0 ? <i key={`${d}${i}`} className="moon-time-star" style={{ left: px((h + d) * 60), top: y, opacity: 0.35 + (i % 3) * 0.2 }} /> : null)))}
      {hours.map((h) => (
        <span key={h} className="moon-time-hour" data-night={lightAt(h * 60, suns) < 0.5 ? "" : undefined} style={{ left: px(h * 60) }}>
          <i />
          <b>{hour12 ? `${(((h + 24) % 24) % 12) || 12} ${(h + 24) % 24 < 12 ? "am" : "pm"}` : String((h + 24) % 24).padStart(2, "0")}</b>
        </span>
      ))}
      {list.map((e, i) => {
        const next = e.lane === undefined ? list[i + 1] : list.slice(i + 1).find((o) => o.lane === undefined || o.lane === e.lane);
        const room = (next?.a ?? DAY + 60) - e.b;
        const wide = px(e.b) - px(e.a);
        // roughly the width of its longest word
        const inside = wide >= 20 + 6.2 * Math.max(...e.label.split(" ").map((w) => w.length));
        return (
          <span key={`${e.from}${e.label}`} className="moon-time-event" data-lane={e.lane} data-night={lightAt(e.b, suns) < 0.5 ? "" : undefined} style={{ left: px(e.a), width: wide }}>
            <span data-out={inside ? undefined : ""} style={{ maxWidth: inside ? undefined : Math.max(0, (room / 60) * HOUR - 8) }}>
              {e.label}
            </span>
          </span>
        );
      })}
      {lo > 0 && <i className="moon-time-shut" style={{ left: 0, width: px(lo) }} />}
      {hi < DAY - 1 && <i className="moon-time-shut" style={{ left: px(hi), right: 0 }} />}
      {lo <= 0 && <i className="moon-time-shut" data-day="" style={{ left: 0, width: px(0) }} />}
      {hi >= DAY - 1 && <i className="moon-time-shut" data-day="" style={{ left: px(DAY), right: 0 }} />}
      {now !== null && <i className="moon-time-now" data-night={lightAt(now, suns) < 0.5 ? "" : undefined} style={{ left: px(now) }} />}
    </div>
  );
}

/* ---- as a field in a form */

export type TimeFieldProps = Omit<TimePickerProps, "className"> & {
  /** Adds the value to a form, as "HH:mm". */
  name?: string;
  disabled?: boolean;
  /** Open as the page arrives. It leaves the keyboard where it was. */
  defaultOpen?: boolean;
  id?: string;
  className?: string;
  "aria-labelledby"?: string;
};

/** The picker behind a button that shows the time, in figures and in words, and whether it is light then. */
export function TimeField({ value, defaultValue = "09:30", onValueChange, name, disabled, defaultOpen, id, className, "aria-label": label, "aria-labelledby": labelledby, ...props }: TimeFieldProps) {
  const [own, setOwn] = useState(value ?? defaultValue);
  const shown = value ?? own;
  const m = toMinutes(shown);
  const sun = props.sun ?? SUN;
  const light = lightAt(m, [toMinutes(sun[0]), toMinutes(sun[1])]);
  const words = useId();
  const [arrived, setArrived] = useState(!!defaultOpen);
  const spoken = timeInWords(m).filter(Boolean).join(" ");
  return (
    <BasePopover.Root defaultOpen={defaultOpen} onOpenChange={() => setArrived(false)}>
      <BasePopover.Trigger id={id} disabled={disabled} data-slot="moon-time-field" className={cn("moon-time-field", className)} aria-labelledby={labelledby ? `${labelledby} ${words}` : undefined} aria-label={label && !labelledby ? `${label}: ${printTime(m, props.hour12)}` : undefined}>
        <i aria-hidden className="moon-time-chip" data-night={light < 0.5 ? "" : undefined} style={{ background: sky(light) }} />
        <span id={words} className="moon-time-field-words">
          <bdi>{printTime(m, props.hour12)}</bdi>
          <span>{spoken}</span>
        </span>
        <ChevronDown aria-hidden />
      </BasePopover.Trigger>
      {name && <input type="hidden" name={name} value={shown} disabled={disabled} />}
      <BasePopover.Portal>
        <BasePopover.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={8} className="moon-time-positioner">
          <BasePopover.Popup data-slot="moon-time-popup" className="moon-time-popup" initialFocus={arrived ? false : undefined} aria-label={label ?? "Time"}>
            <TimePicker
              {...props}
              aria-label={label ?? "Time"}
              value={shown}
              onValueChange={(v) => {
                setOwn(v);
                onValueChange?.(v);
              }}
            />
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

export { sayTime, timeInWords, type TimeEvent };
