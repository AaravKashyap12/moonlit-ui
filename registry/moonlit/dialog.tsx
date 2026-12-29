"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./moonlit.css";

/*
 * Dialog: a sheet that knows where it came from, and where its work went.
 *
 * It feeds out of the button that was pressed, the way paper leaves a slot, and
 * goes back in when it is cancelled. When it has made something, it becomes the
 * thing it made instead: a new row, a new card. So the eye is led to the result.
 *
 * The sheet is an empty plate behind the words. Only the plate changes shape;
 * the words travel with it, already printed, and never stretch.
 *
 * With steps, the buttons stay under the pointer and the sheet grows upwards.
 */

type Held = { opener: Element | null; tug: (() => void) | null };
const HeldContext = createContext<React.RefObject<Held> | null>(null);

export type DialogProps = React.ComponentProps<typeof BaseDialog.Root> & {
  /** Something has been typed. A press outside then tugs the sheet and leaves it open, so a slip loses nothing. */
  dirty?: boolean;
};

export function Dialog({ dirty, onOpenChange, ...props }: DialogProps) {
  const held = useRef<Held>({ opener: null, tug: null });
  return (
    <HeldContext value={held}>
      <BaseDialog.Root
        onOpenChange={(open, details) => {
          if (open) held.current.opener = details.trigger ?? null;
          else if (dirty && details.reason === "outside-press") {
            details.cancel();
            held.current.tug?.();
            return;
          }
          onOpenChange?.(open, details);
        }}
        {...props}
      />
    </HeldContext>
  );
}

export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;

/* ---- the plate's journey ---- */

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ms = (css: CSSStyleDeclaration, name: string, or: number) => {
  const v = css.getPropertyValue(name).trim();
  const n = parseFloat(v);
  return Number.isFinite(n) ? n * (/[\d.]s$/.test(v) ? 1000 : 1) : or;
};

/** A plate's shape: how far each of its edges is in from the resting sheet's, and how round it is. */
type Shape = { t: number; r: number; b: number; l: number; round: number };
const REST = (round: number): Shape => ({ t: 0, r: 0, b: 0, l: 0, round });

function rectOf(el: Element | null | undefined) {
  const r = el?.isConnected ? el.getBoundingClientRect() : null;
  return r && r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth ? r : null;
}
/** The button as a slot: the edge of it that faces the sheet. */
function slotOf(el: Element | null | undefined, sheet: DOMRect): Shape | null {
  const r = rectOf(el);
  if (!r) return null;
  const y = sheet.top + sheet.height / 2 > r.top + r.height / 2 ? r.bottom : r.top;
  return { t: y - sheet.top, r: sheet.right - r.right + 6, b: sheet.bottom - y, l: r.left + 6 - sheet.left, round: 3 };
}
/** A row, a card: the whole of it. */
function placeOf(el: Element | null | undefined, sheet: DOMRect): Shape | null {
  const r = rectOf(el);
  return r && { t: r.top - sheet.top, r: sheet.right - r.right, b: sheet.bottom - r.bottom, l: r.left - sheet.left, round: parseFloat(getComputedStyle(el!).borderTopLeftRadius) || 4 };
}

const plateFrame = (s: Shape): Keyframe => ({ top: `${s.t}px`, right: `${s.r}px`, bottom: `${s.b}px`, left: `${s.l}px`, borderRadius: `${s.round}px` });
/** The words are printed on the plate: they travel with its corner, and are cut off where it ends. */
const pageFrame = (s: Shape): Keyframe => ({ transform: `translate(${s.l}px, ${s.t}px)`, clipPath: `inset(0px ${s.l + s.r}px ${s.t + s.b}px 0px round ${s.round}px)` });

function useJourney(open: boolean, sheet: React.RefObject<HTMLDivElement | null>, into?: () => Element | null | undefined) {
  const held = useContext(HeldContext);
  const running = useRef<Animation[]>([]);
  const born = useRef(false);
  const intoRef = useRef(into);
  useLayoutEffect(() => {
    intoRef.current = into;
  });

  useLayoutEffect(() => {
    const el = sheet.current;
    const plate = el?.querySelector<HTMLElement>(":scope > [data-slot='moon-dialog-plate']");
    const page = el?.querySelector<HTMLElement>(":scope > [data-slot='moon-dialog-page']");
    if (!el || !plate || !page || (!open && !born.current)) return;
    born.current = true;
    const css = getComputedStyle(el);
    const quiet = css.getPropertyValue("--moon-ease-quiet").trim() || "cubic-bezier(0.2, 0.8, 0.12, 1)";
    const round = parseFloat(css.borderTopLeftRadius) || 0;

    // where the plate is this instant, so a change of mind turns back from there
    const midway = running.current.some((a) => a.playState === "running");
    const p = getComputedStyle(plate);
    const now: Shape = midway ? { t: parseFloat(p.top), r: parseFloat(p.right), b: parseFloat(p.bottom), l: parseFloat(p.left), round: parseFloat(p.borderTopLeftRadius) } : REST(round);
    const seen = midway ? css.opacity : "1";
    running.current.forEach((a) => a.cancel());
    running.current = [];
    const play = (target: Element, frames: Keyframe[], duration: number, easing = quiet) =>
      running.current.push(target.animate(frames, { duration, easing, fill: open ? "none" : "forwards" }));

    if (calm()) return void play(el, open ? [{ opacity: midway ? seen : 0 }, { opacity: 1 }] : [{ opacity: seen }, { opacity: 0 }], 120, "linear");

    const rect = el.getBoundingClientRect();
    const opener = held?.current.opener ?? (el.id ? document.querySelector(`[aria-controls="${CSS.escape(el.id)}"]`) : null);
    if (held?.current) held.current.opener = opener;

    if (open) {
      const long = ms(css, "--moon-tempo-sheet", 520);
      const from = midway ? now : slotOf(opener, rect);
      // opened by something out of sight: it settles in from just below
      if (!from) return void play(el, [{ opacity: 0, transform: "translateY(10px) scale(0.98)" }, { opacity: 1, transform: "none" }], long);
      play(plate, [plateFrame(from), plateFrame(REST(round))], long);
      play(page, [pageFrame(from), pageFrame(REST(round))], long);
      return;
    }

    const place = placeOf(intoRef.current?.(), rect);
    const to = place ?? slotOf(opener, rect);
    if (!to) return void play(el, [{ opacity: seen, transform: "none" }, { opacity: 0, transform: "scale(0.98)" }], 240);
    const length = place ? 460 : 340;
    play(plate, [plateFrame(now), plateFrame(to)], length);
    play(page, [pageFrame(now), pageFrame(to)], length);
    if (place) {
      // it lands on what it made, and lets it show through
      play(page, [{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], length, "linear");
      play(plate, [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], length, "linear");
    }
    // Base UI keeps the sheet on the page until the animations on it are done
    play(el, [{ visibility: "visible" }, { visibility: "visible" }], length);
  }, [open, sheet, held]);

  useLayoutEffect(() => {
    const h = held?.current;
    if (!h) return;
    h.tug = () => {
      if (!calm()) sheet.current?.animate([{ transform: "none" }, { transform: "translateY(-6px)", offset: 0.28 }, { transform: "translateY(1.5px)", offset: 0.66 }, { transform: "none" }], { duration: 420, easing: "ease-in-out" });
      if (!sheet.current?.contains(document.activeElement)) sheet.current?.focus({ preventScroll: true });
    };
    return () => {
      h.tug = null;
    };
  }, [held, sheet]);
}

const popupVariants = cva(
  [
    "fixed left-1/2 z-50 isolate flex max-h-[min(calc(100%-2rem),calc(100dvh-2rem))] w-[calc(100%-2rem)] -translate-x-1/2 translate-y-(--dialog-y) flex-col rounded-[14px] text-popover-foreground outline-none data-ending-style:pointer-events-none",
    // on a phone it hangs near the top, so the keyboard comes up under it and not over it
    "top-1/2 [--dialog-y:-50%] max-sm:top-4 max-sm:[--dialog-y:0px]",
  ],
  {
    variants: { size: { sm: "max-w-sm", md: "max-w-md", lg: "max-w-2xl" } },
    defaultVariants: { size: "md" },
  },
);

type PopupProps = React.ComponentProps<typeof BaseDialog.Popup>;

export type DialogContentProps = Omit<PopupProps, "className" | "render"> &
  VariantProps<typeof popupVariants> & {
    className?: string;
    /** The cross in the corner. Leave it in unless the footer has a way out. Default true. */
    showClose?: boolean;
    /**
     * What the sheet turns into when it closes having made something, such as the new row. Asked as it closes:
     * return the element, or null to go back into the button that opened it.
     */
    into?: () => Element | null | undefined;
    /** Opens inside this element instead of over the whole page. It needs `position: relative` and `contain: layout`. */
    container?: React.ComponentProps<typeof BaseDialog.Portal>["container"];
  };

function Sheet({ open, into, showClose, children, ref, ...props }: React.ComponentProps<"div"> & { open: boolean; into?: DialogContentProps["into"]; showClose: boolean }) {
  const own = useRef<HTMLDivElement>(null);
  useJourney(open, own, into);
  return (
    <div
      {...props}
      ref={(el) => {
        own.current = el;
        if (typeof ref === "function") return ref(el);
        if (ref) ref.current = el;
      }}
    >
      <span aria-hidden data-slot="moon-dialog-plate" className="absolute inset-0 -z-10 rounded-[inherit] bg-popover shadow-(--moon-elevation-overlay)" />
      <div data-slot="moon-dialog-page" className="relative flex min-h-0 flex-1 flex-col rounded-[inherit]">
        {children}
        {showClose && (
          <BaseDialog.Close
            aria-label="Close"
            className="moon-target absolute top-3.5 right-3.5 flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:bg-accent hover:text-foreground hover:duration-(--moon-tempo-hover) focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
          >
            <X aria-hidden className="size-4" />
          </BaseDialog.Close>
        )}
      </div>
    </div>
  );
}

/** The sheet itself, over a dotted scrim. Give it a DialogTitle: that is its name to a screen reader. */
export function DialogContent({ className, size, showClose = true, into, container, children, ...props }: DialogContentProps) {
  return (
    <BaseDialog.Portal container={container}>
      <BaseDialog.Backdrop
        data-slot="moon-dialog-backdrop"
        className="moon-halftone fixed inset-0 z-50 bg-(--moon-scrim) transition-opacity duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) data-ending-style:pointer-events-none data-ending-style:opacity-0 data-ending-style:duration-400 data-starting-style:opacity-0 motion-reduce:data-ending-style:duration-120"
      />
      <BaseDialog.Popup
        data-slot="moon-dialog-content"
        className={cn(popupVariants({ size }), className)}
        {...props}
        render={(p, state) => (
          <Sheet {...p} open={state.open} into={into} showClose={showClose}>
            {children}
          </Sheet>
        )}
      />
    </BaseDialog.Portal>
  );
}

/* ---- steps ---- */

const StepContext = createContext<{ now: string; was: string | null; back: boolean }>({ now: "", was: null, back: false });

export type DialogStepsProps = React.ComponentProps<"div"> & {
  /** The step in view. */
  value: string;
  /** Every step, in order, so that going back moves back. */
  order: readonly string[];
};

/**
 * Several short steps in one sheet. Put it between the header and the footer: they stay, and only this part
 * changes. What was typed in a step is still there on the way back. The buttons keep their place under the
 * pointer; the sheet makes room above them.
 */
export function DialogSteps({ value, order, className, children, ...props }: DialogStepsProps) {
  const box = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  const whole = useRef(0);
  const turning = useRef<Animation[]>([]);
  const [{ now, was }, setTurn] = useState<{ now: string; was: string | null }>({ now: value, was: null });
  if (now !== value) setTurn({ now: value, was: now });

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const sheet = el.closest<HTMLElement>("[data-slot='moon-dialog-content']");
    // pressed again before the last turn was over: go on from here, but measure the sheet as it will be at rest
    const midway = turning.current.some((a) => a.playState === "running");
    const from = midway ? el.offsetHeight : height.current;
    const lifted = sheet && midway ? getComputedStyle(sheet).marginTop : null;
    turning.current.forEach((a) => a.cancel());
    turning.current = [];
    const to = (height.current = el.offsetHeight);
    const tall = whole.current;
    whole.current = sheet?.offsetHeight ?? 0;
    if (was === null) return;
    const done = () => setTurn((t) => ({ ...t, was: null }));

    const step = el.querySelector<HTMLElement>(":scope > [data-slot='moon-dialog-step']:not([inert])");
    const field = step?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea, [role=radio][tabindex='0'], [role=combobox]");
    (field ?? step)?.focus({ preventScroll: true });
    if (calm()) return done();

    const css = getComputedStyle(el);
    const timing = { duration: 520, easing: css.getPropertyValue("--moon-ease-quiet").trim() || "ease-out" };
    const grow = el.animate([{ height: `${from}px` }, { height: `${to}px` }], timing);
    // a sheet hung from the middle grows both ways: move it by half the difference, and the buttons stay put
    if (sheet && getComputedStyle(sheet).getPropertyValue("--dialog-y").trim() === "-50%") {
      const kept = parseFloat(sheet.style.marginTop) || 0;
      const middle = sheet.offsetTop - kept;
      const lift = Math.max(kept - (whole.current - tall) / 2, Math.min(0, 16 + whole.current / 2 - middle));
      sheet.style.marginTop = `${lift}px`;
      turning.current.push(sheet.animate([{ marginTop: lifted ?? `${kept}px` }, { marginTop: `${lift}px` }], timing));
    }
    turning.current.push(grow);
    grow.onfinish = done;
    return () => {
      grow.onfinish = null;
    };
  }, [now, was]);

  // a step that grows by itself, when an error appears, is measured for the next turn
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (el.getAnimations().length) return;
      height.current = el.offsetHeight;
      whole.current = el.closest<HTMLElement>("[data-slot='moon-dialog-content']")?.offsetHeight ?? 0;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <StepContext value={{ now, was, back: was !== null && order.indexOf(now) < order.indexOf(was) }}>
      <div ref={box} data-slot="moon-dialog-steps" className={cn("relative min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain", className)} {...props}>
        {children}
      </div>
    </StepContext>
  );
}

export function DialogStep({ value, className, ...props }: React.ComponentProps<"div"> & { value: string }) {
  const { now, was, back } = useContext(StepContext);
  const ref = useRef<HTMLDivElement>(null);
  const on = now === value;
  const leaving = was === value;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || calm() || was === null || !(on || leaving)) return;
    // one strip of paper, drawn through the sheet: what leaves and what arrives never overlap
    const beside = `translateX(${(back ? -1 : 1) * (on ? 100 : -100)}%)`;
    const easing = getComputedStyle(el).getPropertyValue("--moon-ease-quiet").trim() || "ease-out";
    const here = getComputedStyle(el).transform;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(on ? [{ transform: beside }, { transform: "none" }] : [{ transform: here }, { transform: beside }], { duration: 520, easing, fill: on ? "none" : "forwards" });
  }, [on, leaving, was, back]);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      hidden={!on && !leaving}
      inert={!on}
      data-slot="moon-dialog-step"
      className={cn("px-6 pt-1 pb-6 outline-none", leaving && "absolute inset-x-0 top-0", className)}
      {...props}
    />
  );
}

/* ---- the parts of the page ---- */

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="moon-dialog-header" className={cn("flex flex-col gap-1.5 px-6 pt-6 pr-14 pb-5", className)} {...props} />;
}

/** What scrolls when there is more than fits; the header and footer stay where they are. */
export function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="moon-dialog-body"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-1 pb-6 outline-none focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid",
        className,
      )}
      {...props}
    />
  );
}

/** The way out and the way on. On a phone they stack, the main one on top. */
export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="moon-dialog-footer"
      className={cn("flex flex-col-reverse gap-2 rounded-b-[inherit] border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-end", className)}
      {...props}
    />
  );
}

export function DialogTitle({ className, ...props }: Omit<React.ComponentProps<typeof BaseDialog.Title>, "className"> & { className?: string }) {
  return <BaseDialog.Title data-slot="moon-dialog-title" className={cn("text-[19px] leading-6 font-medium tracking-[-0.01em] text-foreground", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: Omit<React.ComponentProps<typeof BaseDialog.Description>, "className"> & { className?: string }) {
  return <BaseDialog.Description data-slot="moon-dialog-description" className={cn("text-sm text-pretty text-muted-foreground", className)} {...props} />;
}
