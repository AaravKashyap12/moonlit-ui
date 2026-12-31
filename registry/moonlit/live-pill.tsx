"use client";

import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./live-pill.css";

/*
 * Live pill: one job, followed from start to finish in one small place.
 *
 * Its outline is the progress. The line sets out from beside the icon, goes
 * once round the edge as the work is done, and when it gets back it runs in
 * and becomes the tick. That is one path and one dash: the way round, and
 * then the way in.
 *
 * The pill is always as big as what it has to say. When the job needs an
 * answer it grows to hold the question and its buttons, and the line waits,
 * in amber, exactly where it had got to.
 */

/** The height at rest. The icon sits in a square of this size, and corners are half of it. */
const TALL = 40;
/** The line runs this far inside the edge. */
const IN = 1.25;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Once round, clockwise from beside the icon, and then in to draw the tick. */
function wayRound(w: number, h: number) {
  const r = TALL / 2 - IN;
  const m = TALL / 2;
  const [x, y] = [w - IN, h - IN];
  return `M${IN} ${m}A${r} ${r} 0 0 1 ${m} ${IN}H${x - r}A${r} ${r} 0 0 1 ${x} ${m}V${y - r}A${r} ${r} 0 0 1 ${x - r} ${y}H${m}A${r} ${r} 0 0 1 ${IN} ${y - r}V${m}`;
}
const WAY_IN = `C${IN} 14.500 8.500 14.500 13.400 20.300L17.900 25.200L26.600 15.200`;
const once = (w: number, h: number) => {
  const r = TALL / 2 - IN;
  return 2 * (w - 2 * IN - 2 * r) + 2 * (h - 2 * IN - 2 * r) + 2 * Math.PI * r;
};
/** How much of the way in is the tick itself. */
const TICK = 19.9;

export type LiveStatus = "idle" | "working" | "waiting" | "done" | "failed";

export type LivePillProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Idle hides it. Waiting is for when the job needs an answer. */
  status: LiveStatus;
  /** How far it has got, from 0 to 1. Leave it out if nobody knows: the line then goes round and round. */
  value?: number;
  /** What it is doing, or did: “Sending the notes”. */
  label: string;
  /** A small changing fact at the end, such as “1,204” or “2 min left”. */
  detail?: React.ReactNode;
  icon?: React.ReactNode;
  /** Buttons. LivePillAction is made to fit. They stand beside the words, or below them when there is a question. */
  actions?: React.ReactNode;
  /** One line under the words, such as the question itself. */
  note?: React.ReactNode;
  /** More about the job. It turns the pill into a button that opens it. */
  children?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How long it stays once done, in ms, before it leaves by itself. Null to stay. A pointer or the focus on it holds it. */
  linger?: number | null;
  /** It has left. */
  onGone?: () => void;
};

export function LivePill({
  status,
  value,
  label,
  detail,
  icon,
  actions,
  note,
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  linger = 3600,
  onGone,
  className,
  ...props
}: LivePillProps) {
  const [own, setOwn] = useState(defaultOpen);
  const [gone, setGone] = useState(false);
  const here = status !== "idle" && !gone;
  const open = !!children && (openProp ?? own) && here;
  const panel = useId();
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const track = useRef<SVGPathElement>(null);
  const root = useRef<HTMLDivElement>(null);
  // an answer takes its buttons away with it
  const keep = useKeepFocus<HTMLDivElement>(undefined, root);
  /** Size and line, each with where it is, its speed and where it is going. */
  const at = useRef({ w: TALL, h: TALL, vw: 0, vh: 0, gw: TALL, gh: TALL, head: 0, tail: 0, tick: 0, ticking: false, clock: 0, spin: 0, frame: 0, last: 0, set: false });
  const job = useRef({ status, value });
  job.current = { status, value };

  // what was last said, so that it can shrink away with its words still in it
  const said = useRef({ status, label, detail, icon, actions, note });
  if (status !== "idle") said.current = { status, label, detail, icon, actions, note };
  const show = said.current;

  const draw = useCallback(() => {
    const s = at.current;
    const el = box.current;
    if (!el || !line.current || !track.current) return;
    el.style.width = `${s.w.toFixed(2)}px`;
    el.style.height = `${s.h.toFixed(2)}px`;
    const round = wayRound(s.w, s.h);
    const length = once(s.w, s.h);
    track.current.setAttribute("d", round);
    line.current.setAttribute("d", round + WAY_IN);
    const all = length + 14.6 + TICK;
    const head = s.ticking ? s.head * length + (all - s.head * length) * s.tick : s.head * length;
    const tail = s.ticking ? s.tail * length + (all - TICK - s.tail * length) * s.tick : s.tail * length;
    line.current.style.strokeDasharray = `${Math.max(0, head - tail).toFixed(2)} 9999`;
    line.current.style.strokeDashoffset = `${(-tail).toFixed(2)}`;
    line.current.style.visibility = head - tail < 0.5 ? "hidden" : "";
  }, []);

  const run = useCallback(() => {
    const s = at.current;
    if (s.frame) return;
    s.last = performance.now();
    const step = (t: number) => {
      const dt = Math.min(0.034, (t - s.last) / 1000);
      s.last = t;
      const { status: now, value: far } = job.current;
      const quick = calm();
      for (let left = quick ? 0 : dt; left > 0; left -= 0.004) {
        const h = Math.min(left, 0.004);
        // a spring with the least give: about 460 ms, and a pixel past
        s.vw += (-210 * (s.w - s.gw) - 24.5 * s.vw) * h;
        s.vh += (-210 * (s.h - s.gh) - 24.5 * s.vh) * h;
        s.w += s.vw * h;
        s.h += s.vh * h;
      }
      if (quick) [s.w, s.h, s.vw, s.vh] = [s.gw, s.gh, 0, 0];
      let moving = Math.abs(s.w - s.gw) + Math.abs(s.h - s.gh) + (Math.abs(s.vw) + Math.abs(s.vh)) / 40 > 0.4;
      if (!moving) [s.w, s.h, s.vw, s.vh] = [s.gw, s.gh, 0, 0];

      if (now === "done") {
        // the last of the way round, and then in
        s.head += (1 - s.head) * (1 - Math.exp(-dt * 13));
        if (s.head > 0.995 || quick) s.ticking = true;
        if (s.ticking) {
          s.clock = Math.min(1, s.clock + dt / 0.82);
          const k = quick ? 1 : s.clock;
          s.tick = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        }
        if (s.tick < 1) moving = true;
      } else {
        s.ticking = false;
        s.clock = 0;
        s.tick = 0;
        if (far === undefined && now === "working") {
          if (!quick && seen.current) {
            s.spin = (s.spin + dt / 2.6) % 1;
            moving = true;
          }
          // nobody knows how far: a short line goes round, a little longer in the middle of the way
          const c = s.spin;
          s.tail = c;
          s.head = Math.min(1, c + 0.16);
          if (c > 0.84) s.head = 1;
        } else {
          const goal = Math.min(1, Math.max(0, far ?? 0));
          s.tail += (0 - s.tail) * (1 - Math.exp(-dt * 12));
          s.head += (goal - s.head) * (quick ? 1 : 1 - Math.exp(-dt * 7));
          if (Math.abs(goal - s.head) > 0.0005 || s.tail > 0.0005) moving = true;
          else [s.head, s.tail] = [goal, 0];
        }
      }
      draw();
      s.frame = moving ? requestAnimationFrame(step) : 0;
    };
    s.frame = requestAnimationFrame(step);
  }, [draw]);

  /** It only goes round and round while it can be seen. */
  const seen = useRef(true);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => {
      seen.current = e.isIntersecting;
      if (seen.current) run();
    });
    o.observe(el);
    return () => o.disconnect();
  }, [run]);

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const s = at.current;
    const look = () => {
      s.gw = here ? Math.max(TALL, Math.ceil(el.getBoundingClientRect().width)) : TALL;
      s.gh = here ? Math.max(TALL, el.offsetHeight) : TALL;
      if (!s.set) {
        s.set = true;
        [s.w, s.h] = here ? [s.gw, s.gh] : [TALL, TALL];
        draw();
      }
      run();
    };
    look();
    const o = new ResizeObserver(look);
    o.observe(el);
    return () => o.disconnect();
  }, [here, draw, run]);
  useEffect(run, [status, value, run]);
  useEffect(() => {
    const s = at.current;
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, []);

  // done: stay long enough to be read, then go
  const [held, setHeld] = useState(false);
  const tell = useRef(onGone);
  tell.current = onGone;
  useEffect(() => {
    setGone(false);
  }, [status]);
  useEffect(() => {
    if (status !== "done" || linger === null || held || gone) return;
    const t = window.setTimeout(() => {
      setGone(true);
      tell.current?.();
    }, linger);
    return () => clearTimeout(t);
  }, [status, linger, held, gone]);

  const words = (
    <>
      <span className="moon-live-icon">
        <span key={show.status} className="moon-live-glyph">
          {show.icon}
        </span>
      </span>
      <span className="moon-live-words">
        <span key={show.status} className="moon-live-label">
          {show.label}
        </span>
        {show.detail !== undefined && <span className="moon-live-detail">{show.detail}</span>}
      </span>
      {children && <ChevronDown aria-hidden className="moon-live-chevron" />}
    </>
  );
  return (
    <div
      ref={keep}
      data-slot="moon-live-pill"
      data-status={show.status}
      data-here={here ? "" : undefined}
      data-open={open ? "" : undefined}
      className={cn("moon-live", className)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        setOwn(false);
        onOpenChange?.(false);
      }}
      {...props}
    >
      <div ref={box} inert={!here} className="moon-live-box">
        <svg aria-hidden className="moon-live-lines">
          <path ref={track} className="moon-live-track" />
          <path ref={line} className="moon-live-line" />
        </svg>
        <div ref={inner} className="moon-live-inner">
          <div className="moon-live-head">
            {children ? (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panel}
                className="moon-live-main"
                onClick={() => {
                  setOwn(!open);
                  onOpenChange?.(!open);
                }}
              >
                {words}
              </button>
            ) : (
              <div className="moon-live-main">{words}</div>
            )}
            {show.actions && !show.note && <div className="moon-live-actions">{show.actions}</div>}
          </div>
          {show.note && (
            <div key={show.status} className="moon-live-ask">
              <p>{show.note}</p>
              {show.actions && <div className="moon-live-actions">{show.actions}</div>}
            </div>
          )}
          {open && (
            <div id={panel} className="moon-live-panel">
              {children}
            </div>
          )}
        </div>
      </div>
      {here && status !== "done" && status !== "failed" && (
        <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value === undefined ? undefined : Math.round(value * 100)} className="sr-only" />
      )}
      <Voice text={here ? `${label}${typeof note === "string" ? `. ${note}` : ""}` : ""} when={status} />
    </div>
  );
}

/** Says each new stage once, and not every number on the way. */
function Voice({ text, when }: { text: string; when: LiveStatus }) {
  const [say, setSay] = useState("");
  const now = useRef(text);
  now.current = text;
  useEffect(() => setSay(now.current), [when]);
  return (
    <span role="status" className="sr-only">
      {say}
    </span>
  );
}

/** A small button that fits inside the pill. `main` for the answer most people will give. */
export function LivePillAction({ main, className, ...props }: React.ComponentProps<"button"> & { main?: boolean }) {
  return <button type="button" data-slot="moon-live-action" data-main={main ? "" : undefined} className={cn("moon-live-action moon-target", className)} {...props} />;
}
