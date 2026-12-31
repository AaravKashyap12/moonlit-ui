"use client";

import { ChevronLeft, ChevronRight, Mail, Map, Route, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BottomBar } from "@/registry/moonlit/bottom-bar";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/bottom-bar";

type Page = { title: string; note?: string; art?: "coast" | "cliffs" | "ferry" | "map"; rows: [name: string, aside: string, to?: string][] };
/** A small app for walkers: four tabs, and pages inside pages. */
const pages: Record<string, Page> = {
  walks: { title: "Walks", art: "coast", rows: [["Coast path", "3 days", "coast"], ["Round the lake", "2 hours", "lake"], ["The old line", "1 day", "line"], ["Up to the bell", "40 min", "bell"]] },
  line: { title: "The old line", note: "Where the trains went. Take a lamp for the tunnel.", art: "map", rows: [["The station", "0"], ["The tunnel", "3 miles"], ["The viaduct", "8 miles"]] },
  bell: { title: "Up to the bell", note: "Steep, and worth it.", art: "cliffs", rows: [["The gate", "Start"], ["The bench", "20 min"], ["The bell", "40 min"]] },
  coast: { title: "Coast path", note: "Thirty-one miles, with the sea on your left.", art: "cliffs", rows: [["Day one", "9 miles", "one"], ["Day two", "12 miles", "two"], ["Day three", "10 miles"]] },
  lake: { title: "Round the lake", note: "Flat, and good after rain.", art: "map", rows: [["Start at the boathouse", "0"], ["The long bench", "2 miles"], ["Back again", "4 miles"]] },
  one: { title: "Day one", note: "Up early for the tide.", art: "map", rows: [["The steps", "08:00"], ["Green door", "11:30"], ["The inn", "16:00"]] },
  two: { title: "Day two", note: "A short crossing in the middle.", art: "map", rows: [["The lower path", "09:00"], ["The ferry", "12:10", "ferry"], ["Lamp house", "17:00"]] },
  ferry: { title: "The ferry", note: "Ring the bell and wait. It holds twelve.", art: "ferry", rows: [["Goes at", "12:10"], ["Then at", "12:50"], ["Costs", "£2.40"]] },
  map: { title: "Map", art: "map", rows: [["Near you", "4 walks"], ["Saved for no signal", "2"]] },
  letters: { title: "Letters", rows: [["Priya", "2 new", "priya"], ["Tom", "Tuesday"], ["Harbour office", "Monday"], ["Kofi", "Last week"]] },
  priya: { title: "Priya", rows: [["Is the lower path dry?", "09:14"], ["I have the flask.", "09:15"]] },
  you: { title: "You", rows: [["Walked this year", "214 miles"], ["Things to bring", "9", "bring"], ["Boots", "Dry"]] },
  bring: { title: "Things to bring", rows: [["Flask", "Yes"], ["Lamp", "Yes"], ["Blue thread", "Not yet"]] },
};
const tabs = [
  { id: "walks", icon: <Route /> },
  { id: "map", icon: <Map /> },
  { id: "letters", icon: <Mail />, count: 2 },
  { id: "you", icon: <UserRound /> },
];

function Art({ of }: { of: NonNullable<Page["art"]> }) {
  return (
    <svg viewBox="0 0 320 150" aria-hidden className="block w-full rounded-[16px]">
      {of === "map" ? (
        <>
          <path fill="#dfe8d6" d="M0 0h320v150H0z" />
          <path fill="#a9cbe0" d="M0 96c40-16 70 10 112 4s60-34 108-30 60 24 100 14v66H0Z" />
          <path d="M0 40c60 14 120-16 180 0s90-6 140-14M30 0c10 30-6 50 10 84M236 0c-8 26 6 40-2 68" fill="none" stroke="#fff" strokeWidth="5" />
          <path d="M46 74c30-22 62 10 96-6s50-34 96-14 40 18 58 10" fill="none" stroke="#c0392b" strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" />
          <circle cx="46" cy="74" r="6" fill="#fff" stroke="#c0392b" strokeWidth="3.500" /><circle cx="296" cy="64" r="6" fill="#c0392b" />
        </>
      ) : of === "ferry" ? (
        <>
          <path fill="#cfe0e6" d="M0 0h320v150H0z" />
          <path fill="#8fa9a4" d="M0 70c50-22 90-20 130-4s120 4 190-16v40H0Z" />
          <path fill="#4c7f96" d="M0 86h320v64H0z" />
          <path fill="#fbf6ea" d="M118 74h64v20h-64zM130 58h30v16h-30z" />
          <path fill="#c0392b" d="M100 94h108l-14 22h-82z" />
          <path d="M145 58V34" stroke="#26343a" strokeWidth="3" /><path d="M146 35h18l-5 6 5 6h-18z" fill="#e5a11a" />
          <path d="M20 128h44M90 134h62M196 128h38M256 136h44" stroke="#7fa9bb" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path fill={of === "coast" ? "#f3d9a4" : "#cfe3ee"} d="M0 0h320v150H0z" />
          <circle cx={of === "coast" ? 236 : 70} cy="46" r="19" fill={of === "coast" ? "#e5752f" : "#fff8e4"} />
          <path fill={of === "coast" ? "#3d6f8c" : "#4d8aa8"} d="M0 78h320v72H0z" />
          <path fill={of === "coast" ? "#2f4b3c" : "#e9e4d3"} d="M0 40c40-2 56 22 84 30s36 36 70 44 24 20 40 36H0Z" />
          <path fill={of === "coast" ? "#436951" : "#6f9468"} d="M0 40c40-2 56 22 84 30-30 2-54 2-84 14Z" />
          <path d="M214 104h50M236 118h60M206 132h38" stroke="#fff" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function Screen({ of, back, onBack, onGo }: { of: string; back?: string; onBack: () => void; onGo: (to: string) => void }) {
  const p = pages[of];
  return (
    <div className="flex h-full flex-col bg-background px-5 pt-5">
      <div className="h-8">
        {back && (
          <button type="button" onClick={onBack} className="-ms-2 flex h-8 items-center gap-0.5 rounded-[9px] pe-2 text-[14px] font-medium text-(--moon-brand-text) outline-none focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5">
            <ChevronLeft aria-hidden className="size-[18px]" /><span className="sr-only">Back to </span>{back}
          </button>
        )}
      </div>
      <h2 className="text-[26px]/[32px] font-[580] tracking-[-0.026em]">{p.title}</h2>
      {p.note && <p className="text-[14px]/[20px] text-muted-foreground">{p.note}</p>}
      {p.art && <div className="mt-3"><Art of={p.art} /></div>}
      <ul className="mt-2">
        {p.rows.map(([name, aside, to]) => {
          const inside = <><span className="min-w-0 flex-1 font-medium">{name}</span><span className="text-[13px] text-muted-foreground tabular-nums">{aside}</span></>;
          return (
            <li key={name} className="border-b last:border-0">
              {to ? (
                <button type="button" onClick={() => onGo(to)} className="flex min-h-12 w-full items-center gap-2 rounded-[8px] text-start text-[14.5px] outline-none focus-visible:outline-2 focus-visible:outline-ring">{inside}<ChevronRight aria-hidden className="size-4 text-muted-foreground" /></button>
              ) : (
                <span className={cn("flex min-h-12 items-center gap-2 text-[14.5px]", p.rows.some((r) => r[2]) && "pe-6")}>{inside}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Pages one over another. Those past `depth` have slid away to the right, and wait there. */
function Pages({ list, depth, moved, onBack, onGo }: { list: string[]; depth: number; moved: boolean; onBack: () => void; onGo: (to: string) => void }) {
  return list.map((id, i) => (
    <div
      key={`${i}-${id}`}
      inert={i !== depth}
      className={cn(
        "absolute inset-0 transition-[translate,visibility] duration-[460ms] ease-(--moon-ease-drawer) motion-reduce:transition-none",
        i > depth ? "invisible translate-x-full" : i < depth && "invisible -translate-x-[26%]",
        moved && i === list.length - 1 && i > 0 && "starting:translate-x-full",
      )}
    >
      <Screen of={id} back={i ? pages[list[i - 1]].title : undefined} onBack={onBack} onGo={onGo} />
    </div>
  ));
}

const deep: Record<string, string[]> = { walks: ["walks", "coast", "two", "ferry"], map: ["map"], letters: ["letters", "priya"], you: ["you"] };
const start: Record<string, string[]> = { walks: ["walks"], map: ["map"], letters: ["letters"], you: ["you"] };

function Phone({ from }: { from: Record<string, string[]> }) {
  const [tab, setTab] = useState("walks");
  /** Every page opened in each tab, and how far in it is now. */
  const [been, setBeen] = useState(() => Object.fromEntries(Object.entries(from).map(([id, list]) => [id, { list, depth: list.length - 1 }])));
  const [peek, setPeek] = useState<{ id: string; index: number } | null>(null);
  const [moved, setMoved] = useState(false);
  const put = (id: string, depth: number) => setBeen((b) => ({ ...b, [id]: { ...b[id], depth } }));
  const see = peek?.id ?? tab;
  const screens = useRef<HTMLDivElement>(null);
  const depth = been[tab].depth;
  const wasAt = useRef(depth);
  // the page that was pressed has slid away: the keyboard goes on to the one that came
  useEffect(() => {
    if (wasAt.current === depth) return;
    wasAt.current = depth;
    const now = document.activeElement;
    if (now && now !== document.body && !screens.current?.contains(now)) return;
    screens.current?.querySelector<HTMLElement>(":scope > div:not([inert]) button")?.focus({ preventScroll: true });
  }, [depth]);
  return (
    <div className="mx-auto w-full max-w-[372px]">
      <div className="h-[600px] rounded-[38px] bg-[#0c0d10] p-[7px] shadow-[0_0_0_1px_rgb(0_0_0/0.4),inset_0_0_0_1.5px_rgb(255_255_255/0.14)] dark:bg-black dark:shadow-[0_0_0_1px_rgb(255_255_255/0.2)]">
        <div className="flex h-full flex-col overflow-clip rounded-[31px] bg-background text-foreground">
          <div ref={screens} className="relative min-h-0 flex-1 overflow-clip">
            <Pages
              key={see}
              list={been[see].list}
              depth={peek ? peek.index : been[see].depth}
              moved={moved}
              onBack={() => put(tab, been[tab].depth - 1)}
              onGo={(to) => {
                setMoved(true);
                setBeen((b) => ({ ...b, [tab]: { list: [...b[tab].list.slice(0, b[tab].depth + 1), to], depth: b[tab].depth + 1 } }));
              }}
            />
          </div>
          <BottomBar
            value={tab}
            onValueChange={(id) => (setMoved(false), setTab(id))}
            onReturn={put}
            onPeek={setPeek}
            items={tabs.map((t) => ({ ...t, label: pages[t.id].title, trail: been[t.id].list.slice(0, been[t.id].depth + 1).map((id) => pages[id].title) }))}
          />
        </div>
      </div>
      <p className="px-3 pt-3 text-center text-[13px]/[18px] text-muted-foreground"><Tip touch="Hold Walks, slide up, and let go.">Hold Walks with the mouse, slide up, and let go. Or press ↑ on it.</Tip></p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Phone key={state} from={state === "start" ? start : deep} />;
}

/** Tile: a thumb holds Walks, slides up the way back, and lets go. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [depth, setDepth] = useState(3);
  const [peek, setPeek] = useState<number | null>(null);
  useEffect(() => {
    if (!run) return;
    setDepth(3);
    const tab = box.current?.querySelector<HTMLElement>("[data-tab=walks]");
    if (!tab) return;
    const send = (type: string, to: Element | Window, at?: Element | null) => {
      const r = (at ?? tab).getBoundingClientRect();
      to.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 71, pointerType: "touch", button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
    };
    const row = (i: number) => box.current?.querySelectorAll("[role=menuitem]")[i];
    const t = [
      window.setTimeout(() => send("pointerdown", tab), 60),
      ...[2, 1, 0, 1].map((n, i) => window.setTimeout(() => row(n) && send("pointermove", window, row(n)), 900 + i * 420)),
      window.setTimeout(() => row(1) && send("pointerup", window, row(1)), 2800),
    ];
    return () => (t.forEach(clearTimeout), send("pointercancel", window));
  }, [run]);
  const see = pages[deep.walks[peek ?? depth]];
  const trail = ["Walks", "Coast path", "Day two", "The ferry"];
  return (
    <div ref={box} className="-m-6 flex h-[262px] w-[312px] scale-[0.8] flex-col justify-end overflow-clip rounded-[22px] bg-background text-foreground shadow-(--moon-elevation-float)">
      <div className="min-h-0 flex-1 px-4 pt-3.5"><p className="mb-2 text-[19px]/[24px] font-[580] tracking-[-0.02em]">{see.title}</p>{see.art && <Art of={see.art} />}</div>
      <BottomBar label="Example" value="walks" onPeek={(p) => setPeek(p?.index ?? null)} onReturn={(_, i) => setDepth(i)} items={tabs.map((t) => ({ ...t, label: pages[t.id].title, trail: t.id === "walks" ? trail.slice(0, depth + 1) : t.id === "letters" ? ["Letters", "Priya"] : undefined }))} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
