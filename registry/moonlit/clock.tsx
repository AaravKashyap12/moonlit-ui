"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { GL_HEAD, printGl } from "./shared-gl";
import "./moonlit.css";
import "./clock.css";

/*
 * Clock: engraved, with no hands drawn on it.
 *
 * The face is ruled from edge to edge with fine lines, all of them level, all unbroken. Where a hand is,
 * the lines are thicker. That is all a hand is: turn it, and the thickness moves along the lines while the
 * lines stay where they are.
 *
 * The face has the light of the place it tells the time for: blue by day, dark by night, coloured in
 * between. In the middle, where the hands are fixed, is the sun, or at night the moon in the phase it is in.
 *
 * Every clock on the page shares one WebGL context (shared-gl.ts), asks for it once a second while it is on
 * screen, and moves between seconds only for the tick itself. Without WebGL it is drawn as plain hands.
 */

/** 09:30 where the day has twenty-four hours, and 9:30 am where it has twice twelve. */
const hourIn = (locale?: string) => (new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle?.startsWith("h2") ? "2-digit" : "numeric");

export type ClockProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** "Asia/Tokyo". The reader's own when left out. */
  timeZone?: string;
  /** What is under it: "Tokyo". */
  label?: string;
  /** The moment to show. The present, and it keeps up, when left out. */
  at?: Date | string | number;
  /** The second hand. */
  seconds?: boolean;
  /** The time in figures underneath, and how far ahead or behind the reader it is. */
  figures?: boolean;
  /** When it gets light and dark there, in hours. */
  daylight?: readonly [sunrise: number, sunset: number];
  locale?: string;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const DAY = 864e5;
const phaseOf = (ms: number) => ((((ms - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588853) % 1) + 1) % 1;

const SHADER = `${GL_HEAD}
uniform float px, rules, up, phase; uniform vec4 hands;   // hour, minute and second, in turns; and whether there is a second
float n(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(fract(sin(i * 91.7) * 4375.5), fract(sin((i + 1.) * 91.7) * 4375.5), f); }
/** How far from a hand, pointing \`t\` of the way round, from \`a\` out to \`b\`. */
float hand(vec2 p, float t, float a, float b) { float g = t * 6.2831853; vec2 d = vec2(sin(g), -cos(g)); float k = clamp(dot(p, d), a, b); return length(p - d * k); }
void main() {
  vec2 p = (at - .5) * 2.; float r = length(p);
  float edge = 1. - px * 1.5;
  float day = smoothstep(-.14, .30, up), dusk = exp(-pow((up - .02) / .17, 2.));
  float v = p.y * .5 + .5;
  vec3 sky = mix(mix(vec3(.032, .052, .150), vec3(.085, .145, .360), v), mix(vec3(.110, .330, .880), vec3(.330, .610, .985), v), day);
  sky = mix(sky, mix(vec3(.150, .165, .500), vec3(.860, .430, .540), v * v), dusk * .85);
  sky *= 1. - .34 * pow(r, 5.);
  vec3 chalk = mix(vec3(.86, .90, 1.), vec3(1.), day); chalk = mix(chalk, vec3(1., .92, .90), dusk * .7);

  // how thick the lines are here, 0 to 1
  float light = .13 + .05 * v;
  float hour = hand(p, hands.x, -.10, .47), minute = hand(p, hands.y, -.13, .76), second = hand(p, hands.z, -.20, .82);
  light += .16 * exp(-hour * 9.) + .13 * exp(-minute * 10.);
  // a line does not jump to its width at a hand: it swells into it and tapers away, as the cut of a tool does
  light = mix(light, .90, smoothstep(.098, .030, hour));
  light = mix(light, .84, smoothstep(.066, .016, minute));
  // when the two come together the hour hand goes a tone darker and a little wider, and the minute hand lies on it
  float apart = abs(fract(hands.x - hands.y + .5) - .5), near = smoothstep(.055, .018, apart);
  light = mix(light, .92, near * smoothstep(.125, .070, hour));
  float under = near * smoothstep(.140, .080, hour) * smoothstep(.034, .058, minute);
  // the hours: twelve places where it thickens, four of them more
  float a = atan(p.x, -p.y) / 6.2831853 * 12.; float turn = floor(a + .5) / 12. * 6.2831853; float q = abs(mod(floor(a + .5), 3.));
  vec2 spot = vec2(sin(turn), -cos(turn)) * .845;
  vec2 away = p - spot;
  light = mix(light, q < .5 ? .92 : .74, smoothstep(q < .5 ? .070 : .050, .012, length(away * vec2(.82, 1.))));

  float pitch = 2. / rules;
  float line = p.y / pitch + .5 + (n(p.x * 3. + floor(p.y / pitch + .5) * 7.3) - .5) * .16;
  float f = abs(fract(line) - .5) * 2.; float w = px / pitch * 1.7;
  float on = smoothstep(-w, w, light - (1. - f));
  vec3 c = mix(sky, mix(chalk, mix(sky, chalk, .42), under), on * .95);
  // the second is the one thing drawn across the lines
  c = mix(c, vec3(1., .82, .22), hands.w * smoothstep(.0085 + px, .0085 - px * .5, second));

  // the sun in the middle, or the moon
  float cap = .115, d = r;
  vec2 m = p / cap; float limb = sqrt(max(0., 1. - m.y * m.y)), term = cos(6.2831853 * phase) * limb;
  float lit = phase < .5 ? smoothstep(-.06, .06, m.x - term) : smoothstep(-.06, .06, -m.x - term);
  vec3 moon = mix(sky * .9 + .05, vec3(.985, .975, .93), lit);
  vec3 body = mix(moon, mix(vec3(1., .845, .30), vec3(1., .70, .42), dusk), smoothstep(-.03, .03, up));
  c = mix(c, sky * .72, smoothstep(cap + .028 + px, cap + .028 - px, d));
  c = mix(c, body, smoothstep(cap + px, cap - px, d));

  // a rim, catching the light at the upper left
  float rim = smoothstep(edge - .040, edge - .034, r);
  vec3 ring = mix(vec3(.10, .12, .19), vec3(.985), smoothstep(-1., 1., dot(p, vec2(-.6, -.8)) * 1.3));
  c = mix(c, mix(ring, vec3(1.), .42), rim);
  c = mix(c, sky * .4, smoothstep(.012, .0, abs(r - (edge - .044))) * .55);
  float shape = smoothstep(edge + px, edge - px, r);
  ink = vec4(c * shape, shape);
}`;

/** Hours, minutes and seconds on the wall there. */
function wallOf(say: Intl.DateTimeFormat, ms: number) {
  const p: Record<string, number> = {};
  for (const { type, value } of say.formatToParts(ms)) if (/hour|minute|second/.test(type)) p[type] = Number(value);
  return { h: (p.hour ?? 0) % 24, m: p.minute ?? 0, s: p.second ?? 0 };
}

export function Clock({ timeZone, label, at, seconds = true, figures = true, daylight = [6.5, 18.5], locale, className, ...props }: ClockProps) {
  const [now, setNow] = useState<number | null>(at === undefined ? null : +new Date(at));
  const [plain, setPlain] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const [dawn, dark] = daylight;
  const wall = useMemo(() => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone }), [timeZone]);
  const say = useMemo(() => new Intl.DateTimeFormat(locale, { hour: hourIn(locale), minute: "2-digit", timeZone }), [locale, timeZone]);
  const fixed = at === undefined ? undefined : +new Date(at);

  useIsoLayout(() => {
    const el = face.current!;
    const c = canvas.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let seen = true;
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let shown = -1;
    const draw = (ms: number, tick: number) => {
      const w = wallOf(wall, ms);
      const s = w.s + tick;
      const minute = w.m + w.s / 60;
      const hour = w.h + minute / 60;
      const long = (dark - dawn + 24) % 24 || 24;
      const since = (hour - dawn + 24) % 24;
      const up = since < long ? Math.sin((Math.PI * since) / long) : -Math.sin((Math.PI * (since - long)) / (24 - long));
      const size = Math.round(el.clientWidth * Math.min(2, devicePixelRatio || 1));
      const ok = printGl({
        out: c, width: size, height: size, shader: SHADER,
        values: { px: 2 / size, rules: Math.max(20, Math.min(72, Math.round(el.clientWidth / 3.9))), up, phase: phaseOf(ms), hands: [hour / 12, minute / 60, s / 60, seconds ? 1 : 0] },
      });
      if (!ok) setPlain(true);
      return w;
    };
    /** On each second the hand goes a little past its mark and comes back, as an escapement lets it. */
    const step = () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      const ms = fixed ?? Date.now();
      const minute = Math.floor(ms / 6e4);
      if (minute !== shown) {
        shown = minute;
        setNow(ms);
      }
      if (fixed !== undefined || !seen || document.hidden) return void draw(ms, 0);
      const begun = performance.now();
      if (seconds && !calm.matches) {
        const go = (t: number) => {
          const k = Math.min(1, (t - begun) / 260);
          draw(ms, -Math.exp(-k * 5) * Math.cos(k * 11) * (1 - k));
          if (k < 1) raf = requestAnimationFrame(go);
        };
        raf = requestAnimationFrame(go);
      } else draw(ms, 0);
      const wait = seconds ? 1000 - (Date.now() % 1000) : 60000 - (Date.now() % 60000);
      timer = setTimeout(step, wait + 4);
    };
    step();
    const eye = new IntersectionObserver(([e]) => {
      if (seen === e.isIntersecting) return;
      seen = e.isIntersecting;
      step();
    });
    eye.observe(el);
    const size = new ResizeObserver(() => draw(fixed ?? Date.now(), 0));
    size.observe(el);
    document.addEventListener("visibilitychange", step);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      eye.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", step);
    };
  }, [wall, fixed, seconds, dawn, dark]);

  const text = now === null ? "" : say.format(now).replace(/\s/g, "\u00a0");
  /** Hours ahead of whoever is reading, and whether it is another day there. */
  const ahead = useMemo(() => {
    if (now === null || !timeZone) return "";
    const day = (tz?: string) => {
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).formatToParts(now).map((x) => [x.type, Number(x.value)]));
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    };
    const mins = Math.round((day(timeZone) - day()) / 6e4);
    const days = Math.floor(day(timeZone) / DAY) - Math.floor(day() / DAY);
    const when = days > 0 ? "tomorrow" : days < 0 ? "yesterday" : "";
    if (!mins) return "Same time";
    const h = Math.floor(Math.abs(mins) / 60);
    const m = Math.abs(mins) % 60;
    return `${mins > 0 ? "+" : "\u2212"}${h}${m ? `:${String(m).padStart(2, "0")}` : ""} h${when ? `, ${when}` : ""}`;
  }, [now, timeZone]);
  const w = now === null ? { h: 0, m: 0, s: 0 } : wallOf(wall, now);

  return (
    <figure data-slot="moon-clock" className={cn("moon-clock", className)} {...props}>
      <div ref={face} className="moon-clock-face" data-plain={plain || undefined} role="img" aria-label={`${label ? `${label}, ` : ""}${text || "clock"}`}>
        <canvas ref={canvas} aria-hidden />
        {plain && (
          <svg viewBox="-50 -50 100 100" aria-hidden>
            <path d="M0 4 V-24" transform={`rotate(${((w.h % 12) + w.m / 60) * 30})`} strokeWidth="6" />
            <path d="M0 6 V-38" transform={`rotate(${w.m * 6})`} strokeWidth="4" />
          </svg>
        )}
      </div>
      {(label || figures) && (
        <figcaption className="moon-clock-words">
          {label && <b>{label}</b>}
          {figures && <time dir="auto" dateTime={now === null ? undefined : `${String(w.h).padStart(2, "0")}:${String(w.m).padStart(2, "0")}`}>{text || "\u00a0"}</time>}
          {figures && ahead && <span dir="ltr">{ahead}</span>}
        </figcaption>
      )}
    </figure>
  );
}
