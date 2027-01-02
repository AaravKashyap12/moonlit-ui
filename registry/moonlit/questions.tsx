"use client";

import { Tabs } from "@base-ui/react/tabs";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { isThing, Thing, type ThingName } from "./things";
import "./moonlit.css";
import "./block.css";
import "./questions.css";

/*
 * Questions that are answered before you open them.
 *
 * Someone reading a page of questions wants a word: yes, no, eight pounds. Everywhere else that word is the first
 * thing in a paragraph, inside a box, behind a plus sign. Here it is as big as there is room for. Run down the list
 * and it changes with you: yes, never, two minutes, no. Beside it is a thing that says the same: a door standing open,
 * eight coins, a diary with a lock on it. They are engraved, in ink on white, and the one part of each that is in
 * colour is the answer. The why of it is one short paragraph at the foot, for whoever wants it. It has a way of making
 * you answer honestly, because “It depends” looks terrible at this size.
 */

export type Question = {
  /** The question, as somebody would ask it. */
  ask: string;
  /** The answer in a word or two: “Yes”, “Never”, “£8”. A longer one is set smaller, on two or three lines. */
  word: string;
  /** The why of it, in a sentence or three. */
  why: React.ReactNode;
  link?: { label: string; href: string };
  /** What stands beside the answer: one of the things there are, or a picture of your own, about as wide as it is tall. */
  picture?: ThingName | React.ReactElement;
};
export type QuestionsProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  questions?: Question[];
  title?: React.ReactNode;
  /** The last line, for a question that isn’t here. */
  other?: { text: string; label: string; href: string } | null;
  /** The question answered at first. */
  defaultOpen?: number;
};

/** About how wide a word is, in letters: an i is not an m. */
const breadth = (word: string) => [...word].reduce((n, c) => n + (/[ijlI1.,’'!]/.test(c) ? 0.5 : /[mwMW%]/.test(c) ? 1.42 : /[A-Z£€$0-9]/.test(c) ? 1.1 : c === " " ? 0.48 : 1), 0);

/**
 * Sets an answer on as many lines as let it be largest: “Yes” on one, “As many as you like” on two or three. The room
 * is taken to be about twice as wide as it is tall; the stylesheet then fits it to the width there really is.
 */
function lines(word: string) {
  const words = word.trim().split(/\s+/);
  let best = { rows: [word], size: 0 };
  for (let k = 1; k <= Math.min(3, words.length); k++) {
    // as even as the words allow: the widest line is made as narrow as it can be
    const split = (from: number, left: number): string[] => {
      if (left === 1) return [words.slice(from).join(" ")];
      let kept: string[] = [];
      for (let to = from + 1; to <= words.length - left + 1; to++) {
        const rows = [words.slice(from, to).join(" "), ...split(to, left - 1)];
        if (!kept.length || Math.max(...rows.map(breadth)) < Math.max(...kept.map(breadth))) kept = rows;
      }
      return kept;
    };
    const rows = split(0, k);
    const size = Math.min(1 / k, 2 / (Math.max(...rows.map(breadth)) * 0.56));
    if (size > best.size * 1.04) best = { rows, size };
  }
  return best.rows;
}

function Word({ children, leaving, still }: { children: string; leaving?: boolean; still?: boolean }) {
  const rows = lines(children);
  let i = 0;
  return (
    <span aria-hidden className="moon-questions-word block" data-leaving={leaving ? "" : undefined}>
      <span style={{ "--n": Math.max(1.6, ...rows.map(breadth)).toFixed(2), "--rows": rows.length } as React.CSSProperties}>
        {rows.map((row, r) => (
          <span key={r} className="block">
            {[...row].map((c, k) => (
              <span key={k} className={still ? undefined : "moon-questions-letter"} style={{ "--i": i++ } as React.CSSProperties}>
                {c}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}

export type QuestionPosterProps = {
  word: string;
  picture?: Question["picture"];
  /** It was there when the page opened, and nothing in it moves. */
  still?: boolean;
  /** Another is being put over it. */
  leaving?: boolean;
  className?: string;
};
/** An answer in a word, as big as there’s room for, with a thing beside it. */
export function QuestionPoster({ word, picture, still, leaving, className }: QuestionPosterProps) {
  return (
    <div aria-hidden className={cn("moon-questions-poster", className)} data-lines={lines(word).length} data-arriving={still || leaving ? undefined : ""}>
      {picture && <div className="moon-questions-thing">{isThing(picture) ? <Thing name={picture} /> : picture}</div>}
      <Word still={still} leaving={leaving}>
        {word}
      </Word>
    </div>
  );
}

/** A list of questions, and the answer to the one in hand, as large as it will go. */
export function Questions({ questions = SAMPLE, title = "Asked, and answered", other = { text: "Something else?", label: "Ask us", href: "#" }, defaultOpen = 0, className, ...props }: QuestionsProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [near, setNear] = useState<number | null>(null);
  const [gone, setGone] = useState<{ i: number; key: number } | null>(null);
  /** The answer on show, and how many there have been. */
  const [last, setLast] = useState({ i: defaultOpen, n: 0 });
  const wait = useRef(0);
  const at = near ?? open;
  const now = questions[at];

  // the poster that was there stays up until the next one is over it
  if (last.i !== at) {
    setLast({ i: at, n: last.n + 1 });
    const was = questions[last.i];
    if (was) setGone({ i: last.i, key: last.n });
  }
  useEffect(() => {
    if (!gone) return;
    const t = setTimeout(() => setGone(null), 560);
    return () => clearTimeout(t);
  }, [gone]);
  useEffect(() => () => clearTimeout(wait.current), []);

  /** A pointer that only passes over a question on its way somewhere doesn’t count as asking it. */
  const pass = (i: number | null) => {
    clearTimeout(wait.current);
    wait.current = window.setTimeout(() => setNear(i), i === null ? 180 : 70);
  };

  if (!now) return null;
  return (
    <section data-slot="moon-questions" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <Tabs.Root value={open} onValueChange={(v) => (setNear(null), setOpen(Number(v)))} orientation="vertical" className="grid grid-cols-[minmax(0,1fr)] gap-x-12 @[860px]:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] @[860px]:gap-x-16">
        <div className="contents @[860px]:block">
          <h2 className="order-1 text-[clamp(28px,5cqw,40px)] leading-[1.1] font-[580] tracking-[-0.038em]">{title}</h2>
          <Tabs.List activateOnFocus loopFocus={false} aria-label={typeof title === "string" ? title : "Questions"} className="order-3 @[860px]:mt-7 @[860px]:border-t" onPointerLeave={() => pass(null)}>
            {questions.map((q, i) => (
              <Tabs.Tab
                key={q.ask}
                value={i}
                onPointerEnter={(e) => e.pointerType === "mouse" && pass(i)}
                className={cn(
                  "moon-questions-ask flex min-h-[50px] w-full items-center gap-4 border-b py-2.5 text-start text-[16px]/[23px] tracking-[-0.013em] outline-none focus-visible:rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  i === at ? "font-[560] text-foreground" : "text-muted-foreground",
                )}
              >
                <span className="flex-1">{q.ask}</span>
                <span aria-hidden className="moon-questions-label">
                  {q.word}
                </span>
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {other && (
            <p className="order-4 mt-5 text-[14px]/[21px] text-muted-foreground">
              {other.text}{" "}
              <a href={other.href} className="rounded-sm font-[540] text-foreground underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                {other.label}
              </a>
            </p>
          )}
        </div>

        {/* on a narrow screen the answer stands over the list, and stays there as the list goes by */}
        <div className="sticky top-0 z-10 order-2 -mx-1 bg-(--moon-questions-ground,var(--background)) px-1 py-3 @[860px]:static @[860px]:order-none @[860px]:mx-0 @[860px]:bg-transparent @[860px]:p-0">
          <div className="moon-questions-wall">
            {gone && questions[gone.i] && <QuestionPoster key={gone.key} leaving word={questions[gone.i]!.word} picture={questions[gone.i]!.picture} />}
            <QuestionPoster key={last.n} still={last.n === 0} word={now.word} picture={now.picture} />
            {questions.map((q, i) => (
              <Tabs.Panel key={q.ask} value={i} keepMounted hidden={i !== at} className={cn("moon-questions-why", last.n > 0 && "moon-arrive")}>
                <p className="sr-only">{q.word}</p>
                <p>{q.why}</p>
                {q.link && (
                  <a href={q.link.href} className="mt-2.5 inline-flex items-center gap-1.5 rounded-sm font-[580] underline decoration-1 underline-offset-4 outline-none hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
                    {q.link.label}
                    <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
                  </a>
                )}
              </Tabs.Panel>
            ))}
          </div>
        </div>
      </Tabs.Root>
    </section>
  );
}

const SAMPLE: Question[] = [
  { ask: "Can I leave whenever I like?", word: "Yes", picture: "door", why: "Press one button and it stops at the end of the month. Nobody rings you up to talk you out of it." },
  { ask: "What does it cost?", word: "£8", picture: "coins", why: "A month, for each person. Paid by the year it comes to £6. Up to three people is free, and stays free.", link: { label: "See the plans", href: "#" } },
  { ask: "Do you read what we write?", word: "Never", picture: "diary", why: "Your notes are locked with a key that only your team holds. We couldn’t read them if we wanted to." },
  { ask: "How long does it take to set up?", word: "2 minutes", picture: "kettle", why: "Paste a list of your people and you’re in. Bringing your old notes over takes a little longer, and happens while you work." },
  { ask: "Does it work without the internet?", word: "Partly", picture: "glass", why: "You can read and write everything you’ve opened this week. It is all sent when you’re back. Search needs a connection." },
  { ask: "Is there an app for my phone?", word: "Not yet", picture: "sprout", why: "The website works well on a phone and can be kept on your home screen. An app is on the list for spring, and we’d sooner say so than call the website one." },
  { ask: "Can I take my work with me?", word: "All of it", picture: "suitcase", why: "As plain text and pictures, in folders named the way you named them. You don’t have to ask us first." },
];
