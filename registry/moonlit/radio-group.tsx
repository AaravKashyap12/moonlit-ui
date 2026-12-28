"use client";

import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./radio-group.css";

/*
 * Radio: a punched hole.
 *
 * The ring gives under the finger on pointerdown and settles back on release.
 * When chosen, the ink dot seats in it (scale 0.6 → 1, 360 ms), the way a
 * punch seats; the old dot leaves in 220 ms, so the choice crossfades. All of
 * it is transitions, so a reversed choice turns back from where it is. Nothing
 * plays on first render, and under reduced motion the dot only fades.
 */

/** A set of radios. Arrow keys move and choose at once; Tab leaves the group. */
export function RadioGroup({ className, ...props }: Omit<React.ComponentProps<typeof BaseRadioGroup>, "className"> & { className?: string }) {
  return <BaseRadioGroup data-slot="moon-radio-group" className={cn("grid gap-3", className)} {...props} />;
}

const ring = [
  "moon-punch-ring moon-target peer relative flex size-[18px] shrink-0 items-center justify-center rounded-full bg-card outline-none",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
  "data-disabled:cursor-not-allowed data-disabled:opacity-45",
];

type RadioProps = Omit<React.ComponentProps<typeof BaseRadio.Root>, "className"> & { className?: string };

/** The ink dot. Decorative; the radio's checked state carries the meaning. */
function Dot() {
  return <span aria-hidden data-slot="moon-radio-dot" className="moon-punch-dot" />;
}

/**
 * A radio whose dot seats when chosen, like a punch. Arrow keys choose at once; the dot is readable within
 * 80 ms, so repeated use never waits for it.
 */
export function Radio({ className, ...props }: RadioProps) {
  return (
    <BaseRadio.Root data-slot="moon-radio" className={cn(ring, className)} {...props}>
      <Dot />
    </BaseRadio.Root>
  );
}

/** A radio presented as a selectable card. Put a title and description inside. */
export function RadioCard({ className, children, ...props }: RadioProps) {
  return (
    <BaseRadio.Root
      data-slot="moon-radio-card"
      className={cn(
        "moon-punch-card group relative flex w-full items-start gap-3 rounded-[12px] bg-card p-4 text-left outline-none",
        "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="moon-punch-ring relative mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-card"
      >
        <Dot />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</span>
    </BaseRadio.Root>
  );
}
