"use client";

import { useMemo, useRef } from "react";
import { Toast } from "@base-ui/react/toast";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Spinner } from "./spinner";
import "./moonlit.css";
import "./toast.css";

export type ToastType = "default" | "success" | "error" | "warning" | "info" | "loading";

/** Toasts with an action (Undo) stay this long unless a timeout is given, so the action is easy to reach. */
const ACTION_TIMEOUT = 8000;
/** A flick shorter than Base UI's 40 px swipe still dismisses when it is fast (px per ms, as the Drawer). */
const DISMISS_SPEED = 0.11;
const SWIPE_DISTANCE = 40;

function useManager() {
  try {
    return Toast.useToastManager();
  } catch {
    throw new Error("useToast needs a <Toaster> above it. Put one around your app, in the root layout: <body><Toaster>{children}</Toaster></body>");
  }
}

/**
 * Queue toasts: toast.add({ title, description, type: "success", actionProps: { children: "Undo", onClick } }).
 * Base UI's toast manager, unchanged, except that a toast with an action defaults to 8 s instead of 5 s.
 */
export function useToast() {
  const manager = useManager();
  return useMemo(
    () => ({
      ...manager,
      add: ((options) =>
        manager.add(
          options.actionProps && options.timeout === undefined ? { ...options, timeout: ACTION_TIMEOUT } : options,
        )) as typeof manager.add,
    }),
    [manager],
  );
}

const icons: Record<string, React.ReactNode> = {
  success: <CircleCheck className="size-4 text-(--moon-success)" />,
  error: <CircleAlert className="size-4 text-destructive" />,
  warning: <TriangleAlert className="size-4 text-(--moon-warning)" />,
  info: <Info className="size-4 text-muted-foreground" />,
  loading: <Spinner className="text-muted-foreground" />,
};

/**
 * Receipts. Mount once near the root of the app.
 *
 * Each toast settles onto the stack from 8 px below on a soft spring. Older ones
 * step back into at most two paper edges behind the front slip, and fan out to
 * full slips when the stack is hovered or focused (F6 jumps there). Dismissing
 * tears the slip away from its corner; swiping down or
 * right still works. Every change is a transition, so it reverses mid-way.
 */
export function Toaster({
  children,
  limit = 3,
  timeout = 5000,
}: {
  children?: React.ReactNode;
  /** Slips on screen at once: the front one plus this many minus one edges behind it. */
  limit?: number;
  /** Default lifetime in ms. Toasts with an action default to 8 s. */
  timeout?: number;
}) {
  return (
    <Toast.Provider limit={limit} timeout={timeout}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          data-slot="moon-toast-viewport"
          className="fixed right-4 bottom-4 z-[60] mx-auto w-[calc(100vw-2rem)] outline-none sm:right-6 sm:bottom-6 sm:w-[22rem]"
        >
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

type Sample = { x: number; y: number; t: number };

function useFlick(id: string) {
  const { close } = Toast.useToastManager();
  const g = useRef<{ x0: number; y0: number; t0: number; samples: Sample[] } | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || (e.target as Element).closest("button,a,input,textarea,[role='button']")) return;
      g.current = { x0: e.clientX, y0: e.clientY, t0: e.timeStamp, samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      const s = g.current;
      if (!s) return;
      s.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (s.samples.length > 6) s.samples.shift();
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      const s = g.current;
      g.current = null;
      if (!s) return;
      const dx = e.clientX - s.x0;
      const dy = e.clientY - s.y0;
      const dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : null) : dy > 0 ? "down" : null;
      if (!dir) return;
      const travelled = dir === "right" ? dx : dy;
      if (travelled >= SWIPE_DISTANCE) return; // Base UI's own swipe takes it from here
      const last = s.samples[s.samples.length - 1];
      if (e.timeStamp - last.t > 50) return; // paused before letting go: settle back
      if (travelled / Math.max(1, e.timeStamp - s.t0) <= DISMISS_SPEED) return;
      e.currentTarget.dataset.flung = dir;
      close(id);
    },
    onPointerCancel: () => {
      g.current = null;
    },
  };
}

/** The type icon. When a promise settles, the spinner hands over to the result icon in place. */
function ToastIcon({ type }: { type: string }) {
  const reduced = useReducedMotion();
  const hidden = reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, filter: "blur(3px)" };
  return (
    <span aria-hidden className="relative mt-0.5 flex shrink-0">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={type}
          className="flex"
          initial={hidden}
          animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
          exit={hidden}
          transition={reduced ? { duration: 0.12 } : { type: "spring", visualDuration: 0.36, bounce: 0 }}
        >
          {icons[type]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function ToastSlip({ toast }: { toast: Toast.Root.ToastObject }) {
  const flick = useFlick(toast.id);
  return (
    <Toast.Root toast={toast} data-slot="moon-toast" className="moon-toast-slip" {...flick}>
      <div data-slot="moon-toast-tear" className="moon-toast-tear">
        <span aria-hidden data-slot="moon-toast-paper" className="moon-receipt-paper" />
        <Toast.Content className="relative flex items-start gap-3 overflow-hidden py-3.5 pr-3 pl-4 transition-opacity delay-150 motion-reduce:delay-0 duration-(--moon-tempo-swap) ease-(--moon-ease-quiet) data-behind:opacity-0 data-behind:delay-0 data-behind:duration-(--moon-tempo-close) data-expanded:opacity-100 data-expanded:duration-(--moon-tempo-swap)">
          {toast.type && icons[toast.type] && <ToastIcon type={toast.type} />}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Toast.Title className="text-sm font-medium text-foreground" />
            <Toast.Description className="text-[13px]/[18px] text-muted-foreground" />
          </div>
          {toast.actionProps && (
            <Toast.Action render={<Button variant="secondary" size="sm" className="-my-1 shrink-0" />} />
          )}
          <Toast.Close
            aria-label="Dismiss"
            className={cn(
              "moon-target -mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-(--moon-subtle-foreground) outline-none",
              "transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:bg-accent hover:text-foreground hover:duration-(--moon-tempo-hover)",
              "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring",
            )}
          >
            <X className="size-3.5" />
          </Toast.Close>
        </Toast.Content>
      </div>
    </Toast.Root>
  );
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => <ToastSlip key={toast.id} toast={toast} />);
}
