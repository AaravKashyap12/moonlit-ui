"use client";

import { useEffect, useRef } from "react";
import { Turntable, type TurntableTrack } from "@/registry/moonlit/turntable";
import type { Demo } from "./types";
import { HUM_SECONDS, hummedNote, pianoSketch, SKETCH_PEAKS, SKETCH_SECONDS } from "./score-sound";
import { lanterns, LANTERNS_PEAKS, LANTERNS_SECONDS, lowWater, LOW_WATER_PEAKS, LOW_WATER_SECONDS, HUM_PEAKS, windowSeat, WINDOW_SEAT_PEAKS, WINDOW_SEAT_SECONDS } from "./turntable-sound";
import { part } from "@/site/parts/turntable";

const side: TurntableTrack[] = [
  { title: "Low water", src: lowWater, seconds: LOW_WATER_SECONDS, peaks: LOW_WATER_PEAKS },
  { title: "The long table", src: pianoSketch, seconds: SKETCH_SECONDS, peaks: SKETCH_PEAKS },
  { title: "Lanterns", src: lanterns, seconds: LANTERNS_SECONDS, peaks: LANTERNS_PEAKS },
];

const back: TurntableTrack[] = [
  { title: "Window seat", src: windowSeat, seconds: WINDOW_SEAT_SECONDS, peaks: WINDOW_SEAT_PEAKS },
  { title: "The long table, hummed", src: hummedNote, seconds: HUM_SECONDS, peaks: HUM_PEAKS },
];

/** A moon over water, in one blue, printed for this record. On the other side the moon has set. */
function Moonrise({ side = "A" }: { side?: string }) {
  const lines = Array.from({ length: 14 }, (_, i) => 47 + i * 3.35 + i * i * 0.03);
  const ground = side === "A" ? "#2145e0" : "#101c4f";
  return (
    <svg viewBox="0 0 100 100" aria-hidden style={{ fontFamily: "var(--moon-font-sans)" }}>
      <rect width="100" height="100" fill={ground} />
      {side === "A" ? <circle cx="50" cy="31" r="13.5" fill="#fff" /> : [[31, 22], [44, 14], [58, 27], [70, 17], [24, 36], [66, 38], [50, 37]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.1 : 0.75} fill="#fff" />)}
      {lines.map((y, i) => {
        const half = 8 + 4.6 * Math.sin(i * 1.9) + i * 0.7;
        return <path key={i} d={`M-2 ${y} H102`} stroke="#fff" strokeOpacity={0.36} strokeWidth={0.42 + i * 0.03} strokeDasharray={`${50 - half} ${half * 2} 60`} fill="none" />;
      })}
      {lines.map((y, i) => {
        const half = 7 + 4.4 * Math.sin(i * 1.9) + i * 0.55;
        return <path key={i} d={`M${50 - half} ${y} H${50 + half}`} stroke="#fff" strokeWidth={1.25} strokeLinecap="round" fill="none" />;
      })}
      <rect x="0" y="55.5" width="100" height="16" fill={ground} />
      <text x="50" y="62.8" textAnchor="middle" fontSize="7.4" fontWeight="620" letterSpacing="-0.18" fill="#fff">The Long Table</text>
      <text x="50" y="69" textAnchor="middle" fontSize="4" fontWeight="500" fill="#fff" fillOpacity="0.85">Ada Okafor · Side {side} · 33⅓</text>
    </svg>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <Turntable
      title="The Long Table"
      artist="Ada Okafor"
      tracks={side}
      flip={state === "compact" ? undefined : back}
      flipLabel={state === "plain" ? undefined : <Moonrise side="B" />}
      label={state === "plain" ? undefined : <Moonrise />}
      labelColor="#1f7a4d"
      list={state !== "compact"}
    />
  );
}

/** Tile: the arm crosses to the first song and the record begins to turn, without a sound. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const disc = box.current?.querySelector(".moon-turntable-rotor");
    const turn = disc?.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(400deg)" }], { duration: 2600, easing: "cubic-bezier(.3,.1,.2,1)" });
    return () => turn?.cancel();
  }, [run]);
  return (
    <div ref={box} inert className="w-[232px] [&_.moon-turntable-foot]:hidden [&_.moon-turntable]:rounded-[14px] [&_.moon-turntable]:p-[3px] [&_.moon-turntable-deck]:rounded-[12px] [&_.moon-turntable-speed]:hidden [&_.moon-turntable-start]:w-[24px]">
      <Turntable title="The Long Table" artist="Ada Okafor" tracks={side} label={<Moonrise />} list={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
