"use client";

import { useEffect, useRef, useState } from "react";
import { QuantityField } from "@/registry/moonlit/quantity-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/quantity";

const breaks = [
  { from: 6, price: 3.4 },
  { from: 12, price: 2.95 },
];

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[380px]">
      <QuantityField key={state} label="Jars of honey" noun={["jar", "jars"]} price={4.2} breaks={breaks} defaultValue={state === "five" ? 5 : state === "few" ? 7 : 1} max={state === "few" ? 8 : 40} />
    </div>
  );
}

/** Tile: from three to five, where six cost less, and on to six. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(5);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setN(2);
    const later = [3, 4, 5, 6, 5].map((v, i) => window.setTimeout(() => setN(v), [360, 720, 1080, 2000, 3300][i]));
    return () => {
      later.forEach(clearTimeout);
      setN(5);
    };
  }, [run]);
  return (
    <div className="w-[370px]" style={{ zoom: 0.74 }}>
      <QuantityField label="Jars of honey" noun={["jar", "jars"]} price={4.2} breaks={breaks} value={n} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
