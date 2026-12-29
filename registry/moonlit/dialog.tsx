"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./moonlit.css";

export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;

const popupVariants = cva(
  [
    "fixed left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 translate-y-(--dialog-y) flex-col rounded-[14px] bg-popover text-popover-foreground shadow-(--moon-elevation-overlay) outline-none data-ending-style:pointer-events-none",
    // on a phone it hangs near the top, so the keyboard comes up under it and not over it
    "top-1/2 [--dialog-y:-50%] max-sm:top-4 max-sm:[--dialog-y:0px]",
    // pulled off the press: it comes up a little crooked, then settles square
    "transition-[translate,scale,rotate,opacity] duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) data-ending-style:duration-320",
    "data-starting-style:translate-y-[calc(var(--dialog-y)+10px)] data-starting-style:rotate-[-1.2deg] data-starting-style:scale-[0.97] data-starting-style:opacity-0",
    "data-ending-style:scale-[0.98] data-ending-style:opacity-0",
    "motion-reduce:transition-opacity motion-reduce:data-ending-style:duration-120 motion-reduce:data-ending-style:scale-100",
    "motion-reduce:data-starting-style:translate-y-(--dialog-y) motion-reduce:data-starting-style:rotate-0 motion-reduce:data-starting-style:scale-100",
  ],
  {
    variants: { size: { sm: "max-w-sm", md: "max-w-md", lg: "max-w-2xl" } },
    defaultVariants: { size: "md" },
  },
);

export type DialogContentProps = Omit<React.ComponentProps<typeof BaseDialog.Popup>, "className"> &
  VariantProps<typeof popupVariants> & {
    className?: string;
    /** The cross in the corner. Leave it in unless the footer has a way out. Default true. */
    showClose?: boolean;
  };

/** The sheet itself, over a dotted scrim. Give it a DialogTitle: that is its name to a screen reader. */
export function DialogContent({ className, size, showClose = true, children, ...props }: DialogContentProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="moon-dialog-backdrop"
        className="moon-halftone fixed inset-0 z-50 bg-(--moon-scrim) transition-opacity duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) data-ending-style:pointer-events-none data-ending-style:opacity-0 data-ending-style:duration-320 data-starting-style:opacity-0 motion-reduce:data-ending-style:duration-120"
      />
      <BaseDialog.Popup data-slot="moon-dialog-content" className={cn(popupVariants({ size }), className)} {...props}>
        {children}
        {showClose && (
          <BaseDialog.Close
            aria-label="Close"
            className="moon-target absolute top-3.5 right-3.5 flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:bg-accent hover:text-foreground hover:duration-(--moon-tempo-hover) focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
          >
            <X aria-hidden className="size-4" />
          </BaseDialog.Close>
        )}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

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
