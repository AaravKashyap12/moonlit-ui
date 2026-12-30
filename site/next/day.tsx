"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./next.module.css";

/*
 * One light for the whole page. The sun and the moon sit at the two ends of a
 * rod, as in an orrery: take either and turn it. Everything on the page is a
 * thing lying under that light, so each shadow swings and stretches with it,
 * and when the sun goes down the page goes dark because it is dark.
 */

const TAU = Math.PI * 2;
const ease = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const wrap = (h: number) => ((h % 24) + 24) % 24;
const clock = (h: number) => {
  const m = Math.round((wrap(h) * 60) / 6) * 6;
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const isNight = (h: number) => h >= 18.15 || h < 5.85;

export function Day({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLButtonElement>(null);
  const moon = useRef<HTMLButtonElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const hour = useRef(14.1);
  const frame = useRef(0);
  const [night, setNight] = useState(false);
  const [touched, setTouched] = useState(false);
  // the colours being chosen between: /next?c=ink, night, seal or moon
  const [c, setC] = useState("ink");
  useEffect(() => setC(new URLSearchParams(location.search).get("c") ?? "ink"), []);

  const paint = useCallback((h: number) => {
    const el = root.current;
    const s = sky.current;
    if (!el || !s) return;
    hour.current = wrap(h);
    const W = s.clientWidth, H = s.clientHeight;
    const cx = W / 2, rx = Math.min(W * 0.455, 760), ry = H - 78;
    const a = ((hour.current - 6) / 12) * Math.PI;
    const at = (q: number) => ({ x: cx - rx * Math.cos(q), y: H - ry * Math.sin(q) });
    const dark = isNight(hour.current);
    const lit = dark ? a - Math.PI : a;
    const up = Math.max(0, Math.sin(lit));
    const long = up * 0.95 + 0.36;
    el.style.setProperty("--lx", ((Math.cos(lit) * 1.45) / long).toFixed(3));
    el.style.setProperty("--ly", ((0.42 + 0.58 * up) / long).toFixed(3));
    el.style.setProperty("--low", ((1 - up) ** 1.6).toFixed(3));
    for (const [ref, q] of [[sun, a], [moon, a - Math.PI]] as const) {
      const p = at(q);
      if (!ref.current) continue;
      ref.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      // well under the edge of the world it isn't there at all, unless it is in the hand
      ref.current.style.visibility = Math.sin(q) < -0.24 && !ref.current.matches(":active") ? "hidden" : "visible";
    }
    const p = at(lit);
    if (glow.current) glow.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    if (time.current) {
      time.current.textContent = clock(hour.current);
      time.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      time.current.toggleAttribute("data-left", p.x > W - 170);
    }
    for (const b of [sun.current, moon.current]) b?.setAttribute("aria-valuetext", clock(hour.current));
    setNight(dark);
  }, []);

  const go = useCallback((to: number, ms: number) => {
    cancelAnimationFrame(frame.current);
    const from = hour.current;
    const by = to - from;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return paint(to);
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      paint(from + by * ease(k));
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [paint]);

  useEffect(() => {
    const late = document.documentElement.classList.contains("dark");
    // it opens early and runs to its hour, so the first thing seen is the light moving
    paint(late ? 18.7 : 7.4);
    const t = setTimeout(() => go(late ? 22 : 14.1, 3200), 250);
    const again = () => paint(hour.current);
    addEventListener("resize", again);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(frame.current);
      removeEventListener("resize", again);
    };
  }, [go, paint]);

  const hold = (e: React.PointerEvent<HTMLButtonElement>, half: number) => {
    if (e.button) return;
    e.preventDefault();
    const b = e.currentTarget;
    b.setPointerCapture(e.pointerId);
    b.focus({ focusVisible: false } as FocusOptions);
    cancelAnimationFrame(frame.current);
    setTouched(true);
    const s = sky.current!;
    const move = (m: PointerEvent) => {
      if (!m.buttons) return end();
      const r = s.getBoundingClientRect();
      const rx = Math.min(r.width * 0.455, 760), ry = r.height - 78;
      const a = Math.atan2((r.bottom - m.clientY) / ry, (r.left + r.width / 2 - m.clientX) / rx);
      // it can be pushed a little under the edge of the world, and no further
      const clear = Math.max(-0.12, Math.min(Math.PI + 0.12, a < -Math.PI / 2 ? a + TAU : a));
      paint(6 + (clear / Math.PI) * 12 + half);
    };
    const end = () => {
      b.removeEventListener("pointermove", move);
      b.removeEventListener("pointerup", end);
      b.removeEventListener("pointercancel", end);
      if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
      // left on the edge, it goes on by itself: night falls, or it gets light
      const h = hour.current;
      if (h > 17.4 && h < 19) go(22, 2400);
      else if (h > 5 && h < 6.6) go(9.6, 2400);
    };
    b.addEventListener("pointermove", move);
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", end);
  };
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5 }[e.key];
    if (!by) return;
    e.preventDefault();
    setTouched(true);
    go(hour.current + by, 260);
  };

  const body = (kind: "sun" | "moon", half: number, ref: React.RefObject<HTMLButtonElement | null>) => (
    <button
      ref={ref}
      type="button"
      role="slider"
      aria-label={kind === "sun" ? "Time of day. Move the sun." : "Time of day. Move the moon."}
      aria-valuemin={0}
      aria-valuemax={24}
      aria-valuenow={Math.round(hour.current)}
      className={cn(styles.body, styles[kind])}
      onPointerDown={(e) => hold(e, half)}
      onKeyDown={keys}
    >
      <span />
    </button>
  );

  return (
    <div ref={root} data-c={c} data-night={night || undefined} className={cn(styles.day, night ? "dark" : "light", className)}>
      <div ref={sky} className={styles.sky}>
        <div ref={glow} className={styles.glow} aria-hidden>
          <span />
        </div>
        <svg aria-hidden className={styles.arc} preserveAspectRatio="none" viewBox="0 0 1000 500">
          <ellipse cx="500" cy="500" rx="455" ry="422" vectorEffect="non-scaling-stroke" />
        </svg>
        {body("sun", 0, sun)}
        {body("moon", 12, moon)}
        <span ref={time} className={styles.time} data-touched={touched || undefined} aria-hidden />
      </div>
      {children}
      {/* a tree outside, on the wall and everything hung on it */}
      <div aria-hidden className={styles.boughs}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/boughs.avif" alt="" draggable={false} />
      </div>
    </div>
  );
}
