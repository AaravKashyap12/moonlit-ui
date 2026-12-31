"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { RunningTotal } from "@/registry/moonlit/running-total";
import type { Demo } from "./types";
import { part } from "@/site/parts/running-total";

const pounds = { style: "currency", currency: "GBP" } as const;
const shop = [
  { name: "Rye loaf", price: 4.8 },
  { name: "Salted butter", price: 3.65 },
  { name: "Blackcurrant jam", price: 6.95 },
];

function Basket() {
  const [many, setMany] = useState([2, 1, 0]);
  const total = shop.reduce((s, p, i) => s + p.price * many[i], 0);
  const put = (i: number, by: number) => setMany((m) => m.map((n, k) => (k === i ? Math.max(0, n + by) : n)));
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[20px] bg-muted p-[5px] shadow-[inset_0_0_0_1px_var(--border)]">
      <ul className="rounded-[15px] bg-card px-4 shadow-(--moon-elevation-sheet)">
        {shop.map((p, i) => (
          <li key={p.name} className="flex items-center gap-3 border-b py-2.5 last:border-b-0">
            <span className="flex min-w-0 flex-1 items-center justify-between gap-3 max-[360px]:flex-col max-[360px]:items-start max-[360px]:gap-0">
              <span className="text-[14px] font-[520]">{p.name}</span>
              <span className="text-[13px] text-muted-foreground tabular-nums">£{p.price.toFixed(2)}</span>
            </span>
            <span className="flex items-center rounded-[10px] shadow-[inset_0_0_0_1px_var(--border)]">
              <button type="button" aria-label={`One less ${p.name}`} disabled={!many[i]} onClick={() => put(i, -1)} className="grid size-8 cursor-pointer place-items-center rounded-[10px] disabled:opacity-30 pointer-coarse:size-11"><Minus className="size-3.5" aria-hidden /></button>
              <span className="w-5 text-center text-[13px] font-[540] tabular-nums">{many[i]}</span>
              <button type="button" aria-label={`One more ${p.name}`} onClick={() => put(i, 1)} className="grid size-8 cursor-pointer place-items-center rounded-[10px] pointer-coarse:size-11"><Plus className="size-3.5" aria-hidden /></button>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-start justify-between gap-4 px-4 pt-2.5 pb-1">
        <p className="pt-[11px] text-[14px] text-muted-foreground">Total</p>
        <RunningTotal value={total} format={pounds} locale="en-GB" announce className="text-[34px] font-[580] tracking-[-0.03em]" />
      </div>
    </div>
  );
}

function Raised() {
  const [sum, setSum] = useState(8947);
  return (
    <div className="mx-auto w-full max-w-[520px] text-center">
      <p className="text-[14px] text-muted-foreground">Raised for the village hall roof</p>
      <RunningTotal value={sum} format={{ ...pounds, maximumFractionDigits: 0 }} locale="en-GB" announce className="mt-1 text-[clamp(56px,15vw,92px)] font-[600] tracking-[-0.045em]" />
      <div className="mt-2 flex justify-center gap-2">
        {[5, 78, 1250].map((n) => <Button key={n} variant="secondary" onClick={() => setSum((s) => s + n)}>Give £{n.toLocaleString("en-GB")}</Button>)}
      </div>
    </div>
  );
}

function Live() {
  const [n, setN] = useState(128406);
  useEffect(() => {
    const t = setInterval(() => !document.hidden && setN((v) => v + 1 + Math.floor(Math.random() * 9)), 620);
    return () => clearInterval(t);
  }, []);
  return (
    <p className="mx-auto w-full max-w-[420px] text-center text-[15px] text-muted-foreground">
      <RunningTotal value={n} working={false} locale="en-GB" className="me-2 text-[22px] font-[580] tracking-[-0.02em] text-foreground" />letters delivered today
    </p>
  );
}

function Proof({ state }: { state: string }) {
  return state === "raised" ? <Raised /> : state === "live" ? <Live /> : <Basket />;
}

const MORE = 57.75;
/** Tile: what is to be added stands under the figures, and then the sum is done. */
function Tile({ run }: { run: number }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!run) return;
    setBusy(true);
    const t = setTimeout(() => setBusy(false), 2500);
    return () => clearTimeout(t);
  }, [run]);
  const value = 148.5 + run * MORE;
  const [figures, under] = [value, MORE].map((n) => n.toLocaleString("en-GB", pounds).slice(1));
  const from = figures.length - under.length;
  return (
    <div inert className="relative text-[50px] font-[600] tracking-[-0.04em]">
      <RunningTotal value={value} format={pounds} locale="en-GB" />
      {/* the same working, waiting: each figure under its own */}
      <span aria-hidden data-working className="moon-total invisible absolute inset-0 transition-opacity duration-300 *:[animation:none] [&_*]:[animation:none]" style={{ opacity: busy ? 0 : 1, transitionDuration: busy ? "0ms" : undefined }}>
        <span className="moon-total-row">
          <span className="moon-total-place"><span>£</span></span>
          {[...figures].map((c, i) => (
            <span key={i} className="moon-total-place">
              <span>{c}</span>
              {i >= from && <span className="moon-total-under visible">{i === from && <i>+</i>}{under[i - from]}</span>}
            </span>
          ))}
          <svg className="moon-total-rule visible" viewBox="0 0 100 4" preserveAspectRatio="none"><path d="M99.4 1.8 C70 1.2 34 2.6 .6 2" /></svg>
        </span>
      </span>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
