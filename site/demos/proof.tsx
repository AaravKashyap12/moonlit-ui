"use client";

import { useEffect, useState } from "react";
import { Proof as Marked } from "@/registry/moonlit/proof";
import type { Demo } from "./types";
import { part } from "@/site/parts/proof";

const was = `The bakery opens at six in the morning every day, and by half past six there is always a queue going round the corner. People come for the rye, which takes a period of two days to make and is gone in an hour.

If your late there is still tea. We have been utilising the same oven since 1931 and it has never once been cold.`;
const now = `The bakery opens at six, and by half past there is a queue round the corner. People come for the rye, which takes two days to make and is gone in an hour.

If you’re late there is still tea, and toast. We have used the same oven since 1931 and it has never been cold.`;
const terms = [
  "You can cancel at any time prior to the renewal date by contacting our customer service department in writing.",
  "You can cancel whenever you like, from your account page, up to the day before it renews.",
] as const;

function Proof({ state }: { state: string }) {
  if (state === "terms") return <Marked key="terms" was={terms[0]} now={terms[1]} by="Ines" />;
  return <Marked key="page" was={was} now={now} by="Ines" />;
}

const few = ["We have been utilising the same oven for many years.", "We have used the same oven since 1931."] as const;
/** Tile: marked, and then taken. */
function Tile({ run }: { run: number }) {
  const [taken, setTaken] = useState(false);
  useEffect(() => setTaken(run % 2 === 1), [run]);
  return (
    <div inert className="w-[236px] [&_.moon-proof-text]:text-[16px]">
      <Marked key={String(taken)} was={taken ? few[1] : few[0]} now={few[1]} controls={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
