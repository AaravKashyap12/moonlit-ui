/*
 * The engravings on the home page's table: public/art/drawn-*.avif.
 *
 *   npm run dev, and then
 *   node tools/art/drawn.mjs [weather globe turntable trip model-picker] [--site http://localhost:4340] [--png dir]
 *
 * Each is a part, set down in ink at the size and in the place it has when it is live, so that one can turn into the
 * other. What they are made from is the parts themselves: the globe's coast, the landscape's shader, the journey's own
 * picture, the sand timers as they stand. So if one of those changes, run this again.
 *
 * There is only ink in a file, and nothing where the paper is: the page gives it its colour. Tone is only ever how wide a
 * line is, and where a line covers a part of a pixel, that pixel is made to give off that much less light. They are cut
 * for the screen that shows them: once for an ordinary one, once for a fine one, and small for a phone.
 *
 * And each is cut twice. By day the lines are the shade; by night they are the light, so the moon is solid and the hare
 * is left dark. Turning the one over would have made a black moon.
 */
import fs from "node:fs";
import { createRequire, stripTypeScriptTypes } from "node:module";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const require = createRequire(path.join(root, "package.json"));
const { chromium } = require("@playwright/test");
const sharp = require("sharp");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

/** How wide and tall the picture in each is, on the page and on a phone, in pixels: all of the part but the 5 round it. */
const SIZES = {
  weather: { page: [420, 262.5], phone: [348, 247.95] },
  globe: { page: [590, 590], phone: [348, 348] },
  turntable: { page: [590, 458.89] },
  trip: { page: [640, 224], phone: [348, 212] },
  "model-picker": { page: [330, 0], phone: [330, 0] },
};
/** The ink and the paper, by day and by night: site/table/first.module.css has the same. */
const INK = { day: ["#262932", "#fafafb"], night: ["#c9d0e0", "#0a0b0e"] };

const args = process.argv.slice(2);
const option = (name, or) => { const i = args.indexOf(name); return i < 0 ? or : args.splice(i, 2)[1]; };
const site = option("--site", "http://localhost:4340"), png = option("--png", null);
const names = args.length ? args : Object.keys(SIZES);

/* what the drawings take from the parts they are of */
const plain = (file, until) => stripTypeScriptTypes(read(file).split(until)[0].replace(/^import .*$/gm, "").replace(/^"use client";$/m, "")).replace(/^export /gm, "").replace(/^const /gm, "var ");
const weather = read("registry/moonlit/weather.tsx"), trip = read("registry/moonlit/trip.tsx");
const parts = {
  land: read("registry/moonlit/globe.tsx").match(/const LAND = "([^"]+)"/)[1],
  weather: weather.match(/const FRAGMENT = `([\s\S]+?)`;/)[1],
  tree: stripTypeScriptTypes(`function growTree() {${weather.match(/function growTree\(\) \{([\s\S]+?)\n\}\n/)[1]}\n}`).replace(/^function growTree\(\) \{|\}$/g, ""),
  trip: [
    plain("registry/moonlit/engrave.tsx", "/** Everything about a picture that can change"),
    plain("registry/moonlit/sun.ts", "\u0000"),
    plain("registry/moonlit/trip-view.tsx", "/** The picture. Give it a size; it fills it. */"),
    stripTypeScriptTypes(trip.slice(trip.indexOf("const at = (h: number")).replace(/^export /gm, "")),
  ].join("\n"),
};

/* ------------------------------------------------------------------ in the browser */

function bench() {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  const TURN = Math.PI * 2;
  const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
  /** Ink worked out a pixel at a time: `at` gives 0 for paper and 1 for ink. */
  const plot = (w, h, at) => {
    const c = sheet(w, h), g = c.getContext("2d"), im = g.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) im.data[(y * c.width + x) * 4 + 3] = 255 * clamp(at(x + 0.5, y + 0.5));
    g.putImageData(im, 0, 0);
    return c;
  };

  /* ---- the globe. Its ball reaches to 1 / 1.09 of its picture */
  function globe({ land }, { w: wide, h: tall, real: k, night }) {
    const W = 480, H = 240, map = new Float32Array(W * H);
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    for (let i = 0, on = 0, run = 0, n = 0; n < land.length; n++) {
      const v = letters.indexOf(land[n]);
      run += v;
      if (v === 63) continue;
      if (on) for (let j = i; j < i + run && j < W * H; j++) map[j] = 1;
      i += run; run = 0; on ^= 1;
    }
    // the coast is kept on squares three quarters of a degree wide: rounded off, or it would be cut in stairs
    const soft = new Float32Array(W * H), KERNEL = [0.06, 0.24, 0.4, 0.24, 0.06];
    const rough = (x, y) => map[clamp(y, 0, H - 1) * W + ((x % W) + W) % W];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) soft[y * W + x] += rough(x + i, y + j) * KERNEL[i + 2] * KERNEL[j + 2];
    const pick = (x, y) => soft[clamp(y, 0, H - 1) * W + ((x % W) + W) % W];
    /** How much land there is at a place, smoothed over a grid square. */
    const ground = (lat, lon) => {
      const u = (lon / TURN + 0.5) * W - 0.5, v = (0.5 - lat / Math.PI) * H - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      return mix(mix(pick(i, j), pick(i + 1, j), a), mix(pick(i, j + 1), pick(i + 1, j + 1), a), b);
    };
    const size = wide * k, R = size / 2 / 1.09, RINGS = clamp(Math.round(wide / 1.09 / 2 / 3.3), 34, 92), rad = Math.PI / 180;
    const [cv, sv, cl, sl] = [Math.cos(20 * rad), Math.sin(20 * rad), Math.cos(14 * rad), Math.sin(14 * rad)];
    const L = [-0.52, 0.5, 0.69];
    const look = (x, y) => {
      const px = (x - size / 2) / R, py = -(y - size / 2) / R, r2 = px * px + py * py;
      if (r2 >= 1) return null;
      const z = Math.sqrt(1 - r2), ay = cv * py + sv * z, az = -sv * py + cv * z;
      const lat = Math.asin(clamp(ay, -1, 1)), lon = Math.atan2(cl * px + sl * az, -sl * px + cl * az);
      return { lat, lon, z, r: Math.sqrt(r2), lit: px * L[0] + py * L[1] + z * L[2], ring: (lat / Math.PI) * RINGS + 0.035 * Math.sin(lon * 34) + 0.03 * Math.sin(lon * 83 + lat * 9) };
    };
    return plot(wide * k, tall * k, (x, y) => {
      const r = Math.hypot(x - size / 2, y - size / 2), p = look(x, y);
      const lean = ((x - size / 2) * 0.6 + (y - size / 2) * 0.55) / R;
      const edge = clamp((0.55 + 0.75 * smooth(0, 0.8, lean)) * k - Math.abs(r - R) + 0.5);
      if (!p) return edge;
      const e = 0.5, q = look(x + e, y) ?? p, s = look(x, y + e) ?? p;
      const d = Math.hypot(q.ring - p.ring, s.ring - p.ring) / e;
      const here = ground(p.lat, p.lon), isle = smooth(0.42, 0.56, here);
      const dark = smooth(0.9, -0.12, p.lit);
      // the sea is a hair where the light falls on it, and nothing at all at the brightest place
      const sea = night ? mix(0.2, 0.05, dark) : mix(0.1, 0.46, dark ** 1.3) * smooth(0.985, 0.93, p.lit), dry = night ? mix(0.9, 0.24, dark ** 0.8) : mix(0.5, 0.86, dark);
      const wide = mix(sea, dry, isle);
      const f = Math.abs(p.ring - Math.floor(p.ring) - 0.5) * 2;
      let a = clamp((wide - f) / (d * 2) + 0.5) * smooth(0.02, 0.07, wide);
      // the coast, drawn round
      const gx = ground(q.lat, q.lon) - here, gy = ground(s.lat, s.lon) - here, slope = Math.hypot(gx, gy) / e;
      if (slope > 0.0008) a = Math.max(a, clamp(0.55 * k - Math.abs(here - 0.5) / slope + 0.5) * 0.95);
      // near the edge the rings run together: they stop short of it
      return Math.max(a * smooth(1, 0.985, p.r), edge);
    });
  }

  /* ---- the landscape: the part's own shader, with ink for its chalk and paper for its sky */
  function weather({ weather: source, tree }, { w, h, real: k, night }) {
    const c = sheet(w * k, h * k), gl = c.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
    // by night the lines are the light, so what stands before it is left dark, and the moon and the windows are solid
    const PAPER = "vec3(1.)", INK = "vec3(0.)", SHADE = night ? PAPER : INK, LIT = night ? INK : PAPER;
    const swap = (from, to) => { if (!source.includes(from)) throw new Error(`the landscape has changed: ${from}`); source = source.replace(from, to); };
    swap("  // the light in the sky, and the cloud", `  sky = ${PAPER}; chalk = ${INK};\n  // the light in the sky, and the cloud`);
    swap("light *= mix(1., .16, words); sky *= 1. - .16 * words;", "float run = smoothstep(.02, .42, p.x + .05 * noise(vec2(floor(p.y / max(px * 5.2, .0125)), 3.))) * smoothstep(.02, .42, A - p.x + .05 * noise(vec2(floor(p.y / max(px * 5.2, .0125)), 8.))) * smoothstep(-.02, .30, p.y); light = mix(-.16, light, run);");
    // the sun is paper with a line round it, and the lines of the sky keep a little away
    swap("c = mix(c, mix(vec3(1., .845, .30), vec3(1., .66, .42), dusk), smoothstep(edgeS, -edgeS, ds - .078) * clamp(cover, 0., 1.));", `c = mix(c, ${PAPER}, smoothstep(edgeS, -edgeS, ds - .0865)); c = mix(c, ${INK}, ${night ? "smoothstep(edgeS, -edgeS, ds - .078)" : "smoothstep(px * 1.05, px * .25, abs(ds - .078))"});`);
    swap("deep = mix(deep, deep * .7 + .06 * day, grey * .5);", `deep = ${PAPER};`);
    swap("c = mix(deep * mix(.8, .92, day), chalk,", "c = mix(deep, chalk,");
    swap("float light = max(.035 + .05 * v + glow, mass * mix(.34, .93, lit) * mix(.62, 1., day) * mix(1., .72, rain));", "float light = mix(.05 + .05 * v + glow * 1.05, .66 * smoothstep(.50, .20, lit), mass);");
    swap("vec3 wall = mix(deep * .55, mix(deep, chalk, .82), max(lying, .0) * step(roof, body));", `vec3 wall = ${SHADE};`);
    swap("mix(sky * .8 + .1 * day, vec3(1., .80, .36), on)", LIT);
    swap("vec3 tone = mix(mix(chalk * .86, deep * .55, day), deep * .6, dusk * .6);", `vec3 tone = ${SHADE};`);
    swap("c = mix(c, mix(deep * .5, chalk, .0), smoothstep(px, -px, d));", `c = mix(c, ${PAPER}, smoothstep(px, -px, d - px * 1.5)); c = mix(c, ${SHADE}, smoothstep(px, -px, d));`);
    // the light along her back, and her eye
    swap("c = mix(c, chalk, smoothstep(px, -px, d) * smoothstep(-px, px, e2) * .5 * (1. - grey * .6));", `c = mix(c, ${LIT}, smoothstep(px, -px, d + px * ${night ? ".3" : "1.1"}) * smoothstep(-px, px, e2) * ${night ? ".95" : "ruled(p.y / (px * 2.6), .62, .3)"});`);
    swap("c = mix(c, chalk, smoothstep(px, -px, length(p - vec2(hx, hy) - vec2(.196, -.690) * .150) - .0024));", `c = mix(c, ${LIT}, smoothstep(px, -px, length(p - vec2(hx, hy) - vec2(.196, -.690) * .150) - .0024));`);
    // in light a line may be soft. In ink it has an edge, as fine as the screen it is for
    swap("float soft = px * 1.5 / gap;", `float soft = px * ${(0.8 / k).toFixed(3)} / gap;`);
    swap("px * 1.4 / max(px * 4.4, .0105)) * .85)", `px * ${(0.8 / k).toFixed(3)} / max(px * 4.4, .0105)))`);
    swap("px * 1.4 / (max(px * 4.6, .0112) * (1. + dd * 3.2))) * .9)", `px * ${(0.8 / k).toFixed(3)} / (max(px * 4.6, .0112) * (1. + dd * 3.2))))`);
    swap("vec3 c = mix(sky, chalk, line * .94);", "vec3 c = mix(sky, chalk, line);");
    // the grass along the brow is too fine for it: in ink it is crumbs
    swap("float grass = noise(vec2(p.x * 150., 3.)) * .0065 * (1. - lying);", "float grass = 0.;");
    // the land is cut a little deeper than it is in the light
    swap("float a = mix(.10, .20, day)", "float a = mix(.10, .25, day)");
    swap("float a = mix(.13, .24, day)", "float a = mix(.13, .34, day)");
    // and all of it runs out to nothing at the edges, as a vignette does
    swap("c = mix(mix(deep, sky, .38), chalk, ruled(", "a = mix(-.2, a, smoothstep(.0, .5, p.x) * smoothstep(.0, .5, A - p.x)); c = mix(mix(deep, sky, .38), chalk, ruled(");
    swap("c = mix(deep, chalk, ruled(", "a = mix(-.2, a, smoothstep(-.04, .46, p.x) * smoothstep(-.04, .46, A - p.x) * smoothstep(1.06, .93, p.y)); c = mix(deep, chalk, ruled(");
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const program = gl.createProgram();
    gl.attachShader(program, make(gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }"));
    gl.attachShader(program, make(gl.FRAGMENT_SHADER, source));
    gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Function(tree)());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const u = (n) => gl.getUniformLocation(program, n), A = c.width / c.height, one = (n, v) => gl.uniform1f(u(n), v);
    gl.uniform2f(u("R"), c.width, c.height); one("px", k / c.height); one("T", 0); one("side", 1);
    gl.uniform3f(u("sun"), A * 0.5507, 0.2448, 0.98); gl.uniform3f(u("moon"), -2, 3, 0.5);
    for (const [n, v] of [["cloud", 0.2], ["rain", 0], ["snow", 0], ["wind", 0.17], ["fog", 0], ["lying", 0], ["shelter", 0], ["ear", 0], ["blow", 0]]) one(n, v);
    gl.viewport(0, 0, c.width, c.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const px = new Uint8Array(c.width * c.height * 4);
    gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    // darker than paper is ink; the land's lines also run out at the sides
    return plot(c.width, c.height, (x, y) => {
      const i = ((c.height - 1 - Math.floor(y)) * c.width + Math.floor(x)) * 4;
      return 1 - px[i] / 255;
    });
  }

  /* ---- the record player, 450 by 350 in its own measure */
  function turntable({ family }, { w, real: k, night }) {
    const u = (w / 450) * k, c = sheet(450 * u, 350 * u), g = c.getContext("2d");
    g.scale(u, u);
    g.fillStyle = g.strokeStyle = "#000";
    const S = [172, 175], P = [372, 95], L = 1 / (w / 450); // one page pixel
    const ring = (r, w, from = 0, to = TURN) => { g.lineWidth = w; g.beginPath(); g.arc(...S, r, from, to); g.stroke(); };
    /** A line round the record as wide as `wide` says at each angle. */
    const groove = (r, wide, step = 0.012) => {
      let pts = [];
      const cut = () => {
        if (pts.length > 2) {
          g.beginPath();
          pts.forEach(([a, w], i) => g[i ? "lineTo" : "moveTo"](S[0] + Math.cos(a) * (r + w / 2), S[1] + Math.sin(a) * (r + w / 2)));
          for (let i = pts.length - 1; i >= 0; i--) g.lineTo(S[0] + Math.cos(pts[i][0]) * (r - pts[i][1] / 2), S[1] + Math.sin(pts[i][0]) * (r - pts[i][1] / 2));
          g.fill();
        }
        pts = [];
      };
      for (let a = 0; a <= TURN + step / 2; a += step) { const w = wide(a); if (w < 0.1) { if (pts.length) { pts.push([a, 0]); cut(); } } else { if (!pts.length) pts.push([a - step, 0]); pts.push([a, w]); } }
      cut();
    };
    // the platter's edge: dark, with its dots left in the paper
    ring(164.4, 0.9 * L);
    if (night) { ring(161.5, 0.7 * L); ring(152.9, 0.7 * L); } else { ring(157.2, 8.6); g.globalCompositeOperation = "destination-out"; }
    for (let i = 0; i < 108; i++) { const a = (i / 108) * TURN + 0.01; g.beginPath(); g.arc(S[0] + Math.cos(a) * 157.2, S[1] + Math.sin(a) * 157.2, 1.25, 0, TURN); g.fill(); }
    g.globalCompositeOperation = "source-over";
    ring(149.6, 1.1 * L);
    // light falls on a record as two fans. Everywhere else it is nearly black, and the loud parts are cut wider
    const fan = (a) => { const q = Math.cos(a + 0.72); return Math.abs(q) ** 9; };
    const songs = [[146, 118], [114.5, 89], [85.5, 62]];
    const gap = 2.72;
    for (const [out, inn] of songs) {
      for (let r = out, n = 0; r > inn; r -= gap, n++) {
        const t = (out - r) / (out - inn), loud = 0.5 + 0.5 * Math.sin(t * 9 + out) * Math.sin(t * 23 + inn * 0.7);
        groove(r, (a) => {
          const grain = 0.10 * Math.sin(a * 47 + n * 5.1) * Math.sin(a * 13 + n * 1.7) + 0.08 * Math.sin(a * 101 + n * 9);
          if (night) return gap * clamp(0.1 + 0.07 * loud + fan(a) * (0.34 + 0.5 * loud + grain * 1.6) + grain * 0.2, 0.07, 0.84);
          return gap * clamp(0.8 + 0.12 * loud - fan(a) * (1.02 - 0.42 * loud + grain * 3) + grain * 0.35, 0, 0.93);
        });
      }
    }
    // the label: the moon over the water, as it is printed
    const X = (v) => S[0] + (v - 50) * 0.97, Y = (v) => S[1] + (v - 50) * 0.97;
    ring(51, 0.9 * L);
    g.beginPath(); g.arc(X(50), Y(31), 13.2, 0, TURN); g.fill();
    for (let i = 0; i < 14; i++) {
      const y = 47 + i * 3.35 + i * i * 0.03, half = 7 + 4.4 * Math.sin(i * 1.9) + i * 0.55, far = Math.sqrt(Math.max(0, 47.5 ** 2 - (y - 50) ** 2));
      if (y > 55 && y < 72) continue;
      g.lineCap = "round"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(50 - half), Y(y)); g.lineTo(X(50 + half), Y(y)); g.stroke();
      g.lineCap = "butt"; g.lineWidth = 0.55; g.beginPath(); g.moveTo(X(50 - far), Y(y)); g.lineTo(X(50 - half - 3), Y(y)); g.moveTo(X(50 + half + 3), Y(y)); g.lineTo(X(50 + far), Y(y)); g.stroke();
    }
    g.textAlign = "center"; g.font = `620 7.2px ${family}`; g.fillText("The Long Table", X(50), Y(63.4));
    g.font = `500 3.9px ${family}`; g.fillText("Ada Okafor · Side A · 33⅓", X(50), Y(69.6));
    g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(...S, 4.6, 0, TURN); g.fill(); g.globalCompositeOperation = "source-over";
    ring(4.2, 0.9 * L); g.beginPath(); g.arc(S[0] + 0.5, S[1] + 0.6, 2.1, 0, TURN); g.fill();

    // what the arm stands on
    const about = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(...P, r, 0, TURN); g.stroke(); };
    about(37, 0.8 * L); about(31.5 + 2.6, 0.5 * L);
    for (let i = 0; i < 72; i++) { const a = (i / 72) * TURN, m = i % 6 ? 2.8 : 4.8; g.lineWidth = (i % 6 ? 0.7 : 1.2) * L; g.beginPath(); g.moveTo(P[0] + Math.cos(a) * 29, P[1] + Math.sin(a) * 29); g.lineTo(P[0] + Math.cos(a) * (29 + m), P[1] + Math.sin(a) * (29 + m)); g.stroke(); }
    about(24, 0.8 * L);

    /* the arm, in its own measure: steel is lines along it, close together on the side away from the light */
    const TOWARD = Math.atan2(S[1] - P[1], S[0] - P[0]);
    const turn = TOWARD - 1.16;
    g.save();
    g.translate(...P); g.rotate(turn);
    const clear = (path) => { g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = 2.4; g.fill(path); g.stroke(path); g.restore(); };
    /** A turned piece lying along the arm: level lines, wide in the shade and gone in the light. */
    const steel = (path, x0, x1, y0, y1, gap, shade) => {
      clear(path);
      g.save(); g.clip(path);
      for (let y = y0 + gap / 2; y < y1; y += gap) { const t = shade((y - y0) / (y1 - y0)) * gap; if (t > 0.08) g.fillRect(x0, y - t / 2, x1 - x0, t); }
      g.restore();
      g.lineWidth = 1.05 * L; g.stroke(path);
    };
    const round = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
    // round things are lit a third of the way down and have a little light come back at the foot
    const shaded = (t) => clamp(0.66 * smooth(0.34, 0.95, t) + 0.5 * smooth(0.3, 0, t) - 0.2 * smooth(0.9, 1, t));
    const turned = night ? (t) => clamp(0.82 - 1.25 * shaded(t)) : shaded;
    const tube = new Path2D("M-20 0 H104 C132 0 150 -31.4 183.6 -18.7");
    g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = 11; g.stroke(tube); g.restore();
    g.lineWidth = 7.9; g.stroke(tube);
    g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = 7.9 - 2.2 * L; g.stroke(tube); g.restore();
    // two lines along the tube, for its shade
    for (const [off, wide] of [[2.3, 1.5], [0.6, 0.55]]) { g.save(); g.translate(0, off); g.lineWidth = wide * L; g.setLineDash(off > 1 ? [] : [26, 3, 40, 5]); g.stroke(tube); g.restore(); }
    steel(round(-62, -14.5, 31, 29, 3), -62, -31, -14.5, 14.5, 2.15, turned);
    for (const x of [-56, -52.5, -49]) { g.lineWidth = 0.9 * L; g.beginPath(); g.moveTo(x, -14.5); g.lineTo(x, 14.5); g.stroke(); }
    const neck = round(-31, -9, 8, 18, 2); clear(neck); if (night) { g.lineWidth = L; g.stroke(neck); } else g.fill(neck);
    steel(round(-14, -13, 28, 26, 5), -14, 14, -13, 13, 2.15, turned);
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(0, 0, 7.6, 0, TURN); g.fill(); g.restore();
    g.beginPath(); g.arc(0, 0, 6.2, 0, TURN); g.fill();
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(0, 0, 2, 0, TURN); g.fill(); g.restore();
    g.translate(183.6, -18.7); g.rotate((21.9 * Math.PI) / 180);
    steel(round(-7, -4.2, 9, 8.4, 1.4), -7, 2, -4.2, 4.2, 1.9, turned);
    const shell = new Path2D("M2 -6 L40 -8.4 Q52 -8.6 54.5 -5.6 V5.6 Q52 8.6 40 8.4 L2 6 Z");
    clear(shell); if (night) { g.lineWidth = 1.05 * L; g.stroke(shell); } else g.fill(shell);
    g.save(); if (!night) g.globalCompositeOperation = "destination-out";
    for (const y of [-2.8, 2.8]) { g.beginPath(); g.arc(16, y, 1.5, 0, TURN); g.fill(); }
    g.fillRect(43, -3.4, 8.5, 6.8);
    g.lineWidth = 0.9; g.beginPath(); g.moveTo(6, -4.1); g.lineTo(39, -6.1); g.stroke();
    g.restore();
    g.lineWidth = 1.5 * L; g.beginPath(); g.moveTo(41, -8.4); g.bezierCurveTo(46, -16, 53, -18.5, 60, -18); g.stroke();
    g.restore();
    return c;
  }

  /* ---- the journey: the part's own picture, where everything stands as it does there. By day it goes from paper in the
     morning to nearly solid ink in the evening */
  function trip({ trip: source }, { w, h, real, night }) {
    const swap = (from, to) => { if (!source.includes(from)) throw new Error(`the journey has changed: ${from}`); source = source.replace(from, to); };
    swap('deep.addColorStop(1, "rgb(6 10 26 / 0.66)");', 'deep.addColorStop(1, "rgb(6 10 26 / 0)");');
    swap("  c.save();\n  for (const d of lights) {", "  seen = { lights, clouds, y0, h };\n  c.save();\n  for (const d of lights) {");
    // no words on it, and no room kept for them
    swap("const quiet = [...names, ...hours];", "const quiet = [];");
    swap("  for (const [list, colour] of [[waits,", "  for (const [list, colour] of [] && [[waits,");
    // the moon's edge is a line like any other: thin, and in full ink
    swap("    c.strokeStyle = pale(0.5);\n    c.lineWidth = 0.9;", "    c.strokeStyle = INK;\n    c.lineWidth = 0.75;");
    swap("    c.strokeStyle = pale(0.85);\n    c.lineWidth = 7;", "    c.strokeStyle = PAPER;\n    c.lineWidth = 10;");
    const draw = new Function("out", "W", "H", "K", "NIGHT", "clamp01", `
      var seen = null, body = 0, inSky = false;
      ${source}
      var PAPER = NIGHT ? "#000" : "#fff", INK = NIGHT ? "#fff" : "#000";
      // ink where a line lies on the paper, and paper where it lies on something drawn in ink. By night all light is light
      pale = (a) => (NIGHT || body ? "rgb(255 255 255 / " + a + ")" : "rgb(0 0 0 / " + a + ")");
      WARM = "#fff"; BLUE = "#000";
      shades = () => (NIGHT ? [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]] : [[255, 255, 255], [255, 255, 255], [255, 255, 255], [255, 255, 255], [0, 0, 0]]);
      const held = (f, as) => (...a) => { body++; f(...as(a)); body--; };
      for (const k of Object.keys(DRAW)) DRAW[k] = held(DRAW[k], (a) => { if (!NIGHT) a[5] = 0.46; else a[5] = mix(0.3, 0.9, a[5]); return a; });
      house = held(house, (a) => { if (!NIGHT) a[4] = 0.46; a[6] = 1; return a; });
      you = held(you, (a) => a);
      const day = new Date(2027, 2, 12), hour = (t) => (t.getTime() - day.getTime()) / 36e5;
      const ends = SAMPLE_LEGS.flatMap((l) => [l.arrives, ...(l.later ?? []).map((o) => o.arrives)].map(hour)), start = hour(SAMPLE_LEGS[0].leaves), end = Math.max(...ends);
      const from = Math.min(start - (end - start) * 0.075, hour(EARLIER.leaves) - 0.2), to = end + (end - from) * 0.104, sun = sunOn(day);
      const o = { rides: SAMPLE_LEGS.map((l) => ({ by: l.by, from: "", to: "" })), from, to, sun, moon: moonTonight(SAMPLE_LEGS[0].leaves), words: [186, 110] };
      const now = {};
      SAMPLE_LEGS.forEach((l, i) => Object.assign(now, { ["a" + i]: hour(l.leaves), ["b" + i]: hour(l.arrives), ["p" + i]: hour(l.leaves), ["q" + i]: hour(l.arrives), ["g" + i]: 0, ["l" + i]: 0, ["t" + i]: 0 }));
      const T = (x) => light(from + (x / W) * (to - from), sun);
      const cut = rule, wasSky = skyOf;
      skyOf = (...a) => { inSky = true; const r = wasSky(...a); inSky = false; return r; };
      // by day the stars are left in the paper, further down
      const wasDot = dot;
      dot = (...a) => { if (NIGHT || !inSky) wasDot(...a); };
      // it runs out to nothing at the edges, no two lines at the same place
      const run = (x, y, k) => smooth(-0.01, 0.13, x / W + 0.06 * (chance(k * 3.1) - 0.5)) * smooth(0.985, 0.8, x / W + 0.09 * (chance(k * 5.7) - 0.5)) * smooth(-0.02, 0.26, y / H) * smooth(1.03, 0.84, y / H);
      rule = (c, y, lit, k, p) => {
        const was = c.fillStyle;
        c.fillStyle = INK;
        if (p.step === 1.4) {
          // the moon: by day what is drawn of it is its dark side
          cut(c, y, (x, yy) => (NIGHT ? lit(x, yy) * 1.1 : 0.72 * (1 - lit(x, yy))), k, p);
        } else if (inSky) {
          const shade = (x, yy) => {
            const t = T(x), dark = 1 - smooth(0.12, 0.92, t), v = yy / seen.y0;
            let l = NIGHT ? 0.05 + 0.3 * t * smooth(0.1, 0.95, v) : mix(0.04 + 0.11 * v, 0.7 - 0.3 * smooth(0.4, 1, v), dark);
            for (const d of seen.lights) {
              const off = Math.max(0, Math.hypot(x - d.x, yy - d.y) - d.r);
              if (d.moon) l = NIGHT ? l + 0.7 * Math.exp(-off / (d.r * 0.62)) : l * mix(0.16, 1, smooth(0, d.r * 2.1, off));
              else l += (NIGHT ? 0.72 : 0.5) * Math.exp(-off / (d.r * 1.25));
            }
            for (const q of seen.clouds) {
              const m = smooth(0.42, 0.72, Math.exp(-(((x - q.x) / q.r) ** 2) - ((yy - q.y + Math.cos((x - q.x) / (q.r * 0.34)) * q.r * 0.045) / (q.r * 0.17)) ** 2));
              l = NIGHT ? Math.max(l, 0.9 * m) : l * (1 - 0.97 * m);
            }
            return l * run(x, yy, k);
          };
          cut(c, y, shade, k, p);
        } else
          cut(c, y, (x, yy) => {
            const l = lit(x, yy);
            if (l <= 0) return 0;
            const t = T(x), low = yy > seen.y0, edge = run(x, yy, k);
            if (NIGHT) return l * 1.15 * edge;
            // the land and the sea by day: pale in the morning, and dark when it is
            const water = low ? 0.55 + 0.45 * Math.sin(x * 0.19 + k * 4.7 + Math.sin(x * 0.05 + k) * 2.4) : 1;
            return mix(0.16, 0.66, 1 - smooth(0.1, 0.9, t)) * (low ? mix(1, 0.55, (yy - seen.y0) / (H - seen.y0)) : 1) * mix(0.62, 1, water) * edge;
          }, k, p);
        c.fillStyle = was;
      };
      const c = out.getContext("2d");
      c.fillStyle = PAPER; c.fillRect(0, 0, out.width, out.height);
      c.setTransform(K, 0, 0, K, 0, 0);
      c.canvas.style.fontFamily = "sans-serif";
      journey(c, W, H, now, o, { current: null });
      if (!NIGHT) {
        // the stars are left in the paper
        c.fillStyle = PAPER;
        for (let i = 0; i < 90; i++) {
          const x = chance(i) * W, y = chance(i + 90) * seen.y0 * 0.72, a = 1 - smooth(0.02, 0.24, T(x));
          if (a < 0.4 || seen.lights.some((d) => Math.hypot(x - d.x, y - d.y) < d.r * 2.4) || x > W * 0.95) continue;
          c.beginPath(); c.arc(x, y, 0.7 + chance(i + 180) * 0.75, 0, 7); c.fill();
        }
        for (const d of seen.lights) if (!d.moon) { c.fillStyle = PAPER; c.beginPath(); c.arc(d.x, d.y, d.r + 3, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.stroke(); }
      }
    `);
    const c = sheet(w * real, h * real);
    draw(c, w, h, real, night, clamp);
    const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    return plot(c.width, c.height, (x, y) => { const v = data[(Math.floor(y) * c.width + Math.floor(x)) * 4] / 255; return night ? v : 1 - v; });
  }

  return { globe, weather, turntable, trip };
}

/* ------------------------------------------------------------------ and filed */

const light = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), screen = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const pale = (hex) => [0.21, 0.72, 0.07].reduce((n, k, i) => n + (k * parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)) / 255, 0);
/** For how much of a pixel is covered, how strong the ink has to be there for that share of the light. */
const evenly = ([ink, paper]) => { const [i, p] = [pale(ink), pale(paper)]; return Uint8Array.from({ length: 256 }, (_, n) => Math.round((255 * (screen(light(p) + (light(i) - light(p)) * (n / 255)) - p)) / (i - p))); };

const browser = await chromium.launch();
/** A page of the site, for its typeface; and for the timers, which are photographed as they stand. */
const open = async (at, o = {}) => { const page = await (await browser.newContext({ viewport: { width: 1000, height: 900 }, locale: "en-GB", timezoneId: "Europe/London", reducedMotion: "reduce", ...o })).newPage(); await page.goto(site + at, { waitUntil: "load" }); await page.evaluate(() => document.fonts.ready); return page; };
const page = await open("/preview/turntable");
await page.addScriptTag({ content: `window.bench = (${bench})();` });
parts.family = await page.evaluate(() => getComputedStyle(document.querySelector(".moon-turntable")).fontFamily);

/** The sand timers in the model picker, in one ink, without their words. */
async function timers({ w, real, night }) {
  const [ink, paper] = INK[night ? "night" : "day"];
  const p = await open("/preview/model-picker?state=bare", { deviceScaleFactor: real });
  // the pale grains are pale for being small: there is only one ink
  await p.evaluate((ink) => { const c = CanvasRenderingContext2D.prototype, arc = c.arc; c.arc = function (x, y, r, ...a) { const pale = this.fillStyle === "#010203"; if (pale) this.fillStyle = ink; return arc.call(this, x, y, pale ? r * 0.58 : r, ...a); }; }, ink);
  await p.addStyleTag({ content: `:root { --foreground: ${ink} !important; --card: ${paper} !important; --background: ${paper} !important; --brand: ${ink} !important; --primary: ${ink} !important; --moon-live: ${ink} !important; --muted-foreground: ${ink} !important; } html, body, body * { background: none !important; } html { background: ${paper} !important; }
    .moon-model { width: ${w}px !important; } .moon-model-ticket, .moon-model-title, .moon-model-foot { visibility: hidden; } .moon-model-picture { border-bottom-color: ${ink} !important; } .moon-model-picture::after { display: none; } .moon-sand-grains { text-decoration-color: rgb(1 2 3) !important; } nextjs-portal { display: none; }` });
  await p.evaluate((dark) => { document.documentElement.classList.toggle("dark", dark); document.querySelector(".moon-model").style.width = "300px"; }, night);
  await p.waitForTimeout(100);
  await p.evaluate(() => { document.querySelector(".moon-model").style.width = ""; dispatchEvent(new Event("resize")); });
  await p.waitForTimeout(1500);
  const box = await p.evaluate(() => { const a = document.querySelector(".moon-model").getBoundingClientRect(), b = document.querySelector(".moon-model-picture").getBoundingClientRect(); return { x: a.x, y: a.y, width: a.width, height: Math.ceil(b.bottom - a.y) + 1 }; });
  const shot = await p.screenshot({ clip: box });
  await p.context().close();
  const { data, info } = await sharp(shot).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
  const [i, q] = [pale(ink) * 255, pale(paper) * 255], out = Buffer.alloc(info.width * info.height * 4);
  for (let n = 0; n < info.width * info.height; n++) out[n * 4 + 3] = Math.max(0, Math.min(255, Math.round((255 * (q - data[n * info.channels])) / (q - i))));
  return { raw: out, width: info.width, height: info.height, tall: box.height };
}

for (const name of names) for (const night of [false, true]) for (const [suffix, where, real] of [["", "page", 2], ["-plain", "page", 1], ["-small", "phone", 3]]) {
  if (!SIZES[name][where]) continue;
  const [w, h] = SIZES[name][where];
  let raw, width, height, tall = h;
  if (name === "model-picker") ({ raw, width, height, tall } = await timers({ w, real, night }));
  else {
    const url = await page.evaluate(async ([n, p, o]) => (await window.bench[n](p, o)).toDataURL("image/png"), [name, parts, { w, h, real, night }]);
    const { data, info } = await sharp(Buffer.from(url.split(",")[1], "base64")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const even = evenly(INK[night ? "night" : "day"]);
    for (let i = 3; i < data.length; i += 4) { data[i - 3] = data[i - 2] = data[i - 1] = 0; data[i] = even[data[i]]; }
    [raw, width, height] = [data, info.width, info.height];
  }
  const file = `drawn-${name}${suffix}${night ? "-night" : ""}`, made = sharp(raw, { raw: { width, height, channels: 4 } });
  if (png) {
    const on = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), [ink, paper] = INK[night ? "night" : "day"].map(on), flat = Buffer.alloc(width * height * 3);
    for (let i = 0; i < width * height; i++) for (let c = 0; c < 3; c++) flat[i * 3 + c] = paper[c] + ((ink[c] - paper[c]) * raw[i * 4 + 3]) / 255;
    await sharp(flat, { raw: { width, height, channels: 3 } }).png().toFile(path.join(png, `${file}.png`));
  }
  const { size } = await made.avif({ quality: 42, effort: 6 }).toFile(path.join(root, `public/art/${file}.avif`));
  console.log(file, `${width} × ${height}`, `(${w} × ${tall})`, `${(size / 1024).toFixed(0)} KB`);
}
await browser.close();
