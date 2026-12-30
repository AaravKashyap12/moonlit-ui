"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Check, Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./share-sheet.css";

/*
 * Share sheet: it shows what else goes with it.
 *
 * A picture takes the place, the time and your name along, and nobody says so
 * where you send it from. Here they are tied to it with thread. Take one off
 * and the thread lets go of it. A line says what the person you chose will
 * see, and what stays behind is still lying there after the picture has gone.
 */

export type ShareExtra = {
  id: string;
  /** What it is: “Place”. */
  label: string;
  /** What it says: “The old pier”. */
  value: string;
  icon?: React.ReactNode;
  /** How it reads in a sentence: “where it was taken”. Otherwise the label is used. */
  says?: string;
};
export type ShareTo = {
  id: string;
  label: string;
  /** A face, letters or an icon. */
  picture: React.ReactNode;
  /** How it reads in the middle of a sentence, if not as it is: “anyone with the link”. */
  says?: string;
  /** What had better not go to them. These come off by themselves, and can be tied on again. */
  without?: string[];
};
export type ShareSheetProps = {
  /** What is being sent: “Moonrise.png”. */
  title: string;
  /** What it looks like. It fills its frame. */
  preview: React.ReactNode;
  /** What it is called in a sentence. */
  noun?: string;
  extras?: ShareExtra[];
  to: ShareTo[];
  /** Send it, with only these extras. If it fails, throw, and the sheet says so and stays. */
  onShare: (to: string, extras: string[]) => void | Promise<void>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement;
  /** Keeps it inside this element, which needs `position: relative`. */
  container?: HTMLElement | null;
  className?: string;
};

const ROW = 40;
const GAP = 6;
const and = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

export function ShareSheet({ title, preview, noun = "the picture", extras = [], to, onShare, open: openProp, defaultOpen = false, onOpenChange, trigger, container, className }: ShareSheetProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  return (
    <Dialog.Root open={open} onOpenChange={change}>
      {trigger && <Dialog.Trigger render={trigger} />}
      <Dialog.Portal container={container ?? undefined}>
        <Dialog.Backdrop data-inside={container ? "" : undefined} className="moon-share-shade" />
        {/* begins afresh each time it is opened */}
        <Sheet {...{ title, preview, noun, extras, to, onShare, className }} inside={!!container} leave={() => change(false)} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export type ShareTagsProps = {
  preview: React.ReactNode;
  extras: ShareExtra[];
  kept: (id: string) => boolean;
  onKeep?: (id: string, keep: boolean) => void;
  disabled?: boolean;
};

/** The picture and what is tied to it. It can be used by itself, where a post is being written for instance. */
export function ShareTags({ preview, extras, kept, onKeep, disabled }: ShareTagsProps) {
  const tall = extras.length * ROW + Math.max(0, extras.length - 1) * GAP;
  const height = Math.max(150, tall);
  return (
    <div className="moon-share-thing" data-alone={extras.length ? undefined : ""} style={{ height }}>
      <div aria-hidden className="moon-share-picture">
        {preview}
        {extras.length > 0 && <span className="moon-share-eye" />}
      </div>
      {extras.length > 0 && (
        <>
          <svg aria-hidden className="moon-share-threads" width="38" height={height} viewBox={`0 0 38 ${height}`}>
            {extras.map((e, i) => {
              const [from, end] = [height / 2, (height - tall) / 2 + i * (ROW + GAP) + ROW / 2];
              // a little slack in each, never the same
              const slack = 7 + ((i * 5) % 4);
              return <path key={e.id} pathLength={1} data-off={kept(e.id) ? undefined : ""} d={`M-1 ${from}C20 ${from + slack} 22 ${end + slack} 56.5 ${end}`} />;
            })}
          </svg>
          <div role="group" aria-label="What goes with it" className="moon-share-tags">
            {extras.map((e, i) => {
              const on = kept(e.id);
              return (
                <button
                  key={e.id}
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${e.label}: ${e.value}`}
                  disabled={disabled}
                  className="moon-share-tag"
                  style={{ "--moon-share-lean": `${[2.6, -2.2, 3.2, -1.6][i % 4]}deg` } as React.CSSProperties}
                  onClick={() => onKeep?.(e.id, !on)}
                >
                  <span className="moon-share-paper">
                    {e.icon}
                    <span className="moon-share-value">{e.value}</span>
                    {on ? <X aria-hidden className="moon-share-turn" /> : <Plus aria-hidden className="moon-share-turn" />}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

type SheetProps = Required<Pick<ShareSheetProps, "title" | "preview" | "noun" | "extras" | "to" | "onShare">> & { inside: boolean; leave: () => void; className?: string };

function Sheet({ title, preview, noun, extras, to, onShare, inside, leave, className }: SheetProps) {
  const [who, setWho] = useState<string | null>(null);
  /** Only what the reader has said. The rest follows from who it goes to. */
  const [said, setSaid] = useState<Record<string, boolean>>({});
  const [phase, setPhase] = useState<"choose" | "busy" | "gone" | "failed">("choose");
  const popup = useRef<HTMLDivElement>(null);
  const name = useId();
  const person = to.find((t) => t.id === who);
  const kept = (e: ShareExtra) => said[e.id] ?? !person?.without?.includes(e.id);
  const going = extras.filter(kept);
  const staying = extras.filter((e) => !kept(e));
  const words = (list: ShareExtra[]) => and(list.map((e) => e.says ?? e.label.toLowerCase()));
  const mid = person?.says ?? person?.label;
  const big = (t: string) => t.replace(/^./, (c) => c.toUpperCase());
  const line = !person
    ? going.length
      ? `${big(words(going))} would go with it.`
      : `Only ${noun} would go.`
    : going.length
      ? `${person.label} will see ${and([noun, ...going.map((e) => e.says ?? e.label.toLowerCase())])}.`
      : `${person.label} will see ${noun} and nothing else.`;
  const gone = `Sent to ${mid}.${staying.length ? ` ${big(words(staying))} stayed here.` : ""}`;

  const leaving = useRef(leave);
  leaving.current = leave;
  useEffect(() => {
    if (phase !== "gone") return;
    const t = window.setTimeout(() => leaving.current(), 1700);
    return () => clearTimeout(t);
  }, [phase]);
  const send = async () => {
    if (!person || phase === "busy" || phase === "gone") return;
    try {
      const wait = onShare(person.id, going.map((e) => e.id));
      if (wait) setPhase("busy");
      await wait;
      setPhase("gone");
    } catch {
      setPhase("failed");
    }
  };

  const locked = phase === "busy" || phase === "gone";
  return (
    <Dialog.Popup ref={popup} initialFocus={popup} data-slot="moon-share" data-inside={inside ? "" : undefined} data-phase={phase} className={cn("moon-share", className)}>
      <div className="moon-share-head">
        <Dialog.Title className="moon-share-title">{title}</Dialog.Title>
        <Dialog.Close aria-label="Leave it" className="moon-share-close moon-target">
          <X aria-hidden />
        </Dialog.Close>
      </div>
      <ShareTags preview={preview} extras={extras} kept={(id) => going.some((e) => e.id === id)} onKeep={(id, keep) => setSaid((s) => ({ ...s, [id]: keep }))} disabled={locked} />
      <Dialog.Description render={<div />} className="moon-share-line">
        <span role="status">{phase === "gone" ? gone : phase === "failed" ? "It did not go. Nothing was sent." : line}</span>
      </Dialog.Description>
      <fieldset disabled={locked} className="moon-share-people">
        <legend className="sr-only">Who it goes to</legend>
        {to.map((t) => (
          <label key={t.id} className="moon-share-person">
            <input type="radio" name={name} value={t.id} checked={who === t.id} onChange={() => (setWho(t.id), setPhase("choose"))} className="sr-only" />
            <span aria-hidden className="moon-share-face">
              {t.picture}
              <span className="moon-share-tick">
                <Check />
              </span>
            </span>
            <span className="moon-share-name">{t.label}</span>
          </label>
        ))}
      </fieldset>
      <button type="button" disabled={!person} aria-disabled={locked || undefined} onClick={send} className="moon-share-send">
        {phase === "gone" ? (
          <>
            <Check aria-hidden /> Sent
          </>
        ) : phase === "busy" ? (
          "Sending"
        ) : person ? (
          `${phase === "failed" ? "Try again: send" : "Send"} to ${mid}`
        ) : (
          "Choose who it goes to"
        )}
      </button>
    </Dialog.Popup>
  );
}
