"use client";

import { PenLine } from "lucide-react";
import { Fragment, useId, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { restingOn, type CorrectionSentence } from "./rests-on";
import { useWordRange, type WordRange } from "./use-word-range";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./correction.css";

/*
 * Correction: an answer you can strike words out of.
 *
 * A thumb pointing down says that something was wrong and not what. Here the
 * wrong words are struck through, as they would be on paper, and the right ones
 * written over them. Whatever else in the answer rested on those words is
 * marked at once, since a wrong date is never wrong by itself, and only that is
 * written again.
 */

export { restingOn, type CorrectionSentence } from "./rests-on";
export type Corrected = { sentence: number; wrong: string; right: string; /** It should hold from now on, and not only here. */ keep: boolean };
type Words = {
  hint: string;
  area: string;
  instead: (wrong: string) => string;
  right: string;
  keep: string;
  save: string;
  cancel: string;
  back: (right: string, wrong: string) => string;
  rests: (n: number) => string;
  rewrite: string;
  writing: string;
  kept: string;
  noted: string;
};
const WORDS: Words = {
  hint: "Draw through anything that’s wrong",
  area: "The answer. Arrow keys go from word to word, Enter strikes them out",
  instead: (wrong) => `Instead of “${wrong}”`,
  right: "What’s right?",
  keep: "Remember this",
  save: "Put it right",
  cancel: "Leave it",
  back: (right, wrong) => `${right}. Put “${wrong}” back`,
  rests: (n) => (n === 1 ? "One sentence rested on that" : `${n} sentences rested on that`),
  rewrite: "Work it out again",
  writing: "Working it out again",
  kept: "Put right, and it’ll remember",
  noted: "Put right",
};

export type CorrectionProps = Omit<React.ComponentProps<"div">, "children"> & {
  sentences: CorrectionSentence[];
  onCorrect: (correction: Corrected) => void;
  /** Given, sentences that rested on what was wrong can be written again. Give `sentences` back changed. */
  onRewrite?: (sentences: number[], corrections: Corrected[]) => void | Promise<unknown>;
  words?: Partial<Words>;
};
type Made = Corrected & { range: WordRange };

/** An answer whose wrong words can be struck out and written over. */
export function Correction({ sentences, onCorrect, onRewrite, words: wordsProp, className, ...props }: CorrectionProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [struck, setStruck] = useState<WordRange | null>(null);
  const [made, setMade] = useState<Made[]>([]);
  const [text, setText] = useState("");
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  // sentences that have been written again no longer rest on what was wrong
  const [settled, setSettled] = useState<number[]>([]);
  // a correction taken back after they were: they rest on it all over again
  const [taken, setTaken] = useState<number[]>([]);
  const field = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const redo = useRef<HTMLButtonElement>(null);

  const all = useMemo(() => {
    let i = 0;
    return sentences.map((s) => s.text.split(/\s+/).filter(Boolean).map((w) => ({ i: i++, text: w })));
  }, [sentences]);
  const flat = useMemo(() => all.flatMap((ws, s) => ws.map((w) => ({ ...w, s }))), [all]);
  const say = (r: WordRange) => flat.slice(r[0], r[1] + 1).map((w) => w.text).join(" ");
  // the stop at the end of a sentence stays, whatever is struck out before it
  const stopOf = (r: WordRange) => /[.,;:!?]+$/.exec(flat[r[1]]!.text)?.[0] ?? "";
  const bare = (r: WordRange) => say(r).slice(0, say(r).length - stopOf(r).length);
  const inside = (r: WordRange | null, i: number) => !!r && i >= r[0] && i <= r[1];

  const { range, caret, area: pointing } = useWordRange({
    count: flat.length,
    enabled: !busy,
    onPick: ([a, b]) => {
      // one correction is about one sentence, and what's been put right is put back by pressing it
      const s = flat[a]!.s;
      const to = flat.findLastIndex((w) => w.i <= b && w.s === s);
      if (made.some((m) => a <= m.range[1] && to >= m.range[0])) return;
      setStruck([a, to]);
      setText("");
      requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
    },
  });
  const marks = range ?? struck;
  const rest = restingOn(sentences, [...made.map((m) => m.sentence), ...taken]).filter((i) => !settled.includes(i) && !made.some((m) => m.sentence === i));
  const leave = () => {
    setStruck(null);
    area.current?.focus({ preventScroll: true });
  };
  const save = () => {
    if (!struck || !text.trim()) return;
    const correction: Corrected = { sentence: flat[struck[0]]!.s, wrong: bare(struck), right: text.trim(), keep };
    setMade((m) => [...m, { ...correction, range: struck }]);
    setSettled([]);
    onCorrect(correction);
    setStruck(null);
    // on to the next thing there is to do, if there is one
    requestAnimationFrame(() => (redo.current ?? area.current)?.focus({ preventScroll: true }));
  };
  const putBack = (m: Made) => {
    setMade((all) => all.filter((x) => x !== m));
    if (!settled.length) return;
    setTaken((all) => [...all, m.sentence]);
    setSettled([]);
  };
  const again = async () => {
    setBusy(true);
    try {
      await onRewrite?.(rest, made.map(({ range: _, ...c }) => c));
      setSettled((s) => [...s, ...rest]);
      setTaken([]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-slot="moon-correction" data-busy={busy || undefined} className={cn("moon-correct", className)} {...props}>
      <div ref={area} role="group" aria-label={words.area} dir="auto" className="moon-correct-text" {...pointing}>
        {all.map((ws, s) => (
          <Fragment key={s}>
            <span data-rests={rest.includes(s) || undefined} data-new={settled.includes(s) || undefined} className="moon-correct-sentence">
              {ws.map((w, k) => {
                const m = made.find((x) => inside(x.range, w.i));
                const space = k < ws.length - 1 ? " " : "";
                if (m)
                  return w.i !== m.range[0] ? null : (
                    <Fragment key={w.i}>
                      <button type="button" className="moon-correct-made" data-caret={(caret !== null && inside(m.range, caret)) || undefined} aria-label={words.back(m.right, m.wrong)} title={m.wrong} onPointerDown={(e) => e.stopPropagation()} onClick={() => putBack(m)}>
                        <del aria-hidden>{m.wrong}</del> <ins>{m.right}</ins>
                      </button>
                      {stopOf(m.range)}
                      {flat[m.range[1] + 1]?.s === s ? " " : ""}
                    </Fragment>
                  );
                return (
                  <Fragment key={w.i}>
                    <span data-word={w.i} data-caret={caret === w.i || undefined} data-struck={inside(marks, w.i) || undefined}>
                      {w.text}
                    </span>
                    <span data-struck={(inside(marks, w.i) && inside(marks, w.i + 1)) || undefined}>{space}</span>
                  </Fragment>
                );
              })}
            </span>{" "}
          </Fragment>
        ))}
      </div>

      {/* a finger covers the words it's striking out, so the foot says them */}
      {struck ? (
        <form
          className="moon-correct-form"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          onKeyDown={(e) => e.key === "Escape" && leave()}
        >
          <label htmlFor={`${uid}-right`}>{words.instead(bare(struck))}</label>
          <input ref={field} id={`${uid}-right`} value={text} placeholder={words.right} autoComplete="off" onChange={(e) => setText(e.target.value)} />
          <div>
            <label className="moon-correct-keep">
              <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
              {words.keep}
            </label>
            <Button size="sm" variant="ghost" onClick={leave}>
              {words.cancel}
            </Button>
            <Button size="sm" register={false} type="submit" disabled={!text.trim()}>
              {words.save}
            </Button>
          </div>
        </form>
      ) : (
        <div className="moon-correct-foot" data-rests={rest.length > 0 || undefined}>
          {!made.length && <PenLine aria-hidden />}
          <span role="status">{range ? `“${bare(range)}”` : busy ? words.writing : rest.length ? words.rests(rest.length) : made.length ? (made.some((m) => m.keep) ? words.kept : words.noted) : words.hint}</span>
          {rest.length > 0 && onRewrite && (
            <Button ref={redo} size="sm" register={false} loading={busy} onClick={() => void again()}>
              {words.rewrite}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
