"use client";

import { Clock3, RotateCcw } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./notifications.css";

/*
 * Notifications: how far you pull one is how long it waits.
 *
 * Pull a row aside and there is a ruler of time under it. A little way is an
 * hour; further is this evening, tomorrow, Monday. The row itself says when it
 * would be back as you go, and letting go puts it away until then. Pull
 * it the other way and it is cleared. Both can be undone where they happened.
 *
 * By keyboard: L opens the same ruler as a row of times, Delete clears, and
 * the arrow keys go from one to the next.
 */

export type Later = {
  /** Short, for the ruler: “1 hour”. */
  label: string;
  /** What will happen, said in full: “Back at 16:20”. */
  says: string;
  /** Your own value for it, such as a date. */
  until?: unknown;
};

type Put = { id: string; how: "later" | "cleared"; says: string };
type Hub = {
  later: Later[];
  put: Put | null;
  start: (id: string, how: "later" | "cleared", when?: Later) => void;
  undo: () => void;
  gone: Set<string>;
};
const HubContext = createContext<Hub | null>(null);

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ROW = "[data-slot='moon-note-main']";

/** Four sensible times from now, for people who don’t want to work them out. */
export function laterFrom(now: Date, locale = "en-GB"): Later[] {
  const at = (days: number, hour: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  const time = (d: Date) => d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const hour = new Date(now.getTime() + 3600e3);
  const evening = now.getHours() < 17;
  const monday = (8 - now.getDay()) % 7 || 7;
  return [
    { label: "1 hour", says: `Back at ${time(hour)}`, until: hour },
    evening ? { label: "Evening", says: "Back this evening, at 18:00", until: at(0, 18) } : { label: "3 hours", says: `Back at ${time(new Date(now.getTime() + 3 * 3600e3))}`, until: new Date(now.getTime() + 3 * 3600e3) },
    { label: "Tomorrow", says: "Back tomorrow, at 09:00", until: at(1, 9) },
    monday === 1 ? { label: "Tuesday", says: "Back on Tuesday, at 09:00", until: at(2, 9) } : { label: "Monday", says: "Back on Monday, at 09:00", until: at(monday, 9) },
  ];
}

export type NotificationsProps = Omit<React.ComponentProps<"section">, "title"> & {
  title?: React.ReactNode;
  /** Beside the title: “Clear all”, a filter, a settings button. */
  action?: React.ReactNode;
  /** The times on the ruler, nearest first. Three to five. */
  later: Later[];
  /** Put away until then. Called once it can no longer be undone. */
  onLater?: (id: string, until: Later) => void;
  onClear?: (id: string) => void;
  /** How long it can be undone for, in ms. */
  undoFor?: number;
  /** What it says with nothing in it. */
  empty?: React.ReactNode;
};

/** The list. Put NotificationGroup or Notification inside. */
export function Notifications({ title = "Notifications", action, later, onLater, onClear, undoFor = 5200, empty = "Nothing waiting", className, children, ...props }: NotificationsProps) {
  const [put, setPut] = useState<Put | null>(null);
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const waiting = useRef<{ timer: number; finish: () => void } | null>(null);
  const calls = useRef({ onLater, onClear });
  calls.current = { onLater, onClear };
  const list = useRef<HTMLDivElement>(null);
  const heading = useId();

  const end = useCallback(() => {
    const w = waiting.current;
    if (!w) return;
    clearTimeout(w.timer);
    waiting.current = null;
    w.finish();
  }, []);
  const start = useCallback(
    (id: string, how: "later" | "cleared", when?: Later) => {
      // the one before can’t be undone any more
      end();
      setPut({ id, how, says: how === "later" ? (when?.says ?? "Put away") : "Cleared" });
      waiting.current = {
        timer: window.setTimeout(end, undoFor),
        finish: () => {
          setPut((p) => (p?.id === id ? null : p));
          setGone((g) => new Set(g).add(id));
          if (how === "later" && when) calls.current.onLater?.(id, when);
          else calls.current.onClear?.(id);
        },
      };
    },
    [end, undoFor],
  );
  const undo = useCallback(() => {
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = null;
    const id = put?.id;
    setPut(null);
    requestAnimationFrame(() => id && list.current?.querySelector<HTMLElement>(`[data-note="${CSS.escape(id)}"] ${ROW}`)?.focus({ preventScroll: true }));
  }, [put]);
  useEffect(() => () => void (waiting.current && clearTimeout(waiting.current.timer)), []);

  // an id that comes back, such as when its hour is up, is new again
  const hub = useMemo(() => ({ later, put, start, undo, gone }), [later, put, start, undo, gone]);
  return (
    <HubContext value={hub}>
      <section data-slot="moon-notes" aria-labelledby={heading} className={cn("moon-notes", className)} {...props}>
        <header className="moon-notes-head">
          <h2 id={heading}>{title}</h2>
          {action}
        </header>
        <div
          ref={list}
          className="moon-notes-list"
          onKeyDown={(e) => {
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            const here = e.target as HTMLElement;
            // from Undo too: with one put away, the next is still an arrow further
            if (!here.matches(`${ROW}, .moon-note-undo`)) return;
            const rows = [...e.currentTarget.querySelectorAll<HTMLElement>(ROW)].filter((r) => r !== here && !r.closest("[inert]"));
            const next = e.key === "ArrowDown" ? rows.find((r) => here.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING) : rows.findLast((r) => here.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_PRECEDING);
            if (!next) return;
            e.preventDefault();
            next.focus();
          }}
        >
          {children}
          <p className="moon-notes-empty">{empty}</p>
        </div>
        <span role="status" className="sr-only">
          {put ? `${put.says}. Undo is available.` : ""}
        </span>
      </section>
    </HubContext>
  );
}

/** Notifications from one place or one day, under a small title. */
export function NotificationGroup({ label, className, children, ...props }: React.ComponentProps<"div"> & { label: string }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} data-slot="moon-notes-group" className={cn("moon-notes-group", className)} {...props}>
      <h3 id={id}>{label}</h3>
      <ul>{children}</ul>
    </div>
  );
}

export type NotificationProps = Omit<React.ComponentProps<"li">, "title" | "id"> & {
  id: string;
  /** Who or what it is from: a picture, initials or an icon, 36 px. */
  picture?: React.ReactNode;
  title: React.ReactNode;
  /** One or two lines more. */
  children?: React.ReactNode;
  /** When: “4 min”. */
  time?: React.ReactNode;
  unread?: boolean;
  onOpen?: () => void;
  /** Open the ruler of times to begin with. */
  defaultLater?: boolean;
};

/** One notification. Pull it aside to put it off, or the other way to clear it. */
export function Notification({ id, picture, title, children, time, unread, onOpen, defaultLater = false, className, ...props }: NotificationProps) {
  const hub = useContext(HubContext);
  if (!hub) throw new Error("Put Notification inside Notifications.");
  const { later, put, start, undo, gone } = hub;
  const row = useRef<HTMLLIElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const x = useRef(0);
  const spring = useRef(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [asking, setAsking] = useState(defaultLater);
  const mine = put?.id === id ? put : null;
  const away = !!mine;

  /** Each stop on the ruler is this share of the row’s width along. */
  const stopAt = useCallback((i: number) => 0.17 + (0.67 * (i + 0.5)) / later.length, [later.length]);

  const move = useCallback((to: number) => {
    x.current = to;
    const li = row.current;
    if (!li || !face.current) return;
    // towards the end of the line is later, whichever way the line runs
    face.current.style.translate = `${(to * (getComputedStyle(li).direction === "rtl" ? -1 : 1)).toFixed(1)}px 0`;
    li.style.setProperty("--moon-note-pull", `${Math.abs(to).toFixed(1)}px`);
    li.dataset.way = to > 0.5 ? "later" : to < -0.5 ? "clear" : "";
  }, []);
  const glide = useCallback(
    (to: number, speed = 0, then?: () => void) => {
      cancelAnimationFrame(spring.current);
      if (calm()) {
        move(to);
        return then?.();
      }
      let v = speed;
      let last = performance.now();
      const step = (t: number) => {
        let at = x.current;
        for (let left = Math.min(0.032, (t - last) / 1000); left > 0; left -= 0.004) {
          const h = Math.min(left, 0.004);
          v += (-230 * (at - to) - 30.4 * v) * h;
          at += v * h;
        }
        last = t;
        const there = Math.abs(at - to) < 0.6 && Math.abs(v) < 14;
        move(there ? to : at);
        if (there) then?.();
        else spring.current = requestAnimationFrame(step);
      };
      spring.current = requestAnimationFrame(step);
    },
    [move],
  );
  useEffect(() => () => cancelAnimationFrame(spring.current), []);

  /** Which time a pull of this many px stands for. */
  const read = useCallback(
    (px: number, wide: number) => {
      const share = px / wide;
      if (share < 0.17) return null;
      return clamp(Math.floor(((share - 0.17) / 0.67) * later.length), 0, later.length - 1);
    },
    [later.length],
  );

  const wide = () => row.current?.offsetWidth ?? 360;
  const putOff = (i: number, speed = 0) => {
    setAsking(false);
    setPicked(i);
    start(id, "later", later[i]);
    glide(wide() + 24, speed);
  };
  const clear = (speed = 0) => {
    setAsking(false);
    start(id, "cleared");
    glide(-wide() - 24, speed);
  };
  // taken back: it comes in again from the side it went out of
  const was = useRef(away);
  useLayoutEffect(() => {
    if (was.current && !away) {
      setPicked(null);
      glide(0);
    }
    was.current = away;
  }, [away, glide]);
  // it goes to Undo, so the keyboard isn’t left on something that has gone
  const undoButton = useRef<HTMLButtonElement>(null);
  const byKey = useRef(false);
  useEffect(() => {
    if (away && byKey.current) undoButton.current?.focus({ preventScroll: true });
    byKey.current = false;
  }, [away]);

  const dragged = useRef(false);
  const begin = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || away || asking) return;
    dragged.current = false;
    const el = e.currentTarget;
    const id = e.pointerId;
    const from = { x: e.clientX, y: e.clientY, at: x.current };
    const way = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    let trail: { t: number; x: number }[] = [];
    let held = false;
    const go = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      const dx = (m.clientX - from.x) * way;
      const dy = m.clientY - from.y;
      if (!held) {
        // up or down is the page’s own
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) return stop();
        if (Math.abs(dx) < 6) return;
        held = true;
        dragged.current = true;
        if (m.isTrusted) el.setPointerCapture(id);
        cancelAnimationFrame(spring.current);
        row.current?.toggleAttribute("data-held", true);
      }
      const w = wide();
      const to = from.at + dx - Math.sign(dx) * 6;
      move(to > w * 0.84 ? w * 0.84 + (to - w * 0.84) * 0.2 : to);
      trail = [...trail, { t: m.timeStamp, x: x.current }].filter((p) => m.timeStamp - p.t < 90);
      setPicked(read(x.current, w));
    };
    const stop = () => {
      el.removeEventListener("pointermove", go);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", cancel);
      row.current?.toggleAttribute("data-held", false);
    };
    const cancel = () => {
      stop();
      setPicked(null);
      glide(0);
    };
    const up = (m: PointerEvent) => {
      stop();
      if (!held) return;
      const [a, z] = [trail[0], trail[trail.length - 1]];
      const speed = a && z.t > a.t && m.timeStamp - z.t < 60 ? clamp(((z.x - a.x) / (z.t - a.t)) * 1000, -3000, 3000) : 0;
      const w = wide();
      const i = read(x.current, w);
      if (i !== null) return putOff(i, Math.max(0, speed));
      if (x.current < -w * 0.32 || (x.current < -24 && speed < -700)) return clear(Math.min(0, speed));
      setPicked(null);
      glide(0, speed);
    };
    el.addEventListener("pointermove", go);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", cancel);
  };

  const far = picked !== null && picked >= later.length / 2;
  const now = mine?.how === "later" ? mine.says : picked !== null ? later[picked].says : later[0]?.says;
  // once it can’t be taken back, the others close up over it
  const over = gone.has(id);
  const [closed, setClosed] = useState(false);
  useLayoutEffect(() => {
    const li = row.current;
    if (!over || !li) return;
    if (calm()) return setClosed(true);
    const run = li.animate({ height: [`${li.offsetHeight}px`, "0px"], marginBottom: ["0px", "-5px"], opacity: [1, 0] }, { duration: 360, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)", fill: "forwards" });
    li.style.overflow = "clip";
    run.onfinish = () => setClosed(true);
    return () => run.cancel();
  }, [over]);
  if (closed) return null;
  return (
    <li ref={row} data-slot="moon-note" data-note={id} data-away={mine?.how ?? (over ? "later" : undefined)} data-asking={asking ? "" : undefined} className={cn("moon-note", className)} {...props}>
      {/* under the row: the ruler on one side, clearing on the other */}
      <div aria-hidden={!away} className="moon-note-under">
        <div aria-hidden className="moon-note-ruler">
          {later.map((l, i) => (
            <span key={l.label} data-on={picked !== null && i <= picked ? "" : undefined} data-now={picked === i ? "" : undefined} style={{ insetInlineStart: `${stopAt(i) * 100}%` }}>
              {l.label}
            </span>
          ))}
        </div>
        {mine && (
          <p className="moon-note-says">
            {mine.how === "later" && <Clock3 aria-hidden />}
            {mine.says}
          </p>
        )}
        {/* pulled far, there is more room here than on the row */}
        <p aria-hidden data-on={far && !away ? "" : undefined} className="moon-note-says moon-note-far">
          <Clock3 /> {now}
        </p>
        <p className="moon-note-clear">Clear</p>
        {away && (
          <button ref={undoButton} type="button" className="moon-note-undo moon-target" onClick={undo}>
            <RotateCcw aria-hidden /> Undo
          </button>
        )}
      </div>
      <div ref={face} inert={away || over} data-unread={unread ? "" : undefined} className="moon-note-face" onPointerDown={begin} onClickCapture={(e) => dragged.current && (e.preventDefault(), e.stopPropagation(), (dragged.current = false))}>
        <button
          type="button"
          data-slot="moon-note-main"
          className="moon-note-main"
          onClick={onOpen}
          onKeyDown={(e) => {
            if (e.key === "Delete" || e.key === "Backspace") {
              e.preventDefault();
              byKey.current = true;
              clear();
            } else if (e.key.toLowerCase() === "l" && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              setAsking(true);
            }
          }}
        >
          {picture !== undefined && <span className="moon-note-picture">{picture}</span>}
          <span className="moon-note-words">
            <span className="moon-note-title">{title}</span>
            <span className="moon-note-time">
              {time}
              {unread && <span className="moon-note-dot"><span className="sr-only">Unread</span></span>}
            </span>
            <span className="moon-note-lines">
              <span className="moon-note-more">{children}</span>
              {/* while it is held it says what will become of it, where the eye already is */}
              <span aria-hidden data-on={picked !== null && !far && !away ? "" : undefined} className="moon-note-will">
                <Clock3 /> {now}
              </span>
            </span>
          </span>
        </button>
        <div className="moon-note-tools">
          <button type="button" className="moon-note-tool moon-target" aria-label="Later" aria-expanded={asking} onClick={() => setAsking(!asking)}>
            <Clock3 aria-hidden />
          </button>
        </div>
        {asking && (
          <Times
            later={later}
            onClose={() => {
              setAsking(false);
              row.current?.querySelector<HTMLElement>(ROW)?.focus({ preventScroll: true });
            }}
            onPick={(i, key) => {
              byKey.current = key;
              putOff(i);
            }}
            focus={!defaultLater}
          />
        )}
      </div>
    </li>
  );
}

/** The ruler as buttons, for keys and for a press. */
function Times({ later, onPick, onClose, focus }: { later: Later[]; onPick: (i: number, key: boolean) => void; onClose: () => void; focus: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus) box.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <div
      ref={box}
      role="group"
      aria-label="Put off until"
      className="moon-note-times"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") return onClose();
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        const all = [...e.currentTarget.querySelectorAll("button")];
        all[(all.indexOf(document.activeElement as HTMLButtonElement) + by + all.length) % all.length].focus();
      }}
    >
      {later.map((l, i) => (
        <button key={l.label} type="button" aria-label={`${l.label}. ${l.says}`} onClick={(e) => onPick(i, e.detail === 0)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
