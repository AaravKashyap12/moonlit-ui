"use client";

import { useEffect, useRef, useState } from "react";
import { Pin } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { restoreFromBin, tossIntoBin, TrashButton, useBin } from "@/registry/moonlit/trash-button";
import { useToast } from "@/registry/moonlit/toast";
import type { Demo } from "./types";
import { part } from "@/site/parts/bin";

type File = { id: string; name: string; meta: string };

const FILES: File[] = [
  { id: "retainer", name: "Northfield retainer, Q1.pdf", meta: "214 KB, 12 Dec" },
  { id: "brand-book", name: "Ferrow brand book v3.pdf", meta: "8.4 MB, 10 Dec" },
  { id: "proofs", name: "Press proofs, run 12.zip", meta: "36.2 MB, 9 Dec" },
  { id: "expenses", name: "Expenses, November.csv", meta: "18 KB, 2 Dec" },
];

/** The same paper the slip is made of, as the row's glyph. */
function Sheet({ className }: { className?: string }) {
  return (
    <span aria-hidden className={className ?? "relative block h-[17px] w-[13px] shrink-0"}>
      <span data-slot="moon-bin-slip">
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}

function FileList() {
  const bin = useBin(FILES, { getKey: (f) => f.id, title: () => "Moved to bin", description: (f) => f.name });
  const restoreAll = useRef<HTMLElement>(null);
  const empty = bin.items.length === 0;

  // When the last row goes, keep keyboard focus in the card.
  useEffect(() => {
    if (empty && document.activeElement === document.body) restoreAll.current?.focus();
  }, [empty]);

  return (
    <div className="mx-auto w-full max-w-[420px] overflow-hidden rounded-[12px] bg-card shadow-(--moon-elevation-sheet)">
      <div className="flex items-baseline justify-between border-b px-4 py-3">
        <h3 className="text-sm font-medium">Drafts</h3>
        <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">
          {bin.items.length} {bin.items.length === 1 ? "file" : "files"}
        </span>
      </div>
      <ul aria-label="Drafts">
        {bin.items.map((f) => (
          <li
            key={f.id}
            {...bin.row(f)}
            className="flex items-center gap-3 border-t py-2 pr-2.5 pl-4 transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) first:border-t-0 hover:bg-accent/60 hover:duration-(--moon-tempo-hover)"
          >
            <Sheet />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{f.name}</p>
              <p className="truncate text-[13px]/[18px] text-muted-foreground">{f.meta}</p>
            </div>
            <TrashButton label={`Delete ${f.name}`} onDelete={() => bin.trash(f)} />
          </li>
        ))}
      </ul>
      {empty && (
        <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
          <p className="text-[13px]/[18px] text-muted-foreground">All four drafts are in the bin.</p>
          <Button
            ref={restoreAll}
            variant="secondary"
            size="sm"
            onClick={() => FILES.filter((f) => bin.binned.has(f.id)).forEach(bin.restore)}
          >
            Restore all
          </Button>
        </div>
      )}
    </div>
  );
}

/** On its own: a labelled Delete in a document's toolbar. Only the lid and slip play. */
function Standalone() {
  const toast = useToast();
  const [deleted, setDeleted] = useState(false);
  const [pinned, setPinned] = useState(false);
  const restore = useRef<HTMLElement>(null);
  const trash = useRef<HTMLElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    if (deleted) return restore.current?.focus();
    // back from the bin: the slip is thrown out of it again
    trash.current?.focus();
    void restoreFromBin(trash.current);
  }, [deleted]);

  function bringBack() {
    moved.current = true;
    setDeleted(false);
  }

  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[12px] bg-card p-4 shadow-(--moon-elevation-sheet)">
      {deleted ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px]/[18px] text-muted-foreground">Ferrow brand book v3.pdf is in the bin.</p>
          <Button ref={restore} variant="secondary" size="sm" onClick={bringBack}>
            Restore
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <Sheet className="relative block h-[30px] w-[23px] shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">Ferrow brand book v3.pdf</p>
              <p className="text-[13px]/[18px] text-muted-foreground">8.4 MB, 42 pages</p>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2 border-t pt-3">
            <TrashButton
              ref={trash}
              onDelete={() => {
                moved.current = true;
                setDeleted(true);
                toast.add({ title: "Moved to bin", description: "Ferrow brand book v3.pdf", actionProps: { children: "Undo", onClick: bringBack } });
              }}
            >
              Delete
            </TrashButton>
            <Button variant="secondary" size="sm" aria-pressed={pinned} onClick={() => setPinned((p) => !p)}>
              <Pin className={pinned ? "fill-current" : undefined} /> {pinned ? "Pinned" : "Pin"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "standalone") return <Standalone />;
  return <FileList />;
}

/** Tile: the middle row is thrown into its bin, then comes back. */
function Tile({ run }: { run: number }) {
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const row = rows.current[1];
    const button = row?.querySelector<HTMLElement>("[data-slot=moon-trash-button]");
    if (!run || !row || !button) return;
    let live = true;
    let timer = 0;
    void tossIntoBin(button, row).then(() => {
      if (live) timer = window.setTimeout(() => void restoreFromBin(button, row), 650);
    });
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [run]);

  return (
    <ul className="w-[232px] overflow-hidden rounded-[10px] bg-card shadow-[0_0_0_1px_var(--border),var(--moon-elevation-control)]">
      {FILES.slice(0, 3).map((f, i) => (
        <li
          key={f.id}
          ref={(el) => {
            rows.current[i] = el;
          }}
          data-bin-row=""
          className="flex items-center gap-2.5 border-t py-1 pr-1 pl-3 first:border-t-0"
        >
          <Sheet />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px]">{f.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{f.meta}</p>
          </div>
          <TrashButton label={`Delete ${f.name}`} tabIndex={-1} row={false} />
        </li>
      ))}
    </ul>
  );
}

function Default() {
  const [files, setFiles] = useState(FILES);
  return (
    <div className="mx-auto w-full max-w-sm rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <p className="border-b border-gray-200 px-4 py-3 text-sm font-semibold dark:border-gray-800">Files</p>
      <ul className="divide-y divide-gray-200 dark:divide-gray-800">
        {files.map((f) => (
          <li key={f.id} className="flex items-center justify-between px-4 py-3">
            <span className="truncate text-sm">{f.name}</span>
            <button className="text-sm font-medium text-red-600 hover:text-red-700" onClick={() => setFiles(files.filter((x) => x !== f))}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      {files.length === 0 && <p className="px-4 py-6 text-center text-sm text-gray-500">No files</p>}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
