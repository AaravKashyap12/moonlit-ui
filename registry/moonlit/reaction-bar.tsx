"use client";

import { Check, Heart, Laugh, PartyPopper, ThumbsUp } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./reaction-bar.css";

/*
 * Reaction bar: put it on the words you mean.
 *
 * A heart under a message says you liked something in it. Which part? Press a reaction and it goes to the whole
 * message, as anywhere. Or pick it up and set it down on a phrase, and the phrase is underlined with the reaction
 * at the end of it, so the person who wrote it knows what landed.
 *
 * The words never move: a reaction hangs over the end of its phrase, in the space between the lines.
 */

export type ReactionKind = { id: string; label: string; icon: React.ReactNode; color: string };
export type Reaction = {
  /** Which kind: "heart". */
  kind: string;
  /** Who: the name shown. */
  by: string;
  /** The words it is on. Nothing is the whole message. */
  on?: string;
};

export const REACTIONS: ReactionKind[] = [
  { id: "heart", label: "Love", icon: <Heart fill="currentColor" />, color: "#e0407b" },
  { id: "thumb", label: "Agree", icon: <ThumbsUp />, color: "#2f5bff" },
  { id: "laugh", label: "Funny", icon: <Laugh />, color: "#e39a00" },
  { id: "party", label: "Well done", icon: <PartyPopper />, color: "#8b46e0" },
  { id: "done", label: "Done", icon: <Check />, color: "#12925a" },
];

export type ReactionBarProps = {
  /** The message. Plain words. */
  text: string;
  /** Above it: who wrote it, and when. */
  from?: React.ReactNode;
  value?: Reaction[];
  defaultValue?: Reaction[];
  onValueChange?: (value: Reaction[], change: { added?: Reaction; removed?: Reaction }) => void;
  /** Your own name, as it is in `by`. */
  me?: string;
  kinds?: ReactionKind[];
  className?: string;
};

/** A stop, with anything that closes after it. 10:30, 3.5 and a web address have stops in them that end nothing. */
const PIECE = /[\s\S]+?(?:[.,;:!?…،؛؟]+["”’)]*(?=\s|$)\s*|[。、！？]+[」』”]*\s*|\n+|$)/g;
const SHORT = /(?:^|\s)(?:Dr|Mr|Mrs|Ms|St|Prof|Mt|vs|No|e\.g|i\.e)\.\s*$/;
/** Cuts a message into phrases: at the stops, and before a long "and", "but" or "so". */
export function phrasesOf(text: string): string[] {
  const out: string[] = [];
  let held = "";
  for (const part of text.match(PIECE) ?? []) {
    const piece = held + part;
    held = SHORT.test(piece) ? piece : "";
    if (held) continue;
    const words = piece.trim().split(/\s+/).length;
    const cut = words > 7 ? /^([\s\S]{12,}?\s)((?:and|but|so|because|which|when|if|with)\s[\s\S]{8,})$/i.exec(piece) : null;
    out.push(...(cut ? [cut[1], cut[2]] : [piece]));
  }
  return held ? [...out, held] : out;
}
const bare = (s: string) => s.trim().replace(/[.,;:!?…،؛؟。、！？]+$/, "");
const names = (list: string[], me: string) => {
  const all = [...list].sort((a, b) => Number(b === me) - Number(a === me)).map((n) => (n === me ? "You" : n));
  return all.length < 3 ? all.join(" and ") : `${all.slice(0, 2).join(", ")} and ${all.length - 2} more`;
};

type Held = { kind: ReactionKind; x: number; y: number; way: "hand" | "keys" };

export function ReactionBar({ text, from, value: valueProp, defaultValue = [], onValueChange, me = "You", kinds = REACTIONS, className }: ReactionBarProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const phrases = useMemo(() => phrasesOf(text), [text]);
  const spoken = useMemo(() => phrases.map((p, i) => (bare(p) ? i : -1)).filter((i) => i >= 0), [phrases]);
  const [held, setHeld] = useState<Held | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [said, setSaid] = useState("");
  const [fresh, setFresh] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; id: number; lifted: boolean } | null>(null);
  const moved = useRef(false);
  const note = useId();

  const toggle = (kind: ReactionKind, on?: string) => {
    const mine = value.find((r) => r.by === me && r.kind === kind.id && (r.on ?? "") === (on ?? ""));
    const change = mine ? { removed: mine } : { added: { kind: kind.id, by: me, ...(on ? { on } : {}) } };
    const next = mine ? value.filter((r) => r !== mine) : [...value, change.added!];
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next, change);
    setFresh(mine ? "" : `${kind.id}|${on ?? ""}`);
    setSaid(`${mine ? "Taken off" : kind.label} ${on ? `“${on}”` : "the whole message"}`);
  };
  /** The phrase nearest a place, if one is near. */
  const phraseAt = (x: number, y: number) => {
    let best: number | null = null;
    let least = 26;
    root.current?.querySelectorAll<HTMLElement>("[data-phrase]").forEach((el) => {
      for (const r of el.getClientRects()) {
        const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
        if (d < least) [best, least] = [Number(el.dataset.phrase), d];
      }
    });
    return best;
  };
  const drop = () => {
    if (held && over !== null) toggle(held.kind, bare(phrases[over]));
    setHeld(null);
    setOver(null);
  };

  const whole = kinds.map((k) => ({ k, by: value.filter((r) => r.kind === k.id && !r.on).map((r) => r.by) })).filter((g) => g.by.length);

  return (
    <div ref={root} className={cn("moon-reactions", className)} data-slot="moon-reactions" data-holding={held ? "" : undefined}>
      <div className="moon-reactions-panel">
        {from && <div className="moon-reactions-from">{from}</div>}
        <p className="moon-reactions-text">
          {phrases.map((p, i) => {
            const words = bare(p);
            const lead = p.slice(0, p.length - p.trimStart().length);
            const tail = p.slice(lead.length + words.length);
            const here = value.filter((r) => r.on && r.on === words);
            const groups = kinds.map((k) => ({ k, by: here.filter((r) => r.kind === k.id).map((r) => r.by) })).filter((g) => g.by.length);
            if (!words) return p;
            return (
              <span key={i}>
                {lead}
                <span data-phrase={i} data-over={over === i ? "" : undefined} data-on={groups.length ? "" : undefined} className="moon-reactions-phrase" style={{ "--c": over === i ? held?.kind.color : groups[0]?.k.color } as React.CSSProperties}>
                  {words}
                </span>
                {groups.length > 0 && (
                  <span className="moon-reactions-hang">
                    <span>
                      {groups.map(({ k, by }) => (
                        <button
                          key={k.id}
                          type="button"
                          className="moon-reactions-mark moon-target"
                          data-mine={by.includes(me) ? "" : undefined}
                          data-fresh={fresh === `${k.id}|${words}` ? "" : undefined}
                          aria-pressed={by.includes(me)}
                          aria-label={`${k.label} on “${words}”: ${by.length > 1 ? `${by.length}, ` : ""}${names(by, me)}`}
                          title={`${names(by, me)}: ${k.label.toLowerCase()}`}
                          style={{ "--c": k.color } as React.CSSProperties}
                          onClick={() => toggle(k, words)}
                        >
                          {k.icon}
                          {by.length > 1 && <b>{by.length}</b>}
                        </button>
                      ))}
                    </span>
                  </span>
                )}
                {tail}
              </span>
            );
          })}
        </p>
        {whole.length > 0 && (
          <div className="moon-reactions-whole" role="group" aria-label="On the whole message">
            {whole.map(({ k, by }) => (
              <button key={k.id} type="button" data-mine={by.includes(me) ? "" : undefined} data-fresh={fresh === `${k.id}|` ? "" : undefined} aria-pressed={by.includes(me)} aria-label={`${k.label}, ${by.length}: ${names(by, me)}`} title={names(by, me)} style={{ "--c": k.color } as React.CSSProperties} className="moon-target" onClick={() => toggle(k)}>
                {k.icon}
                <b>{by.length}</b>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="moon-reactions-foot">
        <span className="moon-reactions-hint" id={note}>
          {held ? (over !== null ? `“${bare(phrases[over])}”` : "Set it down on the words you mean") : "Press, or drag onto the words"}
        </span>
        <span className="moon-reactions-kinds" role="toolbar" aria-label="React">
          {kinds.map((k, i) => (
            <button
              key={k.id}
              type="button"
              aria-label={k.label}
              aria-describedby={note}
              title={k.label}
              data-lifted={held?.kind.id === k.id ? "" : undefined}
              style={{ "--c": k.color } as React.CSSProperties}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, lifted: false };
                moved.current = false;
              }}
              onPointerMove={(e) => {
                const s = start.current;
                if (!s || s.id !== e.pointerId) return;
                if (!s.lifted && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 6) return;
                s.lifted = moved.current = true;
                // under a finger it rides above, where it can be seen, and is aimed from there
                const y = e.clientY - (e.pointerType === "touch" ? 46 : 0);
                setHeld({ kind: k, x: e.clientX, y, way: "hand" });
                setOver(phraseAt(e.clientX, y));
              }}
              onPointerUp={() => {
                if (start.current?.lifted) drop();
                start.current = null;
              }}
              onPointerCancel={() => {
                start.current = null;
                setHeld(null);
                setOver(null);
              }}
              onClick={() => {
                if (moved.current) return void (moved.current = false);
                if (held?.way === "keys") return drop();
                toggle(k);
              }}
              onKeyDown={(e) => {
                const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
                if (held?.way === "keys") {
                  if (e.key === "Escape") return e.stopPropagation(), setHeld(null), setOver(null);
                  const at = spoken.indexOf(over ?? -1);
                  const to = step ?? { ArrowUp: -1, ArrowDown: 1 }[e.key];
                  if (!to) return;
                  e.preventDefault();
                  const next = spoken[Math.min(spoken.length - 1, Math.max(0, at + to))];
                  setOver(next);
                  return setSaid(`${k.label}: “${bare(phrases[next])}”`);
                }
                if (e.key === "ArrowUp" && spoken.length) {
                  e.preventDefault();
                  setHeld({ kind: k, x: 0, y: 0, way: "keys" });
                  setOver(spoken[0]);
                  return setSaid(`Picked up ${k.label}. Arrow keys choose the words, Enter sets it down. “${bare(phrases[spoken[0]])}”`);
                }
                if (step) {
                  e.preventDefault();
                  const all = e.currentTarget.parentElement!.querySelectorAll("button");
                  all[(i + step + all.length) % all.length].focus();
                }
              }}
              onBlur={() => held?.way === "keys" && (setHeld(null), setOver(null))}
            >
              {k.icon}
            </button>
          ))}
        </span>
      </div>
      {held?.way === "hand" && (
        <span aria-hidden className="moon-reactions-carried" data-near={over !== null ? "" : undefined} style={{ "--c": held.kind.color, left: held.x, top: held.y } as React.CSSProperties}>
          {held.kind.icon}
        </span>
      )}
      <span className="sr-only" aria-live="assertive">
        {said}
      </span>
    </div>
  );
}
