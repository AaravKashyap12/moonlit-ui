"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { UploadQueue, type UploadItem } from "@/registry/moonlit/upload-queue";
import type { Demo } from "./types";
import { part } from "@/site/parts/upload";

/*
 * A simulated transfer: two files at a time, uneven speeds, and one file that
 * loses its connection at 62% on the first attempt. Retry succeeds.
 */

type Sim = UploadItem & { rate: number; failAt?: number; reason?: string; attempt: number };

const FILES: Omit<Sim, "progress" | "status" | "attempt">[] = [
  { id: "cover", name: "cover-final.tif", size: 92_400_000, rate: 0.06 },
  { id: "plates", name: "plates-cmyk.pdf", size: 212_000_000, rate: 0.045, failAt: 0.62, reason: "Connection lost. Nothing was saved." },
  { id: "spine", name: "spine.svg", size: 48_000, rate: 0.5 },
  { id: "proof", name: "second-proof.pdf", size: 12_600_000, rate: 0.14 },
  { id: "notes", name: "colour-notes.md", size: 3_100, rate: 0.9 },
];
const JITTER = [1, 0.4, 1.6, 0.8, 1.2, 0.3, 1.4, 0.9, 0.6, 1.8, 0.7, 1.1];
const CONCURRENT = 2;
const TICK = 260;

const fresh = (): Sim[] => FILES.map((f) => ({ ...f, progress: 0, status: "queued", attempt: 0 }));

function useSimulatedUploads() {
  const [files, setFiles] = useState<Sim[]>(fresh);
  const beat = useRef(0);

  useEffect(() => {
    const t = window.setInterval(() => {
      beat.current += 1;
      setFiles((all) => {
        let changed = false;
        const next = all.map((f, i) => {
          if (f.status !== "uploading") return f;
          changed = true;
          const p = f.progress + f.rate * JITTER[(beat.current + i * 5) % JITTER.length]!;
          if (f.failAt != null && f.attempt === 0 && p >= f.failAt) return { ...f, progress: f.failAt, status: "error" as const, error: f.reason };
          if (p >= 1) return { ...f, progress: 1, status: "done" as const };
          return { ...f, progress: p };
        });
        // start waiting files while there is room
        let running = next.filter((f) => f.status === "uploading").length;
        for (let i = 0; i < next.length && running < CONCURRENT; i++) {
          if (next[i]!.status === "queued") {
            next[i] = { ...next[i]!, status: "uploading" };
            running++;
            changed = true;
          }
        }
        return changed ? next : all;
      });
    }, TICK);
    return () => window.clearInterval(t);
  }, []);

  const retry = useCallback(
    (id: string) =>
      setFiles((all) => all.map((f) => (f.id === id ? { ...f, status: "uploading", progress: 0, error: undefined, attempt: f.attempt + 1 } : f))),
    [],
  );
  const cancel = useCallback((id: string) => setFiles((all) => all.filter((f) => f.id !== id)), []);
  const restart = useCallback(() => setFiles(fresh()), []);
  return { files, retry, cancel, restart };
}

function Proof() {
  const { files, retry, cancel, restart } = useSimulatedUploads();
  const done = files.filter((f) => f.status === "done").length;
  const failed = files.filter((f) => f.status === "error").length;
  const busy = files.some((f) => f.status === "queued" || f.status === "uploading");
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card px-5 pt-4 pb-3 shadow-(--moon-elevation-sheet)">
      <div className="flex items-baseline justify-between gap-4">
        <p id="upload-title" className="text-sm font-medium text-foreground">
          Sending to the printer
        </p>
        <p className="text-[13px]/[18px] text-muted-foreground tabular-nums">
          {done} of {files.length}<span className="max-[360px]:hidden"> uploaded</span>
        </p>
      </div>
      <UploadQueue className="mt-2" items={files} onRetry={retry} onCancel={cancel} aria-labelledby="upload-title" />
      <div className="mt-3 flex min-h-8 items-center justify-between gap-3">
        <span className="text-[13px]/[18px] text-muted-foreground">
          {busy ? "Keep this tab open until the queue is empty." : failed ? `${failed} file needs another try.` : "Everything is with the printer."}
        </span>
        <Button variant="secondary" size="sm" onClick={restart}>
          Start over
        </Button>
      </div>
    </div>
  );
}

const TILE: UploadItem[] = [
  { id: "t1", name: "cover-final.tif", size: 92_400_000, progress: 1, status: "done" },
  { id: "t2", name: "plates-cmyk.pdf", size: 21_200_000, progress: 0.58, status: "uploading" },
];
const TILE_STEPS = [
  [0.18, 0.06],
  [0.41, 0.19],
  [0.66, 0.33],
  [0.88, 0.52],
  [1, 0.71],
  [1, 0.9],
  [1, 1],
];

/** Tile: one is there and one is on its way. Both fill along their rules again, and each settles with a drawn tick. */
function Tile({ run }: { run: number }) {
  const [items, setItems] = useState(TILE);
  useEffect(() => {
    if (!run) return;
    const set = (a: number, b: number) =>
      setItems(TILE.map((f, i) => {
        const p = i === 0 ? a : b;
        return { ...f, progress: p, status: p >= 1 ? "done" : "uploading" };
      }));
    set(0, 0);
    const timers = TILE_STEPS.map(([a, b], k) => window.setTimeout(() => set(a!, b!), 200 + k * 320));
    timers.push(window.setTimeout(() => setItems(TILE), 4600));
    return () => timers.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[242px] rounded-[14px] bg-card px-4 py-2.5 shadow-(--moon-elevation-sheet)">
      <UploadQueue items={items} aria-label="Uploads" />
    </div>
  );
}

function Default() {
  const rows = [
    { name: "cover-final.tif", pct: 100 },
    { name: "plates-cmyk.pdf", pct: 62, error: true },
    { name: "second-proof.pdf", pct: 35 },
  ];
  return (
    <ul className="mx-auto flex w-full max-w-[380px] flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      {rows.map((r) => (
        <li key={r.name} className="text-sm text-gray-700 dark:text-gray-300">
          <div className="mb-1 flex justify-between">
            <span>{r.name}</span>
            <span className={r.error ? "text-red-600" : ""}>{r.error ? "Error" : `${r.pct}%`}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
            <div className={`h-full rounded-full ${r.error ? "bg-red-500" : "bg-blue-600"}`} style={{ width: `${r.pct}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
