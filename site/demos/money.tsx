"use client";

import { MoneyField } from "@/registry/moonlit/money-field";
import { useNext } from "./tile";
import type { Demo } from "./types";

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
  const i = useNext(run, sums.length);
  return (
    <div className="w-[340px]" style={{ zoom: 0.76 }}>
      <MoneyField label="To Ines" balance={3820.4} value={sums[i]} />
    </div>
  );
}

export const demo: Demo = { Proof, Tile };
