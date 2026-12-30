"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./plate.css";

/*
 * Plate: a picture with its parts named in the margins, as in an old encyclopaedia.
 *
 * Say where each part is, and the names are set out down both sides, near what they name, with a fine line
 * from each. No two lines cross, whatever the picture: names change places until none do. Choose a name and
 * its note opens under it; the others make room, and their lines go with them.
 *
 * Where there is no margin, on a phone, the parts are numbered on the picture and named in a list beneath.
 * It is a list all along, in the order you gave, so that is how it is read out.
 */

export type PlatePart = {
  name: string;
  /** Where it is, as shares of the picture from the left and from the top: [0.5, 0.2]. */
  at: readonly [x: number, y: number];
  /** A sentence about it, which opens under the name. */
  note?: React.ReactNode;
  /** Which margin, if you mind. */
  side?: "left" | "right";
};
export type PlateProps = Omit<React.ComponentProps<"figure">, "children" | "title"> & {
  src: string;
  /** The same drawing for a dark page, where the ink has to be pale. */
  night?: string;
  alt: string;
  width: number;
  height: number;
  parts: readonly PlatePart[];
  /** Under the picture: "Fig. 1. A candlestick". */
  title?: React.ReactNode;
  /** Which part is open to begin with. */
  defaultOpen?: number;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const ROOM = 600; // from this wide there are margins
const GAP = 14;

type Pt = [number, number];
/** Whether two lines cross. */
function cross(a: Pt, b: Pt, c: Pt, d: Pt) {
  const turn = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
}
/** Which names go on the left: half of them, those with the least far to go. */
function sides(parts: readonly PlatePart[]): boolean[] {
  const left = parts.map((p) => p.side === "left");
  const free = parts.map((p, i) => ({ i, x: p.at[0], y: p.at[1] })).filter(({ i }) => !parts[i].side);
  let need = Math.ceil(parts.length / 2) - left.filter(Boolean).length;
  // things in the middle could go either way: every other one from the top
  const mid = free.filter((p) => Math.abs(p.x - 0.5) < 0.05).sort((a, b) => a.y - b.y);
  const pull = (p: { i: number; x: number }) => { const k = mid.findIndex((q) => q.i === p.i); return k < 0 ? p.x : 0.5 + (k % 2 ? -0.001 : 0.001); };
  for (const p of [...free].sort((a, b) => pull(a) - pull(b))) if (need-- > 0) left[p.i] = true;
  return left;
}

export function Plate({ src, night, alt, width, height, parts: given, title, defaultOpen, className, ...props }: PlateProps) {
  // nothing can be outside the picture
  const key = JSON.stringify(given.map((p) => [p.at, p.side]));
  const parts = useMemo(() => given.map((p) => ({ ...p, at: p.at.map((v) => Math.min(1, Math.max(0, v))) as unknown as readonly [number, number] })), [key, given.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState<number | null>(defaultOpen ?? null);
  const [over, setOver] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const names = useRef<(HTMLLIElement | null)[]>([]);
  const id = useId();
  const left = sides(parts);
  const m = useRef({ now: [] as number[], want: [] as number[], raf: 0, last: 0, calm: false, wide: false });

  /** Puts each name where it is, and its line to it. */
  const put = useCallback(() => {
    const s = m.current;
    const [r, f, g] = [root.current, frame.current, lines.current];
    if (!r || !f || !g) return;
    const box = r.getBoundingClientRect();
    const k = r.offsetWidth / (box.width || 1);
    const pic = f.getBoundingClientRect();
    parts.forEach((p, i) => {
      const li = names.current[i];
      const path = g.children[i] as SVGGElement | undefined;
      if (!li || !path) return;
      li.style.transform = s.wide ? `translateY(${s.now[i].toFixed(2)}px)` : "";
      const x = (pic.left - box.left + p.at[0] * pic.width) * k;
      const y = (pic.top - box.top + p.at[1] * pic.height) * k;
      if (!s.wide) return;
      const from = left[i] ? li.offsetLeft + li.offsetWidth + 8 : li.offsetLeft - 8;
      const at = s.now[i] + 11;
      // out from the name on the level, and then straight there
      const bend = from + (left[i] ? 1 : -1) * Math.min(22, Math.abs(x - from) * 0.2);
      const d = `M${x.toFixed(1)} ${y.toFixed(1)} L${bend.toFixed(1)} ${at.toFixed(1)} L${from.toFixed(1)} ${at.toFixed(1)}`;
      path.children[0].setAttribute("d", d);
      path.children[1].setAttribute("d", d);
      for (const c of [path.children[2], path.children[3]]) {
        c.setAttribute("cx", x.toFixed(1));
        c.setAttribute("cy", y.toFixed(1));
      }
    });
  }, [parts, left.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const step = (t: number) => {
      const dt = Math.min(0.05, (t - s.last) / 1000);
      s.last = t;
      let moving = false;
      s.now = s.want.map((w, i) => {
        const v = s.now[i] ?? w;
        const to = s.calm ? w : v + (w - v) * (1 - Math.exp(-dt * 11));
        if (Math.abs(w - to) < 0.2) return w;
        moving = true;
        return to;
      });
      put();
      s.raf = moving ? requestAnimationFrame(step) : 0;
    };
    s.raf = requestAnimationFrame(step);
  }, [put]);

  /** Sets the names out down each side, as near as they can be to what they name. */
  const layout = useCallback((first = false) => {
    const s = m.current;
    const [r, f] = [root.current, frame.current];
    if (!r || !f) return;
    s.wide = r.clientWidth >= ROOM;
    r.toggleAttribute("data-wide", s.wide);
    if (!s.wide) return put();
    const box = r.getBoundingClientRect();
    const k = r.offsetWidth / (box.width || 1);
    const pic = f.getBoundingClientRect();
    const spot = (i: number): Pt => [(pic.left - box.left + parts[i].at[0] * pic.width) * k, (pic.top - box.top + parts[i].at[1] * pic.height) * k];
    const want: number[] = [];
    const tall = f.offsetHeight;
    for (const l of [true, false]) {
      let list = parts.map((_, i) => i).filter((i) => left[i] === l).sort((a, b) => spot(a)[1] - spot(b)[1]);
      const place = (order: number[]) => {
        const h = order.map((i) => names.current[i]?.offsetHeight ?? 24);
        const y = order.map((i) => spot(i)[1] - 11);
        // down the list, then back up it, until nobody is standing on anybody
        for (let turn = 0; turn < 24; turn++) {
          for (let j = 1; j < y.length; j++) {
            const short = y[j - 1] + h[j - 1] + GAP - y[j];
            if (short > 0) { y[j - 1] -= short / 2; y[j] += short / 2; }
          }
          y[0] = Math.max(0, y[0]);
          const end = y.length - 1;
          y[end] = Math.min(Math.max(tall - h[end], 0), y[end]);
        }
        for (let j = 1; j < y.length; j++) y[j] = Math.max(y[j], y[j - 1] + h[j - 1] + GAP);
        return y;
      };
      let y = place(list);
      const edge = (i: number) => { const li = names.current[i]!; return l ? li.offsetLeft + li.offsetWidth + 8 : li.offsetLeft - 8; };
      for (let turn = 0; turn < 40; turn++) {
        let swapped = false;
        for (let a = 0; a < list.length && !swapped; a++)
          for (let b = a + 1; b < list.length; b++) {
            const end = (j: number): Pt => { const x = edge(list[j]); return [x + (l ? 1 : -1) * Math.min(22, Math.abs(spot(list[j])[0] - x) * 0.2), y[j] + 11]; };
            if (!cross(spot(list[a]), end(a), spot(list[b]), end(b))) continue;
            list = list.map((v, j) => (j === a ? list[b] : j === b ? list[a] : v));
            y = place(list);
            swapped = true;
            break;
          }
        if (!swapped) break;
      }
      list.forEach((i, j) => (want[i] = y[j]));
    }
    s.want = want;
    if (first || s.now.length !== want.length) {
      s.now = [...want];
      put();
    } else run();
  }, [parts, put, run, left.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  useIsoLayout(() => {
    const s = m.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = root.current!;
    layout(true);
    void document.fonts?.ready.then(() => layout(true));
    let wide = r.clientWidth;
    const size = new ResizeObserver(() => {
      if (Math.abs(r.clientWidth - wide) < 1) return;
      wide = r.clientWidth;
      layout(true);
    });
    size.observe(r);
    // the lines are drawn when it is first seen
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      r.setAttribute("data-seen", "");
      eye.disconnect();
    }, { threshold: 0.3 });
    eye.observe(r);
    return () => {
      size.disconnect();
      eye.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [layout]);
  useIsoLayout(() => layout(), [open, layout]);

  const live = over ?? open;
  return (
    <figure data-slot="moon-plate" className={cn("moon-plate", className)} {...props}>
      <div ref={root} className="moon-plate-sheet" data-live={live === null ? undefined : ""}>
        <div ref={frame} className="moon-plate-picture" style={{ aspectRatio: `${width} / ${height}` }}>
          <img src={src} alt={alt} width={width} height={height} decoding="async" className={night ? "moon-plate-day" : undefined} />
          {night && <img src={night} alt="" width={width} height={height} decoding="async" loading="lazy" className="moon-plate-night" />}
          {parts.map((p, i) => (
            <span
              key={i}
              aria-hidden
              className="moon-plate-spot"
              data-on={live === i || undefined}
              style={{ left: `${p.at[0] * 100}%`, top: `${p.at[1] * 100}%` }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setOver(i)}
              onPointerLeave={() => setOver(null)}
              onClick={() => setOpen((o) => (o === i ? null : i))}
            >
              <i>{i + 1}</i>
            </span>
          ))}
        </div>
        <svg ref={lines} className="moon-plate-lines" aria-hidden>
          {parts.map((_, i) => (
            <g key={i} data-on={live === i || undefined} style={{ "--moon-plate-turn": `${i * 70}ms` } as React.CSSProperties}>
              <path pathLength={1} className="moon-plate-clear" />
              <path pathLength={1} />
              <circle r="4.2" className="moon-plate-ground" />
              <circle r="2.4" className="moon-plate-dot" />
            </g>
          ))}
        </svg>
        <ol className="moon-plate-names">
          {given.map((p, i) => (
            <li
              key={i}
              ref={(el) => { names.current[i] = el; }}
              data-side={left[i] ? "left" : "right"}
              data-on={live === i || undefined}
              style={{ "--moon-plate-turn": `${i * 70}ms` } as React.CSSProperties}
              onPointerEnter={(e) => e.pointerType === "mouse" && setOver(i)}
              onPointerLeave={() => setOver(null)}
            >
              {p.note ? (
                <button type="button" aria-expanded={open === i} aria-controls={`${id}-${i}`} onClick={() => setOpen((o) => (o === i ? null : i))} onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOver(i)} onBlur={() => setOver(null)}>
                  <span className="moon-plate-number" aria-hidden>{i + 1}</span>{p.name}
                </button>
              ) : (
                <span className="moon-plate-name"><span className="moon-plate-number" aria-hidden>{i + 1}</span>{p.name}</span>
              )}
              {p.note && <p id={`${id}-${i}`} hidden={open !== i}>{p.note}</p>}
            </li>
          ))}
        </ol>
      </div>
      {title && <figcaption className="moon-plate-title">{title}</figcaption>}
    </figure>
  );
}
