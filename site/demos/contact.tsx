"use client";

import { useEffect, useState } from "react";
import { Contact } from "@/registry/moonlit/contact";
import type { Demo } from "./types";
import { part } from "@/site/parts/contact";

const no = async () => {
  await new Promise((r) => setTimeout(r, 300));
  throw new Error("");
};
function Proof({ state }: { state: string }) {
  return <Contact key={state} now={state === "night" ? new Date(2027, 0, 8, 21, 15) : undefined} onSend={state === "failed" ? no : undefined} className="mx-auto max-w-[760px]" />;
}

const DESKS = [[[0.08, 0.34], [0.72, 0.98]], [[0.18, 0.44], [0.8, 1]], [[0.24, 0.36]]] as const;
/** Tile: write later, and hear tomorrow. */
function Tile({ run }: { run: number }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!run) return;
    setLate(true);
    const t = setTimeout(() => setLate(false), 1700);
    return () => clearTimeout(t);
  }, [run]);
  const [a, b] = late ? [0.5, 0.78] : [0.2, 0.29];
  return (
    <div className="w-[248px]">
      <p className="text-[21px]/[27px] font-[590] tracking-[-0.034em]">{late ? "Tomorrow at 09:35" : "14:20"}</p>
      <p className="text-[12.5px] text-muted-foreground">is when you’d hear from us</p>
      <div className="moon-desks mt-3 !pb-1" style={{ "--told": "0px" } as React.CSSProperties}>
        <span className="moon-desks-night !bottom-0" style={{ left: "46%", right: "30%" }} />
        {DESKS.map((d, i) => (
          <div key={i} className="moon-desks-row !h-5">
            <span className="moon-desks-line">
              {d.map(([p, q]) => (
                <span key={p} className="moon-desks-here !top-1" data-on={a >= p && a < q ? "" : undefined} style={{ "--a": p, "--b": q } as React.CSSProperties} />
              ))}
            </span>
          </div>
        ))}
        <span className="moon-desks-wait" style={{ "--a": a, "--b": b } as React.CSSProperties} />
        <span className="moon-desks-hear !bottom-0" style={{ "--b": b } as React.CSSProperties} />
        <span className="absolute top-1.5 bottom-0 w-[1.5px] bg-foreground" style={{ left: `${a * 100}%`, transition: "left 460ms cubic-bezier(.2,.8,.12,1)" }} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
