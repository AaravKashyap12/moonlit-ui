"use client";

import { Cloud, CloudFog, CloudMoon, CloudRain, CloudSnow, CloudSun, Droplets, Moon, Sun, Wind } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { keepGl, type KeptGl } from "./kept-gl";
import "./moonlit.css";
import "./weather.css";

/*
 * Weather: a small landscape, engraved, in which every line is the forecast.
 *
 * It is the same hill at every hour. The sun crosses it between the times it really rises and sets; the
 * moon comes up in the phase it is in tonight. Cloud thickens the lines of the sky, wind hurries them
 * along and leans on the tree, rain falls at the angle the wind gives it, snow fills in the ground. There
 * is a house that lights its window after dark, and a hare, who goes under the tree when it rains.
 *
 * Take hold anywhere and drag across the day. The hours underneath are a slider with the temperature and
 * the rain drawn on it, and a sentence says in words what is coming.
 *
 * The picture is one WebGL canvas. It moves only while there is weather to move, on screen, at thirty
 * frames a second; a clear, still hour is drawn once. Without WebGL the sky is a plain gradient and
 * everything else is the same.
 */

export type WeatherHour = {
  /** When: a date, or anything `new Date()` can read. */
  at: Date | string | number;
  /** Degrees, in the unit you show. */
  temp: number;
  /** How much of the sky is covered, 0 to 1. */
  cloud?: number;
  /** Rain, or melted snow, in millimetres in the hour. */
  rain?: number;
  /** Kilometres an hour. */
  wind?: number;
  /** What falls is snow. */
  snow?: boolean;
  fog?: boolean;
};

export type WeatherProps = Omit<React.ComponentProps<"section">, "onChange"> & {
  place: string;
  /** The hours ahead, in order: twelve to twenty-four read best. */
  hours: readonly WeatherHour[];
  sunrise: Date | string | number;
  sunset: Date | string | number;
  unit?: "C" | "F";
  /** The language of times. The reader's own when left out. */
  locale?: string;
  /** The time zone of the place, "Europe/Oslo". The reader's own when left out. */
  timeZone?: string;
  /** Snow lying on the ground already, 0 to 1. */
  lying?: number;
  /** The hour being looked at has changed. */
  onHourChange?: (index: number) => void;
};

const DAY = 864e5;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Where the moon is in its month: 0 new, 0.5 full. */
const phaseOf = (ms: number) => (((ms - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588853) % 1 + 1) % 1;

/* ------------------------------------------------------------------ in words */

type Kind = "clear" | "bright" | "cloudy" | "fog" | "light rain" | "rain" | "heavy rain" | "light snow" | "snow";
function kindOf(h: WeatherHour): Kind {
  const r = h.rain ?? 0;
  if (r >= 0.1) return h.snow ? (r < 1 ? "light snow" : "snow") : r < 1 ? "light rain" : r < 4 ? "rain" : "heavy rain";
  if (h.fog) return "fog";
  const c = h.cloud ?? 0;
  return c < 0.25 ? "clear" : c < 0.7 ? "bright" : "cloudy";
}
const wet = (h: WeatherHour) => (h.rain ?? 0) >= 0.1;
const NAMES: Record<Kind, string> = { clear: "Clear", bright: "Some cloud", cloudy: "Cloudy", fog: "Fog", "light rain": "Light rain", rain: "Rain", "heavy rain": "Heavy rain", "light snow": "Light snow", snow: "Snow" };
/** What happens next, from this hour. */
function next(hours: readonly WeatherHour[], i: number, clock: (h: WeatherHour) => string) {
  const now = wet(hours[i]);
  const what = (h: WeatherHour) => (h.snow ? "snow" : "rain");
  for (let k = i + 1; k < hours.length; k++) {
    if (now && !wet(hours[k])) return `Dry by ${clock(hours[k])}.`;
    if (!now && wet(hours[k])) return `${what(hours[k]) === "snow" ? "Snow" : "Rain"} from ${clock(hours[k])}.`;
  }
  if (now) return `More ${what(hours[i])} to come.`;
  const wind = hours.slice(i).reduce((m, h) => Math.max(m, h.wind ?? 0), 0);
  return wind > 45 ? "Dry, with a strong wind." : "No rain to come.";
}

/* ------------------------------------------------------------------ the picture */

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R; uniform float T; uniform float px;       // px: a page pixel, in picture heights
uniform vec3 sun; uniform vec3 moon;                     // across, up; and how high the sun is, or the phase
uniform float side;                                       // the words are on the left, or the right
uniform float cloud, rain, snow, wind, fog, lying, shelter, ear, blow;
uniform sampler2D tree;

float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0., b = .5; for (int i = 0; i < 5; i++) { a += b * noise(p); p = p * 2.03 + 17.; b *= .5; } return a; }
/** One set of ruled lines, each as thick as there is light: 0 none, 1 solid. */
float ruled(float at, float light, float soft) { float f = abs(fract(at) - .5) * 2.; return smoothstep(-soft, soft, light - f); }
float ell(vec2 p, vec2 c, vec2 r, float a) { p -= c; float s = sin(a), k = cos(a); p = vec2(k * p.x + s * p.y, -s * p.x + k * p.y) / r; return (length(p) - 1.) * min(r.x, r.y); }
float cap(vec2 p, vec2 a, vec2 b, float r, float q) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t) - mix(r, q, t); }
float un(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
/** The hare, sitting up. One is a hare's height, from the paws. */
float hare(vec2 p) {
  float d = ell(p, vec2(-.10, -.27), vec2(.235, .255), .25);
  d = un(d, ell(p, vec2(.06, -.43), vec2(.145, .215), .42), .12);
  d = un(d, ell(p, vec2(.185, -.665), vec2(.118, .088), .22), .07);
  d = un(d, ell(p, vec2(.275, -.638), vec2(.058, .046), .3), .04);
  vec2 e = p - vec2(.13, -.72); float s = sin(ear), k = cos(ear); vec2 f = vec2(k * e.x - s * e.y, s * e.x + k * e.y);
  d = un(d, min(cap(f, vec2(0., 0.), vec2(-.115, -.27), .03, .03) - .012 * smoothstep(0., .14, -f.y) * smoothstep(.31, .16, -f.y), 9.), .03);
  d = un(d, cap(e, vec2(.035, 0.), vec2(.005, -.285), .03, .028) - .013 * smoothstep(0., .14, -e.y) * smoothstep(.31, .16, -e.y), .03);
  d = un(d, cap(p, vec2(.10, -.34), vec2(.145, -.02), .05, .032), .05);
  d = un(d, cap(p, vec2(-.16, -.03), vec2(.05, -.022), .042, .03), .05);
  return un(d, ell(p, vec2(-.345, -.15), vec2(.062, .055), 0.), .02);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) / R.y; float A = R.x / R.y;
  float up = sun.z;                                       // -1 the middle of the night, 1 midday
  float day = smoothstep(-.12, .34, up), dusk = exp(-pow((up - .03) / .17, 2.));
  float grey = clamp(max(cloud * .75, rain * 1.1), 0., 1.);

  // the paper of the sky
  float v = clamp(p.y / .78, 0., 1.);
  vec3 sky = mix(mix(vec3(.030, .052, .140), vec3(.075, .135, .315), v * v), mix(vec3(.105, .330, .860), vec3(.420, .690, .980), v), day);
  sky = mix(sky, mix(vec3(.130, .165, .470), vec3(.905, .500, .560), pow(v, 1.7)), dusk * .82);
  sky = mix(sky, mix(vec3(.060, .080, .150), vec3(.330, .410, .540), day) * (.82 + .3 * v), grey * (.42 + .3 * rain));
  vec3 chalk = mix(vec3(.80, .85, .97), vec3(1.), day); chalk = mix(chalk, vec3(1., .91, .89), dusk * .7);

  // the light in the sky, and the cloud
  vec2 s = sun.xy, m = moon.xy;
  float far = min(px * 9., .5);
  float ds = length(p - s), dm = length(p - m);
  float glow = exp(-ds * 3.1) * .62 * smoothstep(-.2, .05, up) * (1. - grey * .75) + exp(-dm * 3.4) * .56 * (1. - day) * (1. - grey * .7) * (.25 + .75 * sin(3.14159 * moon.z));
  float drift = blow * .22;
  vec2 q = vec2((p.x - drift) * 1.35, p.y * 4.6);
  float puff = fbm(q + fbm(q * .7 + 5.) * .8), under = fbm(q + vec2(.10, -.34) + fbm(q * .7 + 5.) * .8);
  float edge = mix(.92, .27, pow(cloud, .8));
  float mass = smoothstep(edge, edge + .13, puff) * smoothstep(0., .05, cloud) * smoothstep(.80, .52, p.y);
  float lit = clamp(.56 + (puff - under) * 3.2, .12, 1.);
  float light = max(.035 + .05 * v + glow, mass * mix(.34, .93, lit) * mix(.62, 1., day) * mix(1., .72, rain));
  // the words stand in the top corner: behind them the lines thin out and the sky is a little deeper
  vec2 w = vec2(side > 0. ? p.x : A - p.x, p.y) / px;
  float words = 1. - smoothstep(.62, 1.28, length((w - vec2(84., 78.)) / vec2(136., 96.)));
  light *= mix(1., .16, words); sky *= 1. - .16 * words;
  float gap = max(px * 5.2, .0125);
  float sway = (noise(vec2(p.x * 2.6 - drift * 2., floor(p.y / gap) * .37)) - .5) * .30 + (noise(vec2(p.x * 11., floor(p.y / gap))) - .5) * .12;
  float soft = px * 1.5 / gap;
  float line = ruled(p.y / gap + sway, light, soft);
  vec3 c = mix(sky, chalk, line * .94);

  // stars, where there is no cloud
  vec2 sg = floor(p * 34.); vec2 sf = fract(p * 34.) - .5 - (vec2(h2(sg), h2(sg + 7.)) - .5) * .7;
  c += chalk * smoothstep(.055, .0, length(sf)) * step(.93, h2(sg + 3.)) * (1. - day) * (1. - dusk * .7) * (1. - mass) * (1. - grey) * smoothstep(.72, .5, p.y) * .9;

  // the sun, the moon as much of it as there is tonight
  float edgeS = px * .8;
  float cover = 1. - mass * .82 - grey * .22;
  c = mix(c, mix(vec3(1., .845, .30), vec3(1., .66, .42), dusk), smoothstep(edgeS, -edgeS, ds - .078) * clamp(cover, 0., 1.));
  float md = smoothstep(edgeS, -edgeS, dm - .070);
  vec2 mq = (p - m) / .070; float limb = sqrt(max(0., 1. - mq.y * mq.y)); float term = cos(6.28318 * moon.z) * limb;
  float shine = moon.z < .5 ? smoothstep(-.04, .04, mq.x - term) : smoothstep(-.04, .04, -mq.x - term);
  float seas = ruled(p.y / gap + sway, .16 + .28 * smoothstep(.45, .7, fbm(mq * 1.7 + 3.)), soft);
  c = mix(c, mix(sky * 1.25 + .02, mix(vec3(.985, .975, .93), sky + .14, seas * .55), shine), md * (1. - day * .75) * clamp(cover, 0., 1.));

  // far hills, with a house on them
  float ridge = .725 - .035 * sin(p.x * 2.1 + .6) - .022 * sin(p.x * 5.3 + 2.) - .004 * noise(vec2(p.x * 60., 1.));
  vec3 deep = mix(vec3(.022, .040, .105), vec3(.060, .215, .520), day); deep = mix(deep, vec3(.150, .130, .330), dusk * .6); deep = mix(deep, deep * .7 + .06 * day, grey * .5);
  float veil = fog * .8 + rain * .12;
  if (p.y > ridge) {
    float g = (p.y - ridge) / max(px * 4.4, .0105);
    float a = mix(.10, .20, day) + .12 * dusk + max(lying, snow * .0) * .62;
    c = mix(mix(deep, sky, .38), chalk, ruled(g + noise(vec2(p.x * 5., 2.)) * .8, a, px * 1.4 / max(px * 4.4, .0105)) * .85);
  }
  { // the house
    vec2 o = p - vec2(A * .235, .708); float w = .040, t = .032;
    float body = max(abs(o.x) - w, max(o.y, -o.y - t)); float roof = max(-o.y - t - .036 + abs(o.x) * .72, o.y + t); float chim = max(abs(o.x - .020) - .006, abs(o.y + .064) - .016);
    float inside = min(body, min(roof, chim)); vec3 wall = mix(deep * .55, mix(deep, chalk, .82), max(lying, .0) * step(roof, body)); c = mix(c, wall, smoothstep(px, -px, inside));
    float win = max(abs(abs(o.x) - .017) - .0062, abs(o.y + .017) - .0072); float on = smoothstep(.10, -.04, up);
    c = mix(c, mix(sky * .8 + .1 * day, vec3(1., .80, .36), on), smoothstep(px, -px, win));
  }

  // the near hill: its lines follow its back
  float x = p.x - A * .665; float back = .905 - .150 * exp(-x * x * 7.5) - .02 * sin(p.x * 1.7);
  float grass = noise(vec2(p.x * 150., 3.)) * .0065 * (1. - lying);
  // the tree stands behind the brow
  vec2 tp = (p - vec2(A * .665 + .245, .845)) / .46; float bend = wind * (.10 + .035 * sin(T * 2.3) + .02 * sin(T * 5.1 + 1.)) * tp.y * tp.y; vec2 tu = vec2(tp.x + bend * sign(-tp.y) + .5, -tp.y);
  { float bark = texture2D(tree, vec2(tu.x, 1. - tu.y)).r * step(abs(tu.x - .5), .49) * step(abs(tu.y - .5), .495); vec3 tone = mix(mix(chalk * .86, deep * .55, day), deep * .6, dusk * .6); c = mix(c, tone, bark); }
  if (p.y > back - grass) {
    float dd = p.y - back; float g = dd / (max(px * 4.6, .0112) * (1. + dd * 3.2));
    float a = mix(.13, .24, day) + .10 * dusk + glow * .25 + lying * .60 * (1. - .22 * smoothstep(.0, .2, dd));
    c = mix(deep * mix(.8, .92, day), chalk, ruled(g + noise(vec2(p.x * 4., 4.)) * .7 + noise(vec2(p.x * 30., floor(g))) * .22, a, px * 1.4 / (max(px * 4.6, .0112) * (1. + dd * 3.2))) * .9);
  }
  { // the hare: on the brow when it is dry, under the tree when it is not
    float hop = abs(sin(shelter * 9.42478)) * .030 * step(.001, shelter) * step(shelter, .999);
    float hx = A * .665 - .035 + shelter * .215; float bx = hx - A * .665; float hy = .905 - .150 * exp(-bx * bx * 7.5) - .02 * sin(hx * 1.7) + .004 - hop;
    vec2 o = (p - vec2(hx, hy)) / .150; float d = hare(o) * .150;
    c = mix(c, mix(deep * .5, chalk, .0), smoothstep(px, -px, d));
    vec2 toward = normalize(mix(m, s, day) - vec2(hx, hy)); float e2 = hare(o + toward * .055) * .150;
    c = mix(c, chalk, smoothstep(px, -px, d) * smoothstep(-px, px, e2) * .5 * (1. - grey * .6));
    c = mix(c, chalk, smoothstep(px, -px, length(p - vec2(hx, hy) - vec2(.196, -.690) * .150) - .0024));
  }
  c = mix(c, mix(sky, chalk, .34), veil * smoothstep(.36, .74, p.y) * (.55 + .45 * fbm(vec2(p.x * 2. - drift * .5, p.y * 7.))));

  // what falls
  if (rain > .01) for (int i = 0; i < 3; i++) {
    float k = float(i), z = 1. + k * .62; vec2 r = p; 
    if (snow < .5) {
      r.x += r.y * wind * .85; r.x *= 30. * z * .55; float col = floor(r.x); float y = r.y * (2.1 - k * .3) - T * (3.4 + h1(col + k * 31.) * 1.1); float cell = floor(y); float on = step(h2(vec2(col, cell + k * 9.)), .16 + rain * .55);
      float body = smoothstep(.5, .42, abs(fract(r.x) - .5) * (1. + 7. / z * .9) * .5) * smoothstep(.0, .5, fract(y)) * smoothstep(1., .97, fract(y));
      c = mix(c, chalk, on * body * smoothstep(px * 900. , px * 200., 0.) * .0 + on * smoothstep(px * 30. * z * .55 * .75, px * 30. * z * .55 * .25, abs(fract(r.x) - .5)) * smoothstep(.35, .75, fract(y)) * step(fract(y), .985) * (.62 - k * .13));
    } else {
      r.x += r.y * wind * 1.1 + sin(T * .8 + p.y * 5. + k * 2.) * .014; r.y -= T * (.10 + .035 * k); vec2 g = r * (15. + 7. * k); vec2 id = floor(g); vec2 o = fract(g) - .5 - (vec2(h2(id + k), h2(id + 5. + k)) - .5) * .62;
      float on = step(h2(id + 11. * k), .20 + rain * .5); float big = (.105 - .018 * k) * (.6 + .6 * h2(id + 2.)); c = mix(c, vec3(1.), on * smoothstep(big + px * 12., big - px * 12., length(o)) * .95);
    }
  }
  gl_FragColor = vec4(c, 1.);
}`;

/** A bare tree, grown once: a trunk that divides until it is twigs. On the hare's side they end before they reach her. */
function growTree() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.scale(2, 2);
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#fff";
  g.lineCap = "round";
  let a = 9;
  const r = () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
  const limb = (x: number, y: number, angle: number, long: number, thick: number, ended = false) => {
    if (thick < 0.7 || long < 5) return;
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      angle += (r() - 0.5) * 0.24 - Math.cos(angle) * 0.03;
      const nx = x + (Math.cos(angle) * long) / steps;
      const ny = y + (Math.sin(angle) * long) / steps;
      const spare = nx - 14 - 13 * Math.sin(ny * 0.13) - 6 * Math.sin(ny * 0.41);
      ended ||= spare < 0;
      if (!ended) {
        g.lineWidth = Math.min(thick * (1 - (i / steps) * 0.28), 0.8 + spare * 0.11);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, ny);
        g.stroke();
      }
      [x, y] = [nx, ny];
      if (i > 0 && r() < 0.5) limb(x, y, angle + (r() < 0.5 ? -1 : 1) * (0.55 + r() * 0.5), long * (0.42 + r() * 0.2), thick * 0.42, ended);
    }
    const spread = 0.26 + r() * 0.2;
    limb(x, y, angle - spread, long * (0.7 + r() * 0.12), thick * 0.68, ended);
    limb(x, y, angle + spread, long * (0.68 + r() * 0.14), thick * 0.66, ended);
  };
  limb(256, 510, -Math.PI / 2 + 0.05, 128, 15);
  return c;
}

const UNIFORMS = ["R", "T", "px", "side", "sun", "moon", "cloud", "rain", "snow", "wind", "fog", "lying", "shelter", "ear", "blow", "tree"] as const;
type Scene = { sun: [number, number, number]; moon: [number, number, number]; cloud: number; rain: number; snow: number; wind: number; fog: number; lying: number };

class Painter {
  private at = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  private gl: WebGLRenderingContext;
  constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    const program = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    for (const u of UNIFORMS) this.at[u] = gl.getUniformLocation(program, u);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, growTree());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.at.tree, 0);
  }
  paint(s: Scene, life: { t: number; shelter: number; ear: number; blow: number; side: number }, pixel: number) {
    const { gl, at } = this;
    const { canvas } = gl;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.R, canvas.width, canvas.height);
    gl.uniform1f(at.px, pixel / canvas.height);
    gl.uniform1f(at.T, life.t);
    gl.uniform1f(at.side, life.side);
    gl.uniform3f(at.sun, ...s.sun);
    gl.uniform3f(at.moon, ...s.moon);
    for (const k of ["cloud", "rain", "snow", "wind", "fog", "lying"] as const) gl.uniform1f(at[k], s[k]);
    gl.uniform1f(at.shelter, life.shelter);
    gl.uniform1f(at.ear, life.ear);
    gl.uniform1f(at.blow, life.blow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/** Everything in the picture, `i` hours along (a third of the way between two hours is a third of each). */
function sceneAt(hours: readonly WeatherHour[], i: number, rise: number, set: number, lying: number, aspect: number): Scene {
  const a = Math.floor(clamp(i, 0, hours.length - 1));
  const b = Math.min(hours.length - 1, a + 1);
  const k = clamp(i - a, 0, 1);
  const of = (f: (h: WeatherHour) => number) => lerp(f(hours[a]), f(hours[b]), k);
  const at = lerp(+new Date(hours[a].at), +new Date(hours[b].at), k);
  const long = Math.max(36e5, (((set - rise) % DAY) + DAY) % DAY);
  const since = (((at - rise) % DAY) + DAY) % DAY;
  // through the day the sun goes over; through the night the moon does
  const d = since / long;
  const n = (since - long) / (DAY - long);
  const over = (t: number): [number, number] => [aspect * (0.1 + 0.8 * t), 0.735 - Math.sin(Math.PI * clamp(t, -0.25, 1.25)) * 0.5];
  const up = since < long ? Math.sin(Math.PI * d) : -Math.sin(Math.PI * n);
  const sun = over(since < long ? d : n < 0.5 ? 1 + (n * (DAY - long)) / long : -((1 - n) * (DAY - long)) / long);
  const moon = over(since < long ? (d < 0.5 ? 1 + (d * long) / (DAY - long) : -((1 - d) * long) / (DAY - long)) : n);
  // snow that has fallen so far lies on the ground
  let fallen = lying;
  for (let j = 0; j <= i && j < hours.length; j++) fallen += hours[j].snow ? (hours[j].rain ?? 0) * 0.28 * clamp(i - j, 0, 1) : (hours[j].rain ?? 0) * -0.05 * clamp(i - j, 0, 1);
  return {
    sun: [sun[0], sun[1], up],
    moon: [moon[0], moon[1], phaseOf(at)],
    cloud: clamp(of((h) => Math.max(h.cloud ?? 0, wet(h) ? 0.72 : 0)), 0, 1),
    rain: clamp(of((h) => (wet(h) ? 0.28 + 0.72 * Math.min(1, (h.rain ?? 0) / 5) : 0)), 0, 1),
    snow: (hours[k < 0.5 ? a : b].snow ?? hours[a].snow) ? 1 : 0,
    wind: clamp(of((h) => h.wind ?? 8) / 70, 0, 1),
    fog: of((h) => (h.fog ? 1 : 0)),
    lying: clamp(fallen, 0, 1),
  };
}

/* ------------------------------------------------------------------ the part */

export function Weather({ place, hours, sunrise, sunset, unit = "C", locale, timeZone, lying = 0, onHourChange, className, ...props }: WeatherProps) {
  const [at, setAt] = useState(0);
  const [plain, setPlain] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const count = hours.length;
  const rise = +new Date(sunrise);
  const set = +new Date(sunset);

  const say = useMemo(() => {
    // "4 PM" where that is how it is said, "16:00" where it is not
    const half = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hour12;
    return new Intl.DateTimeFormat(locale, half ? { hour: "numeric", timeZone } : { hour: "2-digit", minute: "2-digit", timeZone });
  }, [locale, timeZone]);
  const clock = useCallback((h: WeatherHour) => say.format(new Date(h.at)).replace(/\s/g, " "), [say]);

  const m = useRef({ i: 0, to: 0, v: 0, t: 0, blow: 0, shelter: 0, ear: 0, side: 1, flick: 3, last: 0, raf: 0, rest: undefined as ReturnType<typeof setTimeout> | undefined, next: undefined as ReturnType<typeof setTimeout> | undefined, drawn: 0, seen: true, calm: false, painter: null as KeptGl<Painter> | null, hours, rise, set, lying });
  Object.assign(m.current, { hours, rise, set, lying });
  const wake = useRef(() => {});

  const go = useCallback(
    (to: number) => {
      const s = m.current;
      s.to = clamp(to, 0, count - 1);
      const near = Math.round(s.to);
      setAt((was) => {
        if (was !== near) queueMicrotask(() => onHourChange?.(near));
        return near;
      });
      wake.current();
    },
    [count, onHourChange],
  );

  useEffect(() => {
    const s = m.current;
    const c = canvas.current!;
    const box = view.current!;
    if (!c) return; // no hours, so no picture
    try {
      s.painter = keepGl(c, { antialias: false, alpha: false }, (gl) => new Painter(gl), () => paint());
    } catch (e) {
      if (process.env.NODE_ENV !== "production" && !/no WebGL/.test(String(e))) console.warn(e);
      setPlain(true);
      return;
    }
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    s.calm = calm.matches;
    let pixel = 1;
    const paint = () => {
      const scene = sceneAt(s.hours, s.i, s.rise, s.set, s.lying, c.width / c.height);
      s.painter?.made?.paint(scene, s, pixel);
      return scene;
    };
    const frame = (now: number) => {
      s.raf = 0;
      const dt = Math.min(0.7, (now - s.last) / 1000 || 0.016);
      const moving = Math.abs(s.to - s.i) > 0.0008 || Math.abs(s.v) > 0.002;
      s.last = now;
      s.drawn = now;
      if (s.calm) {
        s.i = s.to;
        s.v = 0;
      } else {
        // in short steps, however long it has been since the last
        const step = Math.min(dt, 0.06);
        s.v += ((s.to - s.i) * 120 - s.v * 21) * step;
        s.i += s.v * step;
      }
      const scene = sceneAt(s.hours, s.i, s.rise, s.set, s.lying, c.width / c.height);
      const hide = scene.rain > 0.12 ? 1 : 0;
      if (!s.calm) {
        s.t += dt;
        s.blow += dt * scene.wind;
        s.shelter = clamp(s.shelter + clamp(hide - s.shelter, -dt * 1.25, dt * 1.25), 0, 1);
        s.flick -= dt;
        if (s.flick < 0) s.flick = 4 + Math.random() * 6;
        const f = clamp((0.62 - s.flick) / 0.62, 0, 1);
        s.ear = s.flick < 0.62 ? Math.sin(f * Math.PI * 3) * (1 - f) * 0.42 : 0;
      } else s.shelter = hide;
      s.painter?.made?.paint(scene, s, pixel);
      if (!s.seen || document.hidden) return;
      // a hand on the day, or a hare on its way, gets every frame there is
      if (moving || Math.abs(hide - s.shelter) > 0.001) return void (s.raf = requestAnimationFrame(frame));
      if (s.calm) return;
      // otherwise as often as something has gone a pixel: thirty a second for rain, a few for a slow cloud, none for a still sky
      const tall = box.clientHeight;
      const cloud = scene.cloud > 0.08 || scene.fog > 0 ? scene.wind * 0.22 * tall : 0;
      const tree = scene.wind * 0.08 * tall;
      const often = scene.rain > 0 || s.flick < 0.62 ? 30 : Math.min(30, Math.max(cloud, tree));
      if (often < 1.5) s.rest = setTimeout(run, (s.flick - 0.6) * 1000); // still, but for an ear
      else s.next = setTimeout(() => (s.raf = requestAnimationFrame(frame)), Math.min(1000 / often, Math.max(0, s.flick - 0.6) * 1000 || 33) - 8);
    };
    const run = () => {
      if (s.raf || !s.seen || document.hidden) return;
      clearTimeout(s.next);
      if (s.rest) {
        // the time it sat still counts
        clearTimeout(s.rest);
        s.rest = undefined;
        s.flick -= Math.max(0, (performance.now() - s.last) / 1000 - 0.02);
        if (s.flick < 0.3) s.flick = 0.61;
      }
      s.last = performance.now();
      s.raf = requestAnimationFrame(frame);
    };
    wake.current = run;
    const fit = () => {
      s.side = getComputedStyle(box).direction === "rtl" ? -1 : 1;
      const k = Math.min(2, devicePixelRatio || 1);
      pixel = k;
      c.width = Math.max(2, Math.round(box.clientWidth * k));
      c.height = Math.max(2, Math.round(box.clientHeight * k));
      s.shelter = sceneAt(s.hours, s.i, s.rise, s.set, s.lying, 1.6).rain > 0.12 ? 1 : 0;
      paint();
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(box);
    const eye = new IntersectionObserver(([e]) => {
      s.seen = e.isIntersecting;
      run();
    });
    eye.observe(box);
    const hear = () => {
      s.calm = calm.matches;
      run();
    };
    calm.addEventListener("change", hear);
    document.addEventListener("visibilitychange", run);
    run();
    return () => {
      cancelAnimationFrame(s.raf);
      clearTimeout(s.rest);
      clearTimeout(s.next);
      s.raf = 0;
      s.rest = undefined;
      size.disconnect();
      eye.disconnect();
      calm.removeEventListener("change", hear);
      document.removeEventListener("visibilitychange", run);
      s.painter?.close();
      s.painter = null;
      wake.current = () => {};
    };
  }, []);
  useEffect(() => wake.current(), [hours, rise, set, lying]);

  /* ---- a hand on the day */
  const drag = useRef<{ x: number; from: number; id: number } | null>(null);
  const hold = (e: React.PointerEvent, direct: boolean) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, from: m.current.to, id: e.pointerId };
    if (direct) go(spot(e));
  };
  const strip = useRef<HTMLDivElement>(null);
  const spot = (e: React.PointerEvent) => {
    const b = strip.current!.getBoundingClientRect();
    return ((e.clientX - b.left) / b.width) * (count - 1);
  };
  const pull = (e: React.PointerEvent, direct: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (direct) return go(spot(e));
    // across the picture a drag moves the sun with the hand
    go(d.from + ((e.clientX - d.x) / view.current!.clientWidth) * (count - 1));
  };
  const free = () => {
    drag.current = null;
  };
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6, Home: -count, End: count }[e.key];
    if (!by) return;
    e.preventDefault();
    go(at + by);
  };

  if (!count) return null;
  const h = hours[Math.min(at, count - 1)];
  const kind = kindOf(h);
  const temps = hours.map((x) => x.temp);
  const [low, high] = [Math.min(...temps), Math.max(...temps)];
  const y = (t: number) => 30 - ((t - low) / Math.max(1, high - low)) * 22;
  const x = (i: number) => (count > 1 ? (i / (count - 1)) * 100 : 50);
  const path = temps.map((t, i) => {
    if (!i) return `M0 ${y(t)}`;
    const mid = (x(i - 1) + x(i)) / 2;
    return `C${mid} ${y(temps[i - 1])} ${mid} ${y(t)} ${x(i)} ${y(t)}`;
  }).join("");
  const deg = (t: number) => `${Math.round(t)}°`.replace("-", "\u2212");
  const dark = (() => {
    const since = (((+new Date(h.at) - rise) % DAY) + DAY) % DAY;
    return since > (((set - rise) % DAY) + DAY) % DAY;
  })();
  const every = count > 14 ? 3 : count > 8 ? 2 : 1;
  const Mark = kind.includes("snow") ? CloudSnow : kind.includes("rain") ? CloudRain : kind === "fog" ? CloudFog : kind === "cloudy" ? Cloud : kind === "bright" ? (dark ? CloudMoon : CloudSun) : dark ? Moon : Sun;
  const words = `${clock(h)}: ${deg(h.temp)}, ${NAMES[kind].toLowerCase()}${wet(h) ? `, ${h.rain} millimetres` : ""}, wind ${Math.round(h.wind ?? 0)} kilometres an hour`;

  return (
    <section data-slot="moon-weather" aria-label={`Weather in ${place}`} className={cn("moon-weather", className)} {...props}>
      <div ref={view} className="moon-weather-view" data-plain={plain ? (dark ? "night" : "day") : undefined} onPointerDown={(e) => hold(e, false)} onPointerMove={(e) => pull(e, false)} onPointerUp={free} onPointerCancel={free}>
        <canvas ref={canvas} aria-hidden />
        <div className="moon-weather-words">
          <p className="moon-weather-place"><b>{place}</b><span>{at === 0 ? "Now" : clock(h)}</span></p>
          <p className="moon-weather-temp"><bdi dir="ltr">{deg(h.temp)}<sup>{unit}</sup></bdi></p>
          <p className="moon-weather-kind"><Mark aria-hidden />{NAMES[kind]}</p>
        </div>
      </div>
      <div className="moon-weather-foot">
        <p className="moon-weather-next" dir="auto">{next(hours, at, clock)}</p>
        <p className="moon-weather-more"><span><Droplets aria-hidden />{h.rain ?? 0} mm</span><span><Wind aria-hidden />{Math.round(h.wind ?? 0)} km/h</span></p>
      </div>
      <div className="moon-weather-hours" dir="ltr">
        <div
          ref={strip}
          className="moon-weather-strip"
          onPointerDown={(e) => hold(e, true)}
          onPointerMove={(e) => pull(e, true)}
          onPointerUp={free}
          onPointerCancel={free}
        >
          <svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden>
            {hours.map((r, i) => (wet(r) ? <line key={i} className="moon-weather-rain" x1={x(i)} x2={x(i)} y1="44" y2={44 - 3 - Math.min(1, (r.rain ?? 0) / 5) * 20} vectorEffect="non-scaling-stroke" data-snow={r.snow || undefined} /> : null))}
            <path d={path} className="moon-weather-line" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="moon-weather-knob" role="slider" tabIndex={0} aria-label="Hour" aria-valuemin={0} aria-valuemax={count - 1} aria-valuenow={at} aria-valuetext={words} onKeyDown={keys} style={{ left: `${x(at)}%`, "--moon-weather-pc": y(h.temp) / 44 } as React.CSSProperties} />
        </div>
        <ol className="moon-weather-ticks" aria-hidden>
          {hours.map((r, i) => (i % every === 0 && i < count - (every > 1 ? 1 : 0) ? <li key={i} style={{ left: `${x(i)}%` }}><b>{deg(r.temp)}</b>{i === 0 ? "Now" : clock(r)}</li> : null))}
        </ol>
      </div>
    </section>
  );
}
