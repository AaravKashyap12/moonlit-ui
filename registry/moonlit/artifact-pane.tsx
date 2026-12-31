"use client";

import { ArrowUp, Lock, LockOpen, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "./button";
import { CopyButton } from "./copy-button";
import type { DraftBlock } from "./draft-merge";
import { changedWords } from "./word-changes";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./artifact-pane.css";

/*
 * Artifact pane: something being written by two of you.
 *
 * Whatever you type is yours. It gets a line of ink down its side, and from
 * then on nothing the AI does can change it. Ask for the whole thing again and
 * it writes round you: where it would have changed your words it says so under
 * them, and you take it or you don't.
 *
 * What it changed elsewhere is marked word by word, so a new version is read by
 * looking at a few words and not by reading it all again.
 */

export { mergeDraft, type DraftBlock } from "./draft-merge";

type Words = {
  yours: string;
  mine: (n: number) => string;
  unlock: string;
  offer: string;
  drop: string;
  take: string;
  keep: string;
  changed: (n: number) => string;
  seen: string;
  ask: string;
  send: string;
  writing: string;
  /** While there is nothing else to say. */
  hint: string;
  copy: string;
  close: string;
  paragraph: (n: number) => string;
  count: (n: number) => string;
};
const WORDS: Words = {
  yours: "Yours",
  mine: (n) => (n === 1 ? "One paragraph is yours" : `${n} paragraphs are yours`),
  unlock: "Let it change this",
  offer: "It would put",
  drop: "It would take this out",
  take: "Take it",
  keep: "Keep mine",
  changed: (n) => `It changed ${n === 1 ? "one paragraph" : `${n} paragraphs`}`,
  seen: "Seen",
  ask: "Ask for a change",
  send: "Ask",
  writing: "Writing round your words",
  hint: "Press a paragraph to write in it",
  copy: "Copy it all",
  close: "Close",
  paragraph: (n) => `Paragraph ${n}`,
  count: (n) => `${n} words`,
};

export type ArtifactPaneProps = Omit<React.ComponentProps<"section">, "children" | "onChange" | "title"> & {
  title: string;
  blocks: DraftBlock[];
  onChange: (blocks: DraftBlock[]) => void;
  /** Given, a change can be asked for. Put what comes back through `mergeDraft`. */
  onAsk?: (text: string) => void;
  /** It's writing a new version. */
  busy?: boolean;
  onClose?: () => void;
  words?: Partial<Words>;
};

/** A document written by a person and an AI together. What the person wrote is theirs, and stays. */
export function ArtifactPane({ title, blocks, onChange, onAsk, busy, onClose, words: wordsProp, className, ...props }: ArtifactPaneProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const root = useRef<HTMLElement>(null);
  const made = useRef(0);
  const [ask, setAsk] = useState("");
  const yours = blocks.filter((b) => b.yours).length;
  const changed = blocks.filter((b) => !b.yours && b.was !== undefined).length;
  const plain = blocks.map((b) => b.text.replace(/^# /, "")).join("\n\n");

  const put = (id: string, change: Partial<DraftBlock>) => onChange(blocks.map((b) => (b.id === id ? { ...b, ...change } : b)));
  const caret = (id: string, at: number) =>
    requestAnimationFrame(() => {
      const el = root.current?.querySelector<HTMLTextAreaElement>(`[data-block="${CSS.escape(id)}"] textarea`);
      el?.focus();
      el?.setSelectionRange(at, at);
    });
  const type = (b: DraftBlock, shown: string) => {
    const text = b.text.startsWith("# ") ? `# ${shown}` : shown;
    // what the AI last said here, to come back to
    const its = b.yours ? b.was : b.text;
    if (its !== undefined && text === its) put(b.id, { text, yours: undefined, was: undefined, offer: undefined });
    else put(b.id, { text, yours: true, was: its });
  };

  return (
    <section ref={root} aria-labelledby={`${uid}-title`} data-slot="moon-artifact" data-busy={busy || undefined} className={cn("moon-artifact", className)} {...props}>
      <header className="moon-artifact-head">
        <h3 id={`${uid}-title`}>{title}</h3>
        <span>{words.count(plain.split(/\s+/).filter(Boolean).length)}</span>
        <CopyButton value={plain} label={words.copy} />
        {onClose && (
          <Button size="icon-sm" variant="ghost" aria-label={words.close} onClick={onClose}>
            <X aria-hidden />
          </Button>
        )}
      </header>
      <div className="moon-artifact-page">
        {blocks.map((b, i) => {
          const heading = b.text.startsWith("# ");
          const shown = heading ? b.text.slice(2) : b.text;
          const was = b.was === undefined ? undefined : b.was.replace(/^# /, "");
          return (
            <div key={b.id} data-block={b.id} data-yours={b.yours || undefined} data-heading={heading || undefined} className="moon-artifact-block">
              <div className="moon-artifact-field" dir="auto">
                <span aria-hidden>
                  {(was === undefined ? [{ text: shown }] : changedWords(was, shown)).map((p, k) => (
                    <span key={k} data-changed={("changed" in p && p.changed) || undefined}>
                      {p.text}
                    </span>
                  ))}
                  {"\u200b"}
                </span>
                <textarea
                  rows={1}
                  value={shown}
                  aria-label={`${words.paragraph(i + 1)}${b.yours ? `, ${words.yours}` : ""}`}
                  onChange={(e) => type(b, e.target.value.replace(/\n+/g, " "))}
                  onKeyDown={(e) => {
                    const el = e.currentTarget;
                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      const [head, tail] = [shown.slice(0, el.selectionStart), shown.slice(el.selectionEnd)];
                      const id = `${uid}-${++made.current}`;
                      const its = b.yours ? b.was : b.text;
                      onChange(
                        blocks.flatMap((x) =>
                          x.id !== b.id
                            ? [x]
                            : tail
                              ? [
                                  { ...x, text: (heading ? "# " : "") + head.trimEnd(), yours: true, was: its },
                                  { id, text: tail.trimStart(), yours: true },
                                ]
                              : [x, { id, text: "", yours: true }],
                        ),
                      );
                      caret(id, 0);
                    }
                    if (e.key === "Backspace" && !shown && blocks.length > 1) {
                      e.preventDefault();
                      onChange(blocks.filter((x) => x.id !== b.id));
                      const near = blocks[i - 1] ?? blocks[i + 1]!;
                      caret(near.id, i ? near.text.length : 0);
                    }
                  }}
                />
              </div>
              {b.yours && (
                <button type="button" className="moon-artifact-lock moon-target" aria-label={`${words.yours}. ${words.unlock}`} title={words.unlock} onClick={() => put(b.id, { yours: undefined, was: undefined, offer: undefined })}>
                  <Lock aria-hidden />
                  <LockOpen aria-hidden />
                  <span>{words.yours}</span>
                </button>
              )}
              {b.yours && b.offer !== undefined && (
                <div className="moon-artifact-offer">
                  <p>
                    <b>{b.offer ? words.offer : words.drop}</b>
                    {b.offer && <span dir="auto">{b.offer.replace(/^# /, "")}</span>}
                  </p>
                  <div>
                    <Button size="sm" variant="secondary" register={false} onClick={() => (b.offer ? put(b.id, { text: b.offer, yours: undefined, was: undefined, offer: undefined }) : onChange(blocks.filter((x) => x.id !== b.id)))}>
                      {words.take}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => put(b.id, { offer: undefined })}>
                      {words.keep}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <footer className="moon-artifact-foot">
        <p role="status">
          {busy ? words.writing : changed ? words.changed(changed) : yours ? words.mine(yours) : words.hint}
          {!busy && changed > 0 && (
            <button type="button" onClick={() => onChange(blocks.map((b) => (b.yours ? b : { id: b.id, text: b.text })))}>
              {words.seen}
            </button>
          )}
        </p>
        {onAsk && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ask.trim() || busy) return;
              onAsk(ask.trim());
              setAsk("");
            }}
          >
            <input value={ask} aria-label={words.ask} placeholder={words.ask} onChange={(e) => setAsk(e.target.value)} />
            <Button size="icon-sm" register={false} type="submit" aria-label={words.send} loading={busy} disabled={!ask.trim() && !busy}>
              <ArrowUp aria-hidden />
            </Button>
          </form>
        )}
      </footer>
    </section>
  );
}
