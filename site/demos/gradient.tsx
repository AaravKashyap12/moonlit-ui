"use client";

import { useEffect, useRef, useState } from "react";
import { GradientEditor, type Gradient } from "@/registry/moonlit/gradient-editor";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/gradient";

const field: Gradient = {
  shape: "linear",
  from: { x: 0.08, y: 0.08 },
  to: { x: 0.08, y: 0.92 },
  stops: [
    { color: "#cfe6ee", at: 0 },
    { color: "#6f9f72", at: 0.6 },
    { color: "#173a2c", at: 1 },
  ],
};
const pond: Gradient = {
  shape: "radial",
  from: { x: 0.7, y: 0.36 },
  to: { x: 0.16, y: 0.88 },
  stops: [
    { color: "#f6f1c4", at: 0 },
    { color: "#5aa99a", at: 0.45 },
    { color: "#0e3a4a", at: 1 },
  ],
};

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[440px]">
      {state === "poster" && <GradientEditor defaultPlace={{ x: 0.62, y: 0.33 }} />}
      {state === "small" && <GradientEditor defaultValue={field} size={15} words={"Open from seven, every day but Monday.\nDogs are welcome in the garden."} defaultPlace={{ x: 0.5, y: 0.5 }} />}
      {state === "round" && <GradientEditor defaultValue={pond} words="By the water" size={30} defaultPlace={{ x: 0.42, y: 0.66 }} />}
    </div>
  );
}

const lost = { x: 0.62, y: 0.3 };
/** Tile: the words, half lost, glide to where they can be read, and back. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(lost);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setAt({ x: 0.44, y: 0.17 });
    const t = window.setTimeout(() => setAt(lost), 2100);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[380px] [&_[data-words]]:[transition:left_.72s_var(--moon-ease-quiet),top_.72s_var(--moon-ease-quiet)]" style={{ zoom: 0.68 }}>
      <GradientEditor place={at} size={32} height={245} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
