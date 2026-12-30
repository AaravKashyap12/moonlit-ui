"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { GL_HEAD, dropGl, printGl, type GlTexture } from "./shared-gl";
import "./moonlit.css";
import "./sampler.css";

/*
 * Sampler: a picture in cross-stitch, sewn by everyone who helped. One stitch is one person.
 *
 * The pattern is written in letters, a letter to a stitch. What is still to be sewn is printed faintly on
 * the cloth, so the picture is also how far there is to go. When somebody joins, the needle makes their
 * stitch. Point at any stitch to see whose it is, or look for a name and find where it was sewn.
 *
 * The cloth and the thread are one shader, drawn when something changes and not otherwise, in the WebGL
 * context the small pictures share (shared-gl.ts). Without WebGL the stitches are drawn as plain crosses.
 */

export type SamplerPerson = {
  name: string;
  /** Said after the name: where they are, what they gave. */
  note?: string;
};
export type SamplerProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** The picture, a string to a row and a letter to a stitch. A space or a full stop is bare cloth. */
  pattern: readonly string[];
  /** The thread for each letter. */
  inks: Readonly<Record<string, string>>;
  /** Everyone so far, in the order they came. */
  people: readonly SamplerPerson[];
  /** How many so far, if you don't have a name for each. */
  count?: number;
  /** What the picture is, for people who can't see it. */
  label: string;
  /** What is counted: one, and more than one. */
  unit?: readonly [one: string, many: string];
  /** The field for finding a name. */
  find?: boolean;
  locale?: string;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const PAD = 2; // stitches of bare cloth round the picture
const INTRO = 16; // the last few are sewn as it is first seen
const plainly = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const SHADER = `${GL_HEAD}
uniform sampler2D dyes, turns; uniform vec2 grid, size; uniform float pad, done, dim; uniform vec3 cloth;
const vec2 LIGHT = vec2(-.50, -.86);
/** One leg of a stitch, sewn as far as k: how much it covers here, and its colour. */
float leg(vec2 p, vec2 d, float k, float fine, float aa, vec3 dye, out vec3 c) {
  vec2 n = vec2(-d.y, d.x);
  float along = dot(p, d), across = dot(p, n);
  float w = .185 * (1. - .34 * smoothstep(.40, .71, abs(along)));
  float s = across / w; float t = s > 0. ? s * 2. - 1. : s * 2. + 1.;              // two strands lie side by side
  float up = sqrt(max(0., 1. - t * t)), tilt = dot(n * mix(s, t, fine) , LIGHT) - along * dot(d, LIGHT) * .5;
  float twist = sin(along * 40. + t * 1.9) * fine;
  float shade = .84 + .20 * mix(.6, up, fine) + .20 * tilt + .055 * twist;
  c = dye * shade + pow(clamp(up * .75 + tilt * .5, 0., 1.), 6.) * .17;
  return smoothstep(w + aa, w - aa, abs(across)) * smoothstep(k + .03, k - .03, along);
}
void main() {
  vec2 q = at * (grid + pad * 2.) - pad; vec2 id = floor(q), f = fract(q), p = f - .5;
  float cell = size.x / (grid.x + pad * 2.), aa = .75 / cell, fine = smoothstep(9., 17., cell);
  // the cloth: blocks of threads, over and under, with a hole at each corner
  vec2 t = q * 4.; float over = mod(floor(t.x) + floor(t.y), 2.);
  float yarn = over > .5 ? sin(3.1416 * fract(t.y)) : sin(3.1416 * fract(t.x));
  vec3 c = cloth * (1. - .058 * (1. - yarn) * fine - .012 * over * fine);
  vec2 near = f - floor(f + .5); c *= 1. - .26 * smoothstep(.15, .06, length(near));
  bool inside = id.x >= 0. && id.y >= 0. && id.x < grid.x && id.y < grid.y;
  if (inside) {
    vec4 dye = texelFetch(dyes, ivec2(id), 0), turn = texelFetch(turns, ivec2(id), 0);
    if (dye.a > .5) {
      float mine = floor(turn.r * 255. + .5) * 256. + floor(turn.g * 255. + .5);
      float k = clamp(done - mine, 0., 1.);
      vec2 up = vec2(.7071, -.7071), dn = vec2(.7071, .7071);
      float a = mix(-.78, .78, clamp(k * 2., 0., 1.)), b = mix(-.78, .78, clamp(k * 2. - 1., 0., 1.));
      // printed on the cloth until it is sewn
      vec3 bare = mix(c, mix(cloth, dye.rgb, .36), .72 * smoothstep(.47, .40, max(abs(p.x), abs(p.y))));
      c = mix(bare, c, smoothstep(.0, 1., k));
      vec3 x, y; vec2 s = p - vec2(.05, .085);
      float shadow = max(leg(s, up, a, fine, aa * 2., dye.rgb, x), leg(s, dn, b, fine, aa * 2., dye.rgb, x));
      c *= 1. - .40 * shadow;
      float one = leg(p, up, a, fine, aa, dye.rgb, x), two = leg(p, dn, b, fine, aa, dye.rgb, y);
      float under = leg(p - vec2(.03, .06), dn, b, fine, aa * 3., dye.rgb, y); leg(p, dn, b, fine, aa, dye.rgb, y);
      c = mix(c, x * (1. - .30 * under), one); c = mix(c, y, two);
      c = mix(c, mix(cloth, dye.rgb, .20), dim * (1. - turn.b) * .86);
    }
  }
  ink = vec4(c, 1.);
}`;

function rgb(color: string): [number, number, number] {
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = color;
  g.fillRect(0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return [r, gr, b];
}

export function Sampler({ pattern, inks, people, count, label, unit = ["person", "people"], find = true, locale, className, ...props }: SamplerProps) {
  const cols = Math.max(1, ...pattern.map((r) => r.length));
  const rows = Math.max(1, pattern.length);
  const key = pattern.join("\n");
  /** Every stitch in the order it is sewn: along each row, from the top. */
  const { stitches, where } = useMemo(() => {
    const list: { x: number; y: number; ink: string }[] = [];
    const at = new Map<number, number>();
    key.split("\n").forEach((row, y) => [...row].forEach((ink, x) => {
      if (ink === " " || ink === ".") return;
      at.set(y * cols + x, list.length);
      list.push({ x, y, ink });
    }));
    return { stitches: list, where: at };
  }, [key, cols]);
  const goal = stitches.length;
  const made = Math.min(goal, Math.max(count ?? 0, people.length));

  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const needle = useRef<HTMLDivElement>(null);
  const [plain, setPlain] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const id = useId();
  const say = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const asked = plainly(query.trim());
  const found = useMemo(() => {
    if (!asked) return [];
    const starts: number[] = [];
    const holds: number[] = [];
    people.slice(0, goal).forEach((p, i) => {
      const n = plainly(p.name);
      if (n.startsWith(asked)) starts.push(i);
      else if (n.includes(asked) || (p.note && plainly(p.note).startsWith(asked))) holds.push(i);
    });
    return [...starts, ...holds];
  }, [asked, people, goal]);
  const seeking = asked !== "" && found.length > 0;

  const m = useRef({ done: -1, want: 0, dim: 0, dimTo: 0, raf: 0, last: 0, calm: false, dyes: null as GlTexture | null, turns: null as GlTexture | null, inks: {} as Record<string, [number, number, number]>, stitches, cols, rows });
  Object.assign(m.current, { stitches, cols, rows });

  const paint = useCallback(() => {
    const s = m.current;
    const v = view.current;
    const c = canvas.current;
    if (!v || !c || !s.dyes || !s.turns) return;
    const d = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(v.clientWidth * d);
    const h = Math.round(v.clientHeight * d);
    if (w < 8) return;
    const cloth = rgb(getComputedStyle(v).backgroundColor).map((x) => x / 255);
    const ok = printGl({ out: c, width: w, height: h, shader: SHADER, pictures: { dyes: s.dyes, turns: s.turns }, values: { grid: [s.cols, s.rows], size: [w, h], pad: PAD, done: s.done, dim: s.dim, cloth } });
    if (!ok) {
      setPlain(true);
      // plain crosses
      c.width = w;
      c.height = h;
      const g = c.getContext("2d")!;
      const u = w / (s.cols + PAD * 2);
      g.lineWidth = u * 0.3;
      s.stitches.forEach((t, i) => {
        const [x, y] = [(t.x + PAD) * u, (t.y + PAD) * u];
        const [r, gr, b] = s.inks[t.ink] ?? [120, 120, 120];
        g.strokeStyle = g.fillStyle = `rgb(${r} ${gr} ${b} / ${i < s.done ? 1 : 0.2})`;
        if (i >= s.done) return g.fillRect(x + u * 0.1, y + u * 0.1, u * 0.8, u * 0.8);
        g.beginPath();
        g.moveTo(x + u * 0.12, y + u * 0.88);
        g.lineTo(x + u * 0.88, y + u * 0.12);
        g.moveTo(x + u * 0.12, y + u * 0.12);
        g.lineTo(x + u * 0.88, y + u * 0.88);
        g.stroke();
      });
    }
    // the needle waits where the next stitch begins, and leans the other way at the right-hand side
    const n = needle.current;
    if (!n) return;
    const next = s.stitches[Math.min(s.stitches.length - 1, Math.floor(s.done))];
    n.hidden = !next || s.done >= s.stitches.length;
    if (n.hidden) return;
    const f = s.done % 1;
    const [x, y] = f < 0.5 ? [f * 2, 1 - f * 2] : [f * 2 - 1, f * 2 - 1];
    const u = v.clientWidth / (s.cols + PAD * 2);
    const [r, gr, b] = s.inks[next.ink] ?? [120, 120, 120];
    n.style.setProperty("--moon-sampler-thread", `rgb(${r} ${gr} ${b})`);
    n.style.transform = `translate(${((next.x + PAD + x) * u).toFixed(2)}px, ${((next.y + PAD + y) * u).toFixed(2)}px) rotate(${(f ? Math.sin(f * Math.PI * 4) * 7 : 0).toFixed(2)}deg)${(s.cols - next.x + PAD) * u < 62 ? " scaleX(-1)" : ""}`;
  }, []);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      const left = s.want - s.done;
      // four stitches a second, or as fast as it takes to be done in two and a half
      if (left > 0 && !s.calm) s.done = Math.min(s.want, s.done + dt * Math.max(4, Math.min(left, INTRO * 4) * 1.5));
      else s.done = s.want;
      s.dim += (s.dimTo - s.dim) * (s.calm ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(s.dimTo - s.dim) < 0.004) s.dim = s.dimTo;
      paint();
      s.raf = s.done !== s.want || s.dim !== s.dimTo ? requestAnimationFrame(frame) : 0;
    };
    s.raf = requestAnimationFrame(frame);
  }, [paint]);

  /* the thread and the order it is sewn in */
  const wools = JSON.stringify(inks);
  const hits = seeking ? found.join() : "";
  useIsoLayout(() => {
    const s = m.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    s.inks = Object.fromEntries(Object.entries(JSON.parse(wools) as Record<string, string>).map(([k, v]) => [k, rgb(v)]));
    const dye = new Uint8Array(cols * rows * 4);
    stitches.forEach((t) => dye.set([...(s.inks[t.ink] ?? [120, 120, 120]), 255], (t.y * cols + t.x) * 4));
    s.dyes = { source: { width: cols, height: rows, data: dye }, smooth: false };
    run();
    return () => {
      if (s.dyes) dropGl(s.dyes);
      s.dyes = null;
    };
  }, [stitches, cols, rows, wools, run]);
  useIsoLayout(() => {
    const s = m.current;
    const turn = new Uint8Array(cols * rows * 4);
    stitches.forEach((t, i) => turn.set([i >> 8, i & 255, 0, 255], (t.y * cols + t.x) * 4));
    if (hits) for (const i of hits.split(",")) turn[(stitches[+i].y * cols + stitches[+i].x) * 4 + 2] = 255;
    const was = s.turns;
    s.turns = { source: { width: cols, height: rows, data: turn }, smooth: false };
    if (was) dropGl(was);
    s.dimTo = hits ? 1 : 0;
    run();
  }, [stitches, cols, rows, hits, run]);

  /* sewn as it is seen */
  const seen = useRef(false);
  useIsoLayout(() => {
    const s = m.current;
    s.want = seen.current ? made : Math.max(0, made - INTRO);
    if (s.done < 0 || s.done > s.want) s.done = s.want;
    if (seen.current) return run();
    paint();
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.current = true;
      s.want = made;
      run();
      eye.disconnect();
    }, { threshold: 0.4 });
    eye.observe(view.current!);
    return () => eye.disconnect();
  }, [made, run, paint]);
  useIsoLayout(() => {
    const s = m.current;
    const size = new ResizeObserver(() => !s.raf && paint());
    size.observe(view.current!);
    // the cloth is another colour in the dark
    const look = new MutationObserver(() => !s.raf && paint());
    look.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => {
      size.disconnect();
      look.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [paint]);

  /** Which stitch is under a pointer, if it has been sewn. */
  const under = (e: React.PointerEvent) => {
    const b = view.current!.getBoundingClientRect();
    const x = Math.floor(((e.clientX - b.left) / b.width) * (cols + PAD * 2) - PAD);
    const y = Math.floor(((e.clientY - b.top) / b.height) * (rows + PAD * 2) - PAD);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return null;
    const i = where.get(y * cols + x);
    return i !== undefined && i < made ? i : null;
  };
  /** Up or down a row: the nearest stitch there. */
  const over = (from: number, dy: number) => {
    const { x, y } = stitches[from];
    for (let r = y + dy; r >= 0 && r < rows; r += dy) {
      let best = -1;
      stitches.forEach((t, i) => {
        if (t.y === r && i < made && (best < 0 || Math.abs(t.x - x) < Math.abs(stitches[best].x - x))) best = i;
      });
      if (best >= 0) return best;
    }
    return from;
  };
  const shown = at !== null && at < made ? at : seeking && found[0] < made ? found[0] : null;
  const who = shown === null ? null : people[shown];
  const told = who ? `${who.name}${who.note ? `, ${who.note}` : ""}` : shown === null ? "" : `Stitch ${say.format(shown + 1)}`;
  const spot = shown === null ? null : stitches[shown];
  const pc = (n: number, of: number) => `${((n / (of + PAD * 2)) * 100).toFixed(3)}%`;
  const step = (by: number) => {
    const k = shown === null ? -1 : found.indexOf(shown);
    setAt(found[(k + by + found.length) % found.length]);
  };

  return (
    <figure data-slot="moon-sampler" className={cn("moon-sampler", className)} {...props}>
      <div
        ref={view}
        className="moon-sampler-cloth"
        style={{ aspectRatio: `${cols + PAD * 2} / ${rows + PAD * 2}` }}
        role="slider"
        tabIndex={made ? 0 : -1}
        aria-label={label}
        aria-valuemin={made ? 1 : 0}
        aria-valuemax={made}
        aria-valuenow={shown === null ? made : shown + 1}
        aria-valuetext={shown === null ? `${say.format(made)} of ${say.format(goal)} stitches sewn` : `Stitch ${say.format(shown + 1)}${who ? `: ${told}` : ""}`}
        onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && setAt(under(e))}
        onPointerDown={(e) => setAt(under(e))}
        onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
        onKeyDown={(e) => {
          const from = shown ?? made - 1;
          const to = { ArrowRight: from + 1, ArrowLeft: from - 1, ArrowUp: over(from, -1), ArrowDown: over(from, 1), Home: 0, End: made - 1 }[e.key];
          if (e.key === "Escape") return setAt(null);
          if (to === undefined) return;
          e.preventDefault();
          setAt(clamp(to, 0, made - 1));
        }}
        onBlur={() => setAt(null)}
      >
        <canvas ref={canvas} aria-hidden data-plain={plain || undefined} />
        <div ref={needle} className="moon-sampler-needle" aria-hidden hidden>
          <svg viewBox="-4 -58 70 66" width="70" height="66">
            <path d="M0 0 C 20 14 26 -14 47.5 -40.4" className="moon-sampler-tail" />
            <path d="M0 0 L46.2 -44.2 Q50.6 -47.6 51.8 -46.2 Q52.9 -44.9 49.2 -41 Z" className="moon-sampler-steel" />
            <path d="M46.4 -41.6 L49.4 -44.4" className="moon-sampler-eye" />
          </svg>
        </div>
        {spot && (
          <span
            className="moon-sampler-mark"
            aria-hidden
            data-side={spot.x < cols * 0.22 ? "start" : spot.x > cols * 0.78 ? "end" : undefined}
            data-low={spot.y < 5 || undefined}
            style={{ left: pc(spot.x + PAD, cols), top: pc(spot.y + PAD, rows), width: pc(1, cols), height: pc(1, rows) }}
          >
            <span dir="auto">{told}</span>
          </span>
        )}
      </div>
      <figcaption className="moon-sampler-foot">
        {find && (
          <div className="moon-sampler-find">
            <Search aria-hidden />
            <input
              id={id}
              type="search"
              value={query}
              data-asked={asked || undefined}
              placeholder="Find a name"
              aria-label="Find a name"
              autoComplete="off"
              onChange={(e) => { setQuery(e.target.value); setAt(null); }}
              onKeyDown={(e) => {
                if (!found.length || !["Enter", "ArrowDown", "ArrowUp"].includes(e.key)) return;
                e.preventDefault();
                step(e.key === "ArrowUp" || e.shiftKey ? -1 : 1);
              }}
            />
            <span role="status" className="moon-sampler-hits">{asked && (found.length ? `${say.format(Math.max(1, found.indexOf(shown ?? -1) + 1))} of ${say.format(found.length)}` : "Nobody yet")}</span>
          </div>
        )}
        <p className="moon-sampler-count">
          <b>{say.format(made)}</b> {!goal ? unit[1] : made >= goal ? `${goal === 1 ? unit[0] : unit[1]}. It is finished.` : <>of {say.format(goal)} {unit[1]}</>}
        </p>
      </figcaption>
    </figure>
  );
}
