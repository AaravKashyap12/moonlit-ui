"use client";

import { Checkbox } from "@base-ui/react/checkbox";
import { CheckboxGroup } from "@base-ui/react/checkbox-group";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { createContext, useContext, useId } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./choice-cards.css";

/*
 * Choice cards: options printed as small sheets.
 *
 * At rest a card is blind-embossed: raised from the paper by light and shade
 * alone, with no ink. Choosing it presses it into the paper: the emboss fades,
 * a firm 1 px ink edge comes up, and a pen check is written in the corner mark
 * (360 ms). Everything is a transition, so a reversed choice turns back from
 * where it is. Arrow keys move the choice at once: the check appears without
 * being drawn, because arrowing is a repeated action.
 *
 * Underneath are Base UI's RadioGroup and CheckboxGroup, so the group name,
 * arrow keys (single), Space (multiple) and the whole-card hit area all work.
 */

type Mode = "single" | "multiple";
const ModeContext = createContext<Mode>("single");

const ARROWS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);

/** Marks how the last change was made, so arrow-key changes can skip the drawn check. */
const inputHandlers = {
  onKeyDownCapture: (e: React.KeyboardEvent<HTMLElement>) => {
    if (ARROWS.has(e.key)) e.currentTarget.setAttribute("data-nav", "keys");
    else e.currentTarget.removeAttribute("data-nav");
  },
  onPointerDownCapture: (e: React.PointerEvent<HTMLElement>) => e.currentTarget.removeAttribute("data-nav"),
};

type SingleProps = Omit<RadioGroup.Props<string>, "className"> & {
  /** Let more than one card be chosen (checkbox semantics). Default false (radio semantics). */
  multiple?: false;
  className?: string;
};
type MultipleProps = Omit<CheckboxGroup.Props, "className"> & {
  multiple: true;
  className?: string;
};
export type ChoiceCardsProps = SingleProps | MultipleProps;

/**
 * A group of choice cards. Single choice by default (Base UI RadioGroup: arrow
 * keys move and choose); pass `multiple` for checkbox cards (Base UI
 * CheckboxGroup: Tab moves, Space toggles). Name the group with `aria-label`
 * or `aria-labelledby`. Lay the cards out with `className` (a grid by default).
 */
export function ChoiceCards(props: ChoiceCardsProps) {
  if (props.multiple) {
    const { multiple: _multiple, className, onKeyDownCapture, onPointerDownCapture, ...rest } = props;
    return (
      <ModeContext.Provider value="multiple">
        <CheckboxGroup
          data-slot="moon-choice-cards"
          className={cn("grid gap-2.5", className)}
          onKeyDownCapture={(e) => {
            inputHandlers.onKeyDownCapture(e);
            onKeyDownCapture?.(e);
          }}
          onPointerDownCapture={(e) => {
            inputHandlers.onPointerDownCapture(e);
            onPointerDownCapture?.(e);
          }}
          {...rest}
        />
      </ModeContext.Provider>
    );
  }
  const { multiple: _multiple, className, onKeyDownCapture, onPointerDownCapture, ...rest } = props;
  return (
    <ModeContext.Provider value="single">
      <RadioGroup<string>
        data-slot="moon-choice-cards"
        className={cn("grid gap-2.5", className)}
        onKeyDownCapture={(e) => {
          inputHandlers.onKeyDownCapture(e);
          onKeyDownCapture?.(e);
        }}
        onPointerDownCapture={(e) => {
          inputHandlers.onPointerDownCapture(e);
          onPointerDownCapture?.(e);
        }}
        {...rest}
      />
    </ModeContext.Provider>
  );
}

/** The corner mark: a hairline ring (single) or square (multiple), and the pen check written into it. */
function Mark({ mode }: { mode: Mode }) {
  return (
    <span aria-hidden data-slot="moon-choice-card-mark" data-shape={mode === "multiple" ? "square" : "ring"} className="moon-choice-mark">
      <svg viewBox="0 0 20 20" className="absolute inset-0 size-full overflow-visible">
        <path d="M6.1 10.4 8.7 12.9 14.1 7" pathLength={1} className="moon-choice-pen" />
      </svg>
    </span>
  );
}

export type ChoiceCardProps = {
  /** The value this card stands for in the group. */
  value: string;
  /** The option's name. It is also the card's accessible name. */
  title: React.ReactNode;
  /** What actually differs about this option. Read as the card's description. */
  description?: React.ReactNode;
  /** A price or other fact, printed under a hairline at the foot of the card. */
  meta?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  /** Extra content under the description (keep it non-interactive: the whole card is the control). */
  children?: React.ReactNode;
};

/**
 * One option, card-sized. The whole card is the radio or checkbox; the title
 * names it and the description and meta describe it. Idle cards are
 * blind-embossed; the chosen card takes an ink edge and a pen check in its
 * corner. Don't put buttons or links inside: a card is a single control.
 */
export function ChoiceCard({ value, title, description, meta, disabled, className, children }: ChoiceCardProps) {
  const mode = useContext(ModeContext);
  const id = useId();
  const titleId = `${id}-title`;
  const describedBy = [description != null && `${id}-desc`, meta != null && `${id}-meta`].filter(Boolean).join(" ") || undefined;

  const shared = {
    value,
    disabled,
    "aria-labelledby": titleId,
    "aria-describedby": describedBy,
    className: cn(
      "moon-choice-card group/choice relative flex h-full w-full cursor-default flex-col rounded-[12px] bg-card p-4 text-left outline-none select-none",
      "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
      "data-disabled:cursor-not-allowed",
      className,
    ),
  };

  const body = (
    <>
      <span id={titleId} data-slot="moon-choice-card-title" className="pr-8 text-sm font-medium text-foreground">
        {title}
      </span>
      {description != null && (
        <span id={`${id}-desc`} data-slot="moon-choice-card-description" className="mt-1 text-[13px]/[18px] text-muted-foreground text-pretty">
          {description}
        </span>
      )}
      {children}
      {meta != null && (
        <span className="mt-auto block pt-4">
          <span
            id={`${id}-meta`}
            data-slot="moon-choice-card-meta"
            className="flex items-baseline gap-1.5 border-t border-border pt-3 text-[13px]/[18px] text-foreground tabular-nums"
          >
            {meta}
          </span>
        </span>
      )}
      <Mark mode={mode} />
    </>
  );

  return mode === "multiple" ? (
    <Checkbox.Root data-slot="moon-choice-card" {...shared}>
      {body}
    </Checkbox.Root>
  ) : (
    <Radio.Root data-slot="moon-choice-card" {...shared}>
      {body}
    </Radio.Root>
  );
}
