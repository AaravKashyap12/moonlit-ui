"use client";

import { Slider } from "@base-ui/react/slider";
import { useReducedMotion } from "motion/react";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Count } from "./count";
import { INKS, inksOf, watch } from "./engraved";
import { harbour } from "./harbour";
import type { Inks } from "./levels";
import "./moonlit.css";
import "./block.css";
import "./article.css";

/*
 * An article that is as long as you have.
 *
 * “7 min read” tells somebody with three minutes to go away. This one can be read in one. It comes on a paper that is
 * folded like a concertina, with its picture on it, engraved in your own inks: pull that out as far as you have time. Whoever wrote it has said of
 * each sentence whether it could be done without, and as the paper folds up they leave, the least needed first, and
 * come back as it’s pulled out. Where something was left out there is a small fold, and it opens there.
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
  /** The address of a picture to print on the paper, about four and a half times as wide as it’s tall. Left out, the piece itself is on it, in small. */
  cover?: string;
  /** What is on that picture, for somebody who can’t see it. */
  coverAlt?: string;
  /** How many words you think they read in a minute. */
  pace?: number;
  /** Minutes to begin with. Left out, it is all of it. */
  defaultMinutes?: number;
  onMinutesChange?: (minutes: number) => void;
  locale?: string;
};

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const say = (m: number) => {
  const half = Math.round(m * 2) / 2;
  return half < 1 ? "half a minute" : half === 1 ? "a minute" : `${Math.floor(half)}${half % 1 ? "½" : ""} minutes`;
};

/** A picture that is drawn for the paper, in the inks of your theme: the text of an SVG, for so tall and so wide in pixels. */
export type ArticlePicture = (inks: Inks, tall: number, wide: number) => string;
/** The piece in small, in ten columns: what always stays is strongest, and the first to leave is palest. */
function inSmall(blocks: ArticleBlock[]): ArticlePicture {
  /** Set in this size of type, the lines it makes: how wide each run of ink is, and how soon it can go. */
  const set = (size: number) => {
    const rows: [width: number, keep: number][][] = [];
    for (const b of blocks) {
      if ("h" in b) rows.push([], [[Math.min(104, b.h.length * 2.6 * size), 0]]);
      if (!("p" in b)) continue;
      let row: [number, number][] = [];
      let used = 0;
      for (const s of b.p) {
        let left = words(typeof s === "string" ? s : s[1]) * 13 * size;
        while (left > 0) {
          const w = Math.min(left, 104 - used);
          if (w > 3) row.push([w - 3, typeof s === "string" ? 1 : s[0]]);
          used += w;
          left -= w;
          if (used > 98) (rows.push(row), (row = []), (used = 0));
        }
      }
      if (row.length) rows.push(row);
      rows.push([]);
    }
    return rows;
  };
  // as large as will go on ten leaves
  const size = [3.4, 3, 2.6, 2.2, 1.9, 1.6, 1.3, 1, 0.8].find((n) => set(n).length * 12 * n < 2500) ?? 0.6;
  const rows = set(size);
  const each = Math.max(1, Math.floor(256 / (12 * size)));
  const strong = [1, 1, 0.5, 0.22];
  const marks = rows.map((row, i) => {
    let x = Math.floor(i / each) * 132 + 14;
    return row.map(([w, keep]) => ((x += w + 3), `<rect x="${(x - w - 3).toFixed(1)}" y="${(24 + (i % each) * 12 * size).toFixed(1)}" width="${w.toFixed(1)}" height="${(keep ? 3.6 : 6) * size}" rx="${1.5 * size}" fill-opacity="${strong[keep]}"/>`)).join("");
  });
  return ({ ink, paper }) => `<svg xmlns="http://www.w3.org/2000/svg" width="1320" height="300" viewBox="0 0 1320 300" preserveAspectRatio="none"><rect width="1320" height="300" fill="${paper}"/><g fill="${ink}">${marks.join("")}</g></svg>`;
}

/** The harbour, for the sample. */
const SEA: ArticlePicture = (inks, tall, wide) => harbour(inks, tall, wide / tall < 3.6 ? 600 : 1320);

/** How many leaves it folds into, and how much of its width is left when it’s folded up, and when it’s out. */
const LEAVES = 10;
const SHUT = 0.26;
const OUT = 0.97;
/** The paper: `open` goes from 0, folded up, to 1. What it looks like in between is worked out in the stylesheet. */
export function ArticlePaper({ picture, open, className, style, children, ...props }: React.ComponentProps<"div"> & { /** The address of a picture, or one that is drawn for it. */ picture: string | ArticlePicture; open: number }) {
  const inks = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (typeof picture === "string") return;
    const [at, paper] = [inks.current!, inks.current!.parentElement!];
    let made = "";
    const print = () => {
      const leaf = paper.querySelector<HTMLElement>(".moon-article-leaf")!;
      const of = inksOf(at);
      const key = [leaf.offsetHeight, paper.offsetWidth, window.devicePixelRatio, ...Object.values(of)].join();
      if (key === made || !leaf.offsetHeight) return;
      made = key;
      paper.style.setProperty("--picture", `url("data:image/svg+xml,${encodeURIComponent(picture(of, leaf.offsetHeight, paper.offsetWidth))}")`);
    };
    print();
    return watch(paper, print);
  }, [picture]);
  return (
    <div className={cn("moon-article-paper", className)} style={{ "--moon-fold": open.toFixed(4), "--leaves": LEAVES, "--shut": SHUT, ...(typeof picture === "string" ? { "--picture": `url("${picture}")` } : {}), ...style } as React.CSSProperties} {...props}>
      <span ref={inks} hidden style={INKS} />
      {Array.from({ length: LEAVES }, (_, i) => (
        <span key={i} aria-hidden className="moon-article-leaf" data-side={i % 2 ? "away" : "light"} style={{ "--i": i } as React.CSSProperties} />
      ))}
      {children}
    </div>
  );
}

/** A piece of writing, on a paper you pull out as far as you have time. */
export function Article({ blocks: blocksProp, pace = 210, defaultMinutes, onMinutesChange, locale = "en-GB", className, ...rest }: ArticleProps) {
  const reduced = useReducedMotion();
  // with nothing of your own in it, it’s the sample. What is left out of one of yours is just left out
  const sample = !blocksProp;
  const blocks = blocksProp ?? TEXT;
  const { title = "", opening = "", by, published, changed, cover, coverAlt, ...props } = sample ? { ...SAMPLE, ...rest } : rest;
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
  /** What has come back since it last left. */
  const back = useRef(new Set<string>());
  /** While it’s being pulled, where the hand is. The sentences go in steps, and the paper doesn’t. */
  const hand = useRef<number | null>(null);
  /** How far from the edge it was taken hold of. */
  const held = useRef(0);
  const paper = useRef<HTMLDivElement>(null);
  const picture = useMemo(() => cover ?? (sample ? SEA : inSmall(blocks)), [cover, sample, blocks]);
  const box = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, number>>(new Map());

  const has = (key: string) => (need.get(key) ?? 0) <= minutes + 1e-6 || opened.includes(key);
  const change = (m: number) => {
    for (const [key, at] of need) {
      const will = at <= m + 1e-6;
      if (will && !has(key)) back.current.add(key);
      if (!will) back.current.delete(key);
    }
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
  const open = (minutes - least) / Math.max(1e-6, most - least);
  const dated = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
  const shown = [...need].reduce((n, [key]) => n + (has(key) ? 1 : 0), 0);
  return (
    <article data-slot="moon-article" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <header>
        {title && <h2 className="text-[clamp(30px,6.4cqw,48px)] leading-[1.06] font-[590] tracking-[-0.042em] text-balance">{title}</h2>}
        {opening && <p className="mt-4 text-[clamp(17px,2.6cqw,20px)] leading-[1.45] tracking-[-0.014em] text-pretty text-muted-foreground">{opening}</p>}
        {(by || published || changed) && (
          <p className="mt-4 text-[14px]/[20px] text-muted-foreground">
            {by && <span className="font-[550] text-foreground">{by}</span>}
            {by && published && ", "}
            {published && dated.format(published)}
            {(by || published) && ". "}
            {changed && (
              <>
                Changed on {dated.format(changed.on)}: {changed.what}
              </>
            )}
          </p>
        )}
      </header>

      {/* it goes up out of sight with the page, all but its foot, so it can be pulled out further down as well */}
      <div className="moon-article-bar mt-7">
        <ArticlePaper ref={paper} picture={picture} open={hand.current ?? open} role={(cover || sample) && coverAlt ? "img" : undefined} aria-label={(cover || sample) && coverAlt ? coverAlt : undefined} />
        <Slider.Root
          value={minutes}
          min={least}
          max={most}
          step={(most - least) / 40}
          onValueChange={(v) => change(v as number)}
          className="moon-article-pull"
          style={{ left: `${SHUT * 100}%`, width: `${(OUT - SHUT) * 100}%` }}
          onPointerDownCapture={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const off = e.clientX - (r.left + open * r.width);
            held.current = Math.abs(off) < 24 ? off : 0;
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.querySelector("[data-dragging]")) return;
            const r = e.currentTarget.getBoundingClientRect();
            hand.current = Math.min(1, Math.max(0, (e.clientX - held.current - r.left) / r.width));
            paper.current?.setAttribute("data-held", "");
            paper.current?.style.setProperty("--moon-fold", hand.current.toFixed(4));
          }}
          onValueCommitted={(v) => {
            hand.current = null;
            paper.current?.removeAttribute("data-held");
            paper.current?.style.setProperty("--moon-fold", (((v as number) - least) / Math.max(1e-6, most - least)).toFixed(4));
          }}
        >
          <Slider.Control className="size-full touch-pan-y">
            <Slider.Track className="size-full">
              <Slider.Thumb className="moon-article-thumb" aria-label="How long you have" getAriaValueText={(_, v) => say(v)} />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pt-1 pb-2.5 text-[14px]/[19px] tracking-[-0.008em]">
          <p className="min-w-[132px] tabular-nums" role="status" aria-label={whole ? `The whole of it, ${say(most)}` : `Cut to ${say(minutes)}`}>
            <span aria-hidden>
              <span className="font-[580]">I have {say(minutes)}</span>
              <span className="block text-[12.5px]/[17px] text-muted-foreground">
                <Count to={shown} ms={0} /> of {need.size} parts of it
              </span>
            </span>
          </p>
          <Button size="sm" variant="secondary" register={false} className="h-auto min-h-8 max-w-full shrink [&>span]:py-1" onClick={() => change(whole ? least : most)}>
            {whole ? "Only the point of it" : "All of it"}
          </Button>
        </div>
      </div>

      <div ref={box} className="relative mt-5 text-[17px]/[28px] tracking-[-0.011em]">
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
                  {b.caption && <figcaption className="mt-2.5 text-[14px]/[20px] text-muted-foreground">{b.caption}</figcaption>}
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
                        <span className={cn(back.current.has(key) && "moon-article-new")}>{text}</span>{" "}
                      </Fragment>
                    );
                  // several left out together are one mark
                  if (k > 0 && !has(`${i}.${k - 1}`)) return null;
                  const run = b.p.slice(k).findIndex((_, n) => has(`${i}.${k + n}`));
                  const keys = b.p.slice(k, run < 0 ? undefined : k + run).map((_, n) => `${i}.${k + n}`);
                  return (
                    <button key={k} type="button" aria-label={`Read ${keys.length === 1 ? "the sentence" : `the ${keys.length} sentences`} left out here`} className="moon-article-cut moon-target" onClick={() => (keys.forEach((k) => back.current.add(k)), setOpened((o) => [...o, ...keys]))}>
                      <svg viewBox="0 0 24 15" aria-hidden>
                        <path d="M1 4L6.500 1V11L1 14ZM12 4L17.500 1V11L12 14Z" />
                        <path data-side="away" d="M6.500 1L12 4V14L6.500 11ZM17.500 1L23 4V14L17.500 11Z" />
                      </svg>
                    </button>
                  );
                })}
              </p>
            )
          );
        })}
      </div>
      <p className="mt-8 border-t border-border pt-4 text-[14px]/[20px] text-pretty text-muted-foreground tabular-nums">
        {whole ? `That is all of it: ${count.toLocaleString(locale)} words.` : "That is the short of it. It was cut by whoever wrote it, a sentence at a time, and not by a machine."}
      </p>
    </article>
  );
}

/* ---- a sample, about a bus that doesn't exist ---- */
const SAMPLE: Omit<ArticleProps, "blocks"> = {
  title: "The bus that waits for the boat",
  opening: "For eleven years the last bus out of the harbour left on time, and empty. Then somebody asked the driver what it was for.",
  by: "Sample Writer",
  published: new Date(2026, 9, 6),
  changed: { on: new Date(2026, 11, 2), what: "the ferry has a new winter timetable, and the figures are for that one." },
  coverAlt: "A harbour in the evening. The ferry is coming in, and a bus is waiting for it.",
};
const night = [4, 7, 11, 2, 0, 3, 0, 26, 15, 9, 41, 6, 0, 19, 2, 0, 8, 33, 5, 12];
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
      <svg viewBox="0 0 640 216" className="w-full [direction:ltr]" role="img" aria-label="Twenty nights. On eight of them the ferry came after the bus had gone.">
        {/* the quay, and how far out the boat was when the bus was due to go: a line for every ten minutes */}
        {[0, 20, 30, 40].map((m) => (
          <path key={m} d={`M0 ${186 - m * 4}H640`} stroke="currentColor" strokeOpacity={0.14} strokeWidth={1} />
        ))}
        {[4, 8, 12].map((y) => (
          <path key={y} d={`M0 ${190 + y}H640`} stroke="currentColor" strokeWidth={1.5} />
        ))}
        <path d={`M0 ${190}H640`} stroke="currentColor" strokeWidth={1.5} />
        <path d="M0 146H640" stroke="currentColor" strokeWidth={1.5} strokeDasharray="1.5 5" strokeLinecap="round" />
        <text x="100" y="137" fontWeight="580" fill="currentColor" className="text-[14px] @max-[480px]:text-[21px]">
          The bus goes
        </text>
        {night.map((n, i) => (
          <g key={i} transform={`translate(${17 + i * 31.9} ${178 - n * 4})`} className={n > 10 ? "text-(--moon-live,var(--moon-brand))" : undefined}>
            <path d="M-12 0H12L8 7.500H-8.500Z" fill="currentColor" />
            <path d="M-8 -5.500H7V0H-8ZM-5 -10.500H3V-5.500H-5Z" fill="var(--card)" stroke="currentColor" strokeWidth={1.2} strokeLinejoin="round" />
            <path d="M-1 -10.500V-16" stroke="currentColor" strokeWidth={2.6} />
          </g>
        ))}
      </svg>
    ),
    caption: "Twenty nights in October, by how late the ferry was. On twelve of them it was early enough. On the others the bus had gone.",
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
