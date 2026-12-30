"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./album.css";

/*
 * Album: photographs set like type.
 *
 * Every picture is a word, whole, and every line is filled from edge to edge. A day is a word as well: its
 * date stands in the line in front of its first picture. So a day with one picture takes one picture's room,
 * and not a row and a heading of its own, and the order is the order you read in.
 *
 * The lines are broken as a good typesetter would break a paragraph, looking at all of it at once, so that no
 * line is much taller than the next, and a date is never left at the end of one. Smaller or larger, by the
 * buttons, a pinch or the wheel with Control held, and the pictures run on into their new lines.
 */

export type AlbumPicture = {
  id?: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  /** The day it was taken: "2027-05-12". Pictures of one day stand together. */
  date?: string;
};
export type AlbumProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** In the order they should be read. */
  pictures: readonly AlbumPicture[];
  /** What the pictures are of, or whose. */
  label: string;
  /** How large, from 0, the smallest, to 5, if you change it yourself. */
  size?: number;
  /** How large to begin with. */
  defaultSize?: number;
  onSizeChange?: (size: number) => void;
  /** Space between pictures, in pixels. */
  gap?: number;
  /** The buttons for smaller and larger. */
  controls?: boolean;
  /** A picture was chosen: open it. Without this they are only for looking at. */
  onChoose?: (picture: AlbumPicture, index: number) => void;
  locale?: string;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** How tall a line is, near enough, at each size. */
const TALL = [58, 86, 126, 184, 262, 380];
const DAY = 54; // how wide a date is
const SMALL = 40; // and in the smallest lines

type Word = { day: string } | { pic: number };
type Spot = { x: number; y: number; w: number; h: number };

/** Breaks the words into lines that fill the width, all of them as nearly the same height as can be. */
function setLines(list: readonly Word[], ratio: (i: number) => number, wide: number, tall: number, gap: number, day: number): { spots: Spot[]; height: number } {
  const n = list.length;
  const best = new Array<number>(n + 1).fill(Infinity);
  const from = new Array<number>(n + 1).fill(0);
  const high = new Array<number>(n + 1).fill(tall);
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    let [r, fixed, pics] = [0, -gap, 0];
    for (let i = end - 1; i >= 0; i--) {
      const w = list[i];
      fixed += gap;
      if ("day" in w) fixed += day;
      else {
        r += ratio(w.pic);
        pics++;
      }
      if (!r) continue;
      const h = (wide - fixed) / r;
      if (h < tall * 0.45 && pics > 1) break;
      const last = end === n;
      // a short last line is left short; a date at the end of a line belongs to the next
      let cost = last && h > tall ? 0.02 : ((h - tall) / tall) ** 2 * (h > tall ? 1 : 1.5);
      if (!last && "day" in list[end - 1]) cost += 40;
      if (best[i] + cost < best[end]) [best[end], from[end], high[end]] = [best[i] + cost, i, last ? Math.min(h, tall) : h];
    }
  }
  const lines: [number, number, number][] = [];
  for (let e = n; e > 0; e = from[e]) lines.unshift([from[e], e, high[e]]);
  const spots: Spot[] = [];
  let y = 0;
  for (const [a, b, h] of lines) {
    let x = 0;
    for (let i = a; i < b; i++) {
      const w = list[i];
      const width = "day" in w ? day : ratio(w.pic) * h;
      spots.push({ x, y, w: width, h });
      x += width + gap;
    }
    y += h + gap;
  }
  return { spots, height: Math.max(0, y - gap) };
}

export function Album({ pictures, label, size: given, defaultSize = 3, onSizeChange, gap = 6, controls = true, onChoose, locale, className, ...props }: AlbumProps) {
  const [own, setOwn] = useState(defaultSize);
  const size = clamp(Math.round(given ?? own), 0, TALL.length - 1);
  const [wide, setWide] = useState(960);
  const view = useRef<HTMLDivElement>(null);
  const days = useMemo(() => {
    const list: { key: string; date?: string; pics: number[] }[] = [];
    pictures.forEach((p, i) => {
      const last = list[list.length - 1];
      if (last && last.date === p.date) last.pics.push(i);
      else list.push({ key: `${p.date ?? "none"} ${i}`, date: p.date, pics: [i] });
    });
    return list;
  }, [pictures]);
  const words = useMemo(() => days.flatMap((d): Word[] => [...(d.date ? [{ day: d.key }] : []), ...d.pics.map((pic) => ({ pic }))]), [days]);
  // on a narrow page the lines are a little lower, or a line would be one picture
  const tall = TALL[size] * clamp(wide / 760, 0.62, 1);
  const day = tall < 80 ? SMALL : DAY;
  const { spots, height } = useMemo(() => setLines(words, (i) => pictures[i].width / pictures[i].height, wide, tall, gap, day), [words, pictures, wide, tall, gap, day]);
  const where = useMemo(() => new Map(words.map((w, i) => ["day" in w ? w.day : w.pic, spots[i]] as const)), [words, spots]);
  const say = useMemo(() => {
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...o });
    const [n, m, w, all] = [f({ day: "numeric" }), f({ month: "short" }), f({ weekday: "short" }), f({ weekday: "long", day: "numeric", month: "long", year: "numeric" })];
    return (d: string) => { const t = new Date(`${d.slice(0, 10)}T00:00:00Z`); if (Number.isNaN(+t)) return { n: "", m: d, w: "", all: d }; return { n: n.format(t).replace(/\D+$/, ""), m: m.format(t), w: w.format(t), all: all.format(t) }; };
  }, [locale]);

  /* smaller and larger: every picture goes from where it was to where it is */
  const before = useRef<{ at: Map<string, DOMRect>; hold: string | null; y: number } | null>(null);
  const live = useRef({ size, tell: onSizeChange });
  /** Notes where every picture is, and which one is to stay at its height: the one in the middle of the screen, or under the fingers. */
  const note = useCallback((mid: number) => {
    const at = new Map<string, DOMRect>();
    let [hold, near, y]: [string | null, number, number] = [null, Infinity, 0];
    view.current?.querySelectorAll<HTMLElement>("[data-spot]").forEach((el) => {
      const b = el.getBoundingClientRect();
      at.set(el.dataset.spot!, b);
      const d = Math.abs(b.top + b.height / 2 - mid);
      if (d < near) [hold, near, y] = [el.dataset.spot!, d, b.top + b.height / 2];
    });
    before.current = { at, hold, y };
  }, []);
  // changed from outside: look now, while they are still where they were
  if (live.current.size !== size && !before.current && view.current) note(innerHeight / 2);
  live.current = { size, tell: onSizeChange };
  const to = useCallback((next: number, clientY?: number) => {
    const n = clamp(next, 0, TALL.length - 1);
    if (n === live.current.size) return;
    note(clientY ?? innerHeight / 2);
    setOwn(n);
    live.current.tell?.(n);
  }, [note]);
  useIsoLayout(() => {
    const was = before.current;
    before.current = null;
    if (!was) return;
    const v = view.current!;
    const box = v.getBoundingClientRect();
    if (was.hold && (box.top < 0 || box.bottom > innerHeight)) {
      const b = v.querySelector(`[data-spot="${was.hold}"]`)?.getBoundingClientRect();
      if (b) scrollBy({ top: b.top + b.height / 2 - was.y, behavior: "instant" });
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const all: Animation[] = [];
    v.querySelectorAll<HTMLElement>("[data-spot]").forEach((el) => {
      const a = was.at.get(el.dataset.spot!);
      const b = el.getBoundingClientRect();
      if (!a || !b.width || ((a.bottom < -200 || a.top > innerHeight + 200) && (b.bottom < -200 || b.top > innerHeight + 200))) return;
      const flat = el.dataset.day !== undefined;
      const k = flat ? 1 : a.width / b.width;
      all.push(el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${k})` }, { transform: "none" }], { duration: 640, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }));
    });
    return () => all.forEach((a) => a.cancel());
  }, [size]);

  useIsoLayout(() => {
    const v = view.current!;
    const fit = () => setWide(v.clientWidth || 960);
    fit();
    const change = new ResizeObserver(fit);
    change.observe(v);
    /* a pinch on a trackpad comes as the wheel with Control held */
    let spun = 0;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      spun += e.deltaY * (e.deltaMode ? 16 : 1);
      if (Math.abs(spun) < 34) return;
      to(live.current.size + (spun < 0 ? 1 : -1), e.clientY);
      spun = 0;
    };
    const fingers = new Map<number, PointerEvent>();
    let apart = 0;
    const span = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      fingers.set(e.pointerId, e);
      if (fingers.size === 2) apart = span();
    };
    const move = (e: PointerEvent) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, e);
      if (fingers.size !== 2) return;
      const k = span() / apart;
      if (k < 1.4 && k > 0.71) return;
      apart = span();
      to(live.current.size + (k > 1 ? 1 : -1), e.clientY);
    };
    const up = (e: PointerEvent) => fingers.delete(e.pointerId);
    v.addEventListener("wheel", wheel, { passive: false });
    v.addEventListener("pointerdown", down);
    v.addEventListener("pointermove", move);
    for (const t of ["pointerup", "pointercancel"] as const) addEventListener(t, up);
    return () => {
      change.disconnect();
      v.removeEventListener("wheel", wheel);
      v.removeEventListener("pointerdown", down);
      v.removeEventListener("pointermove", move);
      for (const t of ["pointerup", "pointercancel"] as const) removeEventListener(t, up);
    };
  }, [to]);

  const place = (s: Spot | undefined): React.CSSProperties => s ? { left: `${((s.x / wide) * 100).toFixed(4)}%`, top: s.y, width: `${((s.w / wide) * 100).toFixed(4)}%`, height: s.h } : {};
  return (
    <section data-slot="moon-album" aria-label={label} className={cn("moon-album", className)} {...props}>
      {controls && (
        <div className="moon-album-bar">
          <p>{label}</p>
          <div role="group" aria-label="Size">
            <button type="button" aria-label="Smaller" disabled={size === 0} onClick={() => to(size - 1)}><Minus aria-hidden /></button>
            <button type="button" aria-label="Larger" disabled={size === TALL.length - 1} onClick={() => to(size + 1)}><Plus aria-hidden /></button>
          </div>
        </div>
      )}
      <div ref={view} className="moon-album-view" style={{ height }}>
        {days.map((d) => {
          const t = d.date ? say(d.date) : null;
          return (
            <div key={d.key} role="group" aria-label={t ? `${t.all}, ${d.pics.length} ${d.pics.length === 1 ? "picture" : "pictures"}` : undefined}>
              {t && (
                <time dateTime={d.date} data-spot={d.key} data-day="" data-small={day === SMALL || undefined} className="moon-album-day" style={place(where.get(d.key))} aria-hidden>
                  <span>{t.w}</span><b>{t.n}</b><span>{t.m}</span>
                </time>
              )}
              {d.pics.map((i) => {
                const p = pictures[i];
                const img = <img src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" decoding="async" draggable={false} />;
                const same = { "data-spot": `p${i}`, className: "moon-album-picture", style: place(where.get(i)) };
                return onChoose ? <button key={p.id ?? i} type="button" onClick={() => onChoose(p, i)} {...same}>{img}</button> : <div key={p.id ?? i} {...same}>{img}</div>;
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
