"use client";

import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./accordion.css";

/*
 * Accordion, set as stacked proofs.
 *
 * Closed items sit together as one stack of sheets. The open item lifts off
 * as its own sheet: 4 px of separation, its own edge and a soft lift, while
 * its neighbours round their corners. The panel opens to Base UI's measured
 * height on a soft spring (--moon-ease-glide, nearly there in 300 ms), the same one
 * that lifts the sheet, and closes on it too: opening one sheet as another
 * closes leaves the stack still. Text is never blurred or scaled.
 *
 * Fold mark: the + is two ink strokes; the vertical one folds flat
 * when the item opens (360 ms), leaving a readable minus.
 *
 * Under reduced motion everything is immediate.
 */

type Variant = "stack" | "flush";

export type AccordionProps = React.ComponentProps<typeof BaseAccordion.Root> & {
  /** `stack` (default): sheets that lift apart. `flush`: hairline rows. */
  variant?: Variant;
};

const NAV_KEYS = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);

/** ↑ ↓ Home End move focus between this accordion's own headings (Base UI leaves this out). */
function moveBetweenHeadings(e: React.KeyboardEvent<HTMLDivElement>) {
  if (!NAV_KEYS.has(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const triggers = [
    ...e.currentTarget.querySelectorAll<HTMLElement>(
      ":scope > [data-slot='moon-accordion-item'] > [data-slot='moon-accordion-header'] > [data-slot='moon-accordion-trigger']",
    ),
  ].filter((t) => !t.hasAttribute("data-disabled") && !(t as HTMLButtonElement).disabled);
  const at = triggers.indexOf(e.target as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  const last = triggers.length - 1;
  const next = e.key === "Home" ? 0 : e.key === "End" ? last : e.key === "ArrowDown" ? Math.min(at + 1, last) : Math.max(at - 1, 0);
  triggers[next]?.focus();
}

/** Accordion root. Pass `multiple` to allow more than one open item. */
export function Accordion({ className, variant = "stack", onKeyDown, ...props }: AccordionProps) {
  return (
    <BaseAccordion.Root
      data-slot="moon-accordion"
      data-variant={variant}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented) moveBetweenHeadings(e);
      }}
      className={cn("group/accordion flex w-full flex-col", variant === "flush" && "border-t", className)}
      {...props}
    />
  );
}

/** One question and its answer. */
export function AccordionItem({ className, ...props }: React.ComponentProps<typeof BaseAccordion.Item>) {
  return (
    <BaseAccordion.Item
      data-slot="moon-accordion-item"
      className={cn("group-data-[variant=flush]/accordion:border-b", className)}
      {...props}
    />
  );
}

/** The heading button. Write it as the question the reader has. */
export function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof BaseAccordion.Trigger>) {
  return (
    <BaseAccordion.Header data-slot="moon-accordion-header" className="flex">
      <BaseAccordion.Trigger
        data-slot="moon-accordion-trigger"
        className={cn(
          "group/trigger flex flex-1 cursor-default items-center justify-between gap-6 text-left font-medium text-foreground outline-none",
          "px-4 py-3.5 text-sm",
          "group-data-[variant=flush]/accordion:px-0 group-data-[variant=flush]/accordion:py-4 group-data-[variant=flush]/accordion:text-base",
          // the ring follows the sheet: 9 px is the sheet's 10 px corner inside its 1 px edge
          "rounded-[9px] group-data-[variant=flush]/accordion:rounded-md",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
          "data-disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
        <FoldMark />
      </BaseAccordion.Trigger>
    </BaseAccordion.Header>
  );
}

/** Two ink strokes; the vertical one folds flat when open. */
function FoldMark() {
  return (
    <span aria-hidden data-slot="moon-accordion-mark" className="moon-accordion-mark">
      <span />
      <span />
    </span>
  );
}

/** The answer. Its height animates from Base UI's measured value. */
export function AccordionPanel({ className, children, ...props }: React.ComponentProps<typeof BaseAccordion.Panel>) {
  return (
    <BaseAccordion.Panel data-slot="moon-accordion-panel" className="moon-accordion-panel" {...props}>
      <div
        className={cn(
          "text-sm leading-6 text-muted-foreground",
          "pr-12 pb-4 pl-4",
          "group-data-[variant=flush]/accordion:pr-10 group-data-[variant=flush]/accordion:pb-5 group-data-[variant=flush]/accordion:pl-0",
          className,
        )}
      >
        {children}
      </div>
    </BaseAccordion.Panel>
  );
}
