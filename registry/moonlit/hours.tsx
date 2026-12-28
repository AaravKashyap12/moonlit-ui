"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./hours.css";

/*
 * Hours: find the hour when everyone is awake.
 *
 * One sheet of marbled paper, cut into strips, one for each person. The hours
 * they work are cut out of their strip. The strips lie over one another, so
 * where only some of the openings meet you see the next papers down, paler for
 * every person who is free, and where all of them meet there is nothing left
 * in the way: one clean window of light.
 *
 * The meeting is a bookbinder's ribbon laid under the strips. It is as wide as
 * the meeting is long. Where someone is at work it shows in their opening;
 * where they aren't, it goes under their paper and only its shape comes
 * through. An unbroken ribbon is an hour that suits everyone.
 *
 * The ribbon stays exactly under the hand and every clock with it. The papers
 * are loose: they shift a little as it passes beneath them, so the marbling
 * slips out of register, and when it is let go they settle square and the
 * pattern joins up again. The ribbon's tail is the last thing to stop.
 *
 * The marbling is bouquet, worked the way the craft does it: drops of ink are
 * thrown, raked back and forth, drawn once with a fine comb of half-hour teeth
 * and then with a wide one, in waves, whose fans are three hours across. It is
 * computed once per size on the GPU, kept as an image, and the GPU is let go.
 * A last drop of clear water falls in the middle of each person's night. That
 * is their moon, and it shows the real moon's phase for the day.
 *
 * All arithmetic is on real instants through the browser's own time zones, so
 * midnight, half-hour zones and the days the clocks change need no special
 * cases. In the weeks when one city has changed its clocks and the others
 * haven't, its strip lies an hour out of register, and the marbling says so.
 */

/* ---------- time ---------- */

export type HoursPerson = {
  /** A stable name for callbacks. Defaults to `name`. */
  id?: string;
  name: string;
  /** An IANA time zone: "Europe/Lisbon". */
  zone: string;
  /** Where they are, in words. Defaults to the zone's city. */
  place?: string;
  /** Start of their working day, on their own clock. */
  from?: string;
  /** End of it. Earlier than `from` means it runs past midnight. */
  to?: string;
  /** Working days, 0 for Sunday to 6 for Saturday. Monday to Friday unless you say otherwise. */
  days?: number[];
};

export type HoursMeeting = {
  start: Date;
  end: Date;
  /** True when it falls inside everyone's working hours. */
  everyone: boolean;
  /** The ids of the people it doesn't suit. */
  away: string[];
};

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const WORKDAYS = [1, 2, 3, 4, 5];

type Wall = { y: number; m: number; d: number; min: number; weekday: number };
type Span = [start: number, end: number];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const clocks = new Map<string, Intl.DateTimeFormat>();
/** What a clock on the wall in `zone` reads at an instant. */
function wall(ms: number, zone: string): Wall {
  let f = clocks.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
    clocks.set(zone, f);
  }
  const v: Record<string, number> = {};
  for (const p of f.formatToParts(ms)) if (p.type !== "literal") v[p.type] = +p.value;
  return { y: v.year, m: v.month, d: v.day, min: v.hour * 60 + v.minute, weekday: new Date(Date.UTC(v.year, v.month - 1, v.day)).getUTCDay() };
}
/** How far `zone` is ahead of UTC at an instant, ms. */
function ahead(ms: number, zone: string) {
  const w = wall(ms, zone);
  return Date.UTC(w.y, w.m - 1, w.d, 0, w.min) - Math.floor(ms / MIN) * MIN;
}
/**
 * The instant a wall clock in `zone` reads this. A time that comes round twice
 * is the first of the two; a time the clocks skip is moved on by the gap.
 */
function instant(y: number, m: number, d: number, min: number, zone: string) {
  const local = Date.UTC(y, m - 1, d, 0, min);
  const before = ahead(local - DAY, zone);
  for (const o of [before, ahead(local + DAY, zone)]) if (ahead(local - o, zone) === o) return local - o;
  return local - before;
}

const minutesOf = (clock: string) => {
  const [h, m = 0] = clock.split(":").map(Number);
  return h * 60 + m;
};
const dayNumber = (w: Wall) => Math.round(Date.UTC(w.y, w.m - 1, w.d) / DAY);

/** One person's working hours between two instants, end to end. */
function openings(p: HoursPerson, a: number, b: number, anyDay = false): Span[] {
  const from = minutesOf(p.from ?? "09:00");
  let to = minutesOf(p.to ?? "18:00");
  if (to <= from) to += 24 * 60;
  const days = anyDay ? null : (p.days ?? WORKDAYS);
  const first = wall(a, p.zone);
  const out: Span[] = [];
  const n = Math.ceil((b - a) / DAY) + 2;
  for (let i = -2; i <= n; i++) {
    const day = new Date(Date.UTC(first.y, first.m - 1, first.d + i));
    if (days && !days.includes(day.getUTCDay())) continue;
    const at = [day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()] as const;
    const s = Math.max(a, instant(...at, from, p.zone));
    const e = Math.min(b, instant(...at, to, p.zone));
    if (e <= s) continue;
    const last = out[out.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else out.push([s, e]);
  }
  return out;
}

const meet = (xs: Span[], ys: Span[]) => {
  const out: Span[] = [];
  for (const [a, b] of xs)
    for (const [c, d] of ys) {
      const s = Math.max(a, c);
      const e = Math.min(b, d);
      if (e > s) out.push([s, e]);
    }
  return out;
};

/** The stretches of time between two instants when everyone is at work. */
export function commonHours(people: readonly HoursPerson[], from: Date | number, to: Date | number): { start: Date; end: Date }[] {
  if (!people.length) return [];
  return people
    .map((p) => openings(p, +from, +to))
    .reduce(meet)
    .map(([a, b]) => ({ start: new Date(a), end: new Date(b) }));
}

/** How far a meeting falls outside someone's day, in minutes: negative is too early for them, positive too late. */
function strain(p: HoursPerson, s: number, e: number) {
  let best = Infinity;
  for (const [a, b] of openings(p, s - 2 * DAY, e + 2 * DAY, true)) {
    if (s >= a && e <= b) return 0;
    const early = a - s;
    const late = e - b;
    const v = Math.max(early, late) === early ? -early : late;
    if (Math.abs(v) < Math.abs(best)) best = v;
  }
  return best / MIN;
}

/** What a meeting asks of someone: nothing in their hours, more the further it is outside them, most in their sleep. */
function ask(p: HoursPerson, s: number, e: number) {
  const v = strain(p, s, e);
  if (!v) return 0;
  // eight hours, ending two hours before work
  const wake = minutesOf(p.from ?? "09:00") - 120;
  let at = wall(s, p.zone).min - (wake - 480);
  at = ((at % 1440) + 1440) % 1440;
  const until = at + (e - s) / MIN;
  const deep = at < 480 ? Math.min(480 - at, until) : until > 1440 ? until - 1440 : 0;
  return v ** 2 + (deep ? (4 * (deep + 30)) ** 2 : 0);
}

type Day = {
  /** The day on the table, from and to. */
  span: Span;
  /** The calendar day it starts on, in the reader's zone. */
  date: [number, number, number];
  rows: Span[][];
  common: Span[];
  step: number;
};

/** The day on the table. It runs from midnight, or from noon when midnight would cut an hour everyone shares. */
function layOut(people: readonly HoursPerson[], zone: string, date: [number, number, number], step: number, keep?: Span): Day {
  const [y, m, d] = date;
  const from = (h: number, dd = d): Span => [instant(y, m, dd, h * 60, zone), instant(y, m, dd + 1, h * 60, zone)];
  const shared = (s: Span) => (people.length ? people.map((p) => openings(p, ...s)).reduce(meet) : []);
  let span = from(0);
  const cut = (at: number) => shared([at - 8 * HOUR, at + 8 * HOUR]).some(([a, b]) => a < at && b > at);
  const late = keep ? keep[0] < span[1] && keep[1] > span[1] : false;
  const early = keep ? wall(keep[0], zone).min < 720 : false;
  if (late || cut(span[1]) || cut(span[0])) span = early ? from(12, d - 1) : from(12);
  const w = wall(span[0], zone);
  return { span, date: [w.y, w.m, w.d], rows: people.map((p) => openings(p, ...span)), common: shared(span), step };
}

/** Where a meeting can start: on the step, and all of it on the table. */
const snap = (day: Day, start: number, length: number) => {
  const [a, b] = day.span;
  const last = Math.floor((b - length - a) / day.step);
  return a + clamp(Math.round((start - a) / day.step), 0, Math.max(0, last)) * day.step;
};

/** The best start on this day: well inside the longest shared stretch, or else the time that asks least of everyone. */
function best(people: readonly HoursPerson[], day: Day, length: number) {
  const fits = day.common.filter(([a, b]) => b - a >= length).sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0];
  if (fits) {
    const mid = (fits[0] + fits[1] - length) / 2;
    const half = Math.max(day.step, 30 * MIN);
    const round = day.span[0] + Math.round((mid - day.span[0]) / half) * half;
    const at = round >= fits[0] && round + length <= fits[1] ? round : snap(day, mid, length);
    return { at, shared: at >= fits[0] && at + length <= fits[1] };
  }
  let at = day.span[0];
  let least = Infinity;
  const stride = Math.max(day.step, 30 * MIN);
  for (let s = day.span[0]; s + length <= day.span[1]; s += stride) {
    let cost = 0;
    for (const p of people) cost += ask(p, s, s + length);
    if (cost < least - 1) {
      least = cost;
      at = s;
    }
  }
  return { at, shared: false };
}

/** Age of the moon, 0 new … 0.5 full … 1. */
function moonAge(ms: number) {
  const v = (ms - Date.UTC(2000, 0, 6, 18, 14)) / (29.530588853 * DAY);
  return v - Math.floor(v);
}

/* ---------- the marbling ---------- */

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

/** Worked backwards from the finished print to the drops, one stroke at a time, last stroke first. */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uSize;     // css px, bleed included
uniform float uDpr;
uniform float uBleed;
uniform float uFan;     // half the width of a fan
uniform float uTooth;   // the fine comb
uniform vec3 uMoon[8];  // x, y, radius
uniform int uMoons;
out vec4 o;

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p){ return vec2(hash(p), hash(p + 17.17)); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 4; i++){ s += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 11.3; a *= .5; } return s/.9375; }

// how far the ink is carried by a comb with a tooth every s px: most at the tooth, fading in u px
float comb(float d, float s, float u){ float x = abs(fract(d/s + .5) - .5)*s; return exp(-x/u) + exp(-(s - x)/u); }

// the thrown drops, latest first: how much ink, and how far in from the drop's edge
vec2 thrown(vec2 p){
  for(int L = 0; L < 5; L++){
    float cs = L == 0 ? 26. : L == 1 ? 40. : L == 2 ? 58. : L == 3 ? 80. : 104.;
    float skip = L == 0 ? .62 : L == 1 ? .4 : L == 2 ? .25 : .08;
    vec2 g = floor(p/cs);
    float top = -1., ink = 0., in_ = 0.;
    for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){
      vec2 c = g + vec2(x, y);
      vec2 h = hash2(c + float(L)*41.3);
      float r1 = hash(c + float(L)*9.1 + 3.3), r2 = hash(c + float(L)*5.7 + 8.8);
      if(r1 < skip) continue;
      vec2 d = p - (c + .12 + .76*h)*cs;
      float a = atan(d.y, d.x);
      float e = cs*mix(.2, .58, r2)*(1. + .09*sin(a*3. + h.x*6.) + .05*sin(a*5. + h.y*6.)) - length(d);
      if(e > 0. && r1 > top){
        top = r1; in_ = e;
        float k = hash(c + float(L)*3.1 + 70.);
        ink = k < .38 ? 0. : k < .62 ? .16 : k < .82 ? .4 : k < .93 ? .7 : 1.;
      }
    }
    if(top >= 0.) return vec2(ink, in_);
  }
  return vec2(.45, 3.);
}

float print(vec2 p){
  // clear water, last of all: it pushes everything outward to make room
  for(int i = 0; i < 8; i++){
    if(i >= uMoons) break;
    vec2 d = p - uMoon[i].xy; float r = uMoon[i].z, l = length(d);
    if(l < r) return 0.;
    p = uMoon[i].xy + d*sqrt(1. - r*r/(l*l)*exp((r - l)/(r*2.6)));
  }
  p += vec2(noise(p/90.) - .5, noise(p/90. + 7.) - .5)*5.;  // the hand is not a machine
  // the wide comb, two staggered rows drawn in opposite waves: the fans
  float A = uFan*.62, k = 6.2832/(uFan*4.6);
  { float x = p.x - A*sin(k*p.y); p.y -= uFan*1.7*comb(x, uFan*2., uFan*.34); p.x = x + A*sin(k*p.y); }
  { float x = p.x + A*sin(k*p.y); p.y -= uFan*1.7*comb(x + uFan, uFan*2., uFan*.34); p.x = x - A*sin(k*p.y); }
  // the fine comb
  p.y -= 38.*comb(p.x + (noise(vec2(floor(p.x/uTooth + .5), p.y/60.)) - .5)*.8, uTooth, uTooth*.28);
  // the rake, there and back
  p.x -= 80.*(comb(p.y, 40., 8.) - comb(p.y + 20., 40., 8.));
  vec2 t = thrown(p);
  float rim = exp(-t.y/1.6);                                // pigment gathers at a drop's edge
  return min(max(t.x*(1. + .25*rim), rim*.6), 1.15);
}

void main(){
  vec2 P = gl_FragCoord.xy/uDpr; P.y = uSize.y - P.y; P.x -= uBleed;
  float a = 0.;
  for(int y = 0; y < 3; y++) for(int x = 0; x < 3; x++) a += print(P + (vec2(x, y) - 1.)/3./uDpr);
  a /= 9.;
  float fine = noise(P*1.35)*.65 + noise(P/3.2)*.35;
  a *= (.76 + .48*fbm(P/54.)) * (.84 + .32*fine);           // the film runs thick and thin, and the paper's tooth takes it unevenly
  // the sheet was laid on the bath by hand: the ink stops at an uneven edge, a little darker where it pooled
  float W = uSize.x - 2.*uBleed;
  float e = min(P.x + 3. + (noise(vec2(P.y/11., 3.)) - .5)*7. + (noise(vec2(P.y/2.6, 8.)) - .5)*1.6, W - P.x + 3.5 + (noise(vec2(P.y/13., 31.)) - .5)*6.);
  a = (a + .3*exp(-abs(e - 1.2)/1.1))*smoothstep(-.6, .7, e);
  o = vec4(0., 0., 0., 1. - exp(-a*1.7));
}`;

type Print = { url: string; users: number; drop?: number };
const prints = new Map<string, Promise<Print | null>>();

function pull(w: number, h: number, dpr: number, fan: number, tooth: number, moons: number[]): Promise<Print | null> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((w + BLEED * 2) * dpr);
  canvas.height = Math.round(h * dpr);
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) return Promise.resolve(null);
  const prog = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return Promise.resolve(null);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const flat = new Float32Array(24);
  flat.set(moons.slice(0, 24));
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(u("uSize"), w + BLEED * 2, h);
  gl.uniform1f(u("uDpr"), dpr);
  gl.uniform1f(u("uBleed"), BLEED);
  gl.uniform1f(u("uFan"), fan);
  gl.uniform1f(u("uTooth"), tooth);
  gl.uniform3fv(u("uMoon"), flat);
  gl.uniform1i(u("uMoons"), Math.min(8, moons.length / 3));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return new Promise((done) =>
    canvas.toBlob((blob) => {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      done(blob ? { url: URL.createObjectURL(blob), users: 0 } : null);
    }),
  );
}

/** The print for this size, shared between everything that asks for the same one. */
function borrow(key: string, make: () => Promise<Print | null>) {
  let p = prints.get(key);
  if (!p) prints.set(key, (p = make()));
  p.then((v) => {
    if (!v) return;
    v.users++;
    window.clearTimeout(v.drop);
  });
  return p;
}
function giveBack(key: string) {
  prints.get(key)?.then((v) => {
    if (!v || --v.users > 0) return;
    v.drop = window.setTimeout(() => {
      if (v.users > 0) return;
      URL.revokeObjectURL(v.url);
      prints.delete(key);
    }, 4000);
  });
}

/* ---------- the papers and the ribbon ---------- */

/** Ink past each end of the day, px. */
const BLEED = 10;
type Size = "md" | "sm";
const FORM = {
  md: { row: 64, rim: 9, head: 13, tail: 21, moon: 8 },
  sm: { row: 30, rim: 6, head: 7, tail: 12, moon: 4.5 },
} as const;

/** How unevenly each strip was cut, px: its two ends, and the lean of each end. The same every time. */
const cutOf = (i: number) => ({
  left: [0, 2.6, 0.8, 3.4, 1.6, 2.9][i % 6],
  right: [1.8, 0, 3.1, 0.9, 2.5, 0.4][i % 6],
  lean: [0.7, -0.5, 0.4, -0.8, 0.6, -0.3][i % 6],
});

type Strand = { x: number; v: number };
/** One step of a spring towards `to`. */
function pullTo(s: Strand, to: number, k: number, c: number, dt: number) {
  s.v += (k * (to - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
}
const n1 = (n: number) => Math.round(n * 100) / 100;
/** Follows closely at first and never passes `max`. */
const soft = (v: number, max: number) => max * Math.tanh(v / max);

/** Where a paper belongs, px, and where its clock stands on the table: when the second moves, the paper slides there. */
type Lie = { shift: number; clock: number };

/**
 * Everything that moves. It is told where the ribbon should be and where the
 * papers belong; it writes straight to the elements, and stops when nothing moves.
 */
function createTable(root: HTMLElement, size: Size) {
  const form = FORM[size];
  const q = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const ribbon = q<SVGGElement>("[data-ribbon]");
  const under = q<SVGGElement>("[data-under]");
  const ring = q<SVGPathElement>("[data-ring]");
  const clip = q<SVGPathElement>("[data-closed]");
  const flag = root.querySelector<HTMLElement>("[data-flag]");
  let sheets: HTMLElement[][] = [];

  let W = 0;
  let H = 0;
  let width = 0; // of the ribbon
  let rowAt: number[] = [];
  let lies: Lie[] = [];
  let slide: Strand[] = [];
  let turn: Strand[] = [];
  let still = false;
  let visible = true;
  let placed = false;

  const at: Strand = { x: 0, v: 0 }; // the left edge of the ribbon, px
  const top: Strand = { x: 0, v: 0 };
  const foot: Strand = { x: 0, v: 0 };
  const tail: Strand = { x: 0, v: 0 };
  let goal = 0;
  let stiff = 190;
  let hand: { y: number; x: number; caught: boolean } | null = null;
  let homing = false; // the papers are sliding into place by themselves
  let apart = false; // they have been put down out of place, and wait there for their ink
  let speed = 0; // px per second, smoothed: what the papers feel

  let raf = 0;
  let last = 0;

  const bend = (y: number) => {
    const h = hand?.y ?? H * 0.5;
    if (y < h) return top.x * ((h - y) / (h + form.head)) ** 1.5;
    const d = (y - h) / (H - h + 1);
    return foot.x * Math.min(1, d) ** 1.5 + (y > H - 6 ? tail.x * ((y - H + 6) / (form.tail + 6)) ** 1.4 : 0);
  };
  function edge(side: number, reach = 0) {
    const pts: string[] = [];
    const n = 18;
    const a = -form.head;
    const b = H + form.tail;
    for (let i = 0; i <= n; i++) {
      const y = a + ((b - a) * i) / n;
      pts.push(`${n1(at.x + width / 2 + side * (width / 2 + reach) + bend(y))} ${n1(y)}`);
    }
    return pts;
  }
  function paint() {
    if (!W) return;
    const flagged = flag?.offsetWidth ?? 0; // read before anything is written
    const l = edge(-1);
    const r = edge(1);
    const end = H + form.tail;
    const notch = `${n1(at.x + width / 2 + bend(end))} ${n1(end - Math.min(width * 0.5, 7))}`;
    const body = `M${l.join("L")}L${notch}L${[...r].reverse().join("L")}Z`;
    for (const p of ribbon.querySelectorAll("[data-body]")) p.setAttribute("d", body);
    const inset = width > 9 ? -1.8 : -1.1;
    const seam = `M${edge(-1, inset).join("L")}M${edge(1, inset).join("L")}`;
    ribbon.querySelector("[data-seam]")!.setAttribute("d", seam);
    const [ua, ub, uc] = under.children;
    ua.setAttribute("d", body);
    ub.setAttribute("d", `M${edge(-1, 0.2).join("L")}`);
    uc.setAttribute("d", `M${edge(1, 1.2).join("L")}`);
    ring.setAttribute("d", `M${edge(-1, 3.5).join("L")}L${edge(1, 3.5).reverse().join("L")}Z`);
    if (flag) {
      const w = flagged;
      const x = at.x + width / 2 + bend(-form.head);
      flag.style.transform = `translateX(${n1(clamp(x - w / 2, -4, W + 4 - w))}px)`;
    }
    sheets.forEach((els, i) => {
      const x = lies[i].shift + (slide[i]?.x ?? 0);
      const r = turn[i]?.x ?? 0;
      const t = Math.abs(x) < 0.01 && Math.abs(r) < 0.001 ? "" : `translateX(${n1(x)}px) rotate(${Math.round(r * 1000) / 1000}deg)`;
      for (const el of els) el.style.transform = t;
    });
  }

  function tick(now: number) {
    raf = 0;
    // a frame can be stamped a moment before the hand that asked for it: it still takes a step
    const dt = clamp((now - last) / 1000, 0.004, 0.032);
    last = now;
    const steps = Math.ceil(dt / 0.004);
    const h = dt / steps;
    for (let s = 0; s < steps; s++) {
      const was = at.x;
      if (hand) {
        if (hand.caught) at.x = hand.x;
        else {
          pullTo(at, hand.x, 1500, 74, h);
          if (Math.abs(at.x - hand.x) < 0.6) hand.caught = true;
        }
      } else pullTo(at, goal, stiff, 2 * Math.sqrt(stiff), h);
      const v = (at.x - was) / h;
      speed += (v - speed) * Math.min(1, h * 26);
      // cloth: the ends trail the hand, the loose tail most of all
      pullTo(top, soft(-speed * 0.017, 9), 520, 40, h);
      pullTo(foot, soft(-speed * 0.026, 15), 300, 25, h);
      pullTo(tail, soft(-speed * 0.03 - foot.v * 0.03, 18), 120, 8.5, h);
      const hy = hand?.y ?? H * 0.5;
      for (let i = 0; i < slide.length; i++) {
        // papers: each lies on the ribbon a little differently, so each is carried a little differently
        const grip = 0.7 + 0.3 * Math.sin(i * 2.4 + 1);
        // under the hand they answer it; on their own they slide home slowly, the lowest one last
        const k = homing ? 46 - i * 4 : 150 - (i % 3) * 22;
        pullTo(slide[i], soft(speed * 0.006 * grip, 3.2), k, homing ? 1.75 * Math.sqrt(k) : 17, h);
        const away = (rowAt[i] + form.row / 2 - hy) / H;
        pullTo(turn[i], soft(-speed * 0.0009 * (away + (i % 2 ? 0.25 : -0.2)), 0.2), homing ? k : 130 - (i % 3) * 18, homing ? 1.75 * Math.sqrt(k) : 14, h);
      }
    }
    paint();
    const loose = [at, top, foot, tail, ...slide].some((s) => Math.abs(s.v) > 0.6) || turn.some((s) => Math.abs(s.v) > 0.01);
    const off = (!hand && Math.abs(at.x - goal) > 0.05) || (hand && (!hand.caught || at.x !== hand.x)) || Math.abs(speed) > 1 || [top, foot, tail, ...slide].some((s) => Math.abs(s.x) > 0.06) || turn.some((s) => Math.abs(s.x) > 0.003);
    if (visible && (loose || off)) raf = requestAnimationFrame(tick);
    else if (!hand) rest();
  }
  function rest() {
    homing = apart = false;
    at.x = hand ? at.x : goal;
    speed = 0;
    for (const s of [top, foot, tail, ...slide, ...turn]) s.x = s.v = 0;
    at.v = 0;
    paint();
  }
  function wake() {
    if (still) return hand ? ((at.x = hand.x), paint()) : rest();
    if (raf || !visible || apart) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  return {
    /** The size of the table, and what lies on it. */
    lay(o: { W: number; H: number; width: number; rows: number[]; lies: Lie[]; closed: string; apart?: number[] }) {
      const from = lies.map((l) => l.clock);
      const ratio = W ? o.W / W : 1;
      W = o.W;
      H = o.H;
      width = o.width;
      at.x *= ratio;
      rowAt = o.rows;
      lies = o.lies;
      sheets = lies.map((_, i) => [...root.querySelectorAll<HTMLElement>(`[data-sheet="${i}"]`)]);
      const fresh = slide.length !== lies.length;
      if (fresh) {
        apart = !still && !!o.apart;
        slide = lies.map((_, i) => ({ x: apart ? o.apart![i] : 0, v: 0 }));
        turn = lies.map((_, i) => ({ x: apart ? o.apart![i] * 0.006 : 0, v: 0 }));
      } else if (!still && ratio === 1)
        lies.forEach((l, i) => {
          const moved = from[i] - l.clock;
          if (Math.abs(moved) < 1 || Math.abs(moved) > W / 8) return; // up to three hours is a clock changing; more is someone else
          homing = true;
          slide[i].x += moved;
        });
      clip.setAttribute("d", o.closed);
      paint();
      wake();
    },
    /** The papers come together. */
    gather() {
      apart = false;
      homing = true;
      wake();
    },
    /** Pushes each paper about this many px; it goes, and slides home. */
    shuffle(by: number[]) {
      if (still || apart) return;
      homing = true;
      by.forEach((x, i) => {
        if (!slide[i]) return;
        slide[i].v += x * 15;
        turn[i].v += x * 0.09;
      });
      wake();
    },
    to(x: number) {
      if (placed && Math.abs(goal - x) < 0.5) return; // already on its way
      goal = x;
      stiff = 190;
      if (!placed) {
        placed = true;
        at.x = x;
        paint();
      }
      wake();
    },
    grab(x: number, y: number, caught: boolean) {
      homing = apart = false;
      hand = { x, y, caught: caught || still };
      goal = x;
      wake();
    },
    drag(x: number, y: number) {
      if (!hand) return;
      hand.x = x;
      hand.y = y;
      wake();
    },
    /** Lets go. It comes to rest at x, keeping the speed it had. */
    drop(x: number, v: number) {
      hand = null;
      goal = x;
      at.v = v;
      stiff = 120;
      wake();
    },
    where: () => at.x,
    still(v: boolean) {
      still = v;
      if (v) {
        cancelAnimationFrame(raf);
        raf = 0;
        rest();
      }
    },
    see(v: boolean) {
      visible = v;
      if (v) wake();
    },
    stop() {
      cancelAnimationFrame(raf);
    },
  };
}
type Table = ReturnType<typeof createTable>;

/* ---------- words ---------- */

const cityOf = (p: HoursPerson) => p.place ?? cityOfZone(p.zone);
const cityOfZone = (zone: string) => zone.split("/").pop()!.replace(/_/g, " ");
const idOf = (p: HoursPerson) => p.id ?? p.name;
const list = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const count = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][n] ?? String(n);
const hoursInWords = (ms: number) => {
  const h = Math.abs(ms) / HOUR;
  const whole = Math.floor(h);
  const part = { 0.25: "¼", 0.5: "½", 0.75: "¾" }[h - whole] ?? "";
  return `${whole || !part ? whole : ""}${part} ${h <= 1 && h > 0 ? "hour" : "hours"}`;
};

function speaker(locale: string) {
  const made = new Map<string, Intl.DateTimeFormat>();
  const f = (key: string, o: Intl.DateTimeFormatOptions) => {
    let v = made.get(key);
    if (!v) made.set(key, (v = new Intl.DateTimeFormat(locale, o)));
    return v;
  };
  // servers and browsers disagree about commas and thin spaces; the words don't need either
  const plain = (s: string) => s.replace(/[\u202f\u00a0]/g, " ").replace(/,/g, "");
  return {
    time: (ms: number, zone: string) => plain(f(`t${zone}`, { hour: "2-digit", minute: "2-digit", timeZone: zone }).format(ms)).replace(/^0(\d:\d\d [ap])/i, "$1"),
    day: (ms: number, zone: string) => plain(f(`d${zone}`, { weekday: "long", day: "numeric", month: "long", timeZone: zone }).format(ms)),
    date: (ms: number, zone: string) => plain(f(`m${zone}`, { day: "numeric", month: "long", timeZone: zone }).format(ms)),
    weekday: (ms: number, zone: string) => plain(f(`w${zone}`, { weekday: "long", timeZone: zone }).format(ms)),
  };
}
type Speaker = ReturnType<typeof speaker>;

/** How far ahead of the reader a zone is at an instant, and how far it usually is at this time of year. */
function usualGap(p: HoursPerson, zone: string, at: number) {
  const gap = (ms: number) => ahead(ms, p.zone) - ahead(ms, zone);
  const now = gap(at);
  const before = gap(at - 40 * DAY);
  const after = gap(at + 40 * DAY);
  return { gap, now, usual: before === after ? before : now };
}
/** The instant between two others at which `f` stops giving its first answer. */
function turnOf(f: (ms: number) => number, a: number, b: number) {
  const first = f(a);
  if (f(b) === first) return null;
  while (b - a > MIN) {
    const mid = Math.floor((a + b) / 2);
    if (f(mid) === first) a = mid;
    else b = mid;
  }
  return b;
}

/** Whatever the clocks are doing that someone would want to know, in a sentence or two. */
function clockNote(people: readonly HoursPerson[], zone: string, day: Day, say: Speaker): string | null {
  const noon = (day.span[0] + day.span[1]) / 2;
  const placeOf = (z: string) => people.find((p) => p.zone === z && p.place)?.place ?? cityOfZone(z);
  const zones = [...new Set([zone, ...people.map((p) => p.zone)])];
  const today = zones.flatMap((z) => {
    const at = turnOf((ms) => ahead(ms, z), day.span[0], day.span[1]);
    return at === null ? [] : [`The clocks go ${ahead(at, z) > ahead(at - MIN, z) ? "forward" : "back"} in ${placeOf(z)} on this day.`];
  });
  if (today.length) return today.slice(0, 2).join(" ");
  const seen = new Set<string>();
  const notes: string[] = [];
  for (const p of people) {
    if (seen.has(p.zone)) continue;
    seen.add(p.zone);
    const { gap, now, usual } = usualGap(p, zone, noon);
    if (now === usual) continue;
    const from = turnOf((ms) => (gap(ms) === now ? 1 : 0), noon - 40 * DAY, noon);
    const to = turnOf((ms) => (gap(ms) === now ? 1 : 0), noon, noon + 40 * DAY);
    if (from === null || to === null) continue;
    const mover = (at: number) => (ahead(at, p.zone) !== ahead(at - MIN, p.zone) ? p.zone : zone);
    const place = placeOf(p.zone);
    notes.push(
      `${placeOf(mover(from))} changed its clocks on ${say.date(from, mover(from))}; ${placeOf(mover(to))} waits until ${say.date(to, mover(to))}. Until then ${place} is ${hoursInWords(now)} ${now < 0 ? "behind" : "ahead"}, not ${hoursInWords(usual).replace(/ hours?$/, "")}.`,
    );
  }
  return notes.length ? notes.slice(0, 2).join(" ") : null;
}

/* ---------- the drawing ---------- */

const x100 = (t: number, px = 0) => `calc(var(--hours-margin) + (100% - var(--hours-margin) - var(--hours-end)) * ${Math.round(t * 1e5) / 1e5} + ${px}px)`;

/** The outline of a paper with openings cut through it. Unmeasured: it is right before anything has run. */
function cutOut(i: number, holes: [number, number][], top: string, bottom: string, within?: number) {
  const c = within === undefined ? cutOf(i) : { left: within, right: 6, lean: 0 };
  const outline = [
    `${c.left}px 0px`,
    `calc(100% - ${c.right}px) 0px`,
    `calc(100% - ${n1(c.right + c.lean)}px) 100%`,
    `${n1(Math.max(0, c.left - c.lean))}px 100%`,
    `${c.left}px 0px`,
  ];
  const cuts = holes.flatMap(([a, b], k) => {
    // a knife and a straightedge: true to the hour, a hair off square
    const w = ((i * 7 + k * 3) % 5) * 0.12 - 0.24;
    return [`${x100(a, -w)} ${top}`, `${x100(b, w)} ${top}`, `${x100(b, -w)} ${bottom}`, `${x100(a, w)} ${bottom}`, `${x100(a, -w)} ${top}`, `${c.left}px 0px`];
  });
  return `polygon(evenodd, ${[...outline, ...cuts].join(", ")})`;
}

/** The moon, in clear water: `age` runs 0 new … 0.5 full … 1. */
function Moon({ age, r }: { age: number; r: number }) {
  const k = Math.cos(age * Math.PI * 2); // 1 new, -1 full
  const waxing = age < 0.5;
  const rx = Math.abs(k) * r;
  const lit = `M0 ${-r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}A${n1(rx)} ${r} 0 0 ${k > 0 === waxing ? 0 : 1} 0 ${-r}Z`;
  return (
    <svg aria-hidden width={r * 2 + 4} height={r * 2 + 4} viewBox={`${-r - 2} ${-r - 2} ${r * 2 + 4} ${r * 2 + 4}`} className="moon-hours-moon">
      <circle r={r + 0.2} className="moon-hours-moon-dark" />
      <path d={lit} className="moon-hours-moon-lit" transform="rotate(18)" />
      <circle r={r} className="moon-hours-moon-rim" />
    </svg>
  );
}

/** Papers put down in a hurry: how far each lies from its place, px. */
const askew = (n: number, size: Size) => Array.from({ length: n }, (_, i) => (i % 2 ? 1 : -1) * (size === "sm" ? 13 : 24) * (0.6 + 0.4 * Math.cos(i * 1.7)));

type PaperProps = {
  people: readonly HoursPerson[];
  zone: string;
  day: Day;
  start: number;
  length: number;
  size: Size;
  /** What is written on the bare end of each strip. */
  children?: (p: HoursPerson, i: number) => React.ReactNode;
  flag?: React.ReactNode;
  /** The surface under the hand, over the hours. */
  surface?: (paper: { table: () => Table | null; width: () => number }) => React.ReactNode;
  /** Changes when the papers should be shuffled and settle again. */
  shuffle?: number;
  /** Counts what has been asked for by hand. If the owner of the value refuses it, the ribbon goes back. */
  asked?: number;
};

function Paper({ people, zone, day, start, length, size, children, flag, surface, shuffle = 0, asked }: PaperProps) {
  const form = FORM[size];
  const root = useRef<HTMLDivElement>(null);
  const bed = useRef<HTMLDivElement>(null);
  const inked = useRef(false);
  const table = useRef<Table | null>(null);
  const [wide, setWide] = useState(0);
  const clipId = useId();
  const n = people.length;
  const [a, b] = day.span;
  const total = b - a;
  const H = form.rim * 2 + form.row * n;

  /** Where each paper belongs, and what is cut out of it, as fractions of the day. */
  const strips = useMemo(
    () =>
      people.map((p) => {
        const { now, usual } = usualGap(p, zone, (a + b) / 2);
        const shift = usual - now; // an hour out of register, in the weeks between two cities changing their clocks
        const holes = openings(p, a + shift, b + shift).map(([s, e]) => [(s - shift - a) / total, (e - shift - a) / total] as [number, number]);
        const from = minutesOf(p.from ?? "09:00");
        let to = minutesOf(p.to ?? "18:00");
        if (to <= from) to += 24 * 60;
        const w = wall(a, p.zone);
        const night = to + (24 * 60 - (to - from)) / 2;
        const moons = to - from >= 24 * 60 - 60 ? [] : [-2, -1, 0, 1].map((d) => (instant(w.y, w.m, w.d + d, night, p.zone) - shift - a) / total);
        return { shift: shift / total, clock: -now / total, holes, moon: moons.find((t) => t >= 0 && t < 1) ?? null };
      }),
    [people, zone, a, b, total],
  );
  const rowY = useCallback((i: number) => form.rim + i * form.row, [form]);

  /* the print */
  const [print, setPrint] = useState<string | null>(null); // "" when there is no way to make one
  const spots = useMemo(
    () =>
      wide
        ? strips.flatMap((s, i) => (s.moon === null ? [] : [Math.round(clamp(s.moon * wide, form.moon + 7, wide - form.moon - 9) * 2) / 2, rowY(i) + form.row * (0.5 + 0.09 * Math.sin(i * 2.1 + 0.6)), form.moon]))
        : [],
    [strips, wide, form, rowY],
  );
  const spotKey = spots.join(" ");
  useEffect(() => {
    if (!wide) return;
    const el = root.current!;
    let key = "";
    let gone = false;
    const make = () => {
      const dpr = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      const hour = (wide * HOUR) / total;
      const three = hour * 3;
      const fan = size === "sm" ? 15 : (three >= 40 ? three : three * 2) / 2;
      const tooth = fan / 3;
      key = [wide, H, dpr, n1(fan), spotKey].join("|");
      borrow(key, () => pull(wide, H, dpr, fan, tooth, spotKey ? spotKey.split(" ").map(Number) : [])).then(async (v) => {
        if (gone) return;
        if (!v) return setPrint("");
        const img = new Image();
        img.src = v.url;
        await img.decode().catch(() => {});
        if (!gone) setPrint(v.url);
      });
    };
    // drawn when it is about to be seen; while the page is being resized the old print stretches
    let wait = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        wait = window.setTimeout(make, el.dataset.printed === undefined ? 0 : 160);
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => {
      gone = true;
      io.disconnect();
      window.clearTimeout(wait);
      if (key) giveBack(key);
    };
  }, [wide, H, size, spotKey, total]);

  /* the table */
  useLayoutEffect(() => {
    const t = createTable(root.current!, size);
    table.current = t;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const hush = () => t.still(calm.matches);
    hush();
    calm.addEventListener("change", hush);
    const measure = () => setWide(Math.round(bed.current!.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(bed.current!);
    const io = new IntersectionObserver(([e]) => t.see(e.isIntersecting));
    io.observe(root.current!);
    return () => {
      t.stop();
      calm.removeEventListener("change", hush);
      ro.disconnect();
      io.disconnect();
      table.current = null;
    };
  }, [size]);

  useLayoutEffect(() => {
    if (!wide) return;
    const px = (ms: number) => ((ms - a) / total) * wide;
    let closed = `M-4 0H${wide + 4}V${form.rim}H-4ZM-4 ${H - form.rim}H${wide + 4}V${H}H-4Z`;
    day.rows.forEach((spans, i) => {
      let at = -4;
      for (const [s, e] of [...spans, [Infinity, 0] as Span]) {
        const to = s === Infinity ? wide + 4 : px(s);
        if (to > at) closed += `M${n1(at)} ${rowY(i)}H${n1(to)}V${rowY(i) + form.row}H${n1(at)}Z`;
        at = px(e);
      }
    });
    table.current?.lay({
      W: wide,
      H,
      width: Math.max(size === "sm" ? 5 : 6, (length / total) * wide),
      rows: strips.map((_, i) => rowY(i)),
      lies: strips.map((s) => ({ shift: s.shift * wide, clock: s.clock * wide })),
      closed,
      apart: inked.current ? undefined : askew(strips.length, size),
    });
  }, [wide, strips, day, H, a, total, length, form, rowY, size]);

  const where = ((start - a) / total) * wide;
  useLayoutEffect(() => {
    if (wide) table.current?.to(where);
  }, [where, wide, asked]);

  /* the papers come together once the ink is on them, and again whenever they're shuffled */
  useLayoutEffect(() => {
    if (print === null) return;
    inked.current = true;
    table.current?.gather();
  }, [print]);
  useEffect(() => {
    if (shuffle) table.current?.shuffle(askew(n, size));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it's asked for
  }, [shuffle]);

  const age = useMemo(() => moonAge((a + b) / 2), [a, b]);
  const Row = children ? "li" : "div";
  const Rows = children ? "ul" : "div";

  return (
    <div
      ref={root}
      data-slot="moon-hours-paper"
      data-size={size}
      data-printed={print === null ? undefined : print ? "marbled" : "plain"}
      className="moon-hours-paper"
      style={{ "--hours-h": `${H}px`, "--hours-print": print ? `url("${print}")` : "none", "--hours-share": Math.min(1, 3 / Math.max(1, n - 1)) } as React.CSSProperties}
    >
      {flag !== undefined && (
        <div className="moon-hours-over">
          <div data-flag className="moon-hours-flag">
            {flag}
          </div>
        </div>
      )}
      <div className="moon-hours-stack" style={{ height: H }}>
        <div aria-hidden className="moon-hours-light" />
        {strips.map((s, i) => (
          <div aria-hidden key={idOf(people[i])} data-sheet={i} className="moon-hours-veil">
            <div className="moon-hours-cut" style={{ clipPath: cutOut(i, s.holes, `${form.rim}px`, `calc(100% - ${form.rim}px)`, 6 + Math.max(0, -s.shift * wide)) }}>
              <div className="moon-hours-ink" />
            </div>
          </div>
        ))}
        <div ref={bed} aria-hidden className="moon-hours-bed">
          <svg className="moon-hours-svg">
            <defs>
              <pattern id={`${clipId}r`} width="4" height="2.4" patternUnits="userSpaceOnUse">
                <path d="M0 .6H4" className="moon-hours-rib" />
              </pattern>
            </defs>
            <g data-ribbon>
              <path data-body className="moon-hours-ribbon-shade" transform="translate(1.6 2.2)" />
              <path data-body className="moon-hours-ribbon" />
              <path data-body fill={`url(#${clipId}r)`} />
              <path data-seam className="moon-hours-seam" />
            </g>
          </svg>
        </div>
        <Rows className="moon-hours-strips" aria-label={children ? "Local times" : undefined}>
          {strips.map((s, i) => {
            const first = i === 0;
            const last = i === n - 1;
            const top = first ? 0 : rowY(i);
            const height = form.row + (first ? form.rim : 0) + (last ? form.rim : 1.5);
            return (
              <Row key={idOf(people[i])} data-sheet={i} className="moon-hours-strip" style={{ top, height, zIndex: n - i }}>
                <div className="moon-hours-lift">
                  {/* a strip that lies to one side is a little longer at the other end */}
                  {s.shift !== 0 && <div className="moon-hours-more-stock" style={{ [s.shift < 0 ? "left" : "right"]: "calc(100% - 5px)", width: Math.abs(s.shift * wide) + 4 }} />}
                  <div className="moon-hours-cut" style={{ clipPath: cutOut(i, s.holes, first ? `${form.rim}px` : "0px", last ? `calc(100% - ${form.rim}px)` : "100%") }}>
                    <div className="moon-hours-ink" style={{ top: -top }} />
                    {s.moon !== null && wide > 0 && (
                      <span className="moon-hours-night" style={{ left: `calc(var(--hours-margin) + ${clamp(s.moon * wide, form.moon + 7, wide - form.moon - 9)}px)`, top: rowY(i) - top + form.row * (0.5 + 0.09 * Math.sin(i * 2.1 + 0.6)) }}>
                        <Moon age={age} r={form.moon} />
                      </span>
                    )}
                  </div>
                </div>
                {children && (
                  <div className="moon-hours-end" style={{ top: 0, height: form.row + (first ? form.rim : 0) + (last ? form.rim : 0) }}>
                    {children(people[i], i)}
                  </div>
                )}
              </Row>
            );
          })}
        </Rows>
        <div aria-hidden className="moon-hours-bed hours-over-bed">
          <svg className="moon-hours-svg">
            <defs>
              <clipPath id={`${clipId}c`}>
                <path data-closed />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clipId}c)`}>
              <g data-under className="moon-hours-under">
                <path />
                <path />
                <path />
              </g>
            </g>
            <path data-ring className="moon-hours-ring" />
          </svg>
        </div>
        {surface?.({ table: () => table.current, width: () => wide })}
      </div>
    </div>
  );
}

/* ---------- the component ---------- */

export type HoursProps = Omit<React.ComponentProps<"section">, "defaultValue" | "onChange" | "children"> & {
  /** One strip each. The first person's zone is the reader's, unless `zone` says otherwise. */
  people: HoursPerson[];
  /** How long the meeting is, minutes. */
  duration?: number;
  /** Where it can start: every this many minutes. */
  step?: number;
  /** The zone the day is laid out in. */
  zone?: string;
  /** When it starts, controlled. */
  value?: Date;
  defaultValue?: Date;
  /** The day to open on, "2026-12-17", when there's no value. It opens at the best hour of that day. */
  date?: string;
  /** What it's for, read out with the time: "Press check". */
  label?: string;
  /** Every change, while it moves. */
  onValueChange?: (meeting: HoursMeeting) => void;
  /** Once, when it's let go or a key is pressed. */
  onValueCommit?: (meeting: HoursMeeting) => void;
  /** For times and dates. The sentences are in English. */
  locale?: string;
  /** Beside the answer: the button that sends the invitation. */
  action?: React.ReactNode;
};

/** The same people as long as they say the same thing, so a list written inline costs nothing. */
function useSame(people: HoursPerson[]) {
  const said = JSON.stringify(people);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- compared by what it says
  return useMemo(() => people, [said]);
}

const today = (zone: string) => {
  const w = wall(Date.now(), zone);
  return [w.y, w.m, w.d] as [number, number, number];
};

export function Hours({
  people: peopleProp,
  duration = 60,
  step = 15,
  zone: zoneProp,
  value,
  defaultValue,
  date,
  label = "Meeting",
  onValueChange,
  onValueCommit,
  locale = "en-GB",
  action,
  className,
  ...props
}: HoursProps) {
  const people = useSame(peopleProp);
  const zone = zoneProp ?? people[0]?.zone ?? "UTC";
  const length = duration * MIN;
  const stride = step * MIN;
  const say = useMemo(() => speaker(locale), [locale]);

  const [own, setOwn] = useState(() => {
    if (defaultValue) return +defaultValue;
    const on = date ? (date.split("-").map(Number) as [number, number, number]) : today(zone);
    const day = layOut(people, zone, on, stride);
    return best(people, day, length).at;
  });
  const [asked, setAsked] = useState(0);
  const start = value ? +value : own;

  const w = wall(start, zone);
  const early = w.min < 720;
  const over = w.min + duration > 1440;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the same table for every start on one side of noon
  const day = useMemo(() => layOut(people, zone, [w.y, w.m, w.d], stride, [start, start + length]), [people, zone, w.y, w.m, w.d, stride, length, early, over]);
  const choice = useMemo(() => best(people, day, length), [people, day, length]);

  const outcome = useCallback(
    (at: number): HoursMeeting => {
      const away = people.filter((p) => !openings(p, at - 2 * DAY, at + 2 * DAY).some(([s, e]) => at >= s && at + length <= e)).map(idOf);
      return { start: new Date(at), end: new Date(at + length), everyone: away.length === 0, away };
    },
    [people, length],
  );
  const live = useRef({ start, onValueChange, onValueCommit });
  useLayoutEffect(() => {
    live.current = { start, onValueChange, onValueCommit };
  });
  const put = useCallback(
    (at: number, done = false) => {
      const changed = at !== live.current.start;
      if (changed) {
        live.current.start = at;
        setOwn(at);
        setAsked((n) => n + 1);
        live.current.onValueChange?.(outcome(at));
      }
      if (done) live.current.onValueCommit?.(outcome(at));
    },
    [outcome],
  );

  const turnTo = (dir: 1 | -1) => {
    // on to the next day that anyone works, at the same time by the reader's clock
    for (let i = 1; i <= 14; i++) {
      const at = instant(w.y, w.m, w.d + dir * i, w.min, zone);
      const d = wall(at, zone);
      const next = layOut(people, zone, [d.y, d.m, d.d], stride, [at, at + length]);
      if (next.rows.some((r) => r.length) || i === 14) return put(i === 14 ? instant(w.y, w.m, w.d + dir, w.min, zone) : snap(next, at, length), true);
    }
  };

  const meeting = useMemo(() => outcome(start), [outcome, start]);
  const here = (ms: number) => say.time(ms, zone);
  const readerDay = dayNumber(w);

  /* the answer */
  const answer = useMemo(() => {
    if (!people.length) return { head: "Nobody to ask yet", more: "Add someone, and their hours appear here.", go: null };
    const out = people.filter((p) => meeting.away.includes(idOf(p)));
    const { common } = day;
    const works = day.rows.some((r) => r.length);
    let head: string;
    if (!out.length) head = people.length === 1 ? "Inside the working day" : people.length === 2 ? "Good for both of you" : `Good for all ${count(people.length)} of you`;
    else if (!works) head = "Nobody is at work";
    else if (!choice.shared && start === choice.at) head = "The kindest there is";
    else {
      const how = out.map((p) => strain(p, start, start + length));
      const names = list(out.map((p) => p.name));
      if (out.length === people.length && out.length > 1) head = "Out of hours for everyone";
      else if (out.length > 2) head = `Out of hours for ${count(out.length)} of you`;
      else if (how.every((v) => v === 0)) head = `${say.weekday(start, out[0].zone)} for ${names}`;
      else if (how.every((v) => v < 0)) head = `Too early for ${names}`;
      else if (how.every((v) => v > 0)) head = `Too late for ${names}`;
      else head = `Out of hours for ${names}`;
    }
    const spans = list(common.slice(0, 3).map(([s, e]) => `${here(s)} to ${here(e)}`));
    let more: string;
    if (!works) more = `It’s ${say.weekday(start, zone)}.`;
    else if (choice.shared) more = `${people.length === 2 ? "You’re both at work" : people.length === 1 ? `${people[0].name} is at work` : "Everyone is at work"} from ${spans}, ${cityOf(people.find((p) => p.zone === zone) ?? { name: "", zone })} time.`;
    else {
      more = common.length ? `Everyone is at work together only from ${spans}.` : `No hour suits everyone on ${say.weekday(start, zone)}.`;
      if (start === choice.at && out.length) more += ` This asks least: ${list(out.map((p) => `${say.time(start, p.zone)} for ${p.name}`))}.`;
    }
    const go = works && start !== choice.at && (choice.shared ? out.length > 0 : true) ? choice.at : null;
    return { head, more, go };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `here` is say.time in zone
  }, [people, meeting, day, choice, start, length, say, zone]);
  const note = useMemo(() => clockNote(people, zone, day, say), [people, zone, day, say]);

  /* the hours along the foot */
  const marks = useMemo(() => {
    const out: { at: number; text: string; word: boolean }[] = [];
    for (let t = day.span[0]; t <= day.span[1]; t += HOUR / 2) {
      const { min } = wall(t, zone);
      if (min % 180) continue;
      const word = min === 0 ? "midnight" : min === 720 ? "noon" : "";
      out.push({ at: (t - day.span[0]) / (day.span[1] - day.span[0]), text: min % 360 ? "" : word || here(t).replace(/:00/, "").replace(/^0(?=\d)/, ""), word: !!word });
    }
    // the last word is set flush with the edge, so it needs the place of the dot before it
    if (out.length > 2 && out[out.length - 1].word && !out[out.length - 2].text) out.splice(-2, 1);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `here` is say.time in zone
  }, [day, zone, say]);

  /* the hand */
  const grip = useRef<{ id: number; off: number; x0: number; y0: number; from: number; held: boolean; trail: { t: number; x: number }[] } | null>(null);
  const [held, setHeld] = useState(false);

  const surface = (paper: { table: () => Table | null; width: () => number }) => {
    const total = day.span[1] - day.span[0];
    const span = () => (length / total) * paper.width();
    const spot = (e: React.PointerEvent) => {
      const r = e.currentTarget.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top - parseFloat(getComputedStyle(e.currentTarget).paddingTop) };
    };
    const px = (ms: number) => ((ms - day.span[0]) / total) * paper.width();
    const ms = (x: number) => day.span[0] + (x / paper.width()) * total;
    /** The ribbon can be pulled a little past either end of the day, and no further. */
    const bound = (x: number) => {
      const end = paper.width() - span();
      return x < 0 ? -soft(-x * 0.5, 16) : x > end ? end + soft((x - end) * 0.5, 16) : x;
    };
    const take = (e: React.PointerEvent, on: boolean) => {
      const g = grip.current!;
      const { x, y } = spot(e);
      if (!on) g.off = span() / 2;
      g.held = true;
      setHeld(true);
      const to = bound(x - g.off);
      paper.table()?.grab(to, y, on);
      put(snap(day, ms(to), length));
    };
    const letGo = (e: React.PointerEvent, cancelled: boolean) => {
      const g = grip.current;
      if (!g || g.id !== e.pointerId) return;
      grip.current = null;
      if (!g.held) {
        if (cancelled) return;
        // a tap: the ribbon comes to it
        const at = snap(day, ms(bound(spot(e).x - span() / 2)), length);
        paper.table()?.to(px(at));
        return put(at, true);
      }
      setHeld(false);
      if (cancelled) {
        paper.table()?.drop(px(g.from), 0);
        return put(g.from);
      }
      const t = paper.table();
      if (!t) return;
      const recent = g.trail.filter((p) => e.timeStamp - p.t < 90);
      const a = recent[0];
      const b = recent[recent.length - 1];
      const v = a && b && b.t - a.t > 8 ? (b.x - a.x) / (b.t - a.t) : 0;
      const thrown = Math.abs(v) > 0.4 ? v * 130 : 0;
      const at = snap(day, ms(t.where() + thrown), length);
      t.drop(px(at), v * 1000);
      put(at, true);
    };
    const key = (e: React.KeyboardEvent) => {
      if (e.key === "Escape" && grip.current?.held) {
        const g = grip.current;
        grip.current = null;
        setHeld(false);
        paper.table()?.drop(px(g.from), 0);
        return put(g.from);
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const by = e.shiftKey ? HOUR : stride;
      const to = { ArrowRight: start + by, ArrowUp: start + by, ArrowLeft: start - by, ArrowDown: start - by, Home: day.span[0], End: day.span[1] }[e.key];
      if (to !== undefined) put(snap(day, to, length), true);
      else if (e.key === "PageDown" || e.key === "PageUp") turnTo(e.key === "PageDown" ? 1 : -1);
      else return;
      e.preventDefault();
    };
    return (
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label}, start time`}
        aria-valuemin={0}
        aria-valuemax={Math.round((total - length) / MIN)}
        aria-valuenow={Math.round((start - day.span[0]) / MIN)}
        aria-valuetext={`${here(start)} to ${here(start + length)}, ${say.day(start, zone)}`}
        data-held={held ? "" : undefined}
        className="moon-hours-slider"
        onKeyDown={key}
        onPointerDown={(e) => {
          if (e.button !== 0 || grip.current || !paper.table()) return;
          const { x } = spot(e);
          const at = paper.table()!.where();
          const reach = e.pointerType === "mouse" ? 5 : 16;
          const on = x > at - reach && x < at + span() + reach;
          grip.current = { id: e.pointerId, off: x - at, x0: e.clientX, y0: e.clientY, from: start, held: false, trail: [{ t: e.timeStamp, x: e.clientX }] };
          // a finger that lands beside the ribbon may only be scrolling the page
          if (on || e.pointerType === "mouse") {
            e.currentTarget.setPointerCapture(e.pointerId);
            take(e, on);
          }
        }}
        onPointerMove={(e) => {
          const g = grip.current;
          if (!g || g.id !== e.pointerId) return;
          if (!g.held) {
            const dx = Math.abs(e.clientX - g.x0);
            if (dx < 6 || dx < Math.abs(e.clientY - g.y0)) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            return take(e, false);
          }
          g.trail.push({ t: e.timeStamp, x: e.clientX });
          if (g.trail.length > 12) g.trail.shift();
          const { x, y } = spot(e);
          const to = bound(x - g.off);
          paper.table()?.drag(to, y);
          put(snap(day, ms(to), length));
        }}
        onPointerUp={(e) => letGo(e, false)}
        onPointerCancel={(e) => letGo(e, true)}
      />
    );
  };

  return (
    <section data-slot="moon-hours" data-clock={/[ap]\.?m/i.test(here(start)) ? "12" : undefined} aria-label={label} className={cn("moon-hours", className)} {...props}>
      <div className="moon-hours-day">
        <p aria-live="polite" className="moon-hours-date">
          {say.day(day.span[0] + 1, zone)}
          {day.date[2] !== wall(day.span[1] - 1, zone).d && <span>, into {say.weekday(day.span[1] - 1, zone)}</span>}
        </p>
        <div className="moon-hours-turn">
          {([-1, 1] as const).map((dir) => (
            <button key={dir} type="button" aria-label={dir < 0 ? "Day before" : "Day after"} className="moon-hours-page moon-target" onClick={() => turnTo(dir)}>
              <svg aria-hidden viewBox="0 0 16 16">
                <path d={dir < 0 ? "M9.8 3.4 5.6 8l4.2 4.6" : "M6.2 3.4 10.4 8l-4.2 4.6"} />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <Paper
        people={people}
        zone={zone}
        day={day}
        start={start}
        length={length}
        size="md"
        asked={asked}
        flag={
          <span aria-hidden className="tabular-nums">
            {here(start)} – {here(start + length)}
          </span>
        }
        surface={surface}
      >
        {(p) => {
          const at = wall(start, p.zone);
          const turn = dayNumber(at) - readerDay;
          return (
            <>
              <span className="moon-hours-name" title={p.name}>
                {p.name}
              </span>
              <span className="moon-hours-place">{cityOf(p)}</span>
              <span className="moon-hours-time tabular-nums" data-away={meeting.away.includes(idOf(p)) ? "" : undefined}>
                {say.time(start, p.zone)}
                <span className="sr-only"> to {say.time(start + length, p.zone)}</span>
              </span>
              <span className="moon-hours-when">{turn === 0 ? "" : turn === 1 ? "next day" : turn === -1 ? "day before" : say.weekday(start, p.zone)}</span>
            </>
          );
        }}
      </Paper>
      <div aria-hidden className="moon-hours-marks">
        {marks.map((m) => (
          <span key={m.at} data-word={m.word ? "" : undefined} style={{ left: `${m.at * 100}%` }}>
            {m.text}
          </span>
        ))}
      </div>

      <div className="moon-hours-foot">
        <div className="moon-hours-answer">
          <p role="status" className="moon-hours-head">
            <span key={answer.head}>{answer.head}</span>
          </p>
          <p className="moon-hours-more">
            {answer.more}
            {answer.go !== null && (
              <>
                {" "}
                <button type="button" className="moon-hours-go" onClick={() => put(answer.go!, true)}>
                  {choice.shared ? `Go to ${here(answer.go)}` : `The kindest is ${here(answer.go)}`}
                </button>
              </>
            )}
          </p>
          {note && <p className="moon-hours-more">{note}</p>}
        </div>
        {action && <div className="moon-hours-action">{action}</div>}
      </div>
    </section>
  );
}

export type HoursPaperProps = Pick<HoursProps, "people" | "duration" | "zone" | "className"> & {
  /** When it starts. */
  value: Date;
  /** Raise this to shuffle the papers and let them settle. */
  shuffle?: number;
};

/** The drawing alone, small and still: for a list, a card or a confirmation. */
export function HoursPaper({ people: peopleProp, duration = 60, zone: zoneProp, value, shuffle, className }: HoursPaperProps) {
  const people = useSame(peopleProp);
  const zone = zoneProp ?? people[0]?.zone ?? "UTC";
  const start = +value;
  const day = useMemo(() => {
    const w = wall(start, zone);
    return layOut(people, zone, [w.y, w.m, w.d], 15 * MIN, [start, start + duration * MIN]);
  }, [people, zone, start, duration]);
  return (
    <div aria-hidden data-slot="moon-hours-paper-only" className={cn("moon-hours-only", className)}>
      <Paper people={people} zone={zone} day={day} start={start} length={duration * MIN} size="sm" shuffle={shuffle} />
    </div>
  );
}
