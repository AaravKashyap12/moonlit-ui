"use client";

import { useEffect, useState } from "react";
import { Questions } from "@/registry/moonlit/questions";
import type { Demo } from "./types";
import { part } from "@/site/parts/questions";

const LONG = [
  { ask: "How many people can use it?", word: "As many as you like", why: "You pay for each one, and there is no size at which we make you ring us." },
  { ask: "When do I pay?", word: "On the first of the month", why: "For the month just gone, so you never pay for somebody who has left." },
  { ask: "Who owns what we write?", word: "You do", why: "All of it, always. We only keep it for you." },
];
function Proof({ state }: { state: string }) {
  return <Questions key={state} questions={state === "long" ? LONG : undefined} className="mx-auto max-w-[1080px] [--moon-questions-ground:var(--card)]" />;
}

const SAID = [["Can I leave whenever I like?", "Yes"], ["What does it cost?", "£8"], ["Do you read our notes?", "Never"]];
/** Tile: three questions, three words. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!run) return;
    const ts = [1, 2, 0].map((q, k) => setTimeout(() => setI(q), k * 1050));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[236px]">
      <p className="text-[13px]/[18px] text-muted-foreground">{SAID[i][0]}</p>
      <p key={i} className="flex h-[104px] items-center overflow-clip text-[92px]/none font-[600] tracking-[-0.065em]">
        {[...SAID[i][1]].map((c, k) => (
          <span key={k} className={run ? "moon-questions-letter" : undefined} style={{ "--i": k } as React.CSSProperties}>
            {c}
          </span>
        ))}
      </p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
