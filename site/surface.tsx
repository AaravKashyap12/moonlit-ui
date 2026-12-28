"use client";

import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * The inset well a live specimen sits in: one recessed surface for every
 * Signature moment and the agent handoff. In light it is paper a shade under
 * the card; in dark it is cut back to the page's own ink and the sheets inside it
 * lift a step (a scoped --card), so an invoice never melts into its frame.
 */
export const WELL = cn(
  "relative rounded-[16px]",
  "bg-[color-mix(in_oklab,var(--background),var(--foreground)_3%)] shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.07)]",
  "dark:bg-background dark:shadow-[inset_0_0_0_0.5px_rgb(255_255_255/0.06)]",
  "dark:[--card:color-mix(in_oklab,var(--popover),var(--foreground)_4%)]",
);

/**
 * Light for sheets lying on the page, one light high left. Scoped: it retunes
 * the sheet elevation of every specimen inside. Paper: a 1 px contact edge at
 * 8% ink and a 0 2px 4px shadow at 4%. Ink: a 9% warm-white top edge over a
 * darker contact seam. A sheet lying down casts almost nothing; only a slip that
 * moves earns a real shadow, and that stays the component's own.
 */
export const LYING = cn(
  "[--elevation-sheet:0_0_0_1px_rgb(28_25_23/0.08),0_2px_4px_rgb(28_25_23/0.04)]",
  "dark:[--elevation-sheet:inset_0_1px_0_rgb(255_247_235/0.09),0_0_0_1px_rgb(0_0_0/0.55),0_2px_4px_rgb(0_0_0/0.32)]",
);

/** The open affordance's spring: about 2 px of travel, leaning out slowly and settling without overshoot. */
const NUDGE = { type: "spring", bounce: 0, visualDuration: 0.6 } as const;

/**
 * An up-right arrow that leans 1.5 px toward where it goes when its link is
 * hovered (a real mouse; motion's hover ignores touch). Put `whileHover="on"`
 * on the motion link around it. Still under reduced motion.
 */
export function NudgeArrow({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      className="inline-flex"
      variants={{ off: { x: 0, y: 0 }, on: reduce ? { x: 0, y: 0 } : { x: 1.5, y: -1.5 } }}
      transition={NUDGE}
    >
      <ArrowUpRight className={cn("size-3.5", className)} />
    </motion.span>
  );
}
