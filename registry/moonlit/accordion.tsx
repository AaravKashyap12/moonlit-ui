"use client";

import { createContext, useContext, useId, useLayoutEffect, useRef } from "react";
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
 * It answers before you open it. Give an item a `glance`, the answer in one
 * short sentence, and it stands beside the question. Open the item and that
 * sentence moves down to lead the full answer; close it and it goes back.
 *
 * What is closed can still be found: the browser's own search looks inside
 * and opens the sheet it finds the words on.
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
export function Accordion({ className, variant = "stack", onKeyDown, hiddenUntilFound = true, ...props }: AccordionProps) {
  return (
    <BaseAccordion.Root
      data-slot="moon-accordion"
      data-variant={variant}
      hiddenUntilFound={hiddenUntilFound}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented) moveBetweenHeadings(e);
      }}
      className={cn("group/accordion flex w-full flex-col", variant === "flush" && "border-t", className)}
      {...props}
    />
  );
}

type Item = { glance?: string; id: string };
const ItemContext = createContext<Item>({ id: "" });

/** How long the sentence takes from the question to the head of the answer. */
const CARRY = 480;

/**
 * Carries the glance between its two places. The panel clips what is in it, so a copy makes the journey over
 * the top of both, and the real ones are shown when it has landed.
 */
function Carry({ open }: { open: boolean }) {
  const mark = useRef<HTMLSpanElement>(null);
  const was = useRef(open);
  useLayoutEffect(() => {
    if (was.current === open) return;
    was.current = open;
    const item = mark.current?.parentElement;
    const glance = item?.querySelector<HTMLElement>("[data-slot='moon-accordion-glance']");
    const lead = item?.querySelector<HTMLElement>("[data-slot='moon-accordion-lead']");
    if (!item || !glance || !lead || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = item.getBoundingClientRect();
    const scale = box.width / item.offsetWidth || 1;
    const at = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return { x: (r.left - box.left) / scale, y: (r.top - box.top) / scale };
    };
    const css = getComputedStyle(lead);
    // a sentence that needs two lines in the answer can't be one line on the way there: it changes places in a fade
    if (lead.offsetHeight > parseFloat(css.lineHeight) * 1.5 || !glance.offsetWidth) return;
    const a = at(glance);
    const b = at(lead);
    const quiet = css.getPropertyValue("--moon-ease-quiet").trim() || "ease-out";
    const copy = document.createElement("span");
    copy.setAttribute("aria-hidden", "true");
    copy.className = "moon-accordion-carried";
    copy.textContent = glance.textContent;
    copy.style.maxWidth = `${item.offsetWidth - Math.min(a.x, b.x) - 40}px`;
    item.append(copy);
    item.dataset.carrying = "";
    // the two lines are set at different heights: line up the letters, not the boxes
    a.y -= (parseFloat(css.lineHeight) - glance.offsetHeight) / 2;
    const [from, to] = open ? [a, b] : [b, a];
    const ink = (o: boolean) => (o ? css.color : getComputedStyle(glance).color);
    // it turns a corner, so that it never crosses the question: down and then across, across and then up
    const first = { duration: CARRY * 0.72, easing: quiet, fill: "both" } as const;
    const then = { duration: CARRY, easing: "cubic-bezier(0.55, 0, 0.12, 1)", fill: "both" } as const;
    copy.animate([{ transform: `translateY(${from.y}px)` }, { transform: `translateY(${to.y}px)` }], open ? first : then);
    const go = copy.animate(
      [
        { translate: `${from.x}px 0`, color: ink(!open) },
        { translate: `${to.x}px 0`, color: ink(open) },
      ],
      open ? then : first,
    );
    const last = open ? go : copy.getAnimations()[0];
    const done = () => {
      copy.remove();
      delete item.dataset.carrying;
    };
    last.onfinish = done;
    return () => {
      last.onfinish = null;
      done();
    };
  }, [open]);
  return <span ref={mark} hidden />;
}

export type AccordionItemProps = React.ComponentProps<typeof BaseAccordion.Item> & {
  /** The answer in one short sentence. It shows beside the question, and leads the full answer when that is open. */
  glance?: string;
};

/** One question and its answer. */
export function AccordionItem({ className, glance, children, ...props }: AccordionItemProps) {
  const id = useId();
  return (
    <ItemContext value={{ glance, id }}>
      <BaseAccordion.Item
        data-slot="moon-accordion-item"
        className={cn("relative group-data-[variant=flush]/accordion:border-b", className)}
        {...props}
        render={(p, state) => (
          <div {...p}>
            {children}
            {glance && <Carry open={state.open} />}
          </div>
        )}
      />
    </ItemContext>
  );
}

/** The heading button. Write it as the question the reader has. */
export function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof BaseAccordion.Trigger>) {
  const { glance, id } = useContext(ItemContext);
  return (
    <BaseAccordion.Header data-slot="moon-accordion-header" className="@container flex">
      <BaseAccordion.Trigger
        data-slot="moon-accordion-trigger"
        aria-describedby={glance ? `${id}-glance` : undefined}
        className={cn(
          "group/trigger flex min-w-0 flex-1 cursor-default items-center justify-between gap-6 text-left font-medium text-foreground outline-none",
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
        {glance ? (
          <span className="flex min-w-0 flex-1 flex-col @md:flex-row @md:items-baseline @md:gap-4">
            <span className="shrink-0 @md:max-w-[62%]">{children}</span>
            <span id={`${id}-glance`} aria-hidden data-slot="moon-accordion-glance" className="moon-accordion-glance min-w-0 truncate text-sm font-normal text-muted-foreground">
              {glance}
            </span>
          </span>
        ) : (
          children
        )}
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
  const { glance } = useContext(ItemContext);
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
        {glance && (
          <p data-slot="moon-accordion-lead" className="moon-accordion-lead w-fit text-foreground">
            {glance}
          </p>
        )}
        {children}
      </div>
    </BaseAccordion.Panel>
  );
}
