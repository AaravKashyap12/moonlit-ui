"use client";

import { useCallback, useEffect, useState } from "react";
import { chance, clamp, Engraving, grounds, mix, moonTonight, pale, rule, sky, smooth, WARM } from "./engrave";

/*
 * A street, engraved, at any hour: the sun and the moon go over it, lamps are lit and put out, and one house on it
 * is where the work is done. Its windows are lit while somebody is there, even by day.
 */

export type StreetProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The hour, from 0 to 24. */
  hour?: number;
  /** Somebody is at work. */
  open?: boolean;
  /** 0 is new, 0.5 is full, 1 is new again. Defaults to the moon tonight. */
  moon?: number;
  /** How long it takes to get from one hour to another, in ms. */
  duration?: number;
};

/** How light it is: 0 through the night, 1 in the day, and an hour or three between them. */
export function daylight(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  const ramp = (a: number, b: number) => clamp((h - a) / (b - a));
  return h < 13 ? ramp(5, 8.6) : 1 - ramp(17.2, 20.6);
}

type House = { x: number; w: number; top: number; roof: "gable" | "hip" | "flat"; pitch: number; floors: number; cols: number; grain: "level" | "upright"; tone: number; chimney: number; office?: boolean; seed: number };

/** The row of houses for a width, always the same ones for the same width. */
function row(w: number, u: number): House[] {
  const out: House[] = [];
  const kinds: [number, number, House["roof"], number, number, House["grain"]][] = [
    // width, height, roof, floors, windows across, which way its rules run
    [92, 120, "gable", 3, 3, "level"],
    [70, 96, "flat", 2, 2, "upright"],
    [104, 138, "hip", 3, 3, "level"],
    [66, 112, "gable", 3, 2, "upright"],
    [128, 118, "flat", 2, 4, "level"],
    [78, 134, "hip", 3, 2, "upright"],
    [88, 102, "gable", 2, 3, "level"],
    [74, 126, "flat", 3, 2, "upright"],
  ];
  let x = -26 * u;
  for (let i = 0; x < w; i++) {
    const [kw, kh, roof, floors, cols, grain] = kinds[(i + 1) % kinds.length];
    const wide = kw * u * (0.94 + 0.12 * chance(i + 11));
    out.push({ x, w: wide, top: kh * u, roof, pitch: (roof === "flat" ? 6 : 26 + 8 * chance(i + 3)) * u, floors, cols, grain, tone: 0.1 + 0.26 * chance(i * 3 + 5), chimney: chance(i + 71) < 0.72 ? 0.22 + 0.5 * chance(i + 72) : -1, seed: i * 40 + 7 });
    x += wide;
  }
  // the one nearest two thirds along is where the work is done
  const office = out.reduce((a, b) => (Math.abs(b.x + b.w / 2 - w * 0.62) < Math.abs(a.x + a.w / 2 - w * 0.62) ? b : a));
  Object.assign(office, { office: true, floors: 3, cols: 3, top: 144 * u, roof: "hip", pitch: 24 * u, grain: "level", tone: 0.2, chimney: -1 });
  return out;
}

/** How brightly a window is lit at an hour: up early, home at dusk, and to bed one after another. */
function lamp(id: number, hour: number) {
  const h = ((hour % 24) + 24) % 24;
  if (chance(id) < 0.16) return 0;
  const on = (a: number, b: number) => smooth(a - 0.08, a + 0.08, h) * (1 - smooth(b - 0.08, b + 0.08, h));
  const up = 6.2 + chance(id + 1) * 1.7;
  const home = 17.7 + chance(id + 2) * 2;
  const bed = 21.4 + chance(id + 3) * 2.3;
  // there is always one who is still up
  const late = chance(id + 4) > 0.955 ? Math.max(on(home, 24.2), on(-0.2, 2.6)) : 0;
  return Math.max(chance(id + 5) < 0.62 ? on(up, 7.9 + chance(id + 6) * 0.8) : 0, on(home, bed), late);
}

function street(ctx: CanvasRenderingContext2D, w: number, h: number, hour: number, open: number, phase: number) {
  const t = daylight(hour);
  const [, , far, near, dark] = grounds(t);
  const u = h / 290;
  const gap = clamp(3.7 * u, 3.1, 4.2);
  const at = (((hour % 24) + 24) % 24) / 24;
  const road = h * 0.865;
  const houses = row(w, u);

  /* the sun and the moon cross with the day, so whoever moves the hour is carrying them */
  const high = (from: number, to: number) => Math.sin(clamp((((hour % 24) + 24) % 24) - from, 0, to - from) / (to - from) * Math.PI);
  const day = high(5.6, 20.2);
  const night = at > 0.5 ? high(18.4, 33) : Math.sin(((((hour % 24) + 24) % 24) + 24 - 18.4) / 14.6 * Math.PI);
  const r = 34 * u;
  const sun = { x: at * w, y: mix(h * 0.72, h * 0.19, Math.pow(Math.max(0, day), 0.7)), r: r * 0.92, on: smooth(0.04, 0.16, day) };
  const moon = { x: at * w, y: mix(h * 0.7, h * 0.18, Math.pow(Math.max(0, night), 0.6)), r, on: smooth(0.05, 0.3, night) * (1 - smooth(0.35, 0.8, t)) };
  const light = sun.on > moon.on ? sun : moon;

  const roofs = (x: number) => {
    const b = houses.find((o) => x >= o.x && x < o.x + o.w);
    if (!b) return road;
    const k = (x - b.x) / b.w;
    const up = b.roof === "gable" ? 1 - Math.abs(k - 0.5) * 2 : b.roof === "hip" ? Math.min(1, Math.min(k, 1 - k) / 0.2) : 1;
    return road - b.top - b.pitch * up;
  };
  sky(ctx, w, h, { t, phase, gap, moon, sun, foot: road, until: (x) => roofs(x) - 1, stars: 90 });

  /* a hill of other houses, a long way behind */
  const ridge = (x: number) => road - (172 + 13 * Math.sin((x / w) * 5.2 + 1.1) + 4 * Math.sin((x / w) * 23)) * u;
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(-2, road);
  for (let x = -2; x <= w + 6; x += 9 * u) {
    const y = ridge(x) - 7 * u * chance(Math.round(x / (9 * u)) + 900);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 9 * u, y);
  }
  ctx.lineTo(w + 8, road);
  ctx.fill();
  ctx.fillStyle = pale(1);
  for (let k = 0; k < 15; k++) rule(ctx, (x) => ridge(x) + (4 + k * 1) * u + k * gap * 0.82, (x, y) => (y > ridge(x) + 3 ? 0.1 + 0.1 * t + 0.4 * light.on * Math.exp(-(((x - light.x) / (w * 0.13)) ** 2)) * Math.exp(-k / 7) : 0), k + 60, { from: 0, to: w, gap, until: (x) => roofs(x) - 1 });

  const box = (x: number, y: number, bw: number, bh: number) => ctx.fillRect(x, y, bw, bh);
  houses.forEach((b, n) => {
    const left = road - b.top;
    const wall = n % 2 ? near : far;
    const k = clamp((light.x - b.x) / b.w, -3, 4);
    /** How much a wall is lit from the side the light is on: more at that end of it. */
    const wash = (x: number) => b.tone * (0.55 + 0.6 * t) + 0.34 * light.on * Math.exp(-(((x - light.x) / (w * 0.16)) ** 2));

    // the roof
    ctx.fillStyle = dark;
    ctx.beginPath();
    if (b.roof === "gable") {
      ctx.moveTo(b.x - 3 * u, left);
      ctx.lineTo(b.x + b.w / 2, left - b.pitch);
      ctx.lineTo(b.x + b.w + 3 * u, left);
    } else if (b.roof === "hip") {
      ctx.moveTo(b.x - 3 * u, left);
      ctx.lineTo(b.x + b.w * 0.2, left - b.pitch);
      ctx.lineTo(b.x + b.w * 0.8, left - b.pitch);
      ctx.lineTo(b.x + b.w + 3 * u, left);
    } else ctx.rect(b.x - 2 * u, left - b.pitch, b.w + 4 * u, b.pitch + 1);
    ctx.fill();
    if (b.chimney > 0) {
      const cx = b.x + b.w * b.chimney;
      const top = roofs(cx) - 13 * u;
      ctx.fillStyle = dark;
      box(cx - 5 * u, top, 10 * u, 22 * u);
      ctx.fillStyle = pale(0.75);
      box(cx - 6.5 * u, top - 1.4 * u, 13 * u, 1.6 * u);
      for (let i = 0; i < 3; i++) box(cx - 3.4 * u + i * 3 * u, top + 2.4 * u, 0.8, 9 * u);
      // smoke at breakfast, and again when people are home
      const puff = Math.max(smooth(6.3, 7, hour % 24) * (1 - smooth(8.4, 9.2, hour % 24)), 0.8 * smooth(18.2, 19, hour % 24) * (1 - smooth(21, 22.4, hour % 24)));
      if (puff > 0.03) {
        ctx.fillStyle = pale(0.85 * puff);
        for (let i = 0; i < 4; i++) {
          const up = 38 * u * puff * (0.7 + 0.3 * i);
          ctx.beginPath();
          const s = (q: number) => cx + (i - 1.5) * 2.6 * u + Math.sin(q * 5 + i * 0.7 + b.seed) * (2 + q * 8) * u + q * 13 * u;
          for (let q = 0; q <= 1; q += 0.05) ctx.lineTo(s(q) - 0.9 * u * Math.sin(q * Math.PI), top - 3 * u - q * up);
          for (let q = 1; q >= 0; q -= 0.05) ctx.lineTo(s(q) + 0.9 * u * Math.sin(q * Math.PI), top - 3 * u - q * up);
          ctx.fill();
        }
      }
    }
    // tiles: rules that run down the slope, wider on the side the light falls on
    if (b.roof !== "flat") {
      ctx.save();
      ctx.beginPath();
      if (b.roof === "gable") {
        ctx.moveTo(b.x - 3 * u, left);
        ctx.lineTo(b.x + b.w / 2, left - b.pitch);
        ctx.lineTo(b.x + b.w + 3 * u, left);
      } else {
        ctx.moveTo(b.x - 3 * u, left);
        ctx.lineTo(b.x + b.w * 0.2, left - b.pitch);
        ctx.lineTo(b.x + b.w * 0.8, left - b.pitch);
        ctx.lineTo(b.x + b.w + 3 * u, left);
      }
      ctx.clip();
      ctx.fillStyle = pale(1);
      for (let y = left - b.pitch + 3 * u, i = 0; y < left; y += gap * 0.94, i++)
        rule(ctx, () => y, (x) => 0.12 + 0.16 * t + 0.62 * light.on * Math.exp(-(((x - light.x) / (w * 0.15)) ** 2)) * ((x - b.x) / b.w > 0.5 === k > 0.5 || b.roof === "hip" ? 1 : 0.35), i + n * 9, { from: b.x - 4, to: b.x + b.w + 4, gap });
      ctx.restore();
    }

    // the wall, ruled across or down, so that no two neighbours are cut alike
    ctx.fillStyle = wall;
    box(b.x, left, b.w, b.top + 1);
    ctx.fillStyle = pale(1);
    if (b.grain === "level") for (let y = left + 5 * u, i = 0; y < road - 3 * u; y += gap, i++) rule(ctx, () => y, wash, i + n * 13, { from: b.x + 1, to: b.x + b.w - 1, gap });
    else
      for (let x = b.x + 3 * u, i = 0; x < b.x + b.w - 1; x += gap * 0.92, i++) {
        const wide = Math.max(0.35, wash(x) * 0.8 * gap * (0.88 + 0.24 * chance(i + n * 31)));
        ctx.globalAlpha = 0.9;
        box(x, left + 5 * u, wide, b.top - 7 * u);
        ctx.globalAlpha = 1;
      }
    // the eaves and the edge where one house meets the next
    ctx.fillStyle = pale(0.85);
    box(b.x - 2 * u, left - 0.4, b.w + 4 * u, 1.7 * u);
    ctx.fillStyle = dark;
    box(b.x - 0.8, left + 2 * u, 1.6, b.top);

    // its windows
    const floor = (b.top - 6 * u) / b.floors;
    const ww = Math.min(15 * u, (b.w / b.cols) * 0.46);
    for (let f = 0; f < b.floors; f++)
      for (let c = 0; c < b.cols; c++) {
        const ground = f === b.floors - 1;
        const cx = b.x + (b.w * (c + 0.5)) / b.cols;
        const door = ground && !b.office && c === (b.seed / 40 > 3 ? 0 : b.cols - 1);
        const wh = (ground ? 25 : 22) * u;
        const shop = ground && b.office;
        const x0 = shop ? b.x + 9 * u + (c * (b.w - 14 * u)) / b.cols : cx - ww / 2;
        const bw = shop ? (b.w - 14 * u) / b.cols - 4 * u : ww;
        const y0 = left + 9 * u + f * floor + (ground ? floor - wh - 14 * u : 3 * u);
        const id = b.seed + f * 7 + c;
        if (door) {
          ctx.fillStyle = pale(0.9);
          ctx.beginPath();
          ctx.roundRect(cx - ww / 2 - 2 * u, road - 37 * u, ww + 4 * u, 37 * u, [9 * u, 9 * u, 0, 0]);
          ctx.fill();
          ctx.fillStyle = dark;
          ctx.beginPath();
          ctx.roundRect(cx - ww / 2 - 0.6 * u, road - 35.6 * u, ww + 1.2 * u, 36 * u, [8 * u, 8 * u, 0, 0]);
          ctx.fill();
          ctx.fillStyle = pale(0.55);
          for (let i = 1; i < 4; i++) box(cx - ww / 2 + (i * ww) / 4, road - 30 * u, 0.7, 30 * u);
          continue;
        }
        const lit = b.office ? Math.max(open, 0) * (chance(id + 9) < 0.9 || shop ? 1 : 0) : lamp(id, hour);
        // the frame, cut out of the wall
        ctx.fillStyle = pale(0.92);
        box(x0 - 1.8 * u, y0 - 1.8 * u, bw + 3.6 * u, wh + 3.6 * u);
        ctx.fillStyle = dark;
        box(x0, y0, bw, wh);
        // glass by day: a few slanting strokes of sky
        if (t > 0.2 && lit < 0.5) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0, y0, bw, wh);
          ctx.clip();
          ctx.strokeStyle = pale(0.5 * t);
          ctx.lineWidth = 0.9 * u;
          ctx.beginPath();
          for (let i = -2; i < 5; i++) {
            ctx.moveTo(x0 + i * 5 * u, y0 + wh);
            ctx.lineTo(x0 + i * 5 * u + wh * 0.6, y0);
          }
          ctx.stroke();
          ctx.restore();
        }
        if (lit > 0.01) {
          ctx.globalAlpha = lit;
          ctx.fillStyle = WARM;
          box(x0, y0, bw, wh);
          ctx.fillStyle = dark;
          // what stands on the sill, or who is at the desk
          const what = chance(id + 20);
          if (b.office && what < 0.62) {
            ctx.beginPath();
            ctx.arc(x0 + bw * 0.5, y0 + wh - 9.5 * u, 2.7 * u, 0, 7);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(x0 + bw * 0.5, y0 + wh, 5 * u, 6.4 * u, 0, Math.PI, 0);
            ctx.fill();
          } else if (what > 0.78) {
            box(x0 + bw * 0.3, y0 + wh - 4 * u, 4 * u, 4 * u);
            ctx.beginPath();
            for (const a of [-0.7, 0, 0.7]) ctx.ellipse(x0 + bw * 0.3 + 2 * u + a * 3 * u, y0 + wh - 7.4 * u, 1.1 * u, 3.6 * u, a, 0, 7);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        // the bars
        ctx.fillStyle = lit > 0.5 ? dark : pale(0.8);
        box(x0 + bw / 2 - 0.5 * u, y0, 1 * u, wh);
        if (!shop) box(x0, y0 + wh * 0.42, bw, 1 * u);
        ctx.fillStyle = pale(0.95);
        box(x0 - 3 * u, y0 + wh + 1.6 * u, bw + 6 * u, 1.8 * u);
      }
    // the office has its lamp over the door and its board on the wall
    if (b.office) {
      ctx.fillStyle = dark;
      const y = left + 9 * u + (b.floors - 1) * floor - 1 * u;
      box(b.x + 6 * u, y, b.w - 12 * u, 8 * u);
      ctx.fillStyle = pale(0.9);
      box(b.x + 6 * u, y, b.w - 12 * u, 1 * u);
      box(b.x + 6 * u, y + 7 * u, b.w - 12 * u, 1 * u);
      for (let i = 0; i < 9; i++) box(b.x + b.w * 0.3 + i * b.w * 0.045, y + 2.8 * u, b.w * (i % 3 === 2 ? 0.012 : 0.03), 2.4 * u);
    }
  });

  /* a cat, on the roof beside the office by night, and on the step by day */
  const office = houses.findIndex((b) => b.office);
  const perch = houses[Math.max(0, office - 1)];
  const up = 1 - smooth(0.35, 0.6, t);
  const cat = (x: number, y: number, a: number) => {
    if (a < 0.02) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.scale(u * 0.52, u * 0.52);
    ctx.fillStyle = dark;
    ctx.strokeStyle = pale(0.8);
    ctx.lineWidth = 1.5;
    const body = new Path2D("M-9 0C-13 -9 -9 -19 -2 -24C-4 -28 -4 -32 -3 -37L1 -33C3 -34 6 -34 8 -33L12 -37C13 -31 13 -27 10 -24C13 -16 12 -7 11 0Z");
    const tail = new Path2D("M-8 -1C-19 1 -24 -4 -21 -13");
    ctx.lineCap = "round";
    ctx.stroke(body);
    ctx.fill(body);
    ctx.lineWidth = 4.6;
    ctx.stroke(tail);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.stroke(tail);
    ctx.restore();
  };
  if (perch) cat(perch.x + perch.w * (perch.roof === "gable" ? 0.5 : 0.62), roofs(perch.x + perch.w * (perch.roof === "gable" ? 0.5 : 0.62)) + 1, up);

  /* the pavement and the road */
  ctx.fillStyle = near;
  ctx.fillRect(0, road, w, h - road);
  ctx.fillStyle = pale(0.95);
  ctx.fillRect(0, road - 0.6, w, 2 * u);
  ctx.fillStyle = pale(1);
  // light from the windows lies on the stones in front of them
  const spill = (x: number) => {
    let s = 0;
    for (const b of houses) {
      if (x < b.x - 14 * u || x > b.x + b.w + 14 * u) continue;
      const on = b.office ? open : Math.max(...Array.from({ length: b.cols }, (_, c) => lamp(b.seed + (b.floors - 1) * 7 + c, hour)));
      s = Math.max(s, on * Math.exp(-(((x - b.x - b.w / 2) / (b.w * 0.5)) ** 4)) * (b.office ? 1 : 0.62));
    }
    return s * (1 - t * 0.7);
  };
  const posts = [0.1, 0.4, 0.86].map((p) => p * w);
  const burning = 1 - smooth(0.18, 0.5, t);
  for (let y = road + 5 * u, k = 0; y < h + 2; y += gap * (0.86 + k * 0.05), k++)
    rule(
      ctx,
      () => y,
      (x) => 0.07 + 0.2 * t + 0.62 * spill(x) * Math.exp(-k / 6) + burning * 0.5 * posts.reduce((s, p) => s + Math.exp(-(((x - p) / (34 * u + k * 5 * u)) ** 2)), 0) * Math.exp(-k / 7) + 0.22 * light.on * Math.exp(-(((x - light.x) / (w * 0.12)) ** 2)),
      k + 200,
      { from: -4, to: w + 4, gap },
    );
  /* the street lamps */
  for (const p of posts) {
    const top = road - 66 * u;
    if (burning > 0.02) {
      ctx.strokeStyle = pale(0.5 * burning);
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + 0.2;
        ctx.beginPath();
        ctx.moveTo(p + Math.cos(a) * 9 * u, top + Math.sin(a) * 9 * u);
        ctx.lineTo(p + Math.cos(a) * (13 + 5 * (i % 2)) * u, top + Math.sin(a) * (13 + 5 * (i % 2)) * u);
        ctx.stroke();
      }
    }
    ctx.fillStyle = dark;
    box(p - 1.6 * u, top + 5 * u, 3.2 * u, 63 * u);
    box(p - 4 * u, road - 3 * u, 8 * u, 5 * u);
    ctx.fillStyle = pale(0.85);
    box(p + 0.5 * u, top + 5 * u, 0.9 * u, 60 * u);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(p - 6 * u, top - 6 * u);
    ctx.lineTo(p + 6 * u, top - 6 * u);
    ctx.lineTo(p + 3.6 * u, top + 6 * u);
    ctx.lineTo(p - 3.6 * u, top + 6 * u);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p - 7.4 * u, top - 6 * u);
    ctx.lineTo(p, top - 12 * u);
    ctx.lineTo(p + 7.4 * u, top - 6 * u);
    ctx.fill();
    ctx.fillStyle = burning > 0.3 ? WARM : pale(0.7);
    ctx.globalAlpha = Math.max(burning, 0.5);
    ctx.beginPath();
    ctx.moveTo(p - 4.4 * u, top - 4.6 * u);
    ctx.lineTo(p + 4.4 * u, top - 4.6 * u);
    ctx.lineTo(p + 2.5 * u, top + 4.6 * u);
    ctx.lineTo(p - 2.5 * u, top + 4.6 * u);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (office >= 0) cat(houses[office].x - 9 * u, road + 3 * u, 1 - up);
}

/** The picture. Give it a size; it fills it. */
export function Street({ hour = 0, open = false, moon, duration = 1400, ...props }: StreetProps) {
  const [phase, setPhase] = useState(moon ?? 0.5);
  useEffect(() => setPhase(moon ?? moonTonight()), [moon]);
  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, now: { hour: number; open: number }) => street(ctx, w, h, now.hour, now.open, phase), [phase]);
  return <Engraving data-slot="moon-street" draw={draw} to={{ hour, open: open ? 1 : 0 }} duration={duration} quick={{ open: 500 }} round={{ hour: 24 }} {...props} />;
}
