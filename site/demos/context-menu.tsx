"use client";

import { useEffect, useState } from "react";
import { Copy, CopyPlus, Ellipsis, FileText, FolderInput, Pencil, Trash2 } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuOverflowTrigger,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/registry/moonlit/context-menu";
import { Kbd } from "@/registry/moonlit/kbd";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/context-menu";

type Proofsheet = { name: string; meta: string };

const files: Proofsheet[] = [
  { name: "Spring catalogue, proof 3", meta: "24 pp, edited 2 h ago" },
  { name: "Orrery Press letterhead", meta: "1 p, edited yesterday" },
  { name: "Kiln Studio menu card", meta: "2 pp, edited 9 Dec" },
];

function FileMenu({ file, onAction }: { file: Proofsheet; onAction: (s: string) => void }) {
  return (
    <ContextMenuContent className="w-60">
      <ContextMenuItem onClick={() => onAction(`Opened ${file.name}.`)}>
        <FileText /> Open <ContextMenuShortcut keys={["enter"]} />
      </ContextMenuItem>
      <ContextMenuItem onClick={() => onAction(`Renaming ${file.name}.`)}>
        <Pencil /> Rename <ContextMenuShortcut keys={["F2"]} />
      </ContextMenuItem>
      <ContextMenuItem onClick={() => onAction(`Duplicated as “${file.name} (copy)”.`)}>
        <CopyPlus /> Duplicate <ContextMenuShortcut keys={["mod", "D"]} />
      </ContextMenuItem>
      <ContextMenuItem onClick={() => onAction(`Link to ${file.name} copied.`)}>
        <Copy /> Copy link <ContextMenuShortcut keys={["mod", "L"]} />
      </ContextMenuItem>
      <ContextMenuItem onClick={() => onAction(`${file.name} moved to Archive.`)}>
        <FolderInput /> Move to Archive
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem destructive onClick={() => onAction(`${file.name} moved to the bin.`)}>
        <Trash2 /> Move to bin <ContextMenuShortcut keys={["mod", "backspace"]} />
      </ContextMenuItem>
    </ContextMenuContent>
  );
}

function Proof() {
  const [status, setStatus] = useState("");
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <p className="mb-2.5 px-1 text-sm font-medium text-foreground">Proofs</p>
      <ul className="overflow-hidden rounded-xl bg-card shadow-[inset_0_0_0_1px_var(--border)]">
        {files.map((f, i) => (
          <li key={f.name} className={cn(i > 0 && "shadow-[inset_0_1px_0_var(--border)]")}>
            <ContextMenu>
              <ContextMenuTrigger className="flex items-center gap-3 py-2.5 pr-2 pl-4 transition-[background-color] duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) select-none data-popup-open:duration-(--moon-tempo-hover) data-popup-open:bg-foreground/[0.03]">
                <span aria-hidden className="grid h-10 w-8 shrink-0 place-items-center rounded-[3px] bg-background shadow-[inset_0_0_0_1px_var(--moon-border-strong)]">
                  <span className="h-[2px] w-4 bg-foreground/25 shadow-[0_4px_0_var(--moon-border-strong),0_8px_0_var(--moon-border-strong)]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-foreground">{f.name}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">{f.meta}</span>
                </span>
                <ContextMenuOverflowTrigger aria-label={`Actions for ${f.name}`} />
              </ContextMenuTrigger>
              <FileMenu file={f} onAction={setStatus} />
            </ContextMenu>
          </li>
        ))}
      </ul>
      <p className="mt-3 px-1 text-center text-[13px] text-muted-foreground">
        <span className="pointer-coarse:hidden">Right-click a proof, or use </span>
        <span className="hidden pointer-coarse:inline">Long-press a proof, or tap </span>
        <Ellipsis aria-label="the more button" className="inline size-3.5 align-[-2px]" />.
      </p>
      <p role="status" aria-live="polite" className="mt-1 h-5 text-center text-[13px] text-foreground">
        {status}
      </p>
    </div>
  );
}

const tileRows: [icon: React.ReactNode, label: string, keys: string[]][] = [
  [<FileText key="o" />, "Open", ["↵"]],
  [<CopyPlus key="d" />, "Duplicate", ["⌘", "D"]],
  [<Copy key="c" />, "Copy link", ["⌘", "L"]],
];

/** Tile: the card grows from the pointer, the guide glides down a row and its keycaps press. */
function Tile({ run }: { run: number }) {
  const [phase, setPhase] = useState<"rest" | "from" | "grow">("rest");
  const [row, setRow] = useState(0);
  const [pressed, setPressed] = useState(false);
  useEffect(() => {
    if (!run) return;
    setRow(0);
    setPressed(false);
    setPhase("from");
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => setPhase("grow"))));
    const a = setTimeout(() => setRow(1), 480);
    const b = setTimeout(() => setPressed(true), 920);
    const c = setTimeout(() => setPressed(false), 1120);
    const d = setTimeout(() => setRow(0), 1900);
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      [a, b, c, d].forEach(clearTimeout);
    };
  }, [run]);
  return (
    <div className="relative -mt-3 ml-4 w-52">
      <div
        className="relative rounded-[10px] bg-popover py-1 pr-1 pl-1.5 text-popover-foreground shadow-(--moon-elevation-float)"
        style={{
          transformOrigin: "0 0",
          opacity: phase === "from" ? 0 : 1,
          scale: phase === "from" ? "0.97" : "1",
          transition: phase === "grow" ? "opacity var(--moon-tempo-open) var(--moon-ease-quiet), scale var(--moon-tempo-open) var(--moon-ease-quiet)" : "none",
        }}
      >
        <span className="moon-ctx-guide" style={{ opacity: 1, translate: `0 ${4 + row * 32 + 7}px`, height: 18 }} />
        {tileRows.map(([icon, label, keys], i) => (
          <div
            key={label}
            className={cn("flex h-8 items-center gap-2 rounded-md px-2 text-sm [&_svg]:size-4 [&_svg]:text-muted-foreground", i === row && "bg-foreground/[0.045]")}
          >
            {icon}
            {label}
            <span className="ml-auto inline-flex gap-[2px]">
              {keys.map((k) => (
                <Kbd key={k} size="sm" pressed={pressed && i === row}>
                  {k}
                </Kbd>
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-56 rounded-md border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-gray-900">
      {["Open", "Rename", "Duplicate", "Copy link", "Move to Archive", "Move to bin"].map((l, i) => (
        <div
          key={l}
          className={cn("flex justify-between px-4 py-2 text-sm text-gray-700 dark:text-gray-200", i === 2 && "bg-gray-100 dark:bg-gray-800", i === 5 && "text-red-600 dark:text-red-400")}
        >
          {l}
          {i === 2 && <span className="text-xs text-gray-400">Ctrl+D</span>}
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
