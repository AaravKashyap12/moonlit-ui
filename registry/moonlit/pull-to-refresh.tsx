"use client";

import { Check } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./pull-to-refresh.css";

/*
 * Pull to refresh: it says what you would get, while you are still pulling.
 *
 * A turning wheel turns the same for nothing as for forty. Here the pull asks
 * first: a little row is drawn for each new thing, and the number is said. If
 * there is nothing new it says that too, with the time, and doesn't load the
 * list again. Afterwards a line is left where you had read to, so the new and
 * the seen don't run together.
 */

/** Pulled this far, letting go does it. */
const ENOUGH = 78;
const FURTHEST = 150;
/** An answer is good for this long, in ms. */
const FRESH = 15000;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type PullToRefreshProps = Omit<React.ComponentProps<"div">, "onScroll"> & {
  /** How many new things there are. Asked at the start of a pull; it should be quick. */
  check: () => Promise<number> | number;
  /** Fetches them and puts them at the top of the list. */
  onRefresh: () => Promise<void> | void;
  /** What they are called: one and many. */
  words?: [one: string, many: string];
  /** Said at the line. */
  lineLabel?: string;
  /** How many at the top are new as it opens, so the line is there from the start. */
  unread?: number;
  /** What counts as one row, to find the place for the line. */
  row?: string;
};

type Phase = "rest" | "pull" | "busy" | "done";

export function PullToRefresh({ check, onRefresh, words = ["new thing", "new things"], lineLabel = "You had read to here", row = "li, [data-row]", unread = 0, className, children, ...props }: PullToRefreshProps) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("rest");
  const [fresh, setFresh] = useState<number | null>(null);
  const [enough, setEnough] = useState(false);
  const [since, setSince] = useState<Date | null>(null);
  const [line, setLine] = useState<number | null>(null);
  const [told, setTold] = useState("");
  const at = useRef({ y: 0, v: 0, frame: 0, asked: 0 });
  const now = useRef({ phase, fresh, enough });
  now.current = { phase, fresh, enough };
  const first = useRef<Element | null>(null);
  useEffect(() => setSince(new Date()), []);

  const put = useCallback((y: number) => {
    at.current.y = y;
    box.current?.style.setProperty("--moon-pull", `${y.toFixed(1)}px`);
    box.current?.style.setProperty("--moon-pull-way", Math.min(1, y / ENOUGH).toFixed(3));
  }, []);
  const glide = useCallback(
    (to: number) => {
      cancelAnimationFrame(at.current.frame);
      if (calm()) return put(to);
      let last = performance.now();
      const step = (t: number) => {
        const dt = Math.min(40, t - last);
        last = t;
        const y = at.current.y + (to - at.current.y) * (1 - Math.exp(-dt / 88));
        if (Math.abs(y - to) < 0.4) return put(to);
        put(y);
        at.current.frame = requestAnimationFrame(step);
      };
      at.current.frame = requestAnimationFrame(step);
    },
    [put],
  );
  useEffect(() => () => cancelAnimationFrame(at.current.frame), []);

  const ask = useCallback(async () => {
    if (now.current.fresh !== null && performance.now() - at.current.asked < FRESH) return now.current.fresh;
    at.current.asked = performance.now();
    setFresh(null);
    const n = await check();
    setFresh(n);
    now.current.fresh = n;
    return n;
  }, [check]);

  const go = useCallback(async () => {
    setPhase("busy");
    glide(54);
    // the row that is at the top now is the last one they had
    first.current = inner.current?.querySelector(row) ?? null;
    const n = (await ask()) || 0;
    if (n) await onRefresh();
    setSince(new Date());
    at.current.asked = 0;
    setTold(n ? `${n} ${words[n === 1 ? 0 : 1]}` : "Nothing new");
    setPhase("done");
    window.setTimeout(
      () => {
        glide(0);
        setPhase("rest");
        setFresh(null);
      },
      n ? 420 : 900,
    );
  }, [ask, glide, onRefresh, row, words]);

  const place = useCallback((el: HTMLElement | null) => {
    const home = inner.current;
    if (!el?.isConnected || !home) return;
    const from = home.getBoundingClientRect();
    // in the list's own pixels, in case the whole of it is drawn smaller
    const y = ((el.getBoundingClientRect().top - from.top) * home.offsetWidth) / (from.width || 1);
    setLine(y > 4 ? y : null);
  }, []);
  // what came while they were away
  useLayoutEffect(() => {
    if (unread > 0) place(inner.current?.querySelectorAll<HTMLElement>(row)[unread] ?? null);
    // only as it opens; after that the line follows each pull
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // the line goes above the row they had read to, once the new ones are in
  useLayoutEffect(() => {
    if (phase === "done") place(first.current as HTMLElement | null);
  }, [phase, children, place]);

  const pull = useRef<{ y: number; x: number; on: boolean } | null>(null);
  const start = (x: number, y: number) => {
    if (now.current.phase !== "rest" || (box.current?.scrollTop ?? 1) > 0) return;
    pull.current = { x, y, on: false };
  };
  /** Returns true when the pull is ours, and not the page's. */
  const move = useCallback(
    (x: number, y: number) => {
      const p = pull.current;
      if (!p) return false;
      const dy = y - p.y;
      if (!p.on) {
        if (dy < 7 || Math.abs(x - p.x) > dy) {
          if (dy < -6 || Math.abs(x - p.x) > 12) pull.current = null;
          return false;
        }
        p.on = true;
        cancelAnimationFrame(at.current.frame);
        setPhase("pull");
        void ask();
      }
      // it gives less and less, and with nothing new to fetch, less again
      const none = now.current.fresh === 0;
      const far = Math.max(0, dy - 7);
      const most = none ? 62 : FURTHEST;
      const to = most * (1 - Math.exp(-far / (most * 1.25)));
      put(to);
      const on = to > ENOUGH && !none;
      if (on !== now.current.enough) setEnough(on);
      return true;
    },
    [ask, put],
  );
  const end = useCallback(() => {
    const p = pull.current;
    pull.current = null;
    if (!p?.on) return;
    const { enough: on } = now.current;
    setEnough(false);
    if (on) void go();
    else {
      glide(0);
      setPhase("rest");
    }
  }, [glide, go]);

  // a finger: the browser must be told, move by move, that this one isn’t a scroll
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const down = (e: TouchEvent) => e.touches.length === 1 && start(e.touches[0].clientX, e.touches[0].clientY);
    const drag = (e: TouchEvent) => move(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable && e.preventDefault();
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", drag, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", drag);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [move, end]);

  const time = since?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const name = (n: number) => `${n} ${words[n === 1 ? 0 : 1]}`;
  const says =
    phase === "done" ? told : phase === "busy" ? (fresh ? `Fetching ${name(fresh)}` : "Looking") : fresh === null ? "Looking" : fresh === 0 ? `Nothing new since ${time}` : enough ? `Let go for ${name(fresh)}` : name(fresh);
  return (
    <div
      ref={box}
      tabIndex={0}
      data-slot="moon-pull"
      data-phase={phase}
      className={cn("moon-pull", className)}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" || e.button !== 0) return;
        start(e.clientX, e.clientY);
        const drag = (m: PointerEvent) => move(m.clientX, m.clientY) && getSelection()?.removeAllRanges();
        const up = () => {
          window.removeEventListener("pointermove", drag);
          window.removeEventListener("pointerup", up);
          window.removeEventListener("pointercancel", up);
          end();
        };
        window.addEventListener("pointermove", drag);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
      }}
      {...props}
    >
      {/* for everybody who doesn’t pull */}
      <button type="button" className="moon-pull-button" aria-disabled={phase !== "rest" || undefined} onClick={() => phase === "rest" && void go()}>
        Look for new ones
      </button>
      <div aria-hidden className="moon-pull-band">
        <span className="moon-pull-rows">
          {Array.from({ length: Math.min(5, fresh ?? 0) }, (_, i) => (
            <span key={i} style={{ "--moon-pull-n": i } as React.CSSProperties} />
          ))}
        </span>
        <span data-enough={enough ? "" : undefined} className="moon-pull-says">
          {phase === "done" && <Check />}
          {says}
        </span>
      </div>
      <div ref={inner} className="moon-pull-inner">
        {children}
        {line !== null && (
          <div className="moon-pull-line" style={{ top: line }}>
            <span>{lineLabel}</span>
          </div>
        )}
      </div>
      <span role="status" className="sr-only">
        {/* it stays until the next pull: long enough to be read out, and empty before it is said again */}
        {phase === "pull" || phase === "busy" ? "" : told}
      </span>
    </div>
  );
}
