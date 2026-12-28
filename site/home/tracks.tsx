"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/*
 * A hare's tracks, from the snow on the pamphlet's cover to where night falls.
 * Places on the page say where she went (`Way`); a smooth line is drawn through
 * them, and her prints are set along it, two small front feet and then two long
 * hind ones, the gait in the prints and in the picture at the foot of the page.
 * They appear a little ahead of the reader, as if she had just gone.
 */

/** Somewhere she passed: a place inside the nearest positioned box, as fractions of it. Draws nothing. After a `leap` there are no prints until the next place. */
/** On a phone the margins are too thin to walk in: `phone` leaves a place out there, puts one in only there, or leaps from it. */
export function Way({ at: [x, y], leap, phone }: { at: [x: number, y: number]; leap?: boolean; phone?: "out" | "in" | "leap" }) {
  return <span aria-hidden data-way={leap ? "leap" : ""} data-phone={phone} className="pointer-events-none absolute size-0" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />;
}

type Place = { x: number; y: number; leap: boolean };
type Print = { x: number; y: number; a: number };

function seeded(seed: number) {
  let a = seed * 0x9e3779b1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Even steps along a smooth line through the places. */
function walk(p: Place[], step: number): Print[] {
  const out: Print[] = [];
  const rnd = seeded(4);
  let gone = 0;
  let next = step * 0.6;
  let last: { x: number; y: number } = p[0];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    const n = Math.ceil(Math.hypot(c.x - b.x, c.y - b.y) / 4);
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const f = (q: "x" | "y") => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
      const at = { x: f("x"), y: f("y") };
      gone += Math.hypot(at.x - last.x, at.y - last.y);
      if (gone >= next) {
        if (!b.leap) out.push({ ...at, a: (Math.atan2(at.y - last.y, at.x - last.x) * 180) / Math.PI + (rnd() - 0.5) * 9 });
        next = gone + step * (0.86 + rnd() * 0.3);
      }
      last = at;
    }
  }
  return out;
}

export function Tracks({ children, className }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [prints, setPrints] = useState<Print[]>([]);
  const [seen, setSeen] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let list: Print[] = [];
    let frame = 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const read = () => {
      frame = 0;
      const line = innerHeight * 0.74 - el.getBoundingClientRect().top;
      let n = 0;
      while (n < list.length && (still || list[n].y < line)) n++;
      setSeen(n);
    };
    const lay = () => {
      const o = el.getBoundingClientRect();
      const phone = innerWidth < 640;
      const places = [...el.querySelectorAll<HTMLElement>("[data-way]")].filter((w) => w.dataset.phone !== (phone ? "out" : "in")).map((w) => {
        const r = w.getBoundingClientRect();
        return { x: r.left - o.left, y: r.top - o.top, leap: w.dataset.way === "leap" || (phone && w.dataset.phone === "leap") };
      });
      list = places.length > 1 ? walk(places, innerWidth < 700 ? 58 : 82) : [];
      setPrints(list);
      read();
    };
    const on = () => {
      frame ||= requestAnimationFrame(read);
    };
    lay();
    const ro = new ResizeObserver(lay);
    ro.observe(el);
    addEventListener("scroll", on, { passive: true });
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", on);
    };
  }, []);

  return (
    <div ref={box} className={cn("relative", className)}>
      <svg aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible text-foreground max-sm:opacity-70">
        {prints.map((p, i) => (
          <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.a.toFixed(1)}) scale(1.18)`} fill="currentColor" className="transition-opacity duration-(--tempo-turn) ease-(--ease-quiet)" style={{ opacity: i < seen ? 0.34 : 0 }}>
            <ellipse cx={-14} cy={-1.8} rx={2.7} ry={1.8} />
            <ellipse cx={-6.4} cy={1.7} rx={2.7} ry={1.8} />
            <ellipse cx={7} cy={-4.7} rx={5.5} ry={2.2} />
            <ellipse cx={8.4} cy={4.5} rx={5.5} ry={2.2} />
          </g>
        ))}
      </svg>
      {children}
    </div>
  );
}
