"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BarChart3, Copy, FilePlus2, Lock, Send, Settings, User } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { CommandMenu, CommandPanel, type CommandItem, type CommandPanelHandle } from "@/registry/moonlit/command-menu";
import { cn } from "@/lib/utils";
import { KbdShortcut } from "@/registry/moonlit/kbd";
import type { Demo } from "./types";
import { part } from "@/site/parts/command";

function useItems(say: (s: string) => void): CommandItem[] {
  return useMemo(
    () => [
      { id: "new", group: "Invoices", label: "New invoice", icon: <FilePlus2 />, shortcut: ["⌘", "N"], onSelect: () => say("Started INV-2045.") },
      { id: "remind", group: "Invoices", label: "Send due reminders", icon: <Send />, hint: "3 due", onSelect: () => say("Three reminders sent.") },
      { id: "dup", group: "Invoices", label: "Duplicate last invoice", icon: <Copy />, keywords: "copy repeat", onSelect: () => say("Duplicated INV-2041.") },
      { id: "northfield", group: "Clients", label: "Northfield Studio", icon: <User />, hint: "0031", onSelect: () => say("Opened Northfield Studio.") },
      { id: "harbour", group: "Clients", label: "Harbour & Lane", icon: <User />, hint: "0027", onSelect: () => say("Opened Harbour & Lane.") },
      { id: "okafor", group: "Clients", label: "Okafor Studio", icon: <User />, hint: "0019", onSelect: () => say("Opened Okafor Studio.") },
      { id: "reports", group: "Go to", label: "Reports", icon: <BarChart3 />, shortcut: ["G", "R"], onSelect: () => say("Opened Reports.") },
      { id: "settings", group: "Go to", label: "Settings", icon: <Settings />, shortcut: ["G", "S"], onSelect: () => say("Opened Settings.") },
      { id: "close", group: "Go to", label: "Close the month", icon: <Lock />, hint: "Opens 1 Jan", disabled: true, onSelect: () => {} },
    ],
    [say],
  );
}

function Status({ text }: { text: string }) {
  return (
    <p role="status" aria-live="polite" className="mt-3 h-5 text-center text-[13px] text-muted-foreground">
      {text}
    </p>
  );
}

function Proof({ state }: { state: string }) {
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const items = useItems(setStatus);

  if (state === "dialog")
    return (
      <div className="mx-auto flex w-full max-w-[420px] flex-col items-center">
        <Button variant="secondary" onClick={() => setOpen(true)} className="w-full max-w-[320px]">
          <span className="flex w-full items-center gap-2 text-muted-foreground">
            Search or jump to…
            <KbdShortcut static size="sm" keys={["mod", "K"]} className="ml-auto pointer-coarse:hidden" />
          </span>
        </Button>
        <Status text={status} />
        <CommandMenu open={open} onOpenChange={setOpen} items={items} placeholder="Search invoices, clients and pages" />
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-[480px]">
      <div className="flex h-[400px] flex-col overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-(--moon-elevation-float)">
        <CommandPanel items={items} placeholder="Search invoices, clients and pages" className="min-h-0 flex-1" />
      </div>
      <Status text={status} />
    </div>
  );
}

const tileItems: CommandItem[] = [
  { id: "new", group: "Invoices", label: "New invoice", icon: <FilePlus2 />, shortcut: ["⌘", "N"], onSelect: () => {} },
  { id: "remind", group: "Invoices", label: "Send due reminders", icon: <Send />, hint: "3 due", onSelect: () => {} },
];

/** Tile: the marker glides to the second row, then the Enter keycap presses. */
function Tile({ run }: { run: number }) {
  const panel = useRef<CommandPanelHandle>(null);
  useEffect(() => {
    if (!run) return;
    panel.current?.highlight(0, "keys");
    const a = setTimeout(() => panel.current?.highlight(1, "pointer"), 240);
    const b = setTimeout(() => panel.current?.invoke(), 720);
    const c = setTimeout(() => panel.current?.highlight(0, "pointer"), 1700);
    return () => [a, b, c].forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-64 overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-(--moon-elevation-float)">
      <CommandPanel ref={panel} items={tileItems} density="compact" placeholder="Search…" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[480px] overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-800 dark:bg-gray-900", state === "dialog" && "shadow-2xl")}>
      <input placeholder="Type a command or search..." className="w-full border-b border-gray-200 px-4 py-3 text-sm outline-none dark:border-gray-800 dark:bg-gray-900" />
      <div className="p-2">
        <p className="px-2 py-1.5 text-xs font-medium text-gray-500">Suggestions</p>
        {["New invoice", "Send due reminders", "Northfield Studio", "Settings"].map((l, i) => (
          <div key={l} className={cn("rounded-md px-2 py-2 text-sm", i === 0 && "bg-gray-100 dark:bg-gray-800")}>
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
