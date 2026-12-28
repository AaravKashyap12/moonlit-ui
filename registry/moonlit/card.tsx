import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./card.css";

/*
 * Card, as a sheet of paper.
 * `interactive` cards sit on a stack: on hover or when anything inside has
 * keyboard focus, the sheet lifts 2 px and the next sheet shows about 3 px
 * beneath it. It comes up over 400 ms and sets back down over 440.
 */
const cardVariants = cva("card group/card relative flex flex-col rounded-xl text-card-foreground", {
  variants: {
    variant: {
      default: "border-[0.5px] border-(--moon-border-strong) bg-card shadow-(--moon-highlight)",
      muted: "bg-muted",
      /** On a stack; make the whole card clickable through <CardLink>. */
      interactive: "moon-card-stack",
    },
  },
  defaultVariants: { variant: "default" },
});

export type CardProps = React.ComponentProps<"div"> & VariantProps<typeof cardVariants>;

/**
 * A sheet that groups related content. `variant="interactive"` lifts off a
 * paper stack on hover or focus-within; pair it with one <CardLink>.
 */
export function Card({ className, variant, ...props }: CardProps) {
  return <div data-slot="moon-card" data-variant={variant ?? "default"} className={cn(cardVariants({ variant }), className)} {...props} />;
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="moon-card-header" className={cn("flex flex-col gap-1 p-5 pb-0", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="moon-card-title" className={cn("text-sm font-medium text-foreground", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="moon-card-description" className={cn("text-[13px]/[18px] text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="moon-card-content" className={cn("p-5", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="moon-card-footer" className={cn("flex items-center gap-2 border-t px-5 py-3", className)} {...props} />;
}

/** An inset media frame. Its radius is the card's radius minus the inset, so the corners nest. */
export function CardMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="moon-card-media"
      className={cn(
        "relative m-1 mb-0 overflow-hidden rounded-[10px] bg-muted after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_0.5px_var(--moon-border-strong)]",
        className,
      )}
      {...props}
    />
  );
}

/** Makes the whole interactive card clickable while keeping a single, named link. */
export function CardLink({ className, ...props }: React.ComponentProps<"a">) {
  return (
    <a
      data-slot="moon-card-link"
      className={cn("outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']", className)}
      {...props}
    />
  );
}

export { cardVariants };
