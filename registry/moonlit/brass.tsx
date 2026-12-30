"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { GL_HEAD, printGl } from "./shared-gl";
import "./moonlit.css";
import "./brass.css";

/*
 * Brass: a panel of buttons, worn bright where people press them.
 *
 * Old brass goes dull and brown by itself, and hands polish it. So the button in a lift that everybody uses
 * shines and the one that nobody does is as dark as the plate, and anyone can see at a glance where people
 * go. Here the wear is worked out from how often each has been pressed. Yours counts too.
 *
 * The buttons are ordinary buttons or links, set out by the page, with ordinary words on them. The metal is
 * one shader under all of them, drawn when the light moves or something is pressed and not otherwise, in the
 * WebGL context the small pictures share (shared-gl.ts). Without WebGL each button is a flat colour between
 * dull and bright.
 */

export type BrassButton = {
  id: string;
  label: string;
  /** Before the words: a floor, a letter, a number. */
  mark?: string;
  /** How often it has been pressed, by everybody. */
  count: number;
  /** Goes somewhere, instead of being pressed. */
  href?: string;
};
export type BrassProps = Omit<React.ComponentProps<"div">, "children"> & {
  buttons: readonly BrassButton[];
  /** What the panel is for. Cut into the top of the plate. */
  title: string;
  onPress?: (id: string) => void;
  /** One column, or two. One when there is no room for two. */
  columns?: 1 | 2;
  /** Say how often under each, in words, for people who can't see the shine. Always there for a screen reader. */
  figures?: boolean;
  locale?: string;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const MOST = 14;

const SHADER = `${GL_HEAD}
uniform vec2 size, lamp; uniform float scale, count; uniform float pads[${MOST * 4}]; uniform float wear[${MOST}]; uniform float down[${MOST}];
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 3.) * .3 + noise(p * 4.3 + 8.) * .2; }
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
/** The room as metal sees it: a pale ceiling, a tall window to the left, a dark floor. */
float room(vec3 r) {
  float v = mix(.10, .60, smoothstep(-.60, .70, -r.y));
  v += .75 * smoothstep(.17, .10, abs(r.x + .34)) * smoothstep(.30, .16, abs(r.y + .30));
  v += .16 * smoothstep(.10, .55, r.x) * smoothstep(-.6, .4, -r.y);
  return v;
}
vec3 shine(float v) { return v < .5 ? mix(vec3(.290, .205, .070), vec3(.830, .665, .320), v * 2.) : mix(vec3(.830, .665, .320), vec3(1., .970, .845), min(1., v * 2. - 1.)); }
vec3 dulled(float v, float stain) { vec3 c = mix(vec3(.490, .430, .325), vec3(.680, .610, .480), v); return mix(c, c * vec3(.90, .97, .90), smoothstep(.45, .75, stain)); }
void main() {
  vec2 q = at * size / scale, full = size / scale;
  float d = 1e4, w = 0., press = 0., R = 20.; vec2 c = vec2(0);
  for (int i = 0; i < ${MOST}; i++) {
    if (float(i) >= count) break;
    float r = pads[i * 4 + 2] * .5; vec2 o = vec2(pads[i * 4], pads[i * 4 + 1]) + r; float e = length(q - o) - r;
    if (e < d) { d = e; w = wear[i]; press = down[i]; c = o; R = r; }
  }
  vec2 p = (q - c) / R, out_ = normalize(q - c + .0001);
  float px = .8 / scale, stain = cloud(q * .020 + 5.) * .6 + cloud(q * .11) * .4;
  vec3 eye = vec3((q - full * .5) / max(full.x, 420.) * .9 - lamp * vec2(.34, .26), -1.35);
  float line = noise(vec2(q.x * .020, q.y * 2.2)) - .5, line2 = noise(vec2(q.x * .05, q.y * 4.1) + 40.) - .5;

  // the plate: rolled flat, gone brown, its edge eased with a file
  float rim = box(q - full * .5, full * .5, 15.);
  vec2 e = vec2(.6, 0.), side = vec2(box(q + e.xy - full * .5, full * .5, 15.) - box(q - e.xy - full * .5, full * .5, 15.), box(q + e.yx - full * .5, full * .5, 15.) - box(q - e.yx - full * .5, full * .5, 15.)) / 1.2;
  vec3 n = normalize(vec3(side * smoothstep(-2.6, 0., rim) * .9 + vec2(0., line * .10 + line2 * .05), 1.));
  float v = room(reflect(normalize(eye), n));
  vec3 col = mix(vec3(.118, .108, .096), vec3(.330, .298, .250), v) * mix(1.06, .90, stain);

  // a collar, and the dark gap the button moves in
  float t = clamp((d - 1.5) / 4.6, 0., 1.);
  float collar = smoothstep(1.5 - px, 1.5 + px, d) * smoothstep(6.1 + px, 6.1 - px, d);
  float cv = room(reflect(normalize(eye), normalize(vec3(out_ * cos(3.1416 * t) * -.95, 1.))));
  col *= 1. - .42 * smoothstep(11., 5., length(q - c - vec2(1.2, 3.)) - R) * (1. - collar) * smoothstep(5., 7., d);
  col = mix(col, mix(dulled(cv, stain) * .74, shine(cv), clamp(w * 1.05 - .12, 0., 1.)), collar);
  col = mix(col, vec3(.036, .030, .024), smoothstep(1.6 + px, 1.6 - px, d));

  // the button: a shallow dome, polished from the middle outwards
  float on = smoothstep(px, -px, d + .4);
  float r2 = dot(p, p);
  vec2 dome = p * (.34 + .50 * r2 * r2 * r2) * (1. - .35 * press);
  float swirl = noise(vec2(atan(p.y + .4, p.x - .3) * 9., length(p - vec2(.3, -.4)) * 46.)) - .5, swirl2 = noise(vec2(atan(p.y - .7, p.x + .5) * 8., length(p + vec2(.5, -.7)) * 52.)) - .5;
  float blot = cloud(q * .10 + c * .31);
  float worn = smoothstep(1.62 * w + .04, 1.62 * w - .52, sqrt(r2) + (blot - .5) * .62) * smoothstep(0., .08, w);
  vec3 m = normalize(vec3(dome + mix(vec2(line, line2) * .05, (vec2(swirl, swirl2)) * .045, worn), 1.));
  float bv = room(reflect(normalize(eye), m));
  vec3 cap = mix(dulled(mix(.45, bv, .55), stain), shine(clamp(bv * .92 + .16, 0., 1.)), worn);
  cap *= 1. - .30 * smoothstep(.80, 1.02, sqrt(r2)) * (1. - .5 * worn) - .10 * press;
  col = mix(col, cap, on);

  // four screws hold it to the wall
  vec2 g = abs(q - full * .5) - full * .5 + 14.; float sd = length(g) - 3.6;
  vec2 sp = (q - full * .5) - sign(q - full * .5) * (full * .5 - 14.); float turn = hash(sign(q - full * .5) + 3.) * 3.; vec2 slot = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * sp;
  float sv = room(reflect(normalize(eye), normalize(vec3(sp / 3.6 * .55, 1.))));
  col = mix(col, vec3(.045, .040, .034), smoothstep(1. + px, 1. - px, sd));
  col = mix(col, dulled(sv, stain) * .80, smoothstep(px, -px, sd));
  col = mix(col, vec3(.07, .06, .05), smoothstep(px, -px, sd) * smoothstep(.75 + px, .75 - px, abs(slot.y)));

  float shape = smoothstep(px, -px, rim);
  ink = vec4(clamp(col, 0., 1.) * shape, shape);
}`;

export function Brass({ buttons, title, onPress, columns = 1, figures = false, locale, className, ...props }: BrassProps) {
  const plate = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [plain, setPlain] = useState(false);
  /** Presses since the page opened, on top of the ones it was given. */
  const [mine, setMine] = useState<Record<string, number>>({});
  const say = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const totals = buttons.map((b) => b.count + (mine[b.id] ?? 0));
  const most = Math.max(1, ...totals);
  /** The first hundred hands do more than the next thousand. */
  const worn = totals.map((n) => (n > 0 ? (n / most) ** 0.62 : 0));

  const m = useRef({ x: 0, y: 0, toX: 0, toY: 0, raf: 0, last: 0, calm: false, held: -1, wear: [] as number[], down: [] as number[], want: worn });
  m.current.want = worn;

  const paint = useCallback(() => {
    const s = m.current;
    const v = plate.current;
    if (!v || !canvas.current || !list.current) return;
    const d = Math.min(2, devicePixelRatio || 1);
    const o = v.getBoundingClientRect();
    const k = v.offsetWidth / (o.width || 1);
    const pads: number[] = [];
    const all = [...list.current.querySelectorAll<HTMLElement>("[data-moon-pad]")].slice(0, MOST);
    for (const el of all) {
      const r = el.getBoundingClientRect();
      pads.push((r.left - o.left) * k, (r.top - o.top) * k, r.width * k, r.height * k);
    }
    const fill = (a: number[], n: number) => [...a, ...new Array(Math.max(0, n - a.length)).fill(0)].slice(0, n);
    const ok = printGl({
      out: canvas.current, width: Math.round(v.offsetWidth * d), height: Math.round(v.offsetHeight * d), shader: SHADER,
      values: { size: [v.offsetWidth * d, v.offsetHeight * d], scale: d, lamp: [s.x, s.y], count: all.length, pads: fill(pads, MOST * 4), wear: fill(s.wear, MOST), down: fill(s.down, MOST) },
    });
    if (!ok) setPlain(true);
  }, []);
  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      let moving = false;
      const go = (from: number, to: number, rate: number) => {
        const v = s.calm ? to : from + (to - from) * (1 - Math.exp(-dt * rate));
        if (Math.abs(to - v) < 0.002) return to;
        moving = true;
        return v;
      };
      s.x = go(s.x, s.toX, 7);
      s.y = go(s.y, s.toY, 7);
      s.wear = s.want.map((w, i) => go(s.wear[i] ?? w, w, 3.2));
      s.down = s.want.map((_, i) => go(s.down[i] ?? 0, s.held === i ? 1 : 0, s.held === i ? 40 : 14));
      paint();
      s.raf = moving ? requestAnimationFrame(frame) : 0;
    };
    s.raf = requestAnimationFrame(frame);
  }, [paint]);

  const key = worn.map((w) => w.toFixed(4)).join();
  useIsoLayout(() => run(), [key, run]);
  useIsoLayout(() => {
    const s = m.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    paint();
    const size = new ResizeObserver(() => !s.raf && paint());
    size.observe(plate.current!);
    void document.fonts?.ready.then(() => paint());
    return () => {
      size.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [paint]);

  const hold = (i: number) => {
    m.current.held = i;
    run();
  };
  const press = (id: string) => {
    setMine((o) => ({ ...o, [id]: (o[id] ?? 0) + 1 }));
    onPress?.(id);
  };

  return (
    <div
      ref={plate}
      data-slot="moon-brass"
      role="group"
      aria-label={title}
      className={cn("moon-brass", className)}
      data-plain={plain || undefined}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const b = e.currentTarget.getBoundingClientRect();
        m.current.toX = ((e.clientX - b.left) / b.width - 0.5) * 2;
        m.current.toY = ((e.clientY - b.top) / b.height - 0.5) * 2;
        run();
      }}
      onPointerLeave={() => {
        m.current.toX = m.current.toY = 0;
        hold(-1);
      }}
      {...props}
    >
      <canvas ref={canvas} aria-hidden />
      <p className="moon-brass-title">{title}</p>
      <ul ref={list} className="moon-brass-list" data-two={columns === 2 || undefined}>
        {buttons.map((b, i) => {
          const inside = (
            <>
              <span data-moon-pad="" className="moon-brass-button" aria-hidden>{b.mark}</span>
              <span className="moon-brass-label">{b.label}</span>
              <span className={figures ? "moon-brass-figure" : "moon-brass-said"}>{figures ? say.format(totals[i]) : `pressed ${say.format(totals[i])} times`}</span>
            </>
          );
          const same = {
            className: "moon-brass-row",
            style: { "--moon-brass-worn": worn[i].toFixed(3) } as React.CSSProperties,
            onPointerDown: () => hold(i),
            onPointerUp: () => hold(-1),
            onPointerCancel: () => hold(-1),
            onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && hold(i),
            onKeyUp: () => hold(-1),
            onBlur: () => hold(-1),
            onClick: () => press(b.id),
          };
          return <li key={b.id}>{b.href ? <a href={b.href} {...same}>{inside}</a> : <button type="button" {...same}>{inside}</button>}</li>;
        })}
      </ul>
    </div>
  );
}
