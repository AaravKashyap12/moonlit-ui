"use client";

import { useEffect, useRef, useState } from "react";
import { Bag, Product } from "@/registry/moonlit/product";
import type { Demo } from "./types";
import { part } from "@/site/parts/product";

function Proof({ state }: { state: string }) {
  return <Product key={state} defaultAge={state === "ten" ? 10 : undefined} instead={state === "dear" ? { what: "a £30 one every four years", price: 30, lasts: 4 } : undefined} className="mx-auto max-w-[1000px]" />;
}

/** Tile: ten years go by. */
function Tile({ run }: { run: number }) {
  const [age, setAge] = useState(0);
  const frame = useRef(0);
  useEffect(() => {
    if (!run) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    const step = (n: number) => {
      const t = (n - began) / 1000;
      // there in two seconds, a moment to look, and back in half of one
      setAge(calm ? 10 : t < 2 ? t * 5 : t < 2.7 ? 10 : Math.max(0, 10 - (t - 2.7) * 20));
      if (t < 3.3 && !calm) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [run]);
  return (
    <div className="w-[230px] text-center">
      <div className="h-[158px] [&>svg]:h-full [&>svg]:w-full">
        <Bag age={age} canvas="#59623f" />
      </div>
      <p className="mt-1.5 text-[13px] font-[560] tabular-nums">{age < 0.5 ? "New, £140" : `${Math.round(age)} ${Math.round(age) === 1 ? "year" : "years"} old, £${Math.round((age >= 8 ? 176 : age >= 6 ? 152 : 140) / Math.max(1, age))} a year`}</p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
