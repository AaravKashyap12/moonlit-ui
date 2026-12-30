"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { Sampler } from "@/registry/moonlit/sampler";
import type { Demo } from "./types";
import { part } from "@/site/parts/sampler";
import { crowd, thanks, wools } from "./sampler-pattern";

const everyone = crowd(2400);
const LABEL = "A sampler: the words Thank you over a street of three houses";

function Growing() {
  const [n, setN] = useState(1046);
  return (
    <div className="mx-auto w-full max-w-[600px]">
      <Sampler pattern={thanks} inks={wools} people={everyone.slice(0, n)} label={LABEL} />
      <div className="mt-4 flex justify-center">
        <Button variant="outline" size="sm" onClick={() => setN((v) => v + 1)}><Plus aria-hidden />Add a person</Button>
      </div>
    </div>
  );
}

const small = ["..rr...rr..", ".rrrr.rrrr.", "rrrrrrrrrrr", "rrrrrrrrrrr", ".rrrrrrrrr.", "..rrrrrrr..", "...rrrrr...", "....rrr....", ".....r....."];
function Proof({ state }: { state: string }) {
  if (state === "done") return <Sampler key="done" className="mx-auto max-w-[600px]" pattern={thanks} inks={wools} people={everyone} label={LABEL} />;
  if (state === "small") return <Sampler key="small" className="mx-auto max-w-[300px]" pattern={small} inks={wools} people={everyone.slice(0, 31)} find={false} unit={["friend", "friends"]} label="A heart" />;
  return <Growing />;
}

/** Tile: a few more people. */
function Tile({ run }: { run: number }) {
  return (
    <div inert className="w-[252px] [&_.moon-sampler-foot]:hidden">
      <Sampler pattern={thanks} inks={wools} people={everyone.slice(0, 1046 + run * 14)} label={LABEL} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
