"use client";

import { ChevronDown } from "lucide-react";
import { createContext, useContext, useRef, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  type DropdownMenuContentProps,
  type DropdownMenuProps,
} from "./dropdown-menu";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./split-button.css";

/*
 * Split button: one pill, two presses.
 *
 * The default action and a chevron share a single printed face, parted by a
 * hairline. Like our Button, the pill carries a second impression 2 px out of
 * register; it is one plate for both halves, so hovering or focusing either
 * half brings the whole pill into register.
 *
 * Each half presses on its own: on pointerdown the pressed half darkens and
 * the pill presses like our Button, the face 1 px deeper in 70 ms and back up
 * in 260 ms, its plate going down with it. The chevron half stays pressed while
 * its menu is open, and the chevron turns over with the menu (360 ms). The menu
 * is our dropdown: it grows from the chevron (--transform-origin), lines up
 * with the pill's end and is at least as wide as the pill.
 */

type Variant = "primary" | "secondary";
type Size = "md" | "lg";

const SplitContext = createContext<{ size: Size; root: React.RefObject<HTMLDivElement | null> }>({
  size: "md",
  root: { current: null },
});

const sizes: Record<Size, string> = {
  md: "h-10 text-sm [--split-radius:10px]",
  lg: "h-11 text-base [--split-radius:12px]",
};

// The face only shapes the pill; each half carries its own ink, so a press
// can darken one half. The ring and highlight sit above both halves.
const faces: Record<Variant, string> = {
  primary:
    "text-primary-foreground [--split-divider:rgb(from_var(--primary-foreground)_r_g_b/0.24)]",
  secondary:
    "text-foreground shadow-[var(--moon-elevation-control)] [--split-divider:var(--moon-border-strong)] after:shadow-[inset_0_0_0_1px_var(--moon-border-strong)]",
};

const plates: Record<Variant, string> = {
  primary: "shadow-[inset_0_0_0_1px_rgb(from_var(--foreground)_r_g_b/0.38)]",
  secondary: "shadow-[inset_0_0_0_1px_rgb(from_var(--foreground)_r_g_b/0.22)]",
};

// Opaque mixes, never translucent tints: the plate sits right behind the face.
const halves: Record<Variant, string> = {
  primary: cn(
    "bg-primary hover:bg-[color-mix(in_oklab,var(--primary),var(--primary-foreground)_7%)]",
    "active:bg-[color-mix(in_oklab,var(--primary),var(--primary-foreground)_13%)] data-popup-open:bg-[color-mix(in_oklab,var(--primary),var(--primary-foreground)_13%)]",
  ),
  secondary: cn(
    "bg-card hover:bg-[color-mix(in_oklab,var(--card),var(--foreground)_4%)]",
    "active:bg-[color-mix(in_oklab,var(--card),var(--foreground)_8%)] data-popup-open:bg-[color-mix(in_oklab,var(--card),var(--foreground)_6%)]",
  ),
};

const VariantContext = createContext<Variant>("primary");

export type SplitButtonProps = React.ComponentProps<"div"> & {
  variant?: Variant;
  /** md is 40 px tall, lg 44 px. Both halves are at least that wide. */
  size?: Size;
};

/**
 * A default action and its alternatives in one pill. Put a SplitButtonAction
 * and a SplitButtonMenu inside; give the menu DropdownMenuItem rows.
 */
export function SplitButton({ variant = "primary", size = "md", className, children, ...props }: SplitButtonProps) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <SplitContext.Provider value={{ size, root }}>
      <VariantContext.Provider value={variant}>
        <div
          ref={root}
          role="group"
          data-slot="moon-split-button"
          data-variant={variant}
          className={cn(
            "group/split relative isolate inline-flex shrink-0 rounded-(--split-radius) select-none",
            "[--reg-x:2px] [--reg-y:2px] hover:[--reg-x:0px] hover:[--reg-y:0px]",
            "has-[:focus-visible]:[--reg-x:0px] has-[:focus-visible]:[--reg-y:0px] has-[[data-popup-open]]:[--reg-x:0px] has-[[data-popup-open]]:[--reg-y:0px]",
            variant === "secondary" && "[--reg-x:1.5px] [--reg-y:1.5px]",
            sizes[size],
            className,
          )}
          {...props}
        >
          <span
            aria-hidden
            data-slot="moon-split-button-plate"
            className={cn(
              "absolute inset-0 z-0 rounded-[inherit] translate-x-(--reg-x) translate-y-(--reg-y)",
              plates[variant],
            )}
          />
          <div
            data-slot="moon-split-button-face"
            className={cn(
              "moon-split-face relative z-10 inline-flex w-full items-stretch rounded-[inherit] font-medium tracking-[-0.005em]",
              "after:pointer-events-none after:absolute after:inset-0 after:z-30 after:rounded-[inherit]",
              faces[variant],
            )}
          >
            {children}
          </div>
        </div>
      </VariantContext.Provider>
    </SplitContext.Provider>
  );
}

const halfClass =
  "moon-split-half relative inline-flex min-w-10 cursor-default items-center justify-center gap-2 outline-none moon-target disabled:pointer-events-none disabled:opacity-45 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0";

export type SplitButtonActionProps = React.ComponentProps<"button">;

/** The default action: the labelled, larger half. */
export function SplitButtonAction({ className, type = "button", ...props }: SplitButtonActionProps) {
  const variant = useContext(VariantContext);
  const { size } = useContext(SplitContext);
  return (
    <button
      type={type}
      data-slot="moon-split-button-action"
      className={cn(halfClass, "rounded-l-[inherit] pr-3.5", size === "lg" ? "pl-5" : "pl-4", halves[variant], className)}
      {...props}
    />
  );
}

export type SplitButtonMenuProps = Omit<DropdownMenuContentProps, "children"> & {
  /** The chevron's accessible name, e.g. "More send options". */
  label: string;
  /** DropdownMenuItem rows: the alternatives. */
  children: React.ReactNode;
  disabled?: boolean;
  /** Forwarded to the menu root. */
  open?: DropdownMenuProps["open"];
  onOpenChange?: DropdownMenuProps["onOpenChange"];
};

/** The chevron half and its menu of alternatives. */
export function SplitButtonMenu({
  label,
  children,
  disabled,
  open,
  onOpenChange,
  align = "end",
  className,
  style,
  ...props
}: SplitButtonMenuProps) {
  const variant = useContext(VariantContext);
  const { size, root } = useContext(SplitContext);
  const [minWidth, setMinWidth] = useState<number>();
  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next, details) => {
        // the menu is never narrower than the pill it belongs to
        if (next) setMinWidth(root.current?.offsetWidth);
        onOpenChange?.(next, details);
      }}
    >
      <DropdownMenuTrigger
        disabled={disabled}
        aria-label={label}
        data-slot="moon-split-button-trigger"
        className={cn(
          halfClass,
          "rounded-r-[inherit]",
          size === "lg" ? "w-11" : "w-10",
          // the hairline between the halves, inset from the edges
          "before:pointer-events-none before:absolute before:inset-y-2.5 before:left-0 before:w-px before:bg-(--split-divider)",
          halves[variant],
        )}
      >
        <ChevronDown aria-hidden className="moon-split-chevron" strokeWidth={2} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className={className} style={{ minWidth, ...style }} {...props}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
