"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { ColorField, ColorPicker, contrast, parseColor } from "@/registry/moonlit/color-picker";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/colour";

const white = parseColor("#ffffff")!;
/** Black or white, whichever can be read on it. */
const inkOn = (c: string) => (contrast({ ...parseColor(c)!, a: 1 }, white) >= 4.5 ? "#ffffff" : "#0c0d10");

/** What the colour is for: a page that wears it. */
function Sample({ colour }: { colour: string }) {
  const ink = inkOn(colour);
  return (
    <div style={{ "--c": colour, "--on": ink } as React.CSSProperties} className="light w-full max-w-[330px] rounded-[14px] bg-card p-6 text-[13px]/[18px] tracking-[-0.006em] shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)]">
      <p className="text-[19px]/[24px] font-[570] tracking-[-0.02em] text-foreground">Print your own calendar</p>
      <p className="mt-1.5 text-pretty text-muted-foreground">
        Twelve photographs, one good paper, posted in a week. <span className="font-[520] text-(--c) underline decoration-1 underline-offset-3">See the paper</span>
      </p>
      <div className="mt-4 flex items-center gap-2">
        <span className="flex h-9 items-center gap-2 rounded-[10px] bg-(--c) px-3.5 text-[13.5px] font-[560] text-(--on) shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1),inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(0_0_0/0.18)]">
          Start with January <ArrowRight className="size-3.5" />
        </span>
      </div>
      <ul className="mt-5 space-y-2.5 border-t pt-4 text-foreground">
        {["Choose your photographs", "Pick a paper", "Check the proof"].map((t, i) => (
          <li key={t} className="flex items-center gap-2.5">
            {i < 2 ? (
              <span className="grid size-[18px] place-items-center rounded-full bg-(--c) text-(--on)">
                <Check className="size-3" strokeWidth={3} />
              </span>
            ) : (
              <span className="size-[18px] rounded-full shadow-[inset_0_0_0_1.5px_var(--moon-border-strong)]" />
            )}
            <span className={i < 2 ? "text-muted-foreground" : ""}>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Accent() {
  const [colour, setColour] = useState("#3e63dd");
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-wrap items-center justify-center gap-x-10 gap-y-8">
      <ColorPicker aria-label="Accent" value={colour} onValueChange={setColour} />
      <Sample colour={colour} />
    </div>
  );
}

function Form() {
  const [colour, setColour] = useState("#b3541e");
  return (
    <div className="mx-auto grid w-full max-w-[330px] gap-4 pb-[400px] text-[13px]/[18px]">
      <div className="grid gap-1.5">
        <label htmlFor="label-colour" id="label-colour-name" className="font-[540] text-foreground">
          Label colour
        </label>
        <ColorField defaultOpen id="label-colour" name="label" aria-labelledby="label-colour-name" value={colour} onValueChange={setColour} />
        <p className="text-muted-foreground">Used on the spine and in the list of folders.</p>
      </div>
      <div className="flex items-center gap-2.5 rounded-[12px] bg-card px-3 py-2.5 shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)]">
        <span className="h-8 w-1.5 rounded-full" style={{ background: colour }} />
        <span className="flex-1 font-[520] text-foreground">Receipts, 2026</span>
        <span className="text-muted-foreground tabular-nums">48 files</span>
      </div>
    </div>
  );
}

const mine = ["#0f766e", "#3e63dd", "#7c3aed", "#db2777", "#d97706", "#0c0d10"];

function Clear() {
  const [colour, setColour] = useState("#db2777b3");
  return (
    <div className="mx-auto w-full max-w-[330px]">
      <ColorPicker aria-label="Highlight" opacity swatches={mine} value={colour} onValueChange={setColour} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "field") return <Form />;
  if (state === "clear") return <Clear />;
  return <Accent />;
}

const walk = ["#3e63dd", "#6557d9", "#c2410c", "#0f8a6a"];

/** Tile: the marker walks to the next colour and the page of chips turns with it. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((n) => (n + 1) % walk.length);
  }, [run]);
  return (
    <div className="w-[222px]">
      <ColorPicker bare words={[]} value={walk[i]} className="[&_[data-slot=moon-color-page]~*:not([data-slot=moon-color-hue])]:hidden" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
