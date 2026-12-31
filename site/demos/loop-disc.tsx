"use client";

import { useEffect, useRef, useState } from "react";
import { LoopDisc } from "@/registry/moonlit/loop-disc";
import type { Demo } from "./types";
import { part } from "@/site/parts/loop-disc";

const TAU = Math.PI * 2;
/** Drawn as the old ones were: twelve hares, each a twelfth of a bound on, and twelve moons, each a twelfth of a month. By tools/art/hare-disc.ts. */
const hares = new URL("../art/hare-disc.avif", import.meta.url).href;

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
  return <LoopDisc label="A hare, running under a changing moon" disc={hares} steps={12} push={push} controls={controls} />;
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
