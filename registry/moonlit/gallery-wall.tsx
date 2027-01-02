"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HandClock } from "./hand-clock";
import "./moonlit.css";
import "./gallery-wall.css";

/*
 * Gallery wall: pictures of any shape, hung together.
 *
 * Nothing is cropped to fit a grid. The pictures are hung as they would be in a house: the most important
 * one first, in the middle, and each of the rest in the place that keeps the group closest, with the same
 * gap all round. The group is wide on a wide wall and tall on a narrow one.
 *
 * Every frame hangs from one nail. Brush past and it swings; take it by the edge and it turns under your
 * hand, and when you let go it swings and comes to rest, not always quite level, because a nail has some
 * grip. One is a little crooked to begin with. You may find that you have to straighten it.
 *
 * Where they hang is worked out once for each width. The swinging is one small loop that stops when the
 * last frame is still.
 */

export type GalleryPicture = {
  id?: string;
  src: string;
  /** What it shows, for people who can't see it. */
  alt: string;
  width: number;
  height: number;
  /** On the label beside it. */
  title?: string;
  /** How large it hangs beside the others: 2 has twice the area. */
  weight?: number;
};
export type GalleryFrame = "black" | "white" | "steel" | "blue";
export type GalleryWallProps = Omit<React.ComponentProps<"section">, "children"> & {
  pictures: readonly GalleryPicture[];
  /** What the pictures are of, or whose. */
  label: string;
  /** Space between frames, in pixels, on a wall 800 wide. */
  gap?: number;
  /** The mouldings, used in turn. */
  frames?: readonly GalleryFrame[];
  /** The colour of the wall. */
  wall?: string;
  /** A picture was chosen: open it, follow it. Without this the frames are only for looking at. */
  onChoose?: (picture: GalleryPicture, index: number) => void;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** A steady number for a picture, so it always hangs the same way. */
function chance(id: string, salt: number) {
  let h = 2166136261 ^ (salt * 2654435761);
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

type Box = { x: number; y: number; w: number; h: number };
type Hang = { boxes: Box[]; width: number; height: number };
const EDGE = 0.1; // frame and mount together, as a share of the picture's shorter side

/** Hangs them, in units of its own. `shape` is how wide the group should be for its height. */
function hang(pictures: readonly GalleryPicture[], gap: number, shape: number): Hang {
  const sizes = pictures.map((p, i) => {
    const r = p.width / p.height;
    const area = (p.weight ?? (i === 0 ? 1.7 : 0.82 + chance(p.id ?? p.src, 4) * 0.36)) * 1e4;
    const w = Math.sqrt(area * r);
    const h = w / r;
    const rim = Math.min(w, h) * EDGE;
    return { w: w + rim * 2, h: h + rim * 2 };
  });
  const placed: Box[] = [];
  sizes.forEach(({ w, h }, i) => {
    if (!i) return placed.push({ x: -w / 2, y: -h / 2, w, h });
    let best: Box | null = null;
    let least = Infinity;
    const group = (b?: Box) => {
      const all = b ? [...placed, b] : placed;
      return { l: Math.min(...all.map((q) => q.x)), t: Math.min(...all.map((q) => q.y)), r: Math.max(...all.map((q) => q.x + q.w)), b: Math.max(...all.map((q) => q.y + q.h)) };
    };
    const free = (b: Box) => placed.every((q) => b.x + b.w + gap <= q.x + 0.01 || b.x >= q.x + q.w + gap - 0.01 || b.y + b.h + gap <= q.y + 0.01 || b.y >= q.y + q.h + gap - 0.01);
    // against each side of each frame already up, level with one of its edges, or with another frame's
    const xs = placed.flatMap((q) => [q.x, q.x + q.w - w, q.x + q.w + gap, q.x - gap - w, q.x + q.w / 2 - w / 2]);
    const ys = placed.flatMap((q) => [q.y, q.y + q.h - h, q.y + q.h + gap, q.y - gap - h, q.y + q.h / 2 - h / 2]);
    for (const x of xs)
      for (const y of ys) {
        const b = { x, y, w, h };
        if (!free(b)) continue;
        const g = group(b);
        const [gw, gh] = [g.r - g.l, g.b - g.t];
        const cx = x + w / 2 - (g.l + g.r) / 2;
        const cy = y + h / 2 - (g.t + g.b) / 2;
        // the smallest group of the right shape, and then the nearest to its middle
        const cost = Math.max(gw / shape, gh) ** 2 * 3 + gw * gh * 1.2 + (cx * cx) / shape + cy * cy * shape;
        if (cost < least) [best, least] = [b, cost];
      }
    placed.push(best ?? { x: group().r + gap, y: -h / 2, w, h });
  });
  const l = Math.min(...placed.map((q) => q.x));
  const t = Math.min(...placed.map((q) => q.y));
  return { boxes: placed.map((q) => ({ ...q, x: q.x - l, y: q.y - t })), width: Math.max(...placed.map((q) => q.x + q.w)) - l, height: Math.max(...placed.map((q) => q.y + q.h)) - t };
}

type Swing = { a: number; v: number; held: boolean; bias: number; rest: boolean };

export function GalleryWall({ pictures, label, gap = 18, frames = ["black", "white", "steel"], wall, onChoose, className, style, ...props }: GalleryWallProps) {
  const [wide, setWide] = useState(800);
  const view = useRef<HTMLUListElement>(null);
  const els = useRef<(HTMLElement | null)[]>([]);
  const ids = pictures.map((p) => p.id ?? p.src);
  const key = ids.join("|");

  // five shapes of group, so a window being dragged doesn't rehang the wall at every pixel
  const shape = wide > 900 ? 2 : wide > 640 ? 1.62 : wide > 460 ? 1.2 : wide > 360 ? 0.86 : 0.74;
  const plan = useMemo(() => hang(pictures, (gap / 800) * Math.sqrt(pictures.length * 1.1e4 * shape) * 1.1, shape), [key, gap, shape]); // eslint-disable-line react-hooks/exhaustive-deps

  const m = useRef({ swings: [] as Swing[], raf: 0, last: 0, calm: false });
  const put = useCallback((i: number) => {
    const el = els.current[i];
    const s = m.current.swings[i];
    if (el && s) el.style.setProperty("--moon-wall-turn", `${s.a.toFixed(3)}deg`);
  }, []);
  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.034, (now - s.last) / 1000);
      s.last = now;
      let moving = false;
      s.swings.forEach((q, i) => {
        if (q.held || q.rest) return void (q.held && put(i));
        // a pendulum, with air and a dry nail: small swings stop where they are
        const steps = 2;
        for (let k = 0; k < steps; k++) {
          const h = dt / steps;
          q.v += (-46 * (q.a - q.bias) - 1.35 * q.v) * h;
          q.a += q.v * h;
        }
        if (Math.abs(q.v) < 0.85 && Math.abs(q.a - q.bias) < 0.42) {
          q.v = 0;
          // near enough to level is level
          if (Math.abs(q.a) < 0.42) q.a += (0 - q.a) * 0.3;
          if (Math.abs(q.a) < 0.02) q.a = 0;
          q.rest = Math.abs(q.a) >= 0.42 || q.a === 0;
        }
        if (!q.rest) moving = true;
        put(i);
      });
      s.raf = moving || s.swings.some((q) => q.held) ? requestAnimationFrame(frame) : 0;
    };
    s.raf = requestAnimationFrame(frame);
  }, [put]);
  const knock = (i: number, by: number) => {
    const q = m.current.swings[i];
    if (!q || m.current.calm) return;
    q.v = clamp(q.v + by, -70, 70);
    q.rest = false;
    run();
  };
  /** Turns it to an angle and leaves it there. */
  const set = (i: number, a: number) => {
    const q = m.current.swings[i];
    q.a = q.bias = Math.abs(a) < 0.42 ? 0 : clamp(a, -14, 14);
    q.v = 0;
    q.rest = true;
    put(i);
  };

  useIsoLayout(() => {
    const s = m.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // one hangs crooked, and has for years
    const one = ids.length > 2 ? 1 + Math.floor(chance(key, 9) * (ids.length - 1)) : -1;
    s.swings = ids.map((id, i) => {
      const a = i === one ? (chance(id, 2) > 0.5 ? 1 : -1) * (2 + chance(id, 6) * 1.1) : 0;
      return { a, v: 0, held: false, bias: a, rest: true };
    });
    ids.forEach((_, i) => put(i));
    const el = view.current!;
    const fit = () => setWide(el.clientWidth);
    fit();
    // the first time the pictures are simply there; after that they glide when the wall is hung again
    requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute("data-hung", "")));
    const size = new ResizeObserver(fit);
    size.observe(el);
    return () => {
      size.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [key, put]); // eslint-disable-line react-hooks/exhaustive-deps

  /* taken by the edge */
  const hold = useRef<{ id: number; i: number; off: number; moved: number; x: number; y: number; clock: HandClock } | null>(null);
  const angle = (i: number, e: React.PointerEvent) => {
    const slot = els.current[i]!.parentElement!.getBoundingClientRect();
    return (Math.atan2(slot.left + slot.width / 2 - e.clientX, Math.max(24, e.clientY - slot.top + 8)) * 180) / Math.PI;
  };
  const down = (i: number) => (e: React.PointerEvent) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const q = m.current.swings[i];
    hold.current = { id: e.pointerId, i, off: q.a - angle(i, e), moved: 0, x: e.clientX, y: e.clientY, clock: new HandClock(e) };
  };
  const move = (i: number) => (e: React.PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) {
      // brushing past
      if (e.pointerType === "mouse" && !e.buttons && Math.abs(e.movementX) > 7) knock(i, clamp(-e.movementX * 0.3, -11, 11));
      return;
    }
    h.moved += Math.hypot(e.clientX - h.x, e.clientY - h.y);
    h.x = e.clientX;
    h.y = e.clientY;
    if (h.moved < 5) return;
    const q = m.current.swings[i];
    const a = clamp(angle(i, e) + h.off, -24, 24);
    const dt = Math.max(6, h.clock.since(e)) / 1000;
    q.v += ((a - q.a) / dt - q.v) * h.clock.weight(0.4);
    q.a = a;
    q.held = true;
    q.rest = false;
    run();
  };
  const up = (i: number) => (e: React.PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    hold.current = null;
    const q = m.current.swings[i];
    if (!q.held) return;
    q.held = false;
    // put back gently it stays as it was put; let go of on the move, it swings, and finds level
    const gentle = Math.abs(q.v) < 14 || h.clock.since(e) > 80;
    if (m.current.calm || (gentle && Math.abs(q.a) < 5)) return set(i, q.a);
    q.v = gentle ? 0 : clamp(q.v, -60, 60);
    q.bias = (Math.random() - 0.5) * 1.5;
    run();
  };

  const scale = 100 / plan.width;
  return (
    <section data-slot="moon-gallery-wall" aria-label={label} className={cn("moon-wall", className)} style={{ ...(wall && ({ "--moon-wall-paint": wall } as React.CSSProperties)), ...style }} {...props}>
      <ul ref={view} className="moon-wall-hang" style={{ aspectRatio: `${plan.width} / ${plan.height}` }}>
        {pictures.map((p, i) => {
          const b = plan.boxes[i];
          const rim = Math.min(b.w, b.h) / (1 + 2 * EDGE) * EDGE;
          const inside = (
            <>
              <span className="moon-wall-mount" style={{ padding: `${((rim * 0.62) / b.w) * 100}%` }}>
                <img src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" decoding="async" draggable={false} />
              </span>
            </>
          );
          const hand = {
            ref: (el: HTMLElement | null) => {
              els.current[i] = el;
            },
            className: "moon-wall-frame",
            "data-frame": frames[i % frames.length],
            style: { "--moon-wall-rim": `${((rim * 0.38) / b.w) * 100}cqw` } as React.CSSProperties,
            onPointerDown: down(i),
            onPointerMove: move(i),
            onPointerUp: up(i),
            onPointerCancel: up(i),
            onKeyDown: (e: React.KeyboardEvent) => {
              const by = { ArrowLeft: 0.7, ArrowRight: -0.7 }[e.key];
              if (!by) return;
              e.preventDefault();
              set(i, m.current.swings[i].a + by);
            },
          };
          return (
            <li key={ids[i]} style={{ left: `${b.x * scale}%`, top: `${(b.y / plan.height) * 100}%`, width: `${b.w * scale}%`, height: `${(b.h / plan.height) * 100}%` }}>
              {onChoose ? (
                <button
                  type="button"
                  {...hand}
                  onClick={(e) => {
                    // not if it has just been straightened
                    if (e.detail && hold.current === null && m.current.swings[i].v === 0 && !m.current.swings[i].held) onChoose(p, i);
                    else if (!e.detail) onChoose(p, i);
                  }}
                >
                  {inside}
                </button>
              ) : (
                <div tabIndex={0} role="group" aria-label={p.title ?? p.alt} {...hand}>{inside}</div>
              )}
              {p.title && <span className="moon-wall-label" aria-hidden>{p.title}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
