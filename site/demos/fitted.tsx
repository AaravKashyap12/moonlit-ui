"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Fitted } from "@/registry/moonlit/fitted";
import type { Demo } from "./types";
import { part } from "@/site/parts/fitted";

const WORDS = "Good bread is mostly a matter of waiting";

/** A poster on a proofing sheet: pull its edge, or write your own. */
function Poster() {
  const [words, setWords] = useState(WORDS);
  const [share, setShare] = useState(100);
  const sheet = useRef<HTMLDivElement>(null);
  const hold = useRef<{ x: number; share: number } | null>(null);
  const id = useId();
  const least = 34;
  const put = (v: number) => setShare(Math.min(100, Math.max(least, v)));
  return (
    <div className="mx-auto w-full max-w-[760px]">
      <div ref={sheet} className="relative" style={{ minHeight: 420 }}>
        <div className="relative rounded-[18px] bg-(--moon-brand) p-[clamp(18px,4%,34px)] text-(--moon-brand-foreground)" style={{ width: `${share}%` }}>
          <Fitted>{words || " "}</Fitted>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Width of the poster"
            aria-valuemin={least}
            aria-valuemax={100}
            aria-valuenow={Math.round(share)}
            aria-valuetext={`${Math.round(share)}%`}
            className="group absolute inset-y-0 -right-3 grid w-6 cursor-ew-resize touch-none place-items-center rounded-full pointer-coarse:-right-3 pointer-coarse:w-10 pointer-coarse:justify-items-end pointer-coarse:pe-[8.5px]"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              hold.current = { x: e.clientX, share };
            }}
            onPointerMove={(e) => hold.current && put(hold.current.share + ((e.clientX - hold.current.x) / sheet.current!.clientWidth) * 100)}
            onPointerUp={() => (hold.current = null)}
            onPointerCancel={() => (hold.current = null)}
            onKeyDown={(e) => {
              const by = { ArrowRight: 4, ArrowLeft: -4, Home: -100, End: 100 }[e.key];
              if (!by) return;
              e.preventDefault();
              put(share + by);
            }}
          >
            <span className="h-11 w-[7px] rounded-full bg-card shadow-[0_0_0_1px_var(--moon-border-strong),0_1px_2px_rgb(12_13_16/0.16)]" />
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3 border-t pt-4 max-sm:flex-col max-sm:items-stretch">
        <label htmlFor={id} className="shrink-0 text-[13px] text-muted-foreground">Your words</label>
        <input
          id={id}
          value={words}
          maxLength={90}
          onChange={(e) => setWords(e.target.value)}
          className="h-9 min-w-0 flex-1 rounded-[10px] bg-card px-3 text-[14px] shadow-[inset_0_0_0_1px_var(--input)] outline-none focus-visible:shadow-[inset_0_0_0_1.5px_var(--moon-brand)] max-sm:h-11 max-sm:flex-none max-sm:text-[16px]"
        />
      </div>
    </div>
  );
}

function Page() {
  return (
    <div className="mx-auto w-full max-w-[880px]">
      <Fitted>Every line here is as wide as the page, and every stroke is as thick as the next.</Fitted>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "page" ? <Page /> : <Poster />;
}

/** Tile: the poster is made narrower, then wide again, and the words change lines. */
function Tile({ run }: { run: number }) {
  const [w, setW] = useState(216);
  useEffect(() => {
    if (!run) return;
    setW(138);
    const t = setTimeout(() => setW(216), 1150);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div inert className="grid h-[172px] w-[232px] place-items-center">
      <div className="rounded-[12px] bg-(--moon-brand) p-3 text-(--moon-brand-foreground) transition-[width] duration-700 ease-(--moon-ease-quiet)" style={{ width: w }}>
        <Fitted as="p" scale={0.86}>Good bread is mostly waiting</Fitted>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
