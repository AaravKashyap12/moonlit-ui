"use client";

import { Slider } from "@base-ui/react/slider";
import { Check, CornerUpLeft } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Told, useGlide, useUntilPressed } from "./count";
import "./moonlit.css";
import "./block.css";
import "./replies.css";

/*
 * How long people waited for your answer.
 *
 * Everybody answers as things arrive, because they are afraid of keeping somebody waiting. So here is the week as it
 * was, a line for each message, from the hour it came to the hour you answered; and here is the same week if you had
 * looked three times a day. The lines gather, you stopped a third as often, and it says truthfully what it cost the
 * people at the other end. The ones who are waiting still are kept underneath, with a button.
 */

export type Reply = {
  id: string;
  from: string;
  /** What it was about. */
  about?: string;
  came: Date;
  /** Leave it out if they are waiting still. */
  answered?: Date;
  picture?: string;
};
export type RepliesProps = Omit<React.ComponentProps<"section">, "children"> & {
  replies?: Reply[];
  /** The hours the button chooses. */
  looks?: number[];
  now?: Date;
  onAnswer?: (reply: Reply) => void;
  /** The hours that are drawn. An answer after the last of them is at the far end. */
  hours?: [from: number, to: number];
  locale?: string;
};

const HOUR = 36e5;
const clock = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.round((h % 1) * 60) % 60).padStart(2, "0")}`;
const long = (h: number) => {
  const m = Math.round(h * 60);
  return m < 1 ? "a minute" : m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}` : `${Math.round(m / 1440)} days`;
};
const ago = (h: number) => (h < 24 ? `${long(h < 1 ? h : Math.round(h))} ago` : h < 48 ? "yesterday" : `${Math.floor(h / 24)} days ago`);
const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)] ?? 0;
const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const ofDay = (d: Date) => d.getHours() + d.getMinutes() / 60;

/** A week of answers, and the same week if you had looked less often. */
export function Replies({ replies = SAMPLE_REPLIES, looks: chosen = [9, 13, 17], now = NOW, onAnswer, hours = [7, 24], locale = "en-GB", className, ...props }: RepliesProps) {
  const [looks, setLooks] = useState<number[] | null>(null);
  const [kept, setKept] = useState(chosen);
  const [held, setHeld] = useState(false);
  const [near, setNear] = useState<number | null>(null);
  useUntilPressed(near !== null, () => setNear(null));
  const [done, setDone] = useState<string[]>([]);
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const ends = useRef<(HTMLElement | null)[]>([]);
  /** The one being pointed at is drawn again over all of the others, with a margin of paper round it. */
  const over = useRef<(SVGPathElement | null)[]>([]);
  const lift = useRef<number | null>(null);

  const x = (h: number) => Math.min(1, Math.max(0, (h - hours[0]) / (hours[1] - hours[0])));
  const list = useMemo(() => [...replies].sort((a, b) => a.came.getTime() - b.came.getTime()), [replies]);
  const answered = list.filter((r) => r.answered);
  const waiting = list.filter((r) => !r.answered);
  const days = new Set(list.map((r) => r.came.toDateString())).size;

  /** When it would have been answered: at the next look, that day or the morning after. */
  const at = (r: Reply) => {
    if (!r.answered) return null;
    if (!looks) return { wait: (r.answered.getTime() - r.came.getTime()) / HOUR, next: r.answered.toDateString() !== r.came.toDateString(), hour: ofDay(r.answered) };
    const h = ofDay(r.came);
    const look = looks.find((l) => l >= h);
    return look === undefined ? { wait: 24 - h + looks[0], next: true, hour: looks[0] } : { wait: look - h, next: false, hour: look };
  };
  const made = list.map(at);
  const waits = made.filter((m) => m !== null).map((m) => m.wait);
  const half = middle(waits);
  const worst = Math.max(0, ...waits);
  /* two that were answered within ten minutes of each other were one stop */
  const stops = looks
    ? looks.length * days
    : answered
        .map((r) => r.answered!.getTime())
        .sort((a, b) => a - b)
        .reduce((n, t, i, all) => n + Number(!i || t - all[i - 1] > 10 * 6e4), 0);

  /* the far ends go where they are wanted, and the lines are drawn to them as they go */
  const far = made.map((m) => (m === null || m.next ? 1 : x(m.hour)));
  const top = 14;
  const foot = 200;
  useGlide(
    far,
    (values) =>
      values.forEach((v, i) => {
        const a = x(ofDay(list[i].came)) * 100;
        const b = v * 100;
        lines.current[i]?.setAttribute("d", `M${a.toFixed(2)} ${top}C${a.toFixed(2)} ${top + 74} ${b.toFixed(2)} ${foot - 74} ${b.toFixed(2)} ${foot}`);
        ends.current[i]?.style.setProperty("--x", v.toFixed(4));
        if (i === lift.current) over.current.forEach((el) => el?.setAttribute("d", lines.current[i]?.getAttribute("d") ?? ""));
      }),
    held ? 0 : 900,
    held ? 0 : 420,
  );

  useLayoutEffect(() => {
    lift.current = near;
    over.current.forEach((el) => el?.setAttribute("d", near === null ? "" : (lines.current[near]?.getAttribute("d") ?? "")));
  }, [near]);

  const dated = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const say = (() => {
    if (near === null) return null;
    const r = list[near];
    const m = made[near];
    return { title: `${r.from}${r.about ? `, ${r.about}` : ""}`, text: `${dated.format(r.came)} ${clock(ofDay(r.came))}. ${m ? `${looks ? "You’d have answered" : "Answered"} ${m.next ? "another day" : `at ${clock(m.hour)}`}, after ${long(m.wait)}` : "Waiting still"}` };
  })();
  const stopped = `times you stopped to answer last week.`;
  const second = `Half of them heard within ${long(half)}, and nobody waited more than ${long(worst)}.`;

  return (
    <section data-slot="moon-replies" aria-label="How long people waited" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={stops}
          ms={held ? 0 : 1200}
          said={`${stops} ${stopped} ${second}`}
          action={
            <Button size="sm" variant={looks ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => (setNear(null), setLooks(looks ? null : kept))}>
              {looks ? "Put it back" : `Look ${NUMBERS[chosen.length] ?? chosen.length} times a day`}
            </Button>
          }
        >
          {looks ? `times you’d have stopped, ${NUMBERS[looks.length] ?? looks.length} a day.` : stopped}
          <span className="block">
            Half of them {looks ? "would have" : ""} heard within <span className="font-[560] text-foreground tabular-nums">{long(half)}</span>, {looks ? "none after more than" : "one only after"} {long(worst)}.
          </span>
        </Told>

        <div className="mt-4 flex justify-between text-[12px]/[16px] text-muted-foreground" aria-hidden>
          <span>When it came</span>
        </div>
        <div className="mx-[14px]">
          <div aria-hidden className="relative mt-1 h-4 text-[11px]/[16px] text-(--moon-subtle-foreground) tabular-nums">
            {[9, 12, 15, 18, 21].map((h) => (
              <span key={h} className="absolute -translate-x-1/2" style={{ left: `${x(h) * 100}%` }}>
                {clock(h)}
              </span>
            ))}
          </div>
          <div
            role="group"
            tabIndex={0}
            aria-label="Every message last week, by the hour it came. The left and right arrows go from one to the next."
            className="moon-replies"
            data-looking={near !== null ? "" : undefined}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
              if (e.key === "Escape") setNear(null);
              if (!by) return;
              e.preventDefault();
              const order = list.map((r, i) => [ofDay(r.came), i]).sort((a, b) => a[0] - b[0]);
              const k = near === null ? (by > 0 ? -1 : order.length) : order.findIndex((o) => o[1] === near);
              setNear(order[Math.min(order.length - 1, Math.max(0, k + by))][1]);
            }}
            onBlur={() => setNear(null)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setNear(null)}
            onPointerDown={(e) => e.pointerType !== "mouse" && setNear(closest(e, list, far, x))}
            onPointerMove={(e) => !held && setNear((e.target as Element).closest(".moon-replies-look") ? null : closest(e, list, far, x))}
          >
            <svg aria-hidden viewBox="0 0 100 236" preserveAspectRatio="none">
              {list.map((r, i) => (
                <path key={r.id} ref={(el) => void (lines.current[i] = el)} className="moon-replies-line" data-soon={made[i] && made[i].wait <= 1 ? "" : undefined} data-waiting={!r.answered && !done.includes(r.id) ? "" : undefined} data-lit={near === i ? "" : undefined} />
              ))}
              <path ref={(el) => void (over.current[0] = el)} className="moon-replies-line moon-replies-paper" />
              <path ref={(el) => void (over.current[1] = el)} className="moon-replies-line moon-replies-over" data-soon={near !== null && made[near] && made[near].wait <= 1 ? "" : undefined} data-waiting={near !== null && !list[near].answered ? "" : undefined} />
            </svg>
            <span aria-hidden className="moon-replies-axis" style={{ top }} />
            <span aria-hidden className="moon-replies-axis" style={{ top: foot }} />
            {list.map((r, i) => (
              <span key={r.id} aria-hidden className="contents">
                <i className="moon-replies-end" data-lit={near === i ? "" : undefined} style={{ "--x": x(ofDay(r.came)).toFixed(4), top } as React.CSSProperties} />
                <i ref={(el) => void (ends.current[i] = el)} className="moon-replies-end" data-lit={near === i ? "" : undefined} style={{ top: foot, opacity: r.answered ? undefined : 0 }} />
              </span>
            ))}
            {looks ? (
              <Slider.Root value={looks} min={hours[0]} max={hours[1] - 1} step={0.5} minStepsBetweenValues={3} onValueChange={(v) => (setHeld(true), setNear(null), setLooks([...(v as number[])]), setKept([...(v as number[])]))} onValueCommitted={() => setHeld(false)} className="pointer-events-none absolute left-0 [direction:ltr]" style={{ top: foot - 5, width: `${((hours[1] - 1 - hours[0]) / (hours[1] - hours[0])) * 100}%` }}>
                <Slider.Control className="h-[34px] w-full">
                  <Slider.Track className="relative size-full">
                    {looks.map((l, i) => (
                      <Slider.Thumb key={i} index={i} className="moon-replies-look moon-arrive pointer-events-auto" getAriaLabel={(k) => `Look number ${k + 1}`} getAriaValueText={(_, v) => clock(v)}>
                        <span aria-hidden>{clock(l)}</span>
                      </Slider.Thumb>
                    ))}
                  </Slider.Track>
                </Slider.Control>
              </Slider.Root>
            ) : (
              <div aria-hidden className="absolute inset-x-0 text-[11px]/[16px] text-(--moon-subtle-foreground) tabular-nums" style={{ top: foot + 9 }}>
                {[9, 12, 15, 18, 21].map((h) => (
                  <span key={h} className={cn("absolute -translate-x-1/2", h > 20 && "@max-[600px]:hidden")} style={{ left: `${x(h) * 100}%` }}>
                    {clock(h)}
                  </span>
                ))}
              </div>
            )}
            <span aria-hidden className="absolute right-0 translate-x-[14px] text-[11px]/[16px] text-(--moon-subtle-foreground)" style={{ top: foot + 9 }}>
              Another day
            </span>
            {say && near !== null && (
              <span aria-hidden className="moon-say moon-replies-say" style={beside(x(ofDay(list[near].came)), far[near])}>
                <span className="block font-[560] text-foreground">{say.title}</span>
                <span className="block text-muted-foreground tabular-nums">{say.text}</span>
              </span>
            )}
          </div>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]/[16px] text-muted-foreground">
          <span>When you {looks ? "would have " : ""}answered</span>
          <span className="flex items-center gap-1.5 @[520px]:ms-auto">
            <span aria-hidden className="h-0.5 w-4 rounded-full bg-(--moon-brand)" /> Within the hour
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded-full bg-[color-mix(in_oklab,var(--muted-foreground)_52%,var(--card))]" /> Later
          </span>
          {waiting.length > done.length && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-0 w-4 border-t-2 border-dashed border-(--moon-amber)" /> Waiting still
            </span>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {say ? `${say.title}. ${say.text}` : ""}
        </p>
      </div>

      {waiting.length > 0 && (
        <div className="moon-panel mt-[5px] px-4 pt-3 pb-1.5 @[560px]:px-5">
          <h3 className="font-[560]">{done.length === waiting.length ? "Nobody is waiting" : `${(NUMBERS[waiting.length - done.length] ?? String(waiting.length - done.length)).replace(/^./, (c) => c.toUpperCase())} ${waiting.length - done.length === 1 ? "person is" : "people are"} waiting still`}</h3>
          <ul className="mt-1">
            {waiting.map((r) => {
              const did = done.includes(r.id);
              return (
                <li key={r.id} className="flex items-center gap-3 border-b border-border/70 py-2.5 last:border-0">
                  <Avatar name={r.from} src={r.picture} size="sm" />
                  <span className={cn("min-w-0 flex-1 transition-colors duration-300", did && "text-muted-foreground")}>
                    <span className="font-[530]">{r.from}</span>
                    <span className="block text-[13px]/[18px] text-muted-foreground">
                      {r.about ? `${r.about.charAt(0).toUpperCase()}${r.about.slice(1)}` : "A message"}, {ago((now.getTime() - r.came.getTime()) / HOUR)}
                    </span>
                  </span>
                  <Button variant="secondary" size="sm" register={false} className="h-auto min-h-8 max-w-[45%] min-w-0 shrink [&>span]:py-1" disabled={did} onClick={() => (setDone((d) => [...d, r.id]), onAnswer?.(r))} aria-label={did ? undefined : `Answer ${r.from}`}>
                    {did ? <Check /> : <CornerUpLeft />} {did ? "Answered" : "Answer"}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Off to whichever side of its line has the room, and never on it. */
const beside = (a: number, b: number): React.CSSProperties => {
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
  if (hi < 0.62) return { left: `min(calc(${hi * 100}% + 14px), calc(100% - 196px))` };
  if (lo > 0.38) return { right: `min(calc(${(1 - lo) * 100}% + 14px), calc(100% - 196px))` };
  // a long one goes from one side to the other, and leaves its corner free
  return a < b ? { left: 0, top: "auto", bottom: 46 } : { right: 0, top: "auto", bottom: 46 };
};
/** Which line passes nearest to the pointer. */
function closest(e: React.PointerEvent, list: Reply[], far: number[], x: (h: number) => number) {
  const r = e.currentTarget.getBoundingClientRect();
  const px = e.clientX - r.left;
  const t = Math.min(1, Math.max(0, (e.clientY - r.top - 14) / 186));
  // the line eases out of the top and into the bottom: this is where it is across, so far down
  const u = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  let best: number | null = null;
  let least = 14;
  list.forEach((m, i) => {
    const a = x(ofDay(m.came));
    const off = Math.abs((a + (far[i] - a) * u) * r.width - px);
    if (off < least) [best, least] = [i, off];
  });
  return best;
}

/* ---- a sample week of messages, answered as they came ---- */
const NOW = new Date(2027, 0, 15, 18, 10);
export const SAMPLE_REPLIES: Reply[] = (() => {
  let seed = 23;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const who = ["Ines", "Tomas", "Noor", "Ada", "The printer", "Your sister", "Pia", "Marek"];
  const about = ["the harbour film", "Thursday", "the captions", "a lift on Friday", "proofs of the poster", "lunch", "the price of paper", "who has the key", "the opening page", "the photographs"];
  const out: Reply[] = [];
  for (let day = 0; day < 5; day++) {
    for (let k = 0; k < 13; k++) {
      const h = 7.3 + ((chance() + chance()) / 2) * 13.5;
      const came = new Date(2027, 0, 11 + day, 0, Math.round(h * 60));
      const c = chance();
      // most at once, some that evening, a few the day after
      const wait = c < 0.5 ? 0.04 + chance() * 0.7 : c < 0.84 ? 1 + chance() * 5 : 11 + chance() * 20;
      const answered = new Date(came.getTime() + wait * HOUR);
      out.push({ id: `${day}-${k}`, from: who[Math.floor(chance() * who.length)], about: about[Math.floor(chance() * about.length)], came, answered: answered < NOW ? answered : new Date(NOW.getTime() - 9e5) });
    }
  }
  const late = (id: string, from: string, what: string, d: number, h: number, m: number): Reply => ({ id, from, about: what, came: new Date(2027, 0, d, h, m) });
  return [...out, late("w1", "Marek", "a chair to give away", 11, 10, 20), late("w2", "Your sister", "the weekend in March", 12, 19, 42), late("w3", "Ada", "a word before the talk", 14, 15, 5)];
})();
