"use client";

import { useEffect, useRef, useState } from "react";
import { MegaMenu, MegaMenuGroup, MegaMenuItem, MegaMenuLink } from "@/registry/moonlit/mega-menu";
import type { Demo } from "./types";
import { BoardPage, GuidePage, KeysPage, NotesPage, PeoplePage, ReadersPage, ReleasesPage, StatusPage } from "./pages";
import { part } from "@/site/parts/mega-menu";

const stay = (e: React.MouseEvent) => e.preventDefault();
const Mark = () => (
  <span className="flex items-center gap-2 text-[14.5px] font-[580] tracking-[-0.01em]">
    <svg viewBox="0 0 24 24" aria-hidden className="size-6">
      <rect width="24" height="24" rx="7" className="fill-foreground" />
      <path d="M7.500 7.500h6.200l2.800 2.800v6.200h-9Z" className="fill-background" />
      <path d="M9.500 12h4.500M9.500 14.300h3" className="stroke-foreground" strokeWidth="1.300" strokeLinecap="round" />
    </svg>
    Fieldnotes
  </span>
);

function Site({ open }: { open?: string }) {
  const [page, setPage] = useState<HTMLDivElement | null>(null);
  return (
    <div className="mx-auto h-[500px] w-full max-w-[880px] rounded-[18px] bg-muted p-1.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <div ref={setPage} className="relative flex h-full flex-col rounded-[13px] bg-card shadow-(--moon-elevation-sheet)">
        <MegaMenu
          label="Main"
          boundary={page}
          defaultOpen={open}
          start={<Mark />}
          end={<a href="#start" onClick={stay} className="inline-flex h-9 items-center rounded-[10px] bg-foreground px-3.5 text-[13.5px] font-medium text-background outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Start<span className="max-sm:hidden">&nbsp;writing</span></a>}
          className="border-b px-4 max-sm:pe-2 [&_a]:max-sm:whitespace-nowrap"
        >
          <MegaMenuItem label="Product">
            <MegaMenuGroup label="Write">
              <MegaMenuLink href="#notes" onClick={stay} title="Notes" description="One page for each thing" address="fieldnotes.example/notes" preview={<NotesPage />} />
              <MegaMenuLink href="#board" onClick={stay} title="Board" description="What is waiting for whom" address="fieldnotes.example/board" preview={<BoardPage />} />
            </MegaMenuGroup>
            <MegaMenuGroup label="Send">
              <MegaMenuLink href="#releases" onClick={stay} title="Releases" description="Tell people what changed" address="fieldnotes.example/releases" preview={<ReleasesPage />} />
              <MegaMenuLink href="#readers" onClick={stay} title="Readers" description="Who opened it, and when" address="fieldnotes.example/readers" preview={<ReadersPage />} />
            </MegaMenuGroup>
          </MegaMenuItem>
          <MegaMenuItem label="Help">
            <MegaMenuLink href="#guide" onClick={stay} title="Guides" description="Long reads, one job each" address="fieldnotes.example/guides" preview={<GuidePage />} />
            <MegaMenuLink href="#keys" onClick={stay} title="Keys" description="Every shortcut on one page" address="fieldnotes.example/keys" preview={<KeysPage />} />
            <MegaMenuLink href="#status" onClick={stay} title="Status" description="Is it you, or is it us?" address="fieldnotes.example/status" preview={<StatusPage />} />
            <MegaMenuLink href="#people" onClick={stay} title="People" description="Ask somebody" address="fieldnotes.example/people" preview={<PeoplePage />} />
          </MegaMenuItem>
          <MegaMenuLink href="#prices" onClick={stay}>Prices</MegaMenuLink>
        </MegaMenu>
        <div className="flex flex-1 flex-col justify-end p-9 max-sm:p-5">
          <p className="max-w-[15ch] text-[44px]/[46px] font-[570] tracking-[-0.04em] max-sm:text-[32px]/[35px]">Say what changed, and be read.</p>
          <p className="mt-4 max-w-[44ch] text-[15px]/[23px] text-muted-foreground">Notes for the people who make things, and a way to send them to the people who use them.</p>
        </div>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Site key={state} open={{ product: "Product", help: "Help" }[state]} />;
}

/** Tile: down the links, and the page in the window goes down with them. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    const rows = [...(box.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])];
    const strip = box.current?.querySelector<HTMLElement>("[data-strip]");
    const show = (n: number) => {
      rows.forEach((r, i) => r.toggleAttribute("data-now", i === n));
      if (strip) strip.style.translate = `0 ${-n * 100}%`;
    };
    const t = [1, 2, 3, 0].map((n, i) => window.setTimeout(() => show(n), 250 + i * 850 + (n === 0 ? 700 : 0)));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const pages = [["Guides", GuidePage], ["Keys", KeysPage], ["Status", StatusPage], ["People", PeoplePage]] as const;
  return (
    <div ref={box} className="flex gap-1.5 rounded-[17px] bg-muted p-1.5 shadow-(--moon-elevation-float)">
      <div className="grid w-[92px] content-start gap-px rounded-[11px] bg-popover p-1.5 text-[13px] font-medium shadow-(--moon-elevation-sheet)">
        {pages.map(([name], i) => <span key={name} data-row data-now={i ? undefined : ""} className="rounded-[7px] px-2 py-1.5 data-now:bg-foreground/[0.06]">{name}</span>)}
      </div>
      <div className="relative h-[142px] w-[156px] overflow-clip rounded-[11px] bg-card shadow-(--moon-elevation-sheet)">
        <div data-strip className="absolute inset-0 transition-[translate] duration-500 ease-(--moon-ease-quiet)">
          {pages.map(([name, Page]) => <div key={name} className="h-full overflow-clip border-b"><div className="w-[860px] origin-top-left scale-[0.1814]"><div className="h-[783px] bg-card"><Page /></div></div></div>)}
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
