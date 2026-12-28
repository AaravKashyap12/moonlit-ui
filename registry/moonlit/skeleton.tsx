"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./skeleton.css";

/*
 * Skeleton that develops.
 *
 * There is no shimmer. A placeholder starts as blank paper and deepens to its
 * tone once, slowly, like a print coming up in the developer tray, then holds
 * still for as long as the wait lasts. The ramp is slow to start, so a load that
 * finishes quickly never flashes grey at all.
 *
 * When the content arrives it takes the placeholder's place in the same grid
 * cell: the placeholder clears under a 2 px blur while the content settles out
 * of one. Text bones are measured in line boxes (1lh), so a SkeletonText set in
 * the same type as the text it stands for occupies exactly the same height.
 * Under reduced motion the placeholder is shown at full tone and the swap is a
 * short fade.
 */

/** The theme's --moon-ease-quiet: starts at once, then a long settle. */
const QUIET = [0.2, 0.8, 0.12, 1] as const;

/** One placeholder shape. Size and round it with classes: `h-10 w-10 rounded-full`. */
export function Skeleton({ className, ...props }: ComponentProps<"span">) {
  return <span aria-hidden data-slot="moon-skeleton" className={cn("moon-skeleton-bone", className)} {...props} />;
}

export type SkeletonTextProps = Omit<ComponentProps<"span">, "children"> & {
  /** Number of lines. */
  lines?: number;
  /** Width of each line, as CSS lengths or fractions (0.6 = 60%). The last value repeats. Defaults to full lines with a shorter last line. */
  widths?: (string | number)[];
};

/**
 * Lines of text, one line box each. Give it the same font size and line height
 * as the text it stands for, and it takes exactly the same space.
 */
export function SkeletonText({ lines = 1, widths, className, ...props }: SkeletonTextProps) {
  const width = (i: number) => {
    const w = widths?.length ? widths[Math.min(i, widths.length - 1)] : lines > 1 && i === lines - 1 ? 0.62 : 1;
    return typeof w === "number" ? `${w * 100}%` : w;
  };
  return (
    <span aria-hidden data-slot="moon-skeleton-text" className={cn("block", className)} {...props}>
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="moon-skeleton-line" style={{ width: width(i) } as CSSProperties}>
          <span className="moon-skeleton-bone" />
        </span>
      ))}
    </span>
  );
}

export type SkeletonSwapProps = Omit<ComponentProps<"div">, "children"> & {
  /** While true the placeholder shows and the region is aria-busy. */
  loading: boolean;
  /** The placeholder: Skeleton and SkeletonText laid out like the content. */
  placeholder: ReactNode;
  /** Optional: what is loading, announced politely as "Loading …" to screen readers. */
  label?: string;
  children?: ReactNode;
};

/**
 * Holds a region's layout while it loads. The placeholder and the content share
 * one grid cell, so the swap is a crossfade in place and nothing around it moves.
 */
export function SkeletonSwap({ loading, placeholder, label, className, children, ...props }: SkeletonSwapProps) {
  const reduced = useReducedMotion() ?? false;
  const fadeOut = reduced
    ? { opacity: 0, transition: { duration: 0.1, ease: QUIET } }
    : { opacity: 0, filter: "blur(2px)", transition: { duration: 0.24, ease: QUIET } };
  return (
    <div
      data-slot="moon-skeleton-swap"
      data-loading={loading ? "" : undefined}
      aria-busy={loading || undefined}
      className={cn("grid grid-cols-[minmax(0,1fr)] [&>*]:col-start-1 [&>*]:row-start-1", className)}
      {...props}
    >
      <AnimatePresence initial={false}>
        {loading ? (
          <motion.div
            key="placeholder"
            aria-hidden
            data-slot="moon-skeleton-placeholder"
            className="min-w-0"
            initial={false}
            animate={{ opacity: 1, filter: "blur(0px)", transition: { duration: 0.24, ease: QUIET }, transitionEnd: { filter: "none" } }}
            exit={fadeOut}
          >
            {placeholder}
          </motion.div>
        ) : (
          <motion.div
            key="content"
            data-slot="moon-skeleton-content"
            className="min-w-0"
            initial={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
            animate={{
              opacity: 1,
              filter: "blur(0px)",
              transition: reduced ? { duration: 0.1, ease: QUIET } : { duration: 0.52, ease: QUIET },
              transitionEnd: { filter: "none" },
            }}
            // Going back to loading: the content steps aside; the new placeholder develops from blank.
            exit={{ opacity: 0, transition: { duration: reduced ? 0.1 : 0.24, ease: QUIET } }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
      {label && (
        <span role="status" className="sr-only">
          {loading ? `Loading ${label}` : ""}
        </span>
      )}
    </div>
  );
}
