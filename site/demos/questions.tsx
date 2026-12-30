"use client";

import { useEffect, useState } from "react";
import { Questions } from "@/registry/moonlit/questions";
import type { Demo } from "./types";
import { part } from "@/site/parts/questions";

function Proof() {
  return <Questions className="mx-auto max-w-[1080px]" />;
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
