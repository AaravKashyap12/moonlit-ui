"use client";

import { useEffect, useRef, useState } from "react";
import { SizeField } from "@/registry/moonlit/size-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/size";

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      {state === "odd" ? (
        <SizeField key={state} label="Shelf" base="cm" defaultUnit="m" defaultValue={8400} expect={[20, 240]} units={["mm", "cm", "m", "in", "ft"]} />
      ) : state === "feet" ? (
        <SizeField key={state} label="Curtain" base="in" defaultUnit="ft" defaultValue={71} />
      ) : (
        <SizeField key={state} label="Shelf" base="cm" defaultValue={84} expect={[20, 240]} />
      )}
    </div>
  );
}

const sizes = [84, 9.5, 610, 23];

/** Tile: another size, and the world is drawn in or out to fit. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((n) => (n + 1) % sizes.length);
  }, [run]);
  return (
    <div className="w-[340px]" style={{ zoom: 0.72 }}>
      <SizeField label="Shelf" value={sizes[i]} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
