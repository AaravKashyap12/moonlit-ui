"use client";

import { ChevronUp, X } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./announcement-bar.css";

/*
 * Announcement bar: when, in your own time, and for how long.
 *
 * “Down for maintenance from 22:00 UTC” leaves the reader to do the sum. Here
 * the wait, the length and now itself are drawn to scale on one line, in the
 * reader's own hours. The words change by themselves when it begins and when
 * it is over. Put the words away and the line stays; when it is over it goes.
 */

type Time = Date | number | string;
export type AnnouncementBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** When it begins and when it is over. */
  from: Time;
  until: Time;
  /** What to say before, while it lasts, and afterwards. */
  before: React.ReactNode;
  during: React.ReactNode;
  after: React.ReactNode;
  /** One link or button, after the words. */
  action?: React.ReactNode;
  /** The words are there. The line always is. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the line begins: when the notice went up. Otherwise, when the page was opened. */
  since?: Time;
  /** How many minutes it stays after it is over. */
  linger?: number;
  /** Holds the clock still, for a test or a picture. */
  now?: Time;
  locale?: string;
};

const MIN = 60_000;
const HOUR = 60 * MIN;
const ms = (t: Time) => new Date(t).getTime();
/** 3 h 20 min. Nobody needs the minutes of something three days off. */
function long(t: number) {
  const m = Math.max(0, Math.ceil(t / MIN));
  if (m < 1) return "a moment";
  if (m < 60) return `${m} min`;
  if (m < 48 * 60) return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
  return `${Math.round(m / 1440)} days`;
}

export function AnnouncementBar({ from: fromProp, until: untilProp, before, during, after, action, open: openProp, defaultOpen = true, onOpenChange, since, linger = 60, now: nowProp, locale = "en-GB", className, ...props }: AnnouncementBarProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const [gone, setGone] = useState(false);
  const [clock, setClock] = useState<number | null>(null);
  const [first, setFirst] = useState<number | null>(null);
  const words = useId();
  const keep = useKeepFocus<HTMLDivElement>();
  /** How wide the line is, to know where its words have room. */
  const [wide, setWide] = useState(0);
  const ruler = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const o = new ResizeObserver(() => setWide(el.clientWidth));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };

  // only the reader's machine knows the reader's time, so it is read there, and again as each minute turns
  const held = nowProp === undefined ? undefined : ms(nowProp);
  useEffect(() => {
    if (held !== undefined) return;
    let timer = 0;
    const tick = () => {
      setClock(Date.now());
      timer = window.setTimeout(tick, MIN - (Date.now() % MIN) + 30);
    };
    tick();
    const seen = () => !document.hidden && setClock(Date.now());
    document.addEventListener("visibilitychange", seen);
    return () => (clearTimeout(timer), document.removeEventListener("visibilitychange", seen));
  }, [held]);
  const now = held ?? clock;
  useEffect(() => {
    if (now !== null) setFirst((f) => f ?? now);
  }, [now]);

  const [from, until] = [ms(fromProp), ms(untilProp)];
  const phase = now === null || now < from ? "before" : now < until ? "during" : "after";
  if (gone || (now !== null && now > until + linger * MIN)) return null;

  const ready = now !== null && first !== null;
  const start = Math.min(since === undefined ? (first ?? from) : ms(since), from - (until - from) * 0.25);
  const end = until + (until - start) * 0.14;
  const at = (t: number) => Math.min(1, Math.max(0, (t - start) / (end - start))) * 100;
  // a mark for every hour, or for every six, or for every day
  const step = (end - start) / HOUR < 20 ? HOUR : (end - start) / HOUR < 100 ? 6 * HOUR : 24 * HOUR;
  const marks: number[] = [];
  if (ready) {
    const d = new Date(start);
    d.setMinutes(0, 0, 0);
    if (step > HOUR) d.setHours(0);
    for (let t = d.getTime(); t < end && marks.length < 60; t += step) if (t > start) marks.push(t);
  }
  const hour = (t: number) => new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(t);
  const day = (t: number) => {
    const days = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(now ?? t).setHours(0, 0, 0, 0)) / (24 * HOUR));
    return days === 0 ? "" : days === 1 ? "tomorrow " : days === -1 ? "yesterday " : `${new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(t)}, `;
  };
  const when = phase === "during" ? `Until ${day(until)}${hour(until)}, your time` : `${day(from)}${hour(from)} to ${until - from > 20 * HOUR ? day(until) : ""}${hour(until)}, your time`.replace(/^./, (c) => c.toUpperCase());
  const left = phase === "before" ? `in ${long(from - (now ?? from))}` : phase === "during" ? `${long(until - now!)} left` : "";
  const inFull = phase === "before" ? `It begins in ${long(from - (now ?? from))} and lasts ${long(until - from)}.` : phase === "during" ? `It is over in ${long(until - now!)}.` : "It is over.";

  /** Whether the words between these two times have room there. */
  const room = (a: number, b: number, least = 96) => ((at(b) - at(a)) / 100) * wide >= least;
  const box = (a: number, b: number) => ({ left: `${at(a)}%`, width: `${at(b) - at(a)}%` });
  const t = now ?? from;
  // the time left is told where there is room for it: ahead of now, behind it, or before it all began
  const told = phase === "before" ? (room(t, from) ? [t, from] : null) : phase !== "during" ? null : room(t, until) ? [t, until] : room(from, t) ? [from, t] : room(start, from) ? [start, from] : null;
  const line = (
    <span ref={ruler} aria-hidden className="moon-announce-line" data-ready={ready && wide ? "" : undefined}>
      {marks.map((m) => <i key={m} className="moon-announce-hour" style={{ left: `${at(m)}%` }} />)}
      <span className="moon-announce-span" style={box(from, until)}>
        {phase === "before" && !told ? `${left}, for ${long(until - from)}` : phase !== "during" && room(from, until, 34) && long(until - from)}
      </span>
      {phase === "during" && <span className="moon-announce-past" style={box(from, t)} />}
      {told && (
        <span className="moon-announce-gap" data-in={phase === "during" && told[0] === t ? "" : undefined} data-past={told[0] === from ? "" : undefined} style={box(told[0], told[1])}>
          <span>{left}</span>
        </span>
      )}
      {ready && <span className="moon-announce-now" style={{ left: `${at(now)}%` }} />}
    </span>
  );
  return (
    <div ref={keep} role="region" aria-label="Notice" data-slot="moon-announce" data-phase={phase} data-open={open ? "" : undefined} className={cn("moon-announce", className)} {...props}>
      <div className="moon-announce-fold" inert={!open}>
        <div id={words} className="moon-announce-words">
          <p>
            <span role="status" className="moon-announce-say">{phase === "before" ? before : phase === "during" ? during : after}</span>{" "}
            {phase !== "after" && <span className="moon-announce-when" data-ready={ready ? "" : undefined}>{ready ? when : "\u00a0"}</span>}
            <span className="sr-only">{ready ? inFull : ""}</span>
          </p>
          {action && <span className="moon-announce-act">{action}</span>}
          <button type="button" aria-label={phase === "after" ? "Close" : "Put the words away"} className="moon-announce-shut moon-target" onClick={() => (phase === "after" ? setGone(true) : change(false))}>
            {phase === "after" ? <X aria-hidden /> : <ChevronUp aria-hidden />}
          </button>
        </div>
      </div>
      {open ? (
        <div className="moon-announce-strip">{line}</div>
      ) : (
        <button type="button" aria-expanded={false} aria-controls={words} className="moon-announce-strip" onClick={() => change(true)}>
          <span className="sr-only">Show the notice. {inFull}</span>
          {line}
        </button>
      )}
    </div>
  );
}
