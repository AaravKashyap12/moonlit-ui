"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BreadcrumbTrail, type BreadcrumbCrumb } from "@/registry/moonlit/breadcrumb";
import { cn } from "@/lib/utils";
import { useArrival, useShown } from "./room";
import type { Demo } from "./types";
import { part } from "@/site/parts/breadcrumb";

const list = (labels: string[]) => labels.map((label) => ({ label, href: `#${label.toLowerCase().replace(/\W+/g, "-")}` }));
const CLIENTS = list(["Ferrow & Co.", "Harbour & Lane", "Northfield Studio", "Okafor Studio", "Quay Architects"]);
const PAPERS = list(["Invoices", "Credit notes", "Statements"]);
const INVOICES = list(["INV-2044", "INV-2043", "INV-2042", "INV-2041", "INV-2040", "INV-2039", "INV-2038"]);
const PLACES: Record<string, string> = { "Ferrow & Co.": "Bath", "Harbour & Lane": "Bristol", "Northfield Studio": "Leeds", "Okafor Studio": "London", "Quay Architects": "Rotterdam" };

const narrowQuery = "(max-width: 479px)";
function useNarrow() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(narrowQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(narrowQuery).matches,
    () => false,
  );
}

/** An invoice's page. The next client, or the invoice before, is one press away; nobody has to climb up and down again. */
function Record() {
  const [client, setClient] = useState("Northfield Studio");
  const [paper, setPaper] = useState("Invoices");
  const [no, setNo] = useState("INV-2041");
  const narrow = useNarrow();
  const box = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const hrefOf = (label: string) => `#${label.toLowerCase().replace(/\W+/g, "-")}`;
  const n = Number(no.slice(4));
  const amount = (((n * 7919) % 97) * 85 + 420).toLocaleString("en-GB", { style: "currency", currency: "GBP" });
  // opened once to be seen, round the invoice's own number
  const theirs = useArrival(() => {
    const slashes = box.current?.querySelectorAll<HTMLElement>("[data-slot=moon-breadcrumb-neighbours]");
    slashes?.[slashes.length - 1]?.click();
  }, 700);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const watch = new MutationObserver(() => setOpen(!!document.querySelector(".moon-breadcrumb-fold")));
    watch.observe(document.body, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, []);
  useShown(open, theirs, () => document.querySelector(".moon-breadcrumb-fold")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  const mine = () => (theirs.current = true);
  const go = (href: string) => {
    const at = (all: { label: string; href: string }[]) => all.find((x) => x.href === href)?.label;
    const c = at(CLIENTS);
    const p = at(PAPERS);
    const i = at(INVOICES);
    if (c) setClient(c);
    if (p) setPaper(p);
    if (i) setNo(i);
  };
  return (
    <div
      ref={box}
      onPointerDownCapture={(e) => e.nativeEvent.isTrusted && mine()}
      onKeyDownCapture={mine}
      onClickCapture={(e) => {
        // the demo stays on its page
        const a = (e.target as HTMLElement).closest("a");
        if (!a) return;
        e.preventDefault();
        go(a.getAttribute("href") ?? "");
      }}
      className="mx-auto min-h-[360px] w-full max-w-[560px] pt-24"
    >
      <div className="rounded-[14px] bg-card px-5 pt-4 pb-5 shadow-(--moon-elevation-sheet)">
        <BreadcrumbTrail
          max={narrow ? 3 : 5}
          items={[
            { label: "Clients", href: "#clients" },
            { label: client, href: hrefOf(client), siblings: CLIENTS },
            { label: paper, href: hrefOf(paper), siblings: PAPERS },
            { label: no, siblings: INVOICES },
          ]}
          linkRender={(c) => <a href={c.href} onClick={(e) => (e.preventDefault(), go(c.href ?? ""))} />}
        />
        <h3 ref={title} tabIndex={-1} className="mt-3 truncate text-[24px]/[28px] tracking-[-0.02em] text-foreground outline-none">
          {no}
        </h3>
        <p aria-live="polite" className="mt-1 text-[13px]/[18px] text-muted-foreground">
          {client}, {PLACES[client]}. {amount}
        </p>
      </div>
    </div>
  );
}

const deep: BreadcrumbCrumb[] = [
  { label: "Workspace", href: "#workspace" },
  { label: "Clients", href: "#clients" },
  { label: "Northfield Studio", href: "#northfield" },
  { label: "Billing", href: "#billing" },
  { label: "Invoices 2026", href: "#invoices" },
  { label: "INV-2041" },
];

/** What each level says about itself. */
const inside = ["Three people, eleven clients", "Eleven, two of them new", "Leeds, a client since 2021", "Paid by transfer, within 14 days", "Nine sent, two still open", "£4,800.00, due 14 Dec"];

/** Longer than there is room for: the middle folds up. */
function Deep() {
  const narrow = useNarrow();
  const [at, setAt] = useState(deep.length - 1);
  const { label } = deep[at]!;
  return (
    <div
      className="mx-auto w-full max-w-[560px]"
      onClickCapture={(e) => {
        const to = (e.target as HTMLElement).closest("a")?.getAttribute("href");
        if (!to) return;
        e.preventDefault();
        setAt(deep.findIndex((c) => c.href === to));
      }}
    >
      <div className="rounded-[14px] bg-card px-5 pt-4 pb-5 shadow-(--moon-elevation-sheet)">
        {/* the place one is in has no way to itself */}
        <BreadcrumbTrail items={deep.slice(0, at + 1).map((c, i) => (i === at ? { label: c.label } : c))} max={narrow ? 3 : 4} />
        <h3 className="mt-3 truncate text-[24px]/[28px] tracking-[-0.02em] text-foreground">{label}</h3>
        <p className="mt-1 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px]/[18px] text-muted-foreground">
          {inside[at]}
          {at < deep.length - 1 && (
            <button type="button" className="moon-target whitespace-nowrap text-foreground underline decoration-(--moon-border-strong) underline-offset-3" onClick={() => setAt(deep.length - 1)}>
              Back to INV-2041
            </button>
          )}
        </p>
      </div>
    </div>
  );
}

const Proof = ({ state }: { state: string }) => (state === "deep" ? <Deep /> : <Record />);

const TILE = ["INV-2042", "INV-2041", "INV-2040"];

/** Tile: the list unfolds round its crumb, and folds back onto the next one. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(1);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOpen(false);
    const next = window.setTimeout(() => setAt((n) => (n + 1) % 3), 420);
    const again = window.setTimeout(() => setOpen(true), 760);
    return () => {
      clearTimeout(next);
      clearTimeout(again);
    };
  }, [run]);
  const slot = at;
  return (
    <div aria-hidden className="relative h-[120px] w-[236px] text-[13px]/[18px] text-muted-foreground">
      <p className="absolute top-[51px] left-2 flex items-center gap-2">
        Northfield
        <svg viewBox="0 0 14 14" className="size-3.5 shrink-0" fill="none">
          <path d="M9.25 2.5 4.75 11.5" stroke="currentColor" strokeWidth={1} strokeLinecap="round" />
        </svg>
        <span className="text-foreground">{TILE[slot]}</span>
      </p>
      <div
        className="absolute left-[91px] w-[104px] rounded-[9px] bg-popover py-1 shadow-(--moon-elevation-float) transition-[clip-path,opacity] duration-(--moon-tempo-swap) ease-(--moon-ease-quiet) motion-reduce:transition-none"
        style={{ top: 60 - 4 - slot * 30 - 15, clipPath: open ? "inset(-40px -40px -40px -40px round 9px)" : `inset(${4 + slot * 30}px -2px ${4 + (2 - slot) * 30}px -2px round 7px)`, opacity: open ? 1 : 0 }}
      >
        {TILE.map((no, i) => (
          <p key={no} className={cn("flex h-[30px] items-center px-3", i === slot && "text-foreground")}>
            {no}
          </p>
        ))}
      </div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const path = state === "deep" ? deep : deep.slice(0, 3);
  return (
    <nav className="flex justify-center text-sm text-gray-500">
      {path.map((c, i) => (
        <span key={c.label}>
          {i > 0 && <span className="mx-2">&gt;</span>}
          <a href="#" className={i === path.length - 1 ? "font-semibold text-gray-900 dark:text-white" : "text-blue-600 hover:underline"}>
            {c.label}
          </a>
        </span>
      ))}
    </nav>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
