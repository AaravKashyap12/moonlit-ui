"use client";

import { useEffect, useState } from "react";
import { Highlight, Highlighter, type HighlighterMark } from "@/registry/moonlit/highlighter";
import type { Demo } from "./types";
import { part } from "@/site/parts/highlighter";

const first = "Moths do not fly toward the light. They turn their backs to it.";
const marks: HighlighterMark[] = [{ id: "a", start: 35, end: 63, color: "yellow", text: "They turn their backs to it." }];

function Reader() {
  return (
    <div className="mx-auto w-full max-w-[560px] rounded-[18px] bg-muted p-[5px] shadow-[inset_0_0_0_1px_var(--border)]">
      <Highlighter label="Why moths circle a lamp" defaultMarks={marks} className="[&_.moon-highlighter-tray]:px-3 [&_.moon-highlighter-page]:rounded-[14px] [&_.moon-highlighter-page]:bg-card [&_.moon-highlighter-page]:px-7 [&_.moon-highlighter-page]:py-6 [&_.moon-highlighter-page]:shadow-(--moon-elevation-sheet) max-sm:[&_.moon-highlighter-page]:px-5">
        <p className="text-[21px]/[29px] font-[560] tracking-[-0.018em] text-pretty">{first}</p>
        <div className="mt-4 space-y-3.5 text-[15px]/[25px] text-foreground/85">
          <p>
            For millions of years the brightest thing at night was the sky, so an insect that kept its back to the brightness was the right way up. A lamp
            breaks the rule. Each time the moth passes, it tilts to put its back to the bulb, loses its line, and swings round again.
          </p>
          <p>High-speed cameras showed it in 2024. Insects that passed straight over a lamp rolled upside down and dropped out of the air.</p>
        </div>
      </Highlighter>
    </div>
  );
}

function Phrases() {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <h3 className="text-[clamp(30px,6.4vw,52px)] leading-[1.12] font-[620] tracking-[-0.04em] text-balance">
        Read the whole contract. Or read <Highlight delay={260}>the four lines that matter.</Highlight>
      </h3>
      <p className="mt-5 max-w-[52ch] text-[16px]/[27px] text-muted-foreground">
        We go through every page and mark <Highlight color="green" delay={1500} className="text-foreground">what is fair</Highlight>,{" "}
        <Highlight color="pink" delay={2050} className="text-foreground">what is not, and anything they would rather you did not notice</Highlight>, in plain words.
      </p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "phrases" ? <Phrases /> : <Reader />;
}

/** Tile: the pen goes over the words again. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState<"still" | boolean>("still");
  useEffect(() => {
    if (!run) return;
    setOn(false);
    const t = setTimeout(() => setOn(true), 60);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <p inert className="w-[250px] text-[25px]/[35px] font-[600] tracking-[-0.025em]">
      Moths <Highlight key={String(on)} on={on}>turn their backs</Highlight> to <Highlight key={`b${on}`} on={on} delay={420} color="blue">the light.</Highlight>
    </p>
  );
}

export const demo: Demo = { part, Proof, Tile };
