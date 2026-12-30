"use client";

import { useEffect, useRef, useState } from "react";
import { MoneyField } from "@/registry/moonlit/money-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/money";

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      {state === "nought" ? (
        <MoneyField key={state} label="To Ines" defaultValue={12500} balance={3820.4} usual={1250} />
      ) : state === "yen" ? (
        <MoneyField key={state} label="Ryokan, two nights" defaultValue={48600} currency="JPY" locale="ja-JP" />
      ) : state === "empty" ? (
        <MoneyField key={state} label="To Ines" balance={1562.4} />
      ) : (
        <MoneyField key={state} label="To Ines" defaultValue={1250} balance={3820.4} usual={1250} />
      )}
    </div>
  );
}

const sums = [1250, 2900, 450, 3600];

/** Tile: another sum, and the notes go across. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((n) => (n + 1) % sums.length);
  }, [run]);
  return (
    <div className="w-[340px]" style={{ zoom: 0.76 }}>
      <MoneyField label="To Ines" balance={3820.4} value={sums[i]} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
