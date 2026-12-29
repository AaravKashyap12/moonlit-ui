import { useId } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./badge.css";

export const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-sm font-medium whitespace-nowrap transition-colors duration-(--moon-tempo-swap) ease-(--moon-ease-quiet) [&>svg]:size-3 [&>svg]:shrink-0",
  {
    variants: {
      tone: { neutral: "", success: "", warning: "", destructive: "" },
      appearance: { soft: "", solid: "", outline: "bg-transparent shadow-[inset_0_0_0_1px_var(--badge-line)]" },
      size: { sm: "h-5 px-1.5 text-[12px]", md: "h-6 px-2 text-[13px]" },
    },
    compoundVariants: [
      { tone: "neutral", appearance: "soft", class: "bg-secondary text-secondary-foreground" },
      { tone: "neutral", appearance: "solid", class: "bg-primary text-primary-foreground" },
      { tone: "neutral", appearance: "outline", class: "text-foreground [--badge-line:var(--moon-border-strong)]" },
      { tone: "success", appearance: "soft", class: "bg-(--moon-success-soft) text-(--moon-success)" },
      { tone: "success", appearance: "solid", class: "bg-(--moon-success) text-(--moon-success-foreground)" },
      { tone: "success", appearance: "outline", class: "text-(--moon-success) [--badge-line:rgb(from_var(--moon-success)_r_g_b/0.4)]" },
      { tone: "warning", appearance: "soft", class: "bg-(--moon-warning-soft) text-(--moon-warning)" },
      { tone: "warning", appearance: "solid", class: "bg-(--moon-warning) text-(--moon-warning-foreground)" },
      { tone: "warning", appearance: "outline", class: "text-(--moon-warning) [--badge-line:rgb(from_var(--moon-warning)_r_g_b/0.4)]" },
      { tone: "destructive", appearance: "soft", class: "bg-(--moon-destructive-soft) text-destructive" },
      { tone: "destructive", appearance: "solid", class: "bg-destructive text-(--moon-destructive-foreground)" },
      { tone: "destructive", appearance: "outline", class: "text-destructive [--badge-line:rgb(from_var(--destructive)_r_g_b/0.4)]" },
    ],
    defaultVariants: { tone: "neutral", appearance: "soft", size: "md" },
  },
);

/**
 * How far along something is, as a moon: 0 is new, a bare ring; 0.5 is half;
 * 1 is full. It is told by shape, so it reads without colour, and when
 * `phase` changes the edge of the light moves across to its new place.
 */
function Moon({ phase }: { phase: number }) {
  const id = useId();
  return (
    <svg data-slot="moon-badge-moon" className="moon-badge-moon" viewBox="0 0 12 12" aria-hidden focusable="false" style={{ "--phase": phase } as React.CSSProperties}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="12" height="12">
        <path d="M6 0h6v12H6z" fill="#fff" />
        <ellipse data-edge="dark" cx="6" cy="6" rx="5.5" ry="5.5" fill="#000" />
        <ellipse data-edge="light" cx="6" cy="6" rx="5.5" ry="5.5" fill="#fff" />
      </mask>
      <circle cx="6" cy="6" r="4.9" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="6" cy="6" r="5.5" fill="currentColor" mask={`url(#${id})`} />
    </svg>
  );
}

export type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    /** How far along it is, from 0 to 1, drawn as a small moon before the word. Leave it out for a plain label. */
    phase?: number;
  };

/** A short status or label, one or two words, beside the thing it describes. */
export function Badge({ className, tone, appearance, size, phase, children, ...props }: BadgeProps) {
  return (
    <span data-slot="moon-badge" data-tone={tone ?? "neutral"} className={cn(badgeVariants({ tone, appearance, size }), className)} {...props}>
      {phase !== undefined && <Moon phase={Math.min(1, Math.max(0, phase))} />}
      {children}
    </span>
  );
}
