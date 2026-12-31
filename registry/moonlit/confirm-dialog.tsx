"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import "./moonlit.css";
import "./confirm-dialog.css";

const reducedQuery = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(reducedQuery);
      m.addEventListener("change", notify);
      return () => m.removeEventListener("change", notify);
    },
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );
}

/* ------------------------------------------------------------------ */
/* The bin. Drawn on a 20 px grid, 1 px strokes on half pixels, so    */
/* every level line is crisp at 1× and 2×.                             */

/** Paper sheets, bottom first: top edge and inset from the bin's walls. Each is 1 px, the drawing's own weight. */
const SHEETS = [
  { y: 15, x: 7 },
  { y: 13, x: 7 },
  { y: 11, x: 6.5 },
  { y: 9, x: 6.5 },
  { y: 7, x: 6.5 },
] as const;
const SHEET_H = 1;
/** The bin's mouth: sheets appear below this line, so they drop in rather than fade in. */
const MOUTH = 5;
/** Each sheet falls while progress crosses its window, so the fill tracks the hold continuously. */
const FALL_FROM = [0, 0.17, 0.34, 0.51, 0.68] as const;
const FALL_SPAN = 0.22;
const lift = (i: number) => SHEETS[i].y + SHEET_H - MOUTH + 0.5;
const TILT = [-3, 2.5, -2.5, 2, -2];
/** How far sheet `i` still has to fall, 1 → 0: slow to leave the mouth, quickest as it lands. */
const fallLeft = (i: number, p: number) => {
  const t = Math.min(1, Math.max(0, (p - FALL_FROM[i]) / FALL_SPAN));
  return 1 - t * t;
};
/** Each sheet follows its place on a spring: it lags a touch, lands with a hair of overshoot, and reverses with its velocity. */
const SHEET_SPRING = { visualDuration: 0.15, bounce: 0.15 };

function Sheet({ i, progress, reduced }: { i: number; progress: MotionValue<number>; reduced: boolean }) {
  const s = SHEETS[i];
  const y = useSpring(
    useTransform(progress, (p) => -lift(i) * fallLeft(i, p)),
    SHEET_SPRING,
  );
  const rotate = useSpring(
    useTransform(progress, (p) => TILT[i] * fallLeft(i, p)),
    SHEET_SPRING,
  );
  // reduced motion: no travel; each sheet is simply there once its window is half crossed
  const opacity = useTransform(progress, (p) => (p >= FALL_FROM[i] + FALL_SPAN / 2 ? 1 : 0));
  return (
    <motion.rect
      data-slot="moon-filling-bin-sheet"
      x={s.x}
      y={s.y}
      width={20 - 2 * s.x}
      height={SHEET_H}
      rx={0.5}
      style={reduced ? { opacity } : { y, rotate }}
    />
  );
}

export type FillingBinProps = Omit<React.ComponentProps<"svg">, "children"> & {
  /** 0 → 1, as a number or a `motion` MotionValue. Sheets fall in continuously as it rises and lift back out as it falls. */
  progress?: number | MotionValue<number>;
  /** The lid tips open on its hinge. */
  open?: boolean;
};

/**
 * The bin gauge on its own: a bin that fills with paper sheets as `progress`
 * rises. Each sheet's place follows `progress` continuously and each sheet
 * rides a spring to it, so the fill can reverse from anywhere without a
 * jump. Under reduced motion sheets appear and go in place. Drawn in
 * `currentColor`.
 */
export function FillingBin({ progress = 0, open = false, className, style, ...props }: FillingBinProps) {
  const reduced = useReducedMotion();
  const clipId = useId();
  const own = useMotionValue(typeof progress === "number" ? progress : 0);
  useEffect(() => {
    if (typeof progress === "number") own.set(progress);
  }, [progress, own]);
  const value = typeof progress === "number" ? own : progress;

  return (
    <svg
      data-slot="moon-filling-bin"
      data-open={open || undefined}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      focusable="false"
      className={cn("shrink-0 overflow-visible", className)}
      style={{ width: 20, height: 20, ...style }}
      {...props}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M4.55 5h10.9l-.9 11.55-.6.45h-7.9l-.6-.45z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {SHEETS.map((_, i) => (
          <Sheet key={i} i={i} progress={value} reduced={reduced} />
        ))}
      </g>
      <path data-slot="moon-filling-bin-body" d="M4 4.5l.95 11.6a1.5 1.5 0 0 0 1.5 1.4h7.1a1.5 1.5 0 0 0 1.5-1.4L16 4.5" />
      <g data-slot="moon-filling-bin-lid">
        <path d="M2.5 4.5h15" />
        <path d="M7.5 4.5v-1a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */

const TAP_MS = 250;
const ARM_MS = 4000;
const SECOND_PRESS_MS = 280;
/** “Keep holding…” once a press has lasted this long, so a quick tap doesn't flash it. */
const SETTLED_MS = 140;
/** Letting go early: the fill springs back to empty from wherever it is, carrying its velocity. */
const DRAIN_SPRING = { type: "spring", visualDuration: 0.28, bounce: 0 } as const;
/** From the bin being full to the lid meeting the rim; the action runs then, while the lid settles. */
const LID_SHUT_MS = 150;
/** How long “Deleted” is shown before the slip closes: its label takes --moon-tempo-swap (400 ms) to settle, then a breath. */
const DONE_BEAT_MS = 520;

export type HoldLabels = {
  /** “Hold to delete” */
  hold: string;
  /** “Keep holding…” */
  holding: string;
  /** After a quick press: “Press again” */
  again: string;
  /** While `onConfirm` runs: “Deleting…” */
  working: string;
  /** Once it has: “Deleted” */
  done: string;
};

/** What people are asked to confirm, where the past doesn't follow the rule. */
const PAST: Record<string, string> = { reset: "reset", send: "sent", leave: "left", withdraw: "withdrawn", give: "given", take: "taken", pay: "paid", sell: "sold", shut: "shut", cut: "cut", undo: "undone", overwrite: "overwritten" };
/** “Stop” and “Reset” double their last letter, and so do “Cancel” and “Unplug” in British spelling. “Clear” and “Open” don't. */
const DOUBLED = /^([^aeiou]*[aeiou][^aeiouwxy]|reset|unplug|unpin|submit|transfer|.*[^aeiou][ae]l)$/;

/** Labels from the action's verb: “Delete project” → Hold to delete, Deleting…, Deleted. */
function labelsFor(action: string, custom?: Partial<HoldLabels>): HoldLabels {
  const verb = (action.trim().split(/\s+/)[0] || "Confirm").toLowerCase();
  const stem = DOUBLED.test(verb) ? verb + verb.slice(-1) : /[^e]e$/.test(verb) ? verb.slice(0, -1) : verb;
  const past = PAST[verb] ?? (/[^aeiou]y$/.test(verb) ? `${verb.slice(0, -1)}ied` : /ee$/.test(verb) ? `${verb}d` : `${stem}ed`);
  const first = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return {
    hold: `Hold to ${verb}`,
    holding: "Keep holding…",
    again: "Press again",
    working: `${first(stem)}ing…`,
    done: first(past),
    ...custom,
  };
}

type Phase = "idle" | "filling" | "draining" | "shut";

type HoldButtonProps = {
  /** Accessible name: “Delete project”. */
  label: string;
  labels: HoldLabels;
  duration: number;
  status: "idle" | "busy" | "done";
  onComplete: () => void;
  onAnnounce: (message: string) => void;
};

/**
 * The destructive action as a bin that fills while it is held (pointer, Enter
 * or Space). Feedback starts on pointerdown. The fill is the time held; full,
 * the lid snaps shut and the action runs. Letting go early springs the fill
 * back to empty from wherever it is. A quick press arms it instead, and a
 * second press confirms, which is also the path for assistive tech that sends
 * a single click.
 */
function HoldButton({ label, labels, duration, status, onComplete, onAnnounce }: HoldButtonProps) {
  const reduced = useReducedMotion();
  const hintId = useId();
  const progress = useMotionValue(0);
  const playing = useRef<AnimationPlaybackControls | null>(null);
  const pressedAt = useRef(0);
  const pressing = useRef(false);
  const fromPointer = useRef(false);
  const armTimer = useRef<number | undefined>(undefined);
  const settleTimer = useRef<number | undefined>(undefined);
  const doneTimer = useRef<number | undefined>(undefined);
  const completeRef = useRef(onComplete);
  useEffect(() => {
    completeRef.current = onComplete;
  });
  const [phase, setPhase] = useState<Phase>("idle");
  const [held, setHeld] = useState(false);
  const [settled, setSettled] = useState(false); // held long enough to say “Keep holding…”
  const [armed, setArmed] = useState(false);
  const [decided, setDecided] = useState(false); // the second press

  useEffect(
    () => () => {
      playing.current?.stop();
      window.clearTimeout(armTimer.current);
      window.clearTimeout(settleTimer.current);
      window.clearTimeout(doneTimer.current);
    },
    [],
  );

  /** Fill to the top in what is left of `ms`, linearly: the fill is the time held. */
  function fill(ms: number) {
    playing.current?.stop();
    setPhase("filling");
    playing.current = animate(progress, 1, {
      duration: ((1 - progress.get()) * ms) / 1000,
      ease: "linear",
      onComplete: () => {
        window.clearTimeout(armTimer.current);
        setPhase("shut");
        setHeld(false);
        doneTimer.current = window.setTimeout(() => completeRef.current(), reduced ? 0 : LID_SHUT_MS);
      },
    });
  }

  function drain() {
    playing.current?.stop();
    setPhase("draining");
    playing.current = animate(progress, 0, {
      ...DRAIN_SPRING,
      onComplete: () => setPhase((ph) => (ph === "draining" ? "idle" : ph)),
    });
  }

  const locked = phase === "shut" || status !== "idle";

  function tap() {
    if (locked) return;
    if (armed) {
      // second press: fill it quickly and confirm
      setDecided(true);
      fill(SECOND_PRESS_MS);
      return;
    }
    setArmed(true);
    onAnnounce(`Press again to ${label.toLowerCase()}.`);
    window.clearTimeout(armTimer.current);
    armTimer.current = window.setTimeout(() => setArmed(false), ARM_MS);
  }

  function press() {
    if (locked || pressing.current) return;
    pressing.current = true;
    pressedAt.current = performance.now();
    setHeld(true);
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => pressing.current && setSettled(true), SETTLED_MS);
    fill(duration);
  }

  function release(cancelled = false) {
    if (!pressing.current) return;
    pressing.current = false;
    window.clearTimeout(settleTimer.current);
    setHeld(false);
    setSettled(false);
    if (locked || progress.get() >= 1) return;
    const quick = performance.now() - pressedAt.current < TAP_MS;
    if (quick && !cancelled && armed) return tap(); // keep filling, fast
    drain();
    if (quick && !cancelled) tap();
  }

  const caption =
    status === "done"
      ? "done"
      : status === "busy" || phase === "shut" || decided
        ? "working"
        : phase === "filling" && settled
          ? "holding"
          : armed
            ? "again"
            : "hold";

  return (
    <Button
      variant="destructive"
      loading={status === "busy"}
      data-slot="moon-hold-button"
      data-held={held || undefined}
      data-armed={(armed && !decided) || undefined}
      data-phase={phase}
      aria-label={label}
      aria-describedby={hintId}
      aria-disabled={locked || undefined}
      className="moon-hold-button"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        fromPointer.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        press();
      }}
      onPointerUp={() => release()}
      onPointerCancel={() => release(true)}
      onLostPointerCapture={() => release(true)}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault(); // no native click: the hold decides
        if (!event.repeat) press();
      }}
      onKeyUp={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        release();
      }}
      onBlur={() => release(true)}
      onClick={() => {
        // pointer presses are handled above; a click with no press is assistive tech
        if (fromPointer.current) {
          fromPointer.current = false;
          return;
        }
        tap();
      }}
    >
      <FillingBin progress={progress} open={phase === "filling"} />
      <span aria-hidden className="grid justify-items-start">
        {(Object.keys(labels) as (keyof HoldLabels)[]).map((key) => (
          <span key={key} data-slot="moon-hold-label" data-on={key === caption || undefined} className="col-start-1 row-start-1 whitespace-nowrap">
            {labels[key]}
          </span>
        ))}
      </span>
      <span id={hintId} className="sr-only">
        Press and hold to confirm, or press twice.
      </span>
    </Button>
  );
}

/* ------------------------------------------------------------------ */

export type ConfirmDialogProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The element that opens the dialog, e.g. <Button variant="destructive">Delete project</Button>. */
  trigger?: React.ReactElement;
  /** What is about to happen, as a verb and an object: “Delete project”. */
  action: string;
  /** The exact item, named in bold: “Northfield rebrand”. */
  item: React.ReactNode;
  /** The exact consequence: what goes, for whom, and whether it can be undone. */
  consequence: React.ReactNode;
  /** Accessible name of the confirming control. Defaults to `action`. */
  confirmLabel?: string;
  cancelLabel?: string;
  /** `hold` fills a bin while held; `click` is an ordinary destructive button. */
  mode?: "hold" | "click";
  /** Hold time in ms. */
  holdDuration?: number;
  /** The hold button's visible text. Derived from the verb in `action` by default: Hold to delete, Keep holding…, Deleting…, Deleted. */
  holdLabels?: Partial<HoldLabels>;
  /** Runs when confirmed. If it returns a promise the slip waits for it; if that rejects, the slip stays open and says so. */
  onConfirm: () => void | Promise<unknown>;
  /** What it says when `onConfirm` fails. */
  failed?: string;
  /** Where focus goes on close, when the ref is set. Otherwise the trigger; useful when the trigger goes away with the item. */
  finalFocus?: React.RefObject<HTMLElement | null>;
  /** Extra detail between the consequence and the actions. */
  children?: React.ReactNode;
  className?: string;
};

/**
 * Hold to confirm: a decision slip for destructive actions. It names the item
 * in bold and states the consequence; Cancel takes focus first, and focus
 * returns to the trigger on close. In `hold` mode the destructive button
 * carries a small bin: holding it (pointer, Enter or Space) lets paper sheets
 * settle in until it is full, then the lid snaps shut and the action runs.
 * Letting go early lifts them back out. A quick press arms it and a second
 * press confirms. In `click` mode it is a normal destructive button. Under
 * reduced motion the bin fills plainly. Built on Base UI AlertDialog.
 */
export function ConfirmDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger,
  action,
  item,
  consequence,
  confirmLabel,
  cancelLabel = "Cancel",
  mode = "hold",
  holdDuration = 900,
  holdLabels,
  onConfirm,
  failed = "That didn’t work. Nothing was changed.",
  finalFocus,
  children,
  className,
}: ConfirmDialogProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = openProp ?? innerOpen;
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0); // remounts the hold button after a failure or a close
  const [message, setMessage] = useState("");
  const [wrong, setWrong] = useState(false);
  const running = useRef(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const label = confirmLabel ?? action;
  const labels = labelsFor(action, holdLabels);

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const confirm = useCallback(
    async (beat: boolean) => {
      // a second Enter while the first is being answered is not a second yes
      if (running.current) return;
      running.current = true;
      setBusy(true);
      setWrong(false);
      setMessage("");
      try {
        await onConfirm();
        if (beat) {
          // a short beat on “Deleted” with the lid shut, then the slip goes
          setDone(true);
          setMessage(`${labels.done}.`);
          await new Promise((resolve) => setTimeout(resolve, DONE_BEAT_MS));
        }
        setOpen(false);
      } catch {
        setWrong(true);
        setMessage(failed);
        setRound((r) => r + 1);
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    [onConfirm, setOpen, labels.done, failed],
  );

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (busy && !next) return;
        setOpen(next);
      }}
      onOpenChangeComplete={(isOpen) => {
        if (isOpen) return;
        setRound((r) => r + 1);
        setDone(false);
        setWrong(false);
        setMessage("");
      }}
    >
      {trigger && <AlertDialog.Trigger render={trigger} />}
      <AlertDialog.Portal>
        <AlertDialog.Backdrop data-slot="moon-confirm-backdrop" className="moon-confirm-backdrop moon-halftone fixed inset-0 z-50 bg-(--moon-scrim)" />
        <AlertDialog.Popup
          data-slot="moon-confirm-dialog"
          initialFocus={cancel}
          finalFocus={finalFocus ? () => finalFocus.current ?? true : undefined}
          className={cn(
            // centred by layout rather than a −50% translate, so it rests on whole pixels
            "moon-confirm-slip fixed inset-0 z-50 m-auto h-fit w-[calc(100vw-2rem)] max-w-[400px]",
            "rounded-[14px] border bg-popover text-popover-foreground shadow-(--moon-elevation-sheet) outline-none",
            className,
          )}
        >
          <div className="px-5 pt-5 pb-5">
            <AlertDialog.Title className="flex flex-col gap-1">
              <span className="text-[13px]/[18px] text-muted-foreground">{action}</span>
              <span className="text-[20px] leading-6 font-semibold tracking-[-0.015em] text-foreground">{item}</span>
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm text-pretty text-muted-foreground">{consequence}</AlertDialog.Description>
            {children}
            {wrong && (
              <p aria-hidden data-slot="moon-confirm-failed" className="moon-confirm-failed mt-3 text-sm font-medium text-pretty text-(--moon-destructive-text)">
                {failed}
              </p>
            )}
          </div>
          <div className="flex items-center justify-end gap-3 border-t px-5 pt-4 pb-4">
            <AlertDialog.Close ref={cancel} render={<Button variant="secondary" />}>
              {cancelLabel}
            </AlertDialog.Close>
            {mode === "hold" ? (
              <HoldButton
                key={round}
                label={label}
                labels={labels}
                duration={holdDuration}
                status={done ? "done" : busy ? "busy" : "idle"}
                onComplete={() => void confirm(true)}
                onAnnounce={setMessage}
              />
            ) : (
              <Button variant="destructive" loading={busy} onClick={() => void confirm(false)}>
                {label}
              </Button>
            )}
          </div>
          <span role="status" className="sr-only">
            {message}
          </span>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
