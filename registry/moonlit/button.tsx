"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./button.css";

/**
 * Button, printed out of register.
 *
 * Two impressions: the face, and a hairline second impression behind it,
 * offset by 2px. On hover or keyboard focus the hairline drifts into
 * register (it starts at once and takes its time to seat) and disappears under
 * the face. A press sets the face 1px deeper (70 ms in, 260 ms out) and its
 * outer shadow collapses; the hit area never moves. While loading, the hairline drifts around the face instead of a
 * spinner. Under reduced motion every state change is instant.
 */

const root = cva(
  [
    "group/button relative isolate inline-flex shrink-0 select-none items-stretch rounded-[var(--btn-radius)] outline-none moon-target",
    "[--reg-x:var(--reg,2px)] [--reg-y:var(--reg,2px)]",
    "hover:[--reg-x:0px] hover:[--reg-y:0px] focus-visible:[--reg-x:0px] focus-visible:[--reg-y:0px]",
    "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-[3px] focus-visible:outline-ring",
    "data-[loading]:pointer-events-none",
    "disabled:pointer-events-none data-[disabled]:pointer-events-none",
  ],
  {
    variants: {
      // the ink is set here and the face takes it, so a colour in className reaches the words and the icon
      variant: {
        primary: "text-primary-foreground",
        brand: "text-(--moon-brand-foreground)",
        secondary: "text-foreground",
        outline: "text-foreground",
        ghost: "text-foreground",
        link: "text-(--moon-brand)",
        destructive: "text-(--moon-destructive-foreground)",
      },
      size: {
        sm: "h-8 text-[13px]/[18px] [--btn-radius:8px]",
        md: "h-9 text-sm [--btn-radius:10px]",
        lg: "h-11 text-base [--btn-radius:12px]",
        "icon-sm": "size-8 [--btn-radius:8px]",
        icon: "size-9 [--btn-radius:10px]",
        "icon-lg": "size-11 [--btn-radius:12px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

const face = cva(
  [
    "relative z-10 inline-flex w-full items-center justify-center gap-2 rounded-[inherit] font-medium tracking-[-0.005em]",
    // Pressed depth, on pointerdown: the face sets 1px deeper in 70 ms and comes back up over --moon-tempo-release.
    // One press cue only: depth replaces the old .98 scale, which read as the face shrinking.
    // Colour arrives over --moon-tempo-hover and lets go over --moon-tempo-leave.
    "[--btn-tint:var(--moon-tempo-leave)] hover:[--btn-tint:var(--moon-tempo-hover)] [--btn-depth:var(--moon-tempo-release)] group-active/button:[--btn-depth:70ms]",
    "[transition:translate_var(--btn-depth)_var(--moon-ease-quiet),background-color_var(--btn-tint)_var(--moon-ease-quiet),color_var(--btn-tint)_var(--moon-ease-quiet),filter_var(--btn-depth)_var(--moon-ease-quiet),box-shadow_var(--btn-depth)_var(--moon-ease-quiet)]",
    "group-active/button:translate-y-px group-active/button:brightness-[0.94] motion-reduce:group-active/button:translate-y-0",
    "group-data-[loading]/button:opacity-80",
    "group-disabled/button:opacity-45 group-data-[disabled]/button:opacity-45",
    "motion-reduce:transition-none",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-primary shadow-(--moon-highlight)",
        brand:
          "bg-(--moon-brand) shadow-(--moon-highlight)",
        secondary:
          "bg-card shadow-[inset_0_0_0_1px_var(--moon-border-strong),var(--moon-elevation-control)] hover:bg-accent group-active/button:shadow-[inset_0_0_0_1px_var(--moon-border-strong)]",
        outline: "shadow-[inset_0_0_0_1px_var(--moon-border-strong)] hover:bg-accent",
        ghost: "hover:bg-accent",
        link: "underline-offset-4 hover:underline",
        destructive:
          "bg-destructive shadow-(--moon-highlight)",
      },
      size: {
        sm: "px-3",
        md: "px-4",
        lg: "px-5 [&_svg]:size-[18px]",
        "icon-sm": "px-0",
        icon: "px-0",
        "icon-lg": "px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

const plateColor: Partial<Record<NonNullable<VariantProps<typeof face>["variant"]>, string>> = {
  primary: "shadow-[inset_0_0_0_1px_rgb(from_var(--foreground)_r_g_b/0.38)]",
  brand: "shadow-[inset_0_0_0_1px_rgb(from_var(--moon-brand)_r_g_b/0.38)]",
  secondary: "shadow-[inset_0_0_0_1px_rgb(from_var(--foreground)_r_g_b/0.22)]",
  destructive: "shadow-[inset_0_0_0_1px_rgb(from_var(--destructive)_r_g_b/0.5)]",
};

export type ButtonProps = React.ComponentProps<typeof BaseButton> &
  VariantProps<typeof face> & {
    /** Show the out-of-register second impression. On by default where the variant has one. */
    register?: boolean;
    /** Keeps the width and drifts the plate while work is in progress. */
    loading?: boolean;
  };

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonProps["variant"]; size?: ButtonProps["size"]; className?: string } = {}) {
  // For links styled as buttons (no plate): a single flat element.
  return cn(
    root({ variant, size }),
    face({ variant, size }),
    // the face's corners follow its parent's; here there is no parent, so the radius is given again
    "w-auto items-center rounded-[var(--btn-radius)] [--reg:0px]",
    className,
  );
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  register = true,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const plate = register ? plateColor[variant ?? "primary"] : undefined;
  return (
    <BaseButton
      data-slot="moon-button"
      data-variant={variant}
      data-loading={loading ? "" : undefined}
      aria-busy={loading || undefined}
      disabled={disabled}
      className={cn(root({ variant, size }), variant === "secondary" && "[--reg:1.5px]", !plate && "[--reg:0px]", className)}
      {...props}
    >
      {plate && (
        <span
          aria-hidden
          data-slot="moon-button-plate"
          className={cn(
            "absolute inset-0 z-0 rounded-[inherit] translate-x-(--reg-x) translate-y-(--reg-y)",
            // the register slide is the last thing to settle; the press depth rides on `transform` with the
            // face's own timing, so the plate goes down with the face and never peeks out above it
            "[--btn-depth:var(--moon-tempo-release)] group-active/button:[--btn-depth:70ms]",
            "[transition:translate_var(--moon-tempo-drift)_var(--moon-ease-quiet),transform_var(--btn-depth)_var(--moon-ease-quiet)] motion-reduce:transition-none",
            "group-active/button:translate-x-0 group-active/button:translate-y-0 group-active/button:[transform:translateY(1px)] motion-reduce:group-active/button:[transform:none]",
            "motion-safe:group-data-[loading]/button:animate-[moon-plate-drift_1.8s_cubic-bezier(.45,0,.55,1)_infinite] group-data-[loading]/button:translate-x-0 group-data-[loading]/button:translate-y-0",
            "group-disabled/button:hidden group-data-[disabled]/button:hidden",
            plate,
          )}
        />
      )}
      <span data-slot="moon-button-face" className={face({ variant, size })}>
        {children}
      </span>
    </BaseButton>
  );
}
