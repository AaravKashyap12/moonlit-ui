"use client";

import { useEffect, useRef, useState } from "react";
import { TextSize } from "@/registry/moonlit/text-size";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/text-size";

const words = <p>The first ferry leaves at ten past seven, and there is another at nine. If the wind is over force six neither goes, and the café by the slipway opens early for whoever is left standing about. Bring something warm. The crossing takes forty minutes, and the best of it is on the left-hand side.</p>;

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <TextSize key={state} defaultValue={state === "set" ? 23 : undefined}>
        {words}
      </TextSize>
    </div>
  );
}

/** Tile: the page goes to the size of three people, one after another. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState(20);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    const later = [27, 16, 20].map((n, i) => window.setTimeout(() => setV(n), 100 + i * 850));
    return () => {
      later.forEach(clearTimeout);
      setV(20);
    };
  }, [run]);
  return (
    <div className="h-[352px] w-[390px] overflow-clip" style={{ zoom: 0.56 }}>
      <TextSize value={v}>{words}</TextSize>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
