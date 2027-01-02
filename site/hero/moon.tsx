"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SOURCE_URL } from "@/site/config";
import { demos } from "@/site/demos";
import { lightById } from "@/site/light";
import { tileFit } from "@/site/tile-fit";
import { Command } from "./command";
import { lines, MOON, type MoonLine } from "./moon-lines";
import { Opening } from "./opening";
import { Top } from "./top";
import h from "./hero.module.css";
import s from "./moon.module.css";

/*
 * The moon from our mark, with the hare in front of it, and every line in it is one of the parts. Run along it and the
 * part you touch comes out beside it.
 */

/** What comes out while nobody is touching it: some of the best, each somewhere else on the moon. */
const TOUR = ["seats", "globe", "stamp", "loupe", "nights", "clock", "turntable", "swatches", "weather", "music-box", "score", "trip"];

const where = new Map(lines.map((l) => [l[0], l]));
/** All of it, drawn twice: by day the lines are the shade, and by night they are the light. */
const Lines = ({ on, as, className }: { on: string; as: 5 | 6; className: string }) => <g className={className}>{lines.map((l) => <path key={l[0]} d={l[as]} data-on={l[0] === on || undefined} />)}</g>;

/** The part itself, let out through strokes. */
function Out({ id, from }: { id: string; from: { x: number; y: number } }) {
  const box = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const Tile = demos[id].Tile;
  useEffect(() => {
    const el = box.current!, o = new Opening(el, () => {});
    o.go(true, from, matchMedia("(prefers-reduced-motion: reduce)").matches);
    const t = setTimeout(() => setRun(1), 620);
    return () => { o.stop(); clearTimeout(t); };
    // it opens once, from where it was touched then
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={box} className={s.out}>
      <div className={s.tile} style={tileFit[id] ? { scale: tileFit[id] } : undefined}><Tile run={run} /></div>
    </div>
  );
}

export function Moon() {
  const [on, setOn] = useState(TOUR[0]);
  /** The part that is out, which waits until the pointer has settled, and the one before it, which lies under it meanwhile. */
  const [out, setOut] = useState({ id: TOUR[0], was: null as string | null, n: 0 });
  const [theirs, setTheirs] = useState(false);
  const moon = useRef<SVGSVGElement>(null), root = useRef<HTMLElement>(null);

  /* the fine line from the one that is lit to the part */
  const line = useRef<SVGPathElement>(null), dot = useRef<SVGCircleElement>(null), at = useRef<{ x: number; y: number } | null>(null), frame = useRef(0);
  const point = useCallback((id: string, px?: number) => {
    const [, row, a, b] = where.get(id)!;
    const y = MOON.first + row * MOON.pitch, x = px === undefined ? a + (b - a) * 0.3 : Math.min(b - 6, Math.max(a + 6, px));
    const from = at.current ?? { x, y }, t0 = performance.now(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, time = calm || px !== undefined ? 1 : 620;
    cancelAnimationFrame(frame.current);
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / time), q = 1 - (1 - k) ** 3, p = { x: from.x + (x - from.x) * q, y: from.y + (y - from.y) * q };
      at.current = p;
      line.current?.setAttribute("d", `M${p.x} ${p.y}L${END.x} ${END.y}`);
      dot.current?.setAttribute("transform", `translate(${p.x} ${p.y})`);
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    step(t0);
  }, []);

  const show = useCallback((id: string, px?: number) => {
    setOn(id);
    point(id, px);
  }, [point]);
  useEffect(() => {
    const t = setTimeout(() => setOut((o) => (o.id === on ? o : { id: on, was: o.id, n: o.n + 1 })), theirs ? 130 : 260);
    return () => clearTimeout(t);
  }, [on, theirs]);

  // nobody touching it: one after another comes out
  useEffect(() => {
    point(TOUR[0]);
    const el = root.current;
    if (!el || theirs || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0, near = true;
    const io = new IntersectionObserver(([e]) => (near = e.intersectionRatio > 0.3), { threshold: [0, 0.3] });
    io.observe(el);
    const t = setInterval(() => { if (near && !document.hidden) show(TOUR[++i % TOUR.length]); }, 3600);
    return () => { clearInterval(t); io.disconnect(); };
  }, [theirs, show, point]);

  /** The line nearest to a pointer: once it is on the moon there is always one. */
  const near = (e: React.PointerEvent) => {
    const m = moon.current!.getScreenCTM()!, x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d;
    if (Math.hypot(x, y) > MOON.radius + 14) return;
    const row = (y - MOON.first) / MOON.pitch;
    let best: MoonLine | null = null, least = Infinity;
    for (const l of lines) {
      const off = Math.max(0, l[2] - x, x - l[3]), d = Math.abs(l[1] - row) * MOON.pitch * 1.2 + off;
      if (d < least) [best, least] = [l, d];
    }
    if (best) { setTheirs(true); show(best[0], x); }
  };
  const part = lightById[on], kb = where.get(on)![4];
  return (
    <section ref={root} aria-labelledby="first-title" className={s.first}>
      <Top className={s.top} />
      <div className={s.words}>
        <h1 id="first-title" className={h.head}>Every line in this moon <span>is a component.</span></h1>
        <p className={cn(h.sub, s.sub)}>Touch one and it comes out. They’re React, they’re free, and the <a href={SOURCE_URL}>source</a> is yours to keep.</p>
        <div className={s.go}>
          <a href="/components" className={h.button}>Browse components<ArrowRight aria-hidden /></a>
          <Command id={on} name={part.name} />
        </div>
      </div>
      <div className={s.sky}>
        <svg ref={moon} viewBox="-350 -350 700 700" className={s.moon} aria-hidden onPointerMove={near} onPointerDown={near} onPointerLeave={() => setTimeout(() => setTheirs(false), 2600)}>
          <circle r="344" fill="transparent" />
          <Lines on={on} as={5} className={s.day} />
          <Lines on={on} as={6} className={s.night} />
        </svg>
        <svg viewBox="-350 -350 700 700" className={s.lead} aria-hidden>
          <path ref={line} className={s.line} />
          <circle ref={dot} r="3.4" className={s.dot} />
        </svg>
        <a href={`/components/${on}`} className={s.card}>
          <span className={s.view}>
            {out.was && <span key={`${out.n - 1}-${out.was}`} className={s.under}><Out id={out.was} from={{ x: 300, y: 20 }} /></span>}
            <Out key={`${out.n}-${out.id}`} id={out.id} from={{ x: 300, y: 12 }} />
          </span>
          <span className={s.about}><b>{part.name}</b><span>{kb} KB</span></span>
        </a>
      </div>
    </section>
  );
}
/** Where the fine line ends, in the moon's measure: behind the corner of the card. */
const END = { x: -196, y: 150 };
