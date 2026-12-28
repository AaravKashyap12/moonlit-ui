"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./popover.css";

/*
 * Popover that grows out of its trigger.
 *
 * The panel scales up from Base UI's --transform-origin, which sits at the tip
 * of its arrow, so it visibly comes out of the control that opened it. When the
 * panel meets the edge of its boundary and is shifted along it, the arrow is not
 * left behind at the centre: it slides along the panel's edge, frame for frame,
 * to stay aimed at the trigger, and the growth origin moves with it. If the
 * trigger is beyond the panel's rounded corner, the arrow fades rather than
 * pointing at nothing.
 *
 * Opening from the keyboard skips the growth (an 80 ms fade); Escape closes at
 * once. Everything else settles: it is readable within 80 ms and comes to rest
 * over --moon-tempo-open; pointer closes let go over --moon-tempo-close.
 */

/** Groups the trigger and the panel. Base UI Popover.Root props. */
export function Popover(props: ComponentProps<typeof BasePopover.Root>) {
  return <BasePopover.Root {...props} />;
}

/** The control that opens the panel. Render your own with `render={<Button />}`. */
export function PopoverTrigger({ className, ...props }: ComponentProps<typeof BasePopover.Trigger>) {
  return <BasePopover.Trigger data-slot="moon-popover-trigger" className={className} {...props} />;
}

export type PopoverContentProps = ComponentProps<typeof BasePopover.Popup> &
  Pick<
    ComponentProps<typeof BasePopover.Positioner>,
    "side" | "align" | "sideOffset" | "alignOffset" | "collisionPadding" | "collisionBoundary" | "collisionAvoidance" | "arrowPadding"
  > & {
    /** Show the arrow. On by default. */
    arrow?: boolean;
  };

/**
 * The panel: portal, positioner, arrow and popup. Focus moves into it on open
 * and returns to the trigger on close; Escape and an outside press dismiss it.
 */
export function PopoverContent({
  side = "bottom",
  align = "center",
  sideOffset = 10,
  alignOffset,
  collisionPadding = 8,
  collisionBoundary,
  collisionAvoidance,
  arrowPadding = 14,
  arrow = true,
  className,
  children,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={collisionBoundary}
        collisionAvoidance={collisionAvoidance}
        arrowPadding={arrowPadding}
        className="moon-popover-positioner"
      >
        <BasePopover.Popup data-slot="moon-popover" className={cn("moon-popover-popup", className)} {...props}>
          {arrow && (
            <BasePopover.Arrow data-slot="moon-popover-arrow" className="moon-popover-arrow">
              <svg width="20" height="10" viewBox="0 0 20 10" aria-hidden>
                {/* the fill covers the panel's hairline where the two meet */}
                <path className="moon-popover-arrow-fill" d="M0 9.5C4.6 9.5 7.2 1.5 10 1.5S15.4 9.5 20 9.5V10H0Z" />
                <path className="moon-popover-arrow-rule" d="M0 9.5C4.6 9.5 7.2 1.5 10 1.5S15.4 9.5 20 9.5" />
              </svg>
            </BasePopover.Arrow>
          )}
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

/** The panel's heading; labels the popup for assistive technology. */
export function PopoverTitle({ className, ...props }: ComponentProps<typeof BasePopover.Title>) {
  return <BasePopover.Title data-slot="moon-popover-title" className={cn("text-sm font-medium text-foreground", className)} {...props} />;
}

/** A short line under the title; describes the popup for assistive technology. */
export function PopoverDescription({ className, ...props }: ComponentProps<typeof BasePopover.Description>) {
  return <BasePopover.Description data-slot="moon-popover-description" className={cn("text-[13px]/[18px] text-muted-foreground", className)} {...props} />;
}

/** Closes the panel. Render your own with `render={<Button />}`. */
export function PopoverClose(props: ComponentProps<typeof BasePopover.Close>) {
  return <BasePopover.Close data-slot="moon-popover-close" {...props} />;
}
