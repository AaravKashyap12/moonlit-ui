"use client";

import { useEffect, useRef } from "react";
import { clamp, grounds, mix, smooth } from "@/registry/moonlit/engrave";

/*
 * The air over the journey: what its sky becomes on the way up the page. Each rule is the colour of the sky at that
 * hour. At the foot they are so thick that they meet; higher up they are thinner, and then they are paper. The night
 * goes up a good way further than the day.
 */

/** The same light as the picture's own (registry/moonlit/trip-view.tsx), for the top of its sky. */
const DUSK = [38, 66, 158];
function top(hour: number, rises: number, sets: number) {
  const h = ((hour % 24) + 24) % 24;
  const t = smooth(rises - 1.1, rises + 1.9, h) * (1 - smooth(sets - 2.9, sets + 1.9, h));
  const low = 0.92 * Math.exp(-(((h - sets - 0.1) / 1.15) ** 2)) + 0.5 * Math.exp(-(((h - rises) / 0.8) ** 2));
  return (grounds(t)[0].match(/\d+/g) ?? []).map((v, j) => Math.round(mix(Number(v) * 0.88, DUSK[j], low * 0.5)));
}
/** How a cloud lies, the same every time. 0 to 1. */
const grain = (x: number, y: number) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };
const cloud = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return mix(mix(grain(i, j), grain(i + 1, j), u), mix(grain(i, j + 1), grain(i + 1, j + 1), u), v);
};

/** `from` and `to`: the hours at the two ends of the picture. `sun`: when it is up that day. */
export function Air({ from, to, sun: { rises, sets }, className }: { from: number; to: number; sun: { rises: number; sets: number }; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!, c = el.getContext("2d")!;
    const draw = () => {
      const k = Math.min(2, devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      el.width = Math.round(w * k); el.height = Math.round(h * k);
      c.setTransform(k, 0, 0, k, 0, 0);
      const ink = c.createLinearGradient(0, 0, w, 0);
      for (let i = 0; i <= 96; i++) ink.addColorStop(i / 96, `rgb(${top(from + ((to - from) * i) / 96, rises, sets).join(" ")})`);
      c.fillStyle = ink;
      // it may only rise where there are no words: to the right of them, if there is room, and otherwise not at all
      const words = Math.min(104, Math.max(20, w * 0.064)) + 600, room = w - words;
      const day = w < 760 ? 34 : 58, night = room < 260 ? day + 12 : Math.min(h - 84, 380), from0 = room < 260 ? 0.4 : (words - 150) / w;
      const gap = 4.6;
      // from the picture upwards, and the first of it is solid, so that there is no join
      c.fillRect(0, h - 3, w, 4);
      for (let y = 0, n = 0; y < h; y += gap, n++) {
        const base = Math.round((h - y - gap / 2) * k) / k;
        const half = (x: number) => {
          const v = x / w, reach = mix(day, night, smooth(from0, 0.9, v) ** 1.35);
          // the cloud makes the edge of it ragged, and leaves the foot alone
          const lies = (cloud(x / 290 + 3, y / 34) * 0.6 + cloud(x / 110 + 8, y / 13) * 0.4 - 0.5) * 0.62;
          const t = 1.12 - y / reach + lies * smooth(0, 46, y);
          return y < 7 ? gap * 0.6 : clamp(t) ** 1.6 * gap * 0.55;
        };
        const on: [number, number][] = [];
        const cut = () => { if (on.length > 2) { c.beginPath(); on.forEach(([x, q], i) => c[i ? "lineTo" : "moveTo"](x, base - q)); for (let i = on.length - 1; i >= 0; i--) c.lineTo(on[i][0], base + on[i][1]); c.fill(); } on.length = 0; };
        for (let x = 0; x <= w + 5; x += 5) {
          const q = half(x);
          if (q < 0.2) { if (on.length) { on.push([x, 0]); cut(); } continue; }
          if (!on.length && x) on.push([x - 5, 0]);
          on.push([x, q]);
        }
        cut();
      }
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => { ro.disconnect(); el.width = el.height = 0; };
  }, [from, to, rises, sets]);
  return <canvas ref={ref} aria-hidden className={className} />;
}
