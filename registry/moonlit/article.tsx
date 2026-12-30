"use client";

import { Slider } from "@base-ui/react/slider";
import { useReducedMotion } from "motion/react";
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Count } from "./count";
import "./moonlit.css";
import "./block.css";
import "./article.css";

/*
 * An article that is as long as you have.
 *
 * “7 min read” tells somebody with three minutes to go away. This one can be read in one. Whoever wrote it has said of
 * each sentence whether it could be done without, and as you slide the minutes they leave or come back, the least
 * needed first. Where something was left out there is a small mark, and it opens there.
 */

/** A sentence that always stays, or one that can go: 3 is the first to go, 2 the next. */
export type Sentence = string | [keep: 2 | 3, text: string];
export type ArticleBlock = { p: Sentence[] } | { h: string } | { figure: React.ReactNode; caption?: string; keep?: 2 | 3 };
export type ArticleProps = Omit<React.ComponentProps<"article">, "children" | "title"> & {
  title?: string;
  /** One or two sentences under it, which are always there. */
  opening?: string;
  by?: string;
  published?: Date;
  /** What has changed since, if anything has. */
  changed?: { on: Date; what: string };
  blocks?: ArticleBlock[];
  /** How many words you think they read in a minute. */
  pace?: number;
  /** Minutes to begin with. Left out, it is all of it. */
  defaultMinutes?: number;
  onMinutesChange?: (minutes: number) => void;
  locale?: string;
};

const words = (s: string) => s.split(/\s+/).length;
const say = (m: number) => {
  const half = Math.round(m * 2) / 2;
  return half < 1 ? "half a minute" : half === 1 ? "a minute" : `${Math.floor(half)}${half % 1 ? "½" : ""} minutes`;
};

/** A piece of writing, and a handle for how long it is. */
export function Article({ title = TITLE, opening = OPENING, by = "Sample Writer", published = new Date(2026, 9, 6), changed = CHANGED, blocks = TEXT, pace = 210, defaultMinutes, onMinutesChange, locale = "en-GB", className, ...props }: ArticleProps) {
  const reduced = useReducedMotion();
  /* every sentence has a place in the order of leaving: the ones that stay, then the twos, then the threes */
  const { need, least, most, count } = useMemo(() => {
    const all: { key: string; keep: number; n: number }[] = [];
    blocks.forEach((b, i) => {
      if ("p" in b) b.p.forEach((s, k) => all.push({ key: `${i}.${k}`, keep: typeof s === "string" ? 1 : s[0], n: words(typeof s === "string" ? s : s[1]) }));
      else if ("figure" in b) all.push({ key: `${i}`, keep: b.keep ?? 1, n: 24 });
    });
    const need = new Map<string, number>();
    let sum = words(title) + words(opening);
    let least = 0;
    for (const keep of [1, 2, 3]) {
      for (const s of all.filter((x) => x.keep === keep)) {
        sum += s.n;
        need.set(s.key, keep === 1 ? 0 : sum / pace);
      }
      if (keep === 1) least = sum / pace;
    }
    return { need, least, most: sum / pace, count: sum };
  }, [blocks, opening, pace, title]);
  const [minutes, setMinutes] = useState(Math.min(most, Math.max(least, defaultMinutes ?? most)));
  /** Places that were opened by hand, whatever the length. */
  const [opened, setOpened] = useState<string[]>([]);
  const fresh = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, number>>(new Map());

  const has = (key: string) => (need.get(key) ?? 0) <= minutes + 1e-6 || opened.includes(key);
  const change = (m: number) => {
    fresh.current = true;
    before.current = new Map([...(box.current?.querySelectorAll<HTMLElement>("[data-block]") ?? [])].map((el) => [el.dataset.block!, el.offsetTop]));
    setMinutes(m);
    setOpened([]);
    onMinutesChange?.(m);
  };
  /* what stays goes to its new place on the page, from the one it had */
  useLayoutEffect(() => {
    const from = before.current;
    before.current = new Map();
    if (reduced || !from.size) return;
    box.current?.querySelectorAll<HTMLElement>("[data-block]").forEach((el) => {
      const was = from.get(el.dataset.block!);
      if (was === undefined || was === el.offsetTop) return;
      el.animate([{ translate: `0 ${was - el.offsetTop}px` }, { translate: "0 0" }], { duration: 460, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" });
    });
  }, [minutes, opened, reduced]);

  const whole = minutes >= most - 1e-6;
  const dated = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
  const shown = [...need].reduce((n, [key]) => n + (has(key) ? 1 : 0), 0);
  return (
    <article data-slot="moon-article" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <header>
        <h2 className="text-[clamp(30px,6.4cqw,48px)] leading-[1.06] font-[590] tracking-[-0.042em] text-balance">{title}</h2>
        <p className="mt-4 text-[clamp(17px,2.6cqw,20px)] leading-[1.45] tracking-[-0.014em] text-pretty text-muted-foreground">{opening}</p>
        <p className="mt-4 text-[13.5px]/[20px] text-muted-foreground">
          <span className="font-[550] text-foreground">{by}</span>, {dated.format(published)}.{" "}
          {changed && (
            <>
              Changed on {dated.format(changed.on)}: {changed.what}
            </>
          )}
        </p>
      </header>

      <div className="moon-article-bar mt-6 overflow-x-clip px-4 py-2.5 text-[13px]/[19px] tracking-[-0.006em]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p className="min-w-[132px] tabular-nums" role="status" aria-label={whole ? `The whole of it, ${say(most)}` : `Cut to ${say(minutes)}`}>
            <span aria-hidden>
              <span className="font-[570]">I have {say(minutes)}</span>
              <span className="block text-[12px]/[16px] text-muted-foreground">
                <Count to={shown} ms={0} /> of {need.size} parts of it
              </span>
            </span>
          </p>
          <Slider.Root value={minutes} min={least} max={most} step={(most - least) / 40} onValueChange={(v) => change(v as number)} className="min-w-[140px] flex-1 px-2.5 [direction:ltr]">
            <Slider.Control className="touch-pan-y cursor-pointer py-[19px]">
              <Slider.Track className="moon-article-track">
                <i style={{ width: `${((minutes - least) / Math.max(1e-6, most - least)) * 100}%` }} />
                <Slider.Thumb className="moon-article-thumb" aria-label="How long you have" getAriaValueText={(_, v) => say(v)} />
              </Slider.Track>
            </Slider.Control>
          </Slider.Root>
          <Button size="sm" variant="secondary" register={false} className="h-auto min-h-8 max-w-full shrink [&>span]:py-1" onClick={() => change(whole ? least : most)}>
            {whole ? "Only the point of it" : "All of it"}
          </Button>
        </div>
      </div>

      <div ref={box} className="relative mt-7 text-[17px]/[28px] tracking-[-0.011em]">
        {blocks.map((b, i) => {
          if ("h" in b) {
            // a heading with nothing under it goes too
            const rest = blocks.slice(i + 1);
            const end = rest.findIndex((x) => "h" in x);
            const under = (end < 0 ? rest : rest.slice(0, end)).some((x, k) => ("p" in x ? x.p.some((_, n) => has(`${i + 1 + k}.${n}`)) : "figure" in x && has(`${i + 1 + k}`)));
            return (
              under && (
                <h3 key={i} data-block={i} className="mt-9 mb-3 text-[21px]/[28px] font-[590] tracking-[-0.024em]">
                  {b.h}
                </h3>
              )
            );
          }
          if ("figure" in b)
            return (
              has(`${i}`) && (
                <figure key={i} data-block={i} className="my-7">
                  {b.figure}
                  {b.caption && <figcaption className="mt-2.5 text-[13.5px]/[20px] text-muted-foreground">{b.caption}</figcaption>}
                </figure>
              )
            );
          const any = b.p.some((_, k) => has(`${i}.${k}`));
          return (
            any && (
              <p key={i} data-block={i} className="mb-5 text-pretty">
                {b.p.map((s, k) => {
                  const key = `${i}.${k}`;
                  const text = typeof s === "string" ? s : s[1];
                  if (has(key))
                    return (
                      <Fragment key={k}>
                        <span className={cn(typeof s !== "string" && fresh.current && "moon-article-new")}>{text}</span>{" "}
                      </Fragment>
                    );
                  // several left out together are one mark
                  if (k > 0 && !has(`${i}.${k - 1}`)) return null;
                  const run = b.p.slice(k).findIndex((_, n) => has(`${i}.${k + n}`));
                  const keys = b.p.slice(k, run < 0 ? undefined : k + run).map((_, n) => `${i}.${k + n}`);
                  return (
                    <button key={k} type="button" aria-label={`Read ${keys.length === 1 ? "the sentence" : `the ${keys.length} sentences`} left out here`} className="moon-article-cut moon-target" onClick={() => ((fresh.current = true), setOpened((o) => [...o, ...keys]))} />
                  );
                })}
              </p>
            )
          );
        })}
      </div>
      <p className="mt-8 border-t border-border pt-4 text-[13.5px]/[20px] text-pretty text-muted-foreground tabular-nums">
        {whole ? `That is all of it: ${count.toLocaleString(locale)} words.` : "That is the short of it. It was cut by whoever wrote it, a sentence at a time, and not by a machine."}
      </p>
    </article>
  );
}

/* ---- a sample, about a bus that doesn't exist ---- */
const TITLE = "The bus that waits for the boat";
const OPENING = "For eleven years the last bus out of the harbour left on time, and empty. Then somebody asked the driver what it was for.";
const CHANGED = { on: new Date(2026, 11, 2), what: "the ferry has a new winter timetable, and the figures are for that one." };
const night = [4, 0, 11, 2, 26, 7, 0, 15, 3, 9, 41, 0, 6, 19, 2, 0, 8, 33, 5, 12];
const TEXT: ArticleBlock[] = [
  {
    p: [
      "The last ferry is due at ten to nine, and the last bus left at nine.",
      [3, "Ten minutes is enough to walk from one to the other, even with a pushchair."],
      "On paper, everybody got home.",
      [2, "On two nights in five, the ferry was more than ten minutes late, and forty people stood on the quay and watched the lights of the bus go up the hill."],
      [3, "There is one taxi in the town, and it belongs to a man who goes to bed at half past eight."],
    ],
  },
  {
    p: [
      [2, "Nobody had done anything wrong."],
      "The bus was run by one office and measured on leaving at nine; the ferry was run by another and measured on nobody being drowned.",
      [3, "Each sent the other its timetable twice a year, by post, and each was pleased with its own."],
      "Between the two there was a gap ten minutes wide, and it wasn’t on anybody’s sheet.",
    ],
  },
  {
    figure: (
      <svg viewBox="0 0 640 150" className="w-full [direction:ltr]" role="img" aria-label="Twenty nights. On eight of them the ferry came after the bus had gone.">
        <path d="M0 76H640" stroke="var(--foreground)" strokeWidth="1.25" strokeDasharray="4 4" />
        <text x="0" y="68" fontSize="12.5" fontWeight="560" fill="var(--foreground)">
          The bus goes
        </text>
        {night.map((n, i) => {
          const late = n > 10;
          return (
            <g key={i}>
              <path d={`M${20 + i * 31.6} 128V${100 - n * 2.3}`} stroke={late ? "var(--moon-amber)" : "var(--moon-brand)"} strokeWidth="2.5" />
              <circle cx={20 + i * 31.6} cy={100 - n * 2.3} r="5.5" fill={late ? "var(--moon-amber)" : "var(--moon-brand)"} />
            </g>
          );
        })}
        <path d="M0 128.5H640" stroke="var(--border)" />
        <text x="0" y="146" fontSize="12.5" fill="var(--muted-foreground)">
          Twenty nights in October, by when the ferry tied up
        </text>
      </svg>
    ),
    caption: "The ferry was early enough on twelve nights of twenty. On the others the bus had gone.",
    keep: 2,
  },
  { h: "What the driver did" },
  {
    p: [
      "In the spring a new driver was given the route, and began to wait.",
      [3, "It was not a decision, by the driver’s own account."],
      [2, "The boat could be seen from the cab, coming in past the light with everybody standing up, and it seemed rude."],
      "Six minutes was usually enough.",
      [3, "Once it was twenty-five, and somebody brought the driver a cup of tea."],
    ],
  },
  {
    p: [
      "The office noticed, because the bus was now late.",
      [2, "It had been on time for eleven years, and the line on the wall that had always been green went red in a week."],
      [3, "A letter was written."],
      "What the line didn’t show was that there were people on it.",
      [2, "The nine o’clock had carried three passengers a night, and now it carried twenty-six."],
    ],
  },
  { h: "What it cost" },
  {
    p: [
      "It cost nine minutes of a driver’s time, on the nights the sea was bad.",
      [3, "The depot worked it out to the penny, as depots do, and it came to less than the paint on the shelter."],
      [2, "Two people further up the line now wait a little longer, and one of them has written to say so."],
      [3, "She is right, and she was thanked."],
    ],
  },
  {
    p: [
      [3, "It would be easy to say that the driver was kind and the office was not, and that isn’t so."],
      [2, "The office was asked to keep a promise, and kept it every night."],
      "It was the wrong promise: that the bus would leave at nine, when what anybody wanted was to get home.",
    ],
  },
  { h: "What we changed" },
  {
    p: [
      "The timetable now says “after the boat”.",
      [2, "There was some worry that nobody would understand it."],
      [3, "Everybody has always understood it."],
      "The two offices look at one line on one wall, and it counts the people who were left on the quay.",
      [2, "Last month that was none, on thirty nights of thirty."],
      [3, "On the thirty-first there was no boat."],
    ],
  },
];
