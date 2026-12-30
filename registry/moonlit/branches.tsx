"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronLeft, ChevronRight, ChevronsUpDown, Pencil } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { readBranches } from "./branch-words";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./branches.css";

/*
 * Branches: a question asked more than one way, with the answer to each.
 *
 * Change a question and send it again, and both are kept. The words that were
 * changed become the switch between them: they stand in the sentence with a
 * catch beside them, and pressing them puts the other words there and the
 * other answer below. So there's no "2 of 3" to remember the meaning of. What
 * differs is what you press.
 */

export type BranchVersion = { id: string; text: string };
type Words = {
  edit: string;
  send: string;
  cancel: string;
  kept: string;
  field: string;
  /** Said of a switch: "this month. Press for: this year". */
  swap: (now: string, next: string) => string;
  choose: (now: string, n: number) => string;
  previous: string;
  next: string;
  place: (n: number, of: number) => string;
};
const WORDS: Words = {
  edit: "Change the question",
  send: "Ask again",
  cancel: "Cancel",
  kept: "The first one is kept",
  field: "Your question",
  swap: (now, next) => `${now}. Press for: ${next}`,
  choose: (now, n) => `${now}. Asked ${n} ways`,
  previous: "The one before",
  next: "The one after",
  place: (n, of) => `${n} of ${of}`,
};

export type BranchesProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Every way it was asked, oldest first. */
  versions: BranchVersion[];
  active?: string;
  defaultActive?: string;
  onActiveChange?: (id: string) => void;
  /** Given, the question can be changed. Add a version with this text, and make it the active one. */
  onEdit?: (text: string) => void;
  /** The answer to the active version. */
  children?: React.ReactNode;
  words?: Partial<Words>;
};

/** A question that was asked more than one way. The words that differ are the switch. */
export function Branches({ versions, active: activeProp, defaultActive, onActiveChange, onEdit, children, words: wordsProp, className, ...props }: BranchesProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [own, setOwn] = useState(defaultActive ?? versions.at(-1)?.id);
  const active = activeProp ?? own;
  const at = Math.max(0, versions.findIndex((v) => v.id === active));
  const now = versions[at]!;
  const pieces = useMemo(() => readBranches(versions.map((v) => v.text), at), [versions, at]);
  const [draft, setDraft] = useState<string | null>(null);
  const edit = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);

  const go = (to: number) => {
    const id = versions[(to + versions.length) % versions.length]!.id;
    moved.current = true;
    setOwn(id);
    onActiveChange?.(id);
  };
  const leave = () => {
    setDraft(null);
    requestAnimationFrame(() => edit.current?.focus());
  };
  const send = () => {
    const text = draft?.trim();
    if (!text) return;
    moved.current = true;
    if (text !== now.text) onEdit?.(text);
    leave();
  };

  const switchAt = (options: string[], key: number) => {
    const here = options[at]!;
    const others = [...new Set(options)];
    // of the versions that say the same thing here, the one nearest in every other place
    const nearest = (text: string) => {
      const same = (v: number) => pieces!.filter((p) => p.options && p.options[v] === p.options[at]).length;
      return options.map((o, v) => (o === text ? v : -1)).filter((v) => v >= 0).sort((a, b) => same(b) - same(a))[0]!;
    };
    // the catch stays with the last word, wherever the line breaks
    const last = here.lastIndexOf(" ") + 1;
    const face = (
      <span key={here} className="moon-branches-said">
        {here.slice(0, last)}
        <span>
          {here.slice(last)}
          <ChevronsUpDown aria-hidden />
        </span>
      </span>
    );
    if (others.length <= 2) {
      const next = others.find((o) => o !== here) ?? here;
      return (
        // a span, because a real button can't run on from one line to the next with the words round it
        <span
          key={key}
          role="button"
          tabIndex={0}
          className="moon-branches-switch"
          data-moved={moved.current || undefined}
          aria-label={words.swap(here, next)}
          onClick={() => go(nearest(next))}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            if (!e.repeat) go(nearest(next));
          }}
        >
          {face}
        </span>
      );
    }
    return (
      <Menu.Root key={key}>
        <Menu.Trigger nativeButton={false} render={<span />} className="moon-branches-switch" data-moved={moved.current || undefined} aria-label={words.choose(here, others.length)}>
          {face}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={6} align="start" className="moon-branches-positioner">
            <Menu.Popup className="moon-branches-popup">
              <Menu.RadioGroup value={here} onValueChange={(text) => go(nearest(text as string))}>
                {others.map((o) => (
                  <Menu.RadioItem key={o} value={o} closeOnClick className="moon-branches-option">
                    <span>{o}</span>
                    <Menu.RadioItemIndicator>
                      <Check aria-hidden />
                    </Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    );
  };

  return (
    <div data-slot="moon-branches" className={cn("moon-branches", className)} {...props}>
      <div className="moon-branches-ask" data-editing={draft !== null || undefined}>
        {draft === null ? (
          <>
            {onEdit && (
              <button ref={edit} type="button" className="moon-branches-edit moon-target" aria-label={words.edit} onClick={() => setDraft(now.text)}>
                <Pencil aria-hidden />
              </button>
            )}
            <p dir="auto" className="moon-branches-bubble">
              {pieces ? pieces.map((p, i) => (p.options ? switchAt(p.options, i) : p.text)) : now.text}
            </p>
          </>
        ) : (
          <form
            className="moon-branches-form"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <div className="moon-branches-field" dir="auto">
              <span aria-hidden>{`${draft}\u200b`}</span>
              <textarea
                autoFocus
                rows={1}
                value={draft}
                aria-label={words.field}
                aria-describedby={`${uid}-kept`}
                onFocus={(e) => e.currentTarget.setSelectionRange(draft.length, draft.length)}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Escape") leave();
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
            </div>
            <div className="moon-branches-acts">
              <span id={`${uid}-kept`}>{words.kept}</span>
              <Button size="sm" variant="ghost" type="button" onClick={leave}>
                {words.cancel}
              </Button>
              <Button size="sm" variant="brand" register={false} type="submit" disabled={!draft.trim()}>
                {words.send}
              </Button>
            </div>
          </form>
        )}
      </div>
      {/* two questions with nothing in common have no words to press */}
      {!pieces && versions.length > 1 && draft === null && (
        <div className="moon-branches-steps">
          <button type="button" className="moon-target" aria-label={words.previous} onClick={() => go(at - 1)}>
            <ChevronLeft aria-hidden />
          </button>
          <span>{words.place(at + 1, versions.length)}</span>
          <button type="button" className="moon-target" aria-label={words.next} onClick={() => go(at + 1)}>
            <ChevronRight aria-hidden />
          </button>
        </div>
      )}
      {children !== undefined && (
        <div key={now.id} className="moon-branches-answer" data-moved={moved.current || undefined}>
          {children}
        </div>
      )}
      <span role="status" className="sr-only">
        {moved.current ? now.text : ""}
      </span>
    </div>
  );
}
