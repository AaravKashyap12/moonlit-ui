"use client";

import { useEffect, useRef, useState } from "react";
import { FileDrop } from "@/registry/moonlit/file-drop";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/file";
import "./demos.css";

/** A placeholder file of a given size, for the specimen. */
function sample(name: string, type: string, size: number) {
  return new File([new Uint8Array(size)], name, { type, lastModified: 1765800000000 });
}

function Attachments() {
  const [files, setFiles] = useState<File[]>(() => [sample("cover-proof-v3.pdf", "application/pdf", 2_412_000), sample("spread-14-15.png", "image/png", 864_000)]);
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="text-base font-medium tracking-[-0.01em] text-foreground">Attach the final proofs</p>
      <FileDrop
        className="mt-4"
        value={files}
        onValueChange={setFiles}
        accept={["application/pdf", "image/png", "image/jpeg"]}
        acceptLabel="PDF, PNG or JPG"
        maxSize={20_000_000}
        maxFiles={6}
      />
    </div>
  );
}

function Portrait() {
  const [files, setFiles] = useState<File[]>([]);
  useEffect(() => {
    let on = true;
    void fetch("/art/print-mei.avif")
      .then((r) => r.blob())
      .then((b) => on && setFiles([new File([b], "mei-tanaka.avif", { type: "image/avif", lastModified: 1765800000000 })]));
    return () => {
      on = false;
    };
  }, []);
  return (
    <div className="mx-auto w-full max-w-[360px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="text-base font-medium tracking-[-0.01em] text-foreground">Portrait for the masthead</p>
      <FileDrop className="mt-4" value={files} onValueChange={setFiles} title="Drop a portrait" accept={["image/*"]} acceptLabel="An image" maxSize={5_000_000} maxFiles={1} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "image" ? <Portrait /> : <Attachments />;
}

const names = ["masthead.pdf", "plate-07.png", "index-proof.pdf", "cover-final.jpg"];
const sizes = ["1.2 MB", "640 KB", "380 KB", "2.9 MB"];

/** Tile: a file is held over the target (the edge draws in, the surface inhales), then it slips in as a card. */
function Tile({ run }: { run: number }) {
  const [over, setOver] = useState(false);
  const [n, setN] = useState(0);
  const [key, setKey] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    if (!run) return;
    timers.current.forEach(clearTimeout);
    setOver(true);
    timers.current = [
      window.setTimeout(() => {
        setOver(false);
        setN((v) => v + 1);
        setKey((k) => k + 1);
      }, 860),
    ];
    return () => timers.current.forEach(clearTimeout);
  }, [run]);
  const i = n % names.length;
  return (
    <div className="flex w-[228px] flex-col gap-1.5">
      <div data-state={over ? "over" : "idle"} className="moon-file-zone !min-h-[68px] !p-3">
        <span aria-hidden data-slot="moon-file-drop-surface" />
        <svg aria-hidden data-slot="moon-file-drop-edge" className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <rect x="0.5" y="0.5" rx="11.5" pathLength={1} />
        </svg>
        <span className="text-[13px]/[18px] text-muted-foreground">Drop files here</span>
      </div>
      <div className="relative h-[34px] overflow-hidden">
        <div
          key={key}
          className={cn("moon-file-card !h-[34px] !min-h-0 !py-0 text-[13px]/[18px]", key > 0 && "animate-[demo-file-tile-slip_var(--moon-duration-glide)_var(--moon-ease-glide)_both] motion-reduce:animate-[demo-fade_120ms_ease-out_both]")}
        >
          <span className="min-w-0 flex-1 truncate text-foreground">{names[i]}</span>
          <span className="shrink-0 pr-2 text-muted-foreground tabular-nums">{sizes[i]}</span>
        </div>
      </div>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto flex w-full max-w-[380px] flex-col items-center gap-2 rounded-lg border-2 border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
      <p className="text-sm text-gray-600 dark:text-gray-400">Drag and drop files here, or click to upload</p>
      <input type="file" multiple className="text-sm text-gray-600 dark:text-gray-400" />
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
