"use client";

import { Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HandClock } from "./hand-clock";
import { keepGl, type KeptGl } from "./kept-gl";
import "./moonlit.css";
import "./loupe.css";

/*
 * Loupe: a printer's magnifying glass, lying on a picture, with a ruler in it.
 *
 * It is a thing on the page, not something stuck to the pointer. Slide it about and it glides to a stop;
 * leave it and it stays, so two people can look at the same detail. Press somewhere else and it goes
 * there. Under a finger it stands clear above, so the finger is never in the way.
 *
 * Say how wide the real thing is and there is a ruler in the glass, its marks as far apart as they should
 * be at this magnification. That is what the tool is for: how big is it, really?
 *
 * The glass is a small WebGL canvas. It bends the picture toward its rim, with a little colour at the very
 * edge, and is drawn only when the loupe or the magnification moves. A larger version of the picture can
 * be given, and is fetched once the page is quiet. Without WebGL the glass is flat, and works the same.
 */

export type LoupeProps = Omit<React.ComponentProps<"figure">, "children" | "onChange"> & {
  src: string;
  /** What the picture shows, for people who can't see it. */
  alt: string;
  /** The picture's own size, or any two numbers in proportion. */
  width: number;
  height: number;
  /** A larger version, for the glass. */
  detail?: string;
  /** How wide the thing in the picture really is, in millimetres. Puts the ruler in the glass. */
  realWidth?: number;
  unit?: "mm" | "in";
  /** How many times larger. */
  defaultZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  /** How wide the glass is, in pixels. Smaller by itself where there is little room. */
  size?: number;
  /** Where it is lying to begin with: 0 to 1, across and down. */
  defaultAt?: { x: number; y: number };
  onLook?: (at: { x: number; y: number; zoom: number }) => void;
  /** Words under the picture. */
  caption?: React.ReactNode;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const RIM = 9;

const VERTEX = `attribute vec2 p; varying vec2 q; void main() { q = vec2(p.x, -p.y); gl_Position = vec4(p, 0., 1.); }`;
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 q; uniform vec2 at, span; uniform sampler2D photo; uniform vec3 paper; uniform float px;
vec3 look(vec2 v) { vec2 uv = at + v * span; vec2 e = step(vec2(0.), uv) * step(uv, vec2(1.)); return mix(paper, texture2D(photo, uv).rgb, e.x * e.y); }
void main() {
  float r = length(q); float r2 = r * r;
  // flat in the middle, and bending hard over the last fifth, as a thick lens does
  float bend = 1. + .055 * r2 + .62 * pow(r, 14.);
  float edge = pow(r, 9.);
  vec3 c = vec3(look(q * bend * (1. - .010 * edge)).r, look(q * bend).g, look(q * bend * (1. + .014 * edge)).b);
  c *= 1. - .34 * pow(r, 11.);                                            // darker where it turns away
  float shade = smoothstep(.72, 1.02, length(q - vec2(-.05, -.09)));      // the rim's shadow, from the upper left
  c *= 1. - .20 * shade * step(0., -q.y * .7 - q.x * .5 + .2);
  float shine = smoothstep(.030, .0, abs(length(q - vec2(.035, .055)) - .955)) * smoothstep(.35, 1., dot(normalize(q + .0001), normalize(vec2(-.6, -.8))));
  c += vec3(1.) * shine * .62;
  float low = smoothstep(.022, .0, abs(r - .955)) * smoothstep(.72, 1., dot(normalize(q + .0001), normalize(vec2(.55, .83))));
  c += vec3(1.) * low * .34;
  float on = smoothstep(1. + px, 1. - px, r);
  gl_FragColor = vec4(c * on, on);
}`;

class Glass {
  private u: Record<string, WebGLUniformLocation | null> = {};
  private photo: WebGLTexture | null = null;
  private gl: WebGLRenderingContext;
  constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    const program = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("the glass did not compile");
    gl.useProgram(program);
    for (const n of ["at", "span", "paper", "px"]) this.u[n] = gl.getUniformLocation(program, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  }
  /** The longest side a picture may have here. */
  get most() {
    return Math.min(this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number, 4096);
  }
  /** Throws if the picture is from another site that doesn't let itself be read. */
  load(img: HTMLImageElement | ImageBitmap) {
    const { gl } = this;
    const most = this.most;
    const [w, h] = img instanceof HTMLImageElement ? [img.naturalWidth, img.naturalHeight] : [img.width, img.height];
    let from: TexImageSource = img;
    if (Math.max(w, h) > most) {
      const k = most / Math.max(w, h);
      const c = document.createElement("canvas");
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      from = c;
    }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.deleteTexture(this.photo);
    this.photo = t;
  }
  draw(at: [number, number], span: [number, number], paper: number[]) {
    const { gl, u } = this;
    const { canvas } = gl;
    if (!this.photo) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.at, ...at);
    gl.uniform2f(u.span, ...span);
    gl.uniform3f(u.paper, paper[0], paper[1], paper[2]);
    gl.uniform1f(u.px, 2 / canvas.width);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/**
 * The picture, opened somewhere else than on the page. One of 3,600 pixels takes a third of a second to open on a
 * slow machine, and handed over as it is the page would stand still for that. As it is where that can't be done.
 */
async function openAway(img: HTMLImageElement, most: number): Promise<HTMLImageElement | ImageBitmap> {
  const at = new URL(img.currentSrc || img.src, location.href);
  if (!("createImageBitmap" in window) || (at.origin !== location.origin && img.crossOrigin === null)) return img;
  try {
    const file = await (await fetch(at, { credentials: img.crossOrigin === "use-credentials" ? "include" : "same-origin" })).blob();
    const k = most / Math.max(img.naturalWidth, img.naturalHeight);
    const small = k < 1 ? ({ resizeWidth: Math.round(img.naturalWidth * k), resizeHeight: Math.round(img.naturalHeight * k), resizeQuality: "high" } as const) : {};
    return await createImageBitmap(file, { premultiplyAlpha: "none", ...small });
  } catch {
    return img;
  }
}

/** Round numbers for a ruler this long, so it has a few numbered marks, none nearer than `least` to the next. */
function marks(long: number, unit: "mm" | "in", least: number) {
  const steps = unit === "mm" ? [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000] : [0.125, 0.25, 0.5, 1, 2, 5, 10, 20, 50];
  const step = steps.find((s) => s >= least && long / s <= 5.6) ?? steps[steps.length - 1];
  const parts = unit === "in" ? (step <= 1 ? 4 : step === 2 ? 4 : 5) : step.toString().includes("2") ? 4 : 5;
  const count = Math.floor((long / step) * parts + 1e-6);
  return Array.from({ length: count + 1 }, (_, i) => ({ v: (i * step) / parts, big: i % parts === 0 }));
}
const tidy = (v: number) => String(Math.round(v * 1000) / 1000);

export function Loupe({
  src, alt, width, height, detail, realWidth, unit = "mm", defaultZoom = 3, minZoom = 1.5, maxZoom = 8, size = 210,
  defaultAt = { x: 0.5, y: 0.5 }, onLook, caption, className, style, ...props
}: LoupeProps) {
  const [zoom, setZoom] = useState(defaultZoom);
  const [box, setBox] = useState(0);
  const [held, setHeld] = useState(false);
  const [flat, setFlat] = useState(false);
  const [spot, setSpot] = useState(defaultAt);
  const view = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const look = useRef(onLook);
  look.current = onLook;
  const uid = useId();
  const wide = Math.round(Math.min(size, Math.max(120, box * 0.44)) || size);

  const m = useRef({ x: defaultAt.x, y: defaultAt.y, vx: 0, vy: 0, to: null as { x: number; y: number } | null, zoom: defaultZoom, zoomTo: defaultZoom, raf: 0, last: 0, lens: null as KeptGl<Glass> | null, best: null as HTMLImageElement | null, paper: [1, 1, 1], calm: false });
  const drag = useRef<{ id: number; dx: number; dy: number; px: number; py: number; clock: HandClock; touch: boolean } | null>(null);
  const pinch = useRef(new Map<number, { x: number; y: number }>());

  /** Puts the loupe where it is, and draws what is under it. */
  const place = useCallback(() => {
    const s = m.current;
    const v = view.current;
    const g = glass.current;
    if (!v || !g) return;
    const [w, h] = [v.clientWidth, v.clientHeight];
    const d = g.offsetWidth;
    g.style.transform = `translate(${s.x * w - d / 2}px, ${s.y * h - d / 2}px)`;
    const inner = d - RIM * 2;
    const k = 1 / s.zoom;
    if (s.lens) s.lens.made?.draw([s.x, s.y], [(inner / 2 / w) * k, (inner / 2 / h) * k], s.paper);
    else {
      const flatGlass = g.querySelector<HTMLElement>(".moon-loupe-flat");
      if (flatGlass) {
        flatGlass.style.backgroundSize = `${w * s.zoom}px ${h * s.zoom}px`;
        flatGlass.style.backgroundPosition = `${inner / 2 - s.x * w * s.zoom}px ${inner / 2 - s.y * h * s.zoom}px`;
      }
    }
  }, []);

  const tell = useCallback(() => {
    const s = m.current;
    setSpot((was) => (Math.abs(was.x - s.x) + Math.abs(was.y - s.y) > 0.0005 ? { x: s.x, y: s.y } : was));
    look.current?.({ x: s.x, y: s.y, zoom: s.zoomTo });
  }, []);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - s.last) / 1000);
      s.last = now;
      let moving = false;
      if (s.to) {
        // sent somewhere: quick off the mark, slow to rest
        const k = s.calm ? 1 : 1 - Math.exp(-dt * 9);
        s.x += (s.to.x - s.x) * k;
        s.y += (s.to.y - s.y) * k;
        moving = Math.hypot(s.to.x - s.x, s.to.y - s.y) > 0.0004;
        if (!moving) {
          [s.x, s.y] = [s.to.x, s.to.y];
          s.to = null;
        }
      } else if (!drag.current && (Math.abs(s.vx) > 0.004 || Math.abs(s.vy) > 0.004)) {
        // let go with some speed on: glass slides on paper, a little
        s.x = clamp(s.x + s.vx * dt, 0, 1);
        s.y = clamp(s.y + s.vy * dt, 0, 1);
        const rub = Math.exp(-dt * 6.5);
        s.vx *= rub;
        s.vy *= rub;
        moving = true;
      }
      const dz = s.zoomTo - s.zoom;
      if (Math.abs(dz) > 0.002) {
        s.zoom += dz * (s.calm ? 1 : 1 - Math.exp(-dt * 11));
        moving = true;
      } else s.zoom = s.zoomTo;
      place();
      s.raf = moving ? requestAnimationFrame(frame) : 0;
      if (!moving) tell();
    };
    s.raf = requestAnimationFrame(frame);
  }, [place, tell]);

  const magnify = useCallback(
    (z: number) => {
      const next = clamp(z, minZoom, maxZoom);
      m.current.zoomTo = next;
      setZoom(next);
      run();
    },
    [minZoom, maxZoom, run],
  );

  useIsoLayout(() => {
    const v = view.current!;
    const fit = () => {
      setBox(v.clientWidth);
      place();
    };
    fit();
    const o = new ResizeObserver(fit);
    o.observe(v);
    return () => o.disconnect();
  }, [place]);
  useIsoLayout(() => {
    const c = canvas.current;
    if (c) {
      const k = Math.min(2, devicePixelRatio || 1);
      c.width = c.height = Math.round((wide - RIM * 2) * k);
    }
    place();
  }, [wide, flat, place]);

  /* the picture into the glass, and the larger one when the page has nothing better to do */
  useEffect(() => {
    const s = m.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let live = true;
    try {
      s.lens = keepGl(canvas.current!, { alpha: true, premultipliedAlpha: true, antialias: false }, (gl) => new Glass(gl), () => {
        if (s.best) put(s.best);
      });
    } catch {
      setFlat(true);
      return;
    }
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d")!;
    g.fillStyle = getComputedStyle(view.current!).backgroundColor;
    g.fillRect(0, 0, 1, 1);
    s.paper = [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n / 255);
    // a function, so that the lens can ask for it when its context comes back
    async function put(i: HTMLImageElement) {
      if (!live || !s.lens) return;
      s.best = i;
      const open = await openAway(i, s.lens.made?.most ?? 4096);
      // the larger one may have come meanwhile
      if (!live || !s.lens || s.best !== i) return void (open instanceof ImageBitmap && open.close());
      try {
        s.lens.made?.load(open);
        if (open instanceof ImageBitmap) open.close();
        place();
      } catch {
        s.lens.close();
        s.lens = null;
        setFlat(true);
      }
    }
    const first = img.current!;
    if (first.complete && first.naturalWidth) put(first);
    else first.addEventListener("load", () => put(first), { once: true });
    let eye: IntersectionObserver | undefined;
    if (detail) {
      eye = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        eye!.disconnect();
        const fetchIt = () => {
          if (!live) return;
          const big = new Image();
          if (first.crossOrigin !== null) big.crossOrigin = first.crossOrigin;
          big.decoding = "async";
          big.src = detail;
          big.decode().then(() => put(big), () => {});
        };
        if ("requestIdleCallback" in window) requestIdleCallback(fetchIt, { timeout: 2500 });
        else setTimeout(fetchIt, 400);
      });
      eye.observe(view.current!);
    }
    return () => {
      live = false;
      eye?.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.lens?.close();
      s.lens = null;
    };
  }, [src, detail, place]);

  /* ctrl and the wheel, or a pinch on a trackpad */
  useEffect(() => {
    const v = view.current!;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      magnify(m.current.zoomTo * Math.exp(-clamp(e.deltaY, -40, 40) * 0.012));
    };
    v.addEventListener("wheel", wheel, { passive: false });
    return () => v.removeEventListener("wheel", wheel);
  }, [magnify]);

  const down = (e: React.PointerEvent) => {
    if (e.button) return;
    const b = view.current!.getBoundingClientRect();
    const s = m.current;
    pinch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current.size > 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const px = e.clientX - b.left;
    const py = e.clientY - b.top;
    const [cx, cy] = [s.x * b.width, s.y * b.height];
    const on = Math.hypot(px - cx, py - cy) < wide / 2 + 6;
    const touch = e.pointerType !== "mouse";
    // a finger holds it from below, so what it is looking at can be seen
    const lift = touch ? wide / 2 + 26 : 0;
    drag.current = { id: e.pointerId, dx: on && !touch ? cx - px : 0, dy: on && !touch ? cy - py : -lift, px, py, clock: new HandClock(e), touch };
    s.vx = s.vy = 0;
    setHeld(true);
    if (!on || touch) s.to = { x: clamp(px / b.width, 0, 1), y: clamp((py - lift) / b.height, 0, 1) };
    run();
  };
  const move = (e: React.PointerEvent) => {
    const all = pinch.current;
    if (all.has(e.pointerId) && all.size === 2) {
      const [a, z] = [...all.entries()];
      const other = a[0] === e.pointerId ? z[1] : a[1];
      const was = all.get(e.pointerId)!;
      const before = Math.hypot(was.x - other.x, was.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      all.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (before > 10) magnify(m.current.zoomTo * (after / before));
      return;
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    all.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const b = view.current!.getBoundingClientRect();
    const px = e.clientX - b.left;
    const py = e.clientY - b.top;
    if (Math.hypot(px - d.px, py - d.py) < 0.5) return;
    const s = m.current;
    const dt = Math.max(6, d.clock.since(e)) / 1000;
    const part = d.clock.weight(0.4);
    const x = clamp((px + d.dx) / b.width, 0, 1);
    const y = clamp((py + d.dy) / b.height, 0, 1);
    s.vx += ((px - d.px) / b.width / dt - s.vx) * part;
    s.vy += ((py - d.py) / b.height / dt - s.vy) * part;
    Object.assign(d, { px, py });
    if (s.to) s.to = { x, y };
    else {
      s.x = x;
      s.y = y;
    }
    run();
  };
  const up = (e: React.PointerEvent) => {
    pinch.current.delete(e.pointerId);
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const s = m.current;
    // it was held still before it was let go
    if (d.clock.since(e) > 70 || s.calm || s.to) s.vx = s.vy = 0;
    drag.current = null;
    setHeld(false);
    run();
  };
  const keys = (e: React.KeyboardEvent) => {
    const s = m.current;
    const step = e.shiftKey ? 0.1 : 0.02;
    const at = s.to ?? { x: s.x, y: s.y };
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (by) s.to = { x: clamp(at.x + by[0], 0, 1), y: clamp(at.y + by[1], 0, 1) };
    else if (e.key === "Home") s.to = { ...defaultAt };
    else if (e.key === "+" || e.key === "=") return magnify(s.zoomTo * 1.25);
    else if (e.key === "-") return magnify(s.zoomTo / 1.25);
    else return;
    e.preventDefault();
    s.vx = s.vy = 0;
    run();
  };

  /* the ruler: as long as the glass is wide where it sits */
  const inner = wide - RIM * 2;
  const real = realWidth ? realWidth / (unit === "in" ? 25.4 : 1) : 0;
  const perUnit = real && box ? (box / real) * zoom : 0;
  const long = inner * 0.56;
  const ticks = useMemo(() => (perUnit ? marks(long / perUnit, unit, 27 / perUnit) : []), [long, perUnit, unit]);
  const across = perUnit ? inner / perUnit : 0;
  /** High enough in a small glass that its numbers are not cut off by the curve. */
  const scaleTop = Math.min(inner * 0.76, inner - 43);
  const times = `${Math.round(zoom * 10) / 10}×`;

  return (
    <figure data-slot="moon-loupe" className={cn("moon-loupe", className)} style={style} {...props}>
      <div ref={view} dir="ltr" className="moon-loupe-view" style={{ aspectRatio: `${width} / ${height}` }} data-held={held || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <img ref={img} src={src} alt={alt} width={width} height={height} draggable={false} />
        <div
          ref={glass}
          className="moon-loupe-body"
          style={{ width: wide, height: wide }}
          role="slider"
          tabIndex={0}
          aria-roledescription="loupe"
          aria-label="Loupe"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(spot.x * 100)}
          aria-valuetext={`${Math.round(spot.x * 100)}% across, ${Math.round(spot.y * 100)}% down, ${times.replace("×", " times")}`}
          onKeyDown={keys}
        >
          <span className="moon-loupe-ring" />
          {flat ? <span className="moon-loupe-flat" style={{ backgroundImage: `url("${detail ?? src}")` }} /> : <canvas ref={canvas} className="moon-loupe-glass" />}
          {ticks.length > 0 && (
            <svg className="moon-loupe-ruler" viewBox={`0 0 ${inner} ${inner}`} aria-hidden>
              <defs><clipPath id={uid}><circle cx={inner / 2} cy={inner / 2} r={inner / 2 - 1.5} /></clipPath></defs>
              <g clipPath={`url(#${uid})`}>
                <rect y={scaleTop} width={inner} height={inner} className="moon-loupe-scale" />
                <path d={ticks.map((t) => { const x = (inner - long) / 2 + t.v * perUnit; return `M${x.toFixed(2)} ${scaleTop}v${t.big ? 9 : 5}`; }).join("")} className="moon-loupe-tick" />
                {ticks.filter((t) => t.big).map((t, i, all) => (
                  <text key={i} x={(inner - long) / 2 + t.v * perUnit} y={scaleTop + 19} textAnchor="middle">{tidy(t.v)}{i === all.length - 1 && inner > 150 ? ` ${unit}` : ""}</text>
                ))}
              </g>
            </svg>
          )}
        </div>
      </div>
      <figcaption className="moon-loupe-foot">
        <span className="moon-loupe-caption">{caption}</span>
        {across > 0 && <span className="moon-loupe-across">{across >= 10 ? Math.round(across) : Math.round(across * 10) / 10} {unit} across</span>}
        <span className="moon-loupe-zoom" role="group" aria-label="Magnification">
          <button type="button" className="moon-target" aria-label="Smaller" disabled={zoom <= minZoom + 0.001} onClick={() => magnify(zoom / 1.35)}><Minus aria-hidden /></button>
          <output aria-live="polite">{times}</output>
          <button type="button" className="moon-target" aria-label="Larger" disabled={zoom >= maxZoom - 0.001} onClick={() => magnify(zoom * 1.35)}><Plus aria-hidden /></button>
        </span>
      </figcaption>
    </figure>
  );
}
