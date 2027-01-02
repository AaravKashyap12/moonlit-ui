/*
 * The engravings of parts on the first screen: public/art/plate-*.avif.
 *
 *   node tools/art/plates.mjs [globe weather turntable quay seats dial] [--png dir]
 *
 * Each is the part itself, set down in ink at the size and in the place it has when it is live, so that one can turn
 * into the other. There is only ink in the file, and nothing where the paper is: the page gives it its colour, which is
 * how one drawing does for light and for dark. Tone is only ever how wide a line is.
 *
 * Each is cut twice. By day the lines are the shade; by night they are the light, so the moon is solid and the hare is
 * left dark. Turning the one over would have made a black moon.
 *
 * It draws in Chromium. The globe's coast, the landscape's shader and the record's measurements are read from the parts.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "../..");
const require = createRequire(path.join(root, "package.json"));
const { chromium } = require("@playwright/test");
const sharp = require("sharp");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const args = process.argv.slice(2);
const pngAt = args.indexOf("--png");
const png = pngAt >= 0 ? args[pngAt + 1] : null;
const names = args.filter((a, i) => !a.startsWith("--") && (pngAt < 0 || i !== pngAt + 1));

/** What the drawings take from the parts they are of. */
const parts = {
  land: read("registry/moonlit/globe.tsx").match(/const LAND = "([^"]+)"/)[1],
  weather: read("registry/moonlit/weather.tsx").match(/const FRAGMENT = `([\s\S]+?)`;/)[1],
  tree: read("registry/moonlit/weather.tsx").match(/function growTree\(\) \{([\s\S]+?)\n\}\n/)[1].replace(/: (number|boolean)/g, "").replace("getContext(\"2d\")!", "getContext(\"2d\")"),
  quay: `data:image/avif;base64,${fs.readFileSync(path.join(root, "site/art/quay-large.avif")).toString("base64")}`,
};

/** Read off the seat plan where it stands 440 wide: across, down, and what it costs (3, 2, 1, or 0 when it is taken). */
const SEATS = [[124.3,312.5,2],[145.3,316.6,2],[166.5,319.7,2],[187.9,321.7,0],[209.3,322.8,0],[230.7,322.8,2],[252.1,321.7,2],[273.5,319.7,2],[294.7,316.6,0],[315.7,312.5,2],[84.3,333.9,2],[105,339.5,2],[125.9,344.3,2],[166.5,350.6,2],[187.9,352.5,0],[209.3,353.5,0],[230.7,353.5,0],[252.1,352.5,0],[273.5,350.6,2],[314,344.3,2],[335,339.5,2],[355.7,333.9,0],[63.6,359.7,0],[84.1,365.8,0],[104.9,371.1,3],[125.9,375.5,3],[166.5,381.5,3],[187.9,383.3,0],[209.3,384.2,0],[230.7,384.2,0],[252.1,383.3,0],[273.5,381.5,3],[314.1,375.5,3],[335.1,371.1,3],[355.9,365.8,3],[376.4,359.7,3],[63.3,391.8,3],[83.9,397.6,3],[104.8,402.6,0],[125.8,406.8,0],[166.5,412.4,0],[187.9,414.1,0],[209.3,415,3],[230.7,415,3],[252.1,414.1,0],[273.5,412.4,0],[314.2,406.8,3],[335.2,402.6,3],[356.1,397.6,3],[376.7,391.8,0],[42.6,417.4,3],[63.1,423.7,3],[83.8,429.3,3],[104.7,434,3],[145.2,440.8,0],[166.5,443.3,0],[187.9,444.9,3],[209.3,445.7,3],[230.7,445.7,3],[252.1,444.9,0],[273.5,443.3,0],[294.8,440.8,0],[335.3,434,0],[356.2,429.3,3],[376.9,423.7,3],[397.4,417.4,3],[42.3,449.6,0],[62.8,455.6,0],[83.6,460.8,3],[104.6,465.3,3],[145.2,471.8,3],[166.5,474.1,3],[187.9,475.7,0],[209.3,476.4,0],[230.7,476.4,3],[252.1,475.7,3],[273.5,474.1,3],[294.8,471.8,0],[335.4,465.3,3],[356.3,460.8,3],[377.1,455.6,3],[397.7,449.6,3],[42,481.6,2],[62.7,487.3,2],[83.5,492.3,2],[104.5,496.6,2],[145.1,502.8,2],[166.5,505,0],[187.8,506.4,0],[209.3,507.1,0],[230.7,507.1,0],[252.1,506.4,0],[273.5,505,0],[294.8,502.8,2],[335.5,496.6,2],[356.5,492.3,2],[377.3,487.3,2],[398,481.6,2],[41.8,513.5,1],[62.5,519,1],[83.4,523.7,0],[104.5,527.8,0],[145.1,533.7,1],[166.5,535.8,1],[187.8,537.2,1],[209.3,537.9,1],[230.7,537.9,0],[252.1,537.2,0],[273.5,535.8,1],[294.9,533.7,1],[335.5,527.8,1],[356.6,523.7,1],[377.5,519,1],[398.2,513.5,1]];
parts.seats = SEATS;

/* ------------------------------------------------------------------ in the browser */

function bench() {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  const TURN = Math.PI * 2;
  /** The same few accidents every time. */
  const chance = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const waver = (x, k) => Math.sin(x * 0.011 + k * 1.7) * 0.5 + Math.sin(x * 0.027 + k * 0.9) * 0.3 + Math.sin(x * 0.071 + k * 2.3) * 0.2;
  const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
  /** Ink worked out a pixel at a time: `at` gives 0 for paper and 1 for ink. */
  const plot = (w, h, at) => {
    const c = sheet(w, h), g = c.getContext("2d"), im = g.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) im.data[(y * c.width + x) * 4 + 3] = 255 * clamp(at(x + 0.5, y + 0.5));
    g.putImageData(im, 0, 0);
    return c;
  };

  /* ---- the globe. 510 wide in a part that is 520, and it reaches to 1 / 1.09 of that */
  function globe({ land }, k, night) {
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
    const size = 468 * k, R = size / 2 - 1.5 * k, RINGS = 78, rad = Math.PI / 180;
    const [cv, sv, cl, sl] = [Math.cos(20 * rad), Math.sin(20 * rad), Math.cos(14 * rad), Math.sin(14 * rad)];
    const L = [-0.52, 0.5, 0.69];
    const look = (x, y) => {
      const px = (x - size / 2) / R, py = -(y - size / 2) / R, r2 = px * px + py * py;
      if (r2 >= 1) return null;
      const z = Math.sqrt(1 - r2), ay = cv * py + sv * z, az = -sv * py + cv * z;
      const lat = Math.asin(clamp(ay, -1, 1)), lon = Math.atan2(cl * px + sl * az, -sl * px + cl * az);
      return { lat, lon, z, r: Math.sqrt(r2), lit: px * L[0] + py * L[1] + z * L[2], ring: (lat / Math.PI) * RINGS + 0.035 * Math.sin(lon * 34) + 0.03 * Math.sin(lon * 83 + lat * 9) };
    };
    return plot(size, size, (x, y) => {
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
  function weather({ weather: source, tree }, k, night) {
    const w = 550, h = 343.75, c = sheet(w * k, h * k), gl = c.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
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
    gl.uniform3f(u("sun"), A * 0.55, 0.27, 0.62); gl.uniform3f(u("moon"), -2, 3, 0.5);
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

  /* ---- the record player, 450 by 350 in its own measure: on the page it is 550 wide */
  function turntable(_, k, night) {
    const u = (550 / 450) * k, c = sheet(450 * u, 350 * u), g = c.getContext("2d");
    g.scale(u, u);
    g.fillStyle = g.strokeStyle = "#000";
    const S = [172, 175], P = [372, 95], L = 1 / (550 / 450); // one page pixel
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
    g.textAlign = "center"; g.font = "620 7.6px Inter, sans-serif"; g.fillText("The Long Table", X(50), Y(63.4));
    g.font = "500 4.1px Inter, sans-serif"; g.fillText("Ada Okafor · Side A · 33⅓", X(50), Y(69.6));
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

  /** A photograph or a painting, in level lines as wide as it is dark there, with its edges drawn. */
  async function picture(src, w, h, k, { gap, tone, edge, soft = 1 }) {
    const im = new Image(); im.src = src; await im.decode();
    const c = sheet(w * k, h * k), g = c.getContext("2d", { willReadFrequently: true });
    g.filter = `blur(${0.25 * k}px)`; g.drawImage(im, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, lum = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) lum[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255;
    const at = (x, y) => lum[clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1)];
    return plot(W, H, (x, y) => {
      const [i, j] = [x - 0.5, y - 0.5];
      const row = y / (gap * k) + waver(x / k, Math.floor(y / (gap * k))) * 0.09, f = Math.abs(row - Math.floor(row) - 0.5) * 2;
      const wide = tone((at(i, j) + at(i - k, j) + at(i + k, j)) / 3, x / W, y / H);
      let a = clamp((wide - f) * gap * k * 0.5 / soft + 0.5) * smooth(0.03, 0.09, wide);
      const e = 0.55 * k, slope = Math.hypot(at(i + e, j) - at(i - e, j), at(i, j + e) - at(i, j - e));
      a = Math.max(a, smooth(edge, edge * 1.7, slope) * smooth(0.08, 0.25, wide + 0.1));
      return a;
    });
  }
  /* ---- the quay, and the glass lying on it. 630 by 420 */
  async function quay({ quay: src }, k, night) {
    const W = 630, H = 420, G = { x: 284.8, y: 213.4, r: 105 }, inner = G.r - 9;
    const wall = (l, lo, hi) => clamp((hi - l) / (hi - lo));
    // the evening comes down from the top; the houses are paler than it, and the water is darker than both
    const flat = await picture(src, W, H, k, {
      gap: 3.5, edge: 0.085,
      tone: (l, x, y) => {
        const run = smooth(0.01, 0.16, x) * smooth(0.99, 0.84, x);
        const sky = smooth(0.315, 0.27, y), water = smooth(0.64, 0.66, y);
        const tone = mix(mix(0.62 * wall(l, 0.12, 0.72), 0.17 + 0.25 * smooth(0, 0.3, y) + 0.2 * wall(l, 0.05, 0.3), sky), 0.8 * wall(l, 0.05, 0.66) * smooth(1.02, 0.8, y) , water);
        if (night) return mix(-0.1, mix(mix(0.05 + 1.02 * wall(1 - l, 0.1, 0.86), 0.06 + 0.16 * smooth(0, 0.3, y), sky), 0.03 + 0.95 * wall(1 - l, 0.2, 0.9) * smooth(1.02, 0.8, y), water), run * (sky > 0.5 ? smooth(-0.02, 0.2, y) : 1));
        return mix(-0.1, tone, run * (sky > 0.5 ? smooth(-0.02, 0.2, y) : 1));
      },
    });
    const im = new Image(); im.src = src; await im.decode();
    // what the glass shows: three times larger, and bent towards its edge
    const big = sheet(inner * 2 * k, inner * 2 * k), b = big.getContext("2d", { willReadFrequently: true }), full = sheet(im.naturalWidth, im.naturalHeight), f = full.getContext("2d", { willReadFrequently: true });
    f.drawImage(im, 0, 0);
    const px = f.getImageData(0, 0, full.width, full.height).data, n = big.width, out = b.createImageData(n, n), per = full.width / W;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x / n) * 2 - 1, v = (y / n) * 2 - 1, r = Math.hypot(u, v), bend = (0.86 + 0.34 * r ** 3) / 3;
      const X = clamp(Math.round((G.x + u * inner * bend) * per), 0, full.width - 1), Y = clamp(Math.round((G.y + v * inner * bend) * per), 0, full.height - 1);
      for (let q = 0; q < 4; q++) out.data[(y * n + x) * 4 + q] = px[(Y * full.width + X) * 4 + q];
    }
    b.putImageData(out, 0, 0);
    const seen = await picture(big.toDataURL(), inner * 2, inner * 2, k, { gap: 3.5, edge: 0.1, tone: (l, x, y) => night ? 0.05 + 1.02 * wall(1 - l, 0.1, 0.86) : 0.7 * wall(l, 0.1, 0.72) + 0.3 * smooth(0.78, 1, Math.hypot(x * 2 - 1, y * 2 - 1)) });
    const g = flat.getContext("2d");
    const disc = (r, how) => { g.beginPath(); g.arc(G.x * k, G.y * k, r * k, 0, TURN); how(); };
    g.save(); g.globalCompositeOperation = "destination-out"; disc(G.r + 2.2, () => g.fill()); g.restore();
    // its ring: black, with the ribs of the grip let in where the light is
    if (night) for (const r of [G.r - 0.5, inner + 0.5]) disc(r, () => { g.lineWidth = 0.9 * k; g.stroke(); });
    else disc(G.r - 4.6, () => { g.lineWidth = 9 * k; g.stroke(); });
    g.save(); g.globalCompositeOperation = night ? "source-over" : "destination-out";
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * TURN, lit = Math.max(0, Math.cos(a + 2.25)) ** 1.6 + 0.35 * Math.max(0, Math.cos(a - 0.9)) ** 4;
      if (lit < 0.08) continue;
      g.lineWidth = (0.5 + 1.5 * lit) * k; g.beginPath(); g.moveTo((G.x + Math.cos(a) * (G.r - 4.4)) * k, (G.y + Math.sin(a) * (G.r - 4.4)) * k); g.lineTo((G.x + Math.cos(a) * (G.r - 0.9)) * k, (G.y + Math.sin(a) * (G.r - 0.9)) * k); g.stroke();
    }
    g.globalCompositeOperation = "destination-out"; disc(inner - (night ? 0.4 : 0), () => g.fill());
    g.restore();
    g.save(); disc(inner, () => g.clip());
    g.drawImage(seen, (G.x - inner) * k, (G.y - inner) * k);
    // the ruler at the foot of it
    const top = G.y + inner * 0.56;
    g.globalCompositeOperation = "destination-out"; g.fillRect((G.x - inner) * k, top * k, inner * 2 * k, inner * k); g.globalCompositeOperation = "source-over";
    g.fillRect((G.x - inner) * k, top * k, inner * 2 * k, 0.9 * k);
    for (let i = -5; i <= 5; i++) g.fillRect((G.x + i * 15.75 - 0.45) * k, top * k, 0.9 * k, (i % 2 ? 9 : 5) * k);
    g.font = `540 ${10.5 * k}px Inter, sans-serif`; g.textAlign = "center";
    for (const [i, t] of [[-3, "0"], [-1, "10"], [1, "20"], [3, "30 mm"]]) g.fillText(t, (G.x + i * 15.75) * k, (top + 20) * k);
    g.restore();
    return flat;
  }

  const HARE = "M16 118C8 116 6 106 12 102C10 101 9 97 13 95C17 76 28 63 43 57C50 54 54 49 55 43C52 36 55 28 63 26C71 24 78 28 83 35C87 38 87 42 82 44C77 46 73 46 70 49C74 57 74 68 71 79C71 92 72 102 74 109C80 109 87 112 88 118ZM60 29C51 20 45 3 48 -14C57 -9 66 9 66 26C65 29 62 30 60 29ZM66 27C60 15 60 -3 66 -17C73 -8 75 12 70 27Z";

  /* ---- the theatre: the stage as it is from row E, and every seat in the house. 440 wide, and 582 down to the prices */
  function seats({ seats: all }, k, night) {
    const c = sheet(440 * k, 552 * k), g = c.getContext("2d");
    g.scale(k, k);
    const X = 5, Y = 5;
    g.translate(X, Y);
    const rub = (how) => { g.save(); g.globalCompositeOperation = "destination-out"; how(); g.restore(); };
    const level = (x0, x1, y0, y1, gap, wide, n = 0) => {
      for (let y = y0 + gap / 2, i = n; y < y1; y += gap, i++) {
        let on = [];
        const cut = () => { if (on.length > 1) { g.beginPath(); on.forEach(([x, t], j) => g[j ? "lineTo" : "moveTo"](x, y - t / 2)); for (let j = on.length - 1; j >= 0; j--) g.lineTo(on[j][0], y + on[j][1] / 2); g.fill(); } on = []; };
        for (let x = x0; x <= x1; x += 1.5) { const t = wide(x, y + waver(x * 3, i) * 0.4) * gap; if (t < 0.12) { if (on.length) { on.push([x, 0]); cut(); } } else { if (!on.length && x > x0) on.push([x - 1.5, 0]); on.push([x, t]); } }
        cut();
      }
    };
    // the back of the stage: a moon, two hills and a hare
    const M = { x: 249, y: 66.5, r: 19.5 };
    g.save(); g.beginPath(); g.rect(129, 6, 175, 142); g.clip();
    level(129, 304, 6, 142, 3.3, (x, y) => { const d = Math.hypot(x - M.x, y - M.y); return d < M.r + 2.6 ? 0 : 0.14 + 0.62 * Math.exp(-(d - M.r) / 34); });
    g.lineWidth = 0.8; g.beginPath(); g.arc(M.x, M.y, M.r, 0, TURN); g[night ? "fill" : "stroke"]();
    const far = (x) => 127 - 17 * Math.exp(-(((x - 255) / 46) ** 2)) + 3 * Math.sin(x / 21), near = (x) => 134 - 9 * Math.exp(-(((x - 176) / 50) ** 2));
    for (const [ridge, t, off] of [[far, 0.34, 0], [near, 0.5, 40]]) {
      rub(() => { g.beginPath(); g.moveTo(120, 160); for (let x = 120; x <= 312; x += 3) g.lineTo(x, ridge(x) - 1.2); g.lineTo(312, 160); g.fill(); });
      for (let i = 0; i < 9; i++) { g.lineWidth = Math.max(0.35, t * 2.9 * (1 - i * 0.07)); g.beginPath(); for (let x = 128; x <= 306; x += 3) g[x === 128 ? "moveTo" : "lineTo"](x, ridge(x) + 0.6 + i * 3 * (1 + i * 0.05) + waver(x * 4, i + off) * 0.5); g.stroke(); }
    }
    g.restore();
    // the boards, running away from us
    rub(() => g.fillRect(70, 142, 292, 12));
    for (let y = 143.4, i = 0; y < 153; y += 2.3 + i * 0.5, i++) { g.lineWidth = 0.5 + i * 0.14; g.beginPath(); g.moveTo(88 - i * 6, y); g.lineTo(344 + i * 6, y); g.stroke(); }
    g.save(); g.translate(174, 91.5); g.scale(0.425, 0.425);
    const hare = new Path2D(HARE); rub(() => { g.lineWidth = 6; g.stroke(hare); g.fill(hare); }); if (!night) g.fill(hare); else { g.lineWidth = 2.2; g.stroke(new Path2D("M64 26C71 24 78 28 83 35C87 38 87 42 82 44C77 46 73 46 70 49C74 57 74 68 71 79")); g.stroke(new Path2D("M66 -17C73 -8 75 12 70 27")); } g.restore();
    // the curtains. A fold is lines set close where it turns away, and none where it comes towards us
    const drape = (a0, b0, a1, b1, folds, seed) => {
      const n = Math.round(Math.abs(b0 - a0) / 2.35);
      for (let i = 0; i <= n; i++) {
        const t = i / n, turn = Math.sin(t * folds * TURN + seed), w = night ? 0.08 + 0.5 * clamp(0.5 - 0.5 * turn) ** 1.6 : clamp(0.5 + 0.5 * turn) ** 1.3;
        if (w < 0.07) continue;
        g.lineWidth = 0.3 + 2 * w; g.beginPath();
        const top = mix(a0, b0, t), foot = mix(a1, b1, t);
        g.moveTo(top, 6); g.bezierCurveTo(top, 60, mix(top, foot, 0.35) + turn * 1.4, 96, foot, 149 + Math.cos(t * folds * TURN) * 0.9); g.stroke();
      }
    };
    rub(() => { g.fillRect(36, 0, 93, 152); g.fillRect(304, 0, 92, 152); });
    drape(42, 88, 38, 81, 4.5, 0.4); drape(86, 129, 81, 128, 2.5, 2.2);
    drape(345, 391, 350, 395, 4.5, 2.6); drape(304, 347, 305, 350, 2.5, 0.2);
    g.lineWidth = 0.9;
    for (const [a, b] of [[41, 37], [392, 396], [129, 128], [304, 305]]) { g.beginPath(); g.moveTo(a, 4); g.bezierCurveTo(a, 60, mix(a, b, 0.4), 100, b, 150); g.stroke(); }
    // the swags along the top
    for (let i = 0; i < 9; i++) {
      const x0 = 41 + i * 39, x1 = x0 + 39, m = (x0 + x1) / 2, swag = new Path2D(`M${x0} 0V4Q${m} 21 ${x1} 4V0Z`);
      rub(() => { g.lineWidth = 2; g.fill(swag); g.stroke(swag); });
      for (let j = 0; j < 5; j++) { g.lineWidth = night ? 0.5 + 0.2 * (4 - j) : 0.5 + 0.42 * j; g.beginPath(); g.moveTo(x0 + 1, 1 + j * 0.5); g.quadraticCurveTo(m, 2 + j * 4.3, x1 - 1, 1 + j * 0.5); g.stroke(); }
      g.lineWidth = 1; g.beginPath(); g.moveTo(x0, 4); g.quadraticCurveTo(m, 21, x1, 4); g.stroke();
    }
    // the front of the stage, with its lamps
    rub(() => g.fillRect(20, 152.6, 392, 54));
    g.fillRect(24, 152.4, 384, 1.3);
    level(26, 406, 154, 190, 3.1, (x, y) => 0.42 * smooth(0, 60, x - 20) * smooth(0, 60, 412 - x) * smooth(194, 158, y));
    for (let i = 0; i < 11; i++) { const x = 62 + i * 30.8; rub(() => { g.beginPath(); g.arc(x, 152.4, 5, 0, TURN); g.fill(); }); g.lineWidth = 0.9; g.beginPath(); g.arc(x, 152.6, 2.6, Math.PI, 0); g.closePath(); g[night ? "fill" : "stroke"](); }
    // whoever is in front
    for (const [x, y, s] of [[142, 174, 0.72], [190, 176, 0.74], [251, 177, 0.72], [311, 177, 0.74], [380, 181, 0.74], [66, 168, 1.18], [120, 172, 0.95], [171, 169, 1.16], [272, 169, 1.22], [361, 169, 1.16]]) {
      const head = new Path2D(`M${x - 15 * s} ${y}a${15 * s} ${18 * s} 0 1 1 ${30 * s} 0c0 ${9 * s} ${-4 * s} ${17 * s} ${-7 * s} ${21 * s}c0 ${7 * s} ${6 * s} ${9 * s} ${18 * s} ${13 * s}V207H${x - 26 * s}V${y + 34 * s}c${12 * s} ${-4 * s} ${18 * s} ${-6 * s} ${18 * s} ${-13 * s}c${-3 * s} ${-4 * s} ${-7 * s} ${-12 * s} ${-7 * s} ${-21 * s}Z`);
      rub(() => { g.lineWidth = 2.6; g.stroke(head); g.fill(head); });
      if (night) { g.lineWidth = 0.95; g.beginPath(); g.ellipse(x, y, 14.6 * s, 17.6 * s, 0, -2.75, -0.38); g.stroke(); continue; }
      g.fill(head);
      rub(() => { g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, 12.6 * s, 15.6 * s, 0, -2.5, -0.5); g.stroke(); });
    }
    rub(() => g.fillRect(-5, 206, 440, 20));

    // the house
    g.translate(-X, -Y);
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(93, 274.8); g.quadraticCurveTo(220, 294.6, 347, 274.8); g.stroke();
    g.font = "560 11px Inter, sans-serif"; g.textAlign = "center"; g.fillText("Stage", 220, 265);
    const [cx, cz] = [220, -52]; // where the rows are struck from
    for (const [x, y, price] of all) {
      if (!price) { g.beginPath(); g.arc(x, y, 3.1, 0, TURN); g.fill(); continue; }
      g.save(); g.translate(x, y); g.rotate(-Math.atan2(x - cx, y - cz) * 0.52);
      const seat = new Path2D(); seat.roundRect(-8.6, -8.3, 17.2, 16.6, [4.6, 4.6, 6, 6]);
      g.save(); g.clip(seat);
      const t = [0, 0, 0.3, 0.72][price];
      if (t) for (let q = -8; q < 9; q += 2.7) g.fillRect(-9, q - (t * 2.7) / 2, 18, t * 2.7);
      g.restore(); g.lineWidth = 0.95; g.stroke(seat); g.restore();
    }
    return c;
  }

  /* ---- the dial, 98 across, standing at 32 */
  function dial(_, k, night) {
    const c = sheet(98 * k, 98 * k), g = c.getContext("2d");
    g.scale(k, k); g.translate(49, 49);
    const R = 46.5, from = -225, sweep = 270, now = 0.32;
    for (let i = 0; i <= 90; i++) {
      const q = i / 90, a = ((from + sweep * q) * Math.PI) / 180, on = q <= now;
      g.lineWidth = on ? 2.05 : 0.7; g.beginPath(); g.moveTo(Math.cos(a) * (R - 2.5), Math.sin(a) * (R - 2.5)); g.lineTo(Math.cos(a) * (R + (on ? 2.5 : 1.2)), Math.sin(a) * (R + (on ? 2.5 : 1.2))); g.stroke();
    }
    const r = 32.4, gap = 2.5;
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TURN); g.clip();
    for (let y = -r + gap / 2, i = 0; y < r; y += gap, i++) {
      const half = Math.sqrt(Math.max(0, r * r - y * y));
      g.beginPath();
      const t = (x) => { const d = (x * 0.42 + y * 0.9) / r, rim = smooth(0.8, 1, Math.hypot(x, y) / r); return night ? gap * clamp(0.62 * smooth(0.75, -0.95, d) + 0.05) : gap * clamp(0.04 + 0.62 * smooth(-0.35, 1, d) + 0.34 * rim * smooth(-0.6, 0.4, d)); };
      for (let x = -half; x <= half; x += 1.5) g[x === -half ? "moveTo" : "lineTo"](x, y - t(x) / 2);
      for (let x = half; x >= -half; x -= 1.5) g.lineTo(x, y + t(x) / 2);
      g.fill();
    }
    g.restore();
    g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, r, 0, TURN); g.stroke();
    g.rotate(((-135 + sweep * now) * Math.PI) / 180);
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.roundRect(-3.6, -28.8, 7.2, 15.6, 3.6); g.fill(); g.restore();
    g.beginPath(); g.roundRect(-1.9, -27.2, 3.8, 12.4, 1.9); g.fill();
    return c;
  }

  return { globe, weather, turntable, quay, seats, dial };
}

/* ------------------------------------------------------------------ and filed */

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<!doctype html><title>bench</title>");
await page.addScriptTag({ content: `window.bench = (${bench})();` });
const K = 2;
for (const name of names.length ? names : ["globe", "weather", "turntable", "quay", "seats", "dial"]) for (const night of [false, true]) {
  const t0 = Date.now();
  const url = await page.evaluate(async ([n, p, k, night]) => (await window.bench[n](p, k, night)).toDataURL("image/png"), [name, parts, K, night]);
  const buffer = Buffer.from(url.split(",")[1], "base64");
  if (png) await (night ? sharp(buffer).negate({ alpha: false }).tint("#d9dfee").flatten({ background: "#0a0b0e" }) : sharp(buffer).flatten({ background: "#fafafb" })).png().toFile(path.join(png, `plate-${name}${night ? "-night" : ""}.png`));
  const out = path.join(root, `public/art/plate-${name}${night ? "-night" : ""}.avif`);
  const { width, height, size } = await sharp(buffer).avif({ quality: 52, effort: 6, chromaSubsampling: "4:2:0" }).toFile(out);
  console.log(name, night ? "night" : "day", `${width} × ${height}`, `${(size / 1024).toFixed(0)} KB`, `${Date.now() - t0} ms`);
}
await browser.close();
