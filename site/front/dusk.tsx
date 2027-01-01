"use client";

import { useEffect, useRef } from "react";

/*
 * Dusk, by the hand that engraved the night. A night is made of rules so thick
 * that they meet; here thin ones, far apart on the paper, thicken and draw
 * together until it is dark. Where they swell there is cloud. Scrolling brings
 * it on: the dark climbs the page as the reader goes down it.
 *
 * On an ink page it is dark already, and only pale hairlines draw together.
 *
 * It is worked out from the night upwards, as a morning would be, and drawn the
 * other way up: `y` is how far a rule is from the night.
 */

/** The night's ink, and what it thins to. */
const INKS: [number, number, number][] = [[9, 14, 28], [17, 26, 52], [48, 60, 94], [138, 146, 168], [226, 227, 231]];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => ((t = clamp(t)), t * t * (3 - 2 * t));
const ink = (t: number) => {
  const p = clamp(t) * (INKS.length - 1), i = Math.min(INKS.length - 2, Math.floor(p)), k = p - i;
  return INKS[i].map((c, n) => Math.round(c + (INKS[i + 1][n] - c) * k)).join(" ");
};
/** The same everywhere and every time: how a cloud lies at a place. 0 to 1. */
const grain = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const cloud = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  const top = grain(i, j) + (grain(i + 1, j) - grain(i, j)) * u, foot = grain(i, j + 1) + (grain(i + 1, j + 1) - grain(i, j + 1)) * u;
  return top + (foot - top) * v;
};

/** The widest gap between two rules, in px: the one by the paper. */
const WIDEST = 96;

export function Dusk({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!, pen = el.getContext("2d")!, root = document.documentElement;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let W = 0, H = 0, frame = 0, near = true, dark = root.classList.contains("dark");
    const step = 10;
    /** `cloud`: how the cloud lies along it, worked out once; only the light changes. */
    let rules: { y: number; gap: number; cloud: Float32Array }[] = [];

    const size = () => {
      const box = el.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
      W = box.width; H = box.height;
      el.width = Math.round(W * k); el.height = Math.round(H * k);
      pen.setTransform(k, 0, 0, k, 0, 0);
      // close together by the night, then further and further apart
      const lines: { y: number; gap: number }[] = [];
      for (let y = 0; y < H - WIDEST * 0.45; ) { const gap = 6.5 + (WIDEST - 6.5) * clamp((y / H - 0.5) / 0.5) ** 2.6; lines.push({ y, gap }); y += gap; }
      // the last one lies along the edge of the paper
      const foot = lines.at(-1)!, over = (H - 0.5) / (foot.y + foot.gap / 2);
      rules = lines.map((r) => {
        const y = r.y * over, gap = r.gap * over, mid = y + gap / 2, cloudy = new Float32Array(Math.ceil(W / step) + 1);
        for (let i = 0; i < cloudy.length; i++) cloudy[i] = (cloud((i * step) / 330 + 7, mid / 34) * 0.65 + cloud((i * step) / 120, mid / 15) * 0.35 - 0.5) * 0.95;
        return { y, gap, cloud: cloudy };
      });
      draw();
    };

    const draw = () => {
      frame = 0;
      if (!W) return;
      const top = el.getBoundingClientRect().top, view = innerHeight;
      // 0 when the strip is about to come into the window, 1 when its foot is well up it
      const come = calm.matches ? 0.7 : clamp((view - top) / (H + view * 0.4));
      pen.clearRect(0, 0, W, H);
      pen.save();
      pen.translate(0, H);
      pen.scale(1, -1);
      if (dark) {
        // the night's own blue goes down into the ink of the page
        const down = pen.createLinearGradient(0, 0, 0, H);
        down.addColorStop(0, "rgb(9 14 28)");
        down.addColorStop(0.75, "rgb(9 14 28 / 0)");
        pen.fillStyle = down;
        pen.fillRect(0, 0, W, H);
      }
      const edge = H * (0.3 + 0.24 * come), soft = H * 0.34;
      for (const { y, gap, cloud: lies } of rules) {
        // only what is in the window, or about to be
        const at = top + H - y - gap;
        if (at + gap < -260 || at > view + 260) continue;
        const night = 1 - smooth((y - (edge - soft)) / (2 * soft));
        const mid = y + gap / 2;
        if (dark) {
          pen.fillStyle = `rgb(214 226 255 / ${((0.05 + 0.13 * night) * smooth((y / H) * 3.2)).toFixed(3)})`;
          pen.fillRect(0, Math.round(mid), W, 1);
          continue;
        }
        pen.fillStyle = `rgb(${ink(1 - night)})`;
        // past 1 there is no paper left between two rules
        const reach = 1.1 * night;
        // a rule is a shape: its two edges part and close as the light on it changes
        const swell = smooth(night * 2.4) * smooth((1.1 - reach) * 2.2);
        if (swell < 0.01) {
          const h = reach >= 1 ? gap / 2 + 0.6 : Math.max(0.5, (reach * gap) / 2);
          pen.fillRect(0, mid - h, W, 2 * h);
          continue;
        }
        const half = (i: number) => { const t = reach + lies[i] * swell; return t >= 1 ? gap / 2 + 0.6 : Math.max(0.5, (clamp(t) * gap) / 2); };
        pen.beginPath();
        pen.moveTo(0, mid - half(0));
        for (let i = 1; i < lies.length; i++) pen.lineTo(i * step, mid - half(i));
        for (let i = lies.length - 1; i >= 0; i--) pen.lineTo(i * step, mid + half(i));
        pen.fill();
      }
      pen.restore();
    };
    const ask = () => { if (near && !frame) frame = requestAnimationFrame(draw); };
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { near = e.isIntersecting; ask(); }, { rootMargin: "200px" });
    const mo = new MutationObserver(() => { dark = root.classList.contains("dark"); near = true; ask(); });
    ro.observe(el); io.observe(el); mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    addEventListener("scroll", ask, { passive: true });
    return () => { ro.disconnect(); io.disconnect(); mo.disconnect(); removeEventListener("scroll", ask); cancelAnimationFrame(frame); };
  }, []);
  return <canvas ref={ref} aria-hidden className={className} />;
}
