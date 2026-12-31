"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { Progress, ProgressRing } from "@/registry/moonlit/progress";
import type { Demo } from "./types";
import { part } from "@/site/parts/progress";

/** Sheets arrive from the press in uneven batches, the way real work reports in. */
const RUN = [0, 180, 420, 610, 960, 1240, 1500, 1720, 2110, 2380, 2600, 2980, 3260, 3540, 3800, 4000];
const GAPS = [380, 520, 300, 610, 440, 350, 700, 420, 300, 560, 380, 470, 330, 520, 610];

/** Plays a sequence of values with real-looking gaps. Restart with `play()`. */
function useRun(values: number[], gaps: number[], autoplay = true) {
  const [i, setI] = useState(autoplay ? 0 : values.length - 1);
  const [token, setToken] = useState(autoplay ? 1 : 0);
  const timer = useRef(0);
  useEffect(() => {
    if (!token) return;
    let at = 0;
    setI(0);
    const step = () => {
      at += 1;
      setI(at);
      if (at < values.length - 1) timer.current = window.setTimeout(step, gaps[at - 1] ?? 400);
    };
    timer.current = window.setTimeout(step, 450);
    return () => window.clearTimeout(timer.current);
  }, [token, values, gaps]);
  return { value: values[i]!, play: () => setToken((t) => t + 1) };
}

function Counted() {
  const { value, play } = useRun(RUN, GAPS);
  const batch = Math.min(8, Math.floor(value / 500) + 1);
  const done = value === 4000;
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
      <p className="text-sm font-medium text-foreground">Spring catalogue</p>
      <Progress
        className="mt-4"
        label="Printing sheets"
        value={value}
        max={4000}
        counter="count"
        unit="sheets"
        batch={500}
        doneLabel="Print run complete, 4,000 sheets"
        locale="en-US"
      />
      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3">
        <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">{done ? "Run complete. Ready to trim." : `Batch ${batch} of 8`}</span>
        <Button variant="secondary" size="sm" onClick={play}>
          Run again
        </Button>
      </div>
    </div>
  );
}

const FILES = [
  { name: "cover-final.tif", size: "84 MB", values: [0, 6, 14, 22, 31, 38, 47, 55, 61, 70, 78, 86, 93, 100], gaps: [420, 380, 500, 300, 460, 520, 340, 410, 600, 380, 450, 520, 700] },
  { name: "plates-cmyk.pdf", size: "212 MB", values: [0, 4, 9, 12, 17, 21, 26, 29, 33, 38, 42], gaps: [600, 520, 700, 480, 640, 560, 720, 500, 610, 540] },
  { name: "spine.svg", size: "48 KB", values: [0, 100], gaps: [1600] },
];

function FileRow({ file }: { file: (typeof FILES)[number] }) {
  const { value } = useRun(file.values, file.gaps);
  const id = `ring-${file.name.replace(/\W/g, "")}`;
  return (
    <li className="flex items-center gap-3 border-t py-3 first:border-t-0 first:pt-0 last:pb-0">
      <ProgressRing value={value} aria-labelledby={id} doneLabel={`${file.name} uploaded`} />
      <span id={id} className="min-w-0 flex-1 truncate text-sm text-foreground">
        {file.name}
      </span>
      <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">{value === 100 ? file.size : `${value}%`}</span>
    </li>
  );
}

function Ring() {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
      <p className="text-sm font-medium text-foreground">Sending to the printer</p>
      <ul className="mt-4">
        {FILES.map((f) => (
          <FileRow key={f.name} file={f} />
        ))}
      </ul>
    </div>
  );
}

function Waiting() {
  const [counting, setCounting] = useState(false);
  const [pages, setPages] = useState(0);
  useEffect(() => {
    if (!counting) {
      setPages(0);
      return;
    }
    const t = window.setInterval(() => setPages((p) => (p >= 48 ? p : Math.min(48, p + 6))), 420);
    return () => window.clearInterval(t);
  }, [counting]);
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="flex items-center gap-2.5">
        <ProgressRing value={counting ? (pages / 48) * 100 : null} aria-label="Preparing export" size={16} />
        <p className="text-sm font-medium text-foreground">Annual report</p>
      </div>
      <Progress
        className="mt-4"
        label="Preparing pages"
        value={counting ? pages : null}
        max={48}
        counter="count"
        unit="pages"
        batch={8}
        pendingLabel="Counting pages"
        doneLabel="Export ready"
        locale="en-US"
      />
      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3">
        <span className="text-[13px]/[18px] text-muted-foreground">{counting ? "Pages found. Rendering." : "No estimate yet."}</span>
        <Button variant="secondary" size="sm" onClick={() => setCounting((c) => !c)}>
          {counting ? "Back to waiting" : "Pages found"}
        </Button>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "ring") return <Ring />;
  if (state === "waiting") return <Waiting />;
  return <Counted />;
}

const TILE_RUN = [0, 640, 1380, 1900, 2720, 3300, 4000];

/** Tile: a run from zero. The count rolls, ticks take ink, and the done tick draws at the end. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState(4000);
  useEffect(() => {
    if (!run) return;
    const timers: number[] = [];
    setValue(0);
    TILE_RUN.slice(1).forEach((v, i) => timers.push(window.setTimeout(() => setValue(v), 260 + i * 300)));
    return () => timers.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[230px]">
      <Progress label="Printing" value={value} max={4000} counter="count" batch={500} locale="en-US" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  const waiting = state === "waiting";
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-2 flex justify-between text-sm text-gray-700 dark:text-gray-300">
        <span>{waiting ? "Loading..." : "Uploading"}</span>
        {!waiting && <span>62%</span>}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div className={waiting ? "h-full w-1/3 animate-pulse rounded-full bg-blue-600" : "h-full w-[62%] rounded-full bg-blue-600 transition-[width]"} />
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
