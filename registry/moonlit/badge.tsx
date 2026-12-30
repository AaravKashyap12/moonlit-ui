import { useId } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./badge.css";

/*
 * Badge: where something stands, in a word and a moon.
 *
 * The moon says how far along it is by its shape, so it reads without colour:
 * it waxes as the work goes on, is full when it's done, and wanes when time is
 * running out. Work that is late, on hold or void has a mark of its own, cut
 * from the same disc. In a table or a list use appearance="plain": the word in
 * ordinary ink, the colour kept to the moon, and no box around any of it.
 */

export const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center rounded-sm whitespace-nowrap transition-colors duration-(--moon-tempo-swap) ease-(--moon-ease-quiet) [&>svg]:shrink-0",
  {
    variants: {
      tone: { neutral: "", success: "", warning: "", destructive: "" },
      appearance: {
        soft: "gap-1.5 font-medium",
        solid: "gap-1.5 font-medium",
        outline: "gap-1.5 bg-transparent font-medium shadow-[inset_0_0_0_1px_var(--badge-line)]",
        plain: "gap-2 text-foreground",
      },
      size: { sm: "h-5 px-1.5 text-[12px] [&>svg]:size-[11px]", md: "h-6 px-2 text-[13px] [&>svg]:size-3" },
    },
    compoundVariants: [
      { tone: "neutral", appearance: "soft", class: "bg-secondary text-secondary-foreground" },
      { tone: "neutral", appearance: "solid", class: "bg-primary text-primary-foreground" },
      { tone: "neutral", appearance: "outline", class: "text-foreground [--badge-line:var(--moon-border-strong)]" },
      { tone: "success", appearance: "soft", class: "bg-(--moon-success-soft) text-(--moon-success)" },
      { tone: "success", appearance: "solid", class: "bg-(--moon-success) text-(--moon-success-foreground)" },
      { tone: "success", appearance: "outline", class: "text-(--moon-success) [--badge-line:rgb(from_var(--moon-success)_r_g_b/0.4)]" },
      { tone: "success", appearance: "plain", class: "[--badge-moon:var(--moon-success)]" },
      { tone: "warning", appearance: "soft", class: "bg-(--moon-warning-soft) text-(--moon-warning)" },
      { tone: "warning", appearance: "solid", class: "bg-(--moon-warning) text-(--moon-warning-foreground)" },
      { tone: "warning", appearance: "outline", class: "text-(--moon-warning) [--badge-line:rgb(from_var(--moon-warning)_r_g_b/0.4)]" },
      { tone: "warning", appearance: "plain", class: "[--badge-moon:var(--moon-warning)]" },
      { tone: "destructive", appearance: "soft", class: "bg-(--moon-destructive-soft) text-(--moon-destructive-text)" },
      { tone: "destructive", appearance: "solid", class: "bg-destructive text-(--moon-destructive-foreground)" },
      { tone: "destructive", appearance: "outline", class: "text-(--moon-destructive-text) [--badge-line:rgb(from_var(--destructive)_r_g_b/0.4)]" },
      { tone: "destructive", appearance: "plain", class: "[--badge-moon:var(--destructive)]" },
      { appearance: "plain", class: "px-0" },
    ],
    defaultVariants: { tone: "neutral", appearance: "soft", size: "md" },
  },
);

export type MoonMark = "late" | "hold" | "void";
export type MoonProps = {
  /** 0 is new, a bare ring; 0.5 is half; 1 is full. Past 1 it wanes: 1.5 is half gone, 2 is gone. */
  phase?: number;
  /** Late, on hold or void: said by a mark instead of a phase. */
  mark?: MoonMark;
  /** Work is going on, for who knows how long: the moon turns. */
  busy?: boolean;
  className?: string;
};

/** The moon by itself, for a place with its own words. It takes the colour of the text around it. */
export function Moon({ phase = 0, mark, busy, className }: MoonProps) {
  const id = useId();
  const p = mark ? (mark === "void" ? 0 : 1) : Math.min(2, Math.max(0, phase));
  return (
    <svg
      data-slot="moon-badge-moon"
      data-waning={p > 1 || undefined}
      data-busy={(busy && !mark) || undefined}
      className={cn("moon-badge-moon", className)}
      viewBox="0 0 12 12"
      width="12"
      height="12"
      aria-hidden
      focusable="false"
      style={{ "--phase": Number((p > 1 ? 2 - p : p).toFixed(4)) } as React.CSSProperties}
    >
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="12" height="12">
        <g data-lit>
          <path d="M6 0h6v12H6z" fill="#fff" />
          <ellipse data-edge="dark" cx="6" cy="6" rx="5.5" ry="5.5" fill="#000" />
          <ellipse data-edge="light" cx="6" cy="6" rx="5.5" ry="5.5" fill="#fff" />
        </g>
        {mark === "late" && <path data-cut d="M6 3.1v3.3M6 8.75v.05" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />}
        {mark === "hold" && <path data-cut d="M4.55 4.2v3.6M7.45 4.2v3.6" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />}
      </mask>
      <circle cx="6" cy="6" r="4.9" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="6" cy="6" r="5.5" fill="currentColor" mask={`url(#${id})`} />
      {mark === "void" && <path data-cut d="M2.7 9.3 9.3 2.7" stroke="currentColor" strokeWidth="1.2" />}
    </svg>
  );
}

export type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & Omit<MoonProps, "className">;

/** A short status or label, one or two words, beside the thing it describes. Give it a phase, a mark or neither. */
export function Badge({ className, tone, appearance, size, phase, mark, busy, children, ...props }: BadgeProps) {
  return (
    <span data-slot="moon-badge" data-tone={tone ?? "neutral"} className={cn(badgeVariants({ tone, appearance, size }), className)} {...props}>
      {(phase !== undefined || mark || busy) && <Moon phase={phase} mark={mark} busy={busy} />}
      {children}
    </span>
  );
}
