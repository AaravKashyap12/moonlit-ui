"use client";

import { Maximize, Minus, Plus } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./canvas.css";

/*
 * Canvas: the edge of the screen says what is past it.
 *
 * On a large sheet you are soon looking at nothing, with no idea which way to
 * go. So everything that is out of sight keeps its name at the edge, on the
 * side it lies, with an arrow and how many screens away it is. Press the name
 * and you are taken there. Things that lie the same way share one.
 */

type View = { x: number; y: number; zoom: number };
type Item = { id: string; label: string; x: number; y: number; el: HTMLElement };
type Mark = { key: string; label: string; says: string; left: number; top: number; w: number; end: boolean; angle: number; ids: string[] };

const MIN = 0.2;
const MAX = 2.5;
const AIR = 34;
/** How tall a name at the edge is, as in the stylesheet. */
const TALL = 30;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const wide = new Map<string, number>();
let pen: CanvasRenderingContext2D | null = null;
/** How long some words are at the size of a name at the edge. */
function measure(el: HTMLElement, words: string) {
  const known = wide.get(words);
  if (known) return known;
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return words.length * 7;
  pen.font = `530 12.5px ${getComputedStyle(el).fontFamily}`;
  const w = Math.ceil(pen.measureText(words).width);
  if (document.fonts.status === "loaded") wide.set(words, w);
  return w;
}

const CanvasContext = createContext<{ add: (item: Item) => () => void } | null>(null);

export type CanvasProps = React.ComponentProps<"div"> & {
  /** Names it for a screen reader, such as “Plan for the book”. */
  label: string;
  /** What is in the middle to begin with, and how large. Without it, everything is shown. */
  defaultView?: View;
  /** The buttons for size. */
  controls?: boolean;
};

export function Canvas({ label, defaultView, controls = true, className, children, onKeyDown, ...props }: CanvasProps) {
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, Item>());
  /** The point of the sheet in the middle of the screen, and the zoom. */
  const now = useRef<View>({ x: 0, y: 0, zoom: 1, ...defaultView });
  const goal = useRef<View>({ ...now.current });
  const loop = useRef(0);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [zoom, setZoom] = useState(now.current.zoom);

  const rectOf = (i: Item) => ({ x: i.x, y: i.y, w: i.el.offsetWidth, h: i.el.offsetHeight });

  /** Names for what can’t be seen, each where a line from the middle to it leaves the screen. */
  const look = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const { x, y, zoom: z } = now.current;
    const [W, H] = [el.clientWidth, el.clientHeight];
    const out: { item: Item; sx: number; sy: number; px: number; py: number; far: number }[] = [];
    for (const item of items.current.values()) {
      const r = rectOf(item);
      const [l, t] = [(r.x - x) * z + W / 2, (r.y - y) * z + H / 2];
      if (l < W - 12 && l + r.w * z > 12 && t < H - 12 && t + r.h * z > 12) continue;
      const [cx, cy] = [l + (r.w * z) / 2 - W / 2, t + (r.h * z) / 2 - H / 2];
      const k = Math.min((W / 2 - AIR) / Math.abs(cx || 1), (H / 2 - 24) / Math.abs(cy || 1));
      out.push({ item, sx: cx, sy: cy, px: W / 2 + cx * k, py: H / 2 + cy * k, far: Math.max(Math.abs(cx) / W, Math.abs(cy) / H) });
    }
    out.sort((a, b) => a.far - b.far);
    let groups = out.map((o) => [o]);
    const tools = el.querySelector<HTMLElement>(".moon-canvas-tools");
    /** Where each name goes, kept inside the screen and off the buttons. */
    const place = (g: typeof out) => {
      const a = g[0];
      const label = g.length > 1 ? `${a.item.label} and ${g.length - 1} more` : a.item.label;
      const screens = Math.round(a.far);
      const says = screens > 1 ? `${screens} screens` : "";
      const angle = Math.atan2(a.sy, a.sx);
      const w = Math.min(290, W * 0.66, 38 + measure(el, label) + (says ? 7 + measure(el, says) : 0));
      const side = Math.cos(angle) > 0.35 ? 1 : Math.cos(angle) < -0.35 ? -1 : 0;
      const left = clamp(side > 0 ? a.px - w + 26 : side < 0 ? a.px - 26 : a.px - w / 2, 8, Math.max(8, W - w - 8));
      const top = clamp(a.py - TALL / 2, 8, H - TALL - 8);
      return { key: a.item.id, ids: g.map((o) => o.item.id), label, says, angle, left, top, w, end: side > 0 };
    };
    const over = (a: { left: number; top: number; w: number }, b: typeof a, tall = TALL) =>
      a.left < b.left + b.w + 6 && b.left < a.left + a.w + 6 && a.top < b.top + tall + 6 && b.top < a.top + TALL + 6;
    // those that would touch, and lie much the same way, share one name
    for (let again = true; again; ) {
      again = false;
      const at = groups.map(place);
      for (let i = 0; i < at.length && !again; i++)
        for (let j = i + 1; j < at.length && !again; j++)
          if (over(at[i], at[j]) && Math.cos(at[i].angle - at[j].angle) > 0.5) {
            groups = groups.map((g, n) => (n === i ? [...g, ...groups[j]].sort((a, b) => a.far - b.far) : g)).filter((_, n) => n !== j);
            again = true;
          }
    }
    // the rest make room for each other, towards the middle
    const put: Mark[] = [];
    for (const m of groups.map(place)) {
      const inwards = m.top + TALL / 2 > H / 2 ? -1 : 1;
      const held = tools ? [{ left: tools.offsetLeft, top: tools.offsetTop, w: tools.offsetWidth, tall: tools.offsetHeight }] : [];
      for (let n = 0; n < 8; n++) {
        const hit = [...held, ...put.map((q) => ({ ...q, tall: TALL }))].find((q) => over(m, q, q.tall));
        if (!hit) break;
        m.top = inwards < 0 ? hit.top - TALL - 7 : hit.top + hit.tall + 7;
      }
      put.push(m);
    }
    setMarks(put);
  }, []);

  const draw = useCallback(() => {
    const el = box.current;
    if (!el || !sheet.current) return;
    const { x, y, zoom: z } = now.current;
    const [tx, ty] = [el.clientWidth / 2 - x * z, el.clientHeight / 2 - y * z];
    sheet.current.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${z.toFixed(4)})`;
    // the dots go with it, and thin out rather than crowd
    const gap = 24 * z * (z < 0.55 ? 2 : 1) * (z < 0.28 ? 2 : 1);
    el.style.setProperty("--moon-canvas-gap", `${gap.toFixed(2)}px`);
    el.style.setProperty("--moon-canvas-at", `${tx.toFixed(1)}px ${ty.toFixed(1)}px`);
    look();
    setZoom(z);
  }, [look]);

  const run = useCallback(
    (slow = 78) => {
      cancelAnimationFrame(loop.current);
      if (calm()) {
        now.current = { ...goal.current };
        return draw();
      }
      let last = performance.now();
      const step = (t: number) => {
        const near = 1 - Math.exp(-Math.min(40, t - last) / slow);
        last = t;
        const [n, g] = [now.current, goal.current];
        const z = Math.exp(Math.log(n.zoom) + (Math.log(g.zoom) - Math.log(n.zoom)) * near);
        now.current = { x: n.x + (g.x - n.x) * near, y: n.y + (g.y - n.y) * near, zoom: z };
        const there = Math.abs(g.x - n.x) * z < 0.4 && Math.abs(g.y - n.y) * z < 0.4 && Math.abs(g.zoom / n.zoom - 1) < 0.002;
        if (there) now.current = { ...g };
        draw();
        if (!there) loop.current = requestAnimationFrame(step);
      };
      loop.current = requestAnimationFrame(step);
    },
    [draw],
  );
  useEffect(() => () => cancelAnimationFrame(loop.current), []);

  const show = useCallback(
    (ids: string[] | null, at = false) => {
      const el = box.current;
      const some = [...items.current.values()].filter((i) => !ids || ids.includes(i.id)).map(rectOf);
      if (!el || !some.length) return;
      const l = Math.min(...some.map((r) => r.x)), t = Math.min(...some.map((r) => r.y));
      const r = Math.max(...some.map((s) => s.x + s.w)), b = Math.max(...some.map((s) => s.y + s.h));
      const fits = Math.min((el.clientWidth - 72) / (r - l), (el.clientHeight - 72) / (b - t));
      goal.current = { x: (l + r) / 2, y: (t + b) / 2, zoom: ids ? clamp(Math.min(fits, Math.max(now.current.zoom, 0.8)), MIN, 1.25) : clamp(fits, MIN, 1) };
      if (at) {
        now.current = { ...goal.current };
        draw();
      } else run(ids ? 115 : 100);
    },
    [draw, run],
  );
  const scale = (by: number, at?: { x: number; y: number }, quick = false) => {
    const el = box.current!;
    const g = goal.current;
    const z = clamp(g.zoom * by, MIN, MAX);
    // what is under the pointer stays under it
    const [dx, dy] = at ? [at.x - el.clientWidth / 2, at.y - el.clientHeight / 2] : [0, 0];
    goal.current = { x: g.x + dx / g.zoom - dx / z, y: g.y + dy / g.zoom - dy / z, zoom: z };
    if (quick) {
      cancelAnimationFrame(loop.current);
      now.current = { ...goal.current };
      draw();
    } else run();
  };

  const first = useRef(true);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (first.current && !defaultView) show(null, true);
    first.current = false;
    draw();
    const o = new ResizeObserver(draw);
    o.observe(el);
    return () => o.disconnect();
    // the view is the reader’s after the first time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw, show]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const o = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) return scale(Math.exp(-e.deltaY * 0.0075), { x: e.clientX - o.left, y: e.clientY - o.top }, true);
      const lines = e.deltaMode === 1 ? 18 : 1;
      const z = now.current.zoom;
      cancelAnimationFrame(loop.current);
      goal.current = { ...now.current, x: now.current.x + (e.deltaX * lines) / z, y: now.current.y + (e.deltaY * lines) / z };
      now.current = { ...goal.current };
      draw();
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw]);

  const hands = useRef(new Map<number, { x: number; y: number }>());
  const trail = useRef<{ t: number; x: number; y: number }[]>([]);
  const press = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("button, a, input, textarea, select, [contenteditable], [data-canvas-hold]")) return;
    const el = box.current!;
    hands.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (hands.current.size > 1) return;
    cancelAnimationFrame(loop.current);
    trail.current = [];
    el.toggleAttribute("data-held", true);
    const move = (m: PointerEvent) => {
      const old = hands.current.get(m.pointerId);
      if (!old) return;
      const all = [...hands.current.values()];
      const z = now.current.zoom;
      if (all.length === 2) {
        // two fingers: the sheet stays under both
        const o = el.getBoundingClientRect();
        const other = [...hands.current.entries()].find(([id]) => id !== m.pointerId)![1];
        const before = Math.hypot(old.x - other.x, old.y - other.y);
        const after = Math.hypot(m.clientX - other.x, m.clientY - other.y);
        hands.current.set(m.pointerId, { x: m.clientX, y: m.clientY });
        goal.current = { ...now.current, x: now.current.x - (m.clientX - old.x) / 2 / z, y: now.current.y - (m.clientY - old.y) / 2 / z };
        now.current = { ...goal.current };
        return scale(after / Math.max(1, before), { x: (m.clientX + other.x) / 2 - o.left, y: (m.clientY + other.y) / 2 - o.top }, true);
      }
      hands.current.set(m.pointerId, { x: m.clientX, y: m.clientY });
      now.current = { ...now.current, x: now.current.x - (m.clientX - old.x) / z, y: now.current.y - (m.clientY - old.y) / z };
      goal.current = { ...now.current };
      trail.current = [...trail.current, { t: m.timeStamp, x: m.clientX, y: m.clientY }].filter((q) => m.timeStamp - q.t < 80);
      draw();
    };
    const up = (m: PointerEvent) => {
      hands.current.delete(m.pointerId);
      if (hands.current.size) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.toggleAttribute("data-held", false);
      const [a, b] = [trail.current[0], trail.current[trail.current.length - 1]];
      if (!a || b.t <= a.t || m.timeStamp - b.t > 60) return;
      // it slides on a little
      const z = now.current.zoom;
      goal.current = { ...now.current, x: now.current.x - ((b.x - a.x) / (b.t - a.t) / z) * 190, y: now.current.y - ((b.y - a.y) / (b.t - a.t) / z) * 190 };
      run(150);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const add = useCallback(
    (item: Item) => {
      items.current.set(item.id, item);
      if (!first.current) look();
      return () => void items.current.delete(item.id);
    },
    [look],
  );
  const value = useMemo(() => ({ add }), [add]);
  const way = (a: number) => ["right", "down and right", "down", "down and left", "left", "up and left", "up", "up and right"][((Math.round((a / Math.PI) * 4) % 8) + 8) % 8];
  return (
    <CanvasContext value={value}>
      <div
        ref={box}
        role="group"
        aria-label={label}
        aria-description="Arrow keys move it, plus and minus change its size, and nought shows everything."
        tabIndex={0}
        data-slot="moon-canvas"
        className={cn("moon-canvas", className)}
        onPointerDown={press}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.defaultPrevented || e.target !== e.currentTarget || e.metaKey || e.ctrlKey) return;
          const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (by) {
            const z = goal.current.zoom;
            goal.current = { ...goal.current, x: goal.current.x + (by[0] * 110) / z, y: goal.current.y + (by[1] * 110) / z };
            run();
          } else if (e.key === "+" || e.key === "=") scale(1.25);
          else if (e.key === "-") scale(0.8);
          else if (e.key === "0") show(null);
          else return;
          e.preventDefault();
        }}
        onFocus={(e) => {
          // reached with Tab, and out of sight
          const item = [...items.current.values()].find((i) => i.el.contains(e.target));
          if (box.current) box.current.scrollTop = box.current.scrollLeft = 0;
          if (item && marks.some((m) => m.ids.includes(item.id))) show([item.id]);
        }}
        {...props}
      >
        <div ref={sheet} className="moon-canvas-sheet">
          {children}
        </div>
        <div className="moon-canvas-marks">
          {marks.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-label={`${m.label}${m.says ? `, ${m.says}` : ""}, ${way(m.angle)}`}
              className="moon-canvas-mark"
              data-end={m.end ? "" : undefined}
              // held by the side it points to, so a longer name grows inwards
              style={m.end ? { right: `calc(100% - ${m.left + m.w}px)`, top: m.top } : { left: m.left, top: m.top }}
              onClick={() => {
                show(m.ids);
                box.current?.focus({ preventScroll: true });
              }}
            >
              <svg viewBox="0 0 12 12" aria-hidden style={{ rotate: `${m.angle}rad` }}>
                <path d="M2.500 6h7M6.300 2.800 9.500 6 6.300 9.200" />
              </svg>
              <span>{m.label}</span>{" "}
              {m.says && <span className="moon-canvas-far">{m.says}</span>}
            </button>
          ))}
        </div>
        {controls && (
          <div className="moon-canvas-tools">
            <button type="button" aria-label="Smaller" className="moon-target" onClick={() => scale(0.8)}>
              <Minus aria-hidden />
            </button>
            <button type="button" aria-label={`${Math.round(zoom * 100)}%. Make it full size`} className="moon-canvas-size" onClick={() => scale(1 / goal.current.zoom)}>
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" aria-label="Larger" className="moon-target" onClick={() => scale(1.25)}>
              <Plus aria-hidden />
            </button>
            <button type="button" aria-label="Show everything" className="moon-target" onClick={() => show(null)}>
              <Maximize aria-hidden />
            </button>
          </div>
        )}
      </div>
    </CanvasContext>
  );
}

export type CanvasItemProps = Omit<React.ComponentProps<"div">, "id"> & {
  id: string;
  /** Its name at the edge of the screen, when it can’t be seen. */
  label: string;
  /** Where its top left corner is on the sheet. */
  x: number;
  y: number;
};

/** One thing on the sheet. */
export function CanvasItem({ id, label, x, y, className, style, ...props }: CanvasItemProps) {
  const canvas = useContext(CanvasContext);
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!canvas || !el.current) return;
    return canvas.add({ id, label, x, y, el: el.current });
  }, [canvas, id, label, x, y]);
  return <div ref={el} role="group" aria-label={label} data-slot="moon-canvas-item" className={cn("moon-canvas-item", className)} style={{ ...style, left: x, top: y }} {...props} />;
}
