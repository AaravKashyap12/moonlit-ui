"use client";

import { Slider } from "@base-ui/react/slider";
import { Check, CircleDashed, Minus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";
import "./moonlit.css";
import "./block.css";
import "./quotes.css";

/*
 * What people say, worst first.
 *
 * Nobody believes a wall of praise, because everybody knows who chose it. So this starts with the harshest thing
 * anyone has said, and what was done about it. All of them are on one line, from there to the kindest, and it says
 * how many there have been and whether any are missing. With three it shows three. With none it says that nobody has
 * said anything yet, which is a better thing to read than a quotation nobody said.
 */

export type Quote = {
  id?: string;
  text: string;
  who: string;
  /** What they do, or where they are. */
  role?: string;
  /** From 1, the harshest, to 5, the kindest. */
  score: 1 | 2 | 3 | 4 | 5;
  when?: string;
  /** What came of it. Leave it out for praise that needs no answer. */
  after?: { kind: "done" | "not-yet" | "no"; text: string };
};
export type QuotesProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  quotes?: Quote[];
  title?: React.ReactNode;
  /** How many you have had in all, if these aren’t every one. */
  total?: number;
  /** Where the rest of them are, and where to add one. */
  all?: { label: string; href: string };
  add?: { label: string; href: string } | null;
  /** When you opened, for when there are none yet. */
  since?: string;
};

const COLOUR = ["", "var(--moon-amber)", "var(--moon-amber)", "var(--moon-subtle-foreground)", "var(--moon-success)", "var(--moon-success)"];
const AFTER = {
  done: { label: "What we did", icon: Check, className: "bg-(--moon-success-soft) text-(--moon-success)" },
  "not-yet": { label: "Not yet", icon: CircleDashed, className: "bg-(--moon-warning-soft) text-(--moon-warning)" },
  no: { label: "We don’t agree", icon: Minus, className: "bg-(--moon-well) text-muted-foreground" },
};
const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** How one begins, in whole words: up to the last pause that fits, or else the last word worth ending on. */
const opening = (text: string, most: number) => {
  if (text.length <= most) return text;
  const ends = [...text.matchAll(/[\s,.;:?!]+/g)].map((m) => m.index).filter((i) => i <= most);
  const pause = ends.filter((i) => text[i] !== " ").at(-1) ?? 0;
  if (pause > most * 0.45) return `${text.slice(0, pause)}…`;
  return `${text.slice(0, ends.at(-1) ?? most).replace(/(\s+\S{1,3})+$/, "")}…`;
};

/** Everything people have said, or as much of it as there is, starting with the worst. */
export function Quotes({ quotes = SAMPLE, title = "The worst first", total, all, add = { label: "Say what you think", href: "#" }, since, className, ...props }: QuotesProps) {
  const [at, setAt] = useState(0);
  const [turned, setTurned] = useState(false);
  const list = [...quotes].sort((a, b) => a.score - b.score);
  const every = total === undefined || total <= list.length;
  const few = list.length < 4;

  const honest = !list.length ? null : every ? (
    `${NUMBERS[list.length] ?? list.length} ${list.length === 1 ? "person has" : "people have"} said something. ${list.length === 1 ? "This is it" : "These are all of them"}.`
  ) : (
    <>
      These are {list.length} of {total}.{" "}
      {all && (
        <a href={all.href} className="rounded-sm font-[540] text-foreground underline underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          {all.label}
        </a>
      )}
    </>
  );
  const foot = (
    <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3 text-[14px]/[21px] text-muted-foreground">
      <p className="min-w-0 flex-1 basis-[220px]">{honest}</p>
      {add && (
        <a href={add.href} className={buttonVariants({ variant: "secondary", className: "h-auto min-h-9 max-w-full shrink py-1.5" })}>
          {add.label}
        </a>
      )}
    </div>
  );

  if (!list.length)
    return (
      <section data-slot="moon-quotes" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
        <h2 className="max-w-[18em] text-[clamp(28px,6cqw,54px)] leading-[1.08] font-[570] tracking-[-0.043em] text-balance">
          Nobody has said anything yet.
        </h2>
        <p className="mt-4 max-w-[36em] text-[17px]/[27px] tracking-[-0.012em] text-pretty text-muted-foreground">
          {since ? `We opened ${since}. ` : ""}The first thing anybody says will be here, whatever it is.
        </p>
        {add && (
          <a href={add.href} className={buttonVariants({ size: "lg", className: "mt-7 h-auto min-h-11 max-w-full shrink py-2 text-[15px]" })}>
            {add.label}
          </a>
        )}
      </section>
    );

  if (few)
    return (
      <section data-slot="moon-quotes" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
        <h2 className="text-[15px]/[22px] font-[570]">{title}</h2>
        <ul className={cn("mt-6 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10", list.length > 1 && "@[760px]:auto-cols-fr @[760px]:grid-flow-col @[760px]:grid-cols-none")}>
          {list.map((q) => (
            <li key={q.id ?? q.text}>
              <figure>
                <blockquote className={cn("font-[520] tracking-[-0.022em] text-pretty", list.length === 1 ? "max-w-[24em] text-[clamp(24px,4.6cqw,40px)] leading-[1.22]" : "text-[21px]/[29px]")}>“{q.text}”</blockquote>
                <Who q={q} />
              </figure>
              {q.after && <After after={q.after} className="mt-4" />}
            </li>
          ))}
        </ul>
        {foot}
      </section>
    );

  return (
    <section data-slot="moon-quotes" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <h2 className="text-[15px]/[22px] font-[570]">{title}</h2>
      {/* all of them lie in one place, so it is always as tall as the tallest and the line below never moves */}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)]">
        {list.map((q, i) => (
          <div key={q.id ?? q.text} className={cn("col-start-1 row-start-1", i !== at ? "invisible" : turned && "moon-arrive")}>
            <figure>
              <blockquote className="max-w-[21em] text-[clamp(26px,5.2cqw,50px)] leading-[1.13] font-[550] tracking-[-0.04em] text-pretty">“{q.text}”</blockquote>
              <Who q={q} />
            </figure>
            {q.after && <After after={q.after} className="mt-5" />}
          </div>
        ))}
      </div>

      <Slider.Root
        value={at}
        min={0}
        max={list.length - 1}
        step={1}
        onValueChange={(v) => {
          setTurned(true);
          setAt(v as number);
        }}
        className="mt-9 px-[22px] @[760px]:mt-11"
      >
        <Slider.Control className="touch-pan-y cursor-pointer">
          <Slider.Track className="moon-quotes-line">
            {list.map((q, i) => (
              <span key={q.id ?? q.text} aria-hidden className="moon-quotes-mark" data-on={i === at ? "" : undefined} style={{ "--at": i / (list.length - 1), "--mark": COLOUR[q.score] } as React.CSSProperties} />
            ))}
            <Slider.Thumb className="moon-quotes-hand" aria-label="From the harshest to the kindest" getAriaValueText={(_, v) => `${v + 1} of ${list.length}. ${list[v]?.who}: ${list[v]?.text}`} />
          </Slider.Track>
          {/* how each one begins, while there is room for it */}
          {list.length < 9 && (
            <div aria-hidden className="relative hidden h-[38px] text-[13px]/[18px] @[760px]:block">
              {list.map((q, i) => (
                <span
                  key={q.id ?? q.text}
                  className={cn("absolute top-0 line-clamp-2 px-1 text-pretty transition-colors duration-300", i === at ? "text-foreground" : "text-(--moon-subtle-foreground)", i === 0 ? "-ms-[22px] ps-0" : i === list.length - 1 ? "-translate-x-full rtl:translate-x-full ms-[22px] pe-0 text-end" : "-translate-x-1/2 rtl:translate-x-1/2 text-center")}
                  style={{ insetInlineStart: `${(i / (list.length - 1)) * 100}%`, width: `${(i === 0 || i === list.length - 1 ? 66 : 86) / (list.length - 1)}%` }}
                >
                  {opening(q.text, Math.round((i === 0 || i === list.length - 1 ? 132 : 163) / (list.length - 1)))}
                </span>
              ))}
            </div>
          )}
        </Slider.Control>
      </Slider.Root>
      <div aria-hidden className={cn("mt-1 flex justify-between text-[13px]/[18px] text-(--moon-subtle-foreground)", list.length < 9 && "@[760px]:hidden")}>
        <span>Harshest</span>
        <span className="tabular-nums">
          {at + 1} of {list.length}
        </span>
        <span>Kindest</span>
      </div>
      {foot}
    </section>
  );
}

const Who = ({ q }: { q: Quote }) => (
  <figcaption className="mt-4 text-[14px]/[21px]">
    <span className="font-[560]">{q.who}</span>
    {(q.role || q.when) && <span className="text-muted-foreground">, {[q.role, q.when].filter(Boolean).join(", ")}</span>}
  </figcaption>
);
function After({ after, className }: { after: NonNullable<Quote["after"]>; className?: string }) {
  const { label, icon: Icon, className: tone } = AFTER[after.kind];
  return (
    <p className={cn("flex max-w-[52em] items-start gap-3 text-[14px]/[21px]", className)}>
      <span aria-hidden className={cn("mt-px grid size-5 shrink-0 place-items-center rounded-full", tone)}>
        <Icon className="size-3" strokeWidth={2.6} />
      </span>
      <span className="text-pretty">
        <span className="font-[560]">{label}.</span> <span className="text-muted-foreground">{after.text}</span>
      </span>
    </p>
  );
}

const SAMPLE: Quote[] = [
  { score: 1, text: "It lost an hour of my work, and nobody told me for a day.", who: "Sample person one", role: "who left", after: { kind: "done", text: "Work is kept every few seconds now, and if we lose anything you hear from us within the hour. That was in version 4.1." } },
  { score: 2, text: "Slow at nine in the morning, which is when all of us need it.", who: "Sample person two", role: "a team of forty", after: { kind: "done", text: "We found it in March. It has been quick at nine since version 4.2." } },
  { score: 2, text: "No good on the train, and the train is where I have the time.", who: "Sample person three", after: { kind: "not-yet", text: "You can read without a connection, but not search. We hope to have it by the summer." } },
  { score: 3, text: "It does what it says. I would like it to be blue.", who: "Sample person four", role: "a team of six", after: { kind: "no", text: "We tried it in blue. Yours can be any colour you like, in the settings." } },
  { score: 4, text: "I have stopped writing things on my hand.", who: "Sample person five", role: "a team of two" },
  { score: 5, text: "My mother uses it, and she has never once rung me about it.", who: "Sample person six", role: "whose mother rings about most things" },
];
