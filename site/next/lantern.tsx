"use client";

import { useEffect, useRef } from "react";
import styles from "./next.module.css";

/*
 * A voice you can see. A moon ruled in fine lines, each of them a piece of the sound: while it listens they
 * move with your voice; while it thinks the moon goes through its phases; and when it answers it turns out to
 * be a lantern, and lights up.
 */
export type Voice = "listening" | "thinking" | "speaking";

export function Lantern({ voice, size = 148 }: { voice: Voice; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef(voice);
  useEffect(() => void (state.current = voice), [voice]);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext("2d")!;
    const dpr = Math.min(3, devicePixelRatio || 1);
    c.width = c.height = size * dpr;
    const R = size / 2 - 9;
    const N = 19;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, last = performance.now(), warm = 0, wave = 0, turn = 0, seen = true;
    const noise = (x: number, s: number) => Math.sin(x * 1.7 + s * 2.1) * 0.5 + Math.sin(x * 3.1 - s * 1.3) * 0.3 + Math.sin(x * 5.3 + s * 3.7) * 0.2;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000;
      last = now;
      const to = (v: number, goal: number, k: number) => v + (goal - v) * (1 - Math.exp(-dt * k));
      warm = to(warm, state.current === "speaking" ? 1 : 0, 3.4);
      wave = to(wave, state.current === "listening" ? 1 : state.current === "speaking" ? 0.5 : 0, 4);
      turn = to(turn, state.current === "thinking" ? 1 : 0, 3);
      const css = getComputedStyle(c);
      const ink = css.getPropertyValue("--foreground").trim() || "#17171a";
      // how loud it is just now: words, with gaps between them
      const loud = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.3) * 0.6 + Math.sin(t * 5.9) * 0.4) ** 0.7;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      g.translate(size / 2, size / 2);
      if (warm > 0.01) {
        const glow = g.createRadialGradient(0, 0, 0, 0, 0, R);
        // a flame behind paper: white where it is, and no more than honey at the rim
        glow.addColorStop(0, "#fffdf4");
        glow.addColorStop(0.45, "#fff0c8");
        glow.addColorStop(0.8, "#fbdb9c");
        glow.addColorStop(1, "#eebf74");
        g.globalAlpha = warm;
        g.fillStyle = glow;
        g.beginPath();
        g.arc(0, 0, R, 0, 7);
        g.fill();
        g.globalAlpha = 1;
      }
      // lit from behind, the lines are dark whatever the page is
      const line = warm > 0.5 ? "#2b2010" : ink;
      g.strokeStyle = line;
      g.fillStyle = line;
      g.globalAlpha = 0.9 - warm * 0.12;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(0, 0, R, 0, 7);
      g.stroke();
      // where the dark begins, as the moon turns: -1 to 1 across it
      const phase = Math.cos(t * 1.5);
      for (let i = 0; i < N; i++) {
        const y0 = ((i + 0.5) / N) * 2 - 1;
        const half = Math.sqrt(1 - y0 * y0) * R;
        const n = Math.max(8, Math.round(half / 2.2));
        const up: [number, number][] = [], lo: [number, number][] = [];
        for (let k = 0; k <= n; k++) {
          const u = (k / n) * 2 - 1, x = u * half;
          const env = Math.cos((u * Math.PI) / 2) ** 1.4 * (1 - y0 * y0 * 0.7);
          const y = y0 * R + noise(u * 3.2 + i * 0.55, t * 2.2) * env * wave * loud * 8.5;
          const shade = 0.34 + 0.22 * Math.sin(u * 2.1 + i * 0.5) * Math.cos(y0 * 3) + 0.5 * env * wave * loud * Math.abs(noise(u * 4 + i, t * 3));
          const dark = 1 / (1 + Math.exp(-(u - phase * 0.98) * 11));
          const w = ((2 * R) / N) * Math.min(0.9, shade * (1 - turn) + (0.07 + 0.72 * dark) * turn) * (1 - warm * 0.42);
          up.push([x, y - w / 2]);
          lo.push([x, y + w / 2]);
        }
        g.beginPath();
        up.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
        lo.reverse().forEach(([x, y]) => g.lineTo(x, y));
        g.fill();
      }
      g.globalAlpha = 1;
      if (seen && !still) frame = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      const now = e.isIntersecting;
      if (now && !seen) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
      seen = now;
    });
    io.observe(c);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [size]);
  return <canvas ref={ref} aria-hidden data-voice={voice} className={styles.lantern} style={{ width: size, height: size }} />;
}
