"use client";

import { useEffect, useState } from "react";
import { Plate, type PlatePart } from "@/registry/moonlit/plate";
import type { Demo } from "./types";
import { part } from "@/site/parts/plate";

const candle = { src: "/art/folio-candle.avif", night: "/art/folio-candle-night.avif", alt: "An engraving of a lit candle in a turned candlestick", width: 800, height: 1111 };
const parts: PlatePart[] = [
  { name: "Flame", at: [0.5, 0.262], note: "Hottest at its edge, where it meets the air. The dark part in the middle is wax that hasn’t caught yet." },
  { name: "Wick", at: [0.498, 0.309], note: "Plaited cotton. It curls over as it burns, so that it trims itself." },
  { name: "Candle", at: [0.478, 0.47], note: "Beeswax. One this size lasts about five hours." },
  { name: "Drip pan", at: [0.44, 0.613], note: "Catches what runs down, to be melted and used again." },
  { name: "Knop", at: [0.538, 0.732], note: "For fingers in the dark: you can tell where to hold it." },
  { name: "Stem", at: [0.512, 0.8], note: "Turned on a lathe in one piece with the foot." },
  { name: "Foot", at: [0.40, 0.884], note: "Wide and heavy, and weighted underneath with lead or sand." },
];
const lemon: PlatePart[] = [
  { name: "Rind", at: [0.118, 0.455], note: "Yellow only skin deep. The oil is here, so this is the part to grate." },
  { name: "Pith", at: [0.545, 0.665], note: "White and bitter. Stop before you reach it." },
  { name: "Segment", at: [0.40, 0.475], note: "Usually eight to ten of them." },
  { name: "Core", at: [0.333, 0.572] },
];

function Proof({ state }: { state: string }) {
  if (state === "lemon") return <Plate key="lemon" src={new URL("../art/lemon.avif", import.meta.url).href} alt="Half a lemon on a striped cloth, close to" width={1000} height={1000} parts={lemon} title="Half a lemon" className="max-w-[780px]" />;
  return <Plate key="candle" {...candle} parts={parts} title="Fig. 1. A candlestick" defaultOpen={4} className="max-w-[760px]" />;
}

/** Tile: the next name. */
function Tile({ run }: { run: number }) {
  const [few] = useState(() => [parts[0], parts[3], parts[4], parts[6]].map(({ name, at }) => ({ name, at })));
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!run) return;
    // drawn again
    setOn(true);
    const t = setTimeout(() => setOn(false), 60);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div inert className="relative h-[206px] w-[252px]">
      <div className="absolute top-1/2 left-1/2 w-[620px] -translate-x-1/2 -translate-y-1/2 scale-[0.41] text-[30px]">
        <Plate key={on ? "blank" : run} {...candle} parts={on ? [] : few} className="[&_.moon-plate-lines_path]:[stroke-width:2] [&_.moon-plate-names]:text-[30px]/[30px] [&_.moon-plate-picture]:!w-[330px]" />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
