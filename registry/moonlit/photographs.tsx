"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told } from "./count";
import "./moonlit.css";
import "./block.css";
import "./photographs.css";

/*
 * A year of photographs, and how many of them are the same one.
 *
 * Every photograph is a small square in its own colour, stood in the week it was taken, so the year can be seen for
 * what it was: grey, then green, then a fortnight of blue. The tall weeks look like the best ones. Mostly they are
 * eleven of one boat. Keep one of each, and the ones that stay grow into the room the others leave, until they are
 * large enough to be pictures.
 */

export type Photograph = {
  id: string;
  at: Date;
  /** Its colours: the commonest first, and one or two more if you have them. Hex. */
  colours: string[];
  /** The ones that are nearly the same share this. */
  same?: string;
  /** What it is of. */
  of?: string;
  /** In bytes. */
  size?: number;
  /** You looked at it again. */
  seen?: boolean;
};
export type PhotographsProps = Omit<React.ComponentProps<"section">, "children"> & {
  photographs?: Photograph[];
  /** The first day. A year is drawn from it. */
  from?: Date;
  onKeep?: (kept: string[], put: string[]) => void;
  locale?: string;
};

const DAY = 864e5;

/** A year of pictures by the week, all of them or one of each. */
export function Photographs({ photographs = SAMPLE_PHOTOGRAPHS, from = new Date(2026, 0, 1), onKeep, locale = "en-GB", className, ...props }: PhotographsProps) {
  const reduced = useReducedMotion();
  const [one, setOne] = useState(false);
  const [near, setNear] = useState<{ week: number; i: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  const [size, setSize] = useState({ w: 700, h: 232 });
  /* on a phone a fortnight stands together, as a week would be too thin to see */
  const span = size.w < 460 ? 14 : 7;
  const count1 = Math.ceil(366 / span);

  /* in each week the ones that are alike lie together, and the one that is kept is the one that was looked at */
  const weeks = useMemo(() => {
    const out: { p: Photograph; kept: boolean; all: number; few: number }[][] = Array.from({ length: count1 }, () => []);
    const best = new Map<string, Photograph>();
    for (const p of photographs) if (p.same) {
      const b = best.get(p.same);
      if (!b || (p.seen && !b.seen)) best.set(p.same, p);
    }
    for (const p of [...photographs].sort((a, b) => a.at.getTime() - b.at.getTime())) {
      const d = (p.at.getTime() - from.getTime()) / DAY;
      const w = Math.floor(d / span);
      // the year is a year, however many weeks it is drawn in
      if (d >= 0 && d < 366) out[w].push({ p, kept: !p.same || best.get(p.same) === p, all: 0, few: 0 });
    }
    for (const w of out) {
      let few = 0;
      w.forEach((q, i) => {
        q.all = i;
        q.few = few;
        if (q.kept) few++;
      });
    }
    return out;
  }, [photographs, from, span, count1]);
  const flat = weeks.flat();
  const kept = flat.filter((q) => q.kept);
  const bytes = (l: typeof flat) => l.reduce((n, q) => n + (q.p.size ?? 0), 0) / 1e9;
  const seen = flat.filter((q) => q.p.seen).length;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    fit();
    return () => watch.disconnect();
  }, []);

  /* squares are drawn, as there are thousands. t goes from all of them, 0, to one of each, 1 */
  const wide = size.w / count1;
  /** As large as they can be with the tallest week still in the picture. */
  const fit = (most: number) => {
    for (let across = 1; across < 12; across++) {
      const cell = (wide - 1.5) / across;
      if (Math.ceil(most / across) * cell <= size.h) return { across, cell };
    }
    return { across: 12, cell: Math.min((wide - 1.5) / 12, size.h / (most / 12)) };
  };
  const many = fit(Math.max(...weeks.map((w) => w.length)));
  const few = fit(Math.max(...weeks.map((w) => w.filter((q) => q.kept).length)));
  const { across, cell } = one ? few : many;
  const lit = near ? weeks[near.week]?.[near.i] : undefined;
  const picked = lit?.p.same ?? lit?.p.id;
  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    el.width = Math.round(size.w * ratio);
    el.height = Math.round(size.h * ratio);
    const draw = (t: number) => {
      time.current = t;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, size.w, size.h);
      weeks.forEach((w, k) => {
        // each week sets off a little after the one before
        const u = Math.min(1, Math.max(0, t * 1.5 - (k / count1) * 0.5));
        const e = 1 - (1 - u) ** 4;
        for (const q of w) {
          const go = q.kept ? 1 : Math.max(0, 1 - u * 2.4);
          if (go <= 0) continue;
          const f = q.kept ? e : 0;
          const s = many.cell + (few.cell - many.cell) * f;
          const [ax, ay] = [(q.all % many.across) * many.cell, Math.floor(q.all / many.across) * many.cell];
          const [bx, by] = [(q.few % few.across) * few.cell, Math.floor(q.few / few.across) * few.cell];
          const x = k * wide + ax + (bx - ax) * f;
          const y = size.h - (ay + (by - ay) * f) - s;
          const mine = picked !== undefined && (q.p.same ?? q.p.id) === picked;
          c.globalAlpha = go * (picked === undefined || mine ? 1 : 0.28);
          const [sky, land = sky, front = land] = q.p.colours;
          const g = (s - (s > 5 ? 1 : 0.4)) * (q.kept ? 1 : 0.4 + go * 0.6);
          c.fillStyle = sky;
          c.fillRect(x, y, g, g);
          // when there is room, it is a small picture: what was behind, and what was in front
          if (s > 5) {
            c.fillStyle = land;
            c.fillRect(x, y + g * 0.54, g, g * 0.46);
            c.fillStyle = front;
            c.fillRect(x, y + g * 0.82, g, g * 0.18);
          }
        }
      });
      c.globalAlpha = 1;
    };
    const to = one ? 1 : 0;
    const was = time.current;
    if (reduced || Math.abs(was - to) < 0.001) return draw(to);
    let frame = 0;
    const began = performance.now();
    const step = (n: number) => {
      const p = Math.min(1, (n - began) / 1300);
      draw(was + (to - was) * p);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [weeks, size, wide, one, reduced, picked, many.across, many.cell, few.across, few.cell, count1]);

  const count = new Intl.NumberFormat(locale);
  const weight = (n: number) => `${n.toLocaleString(locale, { maximumFractionDigits: n < 10 ? 1 : 0 })} GB`;
  const shown = one ? kept.length : flat.length;
  const first = one ? "photographs, and one of each." : "photographs last year.";
  const second = one ? `${count.format(flat.length - kept.length)} were the same again, and ${weight(bytes(flat) - bytes(kept))} of them.` : `You have looked at ${count.format(seen)} of them since.`;
  const day = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const alike = lit?.p.same ? flat.filter((q) => q.p.same === lit.p.same).length : 1;

  const find = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const week = Math.min(count1 - 1, Math.max(0, Math.floor((e.clientX - r.left) / wide)));
    const col = Math.min(across - 1, Math.max(0, Math.floor((e.clientX - r.left - week * wide) / cell)));
    const row = Math.max(0, Math.floor((r.bottom - e.clientY) / cell));
    const list = weeks[week].filter((q) => !one || q.kept);
    if (!list.length) return setNear(null);
    const q = list[Math.min(list.length - 1, row * across + col)];
    setNear({ week, i: weeks[week].indexOf(q) });
  };
  const step = (by: number) => {
    // from one thing to the next, and not through eleven of the same boat
    const list = weeks.flatMap((w, week) => w.map((q, i) => ({ q, week, i }))).filter((x) => x.q.kept);
    const at = near ? list.findIndex((x) => x.week === near.week && (x.i === near.i || (picked !== undefined && x.q.p.same === picked))) : by > 0 ? -1 : list.length;
    const to = list[Math.min(list.length - 1, Math.max(0, at + by))];
    if (to) setNear({ week: to.week, i: to.i });
  };
  const top = lit ? size.h - Math.ceil((weeks[near!.week].filter((q) => !one || q.kept).length || 1) / across) * cell : 0;

  return (
    <section data-slot="moon-photographs" aria-label="A year of photographs" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={shown}
          ms={1300}
          format={(n) => count.format(Math.round(n))}
          said={`${count.format(shown)} ${first} ${second}`}
          action={
            kept.length < flat.length && (
              <Button
                size="sm"
                variant={one ? "secondary" : "primary"}
                register={false}
                className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5"
                onClick={() => {
                  setNear(null);
                  setOne(!one);
                  onKeep?.((one ? flat : kept).map((q) => q.p.id), one ? [] : flat.filter((q) => !q.kept).map((q) => q.p.id));
                }}
              >
                {one ? "Put them back" : "Keep one of each"}
              </Button>
            )
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>
        <div
          ref={box}
          role="group"
          tabIndex={0}
          aria-label="The year, by the week. The left and right arrows go from one thing to the next."
          className="moon-photos mt-6 h-[190px] @[560px]:h-[232px]"
          onPointerMove={find}
          onPointerDown={find}
          onPointerLeave={(e) => e.pointerType === "mouse" && setNear(null)}
          onBlur={() => setNear(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") return setNear(null);
            const by = { ArrowLeft: -1, ArrowRight: 1, PageDown: 25, PageUp: -25 }[e.key];
            if (!by) return;
            e.preventDefault();
            step(by);
          }}
        >
          <canvas ref={canvas} aria-hidden />
          {near && lit && (
            <>
              <span aria-hidden className="moon-photos-week" style={{ left: near.week * wide, width: cell * across }} />
              <span aria-hidden className="moon-say moon-photos-say" style={{ left: `clamp(0px, ${(near.week * wide - 90).toFixed(0)}px, calc(100% - 258px))`, bottom: Math.min(size.h - 30, size.h - top + 10) }}>
                <Print colours={lit.p.colours} />
                <span className="min-w-0">
                  <span className="block font-[560] text-foreground">{lit.p.of ?? "A photograph"}</span>
                  <span className="block text-muted-foreground tabular-nums">
                    {day.format(lit.p.at).replace(",", "")}
                    {alike > 1 && `. ${one ? `The best of ${alike}` : `${alike} of the same`}`}
                  </span>
                </span>
              </span>
            </>
          )}
        </div>
        <div aria-hidden className="mt-3 grid grid-cols-12 text-[11.5px]/[16px] text-(--moon-subtle-foreground)">
          {Array.from({ length: 12 }, (_, i) => {
            const d = new Date(from.getFullYear(), from.getMonth() + i, 1);
            return (
              <span key={i}>
                <span className="@[560px]:hidden">{d.toLocaleDateString(locale, { month: "narrow" })}</span>
                <span className="hidden @[560px]:inline">{d.toLocaleDateString(locale, { month: "short" })}</span>
              </span>
            );
          })}
        </div>
        <p className="sr-only" aria-live="polite">
          {lit ? `${lit.p.of ?? "A photograph"}, ${day.format(lit.p.at)}.${alike > 1 ? ` ${alike} of the same.` : ""}` : ""}
        </p>
      </div>
    </section>
  );
}

/** A photograph from nothing but its colours: sky, land and what was in front. */
const Print = ({ colours: [a, b = a, c = b] }: { colours: string[] }) => (
  <svg viewBox="0 0 58 44" className="moon-photos-print" preserveAspectRatio="none">
    <rect width="58" height="44" fill={a} />
    <path d="M0 27C12 20 22 25 32 22S50 17 58 21V44H0Z" fill={b} />
    <path d="M0 37C14 32 30 39 58 33V44H0Z" fill={c} />
  </svg>
);

/* ---- a sample year, somewhere with a harbour. The colours are what those things are ---- */
export const SAMPLE_PHOTOGRAPHS: Photograph[] = (() => {
  let seed = 71;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const shift = (hex: string, by: number) => {
    const n = parseInt(hex.slice(1), 16);
    const k = 1 + (chance() - 0.5) * by;
    return `#${[16, 8, 0].map((s) => Math.min(255, Math.max(0, Math.round(((n >> s) & 255) * k + (chance() - 0.5) * by * 30))).toString(16).padStart(2, "0")).join("")}`;
  };
  type Scene = [of: string, ...colours: string[]];
  const [winter, thaw, spring, sea, wood, supper, night, autumn, snow, xmas]: Scene[][] = [
    [["The quay in the rain", "#8b98a5", "#5d6975", "#3d444d"], ["Grey, from the kitchen", "#a7b0b8", "#77818a", "#4c545b"], ["The cat, asleep", "#7d6a58", "#c9b8a3", "#4a3f36"]],
    [["The first crocus", "#8f7bb0", "#6d8259", "#4a5a3d"], ["Mud, and a boot", "#7c6a54", "#5b4d3d", "#3a332b"], ["A good sky", "#9db9cf", "#7f8d86", "#55625a"]],
    [["The apple tree", "#e3c3c8", "#7f9f62", "#56733f"], ["Everybody on the grass", "#88a95f", "#5f8546", "#d9cba9"], ["The allotment", "#7a9a52", "#5d4a37", "#9ab36b"]],
    [["The boat, again", "#4f9fc4", "#2f7a9e", "#e4d2a6"], ["The sea, from the steps", "#62b0cf", "#3a86a8", "#1f5e7d"], ["Sand, and feet", "#e2cc9c", "#cdb17c", "#5fa9c7"], ["Swimming", "#3f94b8", "#7cc3d8", "#f0d9b5"]],
    [["The long walk", "#5d7a45", "#43603a", "#8d7a57"], ["Under the pines", "#3f5a3c", "#2b4030", "#7b6a4b"]],
    [["Supper", "#b5713f", "#7d4a2b", "#e4c9a0"], ["A cake", "#e6cfa8", "#b98250", "#8a3f35"], ["Soup", "#c97b32", "#8d5426", "#ecdcc0"]],
    [["The lights at the fair", "#2a2350", "#c9507a", "#e9b04a"], ["A band", "#3a1f45", "#8d2f6b", "#d98a3b"], ["The last bus", "#1c2233", "#3d4a66", "#e2b45c"]],
    [["The beeches", "#c67a2e", "#8f4e22", "#5b3a22"], ["Leaves on the car", "#d79a3a", "#a35c28", "#4a4d50"], ["A bonfire", "#d9632b", "#5c2a1a", "#1f1a1c"]],
    [["Snow, at last", "#e4eaf0", "#b9c6d3", "#7f8d9c"], ["The sledge", "#dfe7ee", "#c0453a", "#8b9aa9"]],
    [["The tree", "#2f5a3f", "#c3392f", "#e3bb57"], ["Everybody, in hats", "#b8322c", "#e4c9a4", "#3d5a45"]],
  ];
  // what each fortnight was made of, and how many things were worth stopping for
  const plan: [Scene[], Scene[], number, number][] = [
    [winter, supper, 12, 0.5], [snow, winter, 19, 0.75], [winter, supper, 11, 0.45], [winter, thaw, 13, 0.5], [thaw, winter, 14, 0.5], [thaw, spring, 16, 0.5], [spring, supper, 18, 0.6], [spring, thaw, 19, 0.55], [spring, wood, 22, 0.6], [wood, spring, 21, 0.55], [spring, supper, 24, 0.6], [wood, sea, 24, 0.6], [sea, supper, 27, 0.7], [sea, sea, 34, 0.9], [sea, night, 35, 0.9], [wood, sea, 28, 0.7], [supper, wood, 21, 0.55], [autumn, wood, 22, 0.55], [autumn, wood, 26, 0.65], [autumn, supper, 24, 0.6], [autumn, night, 25, 0.65], [night, winter, 19, 0.6], [winter, supper, 14, 0.5], [winter, night, 15, 0.5], [supper, winter, 18, 0.55], [xmas, supper, 30, 0.85], [xmas, night, 6, 0.7],
  ];
  const out: Photograph[] = [];
  plan.forEach(([main, other, things, often], f) => {
    for (let k = 0; k < things; k++) {
      const scene = (chance() < 0.72 ? main : other)[Math.floor(chance() * 3) % main.length] ?? main[0];
      const [of, ...colours] = scene;
      const at = Date.UTC(2026, 0, 1, 9) + (f * 14 + Math.floor(chance() * (f === 26 ? 1 : 14))) * DAY + chance() * 10 * 36e5;
      const n = chance() < often ? 2 + Math.floor(chance() ** 1.6 * 17) : 1;
      const base = colours.map((c) => shift(c, 0.28));
      const best = Math.floor(chance() * n);
      for (let i = 0; i < n; i++) out.push({ id: `${f}-${k}-${i}`, at: new Date(at + i * 2200), colours: base.map((c) => shift(c, 0.07)), same: n > 1 ? `${f}-${k}` : undefined, of, size: 3.1e6 + chance() * 2.4e6, seen: i === best && chance() < 0.34 });
    }
  });
  return out;
})();
