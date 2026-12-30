"use client";

import { useEffect, useRef, useState } from "react";
import { Count } from "@/registry/moonlit/count";
import { Envelope, Newsletter } from "@/registry/moonlit/newsletter";
import type { Demo } from "./types";
import { part } from "@/site/parts/newsletter";

function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "some") ["How it", "Things for", "Open days"].forEach((t) => [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.startsWith(t) && b.getAttribute("aria-pressed") === "true")?.click());
  }, [state]);
  return (
    <div ref={box}>
      <Newsletter key={state} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const AT = [2, 9, 17, 27, 34, 43, 52, 60, 70, 77, 88, 96];
/** Tile: some of them lie down, and the button counts. */
function Tile({ run }: { run: number }) {
  const [some, setSome] = useState(true);
  useEffect(() => {
    if (!run) return;
    setSome(false);
    const t = setTimeout(() => setSome(true), 1000);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[256px]">
      <div className="moon-post !h-[62px]">
        {AT.map((x, i) => (
          <span key={x} className="moon-post-letter" data-out={some && i % 3 ? "" : undefined} style={{ "--x": x / 100, "--up": i % 4 === 2 ? 10 : 0, "--lean": `${((i % 3) - 1) * 2}deg`, "--late": `${i * 24}ms` } as React.CSSProperties}>
            <Envelope at={i % 4} />
          </span>
        ))}
      </div>
      <span className="mt-5 grid h-10 place-items-center rounded-[10px] bg-foreground text-[13.5px] font-[560] text-background tabular-nums">
        <span>
          Send me <Count to={some ? 4 : 12} ms={600} /> a year
        </span>
      </span>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
