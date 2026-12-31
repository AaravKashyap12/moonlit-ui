"use client";

import { Bell, ChevronsUpDown, GitPullRequest, Inbox, LayoutGrid, LifeBuoy, Plus, Search, Settings2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Sidebar, SidebarBody, SidebarFooter, SidebarGroup, SidebarHeader, SidebarItem, SidebarLayout, SidebarPage, SidebarToggle } from "@/registry/moonlit/sidebar";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/sidebar";

const dot = (c: string) => <span className="size-2 rounded-full" style={{ background: c }} />;
const blue = "#2f5bff", green = "#12935c", pink = "#e0407f", amber = "#d98200";

/** The app's own mark: a leaf from a notebook. */
const Mark = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="-m-[3px] !size-6">
    <rect width="24" height="24" rx="7" className="fill-foreground" />
    <path d="M7.500 7.500h6.200l2.800 2.800v6.200h-9Z" className="fill-background" />
    <path d="M9.500 12h4.500M9.500 14.300h3" className="stroke-foreground" strokeWidth="1.300" strokeLinecap="round" />
  </svg>
);
const Face = ({ children, tone }: { children: string; tone: string }) => (
  <span className="-m-[3px] grid size-6 place-items-center rounded-full text-[10px] font-semibold text-white" style={{ background: tone }}>
    {children}
  </span>
);

const rows = [
  { name: "Faster search", what: "Results arrive as you type, in every workspace", at: "412", state: "Ready" },
  { name: "Quiet hours", what: "Nothing is sent between the times you choose", at: "418", state: "Ready" },
  { name: "Long exports", what: "Tables no longer lose their last row", at: "421", state: "In review" },
  { name: "Shared drafts", what: "Two people can write the same note", at: "425", state: "In review" },
  { name: "Offline notes", what: "Kept on the phone until there is signal", at: "430", state: "Started" },
];
const tone: Record<string, string> = { Ready: green, "In review": blue, Started: amber };
/** What each page says of itself. */
const about: Record<string, string> = {
  Search: "Look through every note, in every release.",
  Inbox: "Three notes want an answer from you.",
  Releases: "Goes out on Friday. Two things still need a look.",
  "4.2, this week": "Goes out on Friday. Two things still need a look.",
  "4.1": "Sent on 27 November, to 2,214 people.",
  "4.0": "Sent on 30 October, to 1,980 people.",
  Changes: "Fourteen since Monday.",
  Updates: "Nothing new since this morning.",
  People: "Four of you write here.",
  "Help and questions": "Somebody answers within the hour.",
  "Ada Okafor": "Your name, your picture and your keys.",
};
/** The two notebooks Ada has. */
const books = ["Fieldnotes", "Harbour Press"];

function App({ defaultOpen = true, page: first = "Releases" }: { defaultOpen?: boolean; page?: string }) {
  const [page, setPage] = useState(first);
  const [book, setBook] = useState(0);
  const [mine, setMine] = useState(0);
  // a page shows the notes that belong to it: all of them under Releases, some of them elsewhere
  const some = rows.filter((_, i) => page === "Releases" || page === "4.2, this week" || (i + page.length) % 3 !== 0);
  const list = [...Array.from({ length: mine }, (_, i) => ({ name: "New note", what: "Nothing written yet", at: String(430 + mine - i), state: "Started" })), ...some].slice(0, 7);
  const go = (name: string) => ({ label: name, active: page === name, onClick: () => setPage(name) });
  return (
    <SidebarLayout defaultOpen={defaultOpen} className="h-[540px] w-full rounded-[18px] bg-muted text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <Sidebar label="Main">
        <SidebarHeader>
          <SidebarItem label={books[book]} aria-description="Change to the other notebook" icon={<Mark />} end={<ChevronsUpDown />} onClick={() => setBook(1 - book)} className="font-[580] text-foreground" />
          <SidebarItem {...go("Search")} field icon={<Search />} end={<kbd className="font-sans">⌘K</kbd>} />
        </SidebarHeader>
        <SidebarBody>
          <SidebarGroup>
            <SidebarItem {...go("Inbox")} icon={<Inbox />} count={3} />
            <SidebarItem label="Releases" active={page === "Releases"} icon={<LayoutGrid />} onClick={() => setPage("Releases")} defaultExpanded>
              <SidebarItem {...go("4.2, this week")} />
              <SidebarItem {...go("4.1")} />
              <SidebarItem {...go("4.0")} />
            </SidebarItem>
            <SidebarItem {...go("Changes")} icon={<GitPullRequest />} count={14} />
            <SidebarItem {...go("Updates")} icon={<Bell />} />
            <SidebarItem {...go("People")} icon={<Users />} />
          </SidebarGroup>
          <SidebarGroup label="Recent">
            <SidebarItem {...go("Search, second pass")} icon={dot(blue)} />
            <SidebarItem {...go("Welcome email")} icon={dot(pink)} />
            <SidebarItem {...go("Status page")} icon={dot(green)} />
          </SidebarGroup>
        </SidebarBody>
        <SidebarFooter>
          <SidebarItem {...go("Help and questions")} icon={<LifeBuoy />} />
          <SidebarItem {...go("Ada Okafor")} note="ada@fieldnotes.example" icon={<Face tone={blue}>AO</Face>} end={<Settings2 />} className="text-foreground" />
        </SidebarFooter>
      </Sidebar>
      <SidebarPage render={<div />} className="m-1.5 ms-0 rounded-[13px] bg-card shadow-(--moon-elevation-sheet) @max-[639px]:ms-1.5">
        <header className="flex h-[49px] items-center gap-1.5 border-b px-2.5">
          <SidebarToggle />
          <h2 className="min-w-0 truncate text-[14px]/[20px] font-[560] tracking-[-0.005em]">{page}</h2>
          <span className="grow" />
          <button type="button" onClick={() => setMine((n) => Math.min(3, n + 1))} disabled={mine === 3} className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-foreground disabled:opacity-45 pe-3 ps-2 text-[13px] font-medium text-background outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <Plus aria-hidden className="size-4" /> New
          </button>
        </header>
        <div className="px-5 pt-5 @max-[639px]:px-4">
          <p className="text-[22px]/[28px] font-[560] tracking-[-0.022em]">{page === "Releases" ? "Release 4.2" : page}</p>
          <p className="mt-1 text-[13px]/[19px] text-muted-foreground">{about[page] ?? "Written this month, and not yet sent."}</p>
        </div>
        <ul className="mt-4 border-t text-[13.5px]/[20px]">
          {list.map((r) => (
            <li key={r.at} className="flex items-center gap-4 border-b px-5 py-[11px] @max-[639px]:gap-2.5 @max-[639px]:px-4">
              <span className="w-[116px] shrink-0 font-medium @max-[639px]:w-auto">{r.name}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground @max-[639px]:hidden">{r.what}</span>
              <span className="ms-auto inline-flex shrink-0 items-center gap-1.5 text-[12.5px] text-muted-foreground tabular-nums">
                <GitPullRequest aria-hidden className="size-3.5" /> {r.at}
              </span>
              <span className="inline-flex w-[76px] shrink-0 items-center gap-1.5 text-[12.5px]">
                {dot(tone[r.state])} {r.state}
              </span>
            </li>
          ))}
        </ul>
      </SidebarPage>
    </SidebarLayout>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[920px]">
      <App key={state} defaultOpen={state !== "icons"} />
    </div>
  );
}

/** Tile: it shuts to icons, and opens again the next time. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOpen(false);
    const t = window.setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="h-[196px] w-[250px] overflow-clip">
      <div className="h-[250px] w-[700px] origin-top-left">
        <SidebarLayout open={open} onOpenChange={setOpen} shortcut={null} className="h-full w-full bg-muted text-foreground">
          <Sidebar label="Main" defaultWidth={204}>
            <SidebarHeader>
              <SidebarItem label="Fieldnotes" icon={<Mark />} className="font-[580] text-foreground" />
            </SidebarHeader>
            <SidebarBody className="pt-0">
              <SidebarGroup>
                <SidebarItem label="Inbox" icon={<Inbox />} count={3} />
                <SidebarItem label="Releases" icon={<LayoutGrid />} active />
                <SidebarItem label="Changes" icon={<GitPullRequest />} count={14} />
              </SidebarGroup>
              <SidebarGroup label="Recent" className={cn("!mt-1")}>
                <SidebarItem label="Welcome email" icon={dot(pink)} />
              </SidebarGroup>
            </SidebarBody>
          </Sidebar>
          <SidebarPage render={<div />} className="mt-2 rounded-ss-[13px] bg-card shadow-(--moon-elevation-sheet)" />
        </SidebarLayout>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
