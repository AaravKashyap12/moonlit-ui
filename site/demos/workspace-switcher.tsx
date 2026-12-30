"use client";

import { CalendarDays, Inbox, LayoutGrid, Package } from "lucide-react";
import { useEffect, useState } from "react";
import { WorkspaceSwitcher, WorkspaceView, type Workspace } from "@/registry/moonlit/workspace-switcher";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/workspace-switcher";

const places: Workspace[] = [
  { id: "field", name: "Fieldnotes", colour: "#0c0d10" },
  { id: "harbour", name: "Harbour Press", colour: "#12805a", waiting: "Priya needs a yes on the paper", count: 2 },
  { id: "walks", name: "Night walks", colour: "#26407f", waiting: "Nine new photographs", count: 9 },
  { id: "plot", name: "Allotment 14", colour: "#a35c00" },
];

function Night({ i }: { i: number }) {
  const x = 22 + ((i * 37) % 60), y = 20 + ((i * 23) % 18), r = 8 + ((i * 5) % 7);
  return (
    <svg viewBox="0 0 100 72" aria-hidden className="block w-full rounded-[9px]">
      <rect width="100" height="72" fill={["#16203f", "#1d2b52", "#131a33", "#24365f", "#182448", "#0f1730"][i % 6]} />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={(k * 31 + i * 17) % 100} cy={(k * 13 + i * 7) % 40} r=".7" fill="#fff" opacity=".7" />)}
      <circle cx={x} cy={y} r={r} fill="#f1ecdd" />
      <path d={`M0 ${50 + (i % 3) * 3}c18-${8 + (i % 4) * 3} 34-6 50-1s34 3 50-${4 + (i % 3) * 4}V72H0Z`} fill="#0a1024" />
    </svg>
  );
}

const Row = ({ a, b, c }: { a: string; b: string; c?: React.ReactNode }) => (
  <li className="flex items-center gap-3 border-t py-[10px]">
    <span className="font-medium">{a}</span>
    <span className="min-w-0 flex-1 truncate text-muted-foreground max-sm:hidden">{b}</span>
    <span className="ms-auto text-[12.5px] text-muted-foreground tabular-nums">{c}</span>
  </li>
);
const Head = ({ children, sub }: { children: React.ReactNode; sub: string }) => (
  <>
    <h2 className="text-[21px]/[27px] font-[560] tracking-[-0.022em]">{children}</h2>
    <p className="mb-4 mt-1 text-[13px]/[19px] text-muted-foreground">{sub}</p>
  </>
);

function Screen({ of }: { of: string }) {
  if (of === "harbour")
    return (
      <>
        <Head sub="Two of them are waiting for you.">Orders</Head>
        <ul className="text-[13.5px]/[20px]">
          <li className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] bg-(--moon-brand-soft) px-3.5 py-3">
            <span className="min-w-0 flex-1 basis-40"><b className="font-[560]">Priya asks:</b> the rough paper, or the smooth?</span>
            <span className="flex gap-1.5">{["Rough", "Smooth"].map((t) => <span key={t} className="rounded-[8px] bg-card px-2.5 py-1 text-[12.5px] font-medium shadow-(--moon-elevation-sheet)">{t}</span>)}</span>
          </li>
          <Row a="Moonrise, second run" b="400 copies, dark blue and black" c="Friday" />
          <Row a="Tide tables" b="1,200 copies, one colour" c="Printing" />
          <Row a="Cards for the café" b="Waiting for the drawing" c="Monday" />
          <Row a="Seed packets" b="Twelve kinds, folded" c="Sent" />
        </ul>
      </>
    );
  if (of === "walks")
    return (
      <>
        <Head sub="Nine since Sunday, from the coast road.">Photographs</Head>
        <div className="grid grid-cols-3 gap-2">{Array.from({ length: 9 }, (_, i) => <Night key={i} i={i} />)}</div>
      </>
    );
  if (of === "plot")
    return (
      <>
        <Head sub="Nothing is urgent in December.">The year</Head>
        <div className="grid grid-cols-4 gap-2 text-[12.5px]">
          {["Beans", "Leeks", "Apples", "Kale", "Garlic", "Peas", "Plums", "Rhubarb"].map((n, i) => (
            <div key={n} className="rounded-[11px] p-2.5 shadow-[inset_0_0_0_1px_var(--border)]">
              <p className="font-medium">{n}</p>
              <div className="mt-3 flex gap-[3px]">{Array.from({ length: 12 }, (_, m) => <span key={m} className="h-7 flex-1 rounded-[2px]" style={{ background: (m + i * 2) % 12 < 3 + (i % 3) ? "#3f9c63" : "var(--muted)" }} />)}</div>
            </div>
          ))}
        </div>
      </>
    );
  return (
    <>
      <Head sub="Goes out on Friday. Two things still need a look.">Release 4.2</Head>
      <ul className="text-[13.5px]/[20px]">
        <Row a="Faster search" b="Results arrive as you type" c="Ready" />
        <Row a="Quiet hours" b="Nothing is sent between the times you choose" c="Ready" />
        <Row a="Long exports" b="Tables no longer lose their last row" c="In review" />
        <Row a="Shared drafts" b="Two people can write the same note" c="In review" />
        <Row a="Offline notes" b="Kept on the phone until there is signal" c="Started" />
      </ul>
    </>
  );
}
const links: Record<string, [typeof Inbox, string][]> = {
  field: [[Inbox, "Inbox"], [LayoutGrid, "Releases"]],
  harbour: [[Package, "Orders"], [CalendarDays, "This week"]],
  walks: [[LayoutGrid, "Photographs"], [Inbox, "Letters"]],
  plot: [[CalendarDays, "The year"], [Inbox, "Notes"]],
};

function App({ open }: { open?: boolean }) {
  const [at, setAt] = useState("field");
  const [look, setLook] = useState<string | null>(null);
  const shown = look ?? at;
  return (
    <div className="mx-auto w-full max-w-[820px]">
      <div className="flex h-[440px] overflow-clip rounded-[18px] bg-muted p-1.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)] max-sm:flex-col">
        <div className="w-[212px] shrink-0 pe-1.5 max-sm:w-full max-sm:pb-1.5 max-sm:pe-0">
          <WorkspaceSwitcher workspaces={places} value={at} onValueChange={setAt} onPeek={setLook} defaultOpen={open} onAdd={() => {}} />
          <ul className="mt-2 grid gap-px text-[13.5px] max-sm:hidden">
            {links[shown].map(([Icon, name], i) => {
              const first = shown === "field" ? i === 1 : i === 0;
              return (
                <li key={name} className={cn("flex h-8 items-center gap-2.5 rounded-[9px] px-[13px]", first ? "bg-foreground/[0.07] font-[540]" : "text-muted-foreground")}>
                  <Icon aria-hidden className="size-4" /> {name}
                </li>
              );
            })}
          </ul>
        </div>
        <WorkspaceView peeking={look && places.find((p) => p.id === look)?.name} className="min-h-0 flex-1 overflow-clip rounded-[13px] bg-card shadow-(--moon-elevation-sheet)">
          <div className="p-6 max-sm:p-4"><Screen of={shown} /></div>
        </WorkspaceView>
      </div>
      <p className="px-3 pt-3 text-[13px]/[18px] text-muted-foreground">
        <Tip touch="Hold a finger on one to look in. Lift it to come back; tap to stay.">Move down the list and the app shows each one. Leave to come back, press to stay.</Tip>
      </p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <App key={state} open={state === "open"} />;
}

/** Tile: down the list, and the screen behind changes with it. */
function Tile({ run }: { run: number }) {
  const [look, setLook] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t = [1, 2, 3, 0].map((n, i) => window.setTimeout(() => setLook(n), 200 + i * 800));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const p = places[look];
  return (
    <div className="flex h-[176px] w-[262px] gap-1.5 rounded-[15px] bg-muted p-1.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="grid w-[112px] content-start gap-px rounded-[11px] bg-popover p-1 shadow-(--moon-elevation-sheet)">
        {places.map((w, i) => (
          <span key={w.id} className={cn("flex items-center gap-1.5 rounded-[7px] p-1 text-[11px]", i === look && (i ? "bg-(--moon-brand-soft)" : "bg-foreground/[0.055]"))}>
            <span className="grid size-[17px] shrink-0 place-items-center rounded-[5px] text-[9px] font-semibold text-white" style={{ background: w.colour }}>{w.name[0]}</span>
            <span className="truncate font-medium">{w.name}</span>
          </span>
        ))}
      </div>
      <div className={cn("min-w-0 flex-1 overflow-clip rounded-[11px] bg-card shadow-(--moon-elevation-sheet)", look && "outline-2 -outline-offset-2 outline-(--moon-brand)")}>
        <div className="w-[430px] origin-top-left scale-[0.32] p-6 [&_li]:!flex"><Screen of={p.id} /></div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
