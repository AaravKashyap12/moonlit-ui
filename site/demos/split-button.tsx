"use client";

import { useEffect, useState } from "react";
import { CalendarClock, ChevronDown, FileText, Send } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { DropdownMenuItem } from "@/registry/moonlit/dropdown-menu";
import { SplitButton, SplitButtonAction, SplitButtonMenu } from "@/registry/moonlit/split-button";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/split-button";

function Proof({ state }: { state: string }) {
  const [status, setStatus] = useState("");
  const variant = state === "secondary" ? "secondary" : "primary";
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <div className="rounded-[14px] bg-card shadow-(--moon-elevation-sheet)">
        <div className="flex items-baseline justify-between gap-4 px-5 pt-5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">Northfield Studio</p>
          </div>
          <span className="text-sm whitespace-nowrap text-foreground tabular-nums">£4,800.00</span>
        </div>
        <p className="px-5 pt-1 text-[13px]/[18px] text-muted-foreground">To accounts@northfield.studio, <span className="whitespace-nowrap">due 14 Dec</span></p>
        <div className="mt-5 flex items-center justify-end gap-2 border-t border-border px-5 py-4">
          <Button variant="ghost" size="sm" onClick={() => setStatus("Preview opened.")}>
            Preview
          </Button>
          <SplitButton variant={variant}>
            <SplitButtonAction onClick={() => setStatus("INV-2041 sent to accounts@northfield.studio.")}>
              <Send /> Send invoice
            </SplitButtonAction>
            <SplitButtonMenu label="More send options" className="w-56">
              <DropdownMenuItem onClick={() => setStatus("Scheduling INV-2041: pick a time.")}>
                <CalendarClock /> Schedule send…
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatus("INV-2041 saved as a draft for review.")}>
                <FileText /> Send as draft
              </DropdownMenuItem>
            </SplitButtonMenu>
          </SplitButton>
        </div>
      </div>
      <p role="status" aria-live="polite" className="mt-3 h-5 text-center text-[13px] text-muted-foreground">
        {status}
      </p>
    </div>
  );
}

/** Tile: open under its chevron, so both halves are seen for what they are. The chevron is pressed again, and the guide goes down the rows. */
function Tile({ run }: { run: number }) {
  const [phase, setPhase] = useState<"open" | "shut" | "press">("open");
  const [row, setRow] = useState(0);
  useEffect(() => {
    if (!run) return;
    setPhase("shut");
    setRow(0);
    const t = [
      setTimeout(() => setPhase("press"), 620),
      setTimeout(() => setPhase("open"), 760),
      setTimeout(() => setRow(1), 1500),
      setTimeout(() => setRow(0), 2600),
    ];
    return () => t.forEach(clearTimeout);
  }, [run]);
  const open = phase === "open";
  return (
    <div className="grid w-[212px] justify-items-end">
      <div
        className="group/split relative isolate inline-flex h-10 rounded-[10px] text-sm"
        style={{ ["--reg-x" as string]: phase === "shut" ? "2px" : "0px", ["--reg-y" as string]: phase === "shut" ? "2px" : "0px" }}
      >
        <span className="absolute inset-0 z-0 translate-x-(--reg-x) translate-y-(--reg-y) rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(from_var(--foreground)_r_g_b/0.38)] transition-[translate] duration-(--moon-tempo-drift) ease-(--moon-ease-quiet) motion-reduce:transition-none" />
        <div
          className={cn(
            "relative z-10 inline-flex items-stretch rounded-[inherit] font-medium text-primary-foreground transition-[translate] duration-(--moon-tempo-release) ease-(--moon-ease-quiet)",
            phase === "press" && "translate-y-px duration-[70ms] motion-reduce:translate-y-0",
          )}
        >
          <span className="inline-flex items-center gap-2 rounded-l-[inherit] bg-primary pr-3.5 pl-4 [&_svg]:size-4">
            <Send /> Send invoice
          </span>
          <span
            className={cn(
              "relative inline-flex w-10 items-center justify-center rounded-r-[inherit] bg-primary transition-[background-color] duration-(--moon-tempo-hover) ease-(--moon-ease-quiet)",
              "before:absolute before:inset-y-2.5 before:left-0 before:w-px before:bg-[rgb(from_var(--primary-foreground)_r_g_b/0.24)]",
              phase !== "shut" && "bg-[color-mix(in_oklab,var(--primary),var(--primary-foreground)_16%)]",
            )}
          >
            <ChevronDown className={cn("size-4 transition-[rotate] duration-(--moon-tempo-mark) ease-(--moon-ease-quiet) motion-reduce:transition-none", open && "rotate-180")} />
          </span>
        </div>
      </div>
      <div
        className={cn(
          "mt-1.5 w-full origin-top-right rounded-[11px] bg-popover p-1 text-popover-foreground shadow-(--moon-elevation-float)",
          "transition-[opacity,scale] duration-(--moon-tempo-close) ease-(--moon-ease-quiet)",
          open ? "scale-100 opacity-100 duration-(--moon-tempo-open)" : "scale-[0.97] opacity-0",
        )}
      >
        {[
          [<CalendarClock key="c" />, "Schedule send…"],
          [<FileText key="f" />, "Send as draft"],
        ].map(([icon, label], i) => (
          <div
            key={label as string}
            className={cn("flex h-9 items-center gap-2.5 rounded-[7px] px-2.5 text-sm transition-colors duration-(--moon-tempo-hover) [&_svg]:size-4 [&_svg]:text-muted-foreground", i === row && "bg-foreground/[0.055]")}
          >
            {icon}
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const dark = state !== "secondary";
  const half = dark
    ? "bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
    : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200";
  return (
    <div className="flex justify-center">
      <div className="inline-flex">
        <button className={cn("rounded-l-md px-4 py-2 text-sm font-medium", half)}>Send invoice</button>
        <button className={cn("rounded-r-md border-l border-gray-700 px-2 py-2 text-sm", half)}>▾</button>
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
