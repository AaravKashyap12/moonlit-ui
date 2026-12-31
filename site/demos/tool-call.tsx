"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { CloudSun, CreditCard, FileSearch } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ToolCall, type ToolCallProps } from "@/registry/moonlit/tool-call";
import type { Demo } from "./types";
import { part } from "@/site/parts/tool-call";

const day = (v: unknown) => new Date(`${String(v)}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
const PAYMENTS: Record<string, { result: string; output: ToolCallProps["output"] }> = {
  "INV-2039": { result: "No payment found", output: [] },
  "INV-2041": { result: "One payment, £1,120", output: [{ reference: "INV-2041", amount: 1120, currency: "GBP", paid_at: "2026-12-12T09:41:00Z" }] },
};

/** The call can really be run again: change the reference to INV-2041 and there is a payment. */
function Payments({ failsFirst, ...props }: { failsFirst?: boolean } & Partial<ToolCallProps>) {
  const [input, setInput] = useState<ToolCallProps["input"]>({ table: "payments", reference: "INV-2039", since: "2026-12-01", limit: 20 });
  const [state, setState] = useState<ToolCallProps["state"]>(failsFirst ? "failed" : "done");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const found = PAYMENTS[String(input.reference)] ?? { result: "No payment found", output: [] };
  return (
    <ToolCall
      name="search_payments"
      icon={<CreditCard />}
      say="Searched {table} for {reference} since {since}"
      saying="Searching {table} for {reference} since {since}"
      input={input}
      output={state === "failed" ? { error: "timeout", after_ms: 10000 } : found.output}
      result={state === "failed" ? "Payments didn’t answer in 10 seconds" : found.result}
      ms={state === "failed" ? 10_000 : 420}
      state={state}
      show={{ since: (v) => (Number.isNaN(Date.parse(String(v))) ? String(v) : day(v)) }}
      onRun={(next) => {
        setInput(next);
        setState("running");
        timer.current = window.setTimeout(() => setState("done"), 1300);
      }}
      {...props}
    />
  );
}

const Weather = (props: Partial<ToolCallProps>) => (
  <ToolCall name="forecast" icon={<CloudSun />} say="Checked the weather in {place} for {days} days" input={{ place: "Lisbon", days: 3, units: "metric" }} output={{ place: "Lisbon", days: [{ high: 17, rain: 0.1 }, { high: 16, rain: 0.4 }, { high: 18, rain: 0 }] }} result="Dry on the first and third" ms={310} {...props} />
);

function State({ state }: { state: string }) {
  switch (state) {
    case "open":
      return <Payments defaultOpen />;
    case "running":
      return <Payments state="running" />;
    case "failed":
      return <Payments failsFirst />;
    case "several":
      return (
        <div className="grid gap-2">
          <Payments />
          <ToolCall name="read_file" icon={<FileSearch />} say="Read {path}" input={{ path: "notes/calls-november.md" }} output={"Rang Halden Press about the August invoice."} result="One mention of Halden Press" ms={90} />
          <Weather />
        </div>
      );
    case "long":
      return (
        <ToolCall
          name="search_contracts_and_correspondence"
          icon={<FileSearch />}
          say="Looked through {folder} for anything about {topic}, leaving out {without}"
          input={{ folder: "Shared/Contracts/International/2024-2027/Framework_agreements_signed_and_countersigned", topic: "late payment, interest on late payment, and what happens when an invoice is disputed", without: ["drafts", "copies"], languages: ["en", "de", "pt"], limit: 200 }}
          output={Array.from({ length: 12 }, (_, i) => ({ file: `agreement-${2014 + i}.pdf`, page: 3 + i, says: "Interest of 8% a year above the base rate" }))}
          result="Twelve agreements mention it"
          ms={14_300}
          defaultOpen
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <ToolCall name="search_payments" icon={<CreditCard />} say="بحث في {table} عن {reference}" input={{ table: "المدفوعات", reference: "INV-2039", limit: 20 }} output={[]} result="لا توجد دفعة" ms={420} defaultOpen words={{ more: (n) => `${n} إعداد آخر`, out: "النتيجة" }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Payments />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[600px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: the call folds away under its sentence, and the values go from the one to their places in the other. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOpen(false);
    const t = window.setTimeout(() => setOpen(true), 1000);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="h-[152px] w-[262px]">
      <div className="w-[328px] origin-top-left scale-[0.8]">
        <ToolCall name="forecast" icon={<CloudSun />} say="Checked {place} for {days} days" input={{ place: "Lisbon", days: 3 }} result="Dry on the first" open={open} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
