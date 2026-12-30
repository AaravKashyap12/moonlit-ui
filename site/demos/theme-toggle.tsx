"use client";

import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/theme-toggle";

/** A small shop front with the toggle where it belongs. The engraving is printed twice, once for each ink. */
function Front({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[520px] overflow-hidden rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
      <div className="flex h-14 items-center gap-5 border-b pr-2.5 pl-5">
        <span className="text-[15px] font-medium tracking-[-0.01em] text-foreground">Ferrow &amp; Co.</span>
        <span className="text-[13px]/[18px] text-muted-foreground max-sm:hidden">Catalogue</span>
        <span className="text-[13px]/[18px] text-muted-foreground max-sm:hidden">Journal</span>
        <span className="ml-auto flex">{children}</span>
      </div>
      <div className="relative aspect-[16/9] bg-foreground/[0.035]">
        {[false, true].map((night) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={String(night)} src={`/art/shop-lantern${night ? "-night" : ""}.avif`} alt="" draggable={false} className={cn("absolute inset-0 size-full object-cover", night ? "hidden dark:block" : "dark:hidden")} />
        ))}
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "segmented")
    return (
      <div className="mx-auto flex w-full max-w-[480px] flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[14px] bg-card px-5 py-4 shadow-(--moon-elevation-sheet)">
        <div>
          <p className="text-sm font-medium text-foreground">Appearance</p>
          <p className="text-[13px]/[18px] text-muted-foreground">System follows your device.</p>
        </div>
        <ThemeToggle variant="segmented" />
      </div>
    );
  return <Front>{state === "dropdown" ? <ThemeToggle variant="dropdown" /> : state === "sky" ? <ThemeToggle variant="sky" /> : <ThemeToggle />}</Front>;
}

/** A small sheet of the page, held in the tile. Each run the light comes out of the disc at its corner, or goes back into it. */
function MiniPage({ inverted }: { inverted?: boolean }) {
  return (
    <div className={cn("absolute inset-0 flex flex-col gap-2 p-3.5", inverted ? "bg-foreground" : "bg-card")}>
      <div className="flex items-center gap-1.5">
        <span className={cn("size-2.5 rounded-full", inverted ? "bg-background" : "bg-foreground")} />
        <span className={cn("h-1.5 w-10 rounded-full", inverted ? "bg-background/60" : "bg-foreground/50")} />
      </div>
      <span className={cn("mt-1 h-2.5 w-28 rounded-full", inverted ? "bg-background" : "bg-foreground")} />
      <span className={cn("h-1.5 w-36 rounded-full", inverted ? "bg-background/35" : "bg-foreground/25")} />
      <span className={cn("h-1.5 w-24 rounded-full", inverted ? "bg-background/35" : "bg-foreground/25")} />
      <span className={cn("mt-auto h-4 w-14 rounded-[5px]", inverted ? "bg-background" : "bg-foreground")} />
    </div>
  );
}

function Tile({ run }: { run: number }) {
  // odd runs end at night
  const night = run % 2 === 1;
  return (
    <div className="relative h-[118px] w-[200px] overflow-hidden rounded-[10px] shadow-[0_0_0_0.5px_var(--moon-border-strong)]">
      <MiniPage inverted />
      <div className="absolute inset-0 transition-[clip-path] duration-900 ease-(--moon-ease-quiet) motion-reduce:transition-none" style={{ clipPath: `circle(${night ? 0 : 240}px at 180px 20px)` }}>
        <MiniPage />
      </div>
      <span aria-hidden className="absolute top-3.5 right-3.5 size-3 rounded-full bg-[#ffc93a]" />
      <span aria-hidden className="absolute top-3.5 right-3.5 size-3 rounded-full bg-[#eef1f8] transition-opacity duration-500" style={{ opacity: night ? 1 : 0 }} />
    </div>
  );
}

function Default() {
  return (
    <button className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-200">Dark mode</button>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
