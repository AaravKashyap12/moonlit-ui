"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Field, FieldDescription, FieldLabel } from "@/registry/moonlit/field";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger } from "@/registry/moonlit/select";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/select";

const terms = { "0": "Due on receipt", "14": "Net 14", "30": "Net 30", "60": "Net 60" };
const currencies = { eur: "Euro (EUR)", usd: "US dollar (USD)", gbp: "Pound sterling (GBP)", jpy: "Yen (JPY)", inr: "Rupee (INR)", chf: "Swiss franc (CHF)" };
const clients = { northfield: "Northfield Studio", halden: "Halden Press", orrery: "Orrery Press", quay: "Quay Architects" };

function TermsSelect({ placeholder, defaultValue }: { placeholder?: string; defaultValue?: string }) {
  return (
    <Select items={terms} defaultValue={defaultValue}>
      <SelectTrigger placeholder={placeholder} />
      <SelectContent>
        <SelectItem value="0" description="Paid the day it's sent">
          Due on receipt
        </SelectItem>
        <SelectItem value="14" description="Most common for studios">
          Net 14
        </SelectItem>
        <SelectItem value="30" description="Typical for larger clients">
          Net 30
        </SelectItem>
        <SelectItem value="60" description="Needs approval" disabled>
          Net 60
        </SelectItem>
      </SelectContent>
    </Select>
  );
}

function CurrencySelect() {
  return (
    <Select items={currencies} defaultValue="eur">
      <SelectTrigger />
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Common</SelectLabel>
          <SelectItem value="eur">Euro (EUR)</SelectItem>
          <SelectItem value="usd">US dollar (USD)</SelectItem>
          <SelectItem value="gbp">Pound sterling (GBP)</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Other</SelectLabel>
          <SelectItem value="jpy">Yen (JPY)</SelectItem>
          <SelectItem value="inr">Rupee (INR)</SelectItem>
          <SelectItem value="chf">Swiss franc (CHF)</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "placeholder")
    return (
      <div className="mx-auto grid w-full max-w-[520px] gap-6 sm:grid-cols-2">
        <Field>
          <FieldLabel>Payment terms</FieldLabel>
          <TermsSelect placeholder="Choose terms" />
          <FieldDescription>Shown on every invoice.</FieldDescription>
        </Field>
        <Field disabled>
          <FieldLabel>Tax region</FieldLabel>
          <Select items={{ eu: "European Union" }} defaultValue="eu" disabled>
            <SelectTrigger />
            <SelectContent>
              <SelectItem value="eu">European Union</SelectItem>
            </SelectContent>
          </Select>
          <FieldDescription>Set by your accountant.</FieldDescription>
        </Field>
      </div>
    );
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <h3 className="mb-5 text-[24px]/[28px] tracking-[-0.02em] text-foreground">New invoice</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field className="sm:col-span-2">
          <FieldLabel>Client</FieldLabel>
          <Select items={clients} defaultValue="northfield">
            <SelectTrigger />
            <SelectContent>
              {Object.entries(clients).map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Terms</FieldLabel>
          <TermsSelect defaultValue="14" />
        </Field>
        <Field>
          <FieldLabel>Currency</FieldLabel>
          <CurrencySelect />
        </Field>
      </div>
    </div>
  );
}

const tileRows = ["Due on receipt", "Net 14", "Net 30"];
const TICK = "M3.50 9.90 L7.35 14.07 L15.18 4.15 A0.38 0.38 0 0 0 14.62 3.65 L7.25 10.93 L4.70 8.70 A0.85 0.85 0 0 0 3.50 9.90Z";

/** Offset of `el` from `root` in layout pixels, so it holds when the tile is scaled. */
function offsetIn(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

/** Tile: the next row is chosen and its text is filed up into the trigger. */
function Tile({ run }: { run: number }) {
  const [chosen, setChosen] = useState(1);
  const [hover, setHover] = useState<number | null>(null);
  const [flight, setFlight] = useState<{ text: string; dx: number; dy: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const texts = useRef<(HTMLSpanElement | null)[]>([]);
  // rows are 30 px under 3 px of padding; the marker stays where it was while it fades out
  const [markAt, setMarkAt] = useState(1);
  const current = useRef(chosen);
  current.current = chosen;

  useEffect(() => {
    if (!run) return;
    const next = (current.current + 1) % tileRows.length;
    setHover(next);
    setMarkAt(next);
    const t = setTimeout(() => {
      const r = root.current;
      const from = texts.current[next];
      const to = value.current;
      setChosen(next);
      setHover(null);
      if (!r || !from || !to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const a = offsetIn(from, r);
      const b = offsetIn(to, r);
      setFlight({ text: tileRows[next], dx: a.x - b.x, dy: a.y - b.y });
    }, 360);
    return () => clearTimeout(t);
  }, [run]);

  useLayoutEffect(() => {
    const el = ghost.current;
    if (!el || !flight) return;
    const anim = el.animate([{ transform: `translate(${flight.dx}px, ${flight.dy}px)` }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" });
    anim.onfinish = () => setFlight(null);
    return () => anim.cancel();
  }, [flight]);

  return (
    <div ref={root} className="relative w-[210px]">
      <div className="moon-index-trigger h-9">
        <span ref={value} className={cn("truncate", flight && "opacity-0")}>
          {tileRows[chosen]}
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
      </div>
      <div className="moon-index-card mt-1.5 min-w-0">
        <div className="moon-index-list">
          <span
            aria-hidden
            className="moon-index-marker"
            data-shown={hover !== null ? "" : undefined}
            style={{
              transform: `translateY(${markAt * 30 + 3}px) scaleY(30)`,
            }}
          />
          {tileRows.map((label, i) => (
            <div key={label} className="moon-index-row min-h-[30px]" data-highlighted={hover === i ? "" : undefined}>
              {chosen === i && (
                <span className="moon-index-tick">
                  <svg viewBox="0 0 18 18" aria-hidden className="size-[13px] fill-current">
                    <path d={TICK} />
                  </svg>
                </span>
              )}
              <span className="col-start-2 truncate">
                <span ref={(n) => void (texts.current[i] = n)} className={cn(flight && chosen === i && "invisible")}>
                  {label}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
      {flight && (
        <span ref={ghost} aria-hidden className="absolute top-[8px] left-[12px] text-sm whitespace-pre text-foreground">
          {flight.text}
        </span>
      )}
    </div>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[260px] flex-col gap-1.5">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Payment terms</span>
      <button className="flex h-9 items-center justify-between rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
        {state === "placeholder" ? <span className="text-gray-400">Choose terms</span> : "Net 14"}
        <ChevronsUpDown className="size-4 text-gray-400" />
      </button>
      <div className="rounded-md border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-800 dark:bg-gray-900">
        {["Due on receipt", "Net 14", "Net 30"].map((l) => (
          <div key={l} className={cn("rounded px-2 py-1.5 text-sm text-gray-700 dark:text-gray-200", l === "Net 14" && "bg-gray-100 dark:bg-gray-800")}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
