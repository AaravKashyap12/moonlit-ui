"use client";

import { useEffect, useRef, useState } from "react";
import { ReactionBar, type Reaction } from "@/registry/moonlit/reaction-bar";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/reactions";

const text = "The proofs came back this morning. The hare in the margin is perfect, but page twelve is a shade too dark. Shall we reprint on Thursday?";
const some: Reaction[] = [
  { kind: "heart", by: "Theo", on: "The hare in the margin is perfect" },
  { kind: "heart", by: "Sara", on: "The hare in the margin is perfect" },
  { kind: "thumb", by: "Ines", on: "Shall we reprint on Thursday" },
  { kind: "party", by: "Theo" },
];
const long = "Three things from the binders. The thread arrives on Monday, so sewing can start a day early. They have found a grey cloth that matches the first edition almost exactly, and it costs a little less. The slipcases will be late: ten days, perhaps twelve. I ring them at 10:30 to press for sooner. None of this moves the launch, but we should tell the shops before the weekend.";

function From({ name, when }: { name: string; when: string }) {
  return (
    <p className="flex items-center gap-2 text-[13px]/[18px]">
      <span className="grid size-6 place-items-center rounded-full bg-[#12925a] text-[10.5px] font-[620] text-white">{name.slice(0, 1)}</span>
      <span className="font-[560] text-foreground">{name}</span>
      <span className="text-muted-foreground tabular-nums">{when}</span>
    </p>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[420px]">
      <ReactionBar key={state} text={state === "long" ? long : text} from={<From name="Kofi" when="09:12" />} defaultValue={state === "message" ? some : state === "long" ? [{ kind: "party", by: "Theo", on: "so sewing can start a day early" }, { kind: "done", by: "Ines", on: "but we should tell the shops before the weekend" }] : []} />
    </div>
  );
}

const steps: Reaction[][] = [[], [{ kind: "heart", by: "You", on: "The hare in the margin is perfect" }]];

/** Tile: a heart lands on the words it is for. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(1);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setOn(0);
    const t = window.setTimeout(() => setOn(1), 420);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[330px]" style={{ zoom: 0.78 }}>
      <ReactionBar text="The proofs came back this morning. The hare in the margin is perfect." value={steps[on]} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
