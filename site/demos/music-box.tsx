"use client";

import { useEffect, useRef } from "react";
import { MusicBox } from "@/registry/moonlit/music-box";
import type { Demo } from "./types";
import { part } from "@/site/parts/music-box";

/** A tune written for this box, a hole at a time: [column, rows from the top]. */
const holes: [number, number[]][] = [
  [0, [4, 14]], [4, [3, 12]], [6, [2]], [8, [1, 13]], [12, [2, 11]], [14, [3]], [16, [4, 14]], [20, [5, 12]], [22, [4]], [24, [3, 13]], [28, [6, 11]],
  [32, [4, 14]], [36, [3, 12]], [38, [2]], [40, [0, 13]], [44, [1, 11]], [46, [2]], [48, [3, 14]], [50, [4]], [52, [5, 12]], [54, [6]], [56, [4, 9, 14]],
];
const lullaby = Array.from({ length: 64 }, (_, c) => holes.filter(([at]) => at === c).flatMap(([, rows]) => rows).reduce((b, r) => b | (1 << r), 0));

function Proof({ state }: { state: string }) {
  if (state === "tune") return <MusicBox key="tune" strip={lullaby} color="#c9332f" aria-label="Music box with a lullaby" />;
  if (state === "gift") return <MusicBox key="gift" defaultWords="Thank you" editable={false} color="#2446d6" aria-label="Music box that says thank you" />;
  return <MusicBox key="words" defaultWords="Moonlit" />;
}

/** Tile: the crank goes round and the strip runs through, without a sound. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const arm = box.current?.querySelector(".moon-music-arm");
    const turning = arm?.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(720deg)" }], { duration: 2200, easing: "cubic-bezier(.4,0,.2,1)" });
    return () => turning?.cancel();
  }, [run]);
  return (
    <div ref={box} inert className="w-[236px] [zoom:0.8] [&_.moon-music]:rounded-[14px] [&_.moon-music]:p-[3px] [&_.moon-music-bench]:rounded-[11px] [&_.moon-music-bench]:pt-[10px] [&_.moon-music-bench]:pb-0 [&_.moon-music-controls]:hidden [&_.moon-music-crank]:top-[calc(10px+261px*var(--moon-music-k))]">
      <MusicBox defaultWords="Hare" editable={false} volume={0} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
