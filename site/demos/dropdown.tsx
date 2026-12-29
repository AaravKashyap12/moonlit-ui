"use client";

import { useEffect, useState } from "react";
import { Copy, Download, Ellipsis, Link2, Send, Trash2 } from "lucide-react";
import { Badge } from "@/registry/moonlit/badge";
import { Button } from "@/registry/moonlit/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/registry/moonlit/dropdown-menu";
import { cn } from "@/lib/utils";
import { KbdShortcut } from "@/registry/moonlit/kbd";
import { useArrival, useShown } from "./room";
import type { Demo } from "./types";
import { part } from "@/site/parts/dropdown";

function InvoiceRow({ children, status }: { children: React.ReactNode; status: string }) {
  return (
    <div className="mx-auto w-full max-w-[420px]">
      <div className="flex items-center gap-4 rounded-xl bg-card py-3 pr-3 pl-4 shadow-[inset_0_0_0_1px_var(--border)]">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2 whitespace-nowrap">
            <span className="text-sm font-medium text-foreground">INV-2041</span>
            <span className="hidden text-[13px]/[18px] text-muted-foreground sm:inline">Due 14 Dec</span>
          </div>
          <p className="truncate text-sm text-muted-foreground">
            Northfield Studio<span className="sm:hidden">, due 14 Dec</span>
          </p>
        </div>
        <span className="text-sm whitespace-nowrap text-foreground tabular-nums">£4,800.00</span>
        {children}
      </div>
      <p role="status" aria-live="polite" className="mt-3 h-5 text-center text-[13px] text-muted-foreground">
        {status}
      </p>
    </div>
  );
}

type Row = { no: string; to: string; due: string; amount: string; sent?: boolean; void?: boolean };
const ROWS: Row[] = [
  { no: "INV-2041", to: "Northfield Studio", due: "Due 14 Dec", amount: "£4,800.00" },
  { no: "INV-2040", to: "Harbour & Lane", due: "Due 12 Dec", amount: "£1,265.00" },
  { no: "INV-2039", to: "Okafor Studio", due: "Due 9 Dec", amount: "£2,340.50" },
  { no: "INV-2038", to: "Marlow Type Foundry", due: "Due 2 Dec", amount: "£860.00" },
];

/** Each row of the menu answers in its own place; the invoice behind it shows the result. */
function Invoices() {
  const [rows, setRows] = useState(ROWS);
  const [open, setOpen] = useState<string | null>(null);
  /** Voided a moment ago: its row is still saying so. */
  const [just, setJust] = useState("");
  const theirs = useArrival(() => setOpen(ROWS[0].no), 700);
  useShown(open !== null, theirs, () => setOpen(null), () => document.querySelectorAll("[data-slot=moon-dropdown-menu-item]")[1]);
  const mine = () => (theirs.current = true);
  const change = (no: string, to: Partial<Row>) => setRows((all) => all.map((r) => (r.no === no ? { ...r, ...to } : r)));
  return (
    <div className="min-h-[340px]">
      <ul onPointerDownCapture={mine} onKeyDownCapture={mine} className="mx-auto w-full max-w-[540px] rounded-[14px] bg-card px-5 py-1 shadow-(--moon-elevation-sheet)">
        {rows.map((r) => (
          <li key={r.no} className="flex h-14 items-center gap-4 border-b text-sm last:border-b-0">
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate font-medium", r.void && "text-muted-foreground line-through")}>{r.to}</span>
              <span className="block truncate text-[13px]/[18px] text-muted-foreground tabular-nums">{r.no}</span>
            </span>
            <Badge appearance="plain" phase={r.sent ? 0.25 : 0.5} mark={r.void ? "void" : undefined} className={cn("w-[104px] max-sm:hidden", r.void && "text-muted-foreground")}>
              {r.void ? "Void" : r.sent ? "Reminded" : r.due}
            </Badge>
            <span className={cn("w-[84px] text-right tabular-nums", r.void && "text-muted-foreground line-through")}>{r.amount}</span>
            <DropdownMenu
              modal={false}
              open={open === r.no}
              onOpenChange={(next, details) => {
                if (!next && !theirs.current && details.reason === "focus-out") return details.cancel();
                setOpen(next ? r.no : null);
                if (next) setJust("");
              }}
            >
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${r.no}, actions`} className="-mr-2" />}>
                <Ellipsis />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60" onPointerDownCapture={mine} onKeyDownCapture={mine}>
                <DropdownMenuItem done={`Sent to ${r.to.split(" ")[0]}`} onClick={() => new Promise((ok) => setTimeout(ok, 700)).then(() => change(r.no, { sent: true }))}>
                  <Send /> Send reminder <DropdownMenuShortcut keys={["R"]} />
                </DropdownMenuItem>
                <DropdownMenuItem done="Link copied" onClick={() => navigator.clipboard?.writeText(`https://example.com/${r.no.toLowerCase()}`).catch(() => {})}>
                  <Link2 /> Copy link <DropdownMenuShortcut keys={["mod", "L"]} />
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setRows((all) => [{ ...r, no: `INV-${2042 + all.length - ROWS.length}`, sent: false, void: false }, ...all].slice(0, 5))}>
                  <Copy /> Duplicate <DropdownMenuShortcut keys={["mod", "J"]} />
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive disabled={r.void && just !== r.no} confirm={`Void ${r.no}?`} done="Voided" onClick={() => (setJust(r.no), change(r.no, { void: true }))}>
                  <Trash2 /> Void invoice <DropdownMenuShortcut keys={["mod", "backspace"]} />
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Options() {
  const [lines, setLines] = useState(true);
  const [tax, setTax] = useState(false);
  const [sort, setSort] = useState("due");

  return (
      <InvoiceRow
        status={`Sorted by ${sort === "due" ? "due date" : sort}${lines || tax ? `, with ${[lines && "line items", tax && "tax"].filter(Boolean).join(" and ")}` : ""}.`}
      >
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="secondary" size="sm" />}>View</DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Show</DropdownMenuLabel>
              <DropdownMenuCheckboxItem checked={lines} onCheckedChange={setLines}>
                Line items
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked={tax} onCheckedChange={setTax}>
                Tax breakdown
              </DropdownMenuCheckboxItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(String(v))}>
                <DropdownMenuRadioItem value="due">Due date</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="amount">Amount</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="client">Client</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </InvoiceRow>
    );

}

const Proof = ({ state }: { state: string }) => (state === "options" ? <Options /> : <Invoices />);

const tileRows: [icon: React.ReactNode, label: string, keys: string[]][] = [
  [<Send key="s" />, "Send reminder", ["R"]],
  [<Download key="d" />, "Download PDF", ["⌘", "D"]],
  [<Copy key="c" />, "Duplicate", ["⌘", "J"]],
];

/** Tile: the margin guide glides down one row, then that row's keycap presses. */
function Tile({ run }: { run: number }) {
  const [row, setRow] = useState(0);
  const [pressed, setPressed] = useState(false);
  useEffect(() => {
    if (!run) return;
    setRow(0);
    const a = setTimeout(() => setRow(1), 260);
    const b = setTimeout(() => setPressed(true), 700);
    const c = setTimeout(() => setPressed(false), 900);
    const d = setTimeout(() => setRow(0), 1700);
    return () => [a, b, c, d].forEach(clearTimeout);
  }, [run]);
  return (
    <div className="relative -mt-3 w-52 rounded-[10px] bg-popover py-1 pr-1 pl-1.5 text-popover-foreground shadow-(--moon-elevation-float)">
      <span className="moon-dropdown-guide" style={{ opacity: 1, translate: `0 ${4 + row * 32 + 7}px`, height: 18 }} />
      {tileRows.map(([icon, label, keys], i) => (
        <div
          key={label}
          data-pressed={pressed && i === row ? "" : undefined}
          className={cn(
            "flex h-8 items-center gap-2 rounded-md px-2 text-sm [&_svg]:size-4 [&_svg]:text-muted-foreground",
            i === row && "bg-foreground/[0.045]",
          )}
        >
          {icon}
          {label}
          <KbdShortcut static size="sm" keys={keys} className="ml-auto" />
        </div>
      ))}
    </div>
  );
}

function Default({ state }: { state: string }) {
  const items = state === "options" ? ["✓ Line items", "Tax breakdown", "• Due date", "Amount", "Client"] : ["Send reminder", "Download PDF", "Duplicate", "Email a copy", "Void invoice"];
  return (
    <div className="mx-auto w-56 rounded-md border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-gray-900">
      {items.map((l, i) => (
        <div
          key={l}
          className={cn(
            "flex justify-between px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800",
            i === 1 && "bg-gray-100 dark:bg-gray-800",
            state !== "options" && i === 4 && "text-red-600",
          )}
        >
          {l}
          {state !== "options" && i < 3 && <span className="text-xs text-gray-400">{["R", "⌘D", "⌘J"][i]}</span>}
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
