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
  "fixed z-50 flex flex-col border bg-popover text-popover-foreground shadow-(--moon-elevation-overlay) outline-none data-ending-style:pointer-events-none",
  {
    variants: {
      side: {
        center: [
          "top-1/2 left-1/2 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl",
          // pulled off the press: rises a little crooked, then settles square (transform only)
          "transition-[translate,scale,rotate,opacity] duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) data-ending-style:duration-320",
          "data-starting-style:translate-y-[calc(-50%+8px)] data-starting-style:rotate-[-1.2deg] data-starting-style:scale-[0.97] data-starting-style:opacity-0",
          "data-ending-style:scale-[0.98] data-ending-style:opacity-0",
          "motion-reduce:transition-opacity motion-reduce:duration-120 motion-reduce:data-ending-style:duration-120",
          "motion-reduce:data-starting-style:translate-y-[-50%] motion-reduce:data-starting-style:rotate-0 motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
        ],
        right: [
          "inset-y-2 right-2 w-[min(400px,calc(100vw-1rem))] rounded-xl",
          "transition-[translate,opacity] duration-(--moon-tempo-sheet) ease-(--moon-ease-drawer) data-ending-style:duration-320",
          "data-starting-style:translate-x-[calc(100%+1rem)] data-ending-style:translate-x-[calc(100%+1rem)]",
          "motion-reduce:transition-opacity motion-reduce:duration-120 motion-reduce:data-ending-style:duration-120",
          "motion-reduce:data-starting-style:translate-x-0 motion-reduce:data-ending-style:translate-x-0 motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0",
        ],
        bottom: [
          "inset-x-2 bottom-2 max-h-[85dvh] rounded-xl",
          "transition-[translate,opacity] duration-(--moon-tempo-sheet) ease-(--moon-ease-drawer) data-ending-style:duration-320",
          "data-starting-style:translate-y-[calc(100%+1rem)] data-ending-style:translate-y-[calc(100%+1rem)]",
          "motion-reduce:transition-opacity motion-reduce:duration-120 motion-reduce:data-ending-style:duration-120",
          "motion-reduce:data-starting-style:translate-y-0 motion-reduce:data-ending-style:translate-y-0 motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0",
        ],
      },
      size: { sm: "", md: "", lg: "" },
    },
    compoundVariants: [
      { side: "center", size: "sm", class: "max-w-sm" },
      { side: "center", size: "md", class: "max-w-md" },
      { side: "center", size: "lg", class: "max-w-2xl" },
    ],
    defaultVariants: { side: "center", size: "md" },
  },
);

type DialogContentProps = React.ComponentProps<typeof BaseDialog.Popup> &
  VariantProps<typeof popupVariants> & { showClose?: boolean };

export function DialogContent({ className, side, size, showClose = true, children, ...props }: DialogContentProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="moon-dialog-backdrop"
        className="moon-halftone fixed inset-0 z-50 bg-(--moon-scrim) transition-opacity duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) data-ending-style:duration-320 motion-reduce:duration-120 motion-reduce:data-ending-style:duration-120 data-ending-style:opacity-0 data-ending-style:pointer-events-none data-starting-style:opacity-0"
      />
      <BaseDialog.Popup data-slot="moon-dialog-content" className={cn(popupVariants({ side, size }), className)} {...props}>
        {children}
        {showClose && (
          <BaseDialog.Close
            aria-label="Close"
            className="moon-target absolute top-3 right-3 flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:bg-accent hover:text-foreground hover:duration-(--moon-tempo-hover)"
          >
            <X className="size-4" />
          </BaseDialog.Close>
        )}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="moon-dialog-header" className={cn("flex flex-col gap-1.5 p-6 pr-12 pb-4", className)} {...props} />;
}

export function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="moon-dialog-body" className={cn("min-h-0 flex-1 overflow-y-auto px-6 pb-6", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="moon-dialog-footer"
      className={cn("flex flex-col-reverse gap-2 border-t bg-muted/50 px-6 py-4 sm:flex-row sm:justify-end rounded-b-[inherit]", className)}
      {...props}
    />
  );
}

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof BaseDialog.Title>) {
  return <BaseDialog.Title data-slot="moon-dialog-title" className={cn("text-base font-medium text-foreground", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: React.ComponentProps<typeof BaseDialog.Description>) {
  return (
    <BaseDialog.Description
      data-slot="moon-dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}
