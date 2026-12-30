"use client";

import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./picture.css";

/*
 * Picture: a photograph that arrives as dots.
 *
 * Until it has loaded there are twenty-four dots across, in the picture's own colours: enough to know it
 * by. When it comes, each dot divides into four, and those into four again, until they are too small to
 * be seen as dots and it is the photograph. Nothing is blurred on the way.
 *
 * The first dots travel with the page as a short piece of text, `tiny`, about 330 letters, made once by
 * `encodeTiny`. Without it the dots are grey until the picture is here.
 *
 * A picture that is already there is simply there: it does not perform for people who come back. One
 * WebGL context, let go of when nobody needs it, draws every picture on the page. Without WebGL, or with
 * reduced motion, or for a picture from another site that can't be read, it fades in over its colours.
 */

export type PictureProps = Omit<React.ComponentProps<"img">, "src" | "alt" | "width" | "height" | "ref"> & {
  /** The picture. Leave it out while there isn't one yet, and the dots wait. */
  src?: string;
  /** What it shows, for people who can't see it. "" if it says nothing. */
  alt: string;
  /** Its own size, or any two numbers in the same proportion. The space is kept from the start. */
  width: number;
  height: number;
  /** The first dots, from `encodeTiny`. */
  tiny?: string;
  /** Milliseconds from the first dots to the photograph. */
  duration?: number;
  /** The words shown if it can't be loaded. */
  failed?: string;
};

const ACROSS = 24;
const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* ------------------------------------------------------------------ the first dots, as text */

/** Dots down, for a picture this shape. */
const downFor = (width: number, height: number) => Math.min(40, Math.max(4, Math.round((ACROSS * height) / width)));

/**
 * Makes `tiny` from a picture already shrunk to 24 across: `pixels` is red, green, blue, alpha, row by row.
 * It needs nothing from a browser, so it can run in a build with any tool that shrinks pictures.
 */
export function encodeTiny(pixels: ArrayLike<number>, across: number, down: number): string {
  const dots: number[][] = [];
  for (let i = 0; i < across * down; i++) dots.push([pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]]);
  // sixteen colours: split the widest group until there are enough
  let groups = [dots.map((_, i) => i)];
  while (groups.length < 16) {
    let best = -1;
    let axis = 0;
    let wide = 0;
    groups.forEach((g, k) => {
      for (let c = 0; c < 3; c++) {
        const v = g.map((i) => dots[i][c]);
        const w = (Math.max(...v) - Math.min(...v)) * Math.sqrt(g.length);
        if (g.length > 1 && w > wide) [best, axis, wide] = [k, c, w];
      }
    });
    if (best < 0) break;
    const g = groups[best].sort((a, b) => dots[a][axis] - dots[b][axis]);
    const half = g.length >> 1;
    groups = [...groups.slice(0, best), g.slice(0, half), g.slice(half), ...groups.slice(best + 1)];
  }
  const ink = groups.map((g) => [0, 1, 2].map((c) => Math.round(g.reduce((s, i) => s + dots[i][c], 0) / g.length)));
  while (ink.length < 16) ink.push([0, 0, 0]);
  const out = [across, down, ...ink.flat()];
  const near = (d: number[]) => ink.reduce((b, k, i) => (k.reduce((s, v, c) => s + (v - d[c]) ** 2, 0) < ink[b].reduce((s, v, c) => s + (v - d[c]) ** 2, 0) ? i : b), 0);
  for (let i = 0; i < dots.length; i += 2) out.push((near(dots[i]) << 4) | (i + 1 < dots.length ? near(dots[i + 1]) : 0));
  return btoa(String.fromCharCode(...out));
}

/** Makes `tiny` in a browser, from a file someone has chosen or the address of a picture. */
export async function tinyFrom(source: Blob | string): Promise<{ tiny: string; width: number; height: number }> {
  const blob = typeof source === "string" ? await (await fetch(source)).blob() : source;
  const full = await createImageBitmap(blob);
  const { width, height } = full;
  const down = downFor(width, height);
  const c = document.createElement("canvas");
  // halved a few times first, so every dot is the average of what it stands for
  let [w, h] = [width, height];
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(full, 0, 0);
  while (w > ACROSS * 2 && h > down * 2) {
    const [a, b] = [Math.ceil(w / 2), Math.ceil(h / 2)];
    g.drawImage(c, 0, 0, w, h, 0, 0, a, b);
    [w, h] = [a, b];
  }
  g.drawImage(c, 0, 0, w, h, 0, 0, ACROSS, down);
  return { tiny: encodeTiny(g.getImageData(0, 0, ACROSS, down).data, ACROSS, down), width, height };
}

type Dots = { across: number; down: number; data: Uint8Array };
function decodeTiny(tiny: string | undefined): Dots | null {
  if (!tiny) return null;
  try {
    const b = Uint8Array.from(atob(tiny), (c) => c.charCodeAt(0));
    const [across, down] = b;
    const data = new Uint8Array(across * down * 4);
    for (let i = 0; i < across * down; i++) {
      const v = b[50 + (i >> 1)];
      const k = 2 + (i % 2 ? v & 15 : v >> 4) * 3;
      data.set([b[k], b[k + 1], b[k + 2], 255], i * 4);
    }
    return { across, down, data };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ the press */

const VERTEX = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 ink;
uniform vec2 size;      // of the picture, in pixels
uniform vec2 grid;      // dots across and down, to begin with
uniform float t;        // 0 dots, 1 photograph
uniform float levels;   // how many times they divide
uniform float now;      // seconds, while it waits; under 0 when it is still
uniform bool full;
uniform vec3 paper;
uniform sampler2D first; uniform sampler2D photo;

float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 at(vec2 c, float level) {
  vec3 a = texture(first, c).rgb;
  if (!full) return a;
  float lod = log2(float(textureSize(photo, 0).x) / (grid.x * exp2(level)));
  vec3 b = textureLod(photo, c, max(0., lod)).rgb;
  return mix(a, b, clamp(level, 0., 1.));
}
/** A dot is as big as its colour is far from the paper's, as ink on a page is. */
float reach(vec3 c) { return mix(.34, .495, smoothstep(.02, .5, distance(c, paper))); }

void main() {
  vec2 home = floor(uv * grid);
  // it begins in the middle and spreads, a little raggedly
  float wait = length((home + .5) / grid - .5) * .42 + chance(home) * .05;
  float go = clamp((t - wait) / (1. - .35), 0., 1.) * (levels + 1.);
  float level = min(floor(go), levels);
  float k = go - level;
  vec2 g = grid * exp2(level);
  vec2 cell = uv * g;
  vec2 id = floor(cell);
  vec2 px = g / size;                       // one pixel, in dots
  vec3 mine = at((id + .5) / g, level);
  float r = reach(mine);
  if (now >= 0.) r *= .9 + .1 * sin(now * 3.2 - home.x * .38 - home.y * .22);

  if (level >= levels) {                    // the last ones run together
    float d = length(cell - id - .5);
    float on = clamp((mix(r, .76, smoothstep(0., .7, k)) - d) / px.x + .5, 0., 1.);
    vec3 c = full ? mix(mine, texture(photo, uv).rgb, smoothstep(.1, .9, k)) : mine;
    ink = vec4(c * on, on);
    return;
  }
  float part = smoothstep(.12, .96, k);
  float best = -9.; vec3 c = mine;
  for (int i = 0; i < 4; i++) {
    vec2 side = vec2(i & 1, i >> 1) - .5;   // to the four corners
    vec2 middle = id + .5 + side * .5 * part;
    vec3 child = mix(mine, at((id + .5 + side * .5) / g, level + 1.), smoothstep(.2, .9, part));
    float d = mix(r, reach(child) * .5, part) - length(cell - middle);
    if (d > best) { best = d; c = child; }
  }
  float on = clamp(best / px.x + .5, 0., 1.);
  ink = vec4(c * on, on);
}`;

type Job = { out: HTMLCanvasElement; w: number; h: number; across: number; down: number; first: WebGLTexture; photo: WebGLTexture | null; t: number; now: number; paper: [number, number, number] };

/** One WebGL context for every picture on the page. Prints a frame and hands it to the picture's own canvas. */
class Press {
  readonly canvas = document.createElement("canvas");
  readonly gl: WebGL2RenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  constructor() {
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error("no WebGL 2");
    this.gl = gl;
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("the picture's shader did not compile");
    gl.useProgram(program);
    for (const n of ["size", "grid", "t", "levels", "now", "full", "paper", "first", "photo"]) this.at[n] = gl.getUniformLocation(program, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(this.at.first, 0);
    gl.uniform1i(this.at.photo, 1);
  }
  texture(from: Dots | HTMLImageElement) {
    const { gl } = this;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    const dots = !(from instanceof HTMLImageElement);
    if (dots) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, from.across, from.down, 0, gl.RGBA, gl.UNSIGNED_BYTE, from.data);
    else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, dots ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, dots ? gl.NEAREST : gl.LINEAR);
    return t;
  }
  print(j: Job) {
    const { gl, canvas, at } = this;
    if (gl.isContextLost()) return;
    if (canvas.width < j.w || canvas.height < j.h) {
      canvas.width = Math.max(canvas.width, j.w);
      canvas.height = Math.max(canvas.height, j.h);
    }
    gl.viewport(0, 0, j.w, j.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, j.first);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, j.photo ?? j.first);
    gl.uniform2f(at.size, j.w, j.h);
    gl.uniform2f(at.grid, j.across, j.down);
    gl.uniform1f(at.t, j.t);
    gl.uniform1f(at.levels, Math.max(1, Math.min(6, Math.round(Math.log2(j.w / j.across / 3.4)))));
    gl.uniform1f(at.now, j.now);
    gl.uniform1i(at.full, j.photo ? 1 : 0);
    gl.uniform3f(at.paper, ...j.paper);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const g = j.out.getContext("2d")!;
    if (j.out.width !== j.w || j.out.height !== j.h) {
      j.out.width = j.w;
      j.out.height = j.h;
    } else g.clearRect(0, 0, j.w, j.h);
    g.drawImage(canvas, 0, canvas.height - j.h, j.w, j.h, 0, 0, j.w, j.h);
  }
}
let press: Press | null = null;
let users = 0;
let leave: ReturnType<typeof setTimeout> | undefined;
function borrow() {
  clearTimeout(leave);
  if (press?.gl.isContextLost()) press = null;
  press ??= new Press();
  users++;
  return press;
}
function giveBack() {
  users--;
  if (users > 0) return;
  leave = setTimeout(() => {
    press?.gl.getExtension("WEBGL_lose_context")?.loseContext();
    press = null;
  }, 3000);
}

/** The colour behind it, for the dots to stand out from. */
function paperOf(el: HTMLElement): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = getComputedStyle(el).backgroundColor;
  g.fillRect(0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return [r / 255, gr / 255, b / 255];
}

export function Picture({ src, alt, width, height, tiny, duration = 1400, failed = "The picture didn't load", className, style, onLoad, onError, loading = "lazy", ...props }: PictureProps) {
  const box = useRef<HTMLSpanElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [look, setLook] = useState<"waiting" | "fading" | "here" | "failed">("waiting");
  const [again, setAgain] = useState(0);
  /** When the dots now showing first showed. */
  const born = useRef<number | null>(null);
  const arrive = useRef<() => void>(() => {});

  // another picture in the same place starts again
  const [shown, setShown] = useState(src);
  if (shown !== src) {
    setShown(src);
    setLook("waiting");
  }

  const waiting = look === "waiting";
  useIsoLayout(() => {
    if (!waiting) {
      born.current = null;
      return;
    }
    const i = img.current;
    const already = !!i?.complete && i.naturalWidth > 0;
    // here before we were: from the cache, or while the script was loading
    if (already && born.current === null) return setLook("here");
    born.current ??= performance.now();
    const out = canvas.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dots = decodeTiny(tiny);
    const across = dots?.across ?? ACROSS;
    const down = dots?.down ?? downFor(width, height);
    const paper = paperOf(box.current!);
    const plain = () => {
      const grey = new Uint8Array(across * down * 4);
      // a touch away from the paper, whichever way there is room
      const step = paper[0] + paper[1] + paper[2] > 1.5 ? -22 : 24;
      for (let i = 0; i < across * down; i++) grey.set([...paper.map((v) => v * 255 + step), 255], i * 4);
      return { across, down, data: grey };
    };
    let p: Press;
    try {
      p = borrow();
    } catch {
      arrive.current = () => setLook("fading");
      return;
    }
    const first = p.texture(dots ?? plain());
    let photo: WebGLTexture | null = null;
    let raf = 0;
    let begun = 0;
    let seen = false;
    const draw = (t: number, now: number) => {
      const r = box.current!.getBoundingClientRect();
      const k = Math.min(2, devicePixelRatio || 1, 1600 / Math.max(1, box.current!.offsetWidth));
      const w = Math.round(box.current!.offsetWidth * k);
      const h = Math.round(box.current!.offsetHeight * k);
      if (w > 1 && h > 1 && r) p.print({ out, w, h, across, down, first, photo, t, now, paper });
    };
    const frame = (time: number) => {
      raf = 0;
      if (begun) {
        const t = Math.min(1, (time - begun) / duration);
        draw(t, -1);
        if (t >= 1) return setLook("here");
      } else if (seen && src && !calm) draw(0, time / 1000);
      else return;
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      raf ||= requestAnimationFrame(frame);
    };
    draw(0, -1);
    let ready = already;
    const eye = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (ready) arrive.current();
      ready = false;
      run();
    });
    eye.observe(box.current!);
    const size = new ResizeObserver(() => !begun && draw(0, -1));
    size.observe(box.current!);
    arrive.current = () => {
      // so quick that dots would only be a flicker, out of sight, or not wanted
      if (performance.now() - (born.current ?? 0) < 90 || !seen) return setLook("here");
      if (begun) return;
      if (calm) return setLook("fading");
      try {
        photo = p.texture(img.current!);
      } catch {
        return setLook("fading"); // from another site, and it doesn't let itself be read
      }
      begun = performance.now();
      run();
    };
    return () => {
      cancelAnimationFrame(raf);
      eye.disconnect();
      size.disconnect();
      p.gl.deleteTexture(first);
      p.gl.deleteTexture(photo);
      giveBack();
      arrive.current = () => {};
    };
    // it is set up once for each picture, and torn down when that picture is here
  }, [src, tiny, again, waiting, width, height, duration]); // eslint-disable-line react-hooks/exhaustive-deps

  const retry = useCallback(() => {
    setLook("waiting");
    setAgain((n) => n + 1);
  }, []);

  return (
    <span ref={box} data-slot="moon-picture" data-look={look} className={cn("moon-picture", className)} style={{ aspectRatio: `${width} / ${height}`, ...style }}>
      {src && (
        <img
          key={again}
          ref={img}
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading={loading}
          decoding="async"
          onLoad={(e) => {
            onLoad?.(e);
            void (e.currentTarget.decode?.() ?? Promise.resolve()).catch(() => {}).then(() => arrive.current());
          }}
          onError={(e) => {
            onError?.(e);
            setLook("failed");
          }}
          // faded in without the dots: it is here, and what stood in for it can go
          onAnimationEnd={() => setLook((l) => (l === "fading" ? "here" : l))}
          {...props}
        />
      )}
      {look !== "here" && <canvas ref={canvas} aria-hidden />}
      {!src && <span role="img" aria-label={alt ? `${alt} (loading)` : "Loading"} className="moon-picture-said" />}
      {look === "failed" && (
        <span className="moon-picture-failed">
          <span role="status">{failed}</span>
          <button type="button" onClick={retry}><RotateCw aria-hidden />Try again</button>
        </span>
      )}
    </span>
  );
}
