"use client";

import { Bell, CircleHelp, Settings, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AccountMenu, AccountPlaces, type AccountItem, type AccountPlace } from "@/registry/moonlit/account-menu";
import type { Demo } from "./types";
import { part } from "@/site/parts/account-menu";

const all: AccountPlace[] = [
  { id: "laptop", kind: "laptop", name: "This laptop", seen: "Now", where: "Leith", here: true },
  { id: "phone", kind: "phone", name: "Phone", seen: "10 minutes ago", where: "Leith" },
  { id: "kitchen", kind: "tablet", name: "Kitchen", seen: "Three weeks ago", where: "Leith", days: 21 },
  { id: "hotel", kind: "screen", name: "A computer", seen: "Tuesday, 02:14", where: "Lisbon", days: 2, odd: "New" },
];
const items: AccountItem[] = [
  { id: "you", label: "Your page", icon: <UserRound /> },
  { id: "settings", label: "Settings", icon: <Settings /> },
  { id: "hours", label: "Quiet hours", icon: <Bell />, aside: "From 22:00" },
  { id: "help", label: "Help", icon: <CircleHelp /> },
];
const Face = () => <span className="bg-[#2456c9] text-[13px] font-semibold text-white">AL</span>;
const rows = [["Four nights in June", "Printed", "#12805a"], ["The lower path", "Two notes", "#c92c6c"], ["Low water", "Being read", "#2f5bff"], ["The bell", "Not begun", "#8a8f98"]];

function Desk({ start, alone }: { start?: boolean; alone?: boolean }) {
  const [places, setPlaces] = useState(alone ? all.slice(0, 1) : all);
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState("Four books, and one being read");
  // it opens once its button has a place on the page
  useEffect(() => {
    if (start) setOpen(true);
  }, [start]);
  return (
    <div className="mx-auto h-[590px] w-full max-w-[700px] overflow-clip rounded-[18px] bg-card text-foreground shadow-(--moon-elevation-float)">
      <header className="flex items-center gap-3 border-b py-2 pe-3 ps-5">
        <span className="text-[14px] font-[570]">Low Tide Press</span>
        <span className="ms-auto" />
        <AccountMenu
          name="Ada Lindqvist"
          email="ada@example.com"
          picture={<Face />}
          places={places}
          items={items.map((i) => ({ ...i, onSelect: () => setSaid(`${i.label}, opened`) }))}
          open={open}
          onOpenChange={setOpen}
          onSignOut={(ids) => {
            if (ids.includes("laptop")) return setSaid("Signed out here");
            setPlaces((p) => p.filter((x) => !ids.includes(x.id)));
          }}
          onKnown={(id) => setPlaces((p) => p.map((x) => (x.id === id ? { ...x, odd: undefined } : x)))}
          className="[--moon-account-ground:var(--card)]"
        />
      </header>
      <div className="p-6 max-sm:p-5">
        <h2 className="text-[26px]/[32px] font-[580] tracking-[-0.026em]">Books</h2>
        <p role="status" className="text-[14px]/[20px] text-muted-foreground">{said}</p>
        <ul className="mt-4">
          {rows.map(([name, state, c]) => (
            <li key={name} className="flex h-[60px] items-center gap-4 border-b text-[14px] last:border-0">
              <span className="h-10 w-8 rounded-[3px] shadow-[inset_3px_0_0_rgb(0_0_0/0.16)]" style={{ background: c }} />
              <span className="flex-1 font-medium">{name}</span><span className="text-[13px] text-muted-foreground">{state}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Desk key={state} start={state !== "page"} alone={state === "alone"} />;
}

/** Tile: the strange one is read about, and put out. Then the rest. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!run) return;
    setTurn(run);
    const press = (what: string) => box.current?.querySelector<HTMLElement>(what)?.click();
    const t = [window.setTimeout(() => press(".moon-account-out"), 900), window.setTimeout(() => press(".moon-account-rest"), 2300)];
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div ref={box} onClick={(e) => e.preventDefault()} className="-mx-8 w-[330px] scale-[0.82] rounded-[20px] bg-popover text-foreground shadow-(--moon-elevation-float)">
      <AccountPlaces key={turn} places={all} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
