"use client";

import { useEffect, useRef, useState } from "react";
import { CropFrame, type Box } from "@/registry/moonlit/crop-frame";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/crop";

const hare: Box = { x: 0.37, y: 0.52, w: 0.16, h: 0.35 };
const both: Box = { x: 0.37, y: 0.3, w: 0.6, h: 0.64 };
const moon: Box = { x: 0.28, y: 0.24, w: 0.44, h: 0.62 };
const tree: Box = { x: 0.73, y: 0.31, w: 0.25, h: 0.65 };

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <CropFrame key={state} src="/art/sheet-hare.avif" alt="A hare sitting on a hill in front of a full moon, beside a bare tree" ratio={1.5} defaultKeep={state === "both" ? both : hare} />
    </div>
  );
}

const loops = [hare, tree, moon];

/** Tile: the loop goes round something else, and every cut follows. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((n) => (n + 1) % loops.length);
  }, [run]);
  return (
    <div className="w-[400px] [&_.moon-crop-foot]:hidden [&_.moon-crop]:!pb-[5px]" style={{ zoom: 0.5 }}>
      <CropFrame src="/art/sheet-hare-small.avif" alt="" ratio={1.5} keep={loops[i]} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
