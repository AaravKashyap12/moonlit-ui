"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { dropGl, GL_HEAD, type GlTexture, printGl } from "./shared-gl";
import "./moonlit.css";
import "./gift-card.css";

/*
 * Gift card: engraved like a banknote, from its own number.
 *
 * The lacework is worked out from the code on the card, so no two cards are alike and the same code always
 * makes the same card. It is printed in three inks that run into one another across the sheet, as real
 * notes are, and the lines are lines: they stay sharp however close you look.
 *
 * The amount is a latent image. In one panel the ground is cut with level lines and the figures with upright
 * ones, equally fine, so that looked at straight they are one grey. Tilt the card and the light falls along
 * one set and across the other, and the figures stand out; tilt it the other way and they turn dark.
 *
 * The lacework is drawn once, on a canvas. After that a small shader lights it, only while the card moves,
 * in the context every small picture on the page shares (shared-gl.ts). Without WebGL the amount is simply
 * printed.
 */

export type GiftCardProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What it is worth, as it should be read: "£50". It shows when the card is tilted. */
  amount: string;
  /** The number on it. The pattern is made from this. */
  code: string;
  /** Who gives it: a shop, a person. */
  from: string;
  /** Who it is for, or a few words. */
  to?: string;
  /** What kind of thing it is. */
  kind?: string;
  /** Three inks, left to right. */
  inks?: readonly [string, string, string];
  /** A picture for the medallion, dark on nothing: an address. Its darkness is what is printed. */
  emblem?: string;
  /** Tilts once when it first comes into view, to show that it can be. */
  hint?: boolean;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const RATIO = 1.586;
const MOST = 17; // degrees
const TAU = Math.PI * 2;

/** Whole numbers from a code, always the same ones. */
function seeds(code: string) {
  let a = 2166136261;
  for (const c of code) a = Math.imul(a ^ c.codePointAt(0)!, 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One plate for each kind of work: red is the ground, green the lacework, blue the figures in the panel. */
function plate(w: number, h: number, code: string, amount: string, emblem: HTMLImageElement | null, font: string) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const k = w / 1000; // the card is a thousand units wide
  const H = h / k;
  const next = seeds(code);
  const pick = (a: number, b: number) => a + Math.floor(next() * (b - a + 1));
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  g.scale(k, k);
  g.globalCompositeOperation = "lighter";
  g.lineJoin = "round";
  const curve = (n: number, at: (t: number) => [number, number], close = false) => {
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const [x, y] = at(i / n);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    if (close) g.closePath();
    g.stroke();
  };

  /* the ground: two families of waves, crossing */
  g.strokeStyle = "rgb(255 0 0)";
  g.lineWidth = Math.max(0.8, 0.9 / k);
  const [f1, f2, p1] = [pick(2, 4), pick(5, 8), next() * TAU];
  for (let i = -14; i < 74; i++) {
    const y0 = (i / 60) * H;
    curve(180, (t) => [t * 1000, y0 + Math.sin(t * TAU * f1 + p1 + i * 0.07) * 30 + Math.sin(t * TAU * f2 - i * 0.11) * 9]);
  }

  /* the medallion: a rose engine's work, one curve shifted round again and again */
  g.strokeStyle = "rgb(0 255 0)";
  const cx = 268;
  const cy = H * 0.5;
  const R = H * 0.405;
  const petals = pick(9, 16);
  const second = petals + pick(3, 9);
  const rose = (r0: number, a1: number, n1: number, a2: number, n2: number, times: number, turn: number, width: number) => {
    g.lineWidth = Math.max(width, 0.7 / k);
    for (let i = 0; i < times; i++) {
      const s = (i / times) * TAU;
      curve(720, (t) => {
        const q = t * TAU;
        const r = r0 + a1 * Math.cos(n1 * q + s) + a2 * Math.cos(n2 * q - s * turn);
        return [cx + Math.cos(q) * r, cy + Math.sin(q) * r];
      }, true);
    }
  };
  const [wide, deep, twist] = [0.085 + next() * 0.055, 0.022 + next() * 0.05, pick(1, 3)];
  rose(R * (0.955 - wide - deep), R * wide, petals, R * deep, second, pick(16, 23), twist, 1.05);
  rose(R * 0.63, R * (0.05 + next() * 0.035), petals, R * 0.03, petals * pick(2, 3), pick(9, 13), pick(1, 2), 1.0);
  g.lineWidth = 2.4;
  for (const r of [0.995, 0.535, 0.512]) curve(200, (t) => [cx + Math.cos(t * TAU) * R * r, cy + Math.sin(t * TAU) * R * r], true);

  /* a band of the same work along the top and the foot */
  const waves = pick(11, 17);
  for (const y of [H * 0.058, H * 0.942]) {
    g.lineWidth = Math.max(0.95, 0.7 / k);
    for (let i = 0; i < 9; i++) {
      const s = (i / 9) * TAU;
      curve(620, (t) => [t * 1000, y + Math.sin(t * TAU * waves + s) * H * 0.026 * (0.72 + 0.28 * Math.cos(t * TAU * 3 + s))]);
    }
  }
  /* the frame of the panel */
  const panel = { x: 600, y: H * 0.36, w: 338, h: H * 0.335 };
  g.lineWidth = 2;
  g.strokeRect(panel.x - 5, panel.y - 5, panel.w + 10, panel.h + 10);

  if (emblem) {
    // only its darkness counts
    const s = R * 1.0;
    const e = document.createElement("canvas");
    const size = Math.round(s * k);
    e.width = e.height = size;
    const q = e.getContext("2d")!;
    q.drawImage(emblem, 0, 0, size, size);
    q.globalCompositeOperation = "source-in";
    q.fillStyle = "rgb(0 255 0)";
    q.fillRect(0, 0, size, size);
    g.save();
    g.beginPath();
    g.arc(cx, cy, R * 0.505, 0, TAU);
    g.clip();
    g.drawImage(e, cx - s / 2, cy - s / 2, s, s);
    g.restore();
  }

  /* the figures, as large as the panel takes */
  g.fillStyle = "rgb(0 0 255)";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  let size = panel.h * 1.02;
  g.font = `800 ${size}px ${font}`;
  const m = g.measureText(amount);
  size *= Math.min(1, (panel.w * 0.88) / m.width);
  g.font = `800 ${size}px ${font}`;
  const b = g.measureText(amount);
  g.fillText(amount, panel.x + panel.w / 2, panel.y + panel.h / 2 + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
  return { canvas: c, panel: [panel.x / 1000, panel.y / H, (panel.x + panel.w) / 1000, (panel.y + panel.h) / H] as const };
}

const SHADER = `${GL_HEAD}
uniform sampler2D plate; uniform vec2 size, tilt; uniform vec4 panel; uniform vec3 one, two, three; uniform float fine;
void main() {
  vec3 p = texture(plate, at).rgb;
  vec2 px = 1. / size;
  float across = at.x + .05 * sin(at.y * 5.);
  vec3 dye = mix(mix(one, two, smoothstep(.02, .52, across)), three, smoothstep(.50, 1., across));
  vec3 paper = mix(vec3(.985, .988, .995), mix(vec3(1.), dye, .10), .8);
  // it is a sheet, and the light moves over it
  float sheen = exp(-pow((at.x * .8 + at.y * .5 - .62 - tilt.x * .75 + tilt.y * .35) * 3.4, 2.));
  paper = min(vec3(1.), paper + sheen * .05 * length(tilt));

  float ground = p.r * .34;
  // deep-cut lines stand up off the paper: one side of them catches the light
  float up = texture(plate, at - px * 1.3).g - texture(plate, at + px * 1.3).g;
  float lace = p.g;
  bool in_ = at.x > panel.x && at.x < panel.z && at.y > panel.y && at.y < panel.w;
  vec3 deep = dye * .62;
  vec3 c = mix(paper, dye, in_ ? 0. : ground);
  c = mix(c, deep, lace * .92);
  c += up * vec3(.16) * (dot(tilt, vec2(-.7, -.7)) + .25);

  if (in_) {
    // the latent image: level lines, and upright ones where the figures are
    float figure = smoothstep(.35, .65, p.b);
    vec2 q = at * size / fine;
    float w = .5, soft = 1.1 / fine;
    float level = smoothstep(w - soft, w + soft, abs(fract(q.y) - .5) * 2.), upright = smoothstep(w - soft, w + soft, abs(fract(q.x) - .5) * 2.);
    float t = clamp(tilt.y * 1.5 - tilt.x * 1.25, -1., 1.);
    float line = mix(level, upright, figure);
    float hold = mix(1. - .98 * max(0., t) - .10 * max(0., -t), 1. - .98 * max(0., -t) - .10 * max(0., t), figure);
    float body = mix(max(0., -t), max(0., t), figure) * .92;          // seen across them the lines close up
    c = mix(paper, deep, max(line * hold, body));
  }
  float side = min(min(at.x * size.x, (1. - at.x) * size.x), min(at.y * size.y, (1. - at.y) * size.y));
  c = mix(c, vec3(1.), smoothstep(2.2, .6, side) * .7);
  ink = vec4(c, 1.);
}`;

/** Any CSS colour, as three numbers from 0 to 1. */
function rgb(color: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = color;
  g.fillRect(0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return [r / 255, gr / 255, b / 255];
}

const INKS = ["#1f4fe0", "#0b8a86", "#c93468"] as const;

export function GiftCard({ amount, code, from, to, kind = "Gift card", inks = INKS, emblem, hint = true, className, style, ...props }: GiftCardProps) {
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [plain, setPlain] = useState(false);
  const [first, second, third] = inks;
  const id = useId();
  const m = useRef({ x: 0, y: 0, vx: 0, vy: 0, toX: 0, toY: 0, raf: 0, last: 0, calm: false, hinted: false, made: null as { tex: GlTexture; panel: readonly number[]; w: number; h: number } | null, dye: null as [number, number, number][] | null });

  const paint = useCallback(() => {
    const s = m.current;
    const el = card.current;
    if (!el) return;
    el.style.transform = `rotateX(${(-s.y * MOST).toFixed(2)}deg) rotateY(${(s.x * MOST).toFixed(2)}deg)`;
    el.style.setProperty("--moon-gift-x", s.x.toFixed(3));
    el.style.setProperty("--moon-gift-y", s.y.toFixed(3));
    if (!s.made || !s.dye || !canvas.current) return;
    const ok = printGl({
      out: canvas.current, width: s.made.w, height: s.made.h, shader: SHADER, pictures: { plate: s.made.tex },
      values: { size: [s.made.w, s.made.h], tilt: [s.x, s.y], panel: s.made.panel, one: s.dye[0], two: s.dye[1], three: s.dye[2], fine: Math.max(4, Math.round((s.made.w / el.clientWidth) * 2.6)) },
    });
    if (!ok) setPlain(true);
  }, []);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.034, (now - s.last) / 1000);
      s.last = now;
      if (s.calm) {
        s.x = s.toX;
        s.y = s.toY;
      } else {
        s.vx += ((s.toX - s.x) * 105 - s.vx * 15) * dt;
        s.vy += ((s.toY - s.y) * 105 - s.vy * 15) * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      const still = Math.abs(s.toX - s.x) + Math.abs(s.toY - s.y) + (Math.abs(s.vx) + Math.abs(s.vy)) * 0.1 < 0.002;
      if (still) [s.x, s.y, s.vx, s.vy] = [s.toX, s.toY, 0, 0];
      paint();
      s.raf = still ? 0 : requestAnimationFrame(frame);
    };
    s.raf = requestAnimationFrame(frame);
  }, [paint]);
  const lean = useCallback(
    (x: number, y: number) => {
      m.current.toX = Math.max(-1, Math.min(1, x));
      m.current.toY = Math.max(-1, Math.min(1, y));
      run();
    },
    [run],
  );

  useIsoLayout(() => {
    const s = m.current;
    const el = card.current!;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    s.dye = [first, second, third].map(rgb);
    let live = true;
    let picture: HTMLImageElement | null = null;
    const make = () => {
      if (!live) return;
      const d = Math.min(2, devicePixelRatio || 1);
      const w = Math.min(1400, Math.round(el.clientWidth * d));
      const h = Math.round(w / RATIO);
      if (w < 40) return;
      if (s.made) dropGl(s.made.tex);
      const made = plate(w, h, code, amount, picture, getComputedStyle(el).fontFamily);
      s.made = { tex: { source: made.canvas }, panel: made.panel, w, h };
      paint();
    };
    make();
    if (emblem) {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.src = emblem;
      i.decode().then(() => { picture = i; make(); }, () => {});
    }
    void document.fonts?.ready.then(make);
    let wide = el.clientWidth;
    const size = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - wide) < 1) return;
      wide = el.clientWidth;
      make();
    });
    size.observe(el);
    return () => {
      live = false;
      size.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      if (s.made) dropGl(s.made.tex);
      s.made = null;
    };
  }, [code, amount, emblem, first, second, third, paint]);

  /* tilted once by an unseen hand, so people know */
  useEffect(() => {
    const s = m.current;
    if (!hint || s.hinted || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const all: ReturnType<typeof setTimeout>[] = [];
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      eye.disconnect();
      all.push(setTimeout(() => { s.hinted = true; if (!s.toX && !s.toY) lean(-0.5, 0.62); }, 500));
      all.push(setTimeout(() => { if (s.toX === -0.5 && s.toY === 0.62) lean(0, 0); }, 1900));
    }, { threshold: 0.7 });
    eye.observe(stage.current!);
    return () => {
      eye.disconnect();
      all.forEach(clearTimeout);
    };
  }, [hint, lean]);

  const move = (e: React.PointerEvent) => {
    const b = stage.current!.getBoundingClientRect();
    lean(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1);
  };
  const back = () => lean(0, 0);

  return (
    <div data-slot="moon-gift-card" className={cn("moon-gift", className)} style={style} {...props}>
      <div
        ref={stage}
        className="moon-gift-stage"
        role="group"
        tabIndex={0}
        aria-label={`${kind} from ${from}`}
        aria-describedby={id}
        onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && move(e)}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerUp={(e) => e.pointerType !== "mouse" && back()}
        onPointerCancel={back}
        onPointerLeave={back}
        onBlur={back}
        onKeyDown={(e) => {
          const to = { ArrowUp: [0, -0.8], ArrowDown: [0, 0.8], ArrowLeft: [-0.8, 0], ArrowRight: [0.8, 0] }[e.key];
          if (!to) return;
          e.preventDefault();
          lean(to[0], to[1]);
        }}
        onKeyUp={(e) => e.key.startsWith("Arrow") && back()}
      >
        <div ref={card} dir="ltr" className="moon-gift-card" data-plain={plain || undefined} style={{ "--moon-gift-a": first, "--moon-gift-b": second, "--moon-gift-c": third } as React.CSSProperties}>
          <canvas ref={canvas} aria-hidden />
          <p className="moon-gift-from" dir="auto">{from}<span>{kind}</span></p>
          {plain && <p className="moon-gift-amount">{amount}</p>}
          <p className="moon-gift-foot">
            {to && <span className="moon-gift-to" dir="auto">{to}</span>}
            <span className="moon-gift-code">{code}</span>
          </p>
        </div>
      </div>
      <span id={id} className="moon-gift-said">{amount}. Number {code}.{to ? ` ${to}.` : ""} Arrow keys tilt it.</span>
    </div>
  );
}
