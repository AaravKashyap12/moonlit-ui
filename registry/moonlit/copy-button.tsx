"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./copy-button.css";

export type CopyState = "idle" | "copied" | "failed";

/** Longer lines turn as one piece, so they can still end in an ellipsis; words turn letter by letter. */
const LONGEST_WORD = 28;

function Face({ text, side }: { text: string; side: "front" | "back" }) {
  const letters = [...text];
  // 24 ms between letters, closing up on longer words so the last one is never far behind
  const step = letters.length > 1 ? Math.min(24, 240 / (letters.length - 1)) : 0;
  return (
    <span className={`moon-turn-face moon-turn-${side}`} style={{ "--turn-step": `${step.toFixed(1)}ms` } as React.CSSProperties}>
      {letters.length > LONGEST_WORD ? (
        <span className="moon-turn-piece block truncate">{text}</span>
      ) : (
        letters.map((letter, i) => (
          <span key={i} className="moon-turn-piece" style={{ "--i": i } as React.CSSProperties}>
            {letter === " " ? "\u00a0" : letter}
          </span>
        ))
      )}
    </span>
  );
}

/**
 * Words turning over, like type on a drum: `children` rolls up and away while
 * `to` rolls into its place, one letter after another. Set `turned` to show
 * `to`. Without `to`, the word turns into itself: put `moon-turn-host` on a link or
 * button and its label turns while a mouse rests on it.
 *
 * It is made of transitions, so it turns back from wherever it is. Assistive
 * tech reads `children`; announce a change of state separately.
 */
export function Turn({ children, to, turned = false, className }: { children: string; to?: string; turned?: boolean; className?: string }) {
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden data-turned={turned || undefined} className={cn("moon-turn", className)}>
        <Face text={children} side="front" />
        <Face text={to ?? children} side="back" />
      </span>
    </>
  );
}

/**
 * The copy mark: two sheet outlines, drawn for this library at 16 px.
 * On "copied" the top sheet slides off by about 3 px, a faint impression of
 * where it lay stays on the sheet beneath, and a tick draws on the top sheet.
 * On "failed" nothing moves and a small cross is drawn instead.
 * Decorative: the button around it carries the name.
 */
export function CopyMark({ state = "idle", className }: { state?: CopyState; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      data-slot="moon-copy-mark"
      data-state={state}
      className={cn("moon-copy-mark size-4 shrink-0 overflow-visible", className)}
    >
      <defs>
        {/* the top sheet hides the sheet beneath wherever it lies */}
        <mask id={`${id}-under`} maskUnits="userSpaceOnUse" x="-4" y="-6" width="26" height="26">
          <rect x="-4" y="-6" width="26" height="26" fill="white" />
          <g className="moon-copy-mark-top">
            <rect x="5" y="1" width="10" height="11" rx="2.4" fill="black" />
          </g>
        </mask>
        <clipPath id={`${id}-sheet`}>
          <rect x="1.75" y="4.75" width="8.5" height="9.5" rx="1.75" />
        </clipPath>
      </defs>
      <g mask={`url(#${id}-under)`}>
        <rect x="1.75" y="4.75" width="8.5" height="9.5" rx="1.75" stroke="currentColor" strokeWidth="1.25" />
        {/* the impression: where the top sheet lay, left faintly on the sheet beneath */}
        <g clipPath={`url(#${id}-sheet)`} className="moon-copy-mark-impression">
          <rect x="5.75" y="1.75" width="8.5" height="9.5" rx="1.75" stroke="currentColor" strokeWidth="1" fill="currentColor" fillOpacity="0.1" />
        </g>
      </g>
      <g className="moon-copy-mark-top">
        <rect x="5.75" y="1.75" width="8.5" height="9.5" rx="1.75" stroke="currentColor" strokeWidth="1.25" />
        <path className="moon-copy-mark-tick" d="M7.9 6.7 9.4 8.2 12.2 5" pathLength={1} />
        <path className="moon-copy-mark-cross" d="M8.4 4.9l3.2 3.2m0-3.2L8.4 8.1" pathLength={1} />
      </g>
    </svg>
  );
}

export type CopyButtonProps = Omit<React.ComponentProps<typeof BaseButton>, "value" | "onCopy" | "children" | "onError"> & {
  /** The label variant's resting words. Default "Copy". They turn over into "Copied". */
  children?: string;
  /** The text to copy, or a function that returns it (it may throw or reject; that shows the failed state). */
  value: string | (() => string | Promise<string>);
  /** `icon` is a 32 px icon button; "Copied" turns in beside it. `label` shows words that turn over into "Copied". */
  variant?: "icon" | "label";
  /** Accessible name. Defaults to "Copy". On the label variant it should start with the visible word. */
  label?: string;
  /** How long the result stays, in ms. */
  duration?: number;
  onCopied?: (text: string) => void;
  onError?: (error: unknown) => void;
};

const words: Record<Exclude<CopyState, "idle">, string> = { copied: "Copied", failed: "Failed" };

/** The surface's edge inks once on success, then dries slowly. */
const PULSE: Keyframe[] = [
  { opacity: 0, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" },
  { opacity: 1, offset: 0.24, easing: "cubic-bezier(0.4, 0, 0.3, 1)" },
  { opacity: 0 },
];

/** One edge pulse on a `data-copy-surface`. Returns the animation, so a repeat can restart it. */
export function inkEdge(surface: HTMLElement | null | undefined): Animation | null {
  if (!surface?.animate) return null;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    return surface.animate(PULSE, { duration: reduced ? 200 : 760, pseudoElement: "::after" });
  } catch {
    // no pseudo-element animation here: the mark and the word still say it worked
    return null;
  }
}

/**
 * Copy, as a carbon copy: the top sheet slides off, a tick is drawn on it and
 * the words turn over into "Copied". Success shows only after the clipboard
 * write resolves; a refused write shows an honest failed state. Both are
 * announced politely. Everything turns back after `duration`.
 *
 * Put `data-copy-surface` on the bar or block that holds the value (an
 * install command, a code block): on each successful copy its edge darkens
 * once and dries slowly. Failure never pulses.
 *
 * The icon's "Copied" lies over whatever is before it, on `--copy-tag-surface`
 * (the card colour unless you set it).
 */
export function CopyButton({
  value,
  variant = "icon",
  children = "Copy",
  label,
  duration = 2200,
  onCopied,
  onError,
  className,
  onClick,
  ...props
}: CopyButtonProps) {
  const [state, setState] = useState<CopyState>("idle");
  // the last outcome stays on the back of the drum while it turns away
  const [outcome, setOutcome] = useState<Exclude<CopyState, "idle">>("copied");
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const flip = useRef(false);
  const self = useRef<HTMLButtonElement>(null);
  const pulse = useRef<Animation | null>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function settle(next: Exclude<CopyState, "idle">, text: string) {
    // alternate a trailing space so a repeat of the same outcome is announced again
    flip.current = !flip.current;
    setState(next);
    setOutcome(next);
    setMessage(text + (flip.current ? "" : " "));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setState("idle");
      setMessage("");
    }, duration);
  }

  async function copy() {
    try {
      const text = typeof value === "function" ? await value() : value;
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      settle("copied", "Copied to clipboard");
      pulse.current?.cancel();
      pulse.current = inkEdge(self.current?.closest<HTMLElement>("[data-copy-surface]"));
      onCopied?.(text);
    } catch (error) {
      settle("failed", "Couldn’t copy. Select the text and copy it by hand.");
      onError?.(error);
    }
  }

  const iconOnly = variant === "icon";

  return (
    <>
      <BaseButton
        ref={self}
        data-slot="moon-copy-button"
        data-state={state}
        aria-label={iconOnly ? (label ?? "Copy") : label}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void copy();
        }}
        className={cn(
          "group/copy moon-target relative inline-flex h-8 shrink-0 select-none items-center justify-center rounded-[8px] text-[13px]/[18px] font-medium outline-none",
          // the press answers on pointerdown; letting go, and the colour, settle slowly
          "[transition:scale_var(--moon-tempo-release)_var(--moon-ease-quiet),background-color_var(--moon-tempo-leave)_var(--moon-ease-quiet),color_var(--moon-tempo-leave)_var(--moon-ease-quiet)]",
          "hover:[transition:scale_var(--moon-tempo-release)_var(--moon-ease-quiet),background-color_var(--moon-tempo-hover)_var(--moon-ease-quiet),color_var(--moon-tempo-hover)_var(--moon-ease-quiet)]",
          "active:scale-[0.97] motion-reduce:active:scale-100 active:[transition:scale_140ms_var(--moon-ease-out),background-color_var(--moon-tempo-hover)_var(--moon-ease-quiet),color_var(--moon-tempo-hover)_var(--moon-ease-quiet)] motion-reduce:transition-none",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:pointer-events-none disabled:opacity-45",
          iconOnly
            ? "w-8 text-muted-foreground hover:bg-accent hover:text-foreground data-[state=copied]:text-foreground"
            : "gap-1.5 bg-card pl-2.5 text-foreground shadow-[inset_0_0_0_1px_var(--moon-border-strong)] hover:bg-accent",
          // a label shorter than “Copied” already has air on its right, held for the word that replaces it
          !iconOnly && (typeof children === "string" && children.length < words.copied.length ? "pr-1.5" : "pr-2.5"),
          "data-[state=failed]:text-(--moon-destructive-text)",
          className,
        )}
        {...props}
      >
        <CopyMark state={state} />
        {iconOnly ? (
          <span aria-hidden data-shown={state !== "idle" || undefined} className="moon-copy-tag">
            <Turn to={words[outcome]} turned={state !== "idle"}>
              {""}
            </Turn>
          </span>
        ) : (
          <Turn to={words[outcome]} turned={state !== "idle"}>
            {children}
          </Turn>
        )}
      </BaseButton>
      <span role="status" className="sr-only">
        {message}
      </span>
    </>
  );
}
