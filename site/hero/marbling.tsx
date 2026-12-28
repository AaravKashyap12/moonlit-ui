"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Marbling: one suminagashi sheet, printed in a single stone-grey ink.
 *
 * The print is built the way the craft builds it. Earlier drops sit on the
 * water as rings of uneven ink; a last drop falls behind the words and pushes
 * every ring outward while keeping its area (Jaffer's marbling maths, run in
 * reverse per pixel). Its own fine rings fill its heart, and fade to a whisper
 * in a soft margin around each line of text so the words stay legible. A slow
 * current bends the rings, the paper's fibres wick their edges, and the paper
 * itself carries the grain. The drop opens once on load, then the sheet rests
 * and nothing redraws; a pointer only breathes on it. Under reduced motion it
 * is drawn once, finished. Without WebGL2 the bare paper grain is shown.
 */

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;      // device px
uniform float uDpr;
uniform vec4 uClear;    // the last drop: centre and half size (the ellipse's semi-axes), css px, y up
uniform vec4 uBox[6];   // each line of text: centre and half size, css px, y up
uniform int uBoxes;
uniform float uMargin;  // how far the ink keeps off the text, css px
uniform float uOpen;    // 0 → 1, the last drop opening
uniform vec4 uBreath;   // pointer (css px, y up) and the push it gives the water
uniform vec3 uPaper;
uniform vec3 uInk;
uniform float uInkMax;
uniform float uDark;
out vec4 o;

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 4; i++){ s += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 11.3; a *= .5; } return s/.9375; }
// distance to the nearest line of text, css px (negative inside)
float textDist(vec2 P){
  float d = 1e5;
  for(int i = 0; i < 6; i++){
    if(i >= uBoxes) break;
    vec2 q = abs(P - uBox[i].xy) - uBox[i].zw;
    d = min(d, length(max(q, 0.)) + min(max(q.x, q.y), 0.));
  }
  return d;
}
float smooth2(vec2 p){ return noise(p)*.7 + noise(p*2.1 + 5.2)*.3; }   // a current has no small eddies
vec2 swirl(vec2 p, vec2 c, float amt, float r){ vec2 d = p-c; float k = amt*exp(-dot(d,d)/(r*r)); float cs = cos(k), sn = sin(k); return c + mat2(cs,-sn,sn,cs)*d; }

float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p-a, ba = b-a; return length(pa - ba*clamp(dot(pa,ba)/dot(ba,ba), 0., 1.)); }

// paper fibres: short, fine strands laid at random, two sizes
float fibres(vec2 P){
  float f = 0.;
  for(int L = 0; L < 2; L++){
    float cs = L == 0 ? 24. : 40.;
    vec2 gi = floor(P / cs);
    for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){
      vec2 c = gi + vec2(x, y);
      vec2 hc = c + float(L)*31.7;
      float r1 = hash(hc), r2 = hash(hc + 5.3), r3 = hash(hc + 9.7), r4 = hash(hc + 13.1);
      vec2 mid = (c + vec2(r1, r2)) * cs;
      float an = r3*6.2832;
      vec2 dir = vec2(cos(an), sin(an)) * mix(.25, .5, r4) * cs;
      float th = mix(.3, .7, r2);
      vec2 nrm = normalize(vec2(-dir.y, dir.x));
      float along = dot(P - mid, dir) / dot(dir, dir);
      vec2 bent = P - nrm * (r4 - .5) * 6. * (1. - along*along);   // a strand lies in a gentle curve
      f = max(f, (1. - smoothstep(th, th + .7, seg(bent, mid - dir, mid + dir))) * mix(.25, 1., r1));
    }
  }
  return f;
}

void main(){
  vec2 P = gl_FragCoord.xy / uDpr;
  vec2 W = uRes / uDpr;
  float D = length(W);
  float fade = smoothstep(0., .34 * W.y, P.y);   // the ink runs out into the page below

  // ---- paper ----
  float cloud = fbm(P / 64.);
  float fib = fibres(P);
  float fine = noise(P * 1.35)*.65 + noise(P / 3.2)*.35;
  float height = cloud*.5 + fib*.16 + fine*.3;
  float relief = (dFdx(height) - dFdy(height)) * uDpr;   // the tooth, lit from the upper left

  // ---- water: a breath, then the slow current ----
  vec2 bd = P - uBreath.xy;
  vec2 p = P - uBreath.zw * exp(-dot(bd,bd) / (190.*190.));
  float near = smoothstep(1., 1.6, length((p - uClear.xy) / uClear.zw));
  vec2 q = p / 820.;
  vec2 w1 = vec2(smooth2(q + vec2(1.7, 9.2)), smooth2(q + vec2(8.3, 2.8))) - .5;
  vec2 w2 = vec2(smooth2(q*1.9 + w1*1.2 + 4.1), smooth2(q*1.9 + w1*1.2 + 7.7)) - .5;
  p += (w1*190. + w2*48.) * mix(.5, 1., near);
  float m = min(W.x, W.y);
  p = swirl(p, vec2(.14*W.x, .22*W.y), 1.15*near, .4*m);
  p = swirl(p, vec2(.9*W.x, .8*W.y), -.7*near, .42*m);

  // ---- the last drop, behind the words ----
  float k = uClear.z / uClear.w;
  vec2 met = vec2(1., k);
  float R = max(uClear.z, uClear.w * k);
  float Ro = R + .36*D;                          // its outer rings, packed close
  float g = max(uOpen, .002);                    // the drop: a point, then its rings open
  vec2 d0 = (p - uClear.xy) * met;
  d0.x *= 1. - .11*tanh(d0.x / 260.);           // the current pressed its left side in more than its right
  float r2 = dot(d0, d0);
  float Ro2 = Ro*Ro, Rin2 = R*R;
  float N0 = 28.;
  float s = r2 / (g*g);
  float rr = sqrt(s);
  // its rings thin a little outward, gentler than equal areas so none near the words grows broad
  float X = (pow(Ro, 1.3) - pow(rr, 1.3)) / (pow(Ro, 1.3) - pow(R, 1.3)) * N0;
  // its heart: the drop's own fine rings, ink and clear water by turns, about 15 px apart
  float inside = step(rr, R);
  float even = length(met * d0) / max(length(d0), 1e-3);   // keep them evenly spaced all the way round
  X = mix(X, N0 + (R - rr) / (15. * even), inside);
  float found = step(s, Ro2);
  float sys = 0.;

  // ---- the earlier drops, pushed aside (latest first) ----
  vec2 p0 = uClear.xy + d0 * sqrt(max(0., 1. - Ro2*g*g / max(r2, 1.))) / met;
  vec3 drops[5] = vec3[5](vec3(.05,.9,.3), vec3(.96,.08,.33), vec3(.94,1.02,.27), vec3(.03,.02,.33), vec3(.5,.55,1.15));
  for(int j = 0; j < 5; j++){
    vec2 cj = drops[j].xy * W;
    float Aj = drops[j].z*D; Aj *= Aj;
    vec2 dj = p0 - cj;
    float sj = dot(dj, dj);
    float inj = step(sj, Aj) * (1. - found);
    float Nj = 13. + float(j)*4.;
    X = mix(X, (Aj - sj) / Aj * Nj, inj);
    sys = mix(sys, float(j + 1), inj);
    found = max(found, inj);
    p0 = mix(cj + dj*sqrt(max(0., 1. - Aj/max(sj, 1.))), p0, found);
  }

  // ---- one ring of ink: uneven widths, density, breaks and bleed ----
  float seed = sys*1.37 + .3;
  float Xi = X + .42*sin(X*.63 + seed*5.) + .2*sin(X*1.41 + seed*3.);
  float fw = max(fwidth(Xi), .016 / uDpr);       // band units per device px. Where the water turns back on itself the rings stand still; the floor keeps them whole there
  float i = floor(Xi), f = fract(Xi);
  vec2 hid = vec2(i, sys*7.13);
  float h1 = hash(hid + .5), h2 = hash(hid + 3.7), h3 = hash(hid + 9.1), h4 = hash(hid + 21.3);
  // three kinds of ring: fine dark lines, pale broad washes, and the odd heavy pool
  float heart = inside * step(sys, .5);         // inside the last drop: fine lines, the odd pale wash
  float thin = step(h1, mix(.42, .74, heart)), pool = step(.93, h1) * (1. - heart), wash = 1. - thin - pool;
  float w = thin*mix(.05, .12, h2) + wash*mix(.28, .58, h2) + pool*mix(.35, .6, h2);
  float dens = thin*mix(.5, .85, h3) + wash*mix(.2, .36, h3) + pool*mix(.85, 1.1, h3);
  dens *= mix(1., .4, step(h4, .28)) * step(.13, h4); // now and then the ink ran thin, or out
  w *= .55 + .9*noise(p/70. + hid*2.3);          // a line swells and thins along its length
  w = clamp(w, .9*uDpr*fw, 16.*uDpr*fw);         // never thinner than a hair, never a broad slab
  float brk = noise(p/90. + hid*1.7)*.8 + noise(p/18. + hid)*.2;
  float thr = thin*.26 + wash*.12 + (1. - dens)*.12 - pool;
  w *= smoothstep(thr, thr + .22, brk);          // thin film tears; each piece tapers to a point
  float inner = f < w ? min(f, w - f) : -min(f - w, 1. - f);
  float e = inner / fw;                          // device px from the ink's edge, + inside
  float inkPx = w / fw / uDpr;
  e += ((noise(p/14. + hid) - .5)*1.6 + (noise(p/3. + hid) - .5)*.4 + fib*.55) * uDpr;   // the edge wanders; fibres wick it out
  float soft = .8 + wash*1.8*uDpr;                         // a wash lies softer than a line
  float body = smoothstep(-soft, soft, e);
  float rim = (.3 + wash*.7)*exp(-max(e, 0.)/((1.4 + wash*1.4)*uDpr)) * body;      // pigment gathers at the edge
  float tail = exp(min(e, 0.)/((.8 + 2.2*fib)*uDpr)) * (1. - body) * (.14 + .2*fib); // a soft bleed into the paper
  float a = body*(1. + rim) + tail;
  a = mix(w*1.05, a, smoothstep(.7, 2.2, inkPx)); // rings too fine to resolve settle to their tone
  dens *= .6 + .7*fbm(p/26. + hid*.3) * (1. + wash*.4);   // pigment mottle
  dens *= .82 + .36*noise(p/170. + hid);
  dens *= (1. + (.5 - height)*.5) * (1. - fib*.14); // it settles in the valleys, and skips the fibres
  // a drop thins to nothing at its rim, and rings finer than a pixel are left out: no specks or steps where drops meet
  a *= dens * found * smoothstep(0., .4, X) * (1. - smoothstep(.45, .9, fw));
  a *= mix(1., mix(.5, 1., smoothstep(.1, .9, rr / R)), heart); // the heart's rings are strongest at its rim

  float ink = 1. - exp(-max(a, 0.) * uInkMax * 1.3);
  ink *= fade * mix(.25, 1., smoothstep(60., 120., W.y - P.y)); // the nav's row takes little ink
  // behind the words the ink is a whisper: a soft, uneven margin around each line, never above 6%
  float td = textDist(P) + (noise(P / 40.) - .5) * uMargin * .9;
  ink = min(ink, mix(.06, 1., smoothstep(0., uMargin, td)));

  vec3 col = uPaper + ((cloud - .5)*.036 + (fine - .5)*.034 + fib*.005) * mix(1., .5, uDark) * fade;
  col = mix(col, uInk, ink);
  col += relief * mix(.03, .014, uDark) * fade;
  o = vec4(col, 1.);
}`;

// cubic-bezier(0.23, 1, 0.32, 1): the --ease-out token, solved for x
function easeOut(x: number) {
  const [x1, y1, x2, y2] = [0.23, 1, 0.32, 1];
  const bx = (t: number) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const by = (t: number) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (bx(mid) < x) lo = mid;
    else hi = mid;
  }
  return by((lo + hi) / 2);
}

function readColor(name: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const c = document.createElement("canvas").getContext("2d")!;
  c.fillStyle = v;
  const n = parseInt((c.fillStyle as string).slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as const;
}

/** How long the last drop takes to open, ms. */
const OPEN_MS = 2400;
/** The drop shows as a point this long before it spreads, ms. */
const HANG_MS = 120;
/** The ink: stone grey on warm paper, a paler grey on dark paper. */
const INK = {
  light: { color: [0.25, 0.235, 0.22], max: 0.62 },
  dark: { color: [0.62, 0.6, 0.57], max: 0.36 },
} as const;

export function Marbling({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = ref.current!;
    // the drop opens only if the ink is ready while the page is still arriving. Later than that the
    // printed sheet is already being read, so the living one settles in over it, finished.
    const late = performance.now() > 1400;
    // a phone has no pointer for the water to lean to, and little memory: it has the drop, and after it only the print
    const phone = matchMedia("(max-width: 639px) and (hover: none) and (pointer: coarse)").matches;
    if (phone && late) return;
    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false, alpha: false });
    if (!gl) return setFallback(true);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return setFallback(true);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("uRes"), uDpr = u("uDpr"), uClear = u("uClear"), uOpen = u("uOpen"), uBreath = u("uBreath");
    const uPaper = u("uPaper"), uInk = u("uInk"), uInkMax = u("uInkMax"), uDark = u("uDark");

    // The words: the last drop lands just off their centre, and its ink keeps a soft margin off each line.
    const words = canvas.closest("section")?.querySelector<HTMLElement>("[data-ink-clear]");
    const uBox = u("uBox"), uBoxes = u("uBoxes"), uMargin = u("uMargin");
    const measure = () => {
      const c = canvas.getBoundingClientRect();
      const boxes = (words ? Array.from(words.children) : []).map((el) => el.getBoundingClientRect()).filter((e) => e.width > 0).slice(0, 6);
      if (!boxes.length) boxes.push(new DOMRect(c.left + c.width * 0.3, c.top + c.height * 0.3, c.width * 0.4, c.height * 0.4));
      const l = Math.min(...boxes.map((e) => e.left)), r = Math.max(...boxes.map((e) => e.right));
      const t = Math.min(...boxes.map((e) => e.top)), b = Math.max(...boxes.map((e) => e.bottom));
      const cx = (l + r) / 2, cy = (t + b) / 2;
      const k = 1.65; // a flat drop: on a narrow screen its sides run off the page
      let R = 0;
      for (const e of boxes)
        for (const x of [e.left, e.right]) for (const y of [e.top, e.bottom]) R = Math.max(R, Math.hypot(x - cx, (y - cy) * k));
      R *= 0.86;
      // it landed a little right of and above the words' centre, then drifted
      gl.uniform4f(uClear, cx + R * 0.05 - c.left, c.bottom - cy + (R / k) * 0.06, R, R / k);
      const flat = new Float32Array(24);
      boxes.forEach((e, i) => flat.set([(e.left + e.right) / 2 - c.left, c.bottom - (e.top + e.bottom) / 2, e.width / 2, e.height / 2], i * 4));
      gl.uniform4fv(uBox, flat);
      gl.uniform1i(uBoxes, boxes.length);
      gl.uniform1f(uMargin, Math.min(64, Math.max(16, c.width * 0.04)));
    };

    const colours = () => {
      const dark = document.documentElement.classList.contains("dark");
      const ink = dark ? INK.dark : INK.light;
      gl.uniform3fv(uPaper, readColor("--background"));
      gl.uniform3fv(uInk, ink.color);
      gl.uniform1f(uInkMax, ink.max);
      gl.uniform1f(uDark, dark ? 1 : 0);
    };

    // while it moves it is drawn at half the detail, which the eye can't tell; the sheet it settles to is drawn in full
    let fast = false;
    const size = () => {
      const dpr = Math.min(fast ? 1 : 2, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uDpr, dpr);
      measure();
    };

    let frame = 0, visible = true, start = -1, last = 0;
    // the breath: the pointer's drift pushes the water a few px, then it settles back
    let px = -1e4, py = -1e4, bx = 0, by = 0, vx = 0, vy = 0, tx = 0, ty = 0;
    const opening = (now: number) => (reduce ? 1 : easeOut(Math.min(1, Math.max(0, now - start - HANG_MS) / OPEN_MS)));
    const settled = (now: number) => (reduce || now - start >= HANG_MS + OPEN_MS) && Math.hypot(bx, by, vx, vy, tx, ty) < 0.03;

    const draw = (now: number) => {
      if (canvas.dataset.on === undefined) {
        if (start < 0) start = now;
        last = now;
        canvas.dataset.on = ""; // the sheet fades in under the first frame
      }
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      // a soft spring, critically damped, towards a target that fades like a breath
      const decay = Math.exp(-dt * 3.2);
      tx *= decay;
      ty *= decay;
      const kk = 38, c = 2 * Math.sqrt(kk);
      vx += (kk * (tx - bx) - c * vx) * dt;
      vy += (kk * (ty - by) - c * vy) * dt;
      bx += vx * dt;
      by += vy * dt;
      gl.uniform1f(uOpen, opening(now));
      gl.uniform4f(uBreath, px, py, bx, by);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      frame = 0;
      if (!visible) return;
      draw(now);
      if (!settled(now)) frame = requestAnimationFrame(loop);
      else if (phone) {
        delete canvas.dataset.on; // fades to the print beneath, which is the same sheet
        setTimeout(putAway, 1000);
      } else if (fast) {
        fast = false;
        size();
        draw(now);
      }
    };
    const wake = () => {
      if (!frame && visible) frame = requestAnimationFrame(loop);
    };
    // a still sheet only needs drawing again when something about it changes
    const redraw = () => {
      if (start < 0 || frame) return;
      draw(performance.now());
    };

    if (late) start = performance.now() - HANG_MS - OPEN_MS;
    fast = !late && !reduce;
    colours();
    size();
    const mo = new MutationObserver(() => {
      colours();
      redraw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const ro = new ResizeObserver(() => {
      size();
      redraw(); // resizing clears the canvas: repaint in the same frame
    });
    ro.observe(canvas);
    if (words) ro.observe(words);
    document.fonts?.ready.then(() => {
      measure();
      redraw();
    });

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const nx = e.clientX - r.left, ny = r.bottom - e.clientY;
      if (px > -1e3) {
        // drift, not speed: the water leans a little the way the hand moves
        tx = Math.max(-5, Math.min(5, tx + (nx - px) * 0.05));
        ty = Math.max(-5, Math.min(5, ty + (ny - py) * 0.05));
      }
      px = nx;
      py = ny;
      wake();
    };
    if (fine && !reduce) window.addEventListener("pointermove", onMove, { passive: true });

    // off screen nothing draws; back on screen it carries on only if it was still moving
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (phone && !visible && start >= 0) return putAway(); // scrolled past before it was done
      if (visible && start >= 0 && !settled(performance.now())) wake();
    });
    io.observe(canvas);

    frame = requestAnimationFrame(loop);

    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
    function putAway() {
      stop();
      canvas.style.display = "none";
      canvas.width = canvas.height = 1; // first: a canvas that has lost its context no longer lets go of its size
      gl!.getExtension("WEBGL_lose_context")?.loseContext();
    }
    return stop;
  }, []);

  if (fallback) {
    // no WebGL2: the bare paper, with its grain
    return (
      <svg aria-hidden className={cn("pointer-events-none block h-full w-full opacity-[0.07] dark:opacity-[0.05]", className)}>
        <filter id="ink-paper">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.6" numOctaves={3} seed={7} />
          <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 1.4 -0.2" />
        </filter>
        <rect width="100%" height="100%" filter="url(#ink-paper)" />
      </svg>
    );
  }

  return (
    <div className={cn("relative h-full w-full", className)}>
      {/* the printed sheet: there from the first frame, on any machine */}
      {(["", "-night"] as const).map((night) => (
        <picture key={night}>
          <source media="(max-width: 639px)" srcSet={`/art/ink-phone${night}.avif`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/art/ink${night}.avif`}
            alt=""
            aria-hidden
            loading="lazy"
            fetchPriority="high"
            className={cn("pointer-events-none absolute inset-0 size-full object-cover object-top select-none", night ? "hidden dark:block" : "dark:hidden")}
          />
        </picture>
      ))}
      <canvas ref={ref} aria-hidden className="pointer-events-none relative block h-full w-full opacity-0 transition-opacity duration-(--tempo-turn) ease-(--ease-quiet) data-on:opacity-100 motion-reduce:duration-100" />
    </div>
  );
}
