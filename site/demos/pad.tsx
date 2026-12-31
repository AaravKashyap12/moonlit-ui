"use client";

import { useEffect, useRef, useState } from "react";
import { XYPad, type PadValue } from "@/registry/moonlit/xy-pad";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/pad";

const shadow = (x: number, y: number) => `0 ${x}px ${y}px rgb(20 24 40 / ${(0.34 - y * 0.006).toFixed(3)}), 0 0 0 0.5px rgb(20 24 40 / 0.14)`;
const card = (x: number, y: number) => <i className="block h-[21px] w-[30px] rounded-[5px] bg-white" style={{ boxShadow: shadow(x, y) }} />;
const letter = (x: number, y: number) => (
  <i className="block text-foreground not-italic" style={{ fontWeight: x, fontSize: y, lineHeight: 1, letterSpacing: "-0.03em" }}>
    a
  </i>
);
const button = (x: number, y: number) => <i className="block rounded-[var(--r)] bg-[#2f5bff] dark:bg-[#7f9bff]" style={{ width: 14 + y * 1.15, height: 10 + y * 0.62, "--r": `${(x / 24) * (5 + y * 0.31)}px` } as React.CSSProperties} />;

function Shadow() {
  const [v, setV] = useState<PadValue>({ x: 5, y: 12 });
  return (
    // a shadow needs something light to fall on, so by night it has a sheet of its own
    <div className="flex w-full max-w-[380px] flex-col items-center gap-7 dark:gap-3 dark:[&_.moon-pad-field]:bg-[#e6e8ee] dark:[&_.moon-pad-puck]:bg-[#e6e8ee]">
      <div className="grid w-full place-items-center rounded-[18px] dark:bg-[#e6e8ee] dark:py-9">
      <div className="grid h-[84px] w-[196px] content-center gap-1.5 rounded-[15px] bg-white px-5 text-start" style={{ boxShadow: shadow(v.x, v.y) }}>
        <p className="text-[14px]/[18px] font-[580] text-[#14182a]">Night train</p>
        <p className="text-[12.5px]/[16px] text-[#5b6072]">Platform 4, 22:10</p>
      </div>
      </div>
      <XYPad label="Shadow" x={{ label: "Height", min: 0, max: 12, unit: "px" }} y={{ label: "Softness", min: 0, max: 24, unit: "px" }} sample={card} value={v} onValueChange={setV} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto flex w-full justify-center">
      {state === "shadow" && <Shadow />}
      {state === "letter" && <XYPad label="Letter" x={{ label: "Weight", min: 100, max: 900, step: 10 }} y={{ label: "Size", min: 12, max: 44, unit: "px" }} sample={letter} defaultValue={{ x: 560, y: 34 }} />}
      {state === "button" && <XYPad label="Button" x={{ label: "Roundness", min: 0, max: 24 }} y={{ label: "Padding", min: 4, max: 24, unit: "px" }} sample={button} defaultValue={{ x: 8, y: 14 }} />}
    </div>
  );
}

const path: PadValue[] = [{ x: 560, y: 34 }, { x: 220, y: 40 }, { x: 860, y: 20 }, { x: 560, y: 34 }];
/** Tile: the puck goes from sample to sample. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    const later = [1, 2, 3].map((n) => window.setTimeout(() => setI(n), (n - 1) * 760));
    return () => {
      later.forEach(clearTimeout);
      setI(0);
    };
  }, [run]);
  return (
    <div className="w-[370px]" style={{ zoom: 0.64 }}>
      <XYPad label="Letter" x={{ label: "Weight", min: 100, max: 900, step: 10 }} y={{ label: "Size", min: 12, max: 44, unit: "px" }} sample={letter} value={path[i]} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
