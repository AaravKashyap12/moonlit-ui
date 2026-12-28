"use client";

import { useEffect, useRef, useState } from "react";
import { Slider } from "@/registry/moonlit/slider";
import type { Demo } from "./types";
import { part } from "@/site/parts/slider";

function Proof({ state }: { state: string }) {
  const [leading, setLeading] = useState(22);
  const [fee, setFee] = useState(2.5);

  if (state === "fee")
    return (
      <div className="mx-auto w-full max-w-[420px] rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
        <Slider
          label="Late fee"
          value={fee}
          onValueChange={setFee}
          min={0}
          max={10}
          step={0.5}
          ticks={{ minor: 0.5, major: 1 }}
          format={{ style: "unit", unit: "percent", maximumFractionDigits: 1 }}
          locale="en-US"
        />
        <p className="mt-2 text-[13px] text-muted-foreground">
          On a £4,800 invoice that is{" "}
          <span className="font-medium text-foreground tabular-nums">£{((4800 * fee) / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}</span> a month.
        </p>
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-[420px] rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
      <Slider label="Leading" value={leading} onValueChange={setLeading} min={14} max={34} step={1} ticks={{ minor: 1, major: 5 }} unit="pt" locale="en-US" />
      <p className="mt-3 border-t pt-4 text-[15px] text-foreground" style={{ lineHeight: `${leading}px` }}>
        Northfield has paid eleven of twelve invoices on time this year. The twelfth is six days late, and a reminder went out yesterday.
      </p>
    </div>
  );
}

/** Tile: the paper thumb travels along the rule and the ticks behind it ink in. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState(18);
  const from = useRef(18);
  useEffect(() => {
    if (!run) return;
    const start = from.current;
    const end = start < 25 ? 30 : 18;
    from.current = end;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(end);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 520);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(start + (end - start) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  return (
    <div className="w-60">
      <Slider label="Leading" value={value} onValueChange={setValue} min={14} max={34} ticks={{ minor: 1, major: 5 }} unit="pt" locale="en-US" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-2 rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex justify-between text-sm">
        <label className="font-medium">{state === "fee" ? "Late fee" : "Leading"}</label>
        <span className="text-gray-500">{state === "fee" ? "2.5%" : "22"}</span>
      </div>
      <input type="range" defaultValue={40} className="w-full accent-blue-600" />
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
