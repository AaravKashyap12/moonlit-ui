"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./radial-menu.css";

/*
 * Radial menu: hold to look, flick if you know.
 *
 * Press and hold and a ring opens round the pointer. Move towards something
 * and let go. After a few times the hand knows that undo is to the left, and
 * then there is no need to look: press, flick left, let go, and the ring never
 * opens. Either way it leaves a stroke of ink with the name of what it did at
 * the end, so the slow way teaches the quick one.
 *
 * What counts is the direction, not the distance, so there is nothing to aim
 * at. Measured from where the press began, each choice is as wide as you like.
 */

export type RadialItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  /** It is on, such as the tool in use. */
  active?: boolean;
};

export type RadialMenuProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  /** Names the menu, such as “Drawing tools”. */
  label: string;
  /** Four to eight, from the top and clockwise. */
  items: RadialItem[];
  onSelect?: (id: string) => void;
  /** Open in the middle of the area, for a button elsewhere. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How long to hold before the ring opens, in ms. */
  hold?: number;
};

const INNER = 45;
const OUTER = 110;
/** Nearer than this to the start, nothing is chosen. */
const DEAD = 24;
/** The disc in the middle that holds the name. */
const HUB = 38;
const EDGE = OUTER + 8;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
type Point = { x: number; y: number };

/** One piece of the ring. Its corners come from a stroke with round joins, so it is drawn a little small. */
function piece(i: number, n: number) {
  const inset = 5;
  const gap = 1.75 + inset;
  const [r1, r2] = [INNER + inset, OUTER - inset];
  const mid = (i / n) * 2 * Math.PI - Math.PI / 2;
  const half = Math.PI / n;
  const at = (r: number, side: number) => {
    const a = mid + side * (half - Math.asin(gap / r));
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  };
  return `M${at(r1, -1)}L${at(r2, -1)}A${r2} ${r2} 0 0 1 ${at(r2, 1)}L${at(r1, 1)}A${r1} ${r1} 0 0 0 ${at(r1, -1)}Z`;
}

/** Put what the menu works on inside. Right-press or hold on it, or use the menu key. */
export function RadialMenu({ label, items, onSelect, open: openProp, onOpenChange, hold = 230, className, children, onKeyDown, ...props }: RadialMenuProps) {
  const area = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGPolylineElement>(null);
  const [at, setAt] = useState<Point | null>(null);
  /** Pressed and let go without moving: the ring stays, and is used by clicking or by keys. */
  const [stay, setStay] = useState(false);
  const [aim, setAim] = useState<number | null>(null);
  const [echo, setEcho] = useState<{ key: number; from: Point; to: Point; points: string; item: RadialItem } | null>(null);
  const back = useRef<HTMLElement | null>(null);
  const id = useId();
  const count = items.length;
  const now = useRef({ items, onSelect, onOpenChange });
  now.current = { items, onSelect, onOpenChange };

  const shut = useCallback(() => {
    setAt(null);
    setStay(false);
    setAim(null);
    now.current.onOpenChange?.(false);
  }, []);
  /** The keyboard goes back to where it was, or if it was nowhere, to what the menu works on. */
  const home = () => {
    const to = back.current && back.current !== document.body && back.current.isConnected ? back.current : area.current;
    to?.focus({ preventScroll: true });
  };
  /** Where the ring can stand and still be seen whole. */
  const fit = (p: Point): Point => {
    const el = area.current!;
    return { x: clamp(p.x, EDGE, el.clientWidth - EDGE), y: clamp(p.y, EDGE, el.clientHeight - EDGE) };
  };
  const pick = useCallback((i: number, from: Point, to: Point, points?: string) => {
    const item = now.current.items[i];
    if (!item || item.disabled) return;
    item.onSelect?.();
    now.current.onSelect?.(item.id);
    setEcho({ key: performance.now(), from, to, points: points ?? `${from.x},${from.y} ${to.x},${to.y}`, item });
  }, []);
  useEffect(() => {
    if (!echo) return;
    const t = window.setTimeout(() => setEcho(null), 1250);
    return () => clearTimeout(t);
  }, [echo]);

  /** The choice in this direction, or null when still in the middle. */
  const toward = useCallback((dx: number, dy: number) => (Math.hypot(dx, dy) < DEAD ? null : ((Math.round(((Math.atan2(dy, dx) + Math.PI / 2) / (2 * Math.PI)) * count) % count) + count) % count), [count]);
  const ahead = useCallback(
    (i: number, p: Point, r = 78): Point => {
      const a = (i / count) * 2 * Math.PI - Math.PI / 2;
      return { x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) };
    },
    [count],
  );

  /** Opens and stays, for keys and for a plain press. */
  const openAt = useCallback((p: Point, first: number | null) => {
    back.current = document.activeElement as HTMLElement | null;
    setEcho(null);
    setAt(fit(p));
    setStay(true);
    setAim(first);
    now.current.onOpenChange?.(true);
  }, []);
  useEffect(() => {
    if (openProp === undefined || !area.current) return;
    if (openProp && !at) openAt({ x: area.current.clientWidth / 2, y: area.current.clientHeight / 2 }, 0);
    else if (!openProp && at) shut();
    // it answers to the prop, not to its own opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openProp]);
  useLayoutEffect(() => {
    if (stay) ring.current?.querySelector<HTMLElement>(`[data-i="${aim ?? 0}"]`)?.focus({ preventScroll: true });
  }, [stay, aim]);

  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const press = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = area.current;
    if (!el || (e.target as Element).closest("[data-slot='moon-radial-ring']")) return;
    if (stay) return shut();
    const right = e.button === 2 || (e.button === 0 && e.ctrlKey && e.pointerType === "mouse");
    if (!right && e.button !== 0) return;
    const o = el.getBoundingClientRect();
    // it may be drawn larger or smaller than it is
    const zoom = o.width / el.offsetWidth || 1;
    const local = (p: { clientX: number; clientY: number }): Point => ({ x: (p.clientX - o.left) / zoom - el.clientLeft, y: (p.clientY - o.top) / zoom - el.clientTop });
    const start = local(e);
    const target = e.target as Element;
    const pointer = e.pointerId;
    let ours = right;
    let shown: Point | null = null;
    let last = start;
    let points = [start];
    let timer = 0;

    if (right) {
      e.preventDefault();
      e.stopPropagation();
    }
    const show = () => {
      if (!ours) {
        // held still: the press was for the menu after all, and not for what is under it
        ours = true;
        target.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: pointer }));
      }
      try {
        el.setPointerCapture(pointer);
      } catch {}
      shown = fit(start);
      setEcho(null);
      setAt(shown);
      setAim(toward(last.x - start.x, last.y - start.y));
      now.current.onOpenChange?.(true);
    };
    timer = window.setTimeout(show, right ? hold : hold + 130);
    const move = (m: PointerEvent) => {
      if (m.pointerId !== pointer) return;
      const p = local(m);
      const far = Math.hypot(p.x - start.x, p.y - start.y);
      if (!ours) {
        if (far > 7) end();
        return;
      }
      m.preventDefault();
      if (!shown && Math.hypot(p.x - last.x, p.y - last.y) > 3) {
        // still on the way: only somebody who stops to think is shown the ring
        clearTimeout(timer);
        timer = window.setTimeout(show, hold);
      }
      last = p;
      points = [...points, p].slice(-60);
      setAim(toward(p.x - start.x, p.y - start.y));
      if (trail.current) {
        const from = shown ?? start;
        // with the ring open it sets out from the rim of the middle, where the name is
        const [a, b] = [HUB / Math.max(1, far), Math.min(1, (OUTER - 4) / Math.max(1, far))];
        const line = [a, b].map((k) => `${from.x + (p.x - start.x) * k},${from.y + (p.y - start.y) * k}`).join(" ");
        trail.current.setAttribute("points", shown ? (far > HUB + 3 ? line : "") : points.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" "));
      }
    };
    const end = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("touchmove", still);
      trail.current?.setAttribute("points", "");
      stop.current = null;
    };
    const cancel = (c: PointerEvent) => {
      if (c.pointerId !== pointer || !c.isTrusted) return;
      end();
      if (shown) shut();
    };
    const up = (m: PointerEvent) => {
      if (m.pointerId !== pointer) return;
      const p = local(m);
      const i = ours ? toward(p.x - start.x, p.y - start.y) : null;
      end();
      if (!ours) return;
      if (i === null) {
        // a press and nothing more: leave the ring there to be clicked
        if (shown || right) openAt(start, null);
        return;
      }
      const from = shown ?? start;
      pick(i, from, shown ? ahead(i, from) : p, shown ? undefined : points.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" "));
      shut();
    };
    const key = (k: KeyboardEvent) => {
      if (k.key !== "Escape") return;
      end();
      shut();
    };
    /** The page must not scroll away under a finger that is choosing. */
    const still = (t: TouchEvent) => ours && t.preventDefault();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    window.addEventListener("touchmove", still, { passive: false });
    stop.current = end;
  };

  const choose = (i: number) => {
    if (!at || items[i].disabled) return;
    pick(i, at, ahead(i, at));
    shut();
    home();
  };
  const named = aim === null ? null : items[aim];
  return (
    <div
      ref={area}
      data-slot="moon-radial"
      tabIndex={-1}
      className={cn("moon-radial", className)}
      onPointerDownCapture={press}
      onContextMenu={(e) => {
        e.preventDefault();
        // the menu key and Shift F10 arrive here without a press
        if (at || stop.current || e.button === 2 || (e.nativeEvent as PointerEvent).pointerType === "touch") return;
        const el = area.current!;
        openAt({ x: el.clientWidth / 2, y: el.clientHeight / 2 }, 0);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || stay || !(e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey))) return;
        e.preventDefault();
        const el = area.current!;
        openAt({ x: el.clientWidth / 2, y: el.clientHeight / 2 }, 0);
      }}
      {...props}
    >
      {children}
      <svg aria-hidden className="moon-radial-ink">
        <polyline ref={trail} />
      </svg>
      {at && (
        <div
          ref={ring}
          id={id}
          role="menu"
          aria-label={label}
          data-slot="moon-radial-ring"
          data-stay={stay ? "" : undefined}
          className="moon-radial-ring"
          style={{ left: at.x, top: at.y }}
          onPointerLeave={() => stay && setAim(null)}
          onBlur={(e) => stay && !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget && shut()}
          onKeyDown={(e) => {
            e.stopPropagation();
            const i = aim ?? 0;
            const digit = Number(e.key);
            if (e.key === "Escape" || e.key === "Tab") {
              shut();
              home();
            } else if (e.key === "ArrowRight" || e.key === "ArrowDown") setAim((i + 1) % count);
            else if (e.key === "ArrowLeft" || e.key === "ArrowUp") setAim((i - 1 + count) % count);
            else if (e.key === "Home") setAim(0);
            else if (e.key === "End") setAim(count - 1);
            else if (digit >= 1 && digit <= count) choose(digit - 1);
            else return;
            e.preventDefault();
          }}
        >
          <svg aria-hidden viewBox={`${-OUTER} ${-OUTER} ${OUTER * 2} ${OUTER * 2}`} className="moon-radial-pieces">
            <circle r={HUB} />
            {items.map((item, i) => (
              <path key={item.id} d={piece(i, count)} data-aim={aim === i && !item.disabled ? "" : undefined} data-off={item.disabled ? "" : undefined} />
            ))}
          </svg>
          {items.map((item, i) => {
            const p = ahead(i, { x: 0, y: 0 }, (INNER + OUTER) / 2);
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                tabIndex={-1}
                data-i={i}
                data-aim={aim === i && !item.disabled ? "" : undefined}
                aria-label={item.active ? `${item.label}, on` : item.label}
                aria-disabled={item.disabled || undefined}
                className="moon-radial-item"
                style={{ translate: `calc(${p.x.toFixed(2)}px - 50%) calc(${p.y.toFixed(2)}px - 50%)` }}
                onPointerEnter={() => stay && setAim(i)}
                onClick={() => choose(i)}
              >
                {item.icon}
                {item.active && <span className="moon-radial-on" />}
              </button>
            );
          })}
          <span aria-hidden className="moon-radial-name" data-off={named?.disabled ? "" : undefined}>
            {named?.label ?? ""}
          </span>
        </div>
      )}
      {echo && (
        <div key={echo.key} aria-hidden className="moon-radial-echo">
          <svg>
            <polyline points={echo.points} pathLength={1} />
            <circle cx={echo.from.x} cy={echo.from.y} r="4" />
          </svg>
          <Said at={echo.to} from={echo.from} area={area}>
            {echo.item.icon}
            {echo.item.label}
          </Said>
        </div>
      )}
      <span role="status" className="sr-only">
        {echo ? echo.item.label : ""}
      </span>
    </div>
  );
}

/** The name at the end of the stroke, kept inside the area. */
function Said({ at, from, area, children }: { at: Point; from: Point; area: React.RefObject<HTMLDivElement | null>; children: React.ReactNode }) {
  const el = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = area.current;
    const me = el.current;
    if (!box || !me) return;
    const [w, h] = [me.offsetWidth, me.offsetHeight];
    const far = Math.hypot(at.x - from.x, at.y - from.y) || 1;
    const [ux, uy] = [(at.x - from.x) / far, (at.y - from.y) / far];
    me.style.left = `${clamp(at.x + ux * (w / 2 + 9) - w / 2, 6, box.clientWidth - w - 6)}px`;
    me.style.top = `${clamp(at.y + uy * (h / 2 + 9) - h / 2, 6, box.clientHeight - h - 6)}px`;
    if (!calm()) me.animate([{ opacity: 0, translate: `${-ux * 8}px ${-uy * 8}px` }, { opacity: 1, translate: "0 0" }], { duration: 300, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" });
  }, [at, from, area]);
  return (
    <span ref={el} className="moon-radial-said">
      {children}
    </span>
  );
}
