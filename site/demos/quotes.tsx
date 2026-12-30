"use client";

import { useEffect, useState } from "react";
import { Quotes, type Quote } from "@/registry/moonlit/quotes";
import type { Demo } from "./types";
import { part } from "@/site/parts/quotes";

const THREE: Quote[] = [
  { score: 2, text: "It took me a week to find the export.", who: "Sample person one", after: { kind: "done", text: "It is on every page now, at the top." } },
  { score: 4, text: "We have one meeting fewer, and nobody has asked for it back.", who: "Sample person two", role: "a team of nine" },
  { score: 5, text: "I look forward to Mondays, which worries me.", who: "Sample person three" },
];
function Proof({ state }: { state: string }) {
  const quotes = state === "none" ? [] : state === "one" ? THREE.slice(1, 2) : state === "three" ? THREE : undefined;
  return <Quotes key={state} quotes={quotes} title={state === "one" || state === "three" ? "What people say" : undefined} since="on 3 December" total={state === "some" ? 214 : undefined} all={{ label: "Read them all", href: "#" }} className="mx-auto max-w-[1000px]" />;
}

const SAID = ["“It lost an hour of my work.”", "“It’s fine. I’d like it blue.”", "“My mother uses it.”"];
const TINT = ["var(--moon-amber)", "var(--moon-subtle-foreground)", "var(--moon-success)"];
/** Tile: from the harshest to the kindest. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!run) return;
    const ts = [1, 2, 0].map((s, k) => setTimeout(() => setAt(s), k * 1150));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[238px]">
      <p key={at} className={`flex h-[78px] items-end text-[25px]/[30px] font-[540] tracking-[-0.035em] text-balance ${run ? "moon-arrive" : ""}`}>
        {SAID[at]}
      </p>
      <div className="mx-2 mt-3">
        <div className="moon-quotes-line">
          {TINT.map((c, i) => (
            <span key={c} className="moon-quotes-mark" data-on={i === at ? "" : undefined} style={{ "--at": i / 2, "--mark": c } as React.CSSProperties} />
          ))}
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
