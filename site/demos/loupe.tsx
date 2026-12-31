"use client";

import { useEffect, useRef } from "react";
import { Loupe } from "@/registry/moonlit/loupe";
import type { Demo } from "./types";
import { part } from "@/site/parts/loupe";

/* Both made for these examples, in code. */
const quay = {
  src: new URL("../art/quay.avif", import.meta.url).href,
  detail: new URL("../art/quay-large.avif", import.meta.url).href,
  alt: "A row of tall coloured houses with lit windows above small shops, and their reflections in a harbour at dusk",
  width: 1800,
  height: 1200,
};
const lemons = {
  src: new URL("../art/lemons.avif", import.meta.url).href,
  alt: "Four lemons in a blue and white bowl, another beside it and half of one, on a striped cloth",
  width: 1800,
  height: 1200,
};

function Proof({ state }: { state: string }) {
  if (state === "plain") return <Loupe key="plain" {...lemons} defaultAt={{ x: 0.66, y: 0.68 }} defaultZoom={2.4} maxZoom={5} caption="Lemons" className="max-w-[640px]" />;
  return (
    <Loupe
      key={state}
      {...quay}
      realWidth={600}
      unit={state === "inches" ? "in" : "mm"}
      defaultAt={{ x: 0.452, y: 0.508 }}
      caption={<><b className="font-[540] text-foreground">Quay, evening.</b> {state === "inches" ? "23.6 × 15.7 in" : "600 × 400 mm"}. Find the hare.</>}
      className="max-w-[640px]"
    />
  );
}

/** Tile: the loupe slides along the houses. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const side = useRef(false);
  useEffect(() => {
    if (!run) return;
    side.current = !side.current;
    // moved the way a hand would move it, by its keys
    const glass = box.current?.querySelector("[role=slider]");
    for (let i = 0; i < 16; i++) glass?.dispatchEvent(new KeyboardEvent("keydown", { key: side.current ? "ArrowRight" : "ArrowLeft", bubbles: true }));
  }, [run]);
  return (
    <div ref={box} inert className="w-[236px] [&_.moon-loupe]:rounded-[14px] [&_.moon-loupe]:p-[3px] [&_.moon-loupe-foot]:hidden [&_.moon-loupe-view]:rounded-[11px]">
      <Loupe {...quay} detail={undefined} size={104} defaultAt={{ x: 0.36, y: 0.55 }} defaultZoom={2.6} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
