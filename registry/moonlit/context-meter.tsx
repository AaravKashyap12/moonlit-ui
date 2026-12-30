"use client";

import { ChevronDown, File as FileIcon, Lock, Pin } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { fitContext, type ContextPiece } from "./context-fit";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./context-meter.css";

/*
 * Context meter: what a model still has in mind, and what it's about to forget.
 *
 * The strip is as long as its memory, with everything in it to scale. Tell it
 * how large the message being written is, and that lands at the end and pushes:
 * whatever would fall off the front turns amber, before it's lost and not
 * after. Keep a piece, and it moves to the front, where nothing can push it.
 */

export { fitContext, type ContextPiece } from "./context-fit";

type Words = {
  title: string;
  size: (tokens: number) => string;
  of: (used: string, limit: string) => string;
  room: (tokens: string) => string;
  leaving: (n: number) => string;
  gone: (n: number) => string;
  over: string;
  keep: (label: string) => string;
  fixed: string;
  kept: string;
  next: string;
  lost: string;
};
const things = (n: number) => `${n} ${n === 1 ? "thing" : "things"}`;
const WORDS: Words = {
  title: "In mind",
  size: (n) => (n < 1000 ? `${n}` : `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, "")}k`),
  of: (used, limit) => `${used} of ${limit}`,
  room: (n) => `Room for ${n} more`,
  leaving: (n) => `Sending this pushes out ${things(n)}`,
  gone: (n) => `${things(n)} forgotten`,
  over: "Too much is kept for this to fit",
  keep: (label) => `Keep ${label}`,
  fixed: "Always there",
  kept: "Kept",
  next: "Goes next",
  lost: "Forgotten",
};

export type ContextMeterProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** Oldest first. */
  pieces: ContextPiece[];
  /** How much the model can hold, in tokens. */
  limit: number;
  /** The size of what's being written now. */
  coming?: number;
  /** Given, pieces can be kept or let go. */
  onKeep?: (id: string, kept: boolean) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  words?: Partial<Words>;
};

/** A model's memory to scale, with what the next message would push out of it. */
export function ContextMeter({ pieces, limit, coming = 0, onKeep, open: openProp, defaultOpen = false, onOpenChange, words: wordsProp, className, ...props }: ContextMeterProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const [near, setNear] = useState<string | null>(null);
  const { gone, leaving, used, over } = useMemo(() => fitContext(pieces, limit, coming), [pieces, limit, coming]);

  // what's held stands at the front; the rest follows in order, and moves back by as much as it's pushed
  const held = pieces.filter((p) => p.fixed || p.kept);
  const front = held.reduce((n, p) => n + p.tokens, 0);
  const lost = pieces.filter((p) => gone.includes(p.id)).reduce((n, p) => n + p.tokens, 0);
  const push = Math.max(0, used + coming - limit);
  const places = new Map<string, number>();
  held.reduce((at, p) => (places.set(p.id, at), at + p.tokens), 0);
  pieces.filter((p) => !p.fixed && !p.kept).reduce((at, p) => (places.set(p.id, at), at + p.tokens), front - lost - push);
  const share = (n: number) => `${(n / limit) * 100}%`;

  const status = over ? words.over : leaving.length ? words.leaving(leaving.length) : gone.length ? words.gone(gone.length) : words.room(words.size(Math.max(0, limit - used - coming)));
  const stateOf = (p: ContextPiece) => (p.fixed ? "fixed" : p.kept ? "kept" : gone.includes(p.id) ? "gone" : leaving.includes(p.id) ? "leaving" : "in");
  const said = { fixed: words.fixed, kept: words.kept, gone: words.lost, leaving: words.next, in: "" };

  return (
    <section aria-label={words.title} data-slot="moon-context" data-over={over || undefined} data-leaving={leaving.length ? "" : undefined} className={cn("moon-context", className)} {...props}>
      <button
        type="button"
        className="moon-context-head"
        aria-expanded={open}
        aria-controls={`${uid}-pieces`}
        onClick={() => {
          setOwn(!open);
          onOpenChange?.(!open);
        }}
      >
        <span className="moon-context-title">{words.title}</span>
        <span className="moon-context-status">{status}</span>
        <span className="moon-context-size">{words.of(words.size(used), words.size(limit))}</span>
        <ChevronDown aria-hidden />
      </button>
      <div aria-hidden className="moon-context-strip" onPointerLeave={() => setNear(null)}>
        {pieces.map((p) => (
          <i key={p.id} data-state={stateOf(p)} data-near={near === p.id || undefined} style={{ insetInlineStart: share(places.get(p.id)!), width: share(p.tokens) }} onPointerEnter={() => setNear(p.id)} />
        ))}
        <b data-shown={coming > 0 || undefined} style={{ insetInlineStart: share(Math.min(used, limit - coming)), width: share(Math.min(coming, limit)) }} />
      </div>
      <div id={`${uid}-pieces`} className="moon-context-fold" data-open={open || undefined} inert={!open}>
        <div>
          <ul>
            {pieces.map((p) => {
              const state = stateOf(p);
              return (
                <li key={p.id} data-state={state} data-near={near === p.id || undefined} onPointerEnter={() => setNear(p.id)} onPointerLeave={() => setNear(null)}>
                  <span aria-hidden className="moon-context-icon">
                    {p.icon ?? <FileIcon />}
                  </span>
                  <span className="moon-context-label">{p.label}</span>
                  <span className="moon-context-state">{said[state]}</span>
                  <span className="moon-context-tokens">{words.size(p.tokens)}</span>
                  {p.fixed ? (
                    <span aria-hidden className="moon-context-pin">
                      <Lock />
                    </span>
                  ) : onKeep ? (
                    <button type="button" className="moon-context-pin moon-target" aria-pressed={!!p.kept} aria-label={words.keep(p.label)} onClick={() => onKeep(p.id, !p.kept)}>
                      <Pin aria-hidden fill={p.kept ? "currentColor" : "none"} />
                    </button>
                  ) : (
                    <span />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <span role="status" className="sr-only">
        {leaving.length || over ? status : ""}
      </span>
    </section>
  );
}
