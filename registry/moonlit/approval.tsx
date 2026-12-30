"use client";

import { Slider } from "@base-ui/react/slider";
import { Check, ChevronDown, Minus, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { allows, keptAt, type ApprovalReach, type ApprovalValue } from "./approval-rules";
import { Button } from "./button";
import { changedWords, type ChangedPiece } from "./word-changes";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./approval.css";

/*
 * Approval: an agent asks before it does something.
 *
 * The request is shown as the exact values that will be used, and every one
 * of them can be changed where it stands. Words that were changed carry a line.
 *
 * "Always" is a fader rather than a button, and its scale is always in sight:
 * once, this address, this company, anyone. At rest it stands at once. Slide
 * it out and the permission widens a stop at a time, and the
 * words it sets free are tinted in the request itself: what stays in ink must
 * be the same next time, what lies on colour may be anything. Small
 * marks count how many of the agent's earlier asks each stop would have let
 * through, so nobody signs a blank cheque.
 *
 * Requests of the same kind that are waiting behind this one stand under it,
 * and the fader lights up those as well: one yes settles all that it covers.
 *
 * A yes waits a few seconds before anything happens, and so does a no. Then
 * the card folds up under its own heading, which becomes the record of it.
 *
 * This is the asking, not the lock. Check the answer again where the work is
 * done, with `allows` from approval-rules: the same rule the fader uses.
 */

export { allows, commandReaches, type ApprovalReach, type ApprovalValue } from "./approval-rules";

export type ApprovalDecision = {
  values: Record<string, string>;
  /** Ids of the values the person changed. */
  changed: string[];
  /** The standing permission they gave, or null for just this once. */
  always: ApprovalReach | null;
  /** Ids of the waiting requests that the same yes covers. */
  also: string[];
};

/** Another request of the same kind, with the same values to fill in. */
export type ApprovalWaiting = { id: string; values: Record<string, string>; /** Shown for it in the list. Default: the values that differ from the one in front. */ words?: string };

export type ApprovalState = "asking" | "holding" | "running" | "done" | "denied" | "failed" | "expired" | "undone";

type Words = {
  once: string;
  always: string;
  no: string;
  /** Said while a yes can still be taken back. */
  holding: string;
  running: string;
  done: string;
  denied: string;
  failed: string;
  expired: string;
  undone: string;
  /** The first stop of the fader. */
  thisOnce: string;
  /** What the first stop comes to. */
  asksAgain: string;
  /** How many of its earlier asks a stop would have let through. */
  count: (through: number, of: number) => string;
  waiting: (n: number) => string;
  /** Read out with the count: "2 of the 4 waiting". On the card the rows show it themselves. */
  countWaiting: (through: number, of: number) => string;
  withWaiting: (n: number) => string;
  look: (what: string) => string;
  /** The first stop's name on the scale. */
  onceLabel: string;
  within: (seconds: number) => string;
  standing: (reach: string) => string;
  withChanges: (n: number) => string;
  undo: string;
  /** Withdraws a standing permission. */
  askAgain: string;
  instead: string;
  tell: string;
  again: string;
};
const WORDS: Words = {
  once: "Allow once",
  always: "Always allow",
  no: "No",
  holding: "Starting",
  running: "Working",
  done: "Allowed",
  denied: "Not allowed",
  failed: "It didn’t go through",
  expired: "No longer needed",
  undone: "Undone",
  thisOnce: "Just this once",
  asksAgain: "It will ask again next time",
  waiting: (n) => `${n} more waiting`,
  countWaiting: (through, of) => `${through} of the ${of} waiting`,
  withWaiting: (n) => `With ${n} that ${n === 1 ? "was" : "were"} waiting`,
  look: (what) => `Look at ${what}`,
  onceLabel: "Once",
  count: (through, of) => `Covers ${through} of its last ${of} asks`,
  within: (seconds) => `In ${seconds} s, unless you undo it`,
  standing: (reach) => `Won’t ask again: ${reach}`,
  withChanges: (n) => (n === 1 ? "With your change" : `With your ${n} changes`),
  undo: "Undo",
  askAgain: "Ask again",
  instead: "What should it do instead?",
  tell: "Tell it",
  again: "Try again",
};

export type ApprovalProps = Omit<React.ComponentProps<"div">, "title" | "children"> & {
  /** The question: "Send this email?" */
  title: string;
  /** Who is asking, and with what: "Bookkeeper, using Gmail". */
  from?: React.ReactNode;
  /** The mark of the app it will use. */
  icon?: React.ReactNode;
  values: ApprovalValue[];
  /** How far "always" can go, narrowest first. Leave it out where every time needs a yes. */
  reaches?: ApprovalReach[];
  /** The values of its earlier asks of this kind, oldest first. */
  past?: Record<string, string>[];
  /** Others of the same kind, waiting behind this one. A yes that covers them says so in `also`. */
  waiting?: ApprovalWaiting[];
  /** Given, a waiting request can be chosen, to be looked at first. */
  onLook?: (id: string) => void;
  /** For what can't be put right afterwards. */
  risk?: "destructive";
  /** What to know before saying yes: "This deletes 214 rows and can't be undone." */
  warning?: React.ReactNode;
  words?: Partial<Words>;
  /** Milliseconds in which an answer can be taken back before it counts. 0 for none. Default 5000. */
  grace?: number;
  /** Do it. A promise keeps the card at work until it settles; an error's message is shown, and it can be tried again. */
  onAllow?: (decision: ApprovalDecision) => void | Promise<unknown>;
  /** They said no, and perhaps what to do instead. */
  onDeny?: (instead?: string) => void;
  /** Given, a finished action can be reversed from its record. */
  onUndo?: () => void | Promise<unknown>;
  /** Given, a standing permission can be withdrawn from its record. */
  onRevoke?: (reach: ApprovalReach) => void;
  /** How it stands already: an answer given earlier, or one that is no longer wanted. */
  state?: ApprovalState;
  /** The id of the stop the fader is at, or null for just this once. */
  reach?: string | null;
  defaultReach?: string | null;
  onReachChange?: (id: string | null) => void;
  /** When it was answered, as you'd write it: "14:06". */
  at?: string;
};

/* ------------------------------------------------------------------ words */

type Piece = ChangedPiece & { free?: boolean };

/** Marks what a permission leaves free. */
function freed(pieces: Piece[], value: string, free: true | string | undefined): Piece[] {
  if (free === undefined) return pieces;
  const kept = free === true ? null : keptAt(value, free);
  if (!kept) return pieces.map((p) => ({ ...p, free: true }));
  let [from, to] = kept;
  while (/\s/.test(value[to] ?? "")) to++;
  while (/\s/.test(value[from - 1] ?? "")) from--;
  let at = 0;
  return pieces.flatMap((p) => {
    const cut = (where: number) => Math.min(Math.max(where - at, 0), p.text.length);
    const cuts = [0, cut(from), cut(to), p.text.length];
    at += p.text.length;
    return [0, 1, 2].map((i) => ({ ...p, text: p.text.slice(cuts[i], cuts[i + 1]), free: i !== 1 })).filter((q) => q.text);
  });
}

const never = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const clock = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/* ------------------------------------------------------------------ parts */

function Value({ of, value, free, open, onChange, problem }: { of: ApprovalValue; value: string; free: true | string | undefined; open: boolean; onChange: (v: string) => void; problem?: string }) {
  const id = useId();
  const pieces = useMemo(() => freed(changedWords(of.value, value), value, free), [of.value, value, free]);
  const changed = value !== of.value;
  const words = (
    <span aria-hidden={of.editable !== false && open} className="moon-approval-words">
      {pieces.map((p, i) => (
        <span key={i} data-changed={p.changed || undefined} data-free={p.free || undefined}>
          {p.text}
        </span>
      ))}
      {"\u200b"}
    </span>
  );
  const field = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="moon-approval-row" data-code={of.code || undefined} data-free={free === true || undefined}>
      <div className="moon-approval-label">
        <label htmlFor={open ? id : undefined}>{of.label}</label>
        {changed && open && (
          <button
            type="button"
            className="moon-approval-back moon-target"
            aria-label={`Put ${of.label} back`}
            title={`It was: ${of.value.length > 160 ? `${of.value.slice(0, 160)}…` : of.value}`}
            onClick={() => {
              onChange(of.value);
              field.current?.focus();
            }}
          >
            <RotateCcw aria-hidden />
          </button>
        )}
      </div>
      <div className="moon-approval-value" dir={of.code ? "ltr" : "auto"}>
        {words}
        {open && of.editable !== false && (
          <textarea
            ref={field}
            id={id}
            rows={1}
            value={value}
            spellCheck={!of.code && of.lines}
            autoCapitalize={of.code ? "off" : undefined}
            autoCorrect={of.code ? "off" : undefined}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? `${id}-problem` : free !== undefined ? `${id}-free` : undefined}
            className="moon-approval-field"
            onChange={(e) => onChange(of.lines ? e.target.value : e.target.value.replace(/\n+/g, " "))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !of.lines && !e.metaKey && !e.ctrlKey) e.preventDefault();
              if (e.key === "Escape") {
                e.stopPropagation();
                e.currentTarget.blur();
              }
            }}
          />
        )}
        {free !== undefined && (
          <span id={`${id}-free`} className="sr-only">
            {free === true ? "May be different next time" : `Has to stay: ${free}`}
          </span>
        )}
      </div>
      {problem && (
        <p id={`${id}-problem`} className="moon-approval-problem">
          {problem}
        </p>
      )}
    </div>
  );
}

/** Several labels in one place, as wide and as tall as the largest, so nothing moves when one gives way to another. */
function Turning({ all, at, className }: { all: React.ReactNode[]; at: number; className?: string }) {
  return (
    <span className={cn("moon-approval-turning", className)}>
      {all.map((words, i) => (
        <span key={i} data-side={i === at ? undefined : i < at ? "before" : "after"} aria-hidden={i !== at || undefined}>
          {words}
        </span>
      ))}
    </span>
  );
}

/** A detent: near a stop the fader wants to be on it. */
const settle = (v: number) => {
  const stop = Math.round(v);
  const off = v - stop;
  return stop + Math.sign(off) * 0.5 * Math.abs(off * 2) ** 1.7;
};

/**
 * An agent's request, for a person to read, change, allow or refuse. The fader sets how far a yes goes: just
 * this once, or from now on.
 */
export function Approval({
  title,
  from,
  icon,
  values,
  reaches = [],
  past = [],
  waiting = [],
  onLook,
  risk,
  warning,
  words: wordsProp,
  grace = 5000,
  onAllow,
  onDeny,
  onUndo,
  onRevoke,
  state: stateProp = "asking",
  reach: reachProp,
  defaultReach = null,
  onReachChange,
  at: atProp,
  className,
  onKeyDown,
  ...props
}: ApprovalProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<ApprovalState>(stateProp);
  const [draft, setDraft] = useState<Record<string, string>>(() => Object.fromEntries(values.map((v) => [v.id, v.value])));
  const stopOf = (id: string | null) => reaches.findIndex((r) => r.id === id) + 1;
  const [own, setOwn] = useState(() => stopOf(reachProp ?? defaultReach));
  const far = reachProp === undefined ? own : stopOf(reachProp);
  const [revoked, setRevoked] = useState(false);
  const [left, setLeft] = useState(0);
  const [holdingNo, setHoldingNo] = useState(false);
  const [instead, setInstead] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(atProp);
  const mac = useSyncExternalStore(never, isMac, () => true);
  const heldSince = useRef(0);
  // the hand's place on the fader while it's being dragged
  const [hand, setHand] = useState<number | null>(null);

  useEffect(() => setState(stateProp), [stateProp]);

  const stop = Math.min(reaches.length, Math.max(0, far));
  const setFar = (next: number) => {
    const to = Math.min(reaches.length, Math.max(0, Math.round(next)));
    if (to === stop) return;
    setOwn(to);
    onReachChange?.(to ? reaches[to - 1]!.id : null);
  };
  const reach = stop ? reaches[stop - 1]! : null;
  const asking = state === "asking" || state === "failed";
  const settled = state === "done" || state === "denied" || state === "expired" || state === "undone";
  const problems = Object.fromEntries(values.map((v) => [v.id, asking && draft[v.id] !== v.value ? v.check?.(draft[v.id]!) || undefined : undefined]));
  const wrong = values.find((v) => problems[v.id]);
  const changed = values.filter((v) => draft[v.id] !== v.value).map((v) => v.id);

  /* what each stop would have let through, judged by the request as it stands now */
  const passed = useMemo(() => {
    const now = values.map((v) => ({ ...v, value: draft[v.id]! }));
    return reaches.map((r) => past.map((p) => allows(r, now, p)));
  }, [reaches, past, values, draft]);
  const covered = useMemo(() => {
    const now = values.map((v) => ({ ...v, value: draft[v.id]! }));
    return reaches.map((r) => waiting.filter((w) => allows(r, now, w.values)).map((w) => w.id));
  }, [reaches, waiting, values, draft]);
  const also = stop ? covered[stop - 1]! : [];
  const through = stop ? passed[stop - 1]! : past.map(() => false);
  const count = through.filter(Boolean).length;

  /* ---- answering */

  const live = useRef({ draft, reach, changed, also, onAllow, onDeny });
  live.current = { draft, reach, changed, also, onAllow, onDeny };
  const settledWith = useRef(0);

  const go = useCallback(async () => {
    const { draft, reach, changed, also, onAllow } = live.current;
    settledWith.current = also.length;
    const work = onAllow?.({ values: draft, changed, always: reach, also });
    if (work instanceof Promise) {
      setState("running");
      try {
        await work;
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : "Nothing was done.");
        setState("failed");
        return;
      }
    }
    setAt(clock());
    setState("done");
  }, []);
  const refuse = useCallback((why?: string) => {
    setHoldingNo(false);
    setAt(clock());
    live.current.onDeny?.(why?.trim() || undefined);
  }, []);

  // the seconds in which it can be taken back
  const typing = useRef(false);
  useEffect(() => {
    if (state !== "holding" && !holdingNo) return;
    const end = performance.now() + grace;
    let held = 0;
    let was = performance.now();
    const tick = window.setInterval(() => {
      const now = performance.now();
      // someone writing what to do instead isn't hurried
      if (typing.current) held += now - was;
      was = now;
      const rest = end + held - now;
      setLeft(Math.max(0, Math.ceil(rest / 1000)));
      if (rest > 0) return;
      window.clearInterval(tick);
      if (state === "holding") void go();
      else refuse();
    }, 100);
    setLeft(Math.ceil(grace / 1000));
    return () => window.clearInterval(tick);
  }, [state, holdingNo, grace, go, refuse]);

  /** After the pressed button has gone, focus stays in the card. */
  const keepFocus = (slot: string) => {
    const was = document.activeElement;
    if (!root.current?.contains(was)) return;
    requestAnimationFrame(() => {
      // unless they've already gone somewhere themselves
      const now = document.activeElement;
      if (now !== was && now !== document.body) return;
      (root.current?.querySelector<HTMLElement>(`[data-slot="${slot}"]`) ?? root.current)?.focus({ preventScroll: true });
    });
  };
  const allow = () => {
    if (!asking) return;
    if (wrong) {
      root.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    heldSince.current = performance.now();
    setError("");
    keepFocus("moon-approval-undo");
    if (grace > 0) setState("holding");
    else void go();
  };
  const deny = () => {
    if (!asking) return;
    heldSince.current = performance.now();
    setInstead("");
    typing.current = false;
    setState("denied");
    keepFocus("moon-approval-undo");
    if (grace > 0) setHoldingNo(true);
    else refuse();
  };
  const takeBack = () => {
    // the second half of a double click isn't a change of mind
    if (performance.now() - heldSince.current < 350) return;
    setHoldingNo(false);
    setState("asking");
    keepFocus("moon-approval-allow");
  };
  const undo = async () => {
    const work = onUndo?.();
    if (work instanceof Promise) await work;
    setAt(clock());
    setState("undone");
    keepFocus("moon-approval-more");
  };

  /* ---- what it says */

  const heading = state === "asking" ? title : state === "holding" ? words.holding : words[state];
  const under =
    state === "holding"
      ? words.within(left)
      : state === "failed"
        ? error || "Nothing was done."
        : settled
          ? [at, state === "done" && reach && !revoked ? words.standing(reach.words) : null, state === "done" && changed.length ? words.withChanges(changed.length) : null, state === "done" && settledWith.current ? words.withWaiting(settledWith.current) : null].filter(Boolean).join(" · ") || from
          : from;
  const said =
    state === "holding"
      ? `${words.holding}. You have ${Math.round(grace / 1000)} seconds to undo it.`
      : state === "asking"
        ? ""
        : state === "failed"
          ? `${words.failed}. ${error}`
          : `${words[state]}.`;

  const dragging = hand !== null;
  const place = dragging ? settle(hand) : stop;

  return (
    <div
      ref={root}
      role="group"
      tabIndex={-1}
      aria-labelledby={`${uid}-title`}
      aria-describedby={`${uid}-from`}
      data-slot="moon-approval"
      data-state={state}
      data-risk={risk}
      data-wide={reach?.wide || undefined}
      data-always={reach ? "" : undefined}
      data-dragging={dragging || undefined}
      className={cn("moon-approval", className)}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented && !e.repeat && e.key === "Enter" && (e.metaKey || e.ctrlKey) && asking) {
          e.preventDefault();
          allow();
        }
      }}
      {...props}
    >
      <header className="moon-approval-head">
        {icon && (
          <span aria-hidden className="moon-approval-app">
            {icon}
            {(state === "holding" || holdingNo) && (
              <svg className="moon-approval-ring" viewBox="0 0 40 40" style={{ "--approval-grace": `${grace}ms` } as React.CSSProperties}>
                <rect x="1" y="1" width="38" height="38" rx="11" pathLength="100" />
              </svg>
            )}
            {state === "running" && (
              <svg className="moon-approval-ring" data-turning viewBox="0 0 40 40">
                <rect x="1" y="1" width="38" height="38" rx="11" pathLength="100" />
              </svg>
            )}
            <span className="moon-approval-badge" data-shown={settled || state === "failed" || undefined}>
              {state === "done" ? <Check /> : state === "failed" ? <b>!</b> : state === "undone" ? <RotateCcw /> : state === "expired" ? <Minus /> : <X />}
            </span>
          </span>
        )}
        <div className="moon-approval-names">
          <p id={`${uid}-title`} key={heading} className="moon-approval-title">
            {heading}
          </p>
          {under && (
            <p id={`${uid}-from`} className="moon-approval-from">
              {under}
            </p>
          )}
        </div>
        {settled && (
          <div className="moon-approval-after">
            {holdingNo && (
              <Button data-slot="moon-approval-undo" size="sm" variant="ghost" onClick={takeBack}>
                {words.undo}
              </Button>
            )}
            {state === "done" && onRevoke && reach && !revoked && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setRevoked(true);
                  onRevoke(reach);
                }}
              >
                {words.askAgain}
              </Button>
            )}
            {state === "done" && onUndo && (
              <Button size="sm" variant="ghost" onClick={() => void undo()}>
                {words.undo}
              </Button>
            )}
            <button type="button" data-slot="moon-approval-more" className="moon-approval-more moon-target" aria-expanded={open} aria-label={open ? "Hide what was asked" : "Show what was asked"} onClick={() => setOpen(!open)}>
              <ChevronDown aria-hidden />
            </button>
          </div>
        )}
      </header>

      <div className="moon-approval-fold" data-open={!settled || open || undefined} inert={settled && !open}>
        <div>
          <div className="moon-approval-values">
            {values.map((v) => (
              <Value key={v.id} of={v} value={draft[v.id]!} free={state === "done" && revoked ? undefined : reach?.frees[v.id]} open={asking} problem={problems[v.id]} onChange={(next) => setDraft((d) => ({ ...d, [v.id]: next }))} />
            ))}
          </div>
        </div>
      </div>

      {waiting.length > 0 && (
        <div className="moon-approval-fold" data-open={!settled || undefined} inert={settled}>
          <div>
            <div className="moon-approval-waiting">
              <p>{words.waiting(waiting.length)}</p>
              <ul>
                {waiting.map((w) => {
                  const text = w.words ?? (values.filter((v) => w.values[v.id] !== v.value).map((v) => w.values[v.id]).filter(Boolean).slice(0, 2).join(" · ") || title);
                  const yes = also.includes(w.id);
                  const line = (
                    <>
                      <i aria-hidden>{yes && <Check />}</i>
                      <span dir="auto">{text}</span>
                    </>
                  );
                  return (
                    <li key={w.id} data-through={yes || undefined}>
                      {onLook && asking ? (
                        <button type="button" aria-label={words.look(text)} onClick={() => onLook(w.id)}>
                          {line}
                        </button>
                      ) : (
                        <div>{line}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* what to do instead, asked for at once and never insisted on */}
      <div className="moon-approval-fold" data-open={holdingNo || undefined} inert={!holdingNo}>
        <div>
          <form
            className="moon-approval-instead"
            onSubmit={(e) => {
              e.preventDefault();
              if (instead.trim()) refuse(instead);
              keepFocus("moon-approval-more");
            }}
          >
            <input
              value={instead}
              aria-label={words.instead}
              placeholder={words.instead}
              onChange={(e) => {
                setInstead(e.target.value);
                typing.current = e.target.value.trim() !== "";
              }}
            />
            <Button size="sm" variant="secondary" register={false} type="submit" disabled={!instead.trim()}>
              {words.tell}
            </Button>
          </form>
        </div>
      </div>

      <div className="moon-approval-fold" data-open={!settled || undefined} inert={settled}>
        <div>
          <div className="moon-approval-deck">
            {warning && <p className="moon-approval-warning">{warning}</p>}
            {reaches.length > 0 && (
              <div className="moon-approval-reach" data-off={!asking || undefined}>
                <p className="moon-approval-scope">
                  <Turning all={[words.thisOnce, ...reaches.map((r) => r.words)]} at={stop} />
                </p>
                <p className="moon-approval-past">
                  {past.length > 0 && (
                    <span aria-hidden className="moon-approval-pips">
                      {through.map((yes, i) => (
                        <i key={i} data-through={yes || undefined} style={{ transitionDelay: `${i * 14}ms` }} />
                      ))}
                    </span>
                  )}
                  <Turning
                    all={[words.asksAgain, ...passed.map((p, i) => (past.length ? words.count(p.filter(Boolean).length, past.length) : waiting.length ? words.countWaiting(covered[i]!.length, waiting.length) : ""))]}
                    at={stop}
                  />
                </p>
                <Slider.Root
                  className="moon-approval-fader"
                  value={place}
                  min={0}
                  max={reaches.length}
                  step={0.01}
                  largeStep={1}
                  disabled={!asking}
                  data-off={!asking || undefined}
                  onValueChange={(v, details) => {
                    const next = v as number;
                    if (details.reason === "keyboard" || details.reason === "input-change") {
                      setHand(null);
                      setFar(next <= 0 ? 0 : next >= reaches.length ? reaches.length : stop + Math.sign(next - stop));
                      return;
                    }
                    setHand(next);
                    setFar(next);
                  }}
                  onValueCommitted={() => {
                    setHand(null);
                  }}
                >
                  <Slider.Control className="moon-approval-control">
                    <Slider.Track className="moon-approval-groove">
                      <Slider.Indicator className="moon-approval-run" />
                      {reaches.slice(1).map((r, i) => (
                        <i key={r.id} aria-hidden data-past={i + 1 <= stop || undefined} style={{ insetInlineStart: `${((i + 1) / reaches.length) * 100}%` }} />
                      ))}
                      <Slider.Thumb
                        className="moon-approval-knob"
                        aria-label="How far this goes"
                        getAriaValueText={() => (reach ? `${words.always}: ${reach.words}${past.length ? `. ${words.count(count, past.length)}` : ""}${waiting.length ? `. ${words.countWaiting(also.length, waiting.length)}` : ""}` : words.thisOnce)}
                      />
                    </Slider.Track>
                  </Slider.Control>
                </Slider.Root>
                {/* the slider says all this itself; here it's for the eye, and somewhere to press */}
                <div aria-hidden className="moon-approval-scale" style={{ gridTemplateColumns: `1fr ${"2fr ".repeat(reaches.length - 1)}1fr` }}>
                  {[words.onceLabel, ...reaches.map((r) => r.label)].map((label, i) => (
                    <span key={i} data-at={i === stop || undefined} data-wide={reaches[i - 1]?.wide || undefined} onClick={() => asking && setFar(i)}>
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="moon-approval-acts">
              <div className="moon-approval-side" inert={!asking} data-off={!asking || undefined}>
                <Button size="sm" variant="ghost" onClick={deny}>
                  {words.no}
                </Button>
              </div>
              {/* the yes keeps its room when it gives way, so the fader never moves */}
              <div className="moon-approval-yes">
                <Button
                  data-slot="moon-approval-allow"
                  data-gone={!asking || undefined}
                  inert={!asking}
                  size="sm"
                  variant={risk === "destructive" || reach?.wide ? "destructive" : reach ? "brand" : "primary"}
                  register={false}
                  onClick={allow}
                  aria-keyshortcuts="Meta+Enter Control+Enter"
                >
                  <Turning all={state === "failed" ? [words.again] : reaches.length ? [words.once, words.always] : [words.once]} at={reach && state !== "failed" ? 1 : 0} />
                  <span aria-hidden className="moon-approval-keys">
                    {mac ? "⌘↵" : "Ctrl ↵"}
                  </span>
                </Button>
                {state === "holding" && (
                  <Button data-slot="moon-approval-undo" size="sm" variant="secondary" register={false} onClick={takeBack}>
                    {words.undo}
                  </Button>
                )}
                {(state === "running" || state === "done") && <span className="moon-approval-busy">{words.running}…</span>}
              </div>
            </div>
          </div>
        </div>
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
