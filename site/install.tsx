"use client";

import { ArrowDown, ArrowRight } from "lucide-react";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { cn } from "@/lib/utils";
import { lightById as partById } from "@/site/light";
import { LIBRARY_NAME, REGISTRY_LIVE } from "@/site/config";
import { installCommand, sourceHref, type PM } from "@/site/prompt";
import { CopyLine } from "@/site/copy-line";

/*
 * Every place the site offers to install a part goes through here. While the
 * registry is unpublished nothing looks like a command you could run: each
 * spot says so and leads to the source instead. Once REGISTRY_LIVE is true the
 * same spots show the real command, and the text shown, its accessible name and
 * the clipboard all come from installCommand().
 */

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring";

/** The hero's line: the command to copy, or the way to the source by hand. */
export function InstallLine({ id, className }: { id: string; className?: string }) {
  const part = partById[id];
  if (REGISTRY_LIVE) return <CopyLine value={installCommand(id)} className={className} />;
  return (
    <a
      href={sourceHref(id)}
      className={cn(
        "group/src flex h-11 min-w-0 items-center gap-3 rounded-xl bg-background/80 pr-3.5 pl-4 text-left",
        "shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.28)] quiet",
        "hover:shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.45)] active:scale-[0.98]",
        focus,
        className,
      )}
    >
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[13.5px] leading-[18px] text-foreground">View the {part?.name ?? id} source</span>
        <span className="truncate text-[11.5px] leading-[15px] text-muted-foreground">Registry not published yet</span>
      </span>
      <ArrowRight aria-hidden className="ml-auto size-3.5 shrink-0 text-muted-foreground drift group-hover/src:translate-x-0.5 motion-reduce:transition-none" />
    </a>
  );
}

/** The chip beside a part's preview: copy the command, or jump to the manual steps. */
export function InstallChip({ id, pm = "npm" }: { id: string; pm?: PM }) {
  const part = partById[id];
  if (REGISTRY_LIVE) {
    const cmd = installCommand(id, pm);
    return (
      <div data-copy-surface className="flex h-8 max-w-full min-w-0 items-center gap-1 rounded-[10px] pr-0.5 pl-3 font-mono sm:max-w-[520px] text-[12px] text-muted-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.18)]">
        <span aria-hidden>$</span>
        <span className="truncate" title={cmd}>
          {cmd}
        </span>
        <CopyButton value={cmd} label={`Copy: ${cmd}`} />
      </div>
    );
  }
  return (
    <a
      href="#installation"
      title={`The ${LIBRARY_NAME} registry is not published yet, so there is no command to copy.`}
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-[13px] text-muted-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.18)]",
        "quiet hover:text-foreground hover:shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.34)]",
        focus,
      )}
    >
      Install by hand
      <span className="sr-only">: the {part?.name ?? id} source, since the registry is not published yet</span>
      <ArrowDown aria-hidden className="size-3.5" />
    </a>
  );
}

/** What the CLI tab says while there is no registry to install from. */
export function RegistryPending() {
  return (
    <div className="rounded-[14px] bg-muted/60 px-4 py-3.5 text-[14px] leading-[22px] text-muted-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.12)]">
      <p className="font-medium text-foreground">No CLI install yet.</p>
      <p className="mt-1 text-pretty">
        The CLI installs from the {LIBRARY_NAME} registry, which is not published. Until it is, use Manual: install the dependencies, then copy the source.
      </p>
    </div>
  );
}
