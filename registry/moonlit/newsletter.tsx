"use client";

import { Check } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Count } from "./count";
import { Field, FieldError, FieldLabel } from "./field";
import { Input } from "./input";
import "./moonlit.css";
import "./block.css";
import "./newsletter.css";

/*
 * A newsletter that shows what you would have been sent.
 *
 * “No spam, unsubscribe any time” is what everybody says, and nobody has ever been told how many letters there will
 * be. So here is the year behind: every one that went, on the day it went, and any of them can be opened and read.
 * Choose what you want to hear about, and the others lie down. The button says how many that would have been.
 */

export type Letter = {
  id: string;
  sent: Date;
  subject: string;
  /** Which of the topics it was about. */
  topics: string[];
  /** How long it takes to read. */
  minutes: number;
  /** How it began. A paragraph is enough. */
  begins?: string;
};
export type NewsletterProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  title?: string;
  letters?: Letter[];
  /** What they are about. `color` is what its stamp is printed in; each has one of ours if it’s left out. */
  topics?: { id: string; label: string; color?: string }[];
  /** When the next one goes. */
  next?: Date;
  /** Where all of them are. */
  archive?: { label: string; href: string };
  onSubscribe?: (to: { email: string; topics: string[] }) => unknown;
  now?: Date;
  locale?: string;
};

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const many = (n: number) => NUMBERS[n] ?? String(n);

/** Sign up for letters, having seen a year of them. */
export function Newsletter({ title = "Letters from the workshop", letters = LETTERS, topics = TOPICS, next = new Date(2027, 0, 14, 7), archive = { label: "Read them all", href: "#" }, onSubscribe, now = new Date(2026, 11, 31), locale = "en-GB", className, ...props }: NewsletterProps) {
  const id = useId();
  const [want, setWant] = useState<string[]>(() => topics.map((t) => t.id));
  const [open, setOpen] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [wrong, setWrong] = useState<string | null>(null);
  const [state, setState] = useState<"open" | "busy" | "done">("open");
  const input = useRef<HTMLInputElement>(null);

  const from = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()).getTime();
  const list = useMemo(() => [...letters].sort((a, b) => a.sent.getTime() - b.sent.getTime()), [letters]);
  const stampOf = (k: number) => ({ at: k, color: topics[k]?.color });
  const mine = list.filter((l) => l.topics.some((t) => want.includes(t)));
  const minutes = mine.reduce((n, l) => n + l.minutes, 0);
  const all = want.length === topics.length;
  const x = (d: Date) => Math.min(1, Math.max(0, (d.getTime() - from) / (now.getTime() - from)));
  /* two that went in the same week stand one behind the other */
  const up = list.map((l, i) => (i && mine.includes(list[i - 1]) && x(l.sent) - x(list[i - 1].sent) < 0.028 ? 1 : 0));
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const shown = list.find((l) => l.id === open);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state !== "open") return;
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) {
      setWrong("Write it in full, like name@example.com.");
      return input.current?.focus();
    }
    setState("busy");
    setWrong(null);
    try {
      await (onSubscribe ? onSubscribe({ email: email.trim(), topics: want }) : new Promise((r) => setTimeout(r, 700)));
      setState("done");
    } catch (err) {
      setWrong(err instanceof Error && err.message ? err.message : "That didn’t go through. Try again.");
      setState("open");
    }
  };
  const said = all ? `We sent ${many(list.length)} last year.` : `You’d have had ${many(mine.length)} of the ${many(list.length)} we sent last year.`;

  return (
    <section data-slot="moon-newsletter" aria-labelledby={`${id}-t`} className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <h2 id={`${id}-t`} className="text-[clamp(27px,5cqw,40px)] leading-[1.1] font-[590] tracking-[-0.04em] text-balance">
        {title}
      </h2>
      <p className="mt-2.5 min-h-[75px] text-[16px]/[25px] @[560px]:min-h-[50px] tracking-[-0.012em] text-pretty text-muted-foreground" role="status">
        {said}{" "}
        {mine.length > 0 && (
          <>
            That’s {minutes < 60 ? `${minutes} minutes` : `${Math.floor(minutes / 60)} h ${minutes % 60 ? `${minutes % 60} min` : ""}`} of reading. Press any of them to see what it was.
          </>
        )}
      </p>

      <div role="group" aria-label="The letters we sent last year" className="moon-post mt-7">
        {list.map((l, i) => {
          const off = !mine.includes(l);
          return (
            <button
              key={l.id}
              type="button"
              className="moon-post-letter"
              data-out={off ? "" : undefined}
              data-lit={open === l.id ? "" : undefined}
              aria-expanded={open === l.id}
              aria-controls={`${id}-l`}
              aria-label={`${l.subject}, ${day.format(l.sent)}${off ? ". You wouldn’t have had it" : ""}`}
              style={{ "--x": x(l.sent).toFixed(4), "--up": up[i] ? 25 : 0, "--lean": `${(((i * 7) % 5) - 2) * 1.5}deg`, "--late": `${i * 14}ms` } as React.CSSProperties}
              onClick={() => setOpen((o) => (o === l.id ? null : l.id))}
            >
              <Envelope {...stampOf(Math.max(0, topics.findIndex((t) => l.topics.includes(t.id) && (off || want.includes(t.id)))))} />
            </button>
          );
        })}
      </div>
      <div aria-hidden className="relative mt-2 h-4 text-[12px]/[16px] text-(--moon-subtle-foreground)">
        {[0, 3, 6, 9].map((k) => {
          const d = new Date(from);
          const m = new Date(d.getFullYear(), d.getMonth() + 1 + k, 1);
          return (
            <span key={k} className="absolute" style={{ left: `${x(m) * 100}%` }}>
              {m.toLocaleDateString(locale, { month: "long" })}
            </span>
          );
        })}
      </div>

      <div id={`${id}-l`} aria-live="polite">
        {shown && (
          <div key={shown.id} className="moon-post-page mx-auto mt-5 max-w-[560px] px-6 py-5 @[560px]:px-8 @[560px]:py-7">
            <p className="text-[13px]/[19px] text-[#5b5d66]">
              {long.format(shown.sent)}, {shown.minutes} {shown.minutes === 1 ? "minute" : "minutes"}
            </p>
            <p className="mt-2 text-[19px]/[26px] font-[590] tracking-[-0.022em]">{shown.subject}</p>
            {shown.begins && <p className="mt-2 text-[15px]/[24px] text-pretty">{shown.begins}</p>}
          </div>
        )}
      </div>

      {topics.length > 1 && (
        <div role="group" aria-label="What to hear about" className="-ms-[7px] mt-5 flex flex-wrap gap-x-2 gap-y-1">
          {topics.map((t, k) => {
            const on = want.includes(t.id);
            const n = list.filter((l) => l.topics.includes(t.id)).length;
            return (
              <button key={t.id} type="button" aria-pressed={on} disabled={state !== "open"} className="moon-post-topic moon-target relative" onClick={() => setWant((w) => (on ? w.filter((i) => i !== t.id) : [...w, t.id]))}>
                <Stamp {...stampOf(k)} off={!on} />
                {t.label} <span className="font-[450] text-muted-foreground tabular-nums">{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {state === "done" ? (
        <div className="moon-arrive mt-6 min-h-[74px]" role="status">
          <p className="flex items-center gap-2 text-[16px]/[24px] font-[570] text-(--moon-success)">
            <Check className="size-5" strokeWidth={2.4} aria-hidden /> You’re on the list
          </p>
          <p className="mt-1 text-[14px]/[22px] text-pretty text-muted-foreground">
            The next one goes on {long.format(next)}
            {all ? "" : ", if it’s about something you chose"}. We’ve written to {email.trim()} now, to be sure it’s yours.
          </p>
        </div>
      ) : (
        <form noValidate onSubmit={send} className="mt-6 grid min-h-[74px] grid-cols-[minmax(0,1fr)] items-start gap-x-2.5 gap-y-3 @[520px]:grid-cols-[minmax(0,1fr)_auto]">
          <Field invalid={!!wrong}>
            <FieldLabel>Your email</FieldLabel>
            <Input ref={input} name="email" type="email" autoComplete="email" inputMode="email" spellCheck={false} placeholder="name@example.com" value={email} onChange={(e) => (setEmail(e.target.value), setWrong(null))} className="h-11 text-[16px]" />
            <FieldError match={!!wrong}>{wrong}</FieldError>
          </Field>
          <Button type="submit" size="lg" loading={state === "busy"} disabled={!mine.length} className="h-auto min-h-11 w-full max-w-full shrink @[520px]:mt-[25px] @[520px]:w-auto [&>span]:py-1.5">
            {mine.length ? (
              <span className="tabular-nums">
                Send me about <Count to={mine.length} ms={500} /> a year
              </span>
            ) : (
              "Choose something first"
            )}
          </Button>
        </form>
      )}
      <p className="mt-3 text-[13px]/[20px] text-pretty text-muted-foreground">
        One press at the foot of any of them stops them all.{" "}
        {archive && (
          <a href={archive.href} className="rounded-sm font-[540] text-foreground underline underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {archive.label}
          </a>
        )}
      </p>
    </section>
  );
}

/* a stamp for each topic: its colour and its shape are the same on the letters as they are on the key */
const STAMPS = [
  ["#2f5ef0", "M3 9l3-5.4L9 9z"],
  ["#c8402f", "M3.2 6.2a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0"],
  ["#2f7d5b", "M3.4 3.6h5.2v5.2H3.4z"],
  ["#b67a12", "M6 2.8L9.2 6.2L6 9.6L2.8 6.2z"],
  ["#7a4a9c", "M3 4.6h6M3 7.8h6"],
  ["#26282e", "M6 3v6.4M2.8 6.2h6.4"],
];
/** One stamp, twelve across. Not wanted, it is only where one would go. */
const Stamp = ({ at, color, off = false }: { at: number; color?: string; off?: boolean }) => {
  const [ink, mark] = STAMPS[at % STAMPS.length];
  return (
    <svg aria-hidden viewBox="0 0 12 12.4" className="h-[18px] w-[17px] shrink-0 transition-opacity duration-300">
      {off ? (
        <rect x=".6" y=".6" width="10.8" height="11.2" rx=".8" fill="none" stroke="var(--muted-foreground)" strokeWidth="1" strokeDasharray="1.6 1.3" />
      ) : (
        <>
          <rect width="12" height="12.4" rx="1" fill={color ?? ink} />
          <path d={mark} fill={at % STAMPS.length > 3 ? "none" : "#fff"} stroke={at % STAMPS.length > 3 ? "#fff" : "none"} strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
};
/** An envelope. It is paper in the light and in the dark. */
export const Envelope = ({ at, color }: { at: number; color?: string }) => {
  const [ink, mark] = STAMPS[at % STAMPS.length];
  return (
    <svg aria-hidden viewBox="0 0 46 34">
      <rect x=".5" y=".5" width="45" height="33" rx="2" fill="#fdfcf8" stroke="rgb(12 13 16 / .3)" />
      <path d="M.8 33.2L18 17M45.2 33.2L28 17" stroke="rgb(12 13 16 / .16)" fill="none" />
      <path d="M1 1.2L21.6 19.6a2.1 2.1 0 0 0 2.8 0L45 1.2" stroke="rgb(12 13 16 / .32)" fill="#f8f6ee" />
      <g transform="translate(31 3.4)">
        <rect x="-.9" y="-.9" width="13.8" height="14.2" fill="#fdfcf8" />
        <rect width="12" height="12.4" rx=".6" fill={color ?? ink} />
        <path d={mark} fill={at % STAMPS.length > 3 ? "none" : "#fff"} stroke={at % STAMPS.length > 3 ? "#fff" : "none"} strokeWidth="1.4" />
      </g>
    </svg>
  );
};

/* ---- a sample year of letters, from a workshop that isn't there ---- */
const TOPICS = [
  { id: "made", label: "What we made" },
  { id: "how", label: "How it’s done" },
  { id: "sale", label: "Things for sale" },
  { id: "open", label: "Open days" },
];
const LETTERS: Letter[] = (
  [
    [0, 15, "A chair that took all winter", "made", 4, "It began as a repair. Somebody brought in one leg and a photograph, and by the time we had understood the leg we had made the other three."],
    [0, 29, "How to sharpen anything", "how", 6, "You need less than you think: a flat stone, some water, and to stop pressing so hard."],
    [1, 12, "Six stools", "sale", 1, "Six, in ash. They are £85 each and when they’ve gone we’ll make something else."],
    [2, 5, "The glue we stopped using", "how", 5, "For nine years it held everything, including two of us. Here is what we use now, and why it took so long."],
    [2, 19, "Come and see, 4 April", "open", 1, "The doors are open from ten until four. There is parking for three cars and a great many bicycles."],
    [2, 26, "A table for fourteen", "made", 4, "It had to go up a spiral stair. That is most of the story."],
    [3, 16, "What we got wrong this spring", "made how", 5, "Two drawers that stick in the wet, and a promise about a date. The drawers were easier to put right."],
    [4, 7, "Offcuts, by the bag", "sale", 1, "Good for spoons, wedges and children. £6, and you carry it."],
    [4, 28, "Joints you can cut before lunch", "how", 7, "Start with the one everybody is afraid of. It is only two saw cuts and some patience."],
    [5, 11, "A boat, nearly", "made", 3, "We don’t make boats. We’ve now nearly made one."],
    [6, 2, "Come and see, 18 July", "open", 1, "This time there’s shade. Bring something to be mended if it will go through the door."],
    [6, 23, "The summer sale is four things", "sale", 1, "Two shelves, a mirror, and the table with the scratch, which is described honestly."],
    [7, 20, "Why oak goes black", "how", 4, "It’s the iron, and it’s the wet, and there is a cup of tea that will put it right."],
    [8, 10, "The library steps", "made", 4, "They fold into a chair, which was the librarian’s idea, and she was right."],
    [8, 24, "Finishing with nothing", "how", 5, "Most wood wants less done to it than we do. A month of leaving it alone is a finish too."],
    [9, 15, "Benches for the bus stop", "made", 3, "The council asked for something nobody could sleep on. We made something you can wait on."],
    [10, 5, "Stools again, and a promise", "sale made", 2, "Twelve this time. They’ll be with you before Christmas or they’re free."],
    [10, 26, "Come and see, 12 December", "open", 1, "It will be dark by four, so come early, or come for the lights."],
    [11, 10, "The year, in sawdust", "made", 6, "Nineteen letters, forty-one things made, eleven mended, and one boat."],
  ] as const
).map(([m, d, subject, topics, minutes, begins], i) => ({ id: String(i), sent: new Date(2026, m, d), subject, topics: topics.split(" "), minutes, begins }));
