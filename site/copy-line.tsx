"use client";

import { useEffect, useRef, useState } from "react";
import { CopyMark, inkEdge, Turn } from "@/registry/moonlit/copy-button";
import { cn } from "@/lib/utils";

/**
 * A command on one line: press anywhere on it to copy. The visible text, the
 * accessible name and the clipboard are the same `value`, always. Once the
 * clipboard write has resolved the line turns over into "Copied to clipboard",
 * then turns back: the same movement, mark and timing as every other copy on
 * the site (registry/moonlit/copy-button.tsx). There is one copy effect
 * everywhere, so change it there. If the browser refuses, the line becomes a
 * read-only field with the text selected, so it can be copied by hand; it
 * stays until it loses focus or Escape is pressed.
 */
export function CopyLine({ value, bare = false, children, className }: { value: string; /** No box of its own: it lies in something that has one. */ bare?: boolean; /** The command as it is shown, where some of it is set apart. */ children?: React.ReactNode; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const self = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const refocus = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (state === "failed") field.current?.select();
    if (state === "idle" && refocus.current) {
      refocus.current = false;
      self.current?.focus();
    }
  }, [state]);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      inkEdge(self.current);
      timer.current = setTimeout(() => setState("idle"), 2400);
    } catch {
      setState("failed");
    }
  };

  const box = cn(
    "flex h-11 w-full min-w-0 items-center gap-3 text-left font-mono text-[12.5px]",
    !bare && "rounded-xl bg-background/80 pr-3 pl-4 shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.28)]",
  );
  return (
    <div className={cn("flex min-w-0", className)}>
      {state === "failed" ? (
        <label className={cn(box, "text-foreground focus-within:outline-2 focus-within:outline-solid focus-within:outline-ring")}>
          <span aria-hidden className="text-muted-foreground select-none">
            $
          </span>
          <input
            ref={field}
            readOnly
            autoFocus
            value={value}
            aria-label="Couldn't copy. The command is selected: copy it with your keyboard"
            onFocus={(e) => e.currentTarget.select()}
            onBlur={() => setState("idle")}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                refocus.current = true;
                setState("idle");
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-foreground outline-none"
          />
          {/* the browser said no: say how to finish by hand (only ever rendered after a click, so navigator exists) */}
          <span aria-hidden className="shrink-0 font-sans text-[11.5px] text-muted-foreground">
            Copy with {/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘C" : "Ctrl+C"}
          </span>
        </label>
      ) : (
        <button
          ref={self}
          type="button"
          data-copy-surface
          onClick={copy}
          aria-label={`Copy: ${value}`}
          className={cn(
            box,
            "quiet group/copy text-muted-foreground [--copy-surface-border:0px]",
            "hover:text-foreground",
            !bare && "hover:shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.45)] active:scale-[0.98]",
            "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring",
          )}
        >
          <span aria-hidden className="text-muted-foreground select-none">
            $
          </span>
          {children ? (
            <span className="min-w-0 flex-1 truncate">{state === "copied" ? <span className="text-foreground">Copied. Paste it in your project.</span> : children}</span>
          ) : (
            <Turn to="Copied to clipboard" turned={state === "copied"} className="flex-1">
              {value}
            </Turn>
          )}
          <CopyMark state={state === "copied" ? "copied" : "idle"} className="ml-auto" />
        </button>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy. The command is selected; copy it with your keyboard." : ""}
      </span>
    </div>
  );
}
