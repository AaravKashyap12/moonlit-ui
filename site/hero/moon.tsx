"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SOURCE_URL } from "@/site/config";
import { demos } from "@/site/demos";
import { lightById } from "@/site/light";
import { tileFit } from "@/site/tile-fit";
import { Command, Still } from "./command";
import { lines, MOON, type MoonLine } from "./moon-lines";
import { Opening } from "./opening";
import { Top } from "./top";
import h from "./hero.module.css";
import s from "./moon.module.css";

/*
 * The moon from our mark, with the hare in front of it, and every line in it is one of the parts. Run along it: the
 * lines swell under the hand, and the part you have touched is there beside it, moving.
 *
 * The moon itself is a still picture (tools/art/moon-lines.mjs). Only what is touched is drawn over it.
 */

/** What is shown while nobody is touching it: some of the best, each somewhere else on the moon. */
const TOUR = ["stamp", "globe", "seats", "nights", "clock", "trip", "weather", "turntable", "score", "loupe", "swatches", "music-box"];
const where = new Map(lines.map((l) => [l[0], l]));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const n1 = (v: number) => v.toFixed(1);

/** A stroke from `a` to `b`, `half` as thick at its fullest, drawn to a point at each end. */
const stroke = (a: number, b: number, y: number, half: number, full = 14) => {
  const t = Math.min(full, (b - a) / 2);
  return `M${n1(a)} ${n1(y)}C${n1(a + t * 0.5)} ${n1(y - half)} ${n1(a + t)} ${n1(y - half)} ${n1(a + t * 1.2)} ${n1(y - half)}H${n1(b - t * 1.2)}C${n1(b - t)} ${n1(y - half)} ${n1(b - t * 0.5)} ${n1(y - half)} ${n1(b)} ${n1(y)}C${n1(b - t * 0.5)} ${n1(y + half)} ${n1(b - t)} ${n1(y + half)} ${n1(b - t * 1.2)} ${n1(y + half)}H${n1(a + t * 1.2)}C${n1(a + t)} ${n1(y + half)} ${n1(a + t * 0.5)} ${n1(y + half)} ${n1(a)} ${n1(y)}Z`;
};
/** The lines round a place, swollen: most beside it, and less and less further off. `k`: how much, 0 to 1. */
function swell(x: number, y: number, k = 1) {
  let d = "";
  const row = Math.round((y - MOON.first) / MOON.pitch);
  for (let r = row - 5; r <= row + 5; r++) {
    const at = MOON.first + r * MOON.pitch, half = Math.sqrt(Math.max(0, MOON.radius ** 2 - at * at));
    if (!half) continue;
    const near = 1 - Math.abs(at - y) / (MOON.pitch * 5.6);
    if (near <= 0) continue;
    const wide = 74 * Math.sqrt(near), a = Math.max(-half, x - wide), b = Math.min(half, x + wide);
    if (b - a > 12) d += stroke(a, b, at, 3.1 * near * k, wide);
  }
  return d;
}

/** The part itself, let out through strokes once it has come. The first is there from the start. */
function Out({ id, first, onThere }: { id: string; first: boolean; onThere: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const Tile = demos[id].Tile;
  useEffect(() => {
    const el = box.current!;
    let t: ReturnType<typeof setTimeout>, o: Opening | null = null, frame = 0;
    const there = () => {
      // its code may still be on the way
      if (!el.querySelector("[data-tile] *:not(link)")) return void (frame = requestAnimationFrame(there));
      if (!first) { o = new Opening(el, () => {}); o.go(true, { x: 300, y: 12 }, calm()); onThere(id); }
      t = setTimeout(() => setRun(1), first ? 900 : 620);
    };
    there();
    return () => { o?.stop(); clearTimeout(t); cancelAnimationFrame(frame); };
  }, [id, first, onThere]);
  return <div ref={box} className={s.out} data-first={first || undefined}><div data-tile className={s.tile} style={tileFit[id] ? { scale: tileFit[id] } : undefined}><Tile run={run} /></div></div>;
}

export function Moon() {
  const [on, setOn] = useState(TOUR[0]);
  /** What is out, one on top of another: a new one covers the last, and then the last can go. */
  const [pile, setPile] = useState([{ id: TOUR[0], n: 0 }]);
  /** The one that can be seen, whose name is under it. */
  const [seen, setSeen] = useState(TOUR[0]);
  const [theirs, setTheirs] = useState(false), [still, setStill] = useState(false);
  const root = useRef<HTMLElement>(null), card = useRef<HTMLAnchorElement>(null), lit = useRef<SVGPathElement>(null), soft = useRef<SVGPathElement>(null), line = useRef<SVGPathElement>(null), dot = useRef<SVGCircleElement>(null);
  const at = useRef<{ x: number; y: number } | null>(null), frame = useRef(0), count = useRef(0);

  /** Lights a line, and brings the fine one to it. Under a hand it is there at once; by itself it takes its time. */
  const show = useCallback((id: string, px?: number, slow = px === undefined) => {
    setOn(id);
    const [, row, a, b] = where.get(id)!, y = MOON.first + row * MOON.pitch, x = px === undefined ? a + (b - a) * 0.34 : Math.min(b - 6, Math.max(a + 6, px));
    lit.current?.setAttribute("d", stroke(a, b, y, 3.3));
    // where it ends: just under the near corner of the card
    const m = lit.current?.ownerSVGElement?.getScreenCTM(), c = card.current?.getBoundingClientRect(), beside = !!m && !!c && c.top < m.f + MOON.radius * m.d * 0.7;
    const end = m && c ? { x: ((beside ? c.right - 14 : c.left + c.width * 0.62) - m.e) / m.a, y: ((beside ? c.top + 40 : c.top + 8) - m.f) / m.d } : { x: -190, y: 150 };
    const from = at.current ?? { x, y }, t0 = performance.now(), time = slow && at.current && !calm() ? 950 : 0;
    cancelAnimationFrame(frame.current);
    const step = (now: number) => {
      const k = time ? Math.min(1, (now - t0) / time) : 1, q = 1 - (1 - k) ** 3, p = { x: from.x + (x - from.x) * q, y: from.y + (y - from.y) * q };
      at.current = p;
      line.current?.setAttribute("d", `M${n1(p.x)} ${n1(p.y)}L${n1(end.x)} ${n1(end.y)}`);
      dot.current?.setAttribute("transform", `translate(${n1(p.x)} ${n1(p.y)})`);
      // on its own way it stirs the lines it passes under, and they lie down again behind it
      if (time) soft.current?.setAttribute("d", k < 1 ? swell(p.x, p.y, Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.95) : "");
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    step(t0);
  }, []);
  // what is out follows a moment behind, so that a hand going over thirty of them doesn't ask for thirty
  useEffect(() => {
    const t = setTimeout(() => setPile((p) => (p.at(-1)!.id === on ? p : [...p.slice(-1), { id: on, n: ++count.current }])), theirs ? 110 : 240);
    return () => clearTimeout(t);
  }, [on, theirs]);

  useEffect(() => {
    if (!at.current) show(TOUR[0]);
    const el = root.current;
    if (!el || theirs || still || calm()) return;
    let i = TOUR.indexOf(on), near = true;
    const io = new IntersectionObserver(([e]) => void (near = e.intersectionRatio > 0.3), { threshold: [0, 0.3] });
    io.observe(el);
    const t = setInterval(() => { if (near && !document.hidden) show(TOUR[++i % TOUR.length]); }, 3000);
    return () => { clearInterval(t); io.disconnect(); };
    // it starts again from wherever it was left
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theirs, still, show]);

  /* under a hand there is always a line, once it is on the moon: the nearest */
  const gone = useRef(0);
  const touch = (e: React.PointerEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM()!, x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d;
    if (Math.hypot(x, y) > MOON.radius + 16) return leave();
    clearTimeout(gone.current);
    soft.current?.setAttribute("d", swell(x, y));
    const row = (y - MOON.first) / MOON.pitch;
    let best: MoonLine | null = null, least = Infinity;
    for (const l of lines) { const d = Math.abs(l[1] - row) * MOON.pitch * 1.2 + Math.max(0, l[2] - x, x - l[3]); if (d < least) [best, least] = [l, d]; }
    setTheirs(true);
    show(best![0], x);
  };
  const leave = () => {
    soft.current?.setAttribute("d", "");
    clearTimeout(gone.current);
    gone.current = window.setTimeout(() => setTheirs(false), 3200);
  };
  useEffect(() => () => clearTimeout(gone.current), []);
  const keys = (e: React.KeyboardEvent) => {
    const i = lines.findIndex((l) => l[0] === on), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, PageDown: i + 12, PageUp: i - 12, Home: 0, End: lines.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setTheirs(true);
    clearTimeout(gone.current);
    show(lines[Math.min(lines.length - 1, Math.max(0, to))][0], undefined, false);
  };

  return (
    <section ref={root} aria-labelledby="first-title" className={s.first}>
      <Top className={s.top} />
      <div className={s.words}>
        <h1 id="first-title" className={h.head}>Every line in this moon <span>is a component.</span></h1>
        <p className={cn(h.sub, s.sub)}>Run along it and see what each one does. They’re for React, they’re free, and the <a href={SOURCE_URL}>source</a> is yours to keep.</p>
        <div className={s.go}>
          <a href="/components" className={h.button}>Browse components<ArrowRight aria-hidden /></a>
          <Command id={on} name={lightById[on].name} />
          <Still still={still} onStill={setStill} what="the tour" className={s.stop} />
        </div>
      </div>
      <div className={s.sky}>
        <div role="slider" tabIndex={0} aria-label="Components, from the top of the moon to its foot" aria-valuemin={1} aria-valuemax={lines.length} aria-valuenow={lines.findIndex((l) => l[0] === on) + 1} aria-valuetext={lightById[on].name} onKeyDown={keys} className={s.moon}>
          <svg viewBox="-350 -350 700 700" aria-hidden onPointerMove={touch} onPointerDown={touch} onPointerLeave={leave}>
            <circle r="346" fill="transparent" />
            <path ref={soft} className={s.soft} />
            <path ref={lit} className={s.lit} />
            <path ref={line} className={s.line} />
            <circle ref={dot} r="3.6" className={s.dot} />
          </svg>
        </div>
        <a ref={card} href={`/components/${seen}`} className={s.card}>
          <span aria-hidden inert className={s.view}>{pile.map(({ id, n }) => <Out key={n} id={id} first={!n} onThere={setSeen} />)}</span>
          <span className={s.about}><b>{lightById[seen].name}</b><span>{where.get(seen)![4]} KB</span></span>
        </a>
      </div>
    </section>
  );
}
