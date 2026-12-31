"use client";

import { Tabs } from "@base-ui/react/tabs";
import { Plus, X } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./tab-strip.css";

/*
 * Tab strip: what doesn't fit piles up at the ends, like cards.
 *
 * Tabs keep a width that can be read. When there are more than there is room
 * for, the ones that slide past an end stop there and go under their
 * neighbour, and only the edge of each still shows. So you can see how many
 * are out of the way and which way they are, and a coloured mark on an edge
 * says that one isn't saved, or is busy, or wants you.
 *
 * One number says how far along the strip is, and the place of every tab is
 * worked out from it. A wheel, a finger, the arrow keys and a press on an
 * edge all change that number.
 */

/** Room for the pile at each end, in px, however many are in it. */
const PILE = 42;
/** How much of one edge shows, before a tall pile makes it less. */
const EDGE = 7;
const LEAST = 148;
const MOST = 196;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => (a > b ? a : Math.min(b, Math.max(a, v)));
/** How far a tab this deep in the pile stands from the top one. */
const depth = (d: number) => (d <= 0 ? 0 : PILE * (1 - Math.exp((-d * EDGE) / PILE)));

export type TabStripTab = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Not saved, at work, or wants you. It shows on the tab, and on its edge in the pile. */
  status?: "unsaved" | "busy" | "alert";
};

const SAYS = { unsaved: "not saved", busy: "working", alert: "needs you" };

export type TabStripProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** Names the row for a screen reader, such as “Open notes”. */
  label: string;
  tabs: TabStripTab[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Gives each tab a cross. Take the tab out of `tabs` when it is called. */
  onClose?: (id: string) => void;
  /** Lets tabs be moved. Called with the new order. */
  onReorder?: (ids: string[]) => void;
  /** Adds a plus at the end. */
  onAdd?: () => void;
  addLabel?: string;
  /** What the tabs show: TabStripPanel, one for each. */
  children?: React.ReactNode;
};

export function TabStrip({ label, tabs, value: valueProp, defaultValue, onValueChange, onClose, onReorder, onAdd, addLabel = "New tab", className, children, ...props }: TabStripProps) {
  const [own, setOwn] = useState(defaultValue ?? tabs[0]?.id);
  const value = valueProp ?? own;
  const choose = (id: string) => {
    setOwn(id);
    onValueChange?.(id);
  };
  const strip = useRef<HTMLDivElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const move = useRef({ at: 0, goal: 0, speed: 0, frame: 0, last: 0, wide: MOST, room: 0, held: null as { id: string; x: number } | null, slip: new Map<string, number>(), was: new Map<string, number>(), order: "" });
  const list = useRef(tabs);
  list.current = tabs;
  const open = useRef(value);
  open.current = value;
  const hint = useId();
  /** The name beside an edge in the pile. */
  const [flag, setFlag] = useState<{ id: string; x: number } | null>(null);

  const cells = () => new Map([...(strip.current?.querySelectorAll<HTMLElement>("[data-tab]") ?? [])].map((el) => [el.dataset.tab!, el]));

  const draw = useCallback(() => {
    const m = move.current;
    const n = list.current.length;
    const { wide, room } = m;
    const far = Math.max(0, n * wide - room);
    const before = m.at / wide;
    const after = (far - m.at) / wide;
    const middle = (m.at + room / 2) / wide - 0.5;
    const els = cells();
    const rtl = strip.current ? getComputedStyle(strip.current).direction === "rtl" : false;
    list.current.forEach((t, i) => {
      const el = els.get(t.id);
      if (!el) return;
      const free = i * wide - m.at;
      const low = far ? depth(before) - depth(before - i) : 0;
      const high = far ? room - wide - (depth(after) - depth(after - (n - 1 - i))) : Infinity;
      const place = clamp(free, low, Math.max(low, high));
      const x = m.held?.id === t.id ? clamp(m.held.x, 0, Math.max(0, room - wide)) : place + (m.slip.get(t.id) ?? 0);
      el.style.width = `${wide}px`;
      el.style.transform = `translateX(${((rtl ? -1 : 1) * x).toFixed(2)}px)`;
      const under = Math.abs(place - free);
      // the one in the middle lies on top, and towards each end they go under; but the one that is open is never half covered
      el.style.zIndex = String(m.held?.id === t.id ? 999 : t.id === open.current && under < wide * 0.9 ? 400 : 200 - Math.round(Math.abs(i - middle) * 2));
      el.dataset.piled = under > wide * 0.45 ? (free < place ? "before" : "after") : "";
      // with its start under a neighbour a name can't be read, and the end of a word is no name
      el.toggleAttribute("data-half", free > place && under > 24);
      m.was.set(t.id, x);
    });
    if (plus.current) plus.current.style.transform = `translateX(${(rtl ? -1 : 1) * Math.min(n * wide, room)}px)`;
  }, []);

  const run = useCallback(() => {
    const m = move.current;
    if (m.frame) return;
    m.last = performance.now();
    const step = (t: number) => {
      const dt = Math.min(0.032, (t - m.last) / 1000);
      m.last = t;
      const quick = calm();
      const near = quick ? 1 : 1 - Math.exp(-dt * 11);
      m.at += (m.goal - m.at) * near;
      let busy = Math.abs(m.goal - m.at) > 0.3;
      if (!busy) m.at = m.goal;
      for (const [id, s] of m.slip) {
        const next = s * (1 - near);
        if (Math.abs(next) < 0.4) m.slip.delete(id);
        else {
          m.slip.set(id, next);
          busy = true;
        }
      }
      draw();
      m.frame = busy ? requestAnimationFrame(step) : 0;
    };
    m.frame = requestAnimationFrame(step);
  }, [draw]);
  const far = () => Math.max(0, list.current.length * move.current.wide - move.current.room);
  const go = useCallback(
    (to: number, now = false) => {
      const m = move.current;
      m.goal = clamp(to, 0, far());
      if (now) m.at = m.goal;
      setFlag(null);
      run();
    },
    [run],
  );
  /** Brings one tab out of the pile, with a neighbour beside it to show there is more. */
  const reveal = useCallback(
    (id: string) => {
      const m = move.current;
      const i = list.current.findIndex((t) => t.id === id);
      if (i < 0 || !far()) return go(0);
      const left = i * m.wide;
      const air = PILE + m.wide * 0.35;
      if (left - m.goal < air) go(left - air);
      else if (left + m.wide - m.goal > m.room - air) go(left + m.wide - m.room + air);
    },
    [go],
  );

  const order = tabs.map((t) => t.id).join("\n");
  useLayoutEffect(() => {
    const el = strip.current;
    if (!el) return;
    const m = move.current;
    const look = () => {
      m.room = el.clientWidth - (onAdd ? 36 : 0);
      m.wide = clamp(m.room / Math.max(1, list.current.length), Math.min(LEAST, m.room), MOST);
      m.goal = clamp(m.goal, 0, far());
      m.at = clamp(m.at, 0, far());
      draw();
    };
    // added, taken away or moved: each goes on from where it was
    const was = new Map(m.was);
    const first = m.order === "";
    look();
    if (!first && m.order !== order) {
      for (const t of list.current) {
        const old = was.get(t.id);
        const now = m.was.get(t.id);
        if (old !== undefined && now !== undefined && m.held?.id !== t.id && Math.abs(old - now) > 0.5) m.slip.set(t.id, (m.slip.get(t.id) ?? 0) + old - now);
      }
      for (const id of [...m.was.keys()]) if (!list.current.some((t) => t.id === id)) m.was.delete(id);
      draw();
      run();
    }
    m.order = order;
    const o = new ResizeObserver(look);
    o.observe(el);
    return () => o.disconnect();
  }, [order, onAdd, draw, run]);
  const shown = useRef(false);
  useEffect(() => {
    if (!value) return;
    reveal(value);
    if (!shown.current) {
      move.current.at = move.current.goal;
      draw();
    }
    shown.current = true;
  }, [value, reveal, draw, tabs.length]);
  useEffect(() => {
    const m = move.current;
    const el = strip.current;
    // a wheel moves the strip and not the page, as long as there is somewhere to go
    const wheel = (e: WheelEvent) => {
      const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX * (el && getComputedStyle(el).direction === "rtl" ? -1 : 1) : e.deltaY;
      const to = clamp(m.goal + by, 0, far());
      if (to === m.goal) return;
      e.preventDefault();
      m.goal = to;
      setFlag(null);
      run();
    };
    el?.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el?.removeEventListener("wheel", wheel);
      cancelAnimationFrame(m.frame);
      m.frame = 0;
    };
  }, [run]);

  const shut = (id: string) => {
    const i = tabs.findIndex((t) => t.id === id);
    if (id === value) {
      const next = tabs[i + 1] ?? tabs[i - 1];
      if (next) choose(next.id);
    }
    onClose?.(id);
  };
  const shift = (id: string, to: number) => {
    const ids = list.current.map((t) => t.id);
    const from = ids.indexOf(id);
    const at = clamp(to, 0, ids.length - 1);
    if (from < 0 || at === from) return false;
    ids.splice(at, 0, ids.splice(from, 1)[0]);
    onReorder?.(ids);
    return true;
  };

  const press = (e: React.PointerEvent<HTMLElement>, id: string) => {
    if (e.button !== 0) return;
    const m = move.current;
    const el = e.currentTarget;
    const way = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const start = { x: e.clientX, at: m.goal, tab: m.was.get(id) ?? 0 };
    const finger = e.pointerType === "touch";
    /** A finger that waits a moment takes the tab; one that moves at once slides the strip. */
    let taken = !finger;
    const wait = finger && onReorder ? window.setTimeout(() => {
      taken = held = true;
      m.held = { id, x: start.tab };
      el.toggleAttribute("data-taken", true);
      draw();
    }, 320) : 0;
    const still = (t: TouchEvent) => taken && finger && t.preventDefault();
    if (finger) window.addEventListener("touchmove", still, { passive: false });
    let trail = [{ t: e.timeStamp, x: e.clientX }];
    let held = false;
    const drag = (p: PointerEvent) => {
      if (p.pointerId !== e.pointerId) return;
      const dx = (p.clientX - start.x) * way;
      if (!held && Math.abs(dx) < 6) return;
      if (!held) {
        clearTimeout(wait);
        held = true;
        if (p.isTrusted) el.setPointerCapture(e.pointerId);
      }
      // a finger moves the strip; a mouse moves the tab
      if (!taken) {
        trail = [...trail, { t: p.timeStamp, x: p.clientX }].filter((q) => p.timeStamp - q.t < 90);
        m.goal = m.at = clamp(start.at - dx, 0, far());
        return draw();
      }
      if (!onReorder) return;
      m.held = { id, x: start.tab + dx };
      // at either end the strip comes along, so that it can go further than can be seen
      const reach = m.held.x + m.wide / 2;
      if (far() && (reach < m.wide * 0.6 || reach > m.room - m.wide * 0.6)) {
        m.goal = clamp(m.goal + (reach < m.wide ? -1 : 1) * m.wide * 0.5, 0, far());
        run();
      }
      const i = Math.round((clamp(m.held.x, 0, m.room - m.wide) + m.at) / m.wide);
      if (!shift(id, i)) draw();
    };
    const drop = (p: PointerEvent) => {
      if (p.pointerId !== e.pointerId) return;
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      window.removeEventListener("touchmove", still);
      clearTimeout(wait);
      el.toggleAttribute("data-taken", false);
      if (!held) return;
      if (!taken) {
        const [a, z] = [trail[0], trail[trail.length - 1]];
        const speed = z.t > a.t ? ((a.x - z.x) / (z.t - a.t)) * way : 0;
        go(m.goal + speed * 260);
      } else if (m.held) {
        const x = m.was.get(id) ?? 0;
        m.held = null;
        draw();
        m.slip.set(id, x - (m.was.get(id) ?? 0));
        run();
      }
      // letting go is not a press
      const hush = (c: MouseEvent) => (c.stopPropagation(), c.preventDefault());
      el.addEventListener("click", hush, { capture: true, once: true });
      window.setTimeout(() => el.removeEventListener("click", hush, { capture: true }), 0);
    };
    window.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
  };

  return (
    <Tabs.Root value={value} onValueChange={(v) => choose(v as string)} data-slot="moon-strip" className={cn("moon-strip", className)} {...props}>
      <div className="moon-strip-row">
        <Tabs.List
          ref={strip}
          aria-label={label}
          className="moon-strip-list"
          onPointerLeave={() => setFlag(null)}
          onFocus={(e) => {
            const id = (e.target as HTMLElement).closest<HTMLElement>("[data-tab]")?.dataset.tab;
            if (id && (e.target as HTMLElement).matches(":focus-visible")) reveal(id);
          }}
        >
          {tabs.map((t, i) => (
            <div
              key={t.id}
              data-tab={t.id}
              data-status={t.status}
              data-on={t.id === value ? "" : undefined}
              className="moon-strip-cell"
              onPointerDown={(e) => press(e, t.id)}
              onPointerEnter={(e) => {
                const el = e.currentTarget;
                if (e.pointerType === "touch" || !el.dataset.piled) return setFlag(null);
                const b = el.getBoundingClientRect();
                const o = strip.current!.getBoundingClientRect();
                setFlag({ id: t.id, x: el.dataset.piled === "before" ? b.left - o.left : b.right - o.left });
              }}
              // the middle button shuts it, as in a browser
              onAuxClick={(e) => e.button === 1 && onClose && shut(t.id)}
            >
              <Tabs.Tab
                value={t.id}
                aria-describedby={onClose || onReorder ? hint : undefined}
                className="moon-strip-tab"
                onKeyDown={(e) => {
                  if (onClose && (e.key === "Delete" || e.key === "Backspace")) {
                    e.preventDefault();
                    shut(t.id);
                    const next = tabs[i + 1] ?? tabs[i - 1];
                    requestAnimationFrame(() => next && cells().get(next.id)?.querySelector<HTMLElement>("[role=tab]")?.focus());
                  } else if (onReorder && e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
                    e.preventDefault();
                    e.stopPropagation();
                    const by = (e.key === "ArrowRight" ? 1 : -1) * (getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1);
                    if (shift(t.id, i + by)) requestAnimationFrame(() => (reveal(t.id), cells().get(t.id)?.querySelector<HTMLElement>("[role=tab]")?.focus()));
                  }
                }}
              >
                {t.icon && <span className="moon-strip-icon">{t.icon}</span>}
                <span className="moon-strip-label">{t.label}</span>
                {t.status && (
                  <span className="moon-strip-dot">
                    <span className="sr-only">, {SAYS[t.status]}</span>
                  </span>
                )}
              </Tabs.Tab>
              {onClose && (
                <button type="button" tabIndex={-1} aria-hidden className="moon-strip-shut" onPointerDown={(e) => e.stopPropagation()} onClick={() => shut(t.id)}>
                  <X />
                </button>
              )}
            </div>
          ))}
          {flag && (
            <span aria-hidden className="moon-strip-flag" style={{ left: `clamp(0px, ${flag.x}px, calc(100% - 20px))` }} data-end={flag.x > (strip.current?.clientWidth ?? 0) / 2 ? "" : undefined}>
              {tabs.find((t) => t.id === flag.id)?.label}
            </span>
          )}
        </Tabs.List>
        {onAdd && (
          <button ref={plus} type="button" aria-label={addLabel} className="moon-strip-add moon-target" onClick={onAdd}>
            <Plus aria-hidden />
          </button>
        )}
      </div>
      <span id={hint} hidden>
        {[onClose && "Delete shuts it.", onReorder && "Alt and an arrow key move it."].filter(Boolean).join(" ")}
      </span>
      {children}
    </Tabs.Root>
  );
}

/** What one tab shows. */
export function TabStripPanel({ className, ...props }: React.ComponentProps<typeof Tabs.Panel>) {
  return <Tabs.Panel data-slot="moon-strip-panel" className={cn("moon-strip-panel", className as string)} {...props} />;
}
