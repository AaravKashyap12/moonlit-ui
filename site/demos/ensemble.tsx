"use client";

import { useEffect, useRef } from "react";
import { Ensemble, type EnsemblePart } from "@/registry/moonlit/ensemble";
import type { Demo } from "./types";
import { parts as made, TOGETHER_SECONDS } from "./ensemble-sound";
import { part } from "@/site/parts/ensemble";

/** Ten a second, 0 to z: how loud each part is, so it can be read before there is any sound. */
const read = (s: string) => [...s].map((c) => "0123456789abcdefghijklmnopqrstuvwxyz".indexOf(c) / 35);
const four: EnsemblePart[] = [
  { name: "Bell", src: made.bell, peaks: read("00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000xib742liakqga64cte8532110tjc743211jpfa64hte9532110zuha64njakkb742cujc743211vsga64211ijc743arg9632110unf953211") },
  { name: "Piano", src: made.piano, peaks: read("0uxmfb85432111000000000000xule96432eqlgca63puojfb96xynfa6432esmhea73oxrkgd97zvld96432gqkfc962ovnidb85xtjc85422hpieb962oumhdb85yuic85321fpieb852ntlgca75zyoga7432eqlgda73owpkfc96xwjd86422brkfc962ovogea95ipmea7532") },
  { name: "Bass", src: made.bass, peaks: read("000000000000000000000000000000000000000000000000000rxvrpmkifbd9dpnliged81ifaqzwsqnljfbebdqpnkige81ihbsvrpmkigdac7cqoljhfd81hfarnkigedc9afcdqoljhfd81ga6syvspmkifagbdmhedba951ifaqzwsqnljfbebdqqnkige81ihbnqonmkjih") },
  { name: "Drums", src: made.kit, peaks: read("00000000000000000000000000000000000000000000000000000000000000000000000000000000000000002102102200400z70100720010100mi24710100z70100720010100mi24710100z70100720010100mi24710100z70100720010100mi24710100721000000") },
];

function Proof({ state }: { state: string }) {
  if (state === "two") return <Ensemble key="two" title="Together, for two" by="Ada Okafor" parts={four.slice(1, 3)} seconds={TOGETHER_SECONDS} className="max-w-[460px]" />;
  return <Ensemble key="four" title="Together" by="Ada Okafor" parts={four} seconds={TOGETHER_SECONDS} />;
}

/** Tile: one part is picked out, and the others fall back. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    const names = box.current!.querySelectorAll<HTMLButtonElement>(".moon-ensemble-names button");
    const it = names[(run - 1) % names.length];
    it.click();
    const t = setTimeout(() => it.click(), 1500);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div ref={box} inert className="w-[240px] [&_.moon-ensemble]:rounded-[14px] [&_.moon-ensemble]:p-[3px] [&_.moon-ensemble]:[--moon-ensemble-row:38px] [&_.moon-ensemble-body]:rounded-[11px] [&_.moon-ensemble-body]:p-2 [&_.moon-ensemble-head]:hidden [&_.moon-ensemble-names]:me-1 [&_.moon-ensemble-names_button]:min-h-0 [&_.moon-ensemble-names_span]:px-1.5 [&_.moon-ensemble-names_span]:text-[12px]">
      <Ensemble title="Together" parts={four} seconds={TOGETHER_SECONDS} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
