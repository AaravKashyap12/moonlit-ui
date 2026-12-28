"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./switch.css";

type SwitchProps = Omit<React.ComponentProps<typeof BaseSwitch.Root>, "className"> & {
  className?: string;
  size?: "sm" | "md";
};

/**
 * A lever switch. The thumb is a small paper block on a track that inks in
 * when on. On pointerdown the block stretches toward where it is going
 * (transform only, 160 ms); released, it slides to the far stop and comes to
 * rest over 360 ms. Everything is a transition, so toggling again mid-slide turns it
 * back from where it is. Keyboard toggles take 90 ms. On reads from the
 * position and the inked track, not from colour. Under reduced motion the
 * thumb jumps and the ink fades.
 */
export function Switch({ className, size = "md", ...props }: SwitchProps) {
  return (
    <BaseSwitch.Root
      data-slot="moon-switch"
      data-size={size}
      className={cn("moon-lever moon-target", size === "md" ? "h-[22px] w-10" : "h-[18px] w-8", className)}
      {...props}
    >
      <span aria-hidden data-slot="moon-switch-ink" className="moon-lever-ink" />
      <BaseSwitch.Thumb data-slot="moon-switch-thumb" className="moon-lever-thumb" />
    </BaseSwitch.Root>
  );
}
