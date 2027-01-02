"use client";

import { ApiKeys, SAMPLE_KEYS } from "@/registry/moonlit/api-keys";
import { CutKey } from "@/registry/moonlit/cut-key";
import { usePressed } from "./tile";
import type { Demo } from "./types";

const BUSY = SAMPLE_KEYS.filter((k) => k.calls.at(-1) || k.calls.at(-2));
const NONE: typeof SAMPLE_KEYS = [];
function Proof({ state }: { state: string }) {
  return <ApiKeys key={state} keys={state === "tidy" ? BUSY : state === "none" ? NONE : undefined} className="mx-auto max-w-[900px]" />;
}

const TWO = [
  { key: SAMPLE_KEYS[0]!, name: "The website", says: "1,126 a day" },
  { key: SAMPLE_KEYS[4]!, name: "The old app", says: "Nothing since November" },
];
/** Tile: the one nobody uses is taken out of its place, and put back. */
function Tile({ run }: { run: number }) {
  const out = usePressed(run, 1700);
  return (
    <div className="grid w-[222px] gap-4 text-[12.5px]/[17px] tracking-[-0.01em]">
      {TWO.map((k, i) => (
        <div key={k.name}>
          <CutKey days={k.key.calls} ends={k.key.ends} idle={i === 1} out={i === 1 && out} />
          <p className="mt-1.5 flex justify-between whitespace-nowrap">
            <span className="font-[560]">{k.name}</span>
            <span className="text-muted-foreground">{i === 1 && out ? "Off" : k.says}</span>
          </p>
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { Proof, Tile };
