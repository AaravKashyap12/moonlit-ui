"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Bold, Calendar, FileText, Inbox, Italic, Link2, Quote, Redo2, Search, Settings, Underline, Undo2 } from "lucide-react";
import { TooltipKeys, TooltipProvider, TooltipToolbar, TooltipToolbarButton, TooltipToolbarSeparator } from "@/registry/moonlit/tooltip";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/tooltip";

function Editor() {
  const [marks, setMarks] = useState({ bold: true, italic: false, underline: false });
  const toggle = (k: keyof typeof marks) => () => setMarks((m) => ({ ...m, [k]: !m[k] }));
  return (
    <TooltipProvider>
      <div className="mx-auto w-full max-w-[460px] rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
        <div className="flex justify-center border-b px-4 py-3">
          <TooltipToolbar aria-label="Formatting" className="shadow-none">
            <TooltipToolbarButton label="Undo" keys={["⌘", "Z"]}>
              <Undo2 aria-hidden />
            </TooltipToolbarButton>
            <TooltipToolbarButton label="Redo" keys={["⇧", "⌘", "Z"]}>
              <Redo2 aria-hidden />
            </TooltipToolbarButton>
            <TooltipToolbarSeparator />
            <TooltipToolbarButton label="Bold" keys={["⌘", "B"]} pressed={marks.bold} onClick={toggle("bold")}>
              <Bold aria-hidden />
            </TooltipToolbarButton>
            <TooltipToolbarButton label="Italic" keys={["⌘", "I"]} pressed={marks.italic} onClick={toggle("italic")}>
              <Italic aria-hidden />
            </TooltipToolbarButton>
            <TooltipToolbarButton label="Underline" keys={["⌘", "U"]} pressed={marks.underline} onClick={toggle("underline")}>
              <Underline aria-hidden />
            </TooltipToolbarButton>
            <TooltipToolbarSeparator />
            <TooltipToolbarButton label="Add link" keys={["⌘", "K"]}>
              <Link2 aria-hidden />
            </TooltipToolbarButton>
            <TooltipToolbarButton label="Pull quote" keys={["⇧", "⌘", "."]}>
              <Quote aria-hidden />
            </TooltipToolbarButton>
          </TooltipToolbar>
        </div>
        <div className="px-6 pt-5 pb-6">
          <p className="text-sm font-medium text-foreground">Colophon</p>
          <p
            className={cn(
              "mt-2 text-[15px] leading-6 text-foreground text-pretty",
              marks.bold && "font-semibold",
              marks.italic && "italic",
              marks.underline && "underline decoration-1 underline-offset-[3px]",
            )}
          >
            Set in Inter and printed on Munken Pure 120 gsm.
          </p>
          <p className="mt-2 text-[15px] leading-6 text-muted-foreground text-pretty">
            Two colours, litho, at the Old Bakery press in an edition of 1,200.
          </p>
        </div>
      </div>
    </TooltipProvider>
  );
}

const railItems = [
  ["Inbox", ["G", "I"], Inbox],
  ["Calendar", ["G", "C"], Calendar],
  ["Files", ["G", "F"], FileText],
  ["Search", ["/"], Search],
] as const;

/** What each section holds: title, second line, when, and whose face. */
const rows: [title: string, sub: string, when: string, face?: string][][] = [
  [
    ["Mei Tanaka", "Cover proof 3 is up, a touch heavy on the spine", "09:12", "mei"],
    ["Kofi Mensah", "Paper is in. 40 sheets over", "08:47", "kofi"],
    ["Sara Lind", "Can we move the binder to Thursday?", "Mon", "sara"],
    ["Ravi Nair", "Invoice for the lantern shoot", "Mon", "ravi"],
  ],
  [
    ["Press check, winter catalogue", "Northfield Studio, 45 minutes", "10:00"],
    ["Lunch with Ines", "The place by the canal", "13:00"],
    ["Binder collects", "Two pallets, back gate", "16:30"],
  ],
  [
    ["Winter catalogue.pdf", "48 pages, proof 3", "2.4 MB"],
    ["Cover drawing.tif", "Plate 14, restored", "92 MB"],
    ["Paper quotes.csv", "Three mills", "12 KB"],
  ],
  [
    ["lantern", "Searched this morning", "6 results"],
    ["munken pure 120", "Searched yesterday", "3 results"],
  ],
];

function Rail() {
  const [at, setAt] = useState(0);
  return (
    <TooltipProvider>
      <div className="mx-auto flex h-[300px] w-full max-w-[460px] overflow-clip rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
        <div className="flex flex-col items-center border-r px-2 py-3">
          <TooltipToolbar aria-label="Sections" orientation="vertical" className="bg-transparent p-0 shadow-none">
            {railItems.map(([label, keys, Icon], i) => (
              <TooltipToolbarButton key={label} label={label} keys={[...keys]} pressed={at === i} onClick={() => setAt(i)}>
                <Icon aria-hidden />
              </TooltipToolbarButton>
            ))}
            <TooltipToolbarSeparator />
            <TooltipToolbarButton label="Settings" keys={["⌘", ","]}>
              <Settings aria-hidden />
            </TooltipToolbarButton>
          </TooltipToolbar>
        </div>
        <div className="min-w-0 flex-1 px-6 py-5">
          <p className="text-sm font-medium text-foreground">{railItems[at][0]}</p>
          <ul className="mt-3 flex flex-col">
            {rows[at].map(([title, sub, when, face]) => (
              <li key={title} className="flex items-center gap-3 py-2">
                {face && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/art/face-${face}.avif`} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-sm text-foreground">{title}</span>
                    <span className="shrink-0 text-[13px]/[18px] text-muted-foreground tabular-nums">{when}</span>
                  </span>
                  <span className="block truncate text-[13px]/[18px] text-muted-foreground">{sub}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </TooltipProvider>
  );
}

function Proof({ state }: { state: string }) {
  return state === "rail" ? <Rail /> : <Editor />;
}

const tileItems = [
  ["Bold", ["⌘", "B"], Bold],
  ["Italic", ["⌘", "I"], Italic],
  ["Underline", ["⌘", "U"], Underline],
  ["Add link", ["⌘", "K"], Link2],
] as const;

/** Tile: one slip glides to the next button and its label crossfades. */
function Tile({ run }: { run: number }) {
  const reduced = useReducedMotion() ?? false;
  const [at, setAt] = useState(0);
  const [dir, setDir] = useState(1);
  const buttons = useRef<(HTMLSpanElement | null)[]>([]);
  const x = useMotionValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (!run) return;
    setDir(1);
    setAt((a) => (a + 1) % tileItems.length);
  }, [run]);
  useLayoutEffect(() => {
    const b = buttons.current[at];
    if (!b) return;
    const center = b.offsetLeft + b.offsetWidth / 2;
    if (first.current || reduced) {
      first.current = false;
      x.jump(center);
      return;
    }
    const c = animate(x, center, { type: "spring", visualDuration: 0.34, bounce: 0 });
    return () => c.stop();
  }, [at, reduced, x]);
  const [label, keys] = tileItems[at];
  return (
    <div className="relative pt-11">
      <motion.div style={{ x }} className="absolute top-0 left-0">
        <div className="moon-tooltip-popup -translate-x-1/2">
          <span aria-hidden className="moon-tooltip-surface" />
          <span className="moon-tooltip-content">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={label}
                className="moon-tooltip-swap"
                initial={reduced ? false : { opacity: 0, x: dir * 6, filter: "blur(2px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: { type: "spring", visualDuration: 0.34, bounce: 0 } }}
                exit={{ opacity: 0, scale: 0.985, filter: "blur(2px)", transition: { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] } }}
              >
                <span className="moon-tooltip-line">
                  {label}
                  <TooltipKeys keys={[...keys]} />
                </span>
              </motion.span>
            </AnimatePresence>
          </span>
        </div>
      </motion.div>
      <div className="moon-tooltip-toolbar">
        {tileItems.map(([l, , Icon], i) => (
          <span key={l} ref={(n) => void (buttons.current[i] = n)} className="moon-tooltip-toolbar-button" data-pressed={i === at ? "" : undefined}>
            <Icon aria-hidden />
          </span>
        ))}
      </div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const items = state === "rail" ? railItems.map(([l, , I]) => [l, I] as const) : tileItems.map(([l, , I]) => [l, I] as const);
  return (
    <div className={cn("mx-auto flex w-fit gap-1 rounded-md border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-950", state === "rail" && "flex-col")}>
      {items.map(([l, Icon]) => (
        <button key={l} aria-label={l} className="group relative rounded p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800">
          <Icon className="size-4" />
          <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded bg-gray-900 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100">
            {l}
          </span>
        </button>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile, Default };
