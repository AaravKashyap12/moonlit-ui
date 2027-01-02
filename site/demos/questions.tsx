"use client";

import { useEffect, useState } from "react";
import { QuestionPoster, Questions, type Question } from "@/registry/moonlit/questions";
import type { Demo } from "./types";

const LONG: Question[] = [
  { ask: "How many people can use it?", word: "As many as you like", picture: "chairs", why: "You pay for each one, and there is no size at which we make you ring us." },
  { ask: "When do I pay?", word: "On the first of the month", picture: "calendar", why: "For the month just gone, so you never pay for somebody who has left." },
  { ask: "Who owns what we write?", word: "You do", picture: "pencil", why: "All of it, always. We only keep it for you." },
];
function Proof({ state }: { state: string }) {
  return <Questions key={state} questions={state === "long" ? LONG : undefined} className="mx-auto max-w-[1080px] [--moon-questions-ground:var(--card)]" />;
}

const SAID = [
  { ask: "Can I leave whenever I like?", word: "Yes", picture: "door" },
  { ask: "What does it cost?", word: "£8", picture: "coins" },
  { ask: "Do you read what we write?", word: "Never", picture: "diary" },
] as const;
/** Tile: three questions, and each answered in a word. */
function Tile({ run }: { run: number }) {
  const [{ at, was }, setAt] = useState<{ at: number; was: number | null }>({ at: 0, was: null });
  useEffect(() => {
    if (!run) return;
    const go = (q: number) => setAt((s) => ({ at: q, was: s.at }));
    const ts = [1, 2, 0].map((q, k) => setTimeout(() => go(q), 60 + k * 1350));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  const poster = (i: number) => ({ word: SAID[i]!.word, picture: SAID[i]!.picture });
  return (
    <div className="moon-questions-wall !h-[176px] !min-h-0 w-[232px] !rounded-none !bg-transparent !shadow-none [--pad:0px] [--tallest:64px]">
      {was !== null && <QuestionPoster key={`was-${was}`} {...poster(was)} leaving className="[&_.moon-questions-thing]:!w-[152px] [&_.moon-questions-word]:absolute [&_.moon-questions-word]:bottom-1 [&_.moon-questions-word]:w-[112px]" />}
      <QuestionPoster key={at} {...poster(at)} still={was === null} className="[&_.moon-questions-thing]:!right-0 [&_.moon-questions-thing]:!w-[152px] [&_.moon-questions-word]:absolute [&_.moon-questions-word]:bottom-1 [&_.moon-questions-word]:w-[112px]" />
      <p className="absolute top-0 left-0 w-[104px] text-[12.5px]/[17px] tracking-[-0.008em] text-muted-foreground">{SAID[at]!.ask}</p>
    </div>
  );
}

export const demo: Demo = { Proof, Tile };
