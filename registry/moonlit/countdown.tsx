"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./countdown.css";

/*
 * Countdown: a picture engraved a line at a time, and finished on the day.
 *
 * The picture is cut in level lines, from the top, each as thick as the picture is dark there. How many have
 * been cut is how much of the wait is over, and the tool stands where the work has got to. There is a little
 * more to see every day, which is a reason to come back. When the moment comes the last line is finished and
 * the picture is printed in its own colours.
 *
 * Everything is drawn on an ordinary canvas, and only when the tool has moved by a pixel. The figures change
 * once a second while they are on screen. The same on a server and in a browser: the time is put in once the
 * page is alive.
 */

type When = Date | string | number;
export type CountdownProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** The moment it is all for. */
  to: When;
  /** When the counting began: no line had been cut. */
  from: When;
  /** The picture. A few clear shapes, light and dark, are best. */
  src: string;
  /** What the picture shows. Said when it is finished. */
  alt: string;
  width: number;
  height: number;
  /** What is being waited for: "Until we fly". */
  label?: string;
  /** What to say when it is over, in place of the figures. */
  done?: React.ReactNode;
  onDone?: () => void;
  /** How many lines the picture is cut in. */
  lines?: number;
  /** The moment to show. The present, and it keeps up, when left out. */
  at?: When;
  locale?: string;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const INTRO = 1500;
const PRINT = 1800;

export function Countdown({ to, from, src, alt, width, height, label, done = "It is here.", onDone, lines = 84, at, locale, className, ...props }: CountdownProps) {
  const end = +new Date(to) || 0;
  const start = Math.min(+new Date(from) || 0, end - 1);
  const fixed = at === undefined ? undefined : +new Date(at);
  const many = Math.max(8, Math.round(lines));
  const [now, setNow] = useState<number | null>(fixed ?? null);
  if (fixed !== undefined && now !== fixed) setNow(fixed);
  const over = now !== null && now >= end;

  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tool = useRef<HTMLDivElement>(null);
  const tell = useRef(onDone);
  tell.current = onDone;
  const m = useRef({ tones: null as Float32Array | null, cols: 0, picture: null as HTMLImageElement | null, cut: -1, want: 0, sweep: 0, from: 0, begun: 0, printed: 0, printing: 0, raf: 0, calm: false, seen: false, told: false });

  /** What fraction of the lines should have been cut by then. */
  const share = useCallback((ms: number) => clamp((ms - start) / (end - start), 0, 1) * many, [start, end, many]);

  const paint = useCallback(() => {
    const s = m.current;
    const v = view.current;
    const c = canvas.current;
    if (!v || !c) return;
    const d = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [v.clientWidth, v.clientHeight];
    if (w < 8) return;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
    }
    const g = c.getContext("2d")!;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    const css = getComputedStyle(v);
    g.fillStyle = css.color;
    const pitch = h / many;
    const cut = Math.max(0, s.cut);
    const whole = Math.floor(cut);
    // ruled across first, as faintly as can be seen
    g.globalAlpha = 0.16;
    for (let l = whole; l < many; l++) g.fillRect(l === whole ? (cut - whole) * w : 0, (l + 0.5) * pitch - 0.25, w, 0.5);
    g.globalAlpha = 1;
    if (s.tones) {
      const night = css.getPropertyValue("--moon-countdown-night").trim() === "1";
      const step = w / (s.cols - 1);
      for (let l = 0; l < Math.min(many, whole + 1); l++) {
        const until = l < whole ? w : (cut - whole) * w;
        if (until <= 0) continue;
        const y = (l + 0.5) * pitch;
        const half = (i: number) => {
          const dark = s.tones![l * s.cols + i];
          return (0.05 + 0.9 * (night ? (1 - dark) ** 1.7 : dark)) * pitch * 0.5;
        };
        const n = Math.min(s.cols - 1, Math.ceil(until / step));
        g.beginPath();
        g.moveTo(0, y - half(0));
        for (let i = 1; i <= n; i++) g.lineTo(Math.min(until, i * step), y - half(i) * (i === n && l === whole ? 0.2 : 1));
        for (let i = n; i >= 0; i--) g.lineTo(Math.min(until, i * step), y + half(i) * (i === n && l === whole ? 0.2 : 1));
        g.fill();
      }
    }
    // printed in its own colours over the lines, from the top down
    if (s.printed > 0 && s.picture) {
      const colour = document.createElement("canvas");
      colour.width = c.width;
      colour.height = c.height;
      const u = colour.getContext("2d")!;
      u.setTransform(d, 0, 0, d, 0, 0);
      u.drawImage(s.picture, 0, 0, w, h);
      if (s.printed < 1) {
        const edge = s.printed * (h + 90) - 90;
        const q = u.createLinearGradient(0, edge, 0, edge + 90);
        q.addColorStop(0, "#000");
        q.addColorStop(1, "rgb(0 0 0 / 0)");
        u.globalCompositeOperation = "destination-in";
        u.fillStyle = q;
        u.fillRect(0, 0, w, h);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(colour, 0, 0);
    }
    const t = tool.current;
    if (t) {
      t.hidden = cut >= many || !s.tones;
      // held more upright towards the right-hand side, so the handle stays over the plate
      const x = cut - whole;
      const lean = Math.max(16, 90 - (Math.asin(clamp(((1 - x) * w + 1) / 118, 0, 1)) * 180) / Math.PI);
      t.style.transform = `translate(${(x * w).toFixed(2)}px, ${((whole + 0.5) * pitch).toFixed(2)}px) rotate(${-lean.toFixed(1)}deg)`;
    }
  }, [many]);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    const frame = (t: number) => {
      s.raf = 0;
      let moving = false;
      if (s.begun) {
        const k = clamp((t - s.begun) / INTRO, 0, 1);
        s.cut = s.from + (s.want - s.from) * smooth(k);
        if (k < 1) moving = true;
        else s.begun = 0;
      } else s.cut = s.want;
      if (s.printing && !s.begun) {
        s.printed = clamp((t - s.printing) / PRINT, 0, 1);
        if (s.printed < 1) moving = true;
        else s.printing = 0;
      }
      paint();
      if (moving) s.raf = requestAnimationFrame(frame);
    };
    s.raf = requestAnimationFrame(frame);
  }, [paint]);

  /* how dark the picture is, along every line */
  useIsoLayout(() => {
    const s = m.current;
    let live = true;
    s.tones = null;
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.src = src;
    i.decode().then(() => {
      if (!live) return;
      s.picture = i;
      const cols = 360;
      const c = document.createElement("canvas");
      c.width = cols;
      c.height = many * 2;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.imageSmoothingQuality = "high";
      g.drawImage(i, 0, 0, c.width, c.height);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      const tones = new Float32Array(cols * many);
      for (let l = 0; l < many; l++)
        for (let x = 0; x < cols; x++) {
          let v = 0;
          for (const r of [l * 2, l * 2 + 1]) {
            const o = (r * cols + x) * 4;
            v += (0.3 * px[o] + 0.59 * px[o + 1] + 0.11 * px[o + 2]) / 510;
          }
          tones[l * cols + x] = 1 - v;
        }
      // the whole run from paper to black, whatever the picture was
      const order = Float32Array.from(tones).sort();
      const [lo, hi] = [order[Math.floor(order.length * 0.02)], order[Math.floor(order.length * 0.98)]];
      for (let k = 0; k < tones.length; k++) tones[k] = clamp((tones[k] - lo) / Math.max(0.08, hi - lo), 0, 1);
      s.tones = tones;
      s.cols = cols;
      if (s.seen && !s.begun) run();
    }, () => {});
    return () => { live = false; };
  }, [src, many, run]);

  /* the time */
  useIsoLayout(() => {
    const s = m.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      clearTimeout(timer);
      const ms = fixed ?? Date.now();
      s.want = share(ms);
      if (fixed === undefined) setNow(ms);
      if (ms >= end) {
        if (!s.told) {
          s.told = true;
          // here already when the page opened: nothing to announce
          if (s.seen && s.cut >= 0 && s.cut < many && !s.calm) s.printing = performance.now();
          else s.printed = 1;
          if (s.seen) tell.current?.();
        }
        run();
        return;
      }
      s.told = false;
      s.printed = s.printing = 0;
      if (!s.seen) return;
      const px = Math.abs(s.want - s.cut) * (view.current?.clientWidth ?? 0);
      if (px >= 0.5 && !s.begun) run();
      if (fixed !== undefined || document.hidden) return;
      // a line in less than a minute is a line you can watch being cut
      const quick = (end - start) / many < 6e4 && !s.calm;
      if (quick) run();
      timer = setTimeout(tick, quick ? 33 : ((end - ms) % 1000 || 1000) + 4);
    };
    const eye = new IntersectionObserver(([e]) => {
      if (s.seen === e.isIntersecting) return;
      s.seen = e.isIntersecting;
      if (s.seen && s.cut < 0) {
        s.want = share(fixed ?? Date.now());
        s.cut = s.from = 0;
        if (s.calm || s.want >= many) s.cut = s.want;
        else s.begun = performance.now();
        run();
      }
      tick();
    }, { threshold: 0.2 });
    eye.observe(view.current!);
    const size = new ResizeObserver(() => !s.raf && paint());
    size.observe(view.current!);
    const look = new MutationObserver(() => paint());
    look.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    document.addEventListener("visibilitychange", tick);
    tick();
    return () => {
      clearTimeout(timer);
      eye.disconnect();
      size.disconnect();
      look.disconnect();
      document.removeEventListener("visibilitychange", tick);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.seen = false;
    };
  }, [fixed, share, start, end, many, run, paint]);

  const say = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const left = now === null ? null : Math.max(0, Math.ceil((end - now) / 1000));
  const [d, h, mi, se] = left === null ? [0, 0, 0, 0] : [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  const units: [number, string][] = [[d, d === 1 ? "day" : "days"], [h, "h"], [mi, "min"], [se, "s"]];
  const cut = now === null ? 0 : Math.floor(share(now));
  /** When the next line is begun, in one round figure. */
  const next = useMemo(() => {
    if (now === null) return "";
    const s = Math.max(1, Math.round((start + ((cut + 1) / many) * (end - start) - now) / 1000));
    if (s >= 172800) return `${Math.round(s / 86400)} days`;
    if (s >= 5400) return `${Math.round(s / 3600)} hours`;
    if (s >= 90) return `${Math.round(s / 60)} minutes`;
    return s >= 60 ? "a minute" : "a moment";
  }, [now, cut, many, start, end]);

  return (
    <figure data-slot="moon-countdown" className={cn("moon-countdown", className)} data-over={over || undefined} {...props}>
      <div ref={view} className="moon-countdown-view" style={{ aspectRatio: `${width} / ${height}` }}>
        <canvas ref={canvas} role="img" aria-label={over ? alt : `A picture being engraved. ${cut} of ${many} lines are cut`} />
        <div ref={tool} className="moon-countdown-tool" aria-hidden hidden>
          <svg viewBox="0 -14 118 28" width="118" height="28">
            <path d="M0 0 L9 -4.2 L70 -4.2 L70 3.6 L6 3.6 Z" className="moon-countdown-steel" />
            <path d="M0 0 L9 -4.2 L70 -4.2 L70 -1.2 L8 -1.2 Z" className="moon-countdown-shine" />
            <path d="M70 -5.4 h7 v10 h-7 z" className="moon-countdown-ring" />
            <path d="M77 -5 C88 -5 90 -12.6 101 -12.6 C112 -12.6 117 -6 117 0 C117 5.4 112 7.4 101 7.4 C92 7.4 88 5 77 5 Z" className="moon-countdown-wood" />
          </svg>
        </div>
      </div>
      <figcaption className="moon-countdown-foot">
        {over ? (
          <p className="moon-countdown-done" role="status">{done}</p>
        ) : (
          <>
            {label && <p className="moon-countdown-label">{label}</p>}
            <p className="moon-countdown-left" role="timer" dir="ltr">
              {units.map(([n, u], i) => (i > 0 || d > 0) && (
                <span key={i}><b>{left === null ? "\u2007" : i ? String(n).padStart(2, "0") : say.format(n)}</b>{u}</span>
              ))}
            </p>
            <p className="moon-countdown-note">{now === null ? "\u00a0" : `${cut} of ${many} lines cut. Next one in ${next}.`}</p>
          </>
        )}
      </figcaption>
    </figure>
  );
}
