"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, Copy, CopyPlus, FileText, MousePointer2, Trash2 } from "lucide-react";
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
import { useArrival, useShown } from "./room";
import type { Demo } from "./types";
import { part } from "@/site/parts/context-menu";

type Proofsheet = { id: number; name: string; meta: string };

const files: Proofsheet[] = [
  { id: 1, name: "Spring catalogue, proof 3", meta: "24 pp, edited 2 h ago" },
  { id: 2, name: "Orrery Press letterhead", meta: "1 p, edited yesterday" },
  { id: 3, name: "Kiln Studio menu card", meta: "2 pp, edited 9 Dec" },
  { id: 4, name: "Quay Architects, site boards", meta: "6 pp, edited 4 Dec" },
];

/** Do one thing to a proof, and it is waiting under the pointer for the next. */
function Proof() {
  const [list, setList] = useState(files);
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const rows = useRef<HTMLUListElement>(null);
  const close = useRef<{ close: () => void; unmount: () => void } | null>(null);
  const next = useRef(5);
  const second = () => rows.current?.querySelectorAll("[data-slot=moon-context-menu-trigger]")[1];
  const theirs = useArrival(() => {
    const row = second();
    const r = row?.getBoundingClientRect();
    if (r) row!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + r.width * 0.42, clientY: r.top + r.height / 2 }));
  }, 700, second);
  useShown(open !== null, theirs, () => close.current?.close(), () => document.querySelectorAll("[data-slot=moon-context-menu-item]")[2]);
  const mine = () => (theirs.current = true);
  return (
    <div className="min-h-[420px]" onPointerDownCapture={mine} onKeyDownCapture={mine}>
      <ul ref={rows} className="mx-auto w-full max-w-[540px] overflow-hidden rounded-[14px] bg-card py-1 shadow-(--moon-elevation-sheet)">
        {list.map((f, i) => (
          <li key={f.id} className={cn("mx-3 border-t py-px", i === 0 && "border-t-transparent")}>
            <ContextMenu
              remember="proofs"
              actionsRef={open === f.id ? close : undefined}
              onOpenChange={(to, details) => {
                if (!to && !theirs.current && details.reason === "focus-out") return details.cancel();
                setOpen(to ? f.id : null);
              }}
            >
              <ContextMenuTrigger className="-mx-2 flex items-center gap-3 rounded-[8px] py-2.5 pr-2 pl-3 transition-[background-color] duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) select-none data-popup-open:bg-foreground/[0.04] data-popup-open:duration-(--moon-tempo-hover)">
                <span aria-hidden className="grid h-10 w-8 shrink-0 place-items-center rounded-[3px] bg-background shadow-[inset_0_0_0_1px_var(--moon-border-strong)]">
                  <span className="h-[2px] w-4 bg-foreground/25 shadow-[0_4px_0_var(--moon-border-strong),0_8px_0_var(--moon-border-strong)]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{f.name}</span>
                  <span className="block truncate text-[13px]/[18px] text-muted-foreground">{f.meta}</span>
                </span>
                <ContextMenuOverflowTrigger aria-label={`Actions for ${f.name}`} />
              </ContextMenuTrigger>
              <ContextMenuContent className="w-60" onPointerDownCapture={mine} onKeyDownCapture={mine}>
                <ContextMenuItem onClick={() => setStatus(`Opened ${f.name}.`)}>
                  <FileText /> Open <ContextMenuShortcut keys={["enter"]} />
                </ContextMenuItem>
                <ContextMenuItem done="Link copied" onClick={() => setStatus(`Link to ${f.name} copied.`)}>
                  <Copy /> Copy link <ContextMenuShortcut keys={["mod", "L"]} />
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => {
                    const id = next.current++;
                    setList((all) => all.flatMap((x) => (x.id === f.id ? [x, { id, name: `${f.name.replace(/, copy$/, "")}, copy`, meta: "Just now" }] : [x])).slice(0, 7));
                    setStatus(`${f.name} duplicated.`);
                  }}
                >
                  <CopyPlus /> Duplicate <ContextMenuShortcut keys={["mod", "D"]} />
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => {
                    setList((all) => (all.length > 1 ? all.filter((x) => x.id !== f.id) : files));
                    setStatus(`${f.name} archived.`);
                  }}
                >
                  <Archive /> Archive <ContextMenuShortcut keys={["E"]} />
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem
                  destructive
                  confirm="Move it to the bin?"
                  onClick={() => {
                    setList((all) => (all.length > 1 ? all.filter((x) => x.id !== f.id) : files));
                    setStatus(`${f.name} moved to the bin.`);
                  }}
                >
                  <Trash2 /> Move to bin <ContextMenuShortcut keys={["mod", "backspace"]} />
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="sr-only">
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

/** Tile: a file on its sheet, and the menu that grows from the very point it was pressed at. */
function Tile({ run }: { run: number }) {
  const [phase, setPhase] = useState<"rest" | "from" | "grow">("rest");
  const [row, setRow] = useState(0);
  const [pressed, setPressed] = useState(false);
  useEffect(() => {
    if (!run) return;
    setRow(0);
    setPressed(false);
    setPhase("from");
    const t = [
      setTimeout(() => setPhase("grow"), 520),
      setTimeout(() => setRow(1), 1150),
      setTimeout(() => setPressed(true), 1600),
      setTimeout(() => setPressed(false), 1800),
      setTimeout(() => setRow(0), 2600),
    ];
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="relative h-[188px] w-[256px] overflow-clip rounded-[14px] bg-card shadow-(--moon-elevation-sheet)">
      {["spring-proof.pdf", "cover-final.tif", "type-sheet.pdf", "paper-order.csv"].map((name, i) => (
        <span key={name} className={cn("absolute inset-x-1.5 flex h-[42px] items-center gap-2.5 rounded-[9px] px-3 text-[13.5px] [&_svg]:size-4 [&_svg]:text-muted-foreground", i === 0 && "bg-foreground/[0.055] font-medium")} style={{ top: 6 + i * 44 }}>
          <FileText aria-hidden /> {name}
        </span>
      ))}
      <div
        className="absolute top-[34px] left-[52px] w-[192px] rounded-[11px] bg-popover py-1 pr-1 pl-1.5 text-popover-foreground shadow-(--moon-elevation-float)"
        style={{
          transformOrigin: "0 0",
          opacity: phase === "from" ? 0 : 1,
          scale: phase === "from" ? "0.94" : "1",
          transition: phase === "grow" ? "opacity var(--moon-tempo-open) var(--moon-ease-quiet), scale var(--moon-tempo-open) var(--moon-ease-quiet)" : "none",
        }}
      >
        <span className="moon-ctx-guide" style={{ opacity: 1, translate: `0 ${4 + row * 36 + 9}px`, height: 18 }} />
        {tileRows.map(([icon, label, keys], i) => (
          <div key={label} className={cn("flex h-9 items-center gap-2.5 rounded-md px-2 text-[13.5px] [&_svg]:size-4 [&_svg]:text-muted-foreground", i === row && "bg-foreground/[0.045]")}>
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
      {/* the pointer that asked for it */}
      <MousePointer2 aria-hidden className="absolute top-[24px] left-[42px] size-[18px] fill-foreground text-card drop-shadow-[0_1px_1px_rgb(0_0_0/0.3)]" strokeWidth={1.4} />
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
