"use client";

import { AlignCenter, AlignLeft, AlignRight, Columns3, List, Map as MapIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/registry/moonlit/segmented-control";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/segmented";

// four weeks at a small café, Monday first
const days = [31, 28, 36, 41, 58, 92, 74, 34, 25, 39, 44, 61, 97, 80, 29, 33, 35, 47, 66, 88, 71, 38, 30, 42, 45, 70, 109, 86];
const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const says: Record<string, string> = { Day: "The fullest day was Saturday the 28th, 109 people", Week: "The last week was the fullest, 420 people", Weekday: "A Saturday is worth more than three Tuesdays" };
const [W, H] = [352, 132];

/** The same 28 days, stood side by side, stacked by week, or stacked by weekday. */
function Visitors({ by }: { by: string }) {
  const cols = by === "Day" ? 28 : by === "Week" ? 4 : 7;
  const group = (i: number) => (by === "Day" ? i : by === "Week" ? Math.floor(i / 7) : i % 7);
  const totals = Array.from({ length: cols }, (_, c) => days.reduce((s, d, i) => s + (group(i) === c ? d : 0), 0));
  const most = Math.max(...totals);
  const gap = by === "Day" ? 3 : by === "Week" ? 14 : 9;
  const w = (W - gap * (cols - 1)) / cols;
  const up = Array(cols).fill(0) as number[];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H + 20}`} className="w-full" role="img" aria-label={`Visitors by ${by.toLowerCase()}. ${says[by]}.`}>
        {days.map((d, i) => {
          const c = group(i);
          const h = (d / most) * H;
          const y = H - up[c] - h;
          up[c] += h;
          return <rect key={i} rx={by === "Day" ? 2 : 1} className="fill-[#2f5bff] transition-[x,y,width,height,opacity] duration-[460ms] ease-(--moon-ease-quiet) motion-reduce:transition-none dark:fill-[#7f9bff]" style={{ x: c * (w + gap), y: y + 0.6, width: w, height: Math.max(0.5, h - 1.2), opacity: i % 7 === 5 ? 1 : 0.34, transitionDelay: `${(i % 7) * 9}ms` } as React.CSSProperties} />;
        })}
        {Array.from({ length: cols }, (_, c) => (
          <text key={`${by}${c}`} x={c * (w + gap) + w / 2} y={H + 15} textAnchor="middle" className="fill-muted-foreground text-[10.5px]">
            {by === "Week" ? `Week ${c + 1}` : by === "Weekday" ? names[c] : c % 7 === 0 ? c + 1 : ""}
          </text>
        ))}
      </svg>
      <p className="mt-2 text-[13px]/[18px] text-muted-foreground">{says[by]}</p>
    </div>
  );
}

function Views({ start = "Day" }: { start?: string }) {
  const [by, setBy] = useState(start);
  const [look, setLook] = useState<string | null>(null);
  // looks at its neighbour once by itself, and goes back, so that the idea is seen before it is read about
  const later = useRef<number[]>([]);
  useEffect(() => {
    later.current = [window.setTimeout(() => setLook("Week"), 1000), window.setTimeout(() => setLook(null), 2700)];
    return () => later.current.forEach(clearTimeout);
  }, []);
  // somebody has come to it: from here it is theirs
  const stop = () => {
    later.current.forEach(clearTimeout);
    setLook(null);
  };
  return (
    <div className="w-full max-w-[392px] rounded-[18px] bg-card p-5 shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/.05)]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5" onPointerEnter={stop} onFocus={stop}>
        <h3 className="text-[15px]/[20px] font-[580]">Visitors</h3>
        <SegmentedControl label="Visitors by" options={["Day", "Week", "Weekday"]} defaultValue={start} look={look} onLook={setBy} />
      </div>
      <Visitors by={by} />
    </div>
  );
}

function Price() {
  const [by, setBy] = useState("Monthly");
  const year = by === "Yearly";
  return (
    <div className="w-full max-w-[300px] rounded-[18px] bg-card p-5 shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/.05)]">
      <SegmentedControl full label="Pay" options={["Monthly", "Yearly"]} defaultValue="Monthly" onLook={setBy} />
      <p className="mt-5 text-[36px]/[40px] font-[540] tracking-[-0.03em] tabular-nums">
        {year ? "£10" : "£12"} <span className="text-[14px] tracking-normal text-muted-foreground">a month</span>
      </p>
      <p className="mt-1 text-[13px]/[18px] text-muted-foreground">{year ? "£120 today, £24 less in a year" : "£144 in a year"}</p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "views") return <div className="mx-auto flex w-full justify-center"><Views /></div>;
  if (state === "price") return <div className="mx-auto flex w-full justify-center"><Price /></div>;
  return (
    <div className="mx-auto flex w-full max-w-[340px] flex-col items-center gap-5">
      <SegmentedControl label="Show as" options={[{ value: "list", label: "List", icon: <List /> }, { value: "board", label: "Board", icon: <Columns3 /> }, { value: "map", label: "Map", icon: <MapIcon />, disabled: true }]} />
      <SegmentedControl label="Line up" defaultValue="centre" options={[{ value: "left", label: "Left", icon: <AlignLeft />, iconOnly: true }, { value: "centre", label: "Centre", icon: <AlignCenter />, iconOnly: true }, { value: "right", label: "Right", icon: <AlignRight />, iconOnly: true }]} />
      <SegmentedControl full label="Size" defaultValue="M" options={["XS", "S", "M", "L", "XL"]} />
    </div>
  );
}

/** Tile: each view is looked at in turn. */
function Tile({ run }: { run: number }) {
  const [by, setBy] = useState("Weekday");
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setBy("Day");
    const later = [window.setTimeout(() => setBy("Week"), 900), window.setTimeout(() => setBy("Weekday"), 1800)];
    return () => {
      later.forEach(clearTimeout);
      setBy("Weekday");
    };
  }, [run]);
  return (
    <div className="w-[370px] rounded-[18px] bg-card p-5 shadow-[0_0_0_1px_var(--border)]" style={{ zoom: 0.72 }}>
      <div className="mb-5 flex items-center justify-between">
        <span className="text-[15px]/[20px] font-[580]">Visitors</span>
        <SegmentedControl label="Visitors by" options={["Day", "Week", "Weekday"]} value={by} />
      </div>
      <Visitors by={by} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
