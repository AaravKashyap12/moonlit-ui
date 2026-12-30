"use client";

import { useEffect, useRef, useState } from "react";
import { SwatchPicker, type Swatch } from "@/registry/moonlit/swatch-picker";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/swatches";

const note = "£48 for 2.5 litres";
const paints: Swatch[] = [
  { id: "milk", name: "Second Milk", color: "#ece6d8", note },
  { id: "barley", name: "Barley", color: "#d9bf8c", note },
  { id: "plaster", name: "Bare Plaster", color: "#d8a992", note },
  { id: "brick", name: "Garden Brick", color: "#a4553f", note },
  { id: "sage", name: "Dry Sage", color: "#a9b49a", note },
  { id: "moss", name: "Old Moss", color: "#6f7f55", note },
  { id: "rain", name: "Slow Rain", color: "#9db4bd", note },
  { id: "harbour", name: "Harbour", color: "#4f7f99", note },
  { id: "dusk", name: "Late Lilac", color: "#a79ab8", note },
  { id: "ink", name: "Night Ferry", color: "#2f3f5c", off: "Sold out until 20 January" },
];

const chair = (color: string) => (
  <svg viewBox="0 0 430 242" aria-hidden>
    <rect width="430" height="242" fill="#efece4" />
    <rect y="190" width="430" height="52" fill="#d9d4c8" />
    <ellipse cx="215" cy="214" rx="104" ry="8" opacity=".16" />
    <path d="m150 190-8 24h7l10-24ZM280 190l8 24h-7l-10-24Z" fill="#6b4a30" />
    <g style={{ fill: color }} className="[&>*]:transition-[fill] [&>*]:duration-[420ms]">
      <path d="M150 66c0-22 14-34 34-34h62c20 0 34 12 34 34v88H150Z" />
      <path d="M128 118c0-13 8-21 19-21s18 8 18 20v28h100v-28c0-12 7-20 18-20s19 8 19 21v58c0 10-6 16-16 16H144c-10 0-16-6-16-16Z" />
    </g>
    <path d="M165 145h100M165 145v-28c0-12-7-20-18-20M265 145v-28c0-12 7-20 18-20M165 168h100" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="1.500" />
  </svg>
);

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <SwatchPicker key={state} label={state === "chair" ? "Cloth" : "Paint"} swatches={paints} defaultValue={state === "chair" ? "harbour" : state === "night" ? "rain" : "sage"} defaultHour={state === "night" ? 21.5 : state === "chair" ? 16 : 14} scene={state === "chair" ? chair : undefined} />
    </div>
  );
}

/** Tile: an afternoon goes, and the lamp comes on. */
function Tile({ run }: { run: number }) {
  const [hour, setHour] = useState(15.5);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setHour(21.5);
    const t = window.setTimeout(() => setHour(15.5), 2300);
    return () => {
      clearTimeout(t);
      setHour(15.5);
    };
  }, [run]);
  return (
    <div className="h-[328px] w-[420px] overflow-clip" style={{ zoom: 0.6 }}>
      <SwatchPicker swatches={paints} value="sage" hour={hour} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
