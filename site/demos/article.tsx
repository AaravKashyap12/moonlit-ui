"use client";

import { useEffect, useState } from "react";
import { Article, ArticlePaper } from "@/registry/moonlit/article";
import { harbour } from "@/registry/moonlit/harbour";
import type { Demo } from "./types";
import { part } from "@/site/parts/article";

const PLAIN = [
  { p: ["The kiln goes on at six in the morning.", [3, "Nobody is allowed to talk to it."] as [3, string], "By noon it is at eleven hundred degrees, and it stays there until dark."] },
  { p: [[2, "Everything in it was made by nine people in the last month."] as [2, string], "About one pot in twelve will not come out again.", [3, "Which one is never the one you would have guessed."] as [3, string]] },
  { h: "What we do with the broken ones" },
  { p: ["They go under the path to the gate.", [2, "It has been laid that way for forty years, and it is the best drained path in the county."] as [2, string]] },
];
function Proof({ state }: { state: string }) {
  const look = "mx-auto max-w-[660px] [--moon-article-ground:var(--card)]";
  if (state === "plain") return <Article key={state} title="One pot in twelve" opening="A day at the kiln, for anybody who has ever asked why a mug costs what it does." blocks={PLAIN} className={look} />;
  return <Article key={state} defaultMinutes={state === "short" ? 0 : undefined} className={look} />;
}

const HARBOUR = `data:image/svg+xml,${encodeURIComponent(harbour())}`;
/** Tile: the paper is folded up, pulled out, and left at two minutes. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState(0.8);
  useEffect(() => {
    if (!run) return;
    const ts = [0, 1, 0.8].map((q, i) => setTimeout(() => setOpen(q), 60 + i * 980));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="@container w-[240px]">
      <p className="ps-0.5 text-[15px]/[20px] font-[580] tracking-[-0.018em]">I have {open === 1 ? "2½ minutes" : open === 0 ? "a minute" : "2 minutes"}</p>
      <ArticlePaper picture={HARBOUR} open={open} className="mt-1 [--tall:140px]" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
