"use client";

import { RotateCcw } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./swipe-list.css";

/*
 * Swipe list: pull one, and its neighbours come too.
 *
 * Pull a row aside to act on it, as on any phone. But keep hold and move down,
 * and the rows you pass come along, one after another, and it counts them.
 * Move back up and they let go. So a morning's letters are one movement and
 * not twelve, and you know how many before you lift your hand.
 *
 * By keyboard, Shift and the arrows gather rows in the same way, and a letter
 * does it. For a mouse there are buttons at the end of each row too.
 */

export type SwipeAction = {
  /** What it does, in a word: “Archive”. */
  label: string;
  /** What it did: “Archived”. */
  done: string;
  icon: React.ReactNode;
  /** The letter that does it. */
  letter: string;
  tone?: "good" | "wait" | "danger";
  /** Called once it can no longer be undone. Take the rows out of your list. */
  onAct?: (ids: string[]) => void;
};

type Side = "start" | "end";
type Put = { ids: string[]; side: Side };
type Hub = {
  start?: SwipeAction;
  end?: SwipeAction;
  gathered: string[];
  side: Side | null;
  armed: boolean;
  /** Gathered from the keyboard: there is only room for the number. */
  short: boolean;
  /** On their way out. */
  leaving: Put | null;
  put: Put | null;
  gone: Set<string>;
  press: (e: React.PointerEvent<HTMLElement>, id: string) => void;
  act: (ids: string[], side: Side) => void;
  undo: () => void;
  dragged: React.RefObject<boolean>;
};
const HubContext = createContext<Hub | null>(null);

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const MAIN = "[data-slot='moon-swipe-main']";

export type SwipeListProps = Omit<React.ComponentProps<"ul">, "onSelect"> & {
  /** Names the list for a screen reader. */
  label: string;
  /** Pulled towards the end of the line: right, in English. */
  start?: SwipeAction;
  /** Pulled the other way. */
  end?: SwipeAction;
  /** How long it can be undone for, in ms. */
  undoFor?: number;
};

export function SwipeList({ label, start, end, undoFor = 5200, className, children, ...props }: SwipeListProps) {
  const list = useRef<HTMLUListElement>(null);
  const [gathered, setGathered] = useState<string[]>([]);
  const [side, setSide] = useState<Side | null>(null);
  const [armed, setArmed] = useState(false);
  const [short, setShort] = useState(false);
  const [leaving, setLeaving] = useState<Put | null>(null);
  const [put, setPut] = useState<Put | null>(null);
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const waiting = useRef<{ timer: number; finish: () => void } | null>(null);
  const acts = useRef({ start, end });
  acts.current = { start, end };
  const dragged = useRef(false);
  /** Where the hand is, and where each row has got to on its way there. */
  const pull = useRef({ x: 0, ids: [] as string[], lead: 0, at: new Map<string, number>(), frame: 0, last: 0, held: false });

  const rows = () => [...(list.current?.querySelectorAll<HTMLElement>("[data-swipe]:not([data-out])") ?? [])];
  const faceOf = (id: string) => list.current?.querySelector<HTMLElement>(`[data-swipe="${CSS.escape(id)}"] > .moon-swipe-face`);

  /** Every row follows the hand; the further from the one that was taken, the later. */
  const run = useCallback(() => {
    const p = pull.current;
    if (p.frame) return;
    p.last = performance.now();
    const step = (t: number) => {
      const dt = Math.min(40, t - p.last);
      p.last = t;
      const order = rows().map((r) => r.dataset.swipe!);
      const way = list.current && getComputedStyle(list.current).direction === "rtl" ? -1 : 1;
      let busy = false;
      for (const id of new Set([...p.ids, ...p.at.keys()])) {
        const on = p.ids.includes(id);
        const goal = on ? p.x : 0;
        const far = Math.abs(order.indexOf(id) - p.lead);
        const now = p.at.get(id) ?? 0;
        const next = calm() || (p.held && on && far === 0) ? goal : now + (goal - now) * (1 - Math.exp(-dt / (on ? 34 + far * 22 : 95)));
        const face = faceOf(id);
        if (Math.abs(next - goal) < 0.4) {
          p.at.set(id, goal);
          if (!goal) p.at.delete(id);
        } else {
          p.at.set(id, next);
          busy = true;
        }
        if (face) face.style.translate = p.at.has(id) ? `${(p.at.get(id)! * way).toFixed(1)}px 0` : "";
      }
      p.frame = busy ? requestAnimationFrame(step) : 0;
    };
    p.frame = requestAnimationFrame(step);
  }, []);
  useEffect(() => {
    const p = pull.current;
    return () => {
      cancelAnimationFrame(p.frame);
      p.frame = 0;
      clearTimeout(waiting.current?.timer);
    };
  }, []);

  const drop = useCallback(() => {
    pull.current.ids = [];
    pull.current.x = 0;
    pull.current.held = false;
    setGathered([]);
    setSide(null);
    setArmed(false);
    run();
  }, [run]);

  const finish = useCallback(() => {
    const w = waiting.current;
    if (!w) return;
    clearTimeout(w.timer);
    waiting.current = null;
    w.finish();
  }, []);
  const act = useCallback(
    (ids: string[], which: Side) => {
      const action = acts.current[which];
      if (!action || !ids.length) return;
      finish();
      const p = pull.current;
      const wide = list.current?.offsetWidth ?? 400;
      const way = (which === "start" ? 1 : -1) * (list.current && getComputedStyle(list.current).direction === "rtl" ? -1 : 1);
      const order = rows().map((r) => r.dataset.swipe!);
      const lead = ids.includes(order[p.lead]) ? p.lead : order.indexOf(ids[0]);
      // out they go, the one that was taken first
      if (!calm())
        for (const id of ids)
          faceOf(id)?.animate([{ translate: `${(p.at.get(id) ?? 0) * (list.current && getComputedStyle(list.current).direction === "rtl" ? -1 : 1)}px 0` }, { translate: `${way * (wide + 30)}px 0` }], {
            duration: 380,
            delay: Math.abs(order.indexOf(id) - lead) * 32,
            easing: "cubic-bezier(0.3, 0.2, 0.1, 1)",
            fill: "both",
          });
      p.at.clear();
      p.ids = [];
      p.held = false;
      setGathered([]);
      setSide(null);
      setArmed(false);
      const sorted = order.filter((id) => ids.includes(id));
      setLeaving({ ids: sorted, side: which });
      const go = () => {
        setLeaving(null);
        setPut({ ids: sorted, side: which });
        waiting.current = {
          timer: window.setTimeout(finish, undoFor),
          finish: () => {
            setGone((g) => new Set([...g, ...sorted]));
            setPut((x) => (x?.ids === sorted ? null : x));
            acts.current[which]?.onAct?.(sorted);
          },
        };
      };
      if (calm()) go();
      else window.setTimeout(go, 300 + sorted.length * 32);
    },
    [finish, undoFor],
  );
  const undo = useCallback(() => {
    clearTimeout(waiting.current?.timer);
    waiting.current = null;
    const ids = put?.ids ?? [];
    setPut(null);
    for (const id of ids) {
      const face = faceOf(id);
      face?.getAnimations().forEach((a) => a.cancel());
      if (face) face.style.translate = "";
    }
    requestAnimationFrame(() => ids[0] && list.current?.querySelector<HTMLElement>(`[data-swipe="${CSS.escape(ids[0])}"] ${MAIN}`)?.focus({ preventScroll: true }));
  }, [put]);

  const press = useCallback(
    (e: React.PointerEvent<HTMLElement>, id: string) => {
      if (e.button !== 0) return;
      dragged.current = false;
      const el = e.currentTarget;
      const p = pull.current;
      const from = { x: e.clientX, y: e.clientY };
      const way = getComputedStyle(el).direction === "rtl" ? -1 : 1;
      let trail: { t: number; x: number }[] = [];
      let lines: { id: string; top: number; bottom: number }[] = [];
      const move = (m: PointerEvent) => {
        if (m.pointerId !== e.pointerId) return;
        const dx = (m.clientX - from.x) * way;
        if (!p.held) {
          // up or down first is the page's own
          if (Math.abs(m.clientY - from.y) > 8 && Math.abs(m.clientY - from.y) > Math.abs(dx)) return end();
          if (Math.abs(dx) < 7) return;
          if (!acts.current[dx > 0 ? "start" : "end"]) return;
          p.held = true;
          setShort(false);
          dragged.current = true;
          if (m.isTrusted) el.setPointerCapture(e.pointerId);
          const all = rows();
          lines = all.map((r) => ({ id: r.dataset.swipe!, top: r.getBoundingClientRect().top, bottom: r.getBoundingClientRect().bottom }));
          p.lead = all.findIndex((r) => r.dataset.swipe === id);
        }
        const now: Side = dx >= 0 ? "start" : "end";
        const action = acts.current[now];
        const wide = el.offsetWidth;
        // the hand has moved down or up: everything it has passed comes too
        const over = lines.findIndex((l) => m.clientY < l.bottom);
        const to = m.clientY < (lines[0]?.top ?? 0) ? 0 : over < 0 ? lines.length - 1 : over;
        const ids = lines.slice(Math.min(p.lead, to), Math.max(p.lead, to) + 1).map((l) => l.id);
        const far = Math.abs(dx) - 7;
        p.x = action ? Math.sign(dx) * (far > wide * 0.62 ? wide * 0.62 + (far - wide * 0.62) * 0.2 : Math.max(0, far)) : dx * 0.08;
        if (ids.join() !== p.ids.join()) {
          p.ids = ids;
          setGathered(ids);
        }
        setSide(action ? now : null);
        setArmed(!!action && far > Math.min(110, wide * 0.27));
        trail = [...trail, { t: m.timeStamp, x: dx }].filter((q) => m.timeStamp - q.t < 90);
        run();
      };
      const end = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
      };
      const cancel = () => {
        end();
        if (p.held) drop();
      };
      const up = (m: PointerEvent) => {
        if (m.pointerId !== e.pointerId) return;
        end();
        if (!p.held) return;
        const now: Side = p.x >= 0 ? "start" : "end";
        const [a, z] = [trail[0], trail[trail.length - 1]];
        const speed = a && z.t > a.t && m.timeStamp - z.t < 60 ? ((z.x - a.x) / (z.t - a.t)) * 1000 : 0;
        const flung = p.ids.length === 1 && Math.abs(speed) > 900 && Math.sign(speed) === Math.sign(p.x);
        if (acts.current[now] && (Math.abs(p.x) > Math.min(110, el.offsetWidth * 0.27) || flung)) act([...p.ids], now);
        else drop();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    },
    [act, drop, run],
  );

  const key = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const main = (e.target as HTMLElement).closest<HTMLElement>(MAIN);
    if (!main || e.metaKey || e.ctrlKey || e.altKey) return;
    const all = rows();
    const i = all.findIndex((r) => r.contains(main));
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    const p = pull.current;
    if (by) {
      const next = all[i + by];
      e.preventDefault();
      if (!next) return;
      if (e.shiftKey) {
        if (!p.ids.length) p.lead = i;
        const to = i + by;
        p.ids = all.slice(Math.min(p.lead, to), Math.max(p.lead, to) + 1).map((r) => r.dataset.swipe!);
        // they stand out a little, to be seen as gathered
        p.x = 66;
        setShort(true);
        setGathered(p.ids);
        setSide("start");
        setArmed(false);
        run();
      } else if (p.ids.length) drop();
      next.querySelector<HTMLElement>(MAIN)?.focus();
      return;
    }
    if (e.key === "Escape" && p.ids.length) {
      e.stopPropagation();
      return drop();
    }
    for (const which of ["start", "end"] as const) {
      const a = acts.current[which];
      if (!a || e.key.toLowerCase() !== a.letter.toLowerCase()) continue;
      e.preventDefault();
      byKey.current = true;
      act(p.ids.length ? [...p.ids] : [all[i].dataset.swipe!], which);
    }
  };
  const byKey = useRef(false);
  useEffect(() => {
    if (put && byKey.current) list.current?.querySelector<HTMLElement>(".moon-swipe-undo")?.focus({ preventScroll: true });
    byKey.current = false;
  }, [put]);

  const hub = useMemo<Hub>(() => ({ start, end, gathered, side, armed, short, leaving, put, gone, press, act, undo, dragged }), [start, end, gathered, side, armed, short, leaving, put, gone, press, act, undo]);
  const said = put ? `${(put.side === "start" ? start : end)?.done} ${put.ids.length}. Undo is available.` : gathered.length > 1 ? `${gathered.length} gathered` : "";
  return (
    <HubContext value={hub}>
      <ul ref={list} aria-label={label} data-slot="moon-swipe-list" data-pulling={side ?? undefined} className={cn("moon-swipe-list", className)} onKeyDown={key} {...props}>
        {children}
      </ul>
      <span role="status" className="sr-only">
        {said}
      </span>
    </HubContext>
  );
}

export type SwipeRowProps = Omit<React.ComponentProps<"li">, "id"> & {
  id: string;
  /** Pressed, and not pulled. */
  onOpen?: () => void;
};

/** One row. Its children are what it shows. */
export function SwipeRow({ id, onOpen, className, children, ...props }: SwipeRowProps) {
  const hub = useContext(HubContext);
  if (!hub) throw new Error("Put SwipeRow inside SwipeList.");
  const { start, end, gathered, side: pulled, armed: far, short, leaving, put, gone, press, act, undo, dragged } = hub;
  const out = !!leaving?.ids.includes(id);
  const n = out ? leaving!.ids.length : gathered.length;
  const on = out || gathered.includes(id);
  const side = out ? leaving!.side : pulled;
  const armed = out || far;
  const away = put?.ids.includes(id);
  const first = put?.ids[0] === id;
  const action = side === "end" ? end : start;
  const done = put && (put.side === "start" ? start : end);
  const over = gone.has(id);
  return (
    <li
      data-swipe={id}
      data-on={on ? "" : undefined}
      data-out={away || over ? (first ? "told" : "") : undefined}
      className={cn("moon-swipe-row", className)}
      {...props}
    >
      {/* under it: what will happen, and to how many */}
      {on && action && (
        <div aria-hidden data-side={side} data-tone={action.tone} data-armed={armed ? "" : undefined} className="moon-swipe-under">
          {action.icon}
          <span>
            {!(short && !out) && action.label}
            {(n > 1 || (short && !out)) && <b>{n}</b>}
          </span>
        </div>
      )}
      <div inert={!!away || over} className="moon-swipe-face" onPointerDown={(e) => press(e, id)} onDragStart={(e) => e.preventDefault()}>
        <button
          type="button"
          data-slot="moon-swipe-main"
          aria-keyshortcuts={[start?.letter, end?.letter].filter(Boolean).join(" ").toUpperCase() || undefined}
          className="moon-swipe-main"
          onClick={() => {
            // letting go is not a press
            if (dragged.current) dragged.current = false;
            else onOpen?.();
          }}
        >
          {children}
        </button>
        <span className="moon-swipe-tools" onPointerDown={(e) => e.stopPropagation()}>
          {([["end", end], ["start", start]] as const).map(
            ([which, a]) =>
              a && (
                <button key={which} type="button" tabIndex={-1} aria-label={a.label} title={`${a.label} (${a.letter.toUpperCase()})`} className="moon-swipe-tool" onClick={() => act([id], which)}>
                  {a.icon}
                </button>
              ),
          )}
        </span>
      </div>
      {away && first && done && (
        <div className="moon-swipe-told">
          <span>
            {done.done} {put.ids.length > 1 ? put.ids.length : ""}
          </span>
          <button type="button" className="moon-swipe-undo moon-target" onClick={undo}>
            <RotateCcw aria-hidden /> Undo
          </button>
        </div>
      )}
    </li>
  );
}
