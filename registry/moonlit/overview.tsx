"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./overview.css";

/*
 * Overview: a step back from the page, and there are all of them.
 *
 * A full-screen menu covers the page with a list of names. This one walks
 * backwards: the page you are on gets smaller, and the others are lying round
 * it, just as they are and just where you left them. You see where you are and
 * what each of the others is. Walk up to one, and that is the page you are on.
 */

export type OverviewPage = {
  id: string;
  label: string;
  /** The page itself. It is given the whole room when you are on it. */
  page: React.ReactNode;
};
export type OverviewProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  pages: OverviewPage[];
  /** The page you are on. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Stepped back. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How many side by side. Otherwise, whatever makes them largest. */
  columns?: number;
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
type View = { x: number; y: number; k: number };

export function Overview({ pages, value: valueProp, defaultValue, onValueChange, open: openProp, defaultOpen = false, onOpenChange, columns, className, ...props }: OverviewProps) {
  const [ownValue, setOwnValue] = useState(defaultValue ?? pages[0]?.id);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const value = valueProp ?? ownValue;
  const open = openProp ?? ownOpen;
  const box = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  /** Where the eye is now, and where it is going. */
  const eye = useRef<{ now: View | null; frame: number }>({ now: null, frame: 0 });
  /** Between here and there every page has to be drawn; at rest on one, only that one. */
  const [moving, setMoving] = useState(false);
  const id = useId();

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const look = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    look();
    const o = new ResizeObserver(look);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  /* ---- where the pages lie, in their own full size ---- */
  const { w, h } = size;
  const n = pages.length;
  /** Room for the names, in pixels of the screen, whatever the size of the pages. */
  const NAME = 30, AIR = w < 520 ? 14 : 24;
  const fit = (cols: number) => {
    const rows = Math.ceil(n / cols);
    return Math.min((w - AIR * (cols + 1)) / (cols * w), (h - AIR - rows * (NAME + AIR)) / (rows * h));
  };
  let cols = columns ?? 1;
  if (!columns && w && h) for (let c = 2; c <= n; c++) if (fit(c) > fit(cols)) cols = c;
  const rows = Math.ceil(n / cols);
  const k = w && h ? Math.max(0.05, fit(cols)) : 0.3;
  const [gapX, gapY] = [AIR / k, (AIR + NAME) / k];
  const spot = (i: number) => ({ x: (i % cols) * (w + gapX), y: Math.floor(i / cols) * (h + gapY) });
  const all = { w: cols * w + (cols - 1) * gapX, h: rows * h + (rows - 1) * gapY + NAME / k };
  const here = Math.max(0, pages.findIndex((p) => p.id === value));

  const draw = useCallback((v: View) => {
    eye.current.now = v;
    const el = table.current;
    if (!el) return;
    el.style.transform = `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px) scale(${v.k.toFixed(5)})`;
    // edges and names are drawn for the eye, not for the page
    el.style.setProperty("--moon-over-k", v.k.toFixed(5));
  }, []);
  const at = spot(here);
  const to: View = open ? { k, x: (w - all.w * k) / 2, y: (h - all.h * k) / 2 } : { k: 1, x: -at.x, y: -at.y };
  const key = `${to.x.toFixed(1)} ${to.y.toFixed(1)} ${to.k.toFixed(4)}`;
  const was = useRef("");
  useLayoutEffect(() => {
    if (!w || !h) return;
    const e = eye.current;
    cancelAnimationFrame(e.frame);
    const sized = was.current !== `${w} ${h}`;
    was.current = `${w} ${h}`;
    // the first time, and when the window changes, it is simply there
    if (!e.now || sized || calm()) {
      draw(to);
      return setMoving(false);
    }
    setMoving(true);
    const from = e.now;
    const t0 = performance.now();
    const long = 560 + 160 * Math.min(1, Math.abs(Math.log(to.k / from.k)));
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / long);
      // a soft start, and a long rest: it is a walk, not a jump
      const s = p < 0.22 ? 2.35 * p * p : 1 - (1 - p) ** 4 * 2.3946;
      // the size changes evenly to the eye, and the place follows from the size, so the page goes in a straight line
      const size = Math.exp(Math.log(from.k) + (Math.log(to.k) - Math.log(from.k)) * s);
      const q = Math.abs(to.k - from.k) < 1e-6 ? s : (size - from.k) / (to.k - from.k);
      draw(p >= 1 ? to : { k: size, x: from.x + (to.x - from.x) * q, y: from.y + (to.y - from.y) * q });
      if (p < 1) e.frame = requestAnimationFrame(step);
      else setMoving(false);
    };
    e.frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(e.frame);
    // the way there is made of the numbers in the key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, w, h, draw]);

  const change = (next: boolean) => {
    ours.current = true;
    setOwnOpen(next);
    onOpenChange?.(next);
  };
  const go = (next: string) => {
    if (next !== value) {
      setOwnValue(next);
      onValueChange?.(next);
    }
    change(false);
  };

  // stepping back puts the keys on the page you came from, stepping up puts them in the page
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const before = useRef(open);
  /** It was done from in here, so the focus is ours to place. A button that is switched off lets go of it at once. */
  const ours = useRef(false);
  useEffect(() => {
    if (before.current === open) return;
    before.current = open;
    if (open) buttons.current[here]?.focus({ preventScroll: true });
    else if (ours.current || box.current?.contains(document.activeElement)) document.getElementById(`${id}${here}`)?.focus({ preventScroll: true });
    ours.current = false;
  }, [open, here, id]);

  return (
    <div
      ref={box}
      data-slot="moon-over"
      data-open={open ? "" : undefined}
      data-tight={w * k < 150 ? "" : undefined}
      className={cn("moon-over", className)}
      onKeyDown={(e) => {
        if (!open) return;
        const i = buttons.current.indexOf(document.activeElement as HTMLButtonElement);
        const side = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
        const next = { ArrowRight: i + side, ArrowLeft: i - side, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: n - 1 }[e.key];
        if (e.key === "Escape") change(false);
        else if (next !== undefined && i >= 0) buttons.current[Math.min(n - 1, Math.max(0, next))]?.focus({ preventScroll: true });
        else return;
        e.preventDefault();
      }}
      {...props}
    >
      <div ref={table} role={open ? "navigation" : undefined} aria-label={open ? "All the pages" : undefined} className="moon-over-table" style={{ width: all.w, height: all.h }}>
        {pages.map((p, i) => {
          const s = spot(i);
          const on = i === here;
          return (
            <div key={p.id} data-here={on ? "" : undefined} className="moon-over-place" style={{ left: s.x, top: s.y, width: w, height: h, visibility: open || moving || on ? undefined : "hidden" }}>
              <div id={`${id}${i}`} tabIndex={-1} role="group" aria-label={p.label} inert={open || !on} className="moon-over-page">
                {p.page}
              </div>
              {(open || moving) && (
                <button
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  type="button"
                  disabled={!open}
                  tabIndex={on ? 0 : -1}
                  aria-current={on ? "page" : undefined}
                  className="moon-over-go"
                  onClick={() => go(p.id)}
                >
                  <span className="moon-over-name">
                    {p.label}
                    {on && <span>You are here</span>}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
