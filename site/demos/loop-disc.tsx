"use client";

import { useEffect, useRef, useState } from "react";
import { LoopDisc } from "@/registry/moonlit/loop-disc";
import type { Demo } from "./types";
import { running } from "./hare";
import { part } from "@/site/parts/loop-disc";

const N = 12;
const TAU = Math.PI * 2;

/**
 * A disc drawn as the old ones were. Twelve hares, each a twelfth of a stride on; twelve moons, each a
 * twelfth of a month; and round the edge fifty-seven tufts of grass, which is not a multiple of twelve, so
 * at speed the ground goes by underneath.
 */
function hareDisc(size = 1100) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.scale(size / 1000, size / 1000);
  g.translate(500, 500);
  const ring = (r: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
  };
  ring(499, "#ffffff");
  ring(462, "#1c40d8");
  // ruled in rings, closer and finer toward the middle
  for (let r = 456; r > 100; r -= 6.4) {
    g.strokeStyle = `rgb(255 255 255 / ${0.1 + 0.2 * Math.max(0, 1 - Math.abs(r - 336) / 46)})`;
    g.lineWidth = 1.1 + 1.9 * Math.max(0, 1 - Math.abs(r - 330) / 40);
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  }
  // the ground they run on is a circle, and their heads are outward
  const ground = 334;
  ring(ground, "#101f63");
  for (let r = ground - 7; r > 130; r -= 7) {
    g.strokeStyle = "rgb(255 255 255 / .13)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  }
  g.strokeStyle = "#fff";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, ground, 0, TAU);
  g.stroke();
  g.lineCap = "round";
  for (let i = 0; i < 57; i++) {
    g.save();
    g.rotate((i / 57) * TAU);
    g.lineWidth = 2.6;
    g.beginPath();
    for (const [x, h] of [[-5, 9], [0, 15 + (i % 3) * 3], [5, 10]]) {
      g.moveTo(x * 0.5, -ground);
      g.quadraticCurveTo(x * 0.6, -ground - h * 0.6, x, -ground - h);
    }
    g.stroke();
    g.restore();
  }
  for (let i = 0; i < N; i++) {
    const t = ((N - i) % N) / N;
    g.save();
    g.rotate((i / N) * TAU);
    // the hare, white, with level lines cut into it that thicken toward its belly
    const one = document.createElement("canvas");
    one.width = 520;
    one.height = 300;
    const h = one.getContext("2d")!;
    h.save();
    h.translate(240, 280);
    h.scale(280, 280);
    h.fillStyle = h.strokeStyle = "#fff";
    running(h, t);
    h.restore();
    h.globalCompositeOperation = "source-atop";
    h.fillStyle = "#1c40d8";
    for (let y = 96; y < 300; y += 9.4) h.fillRect(0, y, 520, 0.6 + 3.2 * Math.min(1, Math.max(0, (y - 120) / 90)));
    const fit = 122 / 280;
    g.drawImage(one, -240 * fit - 4, -ground - 1 - 280 * fit, 520 * fit, 300 * fit);
    // and a moon a twelfth of a month old
    const [x, y, r] = [0, -232, 38];
    g.fillStyle = "#1b2f86";
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.fillStyle = "#ffd84a";
    g.beginPath();
    const k = Math.cos(t * TAU);
    const right = t < 0.5;
    g.arc(x, y, r, right ? -Math.PI / 2 : Math.PI / 2, right ? Math.PI / 2 : (Math.PI * 3) / 2);
    g.ellipse(x, y, Math.abs(k) * r, r, 0, right ? Math.PI / 2 : (Math.PI * 3) / 2, right ? -Math.PI / 2 : Math.PI / 2, right ? k > 0 : k > 0);
    g.fill();
    g.restore();
  }
  ring(126, "#ffffff");
  ring(118, "#1c40d8");
  g.fillStyle = "#fff";
  for (let i = 0; i < 24; i++) {
    g.save();
    g.rotate((i / 24) * TAU);
    g.beginPath();
    g.moveTo(-3.8, -52);
    g.lineTo(0, i % 2 ? -94 : -108);
    g.lineTo(3.8, -52);
    g.fill();
    g.restore();
  }
  // the slits it was looked at through
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < N; i++) {
    g.save();
    g.rotate(((i + 0.5) / N) * TAU);
    g.beginPath();
    g.roundRect(-4, -491, 8, 44, 4);
    g.fill();
    g.restore();
  }
  return c;
}
/** A face for a plain set of frames: a ball dropped on a floor, squashing as it lands. */
function ball(i: number, n: number) {
  const c = document.createElement("canvas");
  c.width = 220;
  c.height = 300;
  const g = c.getContext("2d")!;
  const t = i / n;
  const up = 4 * t * (1 - t);
  const near = Math.max(0, 1 - up * 6);
  const [rx, ry] = [44 * (1 + near * 0.34), 44 * (1 - near * 0.32 + up * 0.03)];
  g.fillStyle = "rgb(255 255 255 / .28)";
  g.beginPath();
  g.ellipse(110, 282, 40 - up * 18, 7 - up * 3, 0, 0, TAU);
  g.fill();
  g.fillStyle = "#ffd84a";
  g.beginPath();
  g.ellipse(110, 280 - ry - up * 186, rx, ry, 0, 0, TAU);
  g.fill();
  return c;
}
function useArt<T>(make: () => T) {
  const [art, setArt] = useState<T>();
  const once = useRef(make);
  useEffect(() => setArt(once.current()), []);
  return art;
}

function Hares({ push = true, controls = true }: { push?: boolean; controls?: boolean }) {
  const disc = useArt(hareDisc);
  return disc ? <LoopDisc label="A hare, running under a changing moon" disc={disc} steps={N} push={push} controls={controls} /> : <div className="mx-auto aspect-square w-full max-w-[440px]" />;
}
function Balls() {
  const frames = useArt(() => Array.from({ length: 14 }, (_, i) => ball(i, 14)));
  return frames ? <LoopDisc label="A ball, bouncing" frames={frames} pace={16} color="#0e7a57" className="max-w-[380px]" /> : null;
}

function Proof({ state }: { state: string }) {
  return state === "frames" ? <Balls /> : <Hares />;
}

/** Tile: it is given a push. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    const wheel = box.current?.querySelector("[role=slider]");
    const key = () => wheel?.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    key();
    const t = setTimeout(key, 2600);
    return () => clearTimeout(t);
  }, [run]);
  return <div ref={box} inert className="w-[196px]"><Hares push={false} controls={false} /></div>;
}

export const demo: Demo = { part, Proof, Tile };
