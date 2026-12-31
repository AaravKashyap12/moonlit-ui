"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { ModelChoices, ModelPicker, type ModelChoice } from "@/registry/moonlit/model-picker";
import type { Demo } from "./types";
import { part } from "@/site/parts/model-picker";

const MODELS: ModelChoice[] = [
  { id: "quick", name: "Quick", note: "Short answers and tidying up", price: { in: 0.2, out: 0.8 }, first: 0.4, speed: 260, room: 128_000, record: "Enough for 3 of your last 10 like this" },
  { id: "everyday", name: "Everyday", note: "Most things, most days", price: { in: 2, out: 8 }, first: 0.9, speed: 120, room: 200_000, record: "Enough for 8 of your last 10 like this" },
  { id: "thorough", name: "Thorough", note: "Thinks first, then writes", price: { in: 12, out: 48 }, first: 9, speed: 62, room: 400_000, record: "Better than Everyday for 2 of your last 10" },
  { id: "pocket", name: "On this laptop", note: "Nothing leaves it", price: { in: 0, out: 0 }, first: 1, speed: 30, room: 8_000 },
];
/** A question with a contract to read, and a month of asking. */
const ASK = { in: 14_000, out: 900 };
const MONTH = { in: 9_000_000, out: 700_000 };
const bare = MODELS.map(({ record: _, ...m }) => m);

function Choices(props: Partial<React.ComponentProps<typeof ModelChoices>>) {
  const [value, setValue] = useState("everyday");
  return (
    <div className="rounded-2xl bg-card p-2 py-3 shadow-[0_0_0_1px_var(--moon-border-strong)]">
      <ModelChoices models={MODELS} ask={ASK} month={MONTH} value={value} onChange={setValue} {...props} />
    </div>
  );
}
function FromButton() {
  const [value, setValue] = useState("everyday");
  return (
    <div className="flex min-h-[470px] flex-col justify-end">
      <div className="rounded-2xl bg-card p-4 text-[15px]/6 shadow-[0_0_0_1px_var(--moon-border-strong)]">
        <p>Is there anything in this lease I should worry about before I sign it?</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[13px] text-muted-foreground">unit-9-lease.pdf</span>
          <ModelPicker models={MODELS} ask={ASK} month={MONTH} value={value} onChange={setValue} />
        </div>
      </div>
    </div>
  );
}
function State({ state }: { state: string }) {
  switch (state) {
    case "button":
      return <FromButton />;
    case "bare":
      return <Choices models={bare.slice(0, 3)} month={undefined} ask={{ in: 300, out: 200 }} />;
    case "long":
      return <Choices models={[{ ...MODELS[1]!, name: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, the second of its name", note: "Good for most things that anybody in the studio is likely to ask of it on any day of the week" }, { ...MODELS[2]!, first: 240 }, MODELS[3]!]} />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Choices models={bare.map((m, i) => ({ ...m, name: ["سريع", "يومي", "متأنٍّ", "على هذا الجهاز"][i]!, note: ["إجابات قصيرة", "لمعظم الأشياء", "يفكر أولًا", ""][i]! }))} words={{ title: "لهذا السؤال", month: (c) => `نحو ${c} في الشهر`, more: (b) => `أكثر بـ ${b}`, less: (b) => `أقل بـ ${b}`, short: (p) => `طويل عليه. يتسع لـ ${Math.floor(p * 100)}%`, seconds: (s) => `${s.toFixed(s < 10 ? 1 : 0)} ث`, running: (s, n) => `${Math.floor(s)} من ${n.toFixed(0)} ث` }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Choices />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[360px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: three waits set off together, three times as fast as they really are. */
function Tile({ run }: { run: number }) {
  const rows = [
    ["Quick", "0.4p", 3.9],
    ["Everyday", "3.5p", 8.4],
    ["Thorough", "21p", 23.5],
  ] as const;
  const [s, setS] = useState(24);
  useEffect(() => {
    if (!run || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let raf = requestAnimationFrame(function step(t) {
      const now = Math.max(0, ((t - start) / 1000) * 3);
      setS(now);
      if (now < 24) raf = requestAnimationFrame(step);
    });
    return () => (cancelAnimationFrame(raf), setS(24));
  }, [run]);
  return (
    <div className="moon-model grid w-[232px] gap-3.5">
      {rows.map(([name, price, wait]) => (
        <div key={name}>
          <div className="flex justify-between">
            <strong className="font-[560]">{name}</strong>
            <span className="moon-model-price">{price}</span>
          </div>
          <span className="moon-model-wait !mt-1 !grid-cols-[minmax(0,1fr)_34px]">
            <span style={{ width: `${(wait / 23.5) * 100}%`, "--model-first": name === "Thorough" ? "38%" : "10%", "--model-run": Math.min(1, s / wait) } as React.CSSProperties}>
              <i />
            </span>
            <span>{Math.round(Math.min(s, wait))} s</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
