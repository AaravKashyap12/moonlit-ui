"use client";

import { X } from "lucide-react";
import {
  animate,
  AnimatePresence,
  motion,
  useIsPresent,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  type Transition,
} from "motion/react";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import { useKeepFocus } from "./keep-focus";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./upload-queue.css";

/*
 * Upload queue, kept like an intake docket.
 *
 * Every file is one line, and the rule under it is its progress: an ink
 * hairline fills along the rule on a critically damped spring, so it never
 * runs ahead of the bytes. When the server confirms the file, the ink lands,
 * sets back into the rule and a tick is drawn where the action was. A failed
 * file keeps its ink where it stopped, turns brick, says why in plain words
 * and offers Retry in place; retrying rewinds the ink and starts again.
 *
 * Status text crossfades (out 220 ms, in 400 ms). A removed row fades and folds
 * away, so whatever holds the list closes up with it. Outcomes are announced politely, then
 * a summary when the queue settles. Focus never falls to the page: it moves
 * to the control that replaced the one you pressed.
 *
 * Reduced motion: the ink jumps, the tick appears without drawing, swaps fade.
 */

export type UploadStatus = "queued" | "uploading" | "done" | "error";

export type UploadItem = {
  id: string;
  name: string;
  /** Bytes. */
  size: number;
  /** 0 to 1. */
  progress: number;
  status: UploadStatus;
  /** Why it failed, in a sentence: “Connection lost. Nothing was saved.” */
  error?: string;
};

export type UploadQueueProps = Omit<React.ComponentProps<"ul">, "children"> & {
  items: UploadItem[];
  /** Retry a failed file. Show it as uploading again from 0. */
  onRetry?: (id: string) => void;
  /** Cancel a queued or uploading file. Remove it from `items`. */
  onCancel?: (id: string) => void;
};

const easeQuiet = [0.2, 0.8, 0.12, 1] as const; // --moon-ease-quiet
/** Filling: critically damped (k170 c26), ~700 ms to settle. Never runs past the real value. */
const FILL: Transition = { type: "spring", stiffness: 170, damping: 26, restDelta: 0.0005 };
/** The last stretch once the server confirms: still critically damped, but it lands in ~500 ms. */
const FINISH: Transition = { type: "spring", stiffness: 230, damping: 30.5, restDelta: 0.0005 };
/** Rewinding for a retry is a little quicker than going forward. */
const REWIND: Transition = { type: "spring", stiffness: 260, damping: 32.5, restDelta: 0.0005 };
/** Neighbours closing a gap. */
const CLOSE_UP: Transition = { type: "spring", visualDuration: 0.44, bounce: 0 };
/** Icon swaps: scale .8 → 1, opacity, blur 3 → 0, no bounce. */
const ICON: Transition = { type: "spring", visualDuration: 0.36, bounce: 0 };

/** 2.4 MB, 820 KB: decimal units, as Finder and Explorer show them. */
export function formatBytes(n: number) {
  if (n < 1000) return `${n} B`;
  const units = ["KB", "MB", "GB"];
  let v = n / 1000;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, "")} ${units[i]}`;
}

/** Same unit for both sides: “3.1 of 8.4 MB”. */
function ofSize(done: number, total: number) {
  const whole = formatBytes(total);
  const unit = whole.split(" ")[1] ?? "B";
  const div = { B: 1, KB: 1e3, MB: 1e6, GB: 1e9 }[unit] ?? 1;
  const v = done / div;
  // one decimal throughout the transfer, so the figure never changes width mid-upload
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} of ${whole}`;
}

type Ctx = { reduce: boolean };
const QueueContext = createContext<Ctx>({ reduce: false });

/**
 * A list of files in flight. Each row's rule is its progress; finished rows
 * settle with a drawn tick, failed rows say why and offer Retry in place.
 */
export function UploadQueue({ items, onRetry, onCancel, className, ...props }: UploadQueueProps) {
  const reduce = !!useReducedMotion();
  const listRef = useRef<HTMLUListElement>(null);
  // a file that is there has no Cancel any more, whoever was on it
  const keep = useKeepFocus<HTMLUListElement>(undefined, listRef);

  // ---- announcements: each outcome, then a summary once nothing is moving ----
  const [announce, setAnnounce] = useState("");
  const seen = useRef<Map<string, UploadStatus> | null>(null);
  useEffect(() => {
    const prev = seen.current;
    seen.current = new Map(items.map((i) => [i.id, i.status]));
    if (!prev) return;
    const lines: string[] = [];
    for (const it of items) {
      const was = prev.get(it.id);
      if (was === it.status) continue;
      if (it.status === "done") lines.push(`${it.name} uploaded.`);
      if (it.status === "error") lines.push(`${it.name} failed. ${it.error ?? ""}`.trim());
    }
    const busy = items.some((i) => i.status === "queued" || i.status === "uploading");
    const wasBusy = [...prev.values()].some((s) => s === "queued" || s === "uploading");
    if (wasBusy && !busy && items.length > 1) {
      const done = items.filter((i) => i.status === "done").length;
      const failed = items.filter((i) => i.status === "error").length;
      lines.push(`Uploads finished: ${done} uploaded${failed ? `, ${failed} failed` : ""}.`);
    }
    if (lines.length) setAnnounce(lines.join(" "));
  }, [items]);

  // ---- focus: never let it fall to the page ----
  const pending = useRef<string | null>(null);
  const focusAfter = (id: string) => {
    // the next row that still has a control, else the previous one, else the list
    const at = items.findIndex((i) => i.id === id);
    const order = [...items.slice(at + 1), ...items.slice(0, at).reverse()];
    const target = order.find((i) => i.status !== "done");
    pending.current = target?.id ?? "";
  };
  useLayoutEffect(() => {
    if (pending.current == null) return;
    const id = pending.current;
    pending.current = null;
    const list = listRef.current;
    const btn = id ? list?.querySelector<HTMLElement>(`[data-upload-id="${CSS.escape(id)}"] [data-slot="moon-upload-action"]`) : null;
    (btn ?? list)?.focus();
  });

  return (
    <QueueContext.Provider value={{ reduce }}>
      <ul ref={keep} data-slot="moon-upload-queue" tabIndex={-1} className={cn("upload-queue grid outline-none", className)} {...props}>
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <Row
              key={item.id}
              item={item}
              onRetry={onRetry}
              onCancel={
                onCancel &&
                ((id) => {
                  focusAfter(id);
                  onCancel(id);
                })
              }
            />
          ))}
        </AnimatePresence>
      </ul>
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
    </QueueContext.Provider>
  );
}

function Row({ item, onRetry, onCancel }: { item: UploadItem; onRetry?: (id: string) => void; onCancel?: (id: string) => void }) {
  const { reduce } = useContext(QueueContext);
  const present = useIsPresent();
  const fill = useMotionValue(item.status === "done" ? 1 : item.progress);
  const first = useRef(true);
  /** The status at the last commit; updated by the effect further down, after the fill effect reads it. */
  const was = useRef(item.status);
  const target = item.status === "done" ? 1 : item.status === "queued" ? 0 : Math.max(0, Math.min(1, item.progress));
  useEffect(() => {
    if (first.current) {
      first.current = false;
      fill.jump(target);
      return;
    }
    // a finished row's ink has already set into the rule: a fresh upload starts from empty, it does not rewind
    if (reduce || (was.current === "done" && item.status !== "done")) {
      fill.jump(target);
      return;
    }
    const controls = animate(fill, target, item.status === "done" ? FINISH : target >= fill.get() ? FILL : REWIND);
    return () => controls.stop();
  }, [target, reduce, fill, item.status]);

  // The tick draws only when completion arrives while we watch, and only once the ink has landed.
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (was.current !== item.status && item.status === "done") setFresh(true);
    if (item.status !== "done") setFresh(false);
    was.current = item.status;
  }, [item.status]);
  const [landed, setLanded] = useState(item.status === "done");
  useMotionValueEvent(fill, "change", (v) => {
    if (item.status === "done" && v > 0.995 && !landed) setLanded(true);
  });
  useEffect(() => {
    if (item.status !== "done") setLanded(false);
    else if (fill.get() > 0.995) setLanded(true);
  }, [item.status, fill]);

  const nameId = `upload-${item.id}-name`;
  const pct = Math.round(target * 100);

  return (
    <motion.li
      data-slot="moon-upload-item"
      data-upload-id={item.id}
      data-status={item.status}
      data-landed={landed || undefined}
      inert={!present}
      className="moon-upload-item relative"
      style={{ overflow: present ? undefined : "clip" }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      transition={{ height: CLOSE_UP, opacity: { duration: 0.34, ease: easeQuiet } }}
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0, transition: { height: CLOSE_UP, opacity: { duration: 0.2, ease: easeQuiet } } }}
    >
      <div className="flex min-h-[56px] items-center gap-3 py-2.5">
        <div className="min-w-0 flex-1">
          <p id={nameId} className="truncate text-sm text-foreground">
            {item.name}
          </p>
          <Status item={item} />
        </div>
        <div data-slot="moon-upload-action-slot" className="relative flex h-8 w-[68px] shrink-0 items-center justify-end">
          <AnimatePresence initial={false} mode="popLayout">
            {item.status === "error" ? (
              <Swap key="retry">
                <Button
                  data-slot="moon-upload-action"
                  variant="secondary"
                  size="sm"
                  aria-describedby={nameId}
                  onClick={() => onRetry?.(item.id)}
                >
                  Retry
                </Button>
              </Swap>
            ) : item.status === "done" ? (
              <Swap key="done" kind="draw">
                <Tick fresh={fresh} landed={landed} />
              </Swap>
            ) : (
              <Swap key="cancel" kind="icon">
                <Button
                  data-slot="moon-upload-action"
                  variant="ghost"
                  size="icon-sm"
                  className="-mr-2"
                  aria-label={`Cancel ${item.name}`}
                  onClick={() => onCancel?.(item.id)}
                >
                  <X strokeWidth={1.5} className="text-muted-foreground" />
                </Button>
              </Swap>
            )}
          </AnimatePresence>
        </div>
      </div>
      {/* the rule is the track; the ink is the progress */}
      <div
        role="progressbar"
        aria-labelledby={nameId}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={item.status === "queued" ? undefined : pct}
        aria-valuetext={
          item.status === "done" ? "Uploaded" : item.status === "error" ? `Failed at ${pct}%` : item.status === "queued" ? "Waiting" : `${pct}%`
        }
        className="absolute inset-x-0 bottom-0 h-[2px]"
      >
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-(--moon-border-strong)" />
        <motion.span aria-hidden data-slot="moon-upload-ink" className="moon-upload-ink absolute inset-0 origin-left" style={{ scaleX: fill }} />
      </div>
    </motion.li>
  );
}

function Status({ item }: { item: UploadItem }) {
  const { reduce } = useContext(QueueContext);
  const text =
    item.status === "queued"
      ? `Waiting, ${formatBytes(item.size)}`
      : item.status === "uploading"
        ? ofSize(item.size * item.progress, item.size)
        : item.status === "done"
          ? `Uploaded, ${formatBytes(item.size)}`
          : (item.error ?? "Upload failed.");
  return (
    <span className="relative block">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={item.status}
          className={cn("block truncate text-[13px]/[18px] tabular-nums", item.status === "error" ? "text-(--moon-destructive-text)" : "text-muted-foreground")}
          initial={reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
          animate={{ opacity: 1, filter: "blur(0px)", scale: 1, transition: { duration: reduce ? 0.12 : 0.4, ease: easeQuiet } }}
          exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, scale: 0.985, filter: "blur(2px)", transition: { duration: 0.22, ease: easeQuiet } }}
          style={{ transformOrigin: "left center" }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Crossfades the action slot. A control that replaces a focused one takes the focus. */
function Swap({ children, kind = "button" }: { children: React.ReactNode; kind?: "button" | "icon" | "draw" }) {
  const { reduce } = useContext(QueueContext);
  const present = useIsPresent();
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const slot = el?.parentElement;
    if (!el || !slot || !slot.contains(document.activeElement) || el.contains(document.activeElement)) return;
    const next = el.querySelector<HTMLElement>("[data-slot='moon-upload-action']");
    if (next) next.focus();
    else {
      // nothing to focus here (the file finished): hand focus on down the queue
      const row = el.closest<HTMLElement>("[data-upload-id]");
      const list = row?.closest<HTMLElement>("[data-slot='moon-upload-queue']");
      const rows = list ? [...list.querySelectorAll<HTMLElement>("[data-upload-id]")] : [];
      const at = rows.indexOf(row!);
      const order = [...rows.slice(at + 1), ...rows.slice(0, at).reverse()];
      const btn = order.map((r) => r.querySelector<HTMLElement>("[data-slot='moon-upload-action']")).find(Boolean);
      (btn ?? list)?.focus();
    }
  }, []);
  // icons swap at scale .8 with a 3 px blur; a button at .96 with 2 px; the tick draws itself, so it only fades
  const hidden =
    kind === "icon"
      ? { opacity: 0, scale: 0.8, filter: "blur(3px)" }
      : kind === "button"
        ? { opacity: 0, scale: 0.96, filter: "blur(2px)" }
        : { opacity: 0, scale: 1, filter: "blur(0px)" };
  return (
    <motion.span
      ref={ref}
      inert={!present}
      className="flex items-center"
      initial={reduce ? { opacity: 0 } : hidden}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: reduce ? { duration: 0.12 } : ICON }}
      exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { ...hidden, transition: { duration: 0.22, ease: easeQuiet } }}
    >
      {children}
    </motion.span>
  );
}

/** Drawn once when the server confirms the file; static when the row mounts finished. */
function Tick({ fresh, landed }: { fresh: boolean; landed: boolean }) {
  return (
    // under the cross of the one above and the one below
    <span data-slot="moon-upload-tick" className="-mr-2 flex size-8 items-center justify-center text-foreground">
      <svg viewBox="0 0 16 16" aria-hidden data-fresh={fresh || undefined} data-landed={landed || undefined} className="moon-upload-tick size-4 overflow-visible">
        <path d="M3.5 8.4 6.6 11.5 12.5 4.75" pathLength={1} />
      </svg>
    </span>
  );
}
