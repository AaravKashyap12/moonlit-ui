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

/** Tile: the one nobody uses is taken out of its place, and put back. */
function Tile({ run }: { run: number }) {
  const out = usePressed(run, 1700);
  return (
    <div className="moon-tray w-[248px] !rounded-[17px] !p-1">
      <div className="moon-keycase grid h-[166px] content-evenly px-3">
        {[SAMPLE_KEYS[0]!, SAMPLE_KEYS[4]!, SAMPLE_KEYS[1]!].map((k, i) => (
          <CutKey key={k.id} id={`tile-key-${i}`} days={k.calls} ends={k.ends} cap={[0, 3, 1][i]} idle={i === 1} out={i === 1 && out} />
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { Proof, Tile };
