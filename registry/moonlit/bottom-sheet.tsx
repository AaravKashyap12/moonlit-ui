"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./bottom-sheet.css";

/*
 * Bottom sheet: it shares the screen, and makes room for what is behind it.
 *
 * The sheet and its contents are one long scroll. Pull up and the sheet rises;
 * keep pulling and, without a join, its contents move under its heading. The
 * browser does the moving, so it has the phone's own weight, and a finger can
 * catch it at any moment. It comes to rest at the stops you name.
 *
 * What is behind goes in SheetRoom, with the part of it that matters. As the
 * sheet rises, that part is moved and made smaller to fit the room left above,
 * frame by frame, so a route or a picture is never covered.
 */

export type SheetStop = {
  /** How much of the sheet shows: px, or a share of the height such as 0.5. */
  at: number;
  /** What can be seen from here, for a screen reader: “Time”, “Steps”. */
  label: string;
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));

type Stage = {
  el: HTMLDivElement | null;
  /** How many px the sheet covers just now. */
  cover: React.RefObject<number>;
  tell: (cover: number, up: number) => void;
  listen: (fn: () => void) => () => void;
};
const StageContext = createContext<Stage | null>(null);
const useStage = () => {
  const s = useContext(StageContext);
  if (!s) throw new Error("Put BottomSheet and SheetRoom inside SheetStage.");
  return s;
};

/**
 * The screen they share. Give it a height. While the sheet moves it sets two variables for your own use:
 * --moon-sheet-cover, in px, and --moon-sheet-up, from 0 at the lowest stop to 1 at the highest.
 */
export function SheetStage({ className, children, ...props }: React.ComponentProps<"div">) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const cover = useRef(0);
  const ears = useRef(new Set<() => void>());
  const stage = useMemo<Stage>(
    () => ({
      el,
      cover,
      tell: (px, up) => {
        cover.current = px;
        el?.style.setProperty("--moon-sheet-cover", `${px.toFixed(1)}px`);
        el?.style.setProperty("--moon-sheet-up", up.toFixed(3));
        ears.current.forEach((f) => f());
      },
      listen: (fn) => {
        ears.current.add(fn);
        return () => void ears.current.delete(fn);
      },
    }),
    [el],
  );
  return (
    <StageContext value={stage}>
      <div ref={setEl} data-slot="moon-sheet-stage" className={cn("moon-sheet-stage", className)} {...props}>
        {children}
      </div>
    </StageContext>
  );
}

export type SheetFocus = { x: number; y: number; width: number; height: number };

export type SheetRoomProps = React.ComponentProps<"div"> & {
  /** The part that must stay in view, in px of the contents. Change it and the view glides there. */
  focus: SheetFocus;
  /** Room to leave at the top, for a search bar or a clock. */
  top?: number;
  /** Air round the focus. */
  pad?: number;
  /** The least and the most it may be scaled. Inside, --moon-sheet-scale says by how much, so that lines can keep their weight. */
  scale?: [number, number];
};

/** What is behind the sheet. Its contents keep their own size; this moves them so that `focus` fills the room left. */
export function SheetRoom({ focus, top = 0, pad = 28, scale = [0.45, 1.5], className, children, ...props }: SheetRoomProps) {
  const stage = useStage();
  const layer = useRef<HTMLDivElement>(null);
  const view = useRef<{ now: SheetFocus | null; goal: SheetFocus; frame: number; last: number }>({ now: null, goal: focus, frame: 0, last: 0 });
  const set = useRef({ top, pad, scale });
  set.current = { top, pad, scale };

  const draw = useCallback(() => {
    const box = stage.el;
    const f = view.current.now;
    if (!box || !layer.current || !f) return;
    const { top: t, pad, scale: s } = set.current;
    const w = box.clientWidth;
    const room = Math.max(40, box.clientHeight - stage.cover.current - t);
    // less air where there is little room
    const p = Math.min(pad, room * 0.1);
    const k = clamp(Math.min((w - 2 * pad) / f.width, (room - 2 * p) / f.height), s[0], s[1]);
    const x = w / 2 - (f.x + f.width / 2) * k;
    const y = t + room / 2 - (f.y + f.height / 2) * k;
    layer.current.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${k.toFixed(4)})`;
    layer.current.style.setProperty("--moon-sheet-scale", k.toFixed(4));
  }, [stage]);

  useEffect(() => stage.listen(draw), [stage, draw]);
  useEffect(() => {
    if (!stage.el) return;
    draw();
    const o = new ResizeObserver(draw);
    o.observe(stage.el);
    return () => o.disconnect();
  }, [stage, draw]);

  const { x, y, width, height } = focus;
  useLayoutEffect(() => {
    const v = view.current;
    v.goal = { x, y, width, height };
    if (!v.now || calm()) {
      v.now = { ...v.goal };
      return draw();
    }
    if (v.frame) return;
    v.last = performance.now();
    const step = (t: number) => {
      const near = 1 - Math.exp(-Math.min(40, t - v.last) / 130);
      v.last = t;
      const n = v.now!;
      let far = 0;
      for (const key of ["x", "y", "width", "height"] as const) {
        n[key] += (v.goal[key] - n[key]) * near;
        far = Math.max(far, Math.abs(v.goal[key] - n[key]));
      }
      if (far < 0.2) v.now = { ...v.goal };
      draw();
      v.frame = far < 0.2 ? 0 : requestAnimationFrame(step);
    };
    v.frame = requestAnimationFrame(step);
  }, [x, y, width, height, draw]);
  useEffect(() => {
    const v = view.current;
    return () => {
      cancelAnimationFrame(v.frame);
      v.frame = 0;
    };
  }, []);

  return (
    <div data-slot="moon-sheet-room" className={cn("moon-sheet-room", className)} {...props}>
      <div ref={layer} className="moon-sheet-layer">
        {children}
      </div>
    </div>
  );
}

export type BottomSheetProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** Names it for a screen reader. */
  label: string;
  /** Where it can rest, lowest first. */
  stops?: SheetStop[];
  /** Which stop it is at, counting from 0. */
  stop?: number;
  defaultStop?: number;
  onStopChange?: (stop: number) => void;
  /** Always in sight, at the top of the sheet. It can be dragged. */
  heading: React.ReactNode;
  children?: React.ReactNode;
};

const STOPS: SheetStop[] = [
  { at: 104, label: "Lowest" },
  { at: 0.5, label: "Half open" },
  { at: 0.92, label: "Open" },
];

/** The sheet. It is part of the screen, not a dialog: what is above it can still be used. */
export function BottomSheet({ label, stops = STOPS, stop: stopProp, defaultStop = 0, onStopChange, heading, className, children, ...props }: BottomSheetProps) {
  const stage = useStage();
  const scroller = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(0);
  const [own, setOwn] = useState(defaultStop);
  const stop = clamp(stopProp ?? own, 0, stops.length - 1);
  const key = stops.map((s) => s.at).join();
  const sizes = useMemo(() => key.split(",").map((a) => (Number(a) <= 1 ? Number(a) * tall : Math.min(Number(a), tall))).sort((a, b) => a - b), [key, tall]);
  const lowest = sizes[0];
  const highest = sizes[sizes.length - 1];
  const at = useRef(stop);
  const spring = useRef(0);
  const busy = useRef(false);

  useLayoutEffect(() => {
    const { el } = stage;
    if (!el) return;
    const look = () => setTall(el.clientHeight);
    look();
    const o = new ResizeObserver(look);
    o.observe(el);
    return () => o.disconnect();
  }, [stage]);

  const report = useCallback(() => {
    const el = scroller.current;
    if (!el || !tall) return;
    const cover = Math.min(highest, lowest + Math.max(0, el.scrollTop));
    stage.tell(cover, highest > lowest ? (cover - lowest) / (highest - lowest) : 1);
  }, [stage, tall, lowest, highest]);

  const settled = useCallback(
    (next: number) => {
      if (next === at.current) return;
      at.current = next;
      setOwn(next);
      onStopChange?.(next);
    },
    [onStopChange],
  );
  const nearest = useCallback((y: number) => sizes.reduce((best, s, i) => (Math.abs(s - lowest - y) < Math.abs(sizes[best] - lowest - y) ? i : best), 0), [sizes, lowest]);

  /** Moves to a place in the scroll from wherever it is, at the speed it already has. */
  const glide = useCallback(
    (to: number, speed = 0) => {
      const el = scroller.current;
      if (!el) return;
      cancelAnimationFrame(spring.current);
      const end = () => {
        el.scrollTop = to;
        busy.current = false;
        el.style.scrollSnapType = "";
      };
      if (calm()) return end();
      busy.current = true;
      el.style.scrollSnapType = "none";
      let y = el.scrollTop;
      let v = speed;
      let last = performance.now();
      const step = (t: number) => {
        for (let left = Math.min(0.032, (t - last) / 1000); left > 0; left -= 0.004) {
          const h = Math.min(left, 0.004);
          v += (-150 * (y - to) - 24.5 * v) * h;
          y += v * h;
        }
        last = t;
        if (Math.abs(y - to) < 0.5 && Math.abs(v) < 12) return end();
        el.scrollTop = y;
        spring.current = requestAnimationFrame(step);
      };
      spring.current = requestAnimationFrame(step);
    },
    [],
  );
  useEffect(() => () => cancelAnimationFrame(spring.current), []);

  // the first time, and when the screen changes size: just be there
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || !tall || busy.current) return;
    el.scrollTop = sizes[at.current] - lowest;
    report();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tall, key]);
  // asked to go to a stop from outside
  useEffect(() => {
    if (!tall || stop === at.current) return;
    at.current = stop;
    glide(sizes[stop] - lowest);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop]);

  const go = (next: number, speed = 0) => {
    const to = clamp(next, 0, sizes.length - 1);
    glide(sizes[to] - lowest, speed);
    settled(to);
  };

  const drag = useRef(false);
  return (
    <div
      ref={scroller}
      data-slot="moon-sheet-scroller"
      className="moon-sheet-scroller"
      style={{ top: tall - highest, visibility: tall ? undefined : "hidden" }}
      onScroll={(e) => {
        report();
        if (busy.current || drag.current) return;
        settled(nearest(Math.min(e.currentTarget.scrollTop, highest - lowest)));
      }}
      // a wheel or a finger takes over from the spring at once
      onWheel={() => {
        cancelAnimationFrame(spring.current);
        busy.current = false;
        if (scroller.current) scroller.current.style.scrollSnapType = "";
      }}
      onTouchStart={() => {
        cancelAnimationFrame(spring.current);
        busy.current = false;
        if (scroller.current) scroller.current.style.scrollSnapType = "";
      }}
    >
      {sizes.map((s, i) => (
        <span key={i} aria-hidden className="moon-sheet-stop" style={{ top: s - lowest }} />
      ))}
      <div aria-hidden style={{ height: highest - lowest }} />
      <section data-slot="moon-sheet" aria-label={label} className={cn("moon-sheet", className)} style={{ minHeight: highest }} {...props}>
        <div
          className="moon-sheet-head"
          onPointerDown={(e) => {
            // a finger scrolls by itself; this is for a mouse or a pen
            const el = scroller.current;
            if (e.pointerType === "touch" || e.button !== 0 || !el || (e.target as HTMLElement).closest("button:not([role='slider']), a, input, select, textarea")) return;
            const from = el.scrollTop + e.clientY;
            const down = e.clientY;
            let trail = [{ t: e.timeStamp, y: el.scrollTop }];
            cancelAnimationFrame(spring.current);
            const move = (m: PointerEvent) => {
              if (!drag.current && Math.abs(m.clientY - down) < 4) return;
              drag.current = true;
              el.style.scrollSnapType = "none";
              el.toggleAttribute("data-held", true);
              el.scrollTop = clamp(from - m.clientY, 0, Math.max(highest - lowest, el.scrollTop));
              trail = [...trail, { t: m.timeStamp, y: el.scrollTop }].filter((p) => m.timeStamp - p.t < 90);
            };
            const end = (m: PointerEvent) => {
              window.removeEventListener("pointermove", move);
              window.removeEventListener("pointerup", end);
              window.removeEventListener("pointercancel", end);
              el.toggleAttribute("data-held", false);
              if (!drag.current) return;
              const [a, z] = [trail[0], trail[trail.length - 1]];
              const speed = z.t > a.t && m.timeStamp - z.t < 60 ? clamp(((z.y - a.y) / (z.t - a.t)) * 1000, -2600, 2600) : 0;
              go(nearest(el.scrollTop + speed * 0.16), speed);
              // the click that follows a drag is not a press
              window.setTimeout(() => (drag.current = false), 0);
            };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", end);
            window.addEventListener("pointercancel", end);
          }}
        >
          <button
            type="button"
            role="slider"
            aria-orientation="vertical"
            aria-label={`${label}: how much shows`}
            aria-valuemin={0}
            aria-valuemax={stops.length - 1}
            aria-valuenow={stop}
            aria-valuetext={stops[stop]?.label}
            className="moon-sheet-grip"
            onClick={() => !drag.current && go(stop === stops.length - 1 ? 0 : stop + 1)}
            onKeyDown={(e) => {
              const to = { ArrowUp: stop + 1, ArrowRight: stop + 1, ArrowDown: stop - 1, ArrowLeft: stop - 1, Home: 0, End: stops.length - 1 }[e.key];
              if (to === undefined) return;
              e.preventDefault();
              go(to);
            }}
          />
          {heading}
        </div>
        <div
          data-slot="moon-sheet-body"
          onFocus={(e) => {
            // reached with Tab, and below the fold: come up as far as it takes to show it
            const t = e.target as HTMLElement;
            const el = scroller.current;
            if (!el || !t.matches(":focus-visible")) return;
            const need = t.getBoundingClientRect().bottom - e.currentTarget.parentElement!.getBoundingClientRect().top + 14;
            const to = sizes.findIndex((s) => s >= need);
            if (to > at.current) go(to);
            else if (to < 0) {
              glide(Math.min(need - lowest, el.scrollHeight - el.clientHeight));
              settled(sizes.length - 1);
            }
          }}
        >
          {children}
        </div>
      </section>
    </div>
  );
}
