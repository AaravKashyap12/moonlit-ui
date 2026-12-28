import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./badge.css";

export const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-sm font-medium [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      tone: { neutral: "", brand: "", success: "", warning: "", destructive: "" },
      appearance: {
        soft: "",
        solid: "",
        outline: "border bg-transparent",
        /** A rubber stamp: inked outline, set in capitals, a touch off square. */
        stamp:
          "rounded-[5px] border-[1.5px] border-current bg-transparent font-medium [--stamp-rotate:0deg] rotate-[-2deg]",
      },
      size: { sm: "h-5 px-1.5 text-xs", md: "h-6 px-2 text-xs" },
    },
    compoundVariants: [
      { tone: "neutral", appearance: "soft", class: "bg-secondary text-secondary-foreground" },
      { tone: "neutral", appearance: "solid", class: "bg-primary text-primary-foreground" },
      { tone: "neutral", appearance: "outline", class: "border-(--moon-border-strong) text-foreground" },
      { tone: "brand", appearance: "soft", class: "bg-(--moon-brand-soft) text-(--moon-brand)" },
      { tone: "brand", appearance: "solid", class: "bg-(--moon-brand) text-(--moon-brand-foreground)" },
      { tone: "brand", appearance: "outline", class: "border-(--moon-brand)/40 text-(--moon-brand)" },
      { tone: "success", appearance: "soft", class: "bg-(--moon-success-soft) text-(--moon-success)" },
      { tone: "success", appearance: "solid", class: "bg-(--moon-success) text-(--moon-success-foreground)" },
      { tone: "success", appearance: "outline", class: "border-(--moon-success)/40 text-(--moon-success)" },
      { tone: "warning", appearance: "soft", class: "bg-(--moon-warning-soft) text-(--moon-warning)" },
      { tone: "warning", appearance: "solid", class: "bg-(--moon-warning) text-(--moon-warning-foreground)" },
      { tone: "warning", appearance: "outline", class: "border-(--moon-warning)/40 text-(--moon-warning)" },
      { tone: "destructive", appearance: "soft", class: "bg-(--moon-destructive-soft) text-destructive" },
      { tone: "destructive", appearance: "solid", class: "bg-destructive text-(--moon-destructive-foreground)" },
      { tone: "destructive", appearance: "outline", class: "border-destructive/40 text-destructive" },
      { tone: "neutral", appearance: "stamp", class: "text-foreground" },
      { tone: "brand", appearance: "stamp", class: "text-(--moon-brand)" },
      { tone: "success", appearance: "stamp", class: "text-(--moon-success)" },
      { tone: "warning", appearance: "stamp", class: "text-(--moon-warning)" },
      { tone: "destructive", appearance: "stamp", class: "text-destructive" },
    ],
    defaultVariants: { tone: "neutral", appearance: "soft", size: "md" },
  },
);

type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    /** A small status dot before the label. */
    dot?: boolean;
    /**
     * Press the badge in like a rubber stamp when it mounts. Give the badge a
     * new `key` when its status changes and it stamps again.
     */
    stamp?: boolean;
  };

export function Badge({ className, tone, appearance, size, dot, stamp, children, ...props }: BadgeProps) {
  return (
    <span
      data-slot="moon-badge"
      data-variant={tone ?? "neutral"}
      data-stamp={stamp ? "" : undefined}
      className={cn(
        badgeVariants({ tone, appearance, size }),
        stamp && "animate-[moon-stamp_340ms_var(--moon-ease-out)_both] motion-reduce:animate-none",
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden
          className={cn("size-1.5 rounded-full bg-current", stamp && "animate-[moon-ink-spread_600ms_var(--moon-ease-out)_180ms_both]")}
        />
      )}
      {children}
    </span>
  );
}
