"use client";

import { useEffect, useState } from "react";
import { QuestionPoster, Questions, type Question } from "@/registry/moonlit/questions";
import type { Demo } from "./types";
import { part } from "@/site/parts/questions";

const LONG: Question[] = [
  { ask: "How many people can use it?", word: "As many as you like", picture: "chairs", tone: "sky", why: "You pay for each one, and there is no size at which we make you ring us." },
  { ask: "When do I pay?", word: "On the first of the month", picture: "calendar", tone: "cream", why: "For the month just gone, so you never pay for somebody who has left." },
  { ask: "Who owns what we write?", word: "You do", picture: "pencil", tone: "mint", why: "All of it, always. We only keep it for you." },
];
function Proof({ state }: { state: string }) {
  return <Questions key={state} questions={state === "long" ? LONG : undefined} className="mx-auto max-w-[1080px] [--moon-questions-ground:var(--card)]" />;
}

const SAID = [
  { word: "Yes", picture: "door", tone: "yellow" },
  { word: "£8", picture: "coins", tone: "mint" },
  { word: "Never", picture: "diary", tone: "red" },
] as const;
/** Tile: three answers, pasted one over another. */
function Tile({ run }: { run: number }) {
  const [{ at, was }, setAt] = useState<{ at: number; was: number | null }>({ at: 0, was: null });
  useEffect(() => {
    if (!run) return;
    const go = (q: number) => setAt((s) => ({ at: q, was: s.at }));
    const ts = [1, 2, 0].map((q, k) => setTimeout(() => go(q), 60 + k * 1350));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="moon-questions-wall !h-[172px] !min-h-0 w-[244px] [--pad:13px] [--tallest:66px]" data-tone="yellow">
      {was !== null && <QuestionPoster key={`was-${was}`} {...SAID[was]!} leaving />}
      <QuestionPoster key={at} {...SAID[at]!} still={was === null} className="[&_.moon-questions-thing]:!w-[134px]" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
