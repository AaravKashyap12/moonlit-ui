"use client";

import { ArrowUp, Mic, Square } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./voice.css";

/*
 * Voice: speaking to an AI, where every word stands under its own sound.
 *
 * The sound comes in at the end of the line. When a word is made out, its piece
 * of the sound gathers over it, so what was said and what was heard are one
 * line and can be read against each other. A word it wasn't sure of is amber.
 *
 * Press a word, or draw across several, and say only those again: the new
 * sound goes in where they stood. The rest is left alone. The reply is spoken
 * from the same kind of line, each word lighting as it's said.
 */

export type VoiceWord = {
  text: string;
  /** How loud it was, start to end, 0 to 1. */
  levels: number[];
  /** How sure it is of the word, 0 to 1. Under 0.6 it says so. */
  sure?: number;
};
type Words = { idle: string; start: string; listening: string; stop: string; again: (words: string) => string; unsure: (n: number) => string; send: string; speaking: string; hush: string; word: (text: string, unsure: boolean) => string; said: string };
const WORDS: Words = {
  idle: "Press, and say it",
  start: "Start listening",
  listening: "Listening",
  stop: "Done",
  again: (words) => `Say “${words}” again`,
  unsure: (n) => `Not sure of ${n === 1 ? "one word" : `${n} words`}. Press it to say it again`,
  send: "Send",
  speaking: "Speaking",
  hush: "Stop",
  word: (text, unsure) => (unsure ? `${text}, not sure` : text),
  said: "What it heard",
};

export type VoiceProps = Omit<React.ComponentProps<"section">, "children"> & {
  state: "idle" | "listening" | "done" | "speaking";
  words: VoiceWord[];
  /** Sound that hasn't been made out yet. */
  live?: number[];
  /** While it speaks: the word it's on. */
  at?: number;
  onStart?: () => void;
  onStop?: () => void;
  /** Listen once more, for the words from one place to another. */
  onAgain?: (from: number, to: number) => void;
  onSend?: () => void;
  labels?: Partial<Words>;
};

/** Levels drawn as `n` bars. */
const Sound = ({ levels, n }: { levels: number[]; n: number }) => (
  <span aria-hidden className="moon-voice-sound">
    {Array.from({ length: n }, (_, i) => {
      const from = Math.floor((i / n) * levels.length);
      const some = levels.slice(from, Math.max(from + 1, Math.floor(((i + 1) / n) * levels.length)));
      return <i key={i} style={{ height: `${Math.round(8 + Math.max(0, ...some) * 92)}%` }} />;
    })}
  </span>
);

/** About as many bars as there's room for over a word: a thin letter has room for fewer. */
const barsOver = (text: string) => Math.max(2, Math.round([...text].reduce((n, c) => n + (/[iIjltfr1'’.,!:;]/.test(c) ? 0.9 : 1.9), 0)));

/** Speech, with each word under its own sound, so that one of them can be said again. */
export function Voice({ state, words, live = [], at = -1, onStart, onStop, onAgain, onSend, labels, className, ...props }: VoiceProps) {
  const uid = useId();
  const say = { ...WORDS, ...labels };
  const [held, setHeld] = useState<[number, number] | null>(null);
  const [redoing, setRedoing] = useState<[number, number] | null>(null);
  const drawing = useRef<number | null>(null);
  const listening = state === "listening";
  useEffect(() => {
    if (!listening) setRedoing(null);
  }, [listening]);
  useEffect(() => setHeld(null), [words]);

  const range = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
  const inside = (r: [number, number] | null, i: number) => !!r && i >= r[0] && i <= r[1];
  const can = state === "done" && !!onAgain;
  const unsure = words.filter((w) => (w.sure ?? 1) < 0.6).length;
  const phrase = held ? words.slice(held[0], held[1] + 1).map((w) => w.text).join(" ") : "";
  const again = () => {
    if (!held) return;
    setRedoing(held);
    onAgain?.(...held);
  };

  // the newest sound, as much of it as there's room for
  const tail = <Sound key="live" levels={live.slice(-64)} n={Math.min(64, live.length)} />;
  return (
    <section aria-label={say.said} data-slot="moon-voice" data-state={state} className={cn("moon-voice", className)} {...props}>
      <div
        className="moon-voice-line"
        dir="auto"
        onPointerMove={(e) => {
          if (drawing.current === null || !e.buttons) return;
          const over = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-word]");
          if (over && e.currentTarget.contains(over)) setHeld(range(drawing.current, Number(over.dataset.word)));
        }}
        onPointerUp={() => (drawing.current = null)}
        onPointerCancel={() => (drawing.current = null)}
      >
        {words.length === 0 && live.length === 0 && <p className="moon-voice-empty">{state === "idle" ? say.idle : ""}</p>}
        {words.map((w, i) => {
          const doubt = (w.sure ?? 1) < 0.6;
          const gone = inside(redoing, i) && listening;
          return [
            redoing && listening && i === redoing[0] ? tail : null,
            <span
              key={`${i}-${w.text}`}
              data-word={i}
              className="moon-voice-word"
              data-unsure={doubt || undefined}
              data-held={inside(held, i) || undefined}
              data-gone={gone || undefined}
              data-said={(state === "speaking" && i <= at) || undefined}
              data-now={(state === "speaking" && i === at) || undefined}
              {...(can
                ? {
                    role: "button",
                    tabIndex: 0,
                    "aria-pressed": inside(held, i),
                    "aria-label": say.word(w.text, doubt),
                    onPointerDown: (e: React.PointerEvent) => {
                      drawing.current = e.shiftKey && held ? held[0] : i;
                      setHeld(held && held[0] === i && held[1] === i ? null : range(drawing.current, i));
                    },
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setHeld(inside(held, i) ? null : e.shiftKey && held ? range(held[0], i) : [i, i]);
                      }
                      if (e.key === "Escape") setHeld(null);
                    },
                  }
                : {})}
            >
              <Sound levels={w.levels} n={barsOver(w.text)} />
              <span>{w.text}</span>
            </span>,
          ];
        })}
        {listening && !redoing && live.length > 0 && tail}
      </div>
      <div className="moon-voice-foot">
        <span className="moon-voice-status" data-unsure={(state === "done" && unsure > 0 && !held) || undefined}>
          {listening ? say.listening : state === "speaking" ? say.speaking : state === "done" && unsure > 0 && !held && onAgain ? say.unsure(unsure) : ""}
        </span>
        {state === "idle" && (
          <button type="button" className="moon-voice-mic moon-target" aria-label={say.start} onClick={onStart}>
            <Mic aria-hidden />
          </button>
        )}
        {(listening || state === "speaking") && (
          <Button size="sm" variant="secondary" register={false} onClick={onStop}>
            <Square aria-hidden fill="currentColor" strokeWidth={0} className="!size-[9px]" />
            {listening ? say.stop : say.hush}
          </Button>
        )}
        {state === "done" && held && onAgain && (
          <Button size="sm" variant="brand" register={false} className="moon-voice-again" onClick={again}>
            <Mic aria-hidden />
            <span>{say.again(phrase)}</span>
          </Button>
        )}
        {state === "done" && onSend && (
          <Button size="sm" register={false} onClick={onSend}>
            {say.send}
            <ArrowUp aria-hidden />
          </Button>
        )}
      </div>
      <span id={`${uid}-said`} role="status" className="sr-only">
        {state === "done" ? words.map((w) => w.text).join(" ") : listening ? say.listening : ""}
      </span>
    </section>
  );
}
