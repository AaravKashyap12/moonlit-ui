"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BreadcrumbTrail, type BreadcrumbCrumb } from "@/registry/moonlit/breadcrumb";
import { Button } from "@/registry/moonlit/button";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/breadcrumb";

const deep: (BreadcrumbCrumb & { meta: string })[] = [
  { label: "Workspace", href: "#workspace", meta: "4 clients, 38 documents" },
  { label: "Clients", href: "#clients", meta: "Northfield Studio and 3 others" },
  { label: "Northfield Studio", href: "#northfield", meta: "Leeds, client since 2023" },
  { label: "Billing", href: "#billing", meta: "Invoices, credit notes and statements" },
  { label: "Invoices 2026", href: "#invoices", meta: "12 invoices, 2 due" },
  { label: "INV-2041", meta: "£4,800.00, due 14 Dec" },
];

const short = [deep[0]!, deep[1]!, { label: "Northfield Studio", meta: "Leeds, client since 2023" }];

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

/** A record header: the trail above the title. Crumbs "navigate" within the demo. */
function Proof({ state }: { state: string }) {
  const path = state === "short" ? short : deep;
  const [depth, setDepth] = useState(path.length);
  const narrow = useNarrow();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => setDepth(path.length), [path.length]);
  const trail = path.slice(0, depth);
  const page = trail[trail.length - 1]!;
  const items = trail.map((c, i) => (i === trail.length - 1 ? { label: c.label } : { label: c.label, href: c.href }));
  return (
    <div
      className="mx-auto w-full max-w-[520px]"
      onClick={(e) => {
        // crumbs in the demo walk back up the path instead of leaving the page
        const a = (e.target as HTMLElement).closest("a");
        if (!a) return;
        e.preventDefault();
        const i = path.findIndex((c) => c.href === a.getAttribute("href"));
        if (i < 0) return;
        setDepth(i + 1);
        // as a route change would: the new page's title takes focus
        requestAnimationFrame(() => title.current?.focus());
      }}
    >
      <div className="rounded-[14px] bg-card px-5 pt-4 pb-5 shadow-(--moon-elevation-sheet)">
        <BreadcrumbTrail items={items} max={narrow ? 3 : 4} />
        <h3 ref={title} tabIndex={-1} className="mt-3 truncate outline-none text-[24px]/[28px] tracking-[-0.02em] text-foreground">{page.label}</h3>
        <p className="mt-1 text-[13px]/[18px] text-muted-foreground">{page.meta}</p>
      </div>
      <div className="mt-3 flex h-8 items-center justify-center">
        {depth < path.length && (
          <Button variant="ghost" size="sm" onClick={() => setDepth(path.length)}>
            Back to {path[path.length - 1]!.label}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Tile: the "…" opens, and the folded levels hang from it, stepped in. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!run) return;
    setOpen(true);
    const t = setTimeout(() => setOpen(false), 1800);
    return () => clearTimeout(t);
  }, [run]);
  const slash = (
    <svg aria-hidden viewBox="0 0 14 14" className="size-3.5 shrink-0 text-(--moon-subtle-foreground)" fill="none">
      <path d="M9.25 2.5 4.75 11.5" stroke="currentColor" strokeWidth={1} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
  return (
    <div aria-hidden className="relative -mt-14 w-[236px]">
      <div className="flex items-center gap-1.5 text-[13px]/[18px] text-muted-foreground">
        <span>Workspace</span>
        {slash}
        <span
          className={cn(
            "inline-flex h-6 w-7 items-center justify-center rounded-md transition-[background-color,color] duration-(--moon-tempo-hover) ease-(--moon-ease-quiet)",
            open && "bg-foreground/[0.06] text-foreground",
          )}
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="currentColor">
            <circle cx="3.5" cy="8" r="1" />
            <circle cx="8" cy="8" r="1" />
            <circle cx="12.5" cy="8" r="1" />
          </svg>
        </span>
        {slash}
        <span className="text-foreground">INV-2041</span>
      </div>
      <div
        className={cn(
          "absolute top-full left-[78px] mt-1.5 w-44 origin-top-left rounded-[10px] bg-popover py-1 pr-1 pl-1.5 text-popover-foreground shadow-(--moon-elevation-float)",
          "transition-[opacity,scale] duration-(--moon-tempo-close) ease-(--moon-ease-quiet)",
          open ? "scale-100 opacity-100 duration-(--moon-tempo-open)" : "scale-[0.97] opacity-0",
        )}
      >
        {["Clients", "Northfield Studio", "Billing", "Invoices 2026"].map((l, i) => (
          <div key={l} className={cn("relative flex h-7 items-center truncate rounded-md text-[13px]", i === 0 && "bg-foreground/[0.045]")} style={{ paddingInlineStart: 8 + i * 14 }}>
            {i > 0 && <span className="moon-breadcrumb-elbow" style={{ ["--elbow-x" as string]: `${8 + (i - 1) * 14 + 3}px`, top: 2, height: 11 }} />}
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const path = state === "short" ? short : deep;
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
