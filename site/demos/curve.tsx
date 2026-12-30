"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Mail } from "lucide-react";
import { CurveEditor, curveCss, type Curve } from "@/registry/moonlit/curve-editor";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/curve";

/** Something real that moves with it: a note coming up in the corner of a small window. */
function Piece({ piece }: { piece: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div aria-hidden className="relative h-[250px] w-full max-w-[300px] overflow-clip rounded-[14px] bg-card text-[12.5px]/[17px] shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)]">
      <p className="flex items-center gap-2 border-b px-3.5 py-2.5 font-[550] text-foreground"><Mail className="size-3.5 text-muted-foreground" />Letters</p>
      {["The proofs are ready", "Paper for the spring list", "A question about page 12"].map((t, i) => (
        <p key={t} className="flex justify-between px-3.5 py-2 text-foreground">{t}<span className="text-muted-foreground tabular-nums">{["09:12", "08:40", "Mon"][i]}</span></p>
      ))}
      <div ref={piece} className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 rounded-[11px] bg-primary px-3 py-2.5 text-primary-foreground shadow-[0_1px_2px_rgb(0_0_0/0.25)]">
        <span className="grid size-[18px] place-items-center rounded-full bg-(--moon-success) text-(--moon-success-foreground)"><Check className="size-3" strokeWidth={3} /></span>
        <span className="font-[530]">Sent to Ines</span>
        <span className="ml-auto opacity-70">Undo</span>
      </div>
    </div>
  );
}

function Use() {
  const piece = useRef<HTMLDivElement>(null);
  const along = (c: Curve, ms: number) =>
    piece.current?.animate([{ transform: "translateY(70px)" }, { transform: "translateY(0)" }], { duration: ms, easing: curveCss(c), fill: "both" });
  return (
    <div className="mx-auto flex w-full max-w-[700px] flex-wrap items-center justify-center gap-x-9 gap-y-7">
      <CurveEditor aria-label="How the note arrives" defaultValue={[0.2, 0.8, 0.12, 1]} defaultDuration={640} onPlay={along} />
      <Piece piece={piece} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "over") return <div className="mx-auto w-full max-w-[344px]"><CurveEditor defaultValue={[0.34, 1.4, 0.5, 1]} defaultDuration={520} /></div>;
  return <Use />;
}

const curves: Curve[] = [[0.2, 0.8, 0.12, 1], [0.7, 0, 0.2, 1], [0.34, 1.4, 0.5, 1]];

/** Tile: the handles bend the line to the next curve. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((n) => (n + 1) % curves.length);
  }, [run]);
  return (
    <div className="w-[270px] [&_.moon-curve-foot]:hidden [&_.moon-curve-note]:hidden [&_.moon-curve-panel]:!bg-transparent [&_.moon-curve-panel]:!shadow-none [&_.moon-curve-values]:hidden">
      <CurveEditor value={curves[i]} className="!bg-transparent !p-0 !shadow-none" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
