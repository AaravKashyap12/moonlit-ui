"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { AgentScreen, type AgentScreenProps, type ScreenStep } from "@/registry/moonlit/agent-screen";
import type { Demo } from "./types";
import { part } from "@/site/parts/agent-screen";

type Booking = { people: number | null; time: string | null; name: string; booked: boolean };
const PRICE: Record<number, number> = { 4: 60, 6: 85, 10: 140 };
const TIMES = ["10:00", "12:00", "14:00", "16:00"];
const press = "h-9 rounded-[9px] px-3 text-[13px] tabular-nums shadow-[inset_0_0_0_1px_var(--moon-border-strong)] outline-none transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:shadow-none";

/** A small real page. The agent and the person press the same buttons. */
function Rooms({ value: v, onChange }: { value: Booking; onChange: (next: Booking) => void }) {
  if (v.booked)
    return (
      <div className="grid min-h-[252px] place-content-center p-6 text-center">
        <p className="text-[17px]/[24px] font-medium">Your room is booked</p>
        <p className="mt-1 text-[13px]/[19px] text-muted-foreground">
          Friday 8 January, {v.time}, for {v.people}
        </p>
      </div>
    );
  return (
    <div className="min-h-[252px] p-5 max-[420px]:p-4">
      <p className="text-[17px]/[24px] font-semibold tracking-[-0.015em]">The river room</p>
      <p className="mb-4 text-[13px]/[18px] text-muted-foreground">Friday 8 January, two hours</p>
      <div className="grid gap-3.5 text-[13px]">
        <div role="group" aria-label="People" className="flex flex-wrap items-center gap-1.5">
          <span className="w-14 text-muted-foreground">People</span>
          {[4, 6, 10].map((n) => (
            <button key={n} type="button" data-people={n} aria-pressed={v.people === n} className={press} onClick={() => onChange({ ...v, people: n })}>
              {n}
            </button>
          ))}
        </div>
        <div role="group" aria-label="From" className="flex flex-wrap items-center gap-1.5">
          <span className="w-14 text-muted-foreground max-[420px]:w-full">From</span>
          {TIMES.map((t) => (
            <button key={t} type="button" data-time={t} aria-pressed={v.time === t} className={press} onClick={() => onChange({ ...v, time: t })}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor="room-name" className="w-14 text-muted-foreground max-[420px]:w-full">
            Name
          </label>
          <input id="room-name" data-name value={v.name} onChange={(e) => onChange({ ...v, name: e.target.value })} className="h-9 min-w-0 flex-1 rounded-[9px] bg-transparent px-3 shadow-[inset_0_0_0_1px_var(--moon-border-strong)] outline-none focus:shadow-[inset_0_0_0_1.5px_var(--foreground)]" />
          <button type="button" data-book disabled={!v.people || !v.time || !v.name} onClick={() => onChange({ ...v, booked: true })} className="h-9 rounded-[9px] bg-foreground px-4 text-[13px] font-medium text-background tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-35">
            Book{v.people ? `, £${PRICE[v.people]}` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
/** What's left to do is read from the page, so whatever the person has already chosen is left alone. */
const nextOf = (v: Booking): ScreenStep | null =>
  v.booked
    ? null
    : !v.people
      ? { id: "people", target: "[data-people='6']", say: "press “6”" }
      : !v.time
        ? { id: "time", target: "[data-time='14:00']", say: "press “14:00”" }
        : !v.name
          ? { id: "name", target: "[data-name]", say: "write “Northfield Studio”" }
          : { id: "book", target: "[data-book]", say: `Press “Book, £${PRICE[v.people]}”`, ask: true };
const EMPTY: Booking = { people: null, time: null, name: "", booked: false };

function Book({ start = EMPTY, yours, warning, title = "Quiet Rooms" }: { start?: Booking; yours?: boolean; warning?: number; title?: string }) {
  const [v, setV] = useState(start);
  return (
    <AgentScreen
      title={title}
      address="quietrooms.example"
      step={nextOf(v)}
      defaultYours={yours}
      warning={warning}
      onAct={(s) => setV((now) => (s.id === "people" ? { ...now, people: 6 } : s.id === "time" ? { ...now, time: "14:00" } : s.id === "name" ? { ...now, name: "Northfield Studio" } : { ...now, booked: true }))}
    >
      <Rooms value={v} onChange={setV} />
    </AgentScreen>
  );
}
const READY: Booking = { people: 6, time: "14:00", name: "Northfield Studio", booked: false };

/** Not a live page: a picture, with places given in percent. */
function Picture({ says = ["press the first field", "press the second", "press the button"], ...props }: Partial<AgentScreenProps> & { says?: string[] }) {
  const [n, setN] = useState(0);
  const spots = [
    { x: 6, y: 34, width: 40, height: 18 },
    { x: 54, y: 34, width: 40, height: 18 },
    { x: 66, y: 74, width: 28, height: 16 },
  ];
  return (
    <AgentScreen title="A page it can only see" step={n < 3 ? { id: `${n}`, target: spots[n]!, say: says[n]! } : null} onAct={() => setN((x) => x + 1)} {...props}>
      <svg viewBox="0 0 100 50" className="block w-full" role="img" aria-label="A form with two fields and a button">
        <rect width="100" height="50" fill="var(--card)" />
        <rect x="6" y="6" width="34" height="4" rx="1" fill="var(--foreground)" opacity="0.8" />
        {spots.map((s, i) => (
          <rect key={i} x={s.x} y={s.y / 2} width={s.width} height={s.height / 2} rx="1.6" fill={i === 2 ? "var(--foreground)" : i < n ? "var(--muted)" : "var(--card)"} stroke="var(--moon-border-strong)" strokeWidth="0.4" />
        ))}
      </svg>
    </AgentScreen>
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "asks":
      return <Book start={READY} />;
    case "yours":
      return <Book start={{ ...EMPTY, people: 6 }} yours />;
    case "picture":
      return <Picture />;
    case "long":
      return <Book title="Rooms, halls and gardens for meetings, weddings and Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch" start={{ ...READY, name: "The shared services team of Northfield Studio, Print and Binding" }} />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Picture title="صفحة الحجز" says={["يضغط الحقل الأول", "يضغط الحقل الثاني", "يضغط الزر"]} words={{ about: "التالي", take: "تولَّ الأمر", give: "أعده إليه", yours: "هي لك الآن، وهو ينتظر", done: "انتهى" }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Book />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: its hand goes to a button, and the outline closes round it. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!run) return;
    setOn(false);
    const t = window.setTimeout(() => setOn(true), 1500);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="moon-screen w-[232px]">
      <div className="moon-screen-glass">
        <div className="grid h-[112px] place-content-center gap-3 text-center text-[13px]">
          <span>Friday, 8 January</span>
          <span className="mx-auto grid h-9 w-[92px] place-items-center rounded-[9px] shadow-[inset_0_0_0_1px_var(--moon-border-strong)] transition-colors duration-300" style={on ? { background: "var(--foreground)", color: "var(--background)" } : undefined}>
            14:00
          </span>
        </div>
        <svg key={run} className="moon-screen-ring" style={{ left: 61, top: 49, width: 102, height: 46, "--screen-warning": run ? "760ms" : "0ms" } as React.CSSProperties}>
          <rect x="1" y="1" width="100" height="44" rx="11" pathLength="100" />
        </svg>
        <span className="moon-screen-hand" style={{ left: 126, top: 74 }}>
          <svg viewBox="0 0 22 24">
            <path d="M3 2.2v16.3c0 .8.95 1.2 1.5.63l3.72-3.86 2.9 6.42c.2.44.7.63 1.14.44l2.36-1.06c.43-.2.63-.7.43-1.14l-2.86-6.3h5.3c.8 0 1.17-.97.6-1.52L4.5 1.55C3.95 1 3 1.4 3 2.2Z" />
          </svg>
        </span>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
