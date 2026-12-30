"use client";

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CopyButton } from "./copy-button";
import { GL_HEAD, dropGl, printGl, type GlTexture } from "./shared-gl";
import "./moonlit.css";
import "./rubbing.css";

/*
 * Rubbing: something raised lies under a sheet of thin paper. Go over it with the side of the pencil and
 * it comes up, as a coin does.
 *
 * Lead catches on what stands up and skips over what doesn't, and it catches most of all on an edge. The
 * paper has a tooth of its own, so one pass gives a grey hint and three give the words. Lift the pencil
 * whenever you like: what is rubbed stays rubbed.
 *
 * The relief is drawn once, from your words. Rubbing is kept in a small canvas, and a shader puts the two
 * together with the grain of the paper, only while the pencil moves (shared-gl.ts). There is a button that
 * does the rubbing, for anybody who can't or would rather not, and it is what a screen reader is given.
 */

export type RubbingRef = {
  /** Rub all of it. */
  rub: () => void;
};
export type RubbingProps = Omit<React.ComponentProps<"figure">, "children" | "ref"> & {
  ref?: React.Ref<RubbingRef>;
  /** What is under the paper. */
  says: string;
  /** A line in small letters: under the words on a plate, round the rim of a coin. */
  small?: string;
  /** A picture in the middle of a coin. Its darkness is what stands up. */
  picture?: string;
  shape?: "plate" | "coin";
  /** The words to begin with, under the paper. */
  invitation?: string;
  /** Said when it has been found, in place of the words themselves. */
  reward?: React.ReactNode;
  /** A button to copy the words, for a code. */
  copy?: boolean;
  /** Enough has been rubbed to read it. */
  onFound?: () => void;
  /** Rubs a corner when it is first seen, so people know what it is. */
  hint?: boolean;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const RATIO = { plate: 1.9, coin: 1.25 } as const;
const MASK = 420; // the rubbing is kept this wide
const GRID = 48; // and judged on squares this many to a side
const ENOUGH = 0.82;

const SHADER = `${GL_HEAD}
uniform sampler2D relief, rubbed; uniform vec2 size; uniform float scale; uniform vec3 paper, lead;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 q = at * size / scale;                                      // page pixels
  vec2 e = 1.3 * scale / size;
  float h = texture(relief, at).r;
  float hx = texture(relief, at + vec2(e.x, 0)).r - texture(relief, at - vec2(e.x, 0)).r, hy = texture(relief, at + vec2(0, e.y)).r - texture(relief, at - vec2(0, e.y)).r;
  float edge = clamp(length(vec2(hx, hy)) * 1.1, 0., 1.);
  float r = texture(rubbed, at).r;
  // the tooth of the paper, and the way the strokes ran
  float tooth = noise(q * .95) * .45 + noise(q * 1.9 + 7.) * .55;
  vec2 way = mat2(.91, .41, -.41, .91) * q;
  float stroke = noise(vec2(way.x * .30, way.y * .022)) * .62 + noise(vec2(way.x * .75, way.y * .04) + 9.) * .38;
  float lean = noise(q * .021 + 3.);                               // a hand never presses evenly
  float tone = r * (mix(.36, .98, h) + .26 * edge) * mix(.62, 1.30, stroke) * mix(.82, 1.12, lean);
  float mark = smoothstep(tooth - .46, tooth + .44, tone * 1.12 - .10) * smoothstep(0., .22, r);
  mark *= mix(.50, .94, h) * mix(.86, 1.06, stroke);
  vec3 c = paper * (1. - .018 * (noise(q * .9) - .5) - .010 * (noise(q * .13) - .5));
  // it can just be felt before it is rubbed: the paper lies over it, lit from the upper left
  c += (hx * -.6 + hy * -.8) * -.030;
  c = mix(c, lead, clamp(mark, 0., .95));
  ink = vec4(c, 1.);
}`;

function rgb(color: string): [number, number, number] {
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = color;
  g.fillRect(0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return [r / 255, gr / 255, b / 255];
}

/** What stands up: white where it does. */
function strike(w: number, h: number, shape: "plate" | "coin", says: string, small: string | undefined, picture: HTMLImageElement | null, font: string) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  g.fillStyle = g.strokeStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const fit = (text: string, weight: number, size: number, wide: number) => {
    g.font = `${weight} ${size}px ${font}`;
    const s = size * Math.min(1, wide / Math.max(1, g.measureText(text).width));
    g.font = `${weight} ${s}px ${font}`;
    return s;
  };
  const middle = (text: string, x: number, y: number) => {
    const b = g.measureText(text);
    g.fillText(text, x, y + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
  };
  if (shape === "plate") {
    const m = h * 0.13;
    g.lineWidth = h * 0.022;
    g.beginPath();
    g.roundRect(m, m, w - m * 2, h - m * 2, h * 0.07);
    g.stroke();
    // a row of beads inside the line
    const inset = m + h * 0.06;
    const [bw, bh] = [w - inset * 2, h - inset * 2];
    const nx = Math.round(bw / (h * 0.042));
    const ny = Math.round(bh / (h * 0.042));
    const bead = (x: number, y: number) => { g.beginPath(); g.arc(x, y, h * 0.0125, 0, 7); g.fill(); };
    for (let i = 0; i <= nx; i++) for (const y of [inset, inset + bh]) bead(inset + (bw * i) / nx, y);
    for (let i = 1; i < ny; i++) for (const x of [inset, inset + bw]) bead(x, inset + (bh * i) / ny);
    fit(says, 800, h * 0.36, bw * 0.84);
    middle(says, w / 2, h * (small ? 0.455 : 0.5));
    if (small) {
      fit(small, 640, h * 0.088, bw * 0.8);
      middle(small, w / 2, h * 0.715);
    }
    return c;
  }
  const [cx, cy, R] = [w / 2, h / 2, h * 0.435];
  g.lineWidth = R * 0.05;
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.stroke();
  const beads = 88;
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * Math.PI * 2;
    g.beginPath();
    g.arc(cx + Math.cos(a) * R * 0.925, cy + Math.sin(a) * R * 0.925, R * 0.015, 0, 7);
    g.fill();
  }
  if (picture) {
    const s = R * 1.26;
    const p = document.createElement("canvas");
    p.width = p.height = Math.round(s);
    const q = p.getContext("2d")!;
    q.fillStyle = "#fff";
    q.fillRect(0, 0, p.width, p.height);
    q.drawImage(picture, 0, 0, p.width, p.height);
    const d = q.getImageData(0, 0, p.width, p.height);
    for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 - (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3;
    q.putImageData(d, 0, 0);
    g.globalCompositeOperation = "lighten";
    g.drawImage(p, cx - s / 2, cy - s / 2 - (says ? R * 0.1 : 0));
    g.globalCompositeOperation = "source-over";
  }
  fit(says, 800, picture ? R * 0.2 : R * 0.62, R * (picture ? 0.8 : 1.18));
  middle(says, cx, picture ? cy + R * 0.585 : cy);
  if (small) {
    // round the rim, from the left over the top
    const size = R * 0.135;
    g.font = `720 ${size}px ${font}`;
    const letters = [...small.toUpperCase()];
    const gap = size * 0.16;
    const wide = letters.map((l) => g.measureText(l).width + gap);
    const at = R * 0.755;
    let a = -Math.min(wide.reduce((s, v) => s + v, 0), at * Math.PI * 1.35) / at / 2;
    letters.forEach((l, i) => {
      a += wide[i] / at / 2;
      g.save();
      g.translate(cx + Math.sin(a) * at, cy - Math.cos(a) * at);
      g.rotate(a);
      g.fillText(l, 0, 0);
      g.restore();
      a += wide[i] / at / 2;
    });
  }
  return c;
}

type Point = { x: number; y: number };

export function Rubbing({ ref, says, small, picture, shape = "plate", invitation = "Rub the paper to read it", reward, copy = true, onFound, hint = true, className, ...props }: RubbingProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pencil = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState(false);
  const [plain, setPlain] = useState(false);
  const tell = useRef(onFound);
  tell.current = onFound;
  const m = useRef({ relief: null as GlTexture | null, mask: null as HTMLCanvasElement | null, sent: null as GlTexture | null, raised: new Uint8Array(GRID * GRID), many: 1, gone: new Float32Array(GRID * GRID), pen: null as Point | null, raf: 0, auto: 0, dirty: false, found: false, held: false, asked: false });

  const paint = useCallback(() => {
    const s = m.current;
    const v = sheet.current;
    if (!v || !s.relief || !s.mask || !canvas.current) return;
    const d = Math.min(2, devicePixelRatio || 1);
    if (!s.sent || s.dirty) {
      if (s.sent) dropGl(s.sent);
      s.sent = { source: s.mask };
      s.dirty = false;
    }
    const css = getComputedStyle(v);
    const ok = printGl({ out: canvas.current, width: Math.round(v.clientWidth * d), height: Math.round(v.clientHeight * d), shader: SHADER, pictures: { relief: s.relief, rubbed: s.sent }, values: { size: [v.clientWidth * d, v.clientHeight * d], scale: d, paper: rgb(css.backgroundColor), lead: rgb(css.color) } });
    if (!ok) setPlain(true);
  }, []);
  const soon = useCallback(() => {
    const s = m.current;
    if (!s.raf) s.raf = requestAnimationFrame(() => { s.raf = 0; paint(); });
  }, [paint]);

  /** Where the pencil is, in shares of the sheet; put away, it goes off to one side. */
  const place = useCallback((to: Point, away = false) => {
    const [p, v] = [pencil.current, sheet.current];
    if (!p || !v) return;
    p.toggleAttribute("data-away", away);
    p.style.transform = `translate(${(to.x * v.clientWidth).toFixed(1)}px, ${(to.y * v.clientHeight).toFixed(1)}px)`;
  }, []);
  /** One movement of the pencil, in shares of the sheet. */
  const go = useCallback((to: Point, press = 1) => {
    const s = m.current;
    const v = sheet.current;
    if (!s.mask || !v) return;
    const g = s.mask.getContext("2d")!;
    const [w, h] = [s.mask.width, s.mask.height];
    const from = s.pen ?? to;
    const R = 27; // the side of a lead, in the mask's own pixels
    const far = Math.hypot((to.x - from.x) * w, (to.y - from.y) * h);
    const steps = Math.max(1, Math.ceil(far / (R * 0.2)));
    g.globalCompositeOperation = "lighter";
    for (let i = 1; i <= steps; i++) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const y = from.y + ((to.y - from.y) * i) / steps;
      const q = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, R);
      const k = 0.092 * press;
      q.addColorStop(0, `rgb(255 0 0 / ${k})`);
      q.addColorStop(0.55, `rgb(255 0 0 / ${k * 0.85})`);
      q.addColorStop(1, "rgb(255 0 0 / 0)");
      g.fillStyle = q;
      g.fillRect(x * w - R, y * h - R, R * 2, R * 2);
      const [rx, ry] = [(R / w) * GRID, (R / h) * GRID];
      for (let j = Math.max(0, Math.floor(y * GRID - ry)); j <= Math.min(GRID - 1, y * GRID + ry); j++)
        for (let l = Math.max(0, Math.floor(x * GRID - rx)); l <= Math.min(GRID - 1, x * GRID + rx); l++) {
          const d = Math.hypot((l + 0.5 - x * GRID) / rx, (j + 0.5 - y * GRID) / ry);
          if (d < 1) s.gone[j * GRID + l] += k * (1 - d * d);
        }
    }
    s.pen = to;
    s.dirty = true;
    place(to);
    soon();
    if (s.found) return;
    let n = 0;
    s.raised.forEach((r, i) => { if (r && s.gone[i] > 0.3) n++; });
    if (n / s.many > ENOUGH) {
      s.found = true;
      setFound(true);
      tell.current?.();
    }
  }, [soon, place]);

  /** The pencil goes to and fro by itself between two edges of the sheet. */
  const byItself = useCallback((from: number, to: number, ms: number, turns: number, press: number, low = 0.12, high = 0.88) => {
    const s = m.current;
    cancelAnimationFrame(s.auto);
    s.pen = null;
    const spot = (k: number): Point => {
      const t = k * turns;
      const zig = Math.abs(((t + 1) % 2) - 1);
      const e = zig * zig * (3 - 2 * zig);
      return { x: from + (to - from) * k + (e - 0.5) * 0.09, y: high + (low - high) * e };
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (let i = 0; i <= turns * 12; i++) go(spot(i / (turns * 12)), press);
      s.pen = null;
      if (to > 0.9) place({ x: 1.1, y: 0.7 }, true);
      return;
    }
    const t0 = performance.now();
    let was = 0;
    const frame = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      // never so long a step that a corner is cut
      const n = Math.max(1, Math.ceil((k - was) * turns * 10));
      for (let i = 1; i <= n; i++) go(spot(was + ((k - was) * i) / n), press);
      was = k;
      if (k < 1 && !s.held) s.auto = requestAnimationFrame(frame);
      else {
        s.auto = 0;
        if (s.held) return;
        s.pen = null;
        if (to > 0.9) place({ x: 1.1, y: 0.7 }, true);
      }
    };
    s.auto = requestAnimationFrame(frame);
  }, [go, place]);
  const all = useCallback(() => {
    m.current.asked = true;
    byItself(0.03, 0.97, 2300, 22, 1.7, 0.05, 0.95);
  }, [byItself]);
  useImperativeHandle(ref, () => ({ rub: all }), [all]);

  useIsoLayout(() => {
    const s = m.current;
    const v = sheet.current!;
    let live = true;
    let art: HTMLImageElement | null = null;
    let wide = 0;
    const mask = document.createElement("canvas");
    mask.width = MASK;
    mask.height = Math.round(MASK / RATIO[shape]);
    mask.getContext("2d")!.fillRect(0, 0, mask.width, mask.height);
    s.mask = mask;
    s.gone.fill(0);
    s.found = false;
    s.dirty = true;
    setFound(false);
    place({ x: 0.46, y: 0.3 });
    const make = () => {
      if (!live || v.clientWidth < 40) return;
      wide = v.clientWidth;
      const d = Math.min(2, devicePixelRatio || 1);
      const [w, h] = [Math.round(v.clientWidth * d), Math.round(v.clientHeight * d)];
      const c = strike(w, h, shape, says, small, art, getComputedStyle(v).fontFamily);
      if (s.relief) dropGl(s.relief);
      s.relief = { source: c };
      // which squares have something standing up in them
      const t = document.createElement("canvas");
      t.width = t.height = GRID;
      const g = t.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(c, 0, 0, GRID, GRID);
      const px = g.getImageData(0, 0, GRID, GRID).data;
      s.many = 0;
      for (let i = 0; i < GRID * GRID; i++) {
        // what is written counts, and the border doesn't
        const [x, y] = [(i % GRID) / GRID, Math.floor(i / GRID) / GRID];
        const inside = shape === "plate" ? x > 0.13 && x < 0.87 && y > 0.24 && y < 0.8 : Math.hypot((x - 0.5) * RATIO.coin, y - 0.5) < 0.36;
        s.raised[i] = inside && px[i * 4] > 60 ? 1 : 0;
        s.many += s.raised[i];
      }
      s.many ||= 1;
      paint();
    };
    make();
    if (picture) {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.src = picture;
      i.decode().then(() => { art = i; make(); }, () => {});
    }
    void document.fonts?.ready.then(make);
    const size = new ResizeObserver(() => Math.abs(v.clientWidth - wide) >= 1 && make());
    size.observe(v);
    const look = new MutationObserver(() => paint());
    look.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => {
      live = false;
      size.disconnect();
      look.disconnect();
      cancelAnimationFrame(s.raf);
      cancelAnimationFrame(s.auto);
      s.raf = 0;
      for (const t of [s.relief, s.sent]) if (t) dropGl(t);
      s.relief = s.sent = null;
    };
  }, [says, small, picture, shape, paint, place]);

  /* the first strokes, so people know what it is */
  useEffect(() => {
    if (!hint) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      eye.disconnect();
      timer = setTimeout(() => { if (!m.current.held && !m.current.asked && !m.current.found) byItself(0.13, 0.36, 900, 9, 1.05, 0.2, 0.8); }, 400);
    }, { threshold: 0.6 });
    eye.observe(sheet.current!);
    return () => {
      eye.disconnect();
      clearTimeout(timer);
    };
  }, [hint, byItself, says, shape, small, picture]);

  const spot = (e: { clientX: number; clientY: number }): Point => {
    const b = sheet.current!.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height };
  };
  const lift = () => {
    m.current.held = false;
    m.current.pen = null;
  };

  return (
    <figure data-slot="moon-rubbing" className={cn("moon-rubbing", className)} data-found={found || undefined} {...props}>
      <div
        ref={sheet}
        className="moon-rubbing-sheet"
        style={{ aspectRatio: RATIO[shape] }}
        data-plain={plain || undefined}
        onPointerDown={(e) => {
          if (e.button) return;
          const s = m.current;
          cancelAnimationFrame(s.auto);
          s.auto = 0;
          s.held = true;
          s.pen = null;
          e.currentTarget.setPointerCapture(e.pointerId);
          go(spot(e));
        }}
        onPointerMove={(e) => {
          const s = m.current;
          // over the paper but not on it: the pencil is where the hand is all the same
          if (!s.held) return void (e.pointerType === "mouse" && !s.auto && place(spot(e)));
          const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
          for (const p of list.length ? list : [e.nativeEvent]) go(spot(p));
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        <canvas ref={canvas} role="img" aria-label={found ? `A pencil rubbing. It says ${says}${small ? `, ${small}` : ""}` : "A sheet of paper with something raised under it"} />
        {plain && found && <span className="moon-rubbing-plain">{says}</span>}
        <div ref={pencil} className="moon-rubbing-pencil" aria-hidden>
          <svg viewBox="0 -14 150 28" width="150" height="28">
            <path d="M0 3 L23 -8.4 L23 9.6 Z" className="moon-rubbing-wood" />
            <path d="M0 3 L8.6 -1.3 L8.6 5.4 Z" className="moon-rubbing-lead" />
            <path d="M23 -8.4 Q20.4 -5.4 23 -2.6 Q19.8 .8 23 3.6 Q20.6 6.6 23 9.6 L141 9.6 L141 -8.4 Z" className="moon-rubbing-body" />
            <path d="M22.6 -2.6 L141 -2.6 L141 3.6 L22.6 3.6 Z" className="moon-rubbing-face" />
            <path d="M141 -8.4 Q146 -8.4 146 .6 Q146 9.6 141 9.6 Z" className="moon-rubbing-end" />
          </svg>
        </div>
      </div>
      <figcaption className="moon-rubbing-foot">
        <p role="status">{found ? reward ?? <>It says <b>{says}</b></> : invitation}</p>
        {found ? copy && <CopyButton value={says} label="Copy" /> : <Button variant="outline" size="sm" onClick={all}><Pencil aria-hidden />Rub it for me</Button>}
      </figcaption>
    </figure>
  );
}
